import { describe, expect, it } from 'vitest';
import { measureArmpitGap } from './armpit';

function column(x: number, z: number, y0: number, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    x,
    y: y0 + (index / count) * 0.2,
    z,
  }));
}

describe('measureArmpitGap', () => {
  it('躯干和上臂分开时记为有缝', () => {
    const gap = measureArmpitGap({
      side: 'left',
      lateralSign: 1,
      torso: column(0, -0.05, 1, 80),
      arm: column(0.03, -0.05, 1, 80),
      yMin: 1,
      yMax: 1.2,
      frontSign: -1,
      centerZ: 0,
      depth: 0.2,
    });

    expect(gap.measured).toBe(true);
    expect(gap.minGapMeters).toBeGreaterThan(0.02);
    expect(gap.sufficient).toBe(true);
  });

  it('轮廓叠在一起时记为间隙不足', () => {
    const gap = measureArmpitGap({
      side: 'right',
      lateralSign: -1,
      torso: column(-0.02, -0.05, 1, 80),
      arm: column(0.01, -0.05, 1, 80),
      yMin: 1,
      yMax: 1.2,
      frontSign: -1,
      centerZ: 0,
      depth: 0.2,
    });

    expect(gap.measured).toBe(true);
    expect(gap.sufficient).toBe(false);
  });
});
