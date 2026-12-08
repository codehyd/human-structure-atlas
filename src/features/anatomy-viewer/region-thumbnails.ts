import type { PanelRegion } from '../../anatomy/terminology';

/**
 * Web 3D 生成静态裁切图后写入 `public/region-thumbnails/` 并更新此表。
 * 值为相对 public 的路径（不含前导斜杠）。
 */
export const REGION_THUMBNAIL_FILES: Partial<Record<PanelRegion, string>> = {
  头颈: 'region-thumbnails/head-neck.webp',
  肩: 'region-thumbnails/shoulder.webp',
  胸: 'region-thumbnails/chest.webp',
  腹: 'region-thumbnails/abdomen.webp',
  背: 'region-thumbnails/back.webp',
  上臂: 'region-thumbnails/upper-arm.webp',
  前臂: 'region-thumbnails/forearm.webp',
  手: 'region-thumbnails/hand.webp',
  髋臀: 'region-thumbnails/hip.webp',
  大腿: 'region-thumbnails/thigh.webp',
  小腿: 'region-thumbnails/calf.webp',
  足: 'region-thumbnails/foot.webp',
};

export function regionThumbnailSrc(region: PanelRegion): string | null {
  const file = REGION_THUMBNAIL_FILES[region];

  if (!file) {
    return null;
  }

  return `${import.meta.env.BASE_URL}${file}`;
}