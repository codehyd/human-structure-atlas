import { describe, expect, it } from 'vitest';
import { screenPointFromProjection } from './screen-point';

describe('screenPointFromProjection', () => {
  it('用包围盒中心的投影换成相对画布左上角的 CSS 像素', () => {
    expect(screenPointFromProjection({ x: 0, y: 0, z: 0 }, 200, 100)).toEqual({
      x: 100,
      y: 50,
      flip: false,
    });
  });

  it('投影 z 小于 -1 或画布没有尺寸时返回 null', () => {
    expect(screenPointFromProjection({ x: 0, y: 0, z: -1.01 }, 200, 100)).toBeNull();
    expect(screenPointFromProjection({ x: 0, y: 0, z: 0 }, 0, 100)).toBeNull();
    expect(screenPointFromProjection({ x: 0, y: 0, z: 0 }, 200, 0)).toBeNull();
  });
});
