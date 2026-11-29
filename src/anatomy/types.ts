/** 稳定结构 ID。标签、搜索和拾取都用这一串，不使用网格序号。 */
export type StructureId = string;

export type StructureSide = 'left' | 'right' | 'midline';

export type StructureKind = 'muscle' | 'connective' | 'bone';

/** 共享材质按这一档区分。阔筋膜张肌仍是肌肉。 */
export type SurfaceRole = 'muscle' | 'tendon' | 'ligament' | 'fascia';

export type AnatomySource = 'bp3d' | 'z-anatomy' | 'skeleton';

/** `public/mesh_mapping.json` 里的一条网格记录。 */
export interface MeshMappingRecord {
  name: string;
  originalName: string;
  fmaId: string;
  bpId: string;
  isTendon: boolean;
  source: string;
}

/** 一个可核对的解剖结构。网格和 ID 一对一。 */
export interface StructureRecord {
  structureId: StructureId;
  meshName: string;
  side: StructureSide;
  kind: StructureKind;
  surface: SurfaceRole;
  source: AnatomySource;
  bpId: string;
  fmaId: string;
  nameEn: string;
  selectable: boolean;
}

export interface CatalogIssue {
  code: 'duplicate-id' | 'invalid-side' | 'unknown-source' | 'missing-bp-id';
  detail: string;
}
