/** 产品取景：垂直视野落在 30°–35° 之间。 */
export const FRAME_FOV_DEG = 32;

/** 头顶到足底占视口高度的比例，落在 82%–88%。 */
export const FRAME_HEIGHT_FILL = 0.85;

/** 双手离开视口左右边缘的最小空隙，单位 CSS 像素。 */
export const FRAME_EDGE_MARGIN_PX = 32;

export interface FrameBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  centerY: number;
  centerZ: number;
}

export interface CameraPose {
  positionX: number;
  positionY: number;
  positionZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  fovDeg: number;
  heightFill: number;
  distance: number;
}

/**
 * 计算正面站立机位。
 *
 * 相机在模型实际正面，目标在包围盒中心，俯仰和滚转保持水平。
 * `frontSign` 为 -1 时正面朝 -Z，相机放在中心的 -Z 一侧。
 * 身高先按 85% 取景；左右边距不够时才拉远，并回写实际身高占比。
 */
export function frameStandingPose(
  bounds: FrameBounds,
  viewportWidthPx: number,
  viewportHeightPx: number,
  frontSign: 1 | -1,
): CameraPose {
  const height = Math.max(bounds.maxY - bounds.minY, 0.001);
  const width = Math.max(bounds.maxX - bounds.minX, 0);
  const tanHalf = Math.tan((FRAME_FOV_DEG * Math.PI) / 180 / 2);
  let distance = height / FRAME_HEIGHT_FILL / (2 * tanHalf);
  let heightFill = FRAME_HEIGHT_FILL;

  const aspect = viewportWidthPx / Math.max(viewportHeightPx, 1);
  const visibleHeight = 2 * distance * tanHalf;
  const visibleWidth = visibleHeight * aspect;
  const marginWorld = (FRAME_EDGE_MARGIN_PX * visibleHeight) / Math.max(viewportHeightPx, 1);
  const neededWidth = width + marginWorld * 2;

  if (neededWidth > visibleWidth) {
    const nextVisibleHeight = neededWidth / aspect;
    distance = nextVisibleHeight / (2 * tanHalf);
    heightFill = height / nextVisibleHeight;
  }

  return {
    positionX: bounds.centerX,
    positionY: bounds.centerY,
    positionZ: bounds.centerZ + frontSign * distance,
    targetX: bounds.centerX,
    targetY: bounds.centerY,
    targetZ: bounds.centerZ,
    fovDeg: FRAME_FOV_DEG,
    heightFill,
    distance,
  };
}
