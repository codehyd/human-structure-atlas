import { BoxGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  POSITION_HINT_CLEAR_OPACITY,
  occlusionBetween,
  positionHintForMesh,
  positionHintState,
} from './position-hint';

describe('positionHintForMesh', () => {
  it('肌肉挡住且背景还比较实时保留位置提示，变透后改成受光表面', () => {
    expect(
      positionHintForMesh({
        isolated: false,
        backgroundOpacity: 0.5,
        occlusion: { bone: false, muscle: true },
      }),
    ).toBe('xray');

    expect(
      positionHintForMesh({
        isolated: false,
        backgroundOpacity: POSITION_HINT_CLEAR_OPACITY,
        occlusion: { bone: false, muscle: true },
      }),
    ).toBe('lit');
  });

  it('只剩骨骼挡住时，肌肉已经透掉也保留位置提示', () => {
    expect(
      positionHintForMesh({
        isolated: false,
        backgroundOpacity: 0.08,
        occlusion: { bone: true, muscle: true },
      }),
    ).toBe('xray');
  });

  it('没有挡住就不叠平坦穿透色', () => {
    expect(
      positionHintForMesh({
        isolated: false,
        backgroundOpacity: 1,
        occlusion: { bone: false, muscle: false },
      }),
    ).toBe('lit');
  });

  it('独立查看始终是受光表面', () => {
    expect(
      positionHintForMesh({
        isolated: true,
        backgroundOpacity: 1,
        occlusion: { bone: true, muscle: true },
      }),
    ).toBe('lit');
  });
});

describe('positionHintState', () => {
  it('没有选中是 none，有一块仍在提示就是 xray', () => {
    expect(positionHintState([])).toBe('none');
    expect(positionHintState(['lit', 'lit'])).toBe('lit');
    expect(positionHintState(['lit', 'xray'])).toBe('xray');
  });
});

describe('occlusionBetween', () => {
  it('骨骼或其他肌肉在相机和目标之间算挡住，藏起的网格不算', () => {
    const material = new MeshBasicMaterial();
    const target = new Mesh(new BoxGeometry(1, 1, 1), material);
    target.position.set(0, 0, 0);
    target.updateMatrixWorld(true);

    const bone = new Mesh(new BoxGeometry(1, 1, 0.2), material);
    bone.position.set(0, 0, 2);
    bone.updateMatrixWorld(true);

    const muscle = new Mesh(new BoxGeometry(1, 1, 0.2), material);
    muscle.position.set(0, 0, 3);
    muscle.updateMatrixWorld(true);

    const camera = new Vector3(0, 0, 6);
    const raycaster = new Raycaster();
    raycaster.far = 40;

    expect(occlusionBetween(camera, target, [bone], [muscle, target], raycaster)).toEqual({
      bone: true,
      muscle: true,
    });

    muscle.visible = false;
    bone.visible = false;

    expect(occlusionBetween(camera, target, [bone], [muscle, target], raycaster)).toEqual({
      bone: false,
      muscle: false,
    });
    expect(raycaster.far).toBe(40);

    target.geometry.dispose();
    bone.geometry.dispose();
    muscle.geometry.dispose();
    material.dispose();
  });
});
