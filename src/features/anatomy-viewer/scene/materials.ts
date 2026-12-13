import { BackSide, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, ShadowMaterial } from 'three';
import type { SurfaceRole } from '../../../anatomy';

const ENV_INTENSITY = 0.28;

export interface AnatomyMaterials {
  muscle: MeshStandardMaterial;
  tendon: MeshStandardMaterial;
  ligament: MeshStandardMaterial;
  fascia: MeshStandardMaterial;
  bone: MeshStandardMaterial;
  hover: MeshStandardMaterial;
  /** 悬停或预览另一块时的浅金。比已选的暖橙金更淡，不代替选中色。 */
  preview: MeshStandardMaterial;
  outline: MeshBasicMaterial;
  /** 位置提示。平坦穿透色，不参与深度测试，只说明深层目标在哪。 */
  reveal: MeshBasicMaterial;
  ground: ShadowMaterial;
  forSurface: (role: SurfaceRole) => MeshStandardMaterial;
  dispose: () => void;
}

/**
 * 技术美术给出的首轮材质。
 *
 * 肌肉、腱、韧带、筋膜和骨各用一份共享材质。悬停也只有一份，命中哪一片就拨到哪一片。
 * 源网格是双侧壳体，所以这里用 DoubleSide。筋膜保持不透明。
 */
export function createAnatomyMaterials(): AnatomyMaterials {
  const muscle = standard('#D7D0C8', 0.62);
  const tendon = standard('#E4DDD4', 0.72);
  const ligament = standard('#DDD4C8', 0.66);
  const fascia = standard('#CFC6B8', 0.8);
  const bone = standard('#E7E1D6', 0.48);
  const hover = new MeshStandardMaterial({
    color: '#E08B78',
    emissive: '#E08B78',
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const preview = new MeshStandardMaterial({
    color: '#F4E4BC',
    emissive: '#E8C98A',
    emissiveIntensity: 0.1,
    roughness: 0.52,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
  const outline = new MeshBasicMaterial({
    color: '#E8C98A',
    side: BackSide,
  });
  const reveal = new MeshBasicMaterial({
    color: '#E08B78',
    transparent: true,
    opacity: 1,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
  });
  const ground = new ShadowMaterial({ opacity: 0.38 });
  const surfaces: Record<SurfaceRole, MeshStandardMaterial> = { muscle, tendon, ligament, fascia };

  return {
    muscle,
    tendon,
    ligament,
    fascia,
    bone,
    hover,
    preview,
    outline,
    reveal,
    ground,
    forSurface: (role) => surfaces[role],
    dispose: () => {
      muscle.dispose();
      tendon.dispose();
      ligament.dispose();
      fascia.dispose();
      bone.dispose();
      hover.dispose();
      preview.dispose();
      outline.dispose();
      reveal.dispose();
      ground.dispose();
    },
  };
}

function standard(color: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color,
    roughness,
    metalness: 0,
    envMapIntensity: ENV_INTENSITY,
    side: DoubleSide,
  });
}
