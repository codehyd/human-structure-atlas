import { DirectionalLight, Group, HemisphereLight } from 'three';

export interface StudioLights {
  group: Group;
  fitShadow: (radius: number) => void;
}

/**
 * 按技术美术的光比摆灯，再把前后翻到模型的实际正面。
 *
 * 意见里的 Z 假设模型面朝 +Z。`frontSign` 为 -1 时正面在 -Z，主光和补光跟着翻到前面，轮廓光留在背后。
 * 主光 : 补光 : 轮廓光 : 半球光 = 3 : 0.85 : 1.2 : 0.6，对应意见里的 1 : 0.28 : 0.4 : 0.2。
 */
export function createStudioLights(frontSign: 1 | -1): StudioLights {
  const group = new Group();
  group.name = 'studio-lights';

  const key = new DirectionalLight('#FFF6EE', 3);
  key.name = 'key';
  // 相对身体中心 (0, 0.85, 0.10) 的偏移，对应世界坐标 (-1.1, 2.2, 1.9)。
  key.position.set(-1.1, 1.35, 1.8 * frontSign);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.03;
  group.add(key, key.target);

  const fill = new DirectionalLight('#D5DCEA', 0.85);
  fill.name = 'fill';
  fill.position.set(1.2, 0.55, 1.5 * frontSign);
  group.add(fill, fill.target);

  const rim = new DirectionalLight('#C9D4E0', 1.2);
  rim.name = 'rim';
  rim.position.set(0.3, 0.95, -1.4 * frontSign);
  group.add(rim, rim.target);

  const hemisphere = new HemisphereLight('#E8E6E2', '#3A3A3E', 0.6);
  hemisphere.name = 'hemisphere';
  group.add(hemisphere);

  return {
    group,
    fitShadow: (radius) => {
      const camera = key.shadow.camera;
      const extent = radius * 1.6;
      camera.left = -extent;
      camera.right = extent;
      camera.top = extent;
      camera.bottom = -extent;
      camera.near = 0.1;
      camera.far = 20;
      camera.updateProjectionMatrix();
    },
  };
}
