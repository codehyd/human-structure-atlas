import { describe, expect, it } from 'vitest';
import {
  buildMuscleCatalog,
  groupMuscleCatalog,
  muscleCatalogEntries,
  terminologyById,
} from './terminology';

describe('muscle terminology catalog', () => {
  it('默认肌肉名录有 441 条', () => {
    expect(buildMuscleCatalog()).toHaveLength(441);
    expect(muscleCatalogEntries).toHaveLength(441);
  });

  it('排除左右杓状软骨', () => {
    const rows = terminologyById();
    expect(rows.get('bp3d:BP8314')?.inMuscleCatalog).toBe(false);
    expect(rows.get('bp3d:BP9249')?.inMuscleCatalog).toBe(false);
    expect(muscleCatalogEntries.some((entry) => entry.structureId === 'bp3d:BP8314')).toBe(false);
  });

  it('盆底 15 条进入未分组', () => {
    const groups = groupMuscleCatalog(buildMuscleCatalog());
    const ungrouped = groups.find((group) => group.region === '未分组');

    expect(ungrouped?.entries).toHaveLength(15);
  });

  it('分组计数与术语编辑结论一致', () => {
    const groups = groupMuscleCatalog(buildMuscleCatalog());
    const counts = Object.fromEntries(groups.map((group) => [group.region, group.entries.length]));

    expect(counts['头颈']).toBe(121);
    expect(counts['背']).toBe(57);
    expect(counts['前臂']).toBe(46);
    expect(counts['足']).toBe(36);
    expect(counts['未分组']).toBe(15);
  });
});