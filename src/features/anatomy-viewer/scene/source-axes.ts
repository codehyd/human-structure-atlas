import { Object3D } from 'three';
import { MILLIMETERS_TO_METERS } from '../../../anatomy/coordinates';

/**
 * 把 Z 向上的毫米模型放到 Y 向上的米制场景。
 *
 * 绕 X 轴 -90° 后，点 (x, y, z) 变成 (x, z, -y)，再乘 0.001。
 * 不平移、不改关节。正面会落到 -Z 还是 +Z，要等网格进去再看。
 */
export function applySourceAxes(root: Object3D): void {
  root.rotation.x = -Math.PI / 2;
  root.scale.setScalar(MILLIMETERS_TO_METERS);
  root.updateMatrixWorld(true);
}
