import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boneStructureId, buildStructureCatalog, parseMeshMapping } from './structure-catalog';

const mapping = parseMeshMapping(
  JSON.parse(readFileSync(new URL('../../public/mesh_mapping.json', import.meta.url), 'utf8')),
);
const catalog = buildStructureCatalog(mapping);

const shoulderIds: Record<string, string> = {
  'clavicular part of left pectoralis major': 'bp3d:BP9095',
  'clavicular part of right pectoralis major': 'bp3d:BP5582',
  'sternocostal part of left pectoralis major': 'bp3d:BP8323',
  'sternocostal part of right pectoralis major': 'bp3d:BP5613',
  'abdominal part of left pectoralis major': 'bp3d:BP7862',
  'abdominal part of right pectoralis major': 'bp3d:BP5615',
  'clavicular part of left deltoid': 'bp3d:BP8259',
  'clavicular part of right deltoid': 'bp3d:BP7573',
  'acromial part of left deltoid': 'bp3d:BP9075',
  'acromial part of right deltoid': 'bp3d:BP7571',
  'spinal part of left deltoid': 'bp3d:BP8151',
  'spinal part of right deltoid': 'bp3d:BP5607',
  'left serratus anterior': 'bp3d:BP8760',
  'right serratus anterior': 'bp3d:BP4782',
};

describe('buildStructureCatalog', () => {
  it('为每条映射生成唯一结构 ID', () => {
    expect(catalog.issues).toEqual([]);
    expect(catalog.records).toHaveLength(mapping.length);
    expect(new Set(catalog.records.map((record) => record.structureId)).size).toBe(mapping.length);
  });

  it('肩胸分块各自保留 ID，悬停目标不合并', () => {
    for (const [name, structureId] of Object.entries(shoulderIds)) {
      expect(catalog.byMeshName.get(name)?.structureId).toBe(structureId);
    }
  });

  it('同源分片保留编号', () => {
    expect(catalog.byMeshName.get('external anal sphincter')?.structureId).toBe(
      'bp3d:BP8934:external-anal-sphincter',
    );
    expect(catalog.byMeshName.get('external anal sphincter (2)')?.structureId).toBe(
      'bp3d:BP8934:external-anal-sphincter-2',
    );
    expect(catalog.byMeshName.get('external anal sphincter (3)')?.structureId).toBe(
      'bp3d:BP8934:external-anal-sphincter-3',
    );
  });

  it('Z-Anatomy 补片和阔筋膜张肌按约定归类', () => {
    expect(catalog.byMeshName.get('left latissimus dorsi')?.structureId).toBe('zanatomy:left-latissimus-dorsi');
    expect(catalog.byMeshName.get('left tensor fasciae latae')?.surface).toBe('muscle');
    expect(catalog.byMeshName.get('left calcaneal tendon')?.surface).toBe('tendon');
    expect(catalog.byMeshName.get('left long plantar ligament')?.surface).toBe('ligament');
    expect(catalog.byMeshName.get('left iliotibial tract')?.surface).toBe('fascia');
    expect(catalog.byMeshName.get('interosseous membrane of left forearm')?.surface).toBe('fascia');
    expect(catalog.byMeshName.get('tendinous arch of levator ani')?.surface).toBe('ligament');
    expect(catalog.byMeshName.get('tendinous arch of levator ani (2)')?.surface).toBe('ligament');
    expect(catalog.byMeshName.get('tendinous arch of levator ani (3)')?.surface).toBe('ligament');
  });
});

describe('boneStructureId', () => {
  it('保留骨骼分片', () => {
    expect(boneStructureId('body of sternum')).toBe('bone:body-of-sternum');
    expect(boneStructureId('sesamoid bone of left foot (2)')).toBe('bone:sesamoid-bone-of-left-foot-2');
  });
});
