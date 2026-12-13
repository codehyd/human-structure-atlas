import type { Mesh } from 'three';

/**
 * 反向点击网格时用目录结构 ID。
 * 空白没有命中，骨骼不在目录表里，两者都返回 null，保留原选择。
 */
export function catalogStructureIdFromHit(hit: Mesh | null, idByMesh: ReadonlyMap<Mesh, string>): string | null {
  if (!hit) {
    return null;
  }

  return idByMesh.get(hit) ?? null;
}
