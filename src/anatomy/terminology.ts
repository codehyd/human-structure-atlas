import rawRows from './data/structure-terminology.json';
import type { StructureId } from './types';

export interface TerminologyRow {
  structureId: StructureId;
  catalog: string;
  side: string;
  kind: string;
  region: string;
  nameEn: string;
  nameZh: string;
  alias: string;
  meshClass: string;
  inMuscleCatalog: boolean;
  review: string;
  notes: string;
}

export const PANEL_REGION_ORDER = [
  '头颈',
  '肩',
  '胸',
  '腹',
  '背',
  '上臂',
  '前臂',
  '手',
  '髋臀',
  '大腿',
  '小腿',
  '足',
  '未分组',
] as const;

export type PanelRegion = (typeof PANEL_REGION_ORDER)[number];

export interface MuscleCatalogEntry {
  structureId: StructureId;
  nameZh: string;
  alias: string;
  panelRegion: PanelRegion;
  sortKey: string;
}

export interface MuscleCatalogGroup {
  region: PanelRegion;
  entries: MuscleCatalogEntry[];
}

const terminologyRows = rawRows as TerminologyRow[];

export function panelRegionFor(row: TerminologyRow): PanelRegion {
  if (row.region === '盆底') {
    return '未分组';
  }

  if ((PANEL_REGION_ORDER as readonly string[]).includes(row.region)) {
    return row.region as PanelRegion;
  }

  return '未分组';
}

export function formatMusclePrimaryLabel(entry: Pick<MuscleCatalogEntry, 'nameZh' | 'alias'>): string {
  if (!entry.alias) {
    return entry.nameZh;
  }

  return `${entry.nameZh}（${entry.alias}）`;
}

export function buildMuscleCatalog(): MuscleCatalogEntry[] {
  return terminologyRows
    .filter((row) => row.inMuscleCatalog)
    .map((row) => ({
      structureId: row.structureId,
      nameZh: row.nameZh,
      alias: row.alias,
      panelRegion: panelRegionFor(row),
      sortKey: row.nameZh,
    }))
    .sort((left, right) => left.sortKey.localeCompare(right.sortKey, 'zh-CN'));
}

export function groupMuscleCatalog(entries: readonly MuscleCatalogEntry[]): MuscleCatalogGroup[] {
  const byRegion = new Map<PanelRegion, MuscleCatalogEntry[]>();

  for (const region of PANEL_REGION_ORDER) {
    byRegion.set(region, []);
  }

  for (const entry of entries) {
    byRegion.get(entry.panelRegion)?.push(entry);
  }

  return PANEL_REGION_ORDER.map((region) => ({
    region,
    entries: byRegion.get(region) ?? [],
  })).filter((group) => group.entries.length > 0);
}

export function terminologyById(): Map<StructureId, TerminologyRow> {
  return new Map(terminologyRows.map((row) => [row.structureId, row]));
}

export const muscleCatalogEntries = buildMuscleCatalog();
export const muscleCatalogById = new Map(muscleCatalogEntries.map((entry) => [entry.structureId, entry]));