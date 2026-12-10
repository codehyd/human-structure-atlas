import type { StructureId } from '../../anatomy';
import type { PanelRegion } from '../../anatomy/terminology';
import type { AnatomyViewerHandle } from './scene';

/** Web 3D 在场景侧实现；前端只调这些方法，不改 HighlightController。 */
export interface ViewerHighlightApi {
  setPreviewRegion(region: PanelRegion | null): void;
  setPreviewStructure(structureId: StructureId | null): void;
  setCommittedRegion(region: PanelRegion | null): void;
  setCommittedStructure(structureId: StructureId | null): void;
  /** 一次提交多块并保持高亮。空数组清空。 */
  setCommittedStructures(structureIds: readonly StructureId[]): void;
  clearPreview(): void;
}

type ExtendedHandle = AnatomyViewerHandle &
  Partial<{
    setPreviewRegion: (region: PanelRegion | null) => void;
    setPreviewStructure: (structureId: StructureId | null) => void;
    setCommittedRegion: (region: PanelRegion | null) => void;
    setCommittedStructure: (structureId: StructureId | null) => void;
    setCommittedStructures: (structureIds: readonly StructureId[]) => void;
    clearPreview: () => void;
  }>;

export function viewerHighlightApi(handle: AnatomyViewerHandle | null): ViewerHighlightApi {
  const extended = handle as ExtendedHandle | null;

  return {
    setPreviewRegion(region) {
      extended?.setPreviewRegion?.(region);
    },
    setPreviewStructure(structureId) {
      if (extended?.setPreviewStructure) {
        extended.setPreviewStructure(structureId);
        return;
      }

      extended?.setHoveredStructure(structureId);
    },
    setCommittedRegion(region) {
      if (extended?.setCommittedRegion) {
        extended.setCommittedRegion(region);
        return;
      }

      if (!region) {
        extended?.setSelectedStructure(null);
        extended?.setHoveredStructure(null);
      }
    },
    setCommittedStructure(structureId) {
      if (extended?.setCommittedStructure) {
        extended.setCommittedStructure(structureId);
        return;
      }

      extended?.setSelectedStructure(structureId);
    },
    setCommittedStructures(structureIds) {
      if (extended?.setCommittedStructures) {
        extended.setCommittedStructures(structureIds);
        return;
      }

      if (structureIds.length > 1) {
        return;
      }

      const structureId = structureIds[0] ?? null;

      if (extended?.setCommittedStructure) {
        extended.setCommittedStructure(structureId);
        return;
      }

      extended?.setSelectedStructure(structureId);
    },
    clearPreview() {
      if (extended?.clearPreview) {
        extended.clearPreview();
        return;
      }

      extended?.setHoveredStructure(null);
    },
  };
}