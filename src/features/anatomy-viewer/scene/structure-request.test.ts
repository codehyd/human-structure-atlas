import { describe, expect, it } from 'vitest';
import { resolveStructureRequest } from './structure-request';

const meshes = new Set(['bp3d:BP9095']);

describe('resolveStructureRequest', () => {
  it('网格还没绑上时先记下合法结构 ID', () => {
    expect(resolveStructureRequest(false, 'bp3d:BP9095', meshes)).toEqual({
      kind: 'pending',
      structureId: 'bp3d:BP9095',
    });
  });

  it('不在网格表里的 ID 绑定后仍然忽略', () => {
    expect(resolveStructureRequest(true, 'missing', meshes)).toEqual({ kind: 'ignore' });
  });

  it('绑定后应用表里有的 ID，null 用来清除', () => {
    expect(resolveStructureRequest(true, 'bp3d:BP9095', meshes)).toEqual({
      kind: 'apply',
      structureId: 'bp3d:BP9095',
    });
    expect(resolveStructureRequest(true, null, meshes)).toEqual({ kind: 'apply', structureId: null });
  });
});
