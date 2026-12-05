import { describe, expect, it } from 'vitest';
import {
  buildRegionMuscleListItems,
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

  it('胸部位列表含胸大肌组标题', () => {
    const items = buildRegionMuscleListItems(muscleCatalogEntries, '胸');
    const headers = items.filter((item) => item.kind === 'group-header');

    expect(headers.some((header) => header.title.includes('胸大肌'))).toBe(true);
  });
});