/** 聚焦动画时长。减少动态效果时用 0，直接到位。 */
export const FOCUS_FLIGHT_MS = 480;

export function focusFlightDuration(reducedMotion: boolean): number {
  return reducedMotion ? 0 : FOCUS_FLIGHT_MS;
}

/**
 * 取景让开画布左侧（侧栏那一侧）和右下工具区。
 * 侧栏在画布外面，这里留出贴边空隙；底部留出工具按钮的高度。
 */
export const FOCUS_SAFE_INSETS = {
  left: 40,
  right: 28,
  top: 20,
  bottom: 84,
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface FocusBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface FocusInsets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface FocusPose {
  position: Vec3;
  target: Vec3;
  distance: number;
}

/** 拖动、捏合、再次聚焦和重置会打断飞行。轻点不会。 */
export function focusFlightShouldCancel(reason: 'drag' | 'pinch' | 'refocus' | 'reset' | 'tap'): boolean {
  return reason !== 'tap';
}

export function focusEase(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

/**
 * 把相机放到当前观看的那一面，框住选中肌肉或多选范围。
 * 视线方向保持不变，只移动目标并调整距离。安全区中心用来躲开侧栏和右下工具。
 */
export function frameFocusedSelection(input: {
  selection: FocusBounds;
  camera: Vec3;
  target: Vec3;
  viewportWidth: number;
  viewportHeight: number;
  fovDeg: number;
  insets: FocusInsets;
}): FocusPose | null {
  const { selection } = input;
  const center = {
    x: (selection.minX + selection.maxX) / 2,
    y: (selection.minY + selection.maxY) / 2,
    z: (selection.minZ + selection.maxZ) / 2,
  };
  const radius = 0.5 * Math.hypot(selection.maxX - selection.minX, selection.maxY - selection.minY, selection.maxZ - selection.minZ);

  if (!Number.isFinite(radius)) {
    return null;
  }

  let side = sub(input.camera, input.target);

  if (length(side) < 1e-4) {
    side = { x: 0, y: 0, z: 1 };
  }

  side = normalize(side);
  const width = Math.max(input.viewportWidth, 1);
  const height = Math.max(input.viewportHeight, 1);
  const left = clampInset(input.insets.left, width);
  const right = clampInset(input.insets.right, width - left);
  const top = clampInset(input.insets.top, height);
  const bottom = clampInset(input.insets.bottom, height - top);
  const safeW = Math.max(width - left - right, 1);
  const safeH = Math.max(height - top - bottom, 1);
  const tanHalf = Math.tan((input.fovDeg * Math.PI) / 360);
  const padded = Math.max(radius, 0.02) * 1.12;
  const distance = Math.max(
    padded / (tanHalf * (safeH / height)),
    padded / (tanHalf * (safeW / height)),
    0.2,
  );

  let cam = add(center, scale(side, distance));
  let look = { ...center };
  const safeCenterX = left + safeW / 2;
  const safeCenterY = top + safeH / 2;
  const ndcX = (safeCenterX / width) * 2 - 1;
  const ndcY = -((safeCenterY / height) * 2 - 1);
  const forward = normalize(sub(look, cam));
  let cameraRight = cross(forward, { x: 0, y: 1, z: 0 });

  if (length(cameraRight) < 1e-4) {
    cameraRight = { x: 1, y: 0, z: 0 };
  }

  cameraRight = normalize(cameraRight);
  const up = normalize(cross(cameraRight, forward));
  const halfH = distance * tanHalf;
  const halfW = halfH * (width / height);
  const shift = add(scale(cameraRight, -ndcX * halfW), scale(up, -ndcY * halfH));
  cam = add(cam, shift);
  look = add(look, shift);

  return { position: cam, target: look, distance };
}

function clampInset(value: number, limit: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return Math.min(value, Math.max(limit, 0));
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scale(a: Vec3, factor: number): Vec3 {
  return { x: a.x * factor, y: a.y * factor, z: a.z * factor };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function length(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

function normalize(a: Vec3): Vec3 {
  const span = length(a) || 1;
  return scale(a, 1 / span);
}
