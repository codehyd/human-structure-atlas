export type StructureRequest =
  | { kind: 'pending'; structureId: string | null }
  | { kind: 'ignore' }
  | { kind: 'apply'; structureId: string | null };

/**
 * 网格还没登记时，先留下面板给出的结构 ID。
 *
 * 登记之后，不在网格表里的 ID 继续忽略。`null` 用来清除，绑定前后都生效。
 */
export function resolveStructureRequest(
  meshesBound: boolean,
  structureId: string | null,
  meshIds: { has(id: string): boolean },
): StructureRequest {
  if (!meshesBound) {
    return { kind: 'pending', structureId };
  }

  if (structureId !== null && !meshIds.has(structureId)) {
    return { kind: 'ignore' };
  }

  return { kind: 'apply', structureId };
}
