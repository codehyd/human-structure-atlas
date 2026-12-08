import { describe, expect, it } from 'vitest';
import {
  buildRegionMuscleListItems,
  displayPrimaryLabel,
  positionSentenceFor,
  precisionFor,
  sideLabelFor,
} from './muscle-display';
import { muscleCatalogEntries, terminologyById } from './terminology';

describe('muscle display helpers', () => {
  it('首轮位置句使用方案原文', () => {
    expect(positionSentenceFor('bp3d:BP9075')).toContain('肩峰部');
    expect(positionSentenceFor('bp3d:BP5582')).toMatch(/^右侧胸前上方/);
  });

  it('侧别与精度标签可读', () => {
    const row = terminologyById().get('bp3d:BP9095');

    expect(row).toBeDefined();
    expect(sideLabelFor(row!)).toBe('左');
    expect(precisionFor(row!)).toBe('部分');
  });

  it('胸大肌组标题按左右连续区间各插一次', () => {
    const items = buildRegionMuscleListItems(muscleCatalogEntries, '胸');
    const pecHeaders = items.filter(
      (item): item is Extract<typeof item, { kind: 'group-header' }> =>
        item.kind === 'group-header' && item.title.includes('胸大肌'),
    );

    expect(pecHeaders).toHaveLength(2);
  });

  it('腰横突间肌两条用目视后的界面覆盖', () => {
    const outer = terminologyById().get('bp3d:BP8895');
    const inner = terminologyById().get('bp3d:BP8809');

    expect(outer?.nameZh).toContain('侧别未分');
    expect(sideLabelFor(outer!)).toBe('左');
    expect(precisionFor(outer!)).toBe('这一块');
    expect(positionSentenceFor('bp3d:BP8895')).toContain('没有右侧腰外侧横突间肌');
    expect(positionSentenceFor('bp3d:BP8809')).toContain('没有右侧腰内侧横突间肌');

    const entry = muscleCatalogEntries.find((row) => row.structureId === 'bp3d:BP8895');
    expect(entry && displayPrimaryLabel(entry)).toBe('腰外侧横突间肌');
    expect(sideLabelFor(inner!)).toBe('左');
  });
});