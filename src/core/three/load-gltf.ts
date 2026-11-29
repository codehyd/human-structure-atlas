import { Object3D } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

/**
 * 加载 glTF，并把节点原名写到 `userData.sourceName`。
 *
 * GLTFLoader 会把空格改成下划线。原名留在 userData，匹配时不要再靠被改写的 `object.name`。
 */
export async function loadGltf(url: string): Promise<GLTF> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  attachSourceNames(gltf);
  return gltf;
}

/** 用 glTF 节点索引把原始名称贴回已经创建的对象。 */
export function attachSourceNames(gltf: GLTF): void {
  const nodes = gltf.parser.json.nodes as Array<{ name?: string }> | undefined;

  if (!nodes) {
    return;
  }

  for (const [object, reference] of gltf.parser.associations) {
    if (!(object instanceof Object3D) || typeof reference.nodes !== 'number') {
      continue;
    }

    const name = nodes[reference.nodes]?.name;

    if (name) {
      object.userData.sourceName = name;
    }
  }
}
