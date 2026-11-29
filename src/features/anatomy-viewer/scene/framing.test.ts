import { describe, expect, it } from 'vitest';
import { FRAME_FOV_DEG, FRAME_HEIGHT_FILL, frameStandingPose } from './framing';

describe('frameStandingPose', () => {
  it('把相机放在 -Z 正面，身高约占视口 85%', () => {
    const pose = frameStandingPose(
      {
        minX: -0.3,
        maxX: 0.3,
        minY: 0,
        maxY: 1.7,
        centerX: 0,
        centerY: 0.85,
        centerZ: 0.05,
      },
      1440,
      900,
      -1,
    );

    expect(pose.fovDeg).toBe(FRAME_FOV_DEG);
    expect(pose.fovDeg).toBeGreaterThanOrEqual(30);
    expect(pose.fovDeg).toBeLessThanOrEqual(35);
    expect(pose.heightFill).toBeCloseTo(FRAME_HEIGHT_FILL);
    expect(pose.positionZ).toBeLessThan(pose.targetZ);
    expect(pose.targetY).toBeCloseTo(0.85);
  });

  it('模型过宽时拉远，避免双手贴边', () => {
    const pose = frameStandingPose(
      {
        minX: -2,
        maxX: 2,
        minY: 0,
        maxY: 1.7,
        centerX: 0,
        centerY: 0.85,
        centerZ: 0,
      },
      800,
      900,
      1,
    );

    expect(pose.heightFill).toBeLessThan(FRAME_HEIGHT_FILL);
    expect(pose.positionZ).toBeGreaterThan(0);
  });
});
