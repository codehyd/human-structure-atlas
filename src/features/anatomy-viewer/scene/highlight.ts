import { Mesh, Vector3, type MeshStandardMaterial } from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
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
  private hovered: Mesh | null = null;
  private selected: Mesh | null = null;
  private shell: Mesh | null = null;

  constructor(private readonly materials: AnatomyMaterials) {}

  /** 登记可拾取网格，并给它建射线加速结构。 */
  register(mesh: Mesh, role: 'muscle' | 'connective'): void {
    const material = role === 'connective' ? this.materials.connective : this.materials.muscle;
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

  dispose(): void {
    this.clearShell();
    this.baseMaterials.clear();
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
    for (const [mesh, material] of this.baseMaterials) {
      mesh.material = mesh === this.hovered ? this.materials.hover : material;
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
