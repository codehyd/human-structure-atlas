import { Mesh, Vector3, type MeshStandardMaterial } from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import type { SurfaceRole } from '../../../anatomy';
import { BACKGROUND_OPACITY_DEFAULT, clampBackgroundOpacity } from './background-opacity';
import type { AnatomyMaterials } from './materials';
import {
  positionHintForMesh,
  positionHintState,
  type MeshOcclusion,
  type PositionHint,
  type PositionHintState,
} from './position-hint';

const SHELL_NAME = 'selection-shell';
const REVEAL_NAME = 'selection-reveal';
const SHELL_SCALE = 1.02;
const REVEAL_ORDER = 5;

/** 悬停、预览和选中共用同一颜色。被遮挡的选中项另加同色位置提示。 */
export class HighlightController {
  private readonly baseMaterials = new Map<Mesh, MeshStandardMaterial>();
  private readonly previewMeshes = new Set<Mesh>();
  private readonly regionMeshes = new Set<Mesh>();
  private readonly selectedMeshes = new Set<Mesh>();
  private readonly shells = new Map<Mesh, Mesh>();
  private readonly reveals = new Map<Mesh, Mesh>();
  private readonly occlusion = new Map<Mesh, MeshOcclusion>();
  private readonly surfaceMaterials: MeshStandardMaterial[];
  private hovered: Mesh | null = null;
  private backgroundOpacity = BACKGROUND_OPACITY_DEFAULT;
  private isolated = false;

  constructor(private readonly materials: AnatomyMaterials, private readonly invalidate = () => {}) {
    this.surfaceMaterials = [materials.muscle, materials.tendon, materials.ligament, materials.fascia];
  }

  /** 登记可拾取网格，索引延后建立。 */
  register(mesh: Mesh, role: SurfaceRole): void {
    const material = this.materials.forSurface(role);
    this.prepare(mesh, material);
    this.baseMaterials.set(mesh, material);
  }

  /** 骨骼参与遮挡，不进入悬停材质，也不参与背景透明度。 */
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
   * 每一块都保持高亮和描边。位置提示按遮挡和背景透明度决定，互不顶掉。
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

  /** 卡片预览不改已提交的集合。 */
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

  /**
   * 未选肌肉的不透明度。`1` 为实，约 `0.08` 为透到只留轮廓。
   * 没有选中时画面仍是不透明的，这里记下的是下一次选中要用的值。
   */
  setBackgroundOpacity(opacity: number): void {
    this.backgroundOpacity = clampBackgroundOpacity(opacity);
    this.apply();
  }

  getBackgroundOpacity(): number {
    return this.backgroundOpacity;
  }

  /** 独立查看时撤掉穿透提示，留下受光表面。可见性由场景负责。 */
  setIsolated(isolated: boolean): void {
    this.isolated = isolated;
    this.apply();
  }

  /** 相机或选中变化后写入遮挡。不立刻重画，交给随后的选中或 `refreshAppearance`。 */
  setMeshOcclusion(mesh: Mesh, occlusion: MeshOcclusion | null): void {
    if (occlusion) {
      this.occlusion.set(mesh, occlusion);
      return;
    }

    this.occlusion.delete(mesh);
  }

  /** 遮挡变化后重算位置提示。 */
  refreshAppearance(): void {
    this.apply();
  }

  getPositionHint(): PositionHintState {
    if (this.selectedMeshes.size === 0) {
      return 'none';
    }

    return positionHintState([...this.selectedMeshes].map((mesh) => this.hintFor(mesh)));
  }

  dispose(): void {
    this.applySurfaceOpacity(1);
    this.syncLayer(this.shells, []);
    this.syncLayer(this.reveals, []);
    this.baseMaterials.clear();
    this.previewMeshes.clear();
    this.regionMeshes.clear();
    this.selectedMeshes.clear();
    this.occlusion.clear();
    this.hovered = null;
    this.isolated = false;
  }

  private prepare(mesh: Mesh, material: MeshStandardMaterial): void {
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = acceleratedRaycast;
  }

  /** 替换几何后重建依赖原网格的轮廓和深层提示。 */
  refreshGeometry(): void {
    this.syncLayer(this.shells, []);
    this.syncLayer(this.reveals, []);
    this.apply();
  }

  private apply(): void {
    this.invalidate();
    const previewing = this.previewMeshes.size > 0;
    const hasSelection = this.selectedMeshes.size > 0;
    const showRegion = !previewing && !hasSelection;

    for (const [mesh, material] of this.baseMaterials) {
      const highlighted =
        this.selectedMeshes.has(mesh) ||
        this.previewMeshes.has(mesh) ||
        (showRegion && this.regionMeshes.has(mesh)) ||
        (!previewing && mesh === this.hovered);

      mesh.material = highlighted ? this.materials.hover : material;
    }

    this.syncLayer(this.shells, [...this.selectedMeshes], (mesh) => this.createShell(mesh));
    this.syncLayer(this.reveals, this.revealHosts(), (mesh) => this.createReveal(mesh));
    this.applySurfaceOpacity(this.surfaceOpacity());
  }

  private surfaceOpacity(): number {
    if (this.isolated || this.selectedMeshes.size === 0) {
      return 1;
    }

    return this.backgroundOpacity;
  }

  private applySurfaceOpacity(opacity: number): void {
    const transparent = opacity < 1;

    for (const material of this.surfaceMaterials) {
      if (material.opacity === opacity && material.transparent === transparent && material.depthWrite === !transparent) {
        continue;
      }

      material.opacity = opacity;
      material.transparent = transparent;
      material.depthWrite = !transparent;
      material.needsUpdate = true;
    }
  }

  private hintFor(mesh: Mesh): PositionHint {
    return positionHintForMesh({
      isolated: this.isolated,
      backgroundOpacity: this.backgroundOpacity,
      occlusion: this.occlusion.get(mesh) ?? null,
    });
  }

  private revealHosts(): Mesh[] {
    if (this.selectedMeshes.size > 0) {
      return [...this.selectedMeshes].filter((mesh) => this.hintFor(mesh) === 'xray');
    }

    if (this.previewMeshes.size === 1) {
      return [...this.previewMeshes];
    }

    return [];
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


/** 初始阶段 acceleratedRaycast 回退到普通拾取，空闲时优先加速复杂网格。 */
export function scheduleBoundsTrees(meshes: Mesh[]): () => void {
  const queue = [...new Set(meshes.map(mesh => mesh.geometry))]
    .sort((a, b) => a.attributes.position.count - b.attributes.position.count);
  let timer = 0;
  const idle = typeof window.requestIdleCallback === 'function';
  const run = (deadline?: IdleDeadline) => {
    const start = performance.now();
    do {
      const geometry = queue.pop();
      if (!geometry) return;
      if (!geometry.boundsTree) {
        geometry.boundsTree = new MeshBVH(geometry);
      }
    } while (performance.now() - start < 5 && (!deadline || deadline.timeRemaining() > 1));
    schedule();
  };
  const schedule = () => {
    timer = idle ? window.requestIdleCallback(run, { timeout: 300 }) : window.setTimeout(run, 16);
  };
  schedule();
  return () => idle ? window.cancelIdleCallback(timer) : window.clearTimeout(timer);
}
