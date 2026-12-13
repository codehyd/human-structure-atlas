import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { MeshoptSimplifier } from 'meshoptimizer';

await MeshoptSimplifier.ready;
const tmp = mkdtempSync(join(tmpdir(), 'atlas-pack-'));
mkdirSync('public/models', { recursive: true });
const manifest = { lite: {}, full: {} };

// 原始 GLB 只有 JSON 和 BIN 两个块。更新 JSON 时保留 BIN 的内部偏移。
function unpack(buffer) {
  const end = 20 + buffer.readUInt32LE(12);
  return [JSON.parse(buffer.toString('utf8', 20, end)), buffer.subarray(end)];
}

function pack(json, binary) {
  const data = Buffer.from(JSON.stringify(json));
  const length = Math.ceil(data.length / 4) * 4;
  const header = Buffer.alloc(20 + length, 32);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + binary.length, 8);
  header.writeUInt32LE(length, 12);
  header.write('JSON', 16);
  data.copy(header, 20);
  return Buffer.concat([header, binary]);
}

function simplify(json, binary) {
  const offset = (a) => binary.byteOffset + 8 + json.bufferViews[a.bufferView].byteOffset + (a.byteOffset ?? 0);
  for (const { primitives: [part] } of json.meshes) {
    const indices = json.accessors[part.indices];
    const position = json.accessors[part.attributes.POSITION];
    if (indices.componentType !== 5123 || position.componentType !== 5126) {
      throw Error('Unexpected source format');
    }
    const src = new Uint16Array(binary.buffer, offset(indices), indices.count);
    const vertices = new Float32Array(binary.buffer, offset(position), position.count * 3);
    const target = Math.max(48, Math.floor(indices.count / 3 * 0.115)) * 3;
    if (target >= src.length) continue;
    const [result] = MeshoptSimplifier.simplify(Uint32Array.from(src), vertices, 3, target, 0.015);
    if (result.length < 144) continue;
    src.set(result);
    indices.count = result.length;
    delete indices.min;
    delete indices.max;
  }
}

for (const quality of Object.keys(manifest)) {
  for (const name of ['anatomy', 'skeleton']) {
    const [source, binary] = unpack(readFileSync('public/' + name + '.glb'));
    if (quality === 'lite') simplify(source, binary);
    const input = join(tmp, 'input.glb');
    const output = join(tmp, 'output.glb');
    writeFileSync(input, pack(source, binary));
    execFileSync(process.execPath, ['node_modules/gltfpack/cli.js', '-i', input, '-o', output, '-kn', '-cc', '-vp', '16']);
    const [json, bin] = unpack(readFileSync(output));
    json.asset.copyright = source.asset.copyright;
    // 量化后网格可能在同名节点的子节点。把原名写回实际可拾取的节点。
    const names = new Set(source.nodes.filter(n => n.mesh != null).map(n => n.name));
    for (const node of json.nodes) {
      if (!names.has(node.name)) continue;
      const child = node.mesh != null ? node : json.nodes[node.children?.[0]];
      if (child?.mesh == null) throw Error('Missing ' + node.name);
      names.delete(node.name);
      child.name = node.name;
      if (child !== node) delete node.name;
    }
    if (names.size) throw Error([...names].join(', '));
    const buf = pack(json, bin);
    const hash = createHash('sha256').update(buf).digest('hex').slice(0, 12);
    const file = 'models/' + name + '-' + quality + '-' + hash + '.glb';
    writeFileSync('public/' + file, buf);
    manifest[quality][name] = { file, bytes: buf.length };
    console.log(file, buf.length, json.meshes.reduce((n,m)=>n+json.accessors[m.primitives[0].indices].count/3,0));
  }
}
writeFileSync('src/features/anatomy-viewer/scene/models.json', JSON.stringify(manifest, null, 2) + '\n');

unlinkSync(join(tmp, 'input.glb'));
unlinkSync(join(tmp, 'output.glb'));
rmdirSync(tmp);
