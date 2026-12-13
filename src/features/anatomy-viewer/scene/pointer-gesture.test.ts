import { describe, expect, it } from 'vitest';
import {
  cameraActionForGesture,
  CLICK_DRAG_THRESHOLD_PX,
  createPointerGestureTracker,
  dollyFactorFromPinch,
  isClickGesture,
  orbitDegreesFromPixels,
  TOUCH_TAP_SLOP_PX,
  type GesturePointer,
} from './pointer-gesture';

function pointer(id: number, x: number, y: number, pointerType = 'touch'): GesturePointer {
  return { pointerId: id, x, y, pointerType };
}

describe('isClickGesture', () => {
  it('4 像素以内算点击，超过则算旋转', () => {
    expect(isClickGesture(0, false)).toBe(true);
    expect(isClickGesture(CLICK_DRAG_THRESHOLD_PX, false)).toBe(true);
    expect(isClickGesture(CLICK_DRAG_THRESHOLD_PX + 0.1, false)).toBe(false);
    expect(isClickGesture(1, true)).toBe(false);
  });
});

describe('orbitDegreesFromPixels', () => {
  it('画布高度那么多的水平位移等于转一圈', () => {
    expect(orbitDegreesFromPixels(360, -180, 360)).toEqual({ yawDeg: 360, pitchDeg: -180 });
    expect(orbitDegreesFromPixels(10, 4, 0)).toEqual({ yawDeg: 0, pitchDeg: 0 });
  });
});

describe('dollyFactorFromPinch', () => {
  it('两指张开拉近，合拢推远', () => {
    expect(dollyFactorFromPinch(100, 200)).toBe(0.5);
    expect(dollyFactorFromPinch(200, 100)).toBe(2);
    expect(dollyFactorFromPinch(0, 40)).toBe(1);
  });
});

describe('cameraActionForGesture', () => {
  it('只有轻点会选中，拖动和捏合保留相机，取消则还原', () => {
    expect(cameraActionForGesture('tap')).toBe('select');
    expect(cameraActionForGesture('rotate')).toBe('keep');
    expect(cameraActionForGesture('pinch')).toBe('keep');
    expect(cameraActionForGesture('cancelled')).toBe('restore');
  });

  it('只有 tap 才选中，旋转和捏合结束不清除', () => {
    expect(cameraActionForGesture('tap')).toBe('select');
    expect(cameraActionForGesture('rotate')).toBe('keep');
    expect(cameraActionForGesture('pinch')).toBe('keep');
  });
});

describe('createPointerGestureTracker', () => {
  it('触屏在 10 像素内抬手是轻点，鼠标超过 4 像素就是旋转', () => {
    const touch = createPointerGestureTracker();
    touch.pointerDown(pointer(1, 0, 0), true);
    expect(touch.pointerMove(pointer(1, 8, 3))).toBeNull();
    expect(touch.pointerUp(pointer(1, 8, 3))).toEqual({ kind: 'tap', x: 8, y: 3 });

    const mouse = createPointerGestureTracker();
    mouse.pointerDown(pointer(1, 0, 0, 'mouse'), true);
    expect(mouse.pointerMove(pointer(1, 8, 0, 'mouse'))).toEqual({ kind: 'rotate', dx: 8, dy: 0 });
    expect(mouse.pointerUp(pointer(1, 8, 0, 'mouse'))).toEqual({ kind: 'rotate', x: 8, y: 0 });
  });

  it('单指超过触屏阈值后旋转，回到起点也不选中', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 10, 20), true);
    expect(tracker.pointerMove(pointer(1, 10 + TOUCH_TAP_SLOP_PX, 20))).toBeNull();
    expect(tracker.pointerMove(pointer(1, 32, 24))).toEqual({ kind: 'rotate', dx: 12, dy: 4 });
    expect(tracker.pointerMove(pointer(1, 10, 20))).toEqual({ kind: 'rotate', dx: -22, dy: -4 });
    expect(tracker.pointerUp(pointer(1, 10, 20))).toEqual({ kind: 'rotate', x: 10, y: 20 });
  });

  it('双指捏合结束不选中，主指针几乎不动也一样', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 0, 0), true);
    tracker.pointerDown(pointer(2, 100, 0), true);
    expect(tracker.pointerMove(pointer(2, 180, 0))).toEqual({ kind: 'pinch', factor: 100 / 180 });
    expect(tracker.pointerUp(pointer(1, 1, 1))).toBeNull();
    expect(tracker.pointerUp(pointer(2, 180, 0))).toEqual({ kind: 'pinch', x: 180, y: 0 });
  });

  it('两指按下后不移动就抬起，仍然不是轻点', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 0, 0), true);
    tracker.pointerDown(pointer(2, 80, 0), true);
    expect(tracker.pointerUp(pointer(2, 80, 0))).toBeNull();
    expect(tracker.pointerUp(pointer(1, 0, 0))).toEqual({ kind: 'pinch', x: 0, y: 0 });
  });

  it('还没超过阈值时被取消，不算轻点', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 4, 5), true);
    expect(tracker.pointerCancel(pointer(1, 6, 5))).toEqual({ kind: 'cancelled', x: 6, y: 5 });
  });

  it('已经在旋转时被取消，保留旋转而不是选中', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 0, 0), true);
    tracker.pointerMove(pointer(1, 24, 0));
    expect(tracker.pointerCancel(pointer(1, 24, 0))).toEqual({ kind: 'rotate', x: 24, y: 0 });
  });

  it('列表上的指针不会带动画布，画布轻点仍可选中', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 0, 0), true);
    tracker.pointerDown(pointer(2, 0, 0), false);
    expect(tracker.pointerMove(pointer(2, 0, 120))).toBeNull();
    expect(tracker.pointerUp(pointer(1, 3, 2))).toEqual({ kind: 'tap', x: 3, y: 2 });
    expect(tracker.pointerUp(pointer(2, 0, 120))).toBeNull();

    tracker.pointerDown(pointer(3, 0, 0), false);
    tracker.pointerMove(pointer(3, 40, 0));
    expect(tracker.pointerUp(pointer(3, 40, 0))).toBeNull();
    tracker.pointerDown(pointer(4, 8, 8), true);
    expect(tracker.pointerUp(pointer(4, 9, 8))).toEqual({ kind: 'tap', x: 9, y: 8 });
  });

  it('捏合结束后的下一次单指轻点可以选中', () => {
    const tracker = createPointerGestureTracker();
    tracker.pointerDown(pointer(1, 0, 0), true);
    tracker.pointerDown(pointer(2, 50, 0), true);
    tracker.pointerUp(pointer(1, 0, 0));
    tracker.pointerUp(pointer(2, 50, 0));
    tracker.pointerDown(pointer(3, 10, 10), true);
    expect(tracker.pointerUp(pointer(3, 12, 11))).toEqual({ kind: 'tap', x: 12, y: 11 });
  });
});
