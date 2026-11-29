import { describe, expect, it } from 'vitest';
import { restoreGltfMeshName, sideFromMeshName, slugStructureName } from './mesh-name';

describe('restoreGltfMeshName', () => {
  it('把下划线换回空格，并保留分片后缀', () => {
    expect(restoreGltfMeshName('external_anal_sphincter_(2)')).toBe('external anal sphincter (2)');
    expect(restoreGltfMeshName('left_digastric_(3)')).toBe('left digastric (3)');
  });

  it('已经是源名称时保持不变', () => {
    expect(restoreGltfMeshName('external anal sphincter (2)')).toBe('external anal sphincter (2)');
  });
});

describe('slugStructureName', () => {
  it('把分片后缀收成编号，而不是丢掉', () => {
    expect(slugStructureName('external anal sphincter')).toBe('external-anal-sphincter');
    expect(slugStructureName('external anal sphincter (2)')).toBe('external-anal-sphincter-2');
    expect(slugStructureName('sesamoid bone of left foot (2)')).toBe('sesamoid-bone-of-left-foot-2');
  });
});

describe('sideFromMeshName', () => {
  it('识别左右和中线', () => {
    expect(sideFromMeshName('clavicular part of left pectoralis major')).toBe('left');
    expect(sideFromMeshName('right serratus anterior')).toBe('right');
    expect(sideFromMeshName('diaphragm')).toBe('midline');
    expect(sideFromMeshName('left and right confusion')).toBeNull();
  });
});
