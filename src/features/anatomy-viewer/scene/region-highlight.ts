import type { StructureId } from '../../../anatomy';
import { muscleCatalogEntries, type PanelRegion } from '../../../anatomy/terminology';

/** 部位高亮只用肌肉名录里该部位的结构 ID，不把相邻部位或骨骼算进去。 */
export function structureIdsForRegion(region: PanelRegion): StructureId[] {
  return muscleCatalogEntries
    .filter((entry) => entry.panelRegion === region)
    .map((entry) => entry.structureId);
}
