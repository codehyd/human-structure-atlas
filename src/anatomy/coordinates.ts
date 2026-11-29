/** 源文件单位是毫米，场景单位是米。 */
export const MILLIMETERS_TO_METERS = 0.001;

/**
 * 把源坐标换成场景米制坐标。
 *
 * 源坐标是 X 左右、Y 前后、Z 向上、毫米。场景是 Y 向上：源 Z 成为高度，源 Y 落到 -Z。
 * 不在这里平移模型。
 *
 * @returns `[x, y, z]`，单位米。
 */
export function sourceMillimetersToSceneMeters(x: number, y: number, z: number): [number, number, number] {
  return [x * MILLIMETERS_TO_METERS, z * MILLIMETERS_TO_METERS, -y * MILLIMETERS_TO_METERS];
}
