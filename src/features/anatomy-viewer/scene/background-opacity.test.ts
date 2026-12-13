import { describe, expect, it } from 'vitest';
import {
  BACKGROUND_OPACITY_DEFAULT,
  BACKGROUND_OPACITY_GHOST,
  BACKGROUND_OPACITY_SOLID,
  clampBackgroundOpacity,
} from './background-opacity';

describe('clampBackgroundOpacity', () => {
  it('实是 1，透约 8%，默认不透明', () => {
    expect(clampBackgroundOpacity(1)).toBe(BACKGROUND_OPACITY_SOLID);
    expect(clampBackgroundOpacity(0.08)).toBe(BACKGROUND_OPACITY_GHOST);
    expect(BACKGROUND_OPACITY_DEFAULT).toBe(1);
    expect(clampBackgroundOpacity(0.5)).toBe(0.5);
  });

  it('超出两端时夹在实和透之间', () => {
    expect(clampBackgroundOpacity(2)).toBe(1);
    expect(clampBackgroundOpacity(0)).toBe(BACKGROUND_OPACITY_GHOST);
    expect(clampBackgroundOpacity(Number.NaN)).toBe(BACKGROUND_OPACITY_DEFAULT);
  });
});
