import { sideFromMeshName, slugStructureName } from './mesh-name';
import type { CatalogIssue, MeshMappingRecord, StructureRecord, SurfaceRole } from './types';

/**
 * 源表因为名称里有 fascia，把阔筋膜张肌标成了腱。
 * 资产结论是按肌肉收录。这里只改分类，不改网格。
 */
const MUSCLE_DESPITE_TENDON_FLAG = new Set(['left tensor fasciae latae', 'right tensor fasciae latae']);

export interface BuiltCatalog {
  records: StructureRecord[];
  issues: CatalogIssue[];
  byMeshName: Map<string, StructureRecord>;
}

/**
 * 校验并读取 `mesh_mapping.json`。
 *
 * 外部数据先按 `unknown` 进入。字段缺失或类型不对时抛出，调用方应中止加载。
 */
export function parseMeshMapping(data: unknown): MeshMappingRecord[] {
  if (!Array.isArray(data)) {
    throw new Error('mesh_mapping.json 必须是数组');
  }

  return data.map((entry, index) => parseRecord(entry, index));
}

/**
 * 由映射表生成一对一的结构 ID。
 *
 * BodyParts3D 单网格用 `bp3d:<BPID>`。同一个 BP ID 有多片时，每片都带上英文名，避免合并。
 * Z-Anatomy 没有 BP ID，用 `zanatomy:<英文名>`。
 */
export function buildStructureCatalog(records: readonly MeshMappingRecord[]): BuiltCatalog {
  const bpCounts = new Map<string, number>();

  for (const record of records) {
    if (record.source === 'bp3d' && record.bpId) {
      bpCounts.set(record.bpId, (bpCounts.get(record.bpId) ?? 0) + 1);
    }
  }

  const issues: CatalogIssue[] = [];
  const built: StructureRecord[] = [];
  const seenIds = new Map<string, string>();

  for (const record of records) {
    const side = sideFromMeshName(record.name);

    if (side === null) {
      issues.push({
        code: 'invalid-side',
        detail: `「${record.name}」同时含有 left 和 right`,
      });
      continue;
    }

    if (record.source !== 'bp3d' && record.source !== 'z-anatomy') {
      issues.push({
        code: 'unknown-source',
        detail: `「${record.name}」的来源「${record.source}」无法生成结构 ID`,
      });
      continue;
    }

    if (record.source === 'bp3d' && !record.bpId) {
      issues.push({
        code: 'missing-bp-id',
        detail: `「${record.name}」是 BodyParts3D，但没有 BP ID`,
      });
      continue;
    }

    const structureId = structureIdFor(record, bpCounts);
    const previous = seenIds.get(structureId);

    if (previous) {
      issues.push({
        code: 'duplicate-id',
        detail: `${structureId} 同时对应「${previous}」和「${record.name}」`,
      });
      continue;
    }

    seenIds.set(structureId, record.name);
    built.push({
      structureId,
      meshName: record.name,
      side,
      kind: kindFor(record),
      surface: surfaceFor(record),
      source: record.source,
      bpId: record.bpId,
      fmaId: record.fmaId,
      nameEn: record.name,
      selectable: true,
    });
  }

  return {
    records: built,
    issues,
    byMeshName: new Map(built.map((record) => [record.meshName, record])),
  };
}

/** 骨骼只生成 ID，不进入肌肉拾取。节点名里的 ` (2)` 同样保留。 */
export function boneStructureId(nodeName: string): string {
  return `bone:${slugStructureName(nodeName)}`;
}

function structureIdFor(record: MeshMappingRecord, bpCounts: ReadonlyMap<string, number>): string {
  if (record.source === 'z-anatomy') {
    return `zanatomy:${slugStructureName(record.name)}`;
  }

  const shared = (bpCounts.get(record.bpId) ?? 0) > 1;

  if (shared) {
    return `bp3d:${record.bpId}:${slugStructureName(record.name)}`;
  }

  return `bp3d:${record.bpId}`;
}

function kindFor(record: MeshMappingRecord): 'muscle' | 'connective' {
  return surfaceFor(record) === 'muscle' ? 'muscle' : 'connective';
}

function surfaceFor(record: MeshMappingRecord): SurfaceRole {
  const name = record.name.toLowerCase();

  // 源表没有把这三片标成腱，术语表把它们归为韧带。上色跟韧带走。
  if (name.startsWith('tendinous arch of levator ani')) {
    return 'ligament';
  }

  if (MUSCLE_DESPITE_TENDON_FLAG.has(record.name) || !record.isTendon) {
    return 'muscle';
  }

  if (name.includes('ligament') || name.includes('retinaculum')) {
    return 'ligament';
  }

  if (name.includes('fascia') || name.includes('iliotibial') || name.includes('interosseous membrane')) {
    return 'fascia';
  }

  return 'tendon';
}

function parseRecord(entry: unknown, index: number): MeshMappingRecord {
  if (!isRecord(entry)) {
    throw new Error(`映射第 ${index} 条不是对象`);
  }

  return {
    name: requiredString(entry, 'name', index),
    originalName: requiredString(entry, 'originalName', index),
    fmaId: requiredString(entry, 'fmaId', index),
    bpId: requiredString(entry, 'bpId', index),
    isTendon: requiredBoolean(entry, 'isTendon', index),
    source: requiredString(entry, 'source', index),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function requiredString(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key];

  if (typeof value !== 'string') {
    throw new Error(`映射第 ${index} 条缺少字符串字段 ${key}`);
  }

  return value;
}

function requiredBoolean(entry: Record<string, unknown>, key: string, index: number): boolean {
  const value = entry[key];

  if (typeof value !== 'boolean') {
    throw new Error(`映射第 ${index} 条缺少布尔字段 ${key}`);
  }

  return value;
}
