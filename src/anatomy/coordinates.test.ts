import { Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { sourceMillimetersToSceneMeters } from './coordinates';
import { applySourceAxes } from '../features/anatomy-viewer/scene/source-axes';

describe('source axes', () => {
  it('把 Z 向上的毫米点换成 Y 向上的米，源前方落到 -Z', () => {
    const root = new Object3D();
    const point = new Object3D();
    point.position.set(120, 40, 1500);
    root.add(point);
    applySourceAxes(root);

    const world = point.getWorldPosition(new Vector3());
    const expected = sourceMillimetersToSceneMeters(120, 40, 1500);

    expect(world.x).toBeCloseTo(expected[0]);
    expect(world.y).toBeCloseTo(expected[1]);
    expect(world.z).toBeCloseTo(expected[2]);
    expect(world.z).toBeLessThan(0);
  });
});
