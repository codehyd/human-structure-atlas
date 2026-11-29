import { BackSide, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, ShadowMaterial } from 'three';

const ENV_INTENSITY = 0.28;

export interface AnatomyMaterials {
  muscle: MeshStandardMaterial;
  connective: MeshStandardMaterial;
  bone: MeshStandardMaterial;
  hover: MeshStandardMaterial;
  outline: MeshBasicMaterial;
  ground: ShadowMaterial;
  dispose: () => void;
}

/**
 * 技术美术给出的首轮材质。
 *
 * 肌肉、肌腱和骨各用一份共享材质。悬停也只有一份，命中哪一片就拨到哪一片，移出再拨回。
 * 源网格是双侧壳体，所以这里用 DoubleSide，转过去不会整片消失。
 */
export function createAnatomyMaterials(): AnatomyMaterials {
  const muscle = new MeshStandardMaterial({
    color: '#D7D0C8',
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const connective = new MeshStandardMaterial({
    color: '#E4DDD4',
    roughness: 0.72,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const bone = new MeshStandardMaterial({
    color: '#E7E1D6',
    roughness: 0.48,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const hover = new MeshStandardMaterial({
    color: '#E08B78',
    emissive: '#E08B78',
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const outline = new MeshBasicMaterial({
    color: '#E8C98A',
    side: BackSide,
  });
  const ground = new ShadowMaterial({ opacity: 0.38 });

  return {
    muscle,
    connective,
    bone,
    hover,
    outline,
    ground,
    dispose: () => {
      muscle.dispose();
      connective.dispose();
      bone.dispose();
      hover.dispose();
      outline.dispose();
      ground.dispose();
    },
  };
}
