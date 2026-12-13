import { describe, expect, it } from 'vitest';
import {
  FOCUS_FLIGHT_MS,
  FOCUS_SAFE_INSETS,
  focusEase,
  focusFlightDuration,
  focusFlightShouldCancel,
  frameFocusedSelection,
} from './focus-frame';

describe('focusFlightShouldCancel', () => {
  it('拖动、捏合、再次聚焦和重置打断动画，轻点不打断', () => {
    expect(focusFlightShouldCancel('drag')).toBe(true);
    expect(focusFlightShouldCancel('pinch')).toBe(true);
    expect(focusFlightShouldCancel('refocus')).toBe(true);
    expect(focusFlightShouldCancel('reset')).toBe(true);
    expect(focusFlightShouldCancel('tap')).toBe(false);
  });
});

describe('focusFlightDuration', () => {
  it('减少动态效果时直接到位', () => {
    expect(focusFlightDuration(true)).toBe(0);
    expect(focusFlightDuration(false)).toBe(FOCUS_FLIGHT_MS);
  });
});

describe('focusEase', () => {
  it('起点不动，结束时到位', () => {
    expect(focusEase(0)).toBe(0);
    expect(focusEase(1)).toBe(1);
    expect(focusEase(0.5)).toBeGreaterThan(0.5);
  });
});

describe('frameFocusedSelection', () => {
  const selection = {
    minX: -0.1,
    maxX: 0.1,
    minY: 1.2,
    maxY: 1.4,
    minZ: -0.05,
    maxZ: 0.05,
  };

  it('留在当前观看的那一面', () => {
    const pose = frameFocusedSelection({
      selection,
      camera: { x: 0, y: 1.3, z: -3 },
      target: { x: 0, y: 0.9, z: 0 },
      viewportWidth: 1200,
      viewportHeight: 800,
      fovDeg: 32,
      insets: FOCUS_SAFE_INSETS,
    });

    expect(pose).not.toBeNull();

    if (!pose) {
      return;
    }

    const viewZ = pose.position.z - pose.target.z;
    expect(viewZ).toBeLessThan(0);
    expect(pose.position.z).toBeLessThan(0);
  });

  it('底部工具区把目标压低，肌肉出现在更靠上的安全区', () => {
    const pose = frameFocusedSelection({
      selection,
      camera: { x: 0, y: 1.3, z: -3 },
      target: { x: 0, y: 1.3, z: 0 },
      viewportWidth: 1200,
      viewportHeight: 800,
      fovDeg: 32,
      insets: { left: 0, right: 0, top: 0, bottom: 200 },
    });

    expect(pose).not.toBeNull();
    expect(pose?.target.y).toBeLessThan(1.3);
  });

  it('左侧空隙把注视点往侧栏对面推', () => {
    const pose = frameFocusedSelection({
      selection,
      camera: { x: 0, y: 1.3, z: -3 },
      target: { x: 0, y: 1.3, z: 0 },
      viewportWidth: 1200,
      viewportHeight: 800,
      fovDeg: 32,
      insets: { left: 240, right: 0, top: 0, bottom: 0 },
    });

    expect(pose).not.toBeNull();
    expect(pose?.target.x).toBeGreaterThan(0);
  });
});
