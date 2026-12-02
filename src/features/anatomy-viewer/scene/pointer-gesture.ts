/** 鼠标按下后移动超过这个距离就当成旋转，不再当作点击。单位 CSS 像素。 */
export const CLICK_DRAG_THRESHOLD_PX = 4;

/** 手指按下时的抖动比鼠标大，轻点允许的位移。单位 CSS 像素。 */
export const TOUCH_TAP_SLOP_PX = 10;

export function tapSlopPx(pointerType: string): number {
  return pointerType === 'touch' ? TOUCH_TAP_SLOP_PX : CLICK_DRAG_THRESHOLD_PX;
}

/** 单指且位移不超过阈值时，松手才选中。双指缩放不选中。 */
export function isClickGesture(
  distancePx: number,
  multiTouch: boolean,
  slopPx = CLICK_DRAG_THRESHOLD_PX,
): boolean {
  return !multiTouch && distancePx <= slopPx;
}

/**
 * 与 OrbitControls 触屏旋转同一套换算：像素位移 / 画布高度 × 360°。
 * 向右、向下为正。
 */
export function orbitDegreesFromPixels(
  dx: number,
  dy: number,
  canvasHeight: number,
): { yawDeg: number; pitchDeg: number } {
  if (!(canvasHeight > 0)) {
    return { yawDeg: 0, pitchDeg: 0 };
  }

  return {
    yawDeg: (dx / canvasHeight) * 360,
    pitchDeg: (dy / canvasHeight) * 360,
  };
}

/**
 * 两指张合换成沿视线的距离系数。
 * 张开（span 变大）返回小于 1，相机拉近；合拢则大于 1。
 */
export function dollyFactorFromPinch(previousSpan: number, nextSpan: number): number {
  if (!(previousSpan > 0) || !(nextSpan > 0)) {
    return 1;
  }

  const factor = previousSpan / nextSpan;

  if (!Number.isFinite(factor)) {
    return 1;
  }

  return Math.min(4, Math.max(0.25, factor));
}

export type GestureKind = 'tap' | 'rotate' | 'pinch' | 'cancelled';

/** 抬手后相机怎么处理：轻点要还原再拾取，拖动和捏合保留，取消则撤掉没超过阈值的抖动。 */
export type GestureCameraAction = 'select' | 'keep' | 'restore';

export function cameraActionForGesture(kind: GestureKind): GestureCameraAction {
  if (kind === 'tap') {
    return 'select';
  }

  if (kind === 'cancelled') {
    return 'restore';
  }

  return 'keep';
}

export interface GesturePointer {
  pointerId: number;
  x: number;
  y: number;
  pointerType: string;
}

export interface GestureJoin {
  /** 这个指针属于画布手势。列表上的指针为 false。 */
  tracked: boolean;
  /** 一段新手势的第一根指针。调用方此时记下相机。 */
  started: boolean;
}

export type GestureMotion =
  | { kind: 'rotate'; dx: number; dy: number }
  | { kind: 'pinch'; factor: number };

export interface GestureEnd {
  kind: GestureKind;
  x: number;
  y: number;
}

interface TrackedPointer {
  id: number;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  originX: number;
  originY: number;
  slop: number;
}

/**
 * 记录一段画布手势。
 *
 * 一旦移动超过阈值，或出现第二根画布指针，整段都不再是轻点，
 * 即使手指最后回到起点也一样。没落在画布上的指针（例如列表滚动）不参与。
 */
export function createPointerGestureTracker() {
  const pointers = new Map<number, TrackedPointer>();
  const foreign = new Set<number>();
  let pinched = false;
  let dragged = false;

  const finish = (kind: GestureKind, x: number, y: number): GestureEnd => {
    pointers.clear();
    pinched = false;
    dragged = false;
    return { kind, x, y };
  };

  const committedKind = (): GestureKind => {
    if (pinched) {
      return 'pinch';
    }

    if (dragged) {
      return 'rotate';
    }

    return 'tap';
  };

  const parkRemainingFinger = (): void => {
    if (pointers.size !== 1) {
      return;
    }

    const remaining = pointers.values().next().value;

    if (!remaining) {
      return;
    }

    remaining.lastX = remaining.x;
    remaining.lastY = remaining.y;
  };

  return {
    pointerDown(point: GesturePointer, onCanvas: boolean): GestureJoin {
      if (!onCanvas) {
        foreign.add(point.pointerId);
        return { tracked: false, started: false };
      }

      foreign.delete(point.pointerId);

      if (pointers.has(point.pointerId)) {
        return { tracked: true, started: false };
      }

      const started = pointers.size === 0;
      pointers.set(point.pointerId, {
        id: point.pointerId,
        x: point.x,
        y: point.y,
        lastX: point.x,
        lastY: point.y,
        originX: point.x,
        originY: point.y,
        slop: tapSlopPx(point.pointerType),
      });

      if (pointers.size >= 2) {
        pinched = true;
      }

      return { tracked: true, started };
    },

    pointerMove(point: GesturePointer): GestureMotion | null {
      if (foreign.has(point.pointerId)) {
        return null;
      }

      const tracked = pointers.get(point.pointerId);

      if (!tracked) {
        return null;
      }

      const before = [...pointers.values()].map((item) => ({ x: item.x, y: item.y }));
      tracked.x = point.x;
      tracked.y = point.y;

      if (pointers.size >= 2) {
        pinched = true;
        const after = [...pointers.values()];
        const previous = before[0];
        const previousOther = before[1];
        const next = after[0];
        const nextOther = after[1];

        if (!previous || !previousOther || !next || !nextOther) {
          return null;
        }

        const factor = dollyFactorFromPinch(
          Math.hypot(previous.x - previousOther.x, previous.y - previousOther.y),
          Math.hypot(next.x - nextOther.x, next.y - nextOther.y),
        );

        return factor === 1 ? null : { kind: 'pinch', factor };
      }

      if (!dragged) {
        const distance = Math.hypot(tracked.x - tracked.originX, tracked.y - tracked.originY);

        if (isClickGesture(distance, false, tracked.slop)) {
          // 阈值内只跟上当前位置，越过阈值的第一帧不再补上从按下点算起的整段。
          tracked.lastX = tracked.x;
          tracked.lastY = tracked.y;
          return null;
        }

        dragged = true;
      }
      const dx = tracked.x - tracked.lastX;
      const dy = tracked.y - tracked.lastY;
      tracked.lastX = tracked.x;
      tracked.lastY = tracked.y;

      if (dx === 0 && dy === 0) {
        return null;
      }

      return { kind: 'rotate', dx, dy };
    },

    pointerUp(point: GesturePointer): GestureEnd | null {
      if (foreign.has(point.pointerId)) {
        foreign.delete(point.pointerId);
        return null;
      }

      if (!pointers.has(point.pointerId)) {
        return null;
      }

      pointers.delete(point.pointerId);

      if (pointers.size > 0) {
        parkRemainingFinger();
        return null;
      }

      return finish(committedKind(), point.x, point.y);
    },

    pointerCancel(point: GesturePointer): GestureEnd | null {
      if (foreign.has(point.pointerId)) {
        foreign.delete(point.pointerId);
        return null;
      }

      if (!pointers.has(point.pointerId)) {
        return null;
      }

      pointers.delete(point.pointerId);

      if (pointers.size > 0) {
        parkRemainingFinger();
        return null;
      }

      if (pinched) {
        return finish('pinch', point.x, point.y);
      }

      if (dragged) {
        return finish('rotate', point.x, point.y);
      }

      return finish('cancelled', point.x, point.y);
    },
  };
}
