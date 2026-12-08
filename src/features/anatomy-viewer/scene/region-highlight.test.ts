import { describe, expect, it } from 'vitest';
import { structureIdsForRegion } from './region-highlight';

describe('structureIdsForRegion', () => {
  it('胸、肩、背、上臂各自用名录里的结构，不把邻区算进来', () => {
    const chest = new Set(structureIdsForRegion('胸'));
    const shoulder = new Set(structureIdsForRegion('肩'));
    const back = new Set(structureIdsForRegion('背'));
    const upperArm = new Set(structureIdsForRegion('上臂'));

    expect(chest.has('bp3d:BP9095')).toBe(true);
    expect(chest.has('bp3d:BP8323')).toBe(true);
    expect(chest.has('bp3d:BP9075')).toBe(false);
    expect(chest.has('bp3d:BP8225')).toBe(false);

    expect(shoulder.has('bp3d:BP9075')).toBe(true);
    expect(shoulder.has('bp3d:BP9095')).toBe(false);

    expect(back.has('bp3d:BP8225')).toBe(true);
    expect(back.has('bp3d:BP9095')).toBe(false);
    expect(back.has('bp3d:BP9075')).toBe(false);

    expect(upperArm.has('bp3d:BP9075')).toBe(false);
    expect(upperArm.size).toBeGreaterThan(0);
    expect([...chest].some((id) => shoulder.has(id))).toBe(false);
    expect([...chest].some((id) => back.has(id))).toBe(false);
  });
});
