/** 未选肌肉完全不透明。 */
export const BACKGROUND_OPACITY_SOLID = 1;

/** 未选肌肉只留大约 8% 的轮廓。 */
export const BACKGROUND_OPACITY_GHOST = 0.08;

/** 选中时默认保持周围组织不透明，避免前后表面混色。 */
export const BACKGROUND_OPACITY_DEFAULT = BACKGROUND_OPACITY_SOLID;

/** 把背景透明度收进「实」和「透」之间。骨骼不走这支。 */
export function clampBackgroundOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return BACKGROUND_OPACITY_DEFAULT;
  }

  return Math.min(BACKGROUND_OPACITY_SOLID, Math.max(BACKGROUND_OPACITY_GHOST, value));
}
