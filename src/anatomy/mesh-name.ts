/**
 * 把 GLTFLoader 改写过的网格名还原成源名称。
 *
 * Loader 只把空白换成下划线。这里把下划线换回空格，并保留分片后缀 ` (2)`。
 * 不要删掉这个后缀，否则同一 BP ID 的多片会撞成同一个键。
 */
export function restoreGltfMeshName(loadedName: string): string {
  return loadedName.replaceAll('_', ' ');
}

/**
 * 读取网格在 glTF 里的原名。
 *
 * `sourceName` 由加载器从 glTF 节点写回。没有这份原名时，才用还原后的 Object 名称。
 */
export function meshSourceName(object: { name: string; userData: { sourceName?: unknown } }): string {
  const stored = object.userData.sourceName;

  if (typeof stored === 'string' && stored.length > 0) {
    return stored;
  }

  return restoreGltfMeshName(object.name);
}

/**
 * 把英文网格名收成结构 ID 的一段。
 *
 * ` (2)` 收成 `-2`，不会被丢掉。空格和其余分隔符收成单个连字符。
 */
export function slugStructureName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+\((\d+)\)/g, '-$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * 从网格英文名判断侧别。
 *
 * 左右都出现时返回 `null`，调用方应把它当成非法侧别，不要猜。
 */
export function sideFromMeshName(name: string): 'left' | 'right' | 'midline' | null {
  const left = /(^|[^a-z])left([^a-z]|$)/i.test(name);
  const right = /(^|[^a-z])right([^a-z]|$)/i.test(name);

  if (left && right) {
    return null;
  }

  if (left) {
    return 'left';
  }

  if (right) {
    return 'right';
  }

  return 'midline';
}
