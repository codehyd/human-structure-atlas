export interface StructureScreenPoint {
  x: number;
  y: number;
  flip: boolean;
}

/**
 * 把投影后的包围盒中心换成相对画布左上角的 CSS 像素。
 *
 * 投影 z 小于 -1，或画布宽、高为 0 时没有可摆放的位置，返回 `null`。
 * z 大于 1 同样在视锥外，也返回 `null`。
 */
export function screenPointFromProjection(
  projected: { x: number; y: number; z: number },
  width: number,
  height: number,
): StructureScreenPoint | null {
  if (width === 0 || height === 0 || !Number.isFinite(projected.x) || projected.z < -1 || projected.z > 1) {
    return null;
  }

  const x = ((projected.x + 1) / 2) * width;
  const y = ((-projected.y + 1) / 2) * height;

  return {
    x,
    y,
    flip: x > width * 0.72,
  };
}
