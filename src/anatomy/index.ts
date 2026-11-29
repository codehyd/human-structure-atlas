export { sourceMillimetersToSceneMeters, MILLIMETERS_TO_METERS } from './coordinates';
export { meshSourceName, restoreGltfMeshName, sideFromMeshName, slugStructureName } from './mesh-name';
export { boneStructureId, buildStructureCatalog, parseMeshMapping } from './structure-catalog';
export type { BuiltCatalog } from './structure-catalog';
export type {
  AnatomySource,
  CatalogIssue,
  MeshMappingRecord,
  StructureId,
  StructureKind,
  StructureRecord,
  SurfaceRole,
  StructureSide,
} from './types';
