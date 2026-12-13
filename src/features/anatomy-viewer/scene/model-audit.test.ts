import { readFileSync } from 'node:fs';
import { Box3, Group, Mesh, Raycaster, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { buildStructureCatalog, meshSourceName, parseMeshMapping } from '../../../anatomy';
import models from './models.json';
import { attachSourceNames, parsePackedGltf } from '../../../core/three';
import { measureLoadedPose } from './pose-metrics';
import { applySourceAxes, plantFeet } from './source-axes';

describe('locked Body Explorer meshes', () => {
  it.each(['original', 'lite', 'full'] as const)('%s 网格、结构 ID 和正面射线互相吻合', async (quality) => {
    const mapping = parseMeshMapping(
      JSON.parse(readFileSync(new URL('../../../../public/mesh_mapping.json', import.meta.url), 'utf8')),
    );
    const catalog = buildStructureCatalog(mapping);
    const load = async (name: 'anatomy' | 'skeleton') => {
      const base = new URL('../../../../public/', import.meta.url);
      if (quality === 'original') return parseGlb(new URL(name + '.glb', base));
      const asset = models[quality][name];
      const bytes = readFileSync(new URL(asset.file, base));
      expect(bytes.length).toBe(asset.bytes);
      return (await parsePackedGltf(Uint8Array.from(bytes).buffer)).scene;
    };
    const muscleRoot = await load('anatomy');
    const boneRoot = await load('skeleton');
    const body = new Group();
    body.add(muscleRoot, boneRoot);
    applySourceAxes(body);
    const footLift = plantFeet(body);

    const muscleMeshes = collectMeshes(muscleRoot);
    const boneMeshes = collectMeshes(boneRoot);
    const named = muscleMeshes.map((mesh) => ({ name: meshSourceName(mesh), mesh }));
    const muscleNames = named.map((entry) => entry.name);
    const unmapped = muscleNames.filter((name) => !catalog.byMeshName.has(name));
    const seen = new Set(muscleNames);
    const missing = [...catalog.byMeshName.keys()].filter((name) => !seen.has(name));
    const pose = measureLoadedPose(body, named);

    const leftHit = hitName(muscleMeshes, 'clavicular part of left pectoralis major', pose.frontSign);
    const rightHit = hitName(muscleMeshes, 'clavicular part of right pectoralis major', pose.frontSign);
    const leftClavicularSurface = frontVisibility(muscleMeshes, 'clavicular part of left pectoralis major', pose.frontSign);
    const leftSternocostalSurface = frontVisibility(muscleMeshes, 'sternocostal part of left pectoralis major', pose.frontSign);
    const leftDeltoidSurface = anteriorHit(muscleMeshes, 'clavicular part of left deltoid', pose.frontSign);
    const leftOverlap = overlapFirstHits(
      muscleMeshes,
      'clavicular part of left pectoralis major',
      'clavicular part of left deltoid',
      pose.frontSign,
    );
    const rightOverlap = overlapFirstHits(
      muscleMeshes,
      'clavicular part of right pectoralis major',
      'clavicular part of right deltoid',
      pose.frontSign,
    );
    const landmarks = ['body of sternum', 'left scapula', 'occipital bone', 'left nasal bone', 'left calcaneus'].map(
      (name) => ({ name, z: meanZ(boneMeshes, name) }),
    );

    console.info(
      JSON.stringify({
        muscles: muscleMeshes.length,
        bones: boneMeshes.length,
        unmapped,
        missing: missing.length,
        heightMeters: pose.heightMeters,
        frontSign: pose.frontSign,
        armpit: pose.armpit,
        leftHit,
        rightHit,
        leftClavicularSurface,
        leftSternocostalSurface,
        leftDeltoidSurface,
        leftOverlap,
        rightOverlap,
        footLift,
        landmarks,
        bounds: {
          min: pose.bounds.min.toArray(),
          max: pose.bounds.max.toArray(),
        },
      }),
    );

    expect(catalog.issues).toEqual([]);
    expect(muscleMeshes).toHaveLength(467);
    expect(boneMeshes).toHaveLength(201);
    expect(unmapped).toEqual([]);
    expect(missing).toEqual([]);
    const sternum = landmarks.find((landmark) => landmark.name === 'body of sternum')?.z;
    const scapula = landmarks.find((landmark) => landmark.name === 'left scapula')?.z;

    expect(pose.heightMeters).toBeGreaterThan(1.5);
    expect(pose.heightMeters).toBeLessThan(1.9);
    expect(sternum).toBeTypeOf('number');
    expect(scapula).toBeTypeOf('number');
    expect(sternum ?? 0).toBeGreaterThan(scapula ?? 0);
    expect(pose.frontSign).toBe(1);
    expect(pose.bounds.min.y).toBeCloseTo(0, 3);
    expect(leftOverlap.samples).toBeGreaterThan(0);
    expect(rightOverlap.samples).toBeGreaterThan(0);
    expect(leftOverlap.pecFirst + leftOverlap.deltoidFirst).toBeGreaterThan(0);
    expect(rightOverlap.pecFirst + rightOverlap.deltoidFirst).toBeGreaterThan(0);
    expect(pose.armpit.every((gap) => gap.measured && gap.sufficient)).toBe(true);
    expect(leftHit).toContain('left');
    expect(rightHit).toContain('right');
    expect(leftSternocostalSurface.selfHits).toBeGreaterThan(0);
    expect(leftClavicularSurface.selfHits).toBeGreaterThan(0);
    expect(leftDeltoidSurface).toContain('deltoid');
  }, 120000);
});

async function parseGlb(url: URL): Promise<Group> {
  const file = readFileSync(url);
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  const gltf = await new GLTFLoader().parseAsync(buffer, '');
  attachSourceNames(gltf);
  return gltf.scene;
}

function collectMeshes(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    if ((object as Mesh).isMesh) {
      meshes.push(object as Mesh);
    }
  });
  return meshes;
}

function meanZ(meshes: readonly Mesh[], sourceName: string): number | null {
  const mesh = meshes.find((entry) => meshSourceName(entry) === sourceName);
  const position = mesh?.geometry.getAttribute('position');

  if (!mesh || !position || position.count === 0) {
    return null;
  }

  let sum = 0;
  const point = new Vector3();

  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index);
    point.applyMatrix4(mesh.matrixWorld);
    sum += point.z;
  }

  return sum / position.count;
}

function frontVisibility(
  meshes: readonly Mesh[],
  sourceName: string,
  frontSign: 1 | -1,
): { samples: number; selfHits: number } {
  const mesh = meshes.find((entry) => meshSourceName(entry) === sourceName);
  const position = mesh?.geometry.getAttribute('position');

  if (!mesh || !position) {
    return { samples: 0, selfHits: 0 };
  }

  const point = new Vector3();
  const stride = Math.max(1, Math.floor(position.count / 40));
  let samples = 0;
  let selfHits = 0;

  for (let index = 0; index < position.count; index += stride) {
    point.fromBufferAttribute(position, index);
    point.applyMatrix4(mesh.matrixWorld);
    const origin = point.clone();
    origin.z += frontSign * 0.5;
    const raycaster = new Raycaster(origin, point.clone().sub(origin).normalize(), 0, 1);
    const hit = raycaster.intersectObjects(meshes as Mesh[], false)[0];
    samples += 1;

    if (hit && meshSourceName(hit.object) === sourceName) {
      selfHits += 1;
    }
  }

  return { samples, selfHits };
}

function anteriorHit(meshes: readonly Mesh[], sourceName: string, frontSign: 1 | -1): string {
  const mesh = meshes.find((entry) => meshSourceName(entry) === sourceName);
  const position = mesh?.geometry.getAttribute('position');

  if (!mesh || !position) {
    return '';
  }

  const point = new Vector3();
  const closest = new Vector3();
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index);
    point.applyMatrix4(mesh.matrixWorld);
    const score = point.z * frontSign;

    if (score > bestScore) {
      bestScore = score;
      closest.copy(point);
    }
  }

  const origin = closest.clone();
  origin.z += frontSign * 0.5;
  const raycaster = new Raycaster(origin, closest.clone().sub(origin).normalize(), 0, 1);
  const hit = raycaster.intersectObjects(meshes as Mesh[], false)[0];
  return hit ? meshSourceName(hit.object) : '';
}

function overlapFirstHits(
  meshes: readonly Mesh[],
  pecName: string,
  deltoidName: string,
  frontSign: 1 | -1,
): { samples: number; pecFirst: number; deltoidFirst: number; other: number; otherNames: Record<string, number> } {
  const pec = meshes.find((mesh) => meshSourceName(mesh) === pecName);
  const deltoid = meshes.find((mesh) => meshSourceName(mesh) === deltoidName);

  if (!pec || !deltoid) {
    return { samples: 0, pecFirst: 0, deltoidFirst: 0, other: 0, otherNames: {} };
  }

  const shared = new Box3().setFromObject(pec).intersect(new Box3().setFromObject(deltoid));
  const spanX = shared.max.x - shared.min.x;
  const spanY = shared.max.y - shared.min.y;

  if (spanX <= 0 || spanY <= 0) {
    return { samples: 0, pecFirst: 0, deltoidFirst: 0, other: 0, otherNames: {} };
  }

  const steps = 12;
  const direction = new Vector3(0, 0, -frontSign);
  const origin = new Vector3();
  let samples = 0;
  let pecFirst = 0;
  let deltoidFirst = 0;
  let other = 0;
  const otherNames: Record<string, number> = {};

  for (let ix = 0; ix < steps; ix += 1) {
    for (let iy = 0; iy < steps; iy += 1) {
      origin.set(
        shared.min.x + ((ix + 0.5) / steps) * spanX,
        shared.min.y + ((iy + 0.5) / steps) * spanY,
        frontSign > 0 ? shared.max.z + 0.4 : shared.min.z - 0.4,
      );
      const raycaster = new Raycaster(origin, direction, 0, 1);
      const hit = raycaster.intersectObjects(meshes as Mesh[], false)[0];
      const name = hit ? meshSourceName(hit.object) : '';
      samples += 1;

      if (name === pecName) {
        pecFirst += 1;
      } else if (name === deltoidName) {
        deltoidFirst += 1;
      } else {
        other += 1;
        const label = name || '(空)';
        otherNames[label] = (otherNames[label] ?? 0) + 1;
      }
    }
  }

  return { samples, pecFirst, deltoidFirst, other, otherNames };
}

function hitName(meshes: readonly Mesh[], sourceName: string, frontSign: 1 | -1): string {
  const target = meshes.find((mesh) => meshSourceName(mesh) === sourceName);

  if (!target) {
    return '';
  }

  const center = new Box3().setFromObject(target).getCenter(new Vector3());
  const origin = center.clone();
  origin.z += frontSign * 3;
  const raycaster = new Raycaster(origin, center.clone().sub(origin).normalize(), 0, 6);
  const hit = raycaster.intersectObjects(meshes as Mesh[], false)[0];
  return hit ? meshSourceName(hit.object) : '';
}
