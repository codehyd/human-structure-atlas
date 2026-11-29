import { Box3, Object3D, Vector3, type Mesh } from 'three';
import { sideFromMeshName } from '../../../anatomy/mesh-name';
import {
  frontSignFromDepth,
  isBack,
  isChest,
  isTorsoSilhouette,
  isUpperArm,
  measureArmpitGap,
  type ArmpitGap,
  type SamplePoint,
} from './armpit';

export interface NamedMesh {
  name: string;
  mesh: Mesh;
}

export interface PoseMeasurement {
  bounds: Box3;
  frontSign: 1 | -1;
  heightMeters: number;
  armpit: ArmpitGap[];
}

const vector = new Vector3();

/**
 * 在轴变换之后量正面方向、身高和腋窝投影缝。
 *
 * 调用前模型的世界矩阵要已经更新。这里不移动顶点。
 * 腋窝带取身高的 62%–78%，大约从肘到腋窝。
 */
export function measureLoadedPose(body: Object3D, meshes: readonly NamedMesh[]): PoseMeasurement {
  const bounds = new Box3().setFromObject(body);
  const heightMeters = bounds.max.y - bounds.min.y;
  const depth = Math.max(bounds.max.z - bounds.min.z, 0.001);
  const centerZ = (bounds.max.z + bounds.min.z) / 2;
  const chestZ = meanAxis(pointsOf(meshes, isChest), 'z');
  const backZ = meanAxis(pointsOf(meshes, isBack), 'z');
  const frontSign = chestZ === undefined || backZ === undefined ? -1 : frontSignFromDepth(chestZ, backZ);
  const leftX = meanAxis(pointsOf(meshes, (name) => isChest(name) && sideFromMeshName(name) === 'left'), 'x');
  const rightX = meanAxis(pointsOf(meshes, (name) => isChest(name) && sideFromMeshName(name) === 'right'), 'x');
  const leftIsPositive = (leftX ?? 1) >= (rightX ?? -1);
  const yMin = bounds.min.y + heightMeters * 0.62;
  const yMax = bounds.min.y + heightMeters * 0.78;

  const armpit = (['left', 'right'] as const).map((side) => {
    const lateralSign: 1 | -1 = side === 'left' ? (leftIsPositive ? 1 : -1) : leftIsPositive ? -1 : 1;

    return measureArmpitGap({
      side,
      lateralSign,
      torso: pointsOf(meshes, (name) => isTorsoSilhouette(name) && sideFromMeshName(name) === side),
      arm: pointsOf(meshes, (name) => isUpperArm(name) && sideFromMeshName(name) === side),
      yMin,
      yMax,
      frontSign,
      centerZ,
      depth,
    });
  });

  return { bounds, frontSign, heightMeters, armpit };
}

function pointsOf(meshes: readonly NamedMesh[], predicate: (name: string) => boolean): SamplePoint[] {
  const points: SamplePoint[] = [];

  for (const entry of meshes) {
    if (!predicate(entry.name)) {
      continue;
    }

    points.push(...sampleMesh(entry.mesh));
  }

  return points;
}

function sampleMesh(mesh: Mesh): SamplePoint[] {
  const position = mesh.geometry.getAttribute('position');

  if (!position) {
    return [];
  }

  const stride = Math.max(1, Math.floor(position.count / 700));
  const points: SamplePoint[] = [];

  for (let index = 0; index < position.count; index += stride) {
    vector.fromBufferAttribute(position, index);
    vector.applyMatrix4(mesh.matrixWorld);
    points.push({ x: vector.x, y: vector.y, z: vector.z });
  }

  return points;
}

function meanAxis(points: readonly SamplePoint[], axis: 'x' | 'z'): number | undefined {
  if (points.length === 0) {
    return undefined;
  }

  let sum = 0;

  for (const point of points) {
    sum += point[axis];
  }

  return sum / points.length;
}
