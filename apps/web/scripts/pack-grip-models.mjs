// 复用 drei 的编码库及游戏实际使用的解码器；不引入运行时依赖。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const local = createRequire(import.meta.url);
const drei = createRequire(local.resolve('@react-three/drei'));
const { MeshoptEncoder } = await import(pathToFileURL(drei.resolve('meshoptimizer')));
const { MeshoptDecoder } = drei('three-stdlib');
const decoder = typeof MeshoptDecoder === 'function' ? MeshoptDecoder() : MeshoptDecoder;
await Promise.all([MeshoptEncoder.ready, decoder.ready]);
const ext = 'EXT_meshopt_compression';
const base = new URL('../public/assets/models/', import.meta.url);

/** 拆出 GLB 二进制块，保持 JSON 里每个访问器的原始编号。 */
function unpack(bytes) {
  const end = 20 + bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, end)), bin: bytes.subarray(end + 8) };
}

/** 使用与 drei 相同的解码器逐视图还原，包含原件已有的压缩块。 */
function readView({ json, bin }, index) {
  const view = json.bufferViews[index], encoded = view.extensions?.[ext];
  if (!encoded) return bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const decoded = Buffer.alloc(view.byteLength);
  const start = encoded.byteOffset ?? 0;
  decoder.decodeGltfBuffer(decoded, encoded.count, encoded.byteStride,
    bin.subarray(start, start + encoded.byteLength), encoded.mode, encoded.filter);
  return decoded;
}

/** 每块只尝试可无损还原的编码；索引序列不可换序，即使三角面几何不变。 */
function encodeView(json, id, bytes) {
  const view = json.bufferViews[id];
  const attrs = json.accessors.filter(a => a.bufferView === id);
  if (!attrs.length || bytes.length < 256) return;
  const attr = attrs[0];
  const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[attr.componentType];
  const dim = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[attr.type];
  const stride = view.byteStride ?? size * dim;
  const mode = view.target === 34963 ? 'INDICES' : 'ATTRIBUTES';
  if (!(stride > 0) || bytes.length % stride || stride > 256) return;
  if (mode === 'ATTRIBUTES' ? stride % 4 : ![2, 4].includes(stride)) return;
  const count = bytes.length / stride;
  // 版本零可由已有的浏览器离线解码器直接读取，避免换库和额外下载。
  const data = MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode, 0);
  if (data.length + 180 >= bytes.length) return;
  return { data, mode, count, byteStride: stride };
}

/** 重排物理存储，不修改顶点、贴图、动画、骨骼及其逻辑引用。 */
function pack(original) {
  const source = unpack(original), json = structuredClone(source.json);
  const chunks = [];
  let length = 0, virtual = json.buffers[1]?.byteLength ?? 0;
  /** 尺寸补齐到四字节，以支持任意后续 accessor 对齐。 */
  function append(bytes) {
    const offset = length;
    const pad = (-bytes.length) & 3;
    chunks.push(bytes, Buffer.alloc(pad));
    length += bytes.length + pad;
    return offset;
  }
  for (const [id, view] of json.bufferViews.entries()) {
    const existing = view.extensions?.[ext];
    if (existing) {
      const start = existing.byteOffset ?? 0;
      existing.byteOffset = append(source.bin.subarray(start, start + existing.byteLength));
      continue;
    }
    assert.equal(view.buffer, 0);
    const raw = readView(source, id), result = encodeView(json, id, raw);
    if (!result) {
      view.byteOffset = append(raw);
      continue;
    }
    const { data, ...fields } = result;
    (view.extensions ??= {})[ext] = { buffer: 0, byteOffset: append(data), byteLength: data.length, ...fields };
    virtual = (virtual + 3) & ~3;
    view.buffer = 1;
    view.byteOffset = virtual;
    virtual += raw.length;
  }
  if (virtual) {
    for (const key of ['extensionsUsed', 'extensionsRequired']) {
      if (!(json[key] ??= []).includes(ext)) json[key].push(ext);
    }
    json.buffers[1] = { byteLength: virtual, extensions: { [ext]: { fallback: true } } };
  }
  json.buffers[0].byteLength = length;
  const meta = Buffer.from(JSON.stringify(json));
  const padded = (meta.length + 3) & ~3;
  const head = Buffer.alloc(28 + padded, 32);
  original.copy(head, 0, 0, 20);
  head.writeUInt32LE(head.length + length, 8);
  head.writeUInt32LE(padded, 12);
  meta.copy(head, 20);
  head.writeUInt32LE(length, 20 + padded);
  head.writeUInt32LE(0x004e4942, 24 + padded);
  const packed = Buffer.concat([head, ...chunks]), output = unpack(packed);
  // 逐字节覆盖所有数据，包括 Draco 原块、逆绑定矩阵、动画输入输出以及形态键。
  for (const key of ['accessors', 'meshes', 'nodes', 'skins', 'animations', 'images', 'materials']) {
    assert.deepEqual(source.json[key], output.json[key], key);
  }
  for (const id of source.json.bufferViews.keys()) {
    assert(readView(source, id).equals(readView(output, id)), '解码后数据不一致，视图号 ' + id);
  }
  return packed;
}

let before = 0, after = 0;
for (const role of ['rogue', 'mage', 'fox', 'cat', 'boar', 'raven']) {
  const human = role === 'rogue' || role === 'mage';
  const keys = [
    'characters/seated/' + role + '-table-v' + (role === 'rogue' ? 11 : role === 'fox' ? 7 : 6),
    'characters/preview/' + role + '-art-v' + (role === 'rogue' ? 3 : 2),
    'hands/' + role + '-grip-v' + (human ? 12 : 8),
  ];
  for (const key of keys) {
    // 指定模型键时只重建该项，默认仍完整校验全部素材。
    if (process.argv.length > 2 && !process.argv.slice(2).includes(key)) continue;
    const original = fs.readFileSync(new URL(key + '.glb', base));
    const output = pack(original);
    // 收益低于 1% 的预览继续用原件，避免复制几兆资源只节省几百字节。
    const keep = output.length >= original.length * .99;
    if (!keep) fs.writeFileSync(new URL(key + '-packed.glb', base), output);
    before += original.length;
    after += keep ? original.length : output.length;
    console.log(key, original.length, output.length, keep ? '保留原件' : '通过');
  }
}
assert(before > 0, '没有找到匹配的模型键');
console.log('总计', before, after, ((1 - after / before) * 100).toFixed(1) + '%');
