import { Mesh, Vector3, type MeshStandardMaterial } from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import type { SurfaceRole } from '../../../anatomy';
import type { AnatomyMaterials } from './materials';

const SHELL_NAME = 'selection-shell';
const REVEAL_NAME = 'selection-reveal';
const SHELL_SCALE = 1.02;
const REVEAL_ORDER = 5;

/**
 * 悬停只改命中的那一片。已提交的结构保持高亮色，并各带一层不写深度的穿透色。
 *
 * 穿透层关掉深度测试，锁骨下肌这类被胸肌挡住的选中块才能在正面构图里看见。
 * 材质是共享的。预览进行时，已提交的高亮先让开；预览清空后回来。
 */
export class HighlightController {
  private readonly baseMaterials = new Map<Mesh, MeshStandardMaterial>();
  private readonly previewMeshes = new Set<Mesh>();
  private readonly regionMeshes = new Set<Mesh>();
  private readonly selectedMeshes = new Set<Mesh>();
  private readonly shells = new Map<Mesh, Mesh>();
  private readonly reveals = new Map<Mesh, Mesh>();
  private hovered: Mesh | null = null;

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

  /** 画布上的单块选中。`null` 清空已提交的高亮。 */
  setSelected(mesh: Mesh | null): void {
    this.setSelectedMeshes(mesh ? [mesh] : []);
  }

  /**
   * 一次提交多块。未登记的网格忽略。空数组清空。
   * 每一块都保持高亮，并加上穿透层，互不顶掉。
   */
  setSelectedMeshes(meshes: readonly Mesh[]): void {
    this.selectedMeshes.clear();

    for (const mesh of meshes) {
      if (this.baseMaterials.has(mesh)) {
        this.selectedMeshes.add(mesh);
      }
    }

    this.apply();
  }

  /**
   * 卡片预览。非空时只亮这几片，区域色和已提交高亮先让开，不改已提交的集合。
   * 只预览一块时也加穿透层，方便在正面看到深层肌肉。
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
    this.syncLayer(this.shells, []);
    this.syncLayer(this.reveals, []);
    this.baseMaterials.clear();
    this.previewMeshes.clear();
    this.regionMeshes.clear();
    this.selectedMeshes.clear();
    this.hovered = null;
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
    const showRegion = !previewing && this.selectedMeshes.size === 0;

    for (const [mesh, material] of this.baseMaterials) {
      const inPreview = previewing && this.previewMeshes.has(mesh);
      const inCanvasHover = !previewing && mesh === this.hovered;
      const inRegion = showRegion && this.regionMeshes.has(mesh);
      const inSelected = !previewing && this.selectedMeshes.has(mesh);
      mesh.material = inPreview || inCanvasHover || inRegion || inSelected ? this.materials.hover : material;
    }

    const shellHosts = previewing ? [] : [...this.selectedMeshes];
    const revealHosts = previewing
      ? this.previewMeshes.size === 1
        ? [...this.previewMeshes]
        : []
      : [...this.selectedMeshes];

    this.syncLayer(this.shells, shellHosts, (mesh) => this.createShell(mesh));
    this.syncLayer(this.reveals, revealHosts, (mesh) => this.createReveal(mesh));
  }

  private createShell(mesh: Mesh): Mesh | null {
    const geometry = mesh.geometry;
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;

    if (!bounds) {
      return null;
    }

    const center = bounds.getCenter(new Vector3());
    const shell = new Mesh(geometry, this.materials.outline);
    shell.name = SHELL_NAME;
    shell.scale.setScalar(SHELL_SCALE);
    shell.position.copy(center).multiplyScalar(1 - SHELL_SCALE);
    shell.raycast = () => undefined;
    shell.castShadow = false;
    shell.receiveShadow = false;
    return shell;
  }

  private createReveal(mesh: Mesh): Mesh {
    const reveal = new Mesh(mesh.geometry, this.materials.reveal);
    reveal.name = REVEAL_NAME;
    reveal.renderOrder = REVEAL_ORDER;
    reveal.raycast = () => undefined;
    reveal.castShadow = false;
    reveal.receiveShadow = false;
    return reveal;
  }

  private syncLayer(
    current: Map<Mesh, Mesh>,
    wanted: readonly Mesh[],
    create?: (mesh: Mesh) => Mesh | null,
  ): void {
    const next = new Set(wanted);

    for (const [mesh, child] of current) {
      if (!next.has(mesh)) {
        child.removeFromParent();
        current.delete(mesh);
      }
    }

    if (!create) {
      return;
    }

    for (const mesh of next) {
      if (current.has(mesh)) {
        continue;
      }

      const child = create(mesh);

      if (!child) {
        continue;
      }

      mesh.add(child);
      current.set(mesh, child);
    }
  }
}
