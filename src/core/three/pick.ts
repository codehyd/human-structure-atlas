import { Object3D, Raycaster, Vector2, type Camera } from 'three';
import 'three-mesh-bvh';

const pointer = new Vector2();

/**
 * 从指针位置选取最近的对象。
 *
 * @param clientX - 指针在浏览器视口内的横坐标，单位为 CSS 像素。
 * @param clientY - 指针在浏览器视口内的纵坐标，单位为 CSS 像素。
 * @param objects - 参与检测的对象。顺序不影响结果，命中按距离排序。
 * @returns 最近的对象。画布没有尺寸或没有命中时返回 `null`。
 */
export function pickClosestObject(
  clientX: number,
  clientY: number,
  camera: Camera,
  canvas: HTMLCanvasElement,
  objects: readonly Object3D[],
  raycaster: Raycaster,
): Object3D | null {
  const bounds = canvas.getBoundingClientRect();

  if (bounds.width === 0 || bounds.height === 0) {
    return null;
  }

  pointer.x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  raycaster.firstHitOnly = true;

  const hit = raycaster.intersectObjects(objects as Object3D[], false)[0];
  return hit?.object ?? null;
}
