import { BackSide, DoubleSide, FrontSide, MeshBasicMaterial, MeshStandardMaterial, ShadowMaterial } from 'three';
import type { SurfaceRole } from '../../../anatomy';

const ENV_INTENSITY = 0.28;
const MUSCLE_RED = '#AF3933';

export interface AnatomyMaterials {
  muscle: MeshStandardMaterial;
  tendon: MeshStandardMaterial;
  ligament: MeshStandardMaterial;
  fascia: MeshStandardMaterial;
  bone: MeshStandardMaterial;
  hover: MeshStandardMaterial;
  outline: MeshBasicMaterial;
  /** 位置提示。深层目标沿用表面光照，跳过前方组织的深度遮挡。 */
  reveal: MeshStandardMaterial;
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
  const hover = standard(MUSCLE_RED, 0.51);
  hover.emissive.set('#681B17');
  hover.emissiveIntensity = 0.12;

  const outline = new MeshBasicMaterial({
    color: MUSCLE_RED,
    side: BackSide,
  });
  // 保留肌腹受光起伏，穿透显示时避免背面覆盖正面。
  const reveal = hover.clone();
  reveal.side = FrontSide;
  reveal.transparent = true;
  reveal.depthTest = false;
  reveal.depthWrite = false;
  const ground = new ShadowMaterial({ opacity: 0.38 });
  const surfaces: Record<SurfaceRole, MeshStandardMaterial> = { muscle, tendon, ligament, fascia };

  return {
    muscle,
    tendon,
    ligament,
    fascia,
    bone,
    hover,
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
