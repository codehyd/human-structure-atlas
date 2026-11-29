export interface SamplePoint {
  x: number;
  y: number;
  z: number;
}

export interface ArmpitSample {
  side: 'left' | 'right';
  /** 该侧的外侧方向。+1 表示外侧是 +X。 */
  lateralSign: 1 | -1;
  torso: readonly SamplePoint[];
  arm: readonly SamplePoint[];
  yMin: number;
  yMax: number;
  /** 正面方向。-1 表示胸在 -Z。 */
  frontSign: 1 | -1;
  centerZ: number;
  depth: number;
}

export interface ArmpitGap {
  side: 'left' | 'right';
  minGapMeters: number;
  medianGapMeters: number;
  maxGapMeters: number;
  sliceCount: number;
  /** 从低到高的水平空隙，单位米。正值是缝。 */
  sliceGapsMeters: number[];
  /** 肩部附着处的投影重叠。0 表示最上一段仍然分开，负值是重叠深度。 */
  shoulderOverlapMeters: number;
  /** 腋窝到肘的投影缝是否还在。肩部附着造成的重叠不记成缝被填满。 */
  sufficient: boolean;
  measured: boolean;
}

/** 小于这个空隙就视为腋窝被填满。单位米。 */
const SUFFICIENT_GAP_METERS = 0.008;

/** 采样噪声里允许的轻微重叠。 */
const OVERLAP_TOLERANCE_METERS = 0.002;

/**
 * 量正面投影里躯干与上臂的水平空隙。
 *
 * 每个高度切片取躯干最外侧和上臂最内侧。正值是缝，负值是轮廓叠在一起。
 * 只使用靠近正面的点，避免背部肌肉把侧面的缝算没。
 * 最上一段若叠在一起，那是肩和躯干的附着，不把它当成腋窝到肘的缝已经消失。
 */
export function measureArmpitGap(sample: ArmpitSample): ArmpitGap {
  const span = sample.yMax - sample.yMin;
  const sliceCount = 12;
  const gaps: number[] = [];

  if (span <= 0) {
    return emptyGap(sample.side);
  }

  for (let index = 0; index < sliceCount; index += 1) {
    const y0 = sample.yMin + (span * index) / sliceCount;
    const y1 = y0 + span / sliceCount;
    const torso = pointsInSlice(sample.torso, y0, y1, sample);
    const arm = pointsInSlice(sample.arm, y0, y1, sample);

    if (torso.length < 3 || arm.length < 3) {
      continue;
    }

    let torsoLateral = Number.NEGATIVE_INFINITY;
    let armMedial = Number.POSITIVE_INFINITY;

    for (const point of torso) {
      torsoLateral = Math.max(torsoLateral, point.x * sample.lateralSign);
    }

    for (const point of arm) {
      armMedial = Math.min(armMedial, point.x * sample.lateralSign);
    }

    gaps.push(armMedial - torsoLateral);
  }

  if (gaps.length === 0) {
    return emptyGap(sample.side);
  }

  const attachment: number[] = [];
  const axillary = [...gaps];

  if (gaps.some((gap) => gap >= SUFFICIENT_GAP_METERS)) {
    while (axillary.length > 0 && (axillary[axillary.length - 1] ?? 0) < SUFFICIENT_GAP_METERS) {
      const removed = axillary.pop();

      if (removed !== undefined) {
        attachment.push(removed);
      }
    }
  }

  const judged = [...axillary].sort((left, right) => left - right);
  const minGapMeters = judged[0] ?? Number.NaN;
  const maxGapMeters = judged[judged.length - 1] ?? Number.NaN;
  const medianGapMeters = judged[Math.floor((judged.length - 1) / 2)] ?? Number.NaN;
  const shoulderOverlapMeters = attachment.length === 0 ? 0 : Math.min(...attachment);

  return {
    side: sample.side,
    minGapMeters,
    medianGapMeters,
    maxGapMeters,
    sliceCount: gaps.length,
    sliceGapsMeters: gaps,
    shoulderOverlapMeters,
    measured: true,
    sufficient: axillary.length > 0 && minGapMeters >= -OVERLAP_TOLERANCE_METERS && medianGapMeters >= SUFFICIENT_GAP_METERS,
  };
}

export function isTorsoSilhouette(name: string): boolean {
  return /pectoralis major|serratus anterior/i.test(name);
}

export function isUpperArm(name: string): boolean {
  return /deltoid|biceps brachii|triceps brachii|coracobrachialis|brachialis/i.test(name);
}

export function isChest(name: string): boolean {
  return /pectoralis major/i.test(name);
}

export function isBack(name: string): boolean {
  return /trapezius|latissimus dorsi/i.test(name);
}

/** 胸比背更靠哪一侧，正面就朝哪一侧。两边一样高时先按预期的 -Z。 */
export function frontSignFromDepth(chestZ: number, backZ: number): 1 | -1 {
  return chestZ <= backZ ? -1 : 1;
}

export function frontAxisLabel(sign: 1 | -1): '+Z' | '-Z' {
  return sign < 0 ? '-Z' : '+Z';
}

function pointsInSlice(
  points: readonly SamplePoint[],
  y0: number,
  y1: number,
  sample: ArmpitSample,
): SamplePoint[] {
  return points.filter((point) => point.y >= y0 && point.y < y1 && isAnterior(point, sample));
}

function isAnterior(point: SamplePoint, sample: ArmpitSample): boolean {
  const towardFront = (point.z - sample.centerZ) * sample.frontSign;
  return towardFront > -sample.depth * 0.15;
}

function emptyGap(side: 'left' | 'right'): ArmpitGap {
  return {
    side,
    minGapMeters: Number.NaN,
    medianGapMeters: Number.NaN,
    maxGapMeters: Number.NaN,
    sliceCount: 0,
    sliceGapsMeters: [],
    shoulderOverlapMeters: 0,
    sufficient: false,
    measured: false,
  };
}
