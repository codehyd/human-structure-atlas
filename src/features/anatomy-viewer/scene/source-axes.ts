import { Box3, Object3D } from 'three';
import { MILLIMETERS_TO_METERS } from '../../../anatomy/coordinates';

/**
 * 把 Z 向上的毫米模型放到 Y 向上的米制场景。
 *
 * 绕 X 轴 -90° 后，点 (x, y, z) 变成 (x, z, -y)，再乘 0.001。
 * 这里不平移、不改关节。正面会落到 -Z 还是 +Z，要等网格进去再看。
 */
export function applySourceAxes(root: Object3D): void {
  root.rotation.x = -Math.PI / 2;
  root.scale.setScalar(MILLIMETERS_TO_METERS);
  root.updateMatrixWorld(true);
}

/**
 * 肌肉和骨骼在同一个根上一起上移，让最低点落到 y = 0。
 *
 * 这是足底贴地，不改顶点，也不改外展。两侧模型共用这一次位移，不会拆开。
 */
export function plantFeet(root: Object3D): number {
  root.updateMatrixWorld(true);
  const lift = -new Box3().setFromObject(root).min.y;
  root.position.y += lift;
  root.updateMatrixWorld(true);
  return lift;
}
