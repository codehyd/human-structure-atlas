import { Mesh, Vector3, type MeshStandardMaterial } from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import type { SurfaceRole } from '../../../anatomy';
import type { AnatomyMaterials } from './materials';

const SHELL_NAME = 'selection-shell';
const SHELL_SCALE = 1.02;

/**
 * 悬停只改命中的那一片；选中用背面壳体描边，和悬停色分开。
 *
 * 材质是共享的。选中另一块时，先前的悬停片回到自己的基底材质。
 */
export class HighlightController {
  private readonly baseMaterials = new Map<Mesh, MeshStandardMaterial>();
  private readonly previewMeshes = new Set<Mesh>();
  private readonly regionMeshes = new Set<Mesh>();
  private hovered: Mesh | null = null;
  private selected: Mesh | null = null;
  private shell: Mesh | null = null;

  constructor(private readonly materials: AnatomyMaterials) {}

  /** 登记可拾取网格，并给它建射线加速结构。 */
  register(mesh: Mesh, role: SurfaceRole): void {
    const material = this.materials.forSurface(role);
    this.prepare(mesh, material);
    this.baseMaterials.set(mesh, material);
  }

  /** 骨骼参与遮挡，不进入悬停材质。 */
  registerOccluder(mesh: Mesh): void {
    this.prepare(mesh, this.materials.bone);
  }

  setHovered(mesh: Mesh | null): void {
    this.hovered = mesh;
    this.apply();
  }

  setSelected(mesh: Mesh | null): void {
    this.selected = mesh;
    this.apply();
  }

  /**
   * 卡片预览。非空时只亮这几片，区域色和选中描边先让开，不改已提交的选中。
   */
  setPreviewMeshes(meshes: readonly Mesh[]): void {
    this.previewMeshes.clear();

    for (const mesh of meshes) {
      if (this.baseMaterials.has(mesh)) {
        this.previewMeshes.add(mesh);
      }
    }

    this.apply();
  }

  /** 已进入部位、尚未选中单块时，这些肌肉保持高亮。 */
  setRegionMeshes(meshes: readonly Mesh[]): void {
    this.regionMeshes.clear();

    for (const mesh of meshes) {
      if (this.baseMaterials.has(mesh)) {
        this.regionMeshes.add(mesh);
      }
    }

    this.apply();
  }

  dispose(): void {
    this.clearShell();
    this.baseMaterials.clear();
    this.previewMeshes.clear();
    this.regionMeshes.clear();
    this.hovered = null;
    this.selected = null;
  }

  private prepare(mesh: Mesh, material: MeshStandardMaterial): void {
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = acceleratedRaycast;
    mesh.geometry.boundsTree = new MeshBVH(mesh.geometry);
  }

  private apply(): void {
    const previewing = this.previewMeshes.size > 0;
    const showRegion = !previewing && this.selected === null;

    for (const [mesh, material] of this.baseMaterials) {
      const inPreview = previewing && this.previewMeshes.has(mesh);
      const inCanvasHover = !previewing && mesh === this.hovered;
      const inRegion = showRegion && this.regionMeshes.has(mesh);
      mesh.material = inPreview || inCanvasHover || inRegion ? this.materials.hover : material;
    }

    if (previewing) {
      this.clearShell();
      return;
    }

    this.updateShell();
  }

  private updateShell(): void {
    if (this.shell?.parent === this.selected) {
      return;
    }

    this.clearShell();

    if (!this.selected) {
      return;
    }

    const geometry = this.selected.geometry;
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;

    if (!bounds) {
      return;
    }

    const center = bounds.getCenter(new Vector3());
    const shell = new Mesh(geometry, this.materials.outline);
    shell.name = SHELL_NAME;
    shell.scale.setScalar(SHELL_SCALE);
    shell.position.copy(center).multiplyScalar(1 - SHELL_SCALE);
    shell.raycast = () => undefined;
    shell.castShadow = false;
    shell.receiveShadow = false;
    this.selected.add(shell);
    this.shell = shell;
  }

  private clearShell(): void {
    this.shell?.removeFromParent();
    this.shell = null;
  }
}
