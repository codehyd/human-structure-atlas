export interface IsolateRecord<T> {
  visibility: Map<T, boolean>;
  opacity: number;
}

/** 进入独立查看时记下每块肌肉的可见性，以及当时的背景透明度。 */
export function captureIsolateRecord<T>(
  meshes: readonly T[],
  visible: (mesh: T) => boolean,
  opacity: number,
): IsolateRecord<T> {
  const visibility = new Map<T, boolean>();

  for (const mesh of meshes) {
    visibility.set(mesh, visible(mesh));
  }

  return { visibility, opacity };
}

/**
 * 独立查看只显示当前勾选。骨骼不在这份记录里，所以不会被藏起来。
 * 返回新的可见性，不改写进入时的记录。
 */
export function visibilityWhileIsolated<T>(record: IsolateRecord<T>, selected: ReadonlySet<T>): Map<T, boolean> {
  const next = new Map<T, boolean>();

  for (const mesh of record.visibility.keys()) {
    next.set(mesh, selected.has(mesh));
  }

  return next;
}
