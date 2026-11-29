import { Material, Object3D, type BufferGeometry, type Mesh } from 'three';

type GeometryWithTree = BufferGeometry & { boundsTree?: unknown };

/** 释放网格上的几何体、BVH 和材质。共享资源只释放一次。 */
export function disposeObjectTree(root: Object3D): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();

  root.traverse((object) => {
    const mesh = object as Mesh;

    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }

    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

      for (const material of list) {
        materials.add(material);
      }
    }
  });

  for (const geometry of geometries) {
    (geometry as GeometryWithTree).boundsTree = undefined;
    geometry.dispose();
  }

  for (const material of materials) {
    material.dispose();
  }
}
