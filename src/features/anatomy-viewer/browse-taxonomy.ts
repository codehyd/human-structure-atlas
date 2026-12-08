import type { MuscleCatalogEntry, PanelRegion } from '../../anatomy/terminology';

/** 浏览顶部入口；不是新的 PanelRegion，只用于导航分组 */
export const BROWSE_ENTRY_ORDER = [
  '头颈',
  '躯干',
  '上肢',
  '下肢',
  '肩',
  '髋臀',
  '未分组',
] as const;

export type BrowseEntryId = (typeof BROWSE_ENTRY_ORDER)[number];

export const PRIMARY_BROWSE_ENTRIES: BrowseEntryId[] = ['头颈', '躯干', '上肢', '下肢'];

export const SECONDARY_BROWSE_ENTRIES: BrowseEntryId[] = ['肩', '髋臀', '未分组'];

export const BROWSE_ENTRY_REGIONS: Record<BrowseEntryId, readonly PanelRegion[]> = {
  头颈: ['头颈'],
  躯干: ['胸', '腹', '背'],
  上肢: ['上臂', '前臂', '手'],
  下肢: ['大腿', '小腿', '足'],
  肩: ['肩'],
  髋臀: ['髋臀'],
  未分组: ['未分组'],
};

export const DEFAULT_BROWSE_ENTRY: BrowseEntryId = '躯干';

export const DEFAULT_PANEL_REGION: PanelRegion = '胸';

export function browseEntryForPanelRegion(region: PanelRegion): BrowseEntryId {
  for (const entry of BROWSE_ENTRY_ORDER) {
    if ((BROWSE_ENTRY_REGIONS[entry] as readonly string[]).includes(region)) {
      return entry;
    }
  }

  return '未分组';
}

export function firstRegionForBrowseEntry(entry: BrowseEntryId): PanelRegion {
  return BROWSE_ENTRY_REGIONS[entry][0];
}

export function crossLinksForBrowseEntry(entry: BrowseEntryId): BrowseEntryId[] {
  if (entry === '躯干') {
    return ['肩', '髋臀'];
  }

  if (entry === '上肢') {
    return ['肩'];
  }

  if (entry === '下肢') {
    return ['髋臀'];
  }

  return [];
}

/** 搜索结果副文案：入口与部位同名时只写部位 */
export function searchResultRegionLine(entry: MuscleCatalogEntry): string {
  const browseEntry = browseEntryForPanelRegion(entry.panelRegion);

  if (browseEntry === entry.panelRegion) {
    return entry.panelRegion;
  }

  return `${browseEntry} · ${entry.panelRegion}`;
}