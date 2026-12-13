import { Box3, Mesh, Raycaster, Vector3, type Object3D } from 'three';

/**
 * 未选肌肉不透明度降到这个值及以下，且没有骨骼挡住时，撤掉平坦位置提示。
 * 大约一半透明度时仍保留提示；滑到接近「透」才露出真实明暗。
 */
export const POSITION_HINT_CLEAR_OPACITY = 0.35;

export type PositionHint = 'xray' | 'lit';

/** 没有选中是 `none`。多块里只要还有一块用穿透色，整体就是 `xray`。 */
export type PositionHintState = 'none' | 'xray' | 'lit';

export interface MeshOcclusion {
  bone: boolean;
  muscle: boolean;
}

const center = new Vector3();
const direction = new Vector3();

/**
 * 位置提示只说明深层目标在哪。能看见受光表面时撤掉。
 * 独立查看始终是受光表面。只剩骨骼挡住时提示留下。
 */
export function positionHintForMesh(input: {
  isolated: boolean;
  backgroundOpacity: number;
  occlusion: MeshOcclusion | null;
}): PositionHint {
  if (input.isolated) {
    return 'lit';
  }

  if (!input.occlusion) {
    return 'xray';
  }

  if (input.occlusion.bone) {
    return 'xray';
  }

  if (input.occlusion.muscle && input.backgroundOpacity > POSITION_HINT_CLEAR_OPACITY) {
    return 'xray';
  }

  return 'lit';
}

export function positionHintState(hints: readonly PositionHint[]): PositionHintState {
  if (hints.length === 0) {
    return 'none';
  }

  return hints.some((hint) => hint === 'xray') ? 'xray' : 'lit';
}

/**
 * 从相机射向目标中心，看骨骼或其他肌肉是否挡在受光表面前面。
 * 看不见的网格不参与，独立查看里藏起的肌肉因此不会继续算作挡住。
 */
export function occlusionBetween(
  cameraPosition: Vector3,
  target: Mesh,
  bones: readonly Object3D[],
  muscles: readonly Object3D[],
  raycaster: Raycaster,
): MeshOcclusion {
  target.updateWorldMatrix(true, false);
  new Box3().setFromObject(target).getCenter(center);
  direction.copy(center).sub(cameraPosition);
  const span = direction.length();

  if (span < 1e-5) {
    return { bone: false, muscle: false };
  }

  direction.multiplyScalar(1 / span);
  const previousNear = raycaster.near;
  const previousFar = raycaster.far;
  const previousFirst = raycaster.firstHitOnly;
  raycaster.set(cameraPosition, direction);
  raycaster.near = 0;
  raycaster.far = span + 0.01;
  raycaster.firstHitOnly = true;

  const targetHit = raycaster.intersectObject(target, false)[0];
  const limit = targetHit?.distance ?? span;
  const boneHit = raycaster.intersectObjects(
    bones.filter((mesh) => mesh.visible),
    false,
  )[0];
  const muscleHit = raycaster.intersectObjects(
    muscles.filter((mesh) => mesh !== target && mesh.visible),
    false,
  )[0];

  raycaster.near = previousNear;
  raycaster.far = previousFar;
  raycaster.firstHitOnly = previousFirst;
  const epsilon = 1e-3;

  return {
    bone: boneHit != null && boneHit.distance < limit - epsilon,
    muscle: muscleHit != null && muscleHit.distance < limit - epsilon,
  };
}
