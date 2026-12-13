import { BoxGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { catalogStructureIdFromHit } from './pick-structure';

describe('catalogStructureIdFromHit', () => {
  it('肌肉返回目录结构 ID，空白和骨骼返回 null', () => {
    const muscle = new Mesh(new BoxGeometry());
    const bone = new Mesh(new BoxGeometry());
    const ids = new Map<Mesh, string>([[muscle, 'bp3d:BP5582']]);

    expect(catalogStructureIdFromHit(muscle, ids)).toBe('bp3d:BP5582');
    expect(catalogStructureIdFromHit(bone, ids)).toBeNull();
    expect(catalogStructureIdFromHit(null, ids)).toBeNull();

    muscle.geometry.dispose();
    bone.geometry.dispose();
  });
});
