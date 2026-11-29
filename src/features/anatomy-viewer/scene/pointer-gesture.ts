/** 按下后移动超过这个距离就当成旋转，不再当作点击。单位 CSS 像素。 */
export const CLICK_DRAG_THRESHOLD_PX = 4;

/** 单指且位移不超过阈值时，松手才选中。双指缩放不选中。 */
export function isClickGesture(distancePx: number, multiTouch: boolean): boolean {
  return !multiTouch && distancePx <= CLICK_DRAG_THRESHOLD_PX;
}
