// 从原始 v7 的夹牌面、毛发和袖口无损生成 v8，原始二进制区段不重排。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

await MeshoptDecoder.ready;
const dir = new URL('../public/assets/models/hands/', import.meta.url);

// 按角色局部截面标定掌指关节和末节位置，前后排沿牌面法向反向张开。
// 每根趾记录掌根与末关节的横向中心。狐狸的掌骨偏斜，乌鸦保留对趾。
const profiles = {
  cat: { base: .215, tip: .143, bend: .246, front: [[-.021, -.016]], back: [[-.045, -.033], [-.007, 0], [.030, .032]] },
  fox: { base: .218, tip: .139, bend: .257, front: [[-.087, -.042]], back: [[-.115, -.086], [-.079, -.046], [-.039, -.006]] },
  raven: { base: .239, tip: .153, bend: .233, front: [[-.063, -.060], [-.029, -.028], [.016, .008]], back: [[-.054, -.090], [.008, .003]] },
  boar: { base: .196, tip: .142, bend: .166, front: [[-.085, -.064], [-.017, -.006]], back: [[-.076, -.064], [-.019, -.010]] },
};

/** 读取独立、交错或经 meshopt 压缩的原始 VEC3 数据。 */
function vectors(gltf, bin, id) {
  const a = gltf.accessors[id], v = gltf.bufferViews[a.bufferView];
  assert.equal(a.componentType, 5126);
  assert.equal(a.type, 'VEC3');
  const ext = v.extensions?.EXT_meshopt_compression;
  let data = bin.subarray(v.byteOffset ?? 0);
  if (ext) {
    data = Buffer.alloc(v.byteLength);
    MeshoptDecoder.decodeGltfBuffer(data, ext.count, ext.byteStride,
      bin.subarray(ext.byteOffset, ext.byteOffset + ext.byteLength), ext.mode, ext.filter);
  }
  // 每个顶点保留原有位置顺序，确保关节和形态键使用同一个下标。
  return Array.from({ length: a.count }, (_, i) => {
    const off = (a.byteOffset ?? 0) + i * (v.byteStride ?? 12);
    return [data.readFloatLE(off), data.readFloatLE(off + 4), data.readFloatLE(off + 8)];
  });
}

/** 用连续曲线过渡掌根与末节，避免关节弯曲时毛发和掌垫分离。 */
function smooth(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/** 根据掌内外侧、趾列和关节高度最多绑定四根骨。 */
function weights([x, y, z], dy, profile, chains) {
  const influence = smooth((profile.base - z + .010) / .058);
  if (!influence || Math.abs(dy) < 1e-7) return [[0, 1]];
  const side = dy > 0 ? 'front' : 'back';
  const blend = smooth((profile.tip + .020 - z) / .041);
  const slide = smooth((profile.base - z) / (profile.base - profile.tip));
  // 原形态已经标明牌的正反面。掌心接缝按形态强度衰减，避免跨面拖拽。
  const flex = influence * smooth(Math.abs(dy) / .006);
  const row = chains[side];
  const u = row.map(({ start, end }) => start + (end - start) * slide);
  let i = 0;
  while (i + 1 < u.length && x > u[i + 1]) i++;
  const fraction = i + 1 < u.length ? smooth((x - u[i]) / (u[i + 1] - u[i])) : 0;
  const result = [[0, 1 - flex]];
  for (const [idx, share] of [[i, 1 - fraction], [i + 1, fraction]]) {
    if (!share) continue;
    const bone = row[idx].bone;
    result.push([bone, flex * share * (1 - blend)], [bone + 1, flex * share * blend]);
  }
  return result.filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
}

/** 在 v7 的原始顶点、材质和形态键之后追加一套关节与逆绑定矩阵。 */
function build(role, profile) {
  const src = fs.readFileSync(new URL(role + '-grip-v7.glb', dir));
  const end = src.readUInt32LE(12) + 20;
  const g = JSON.parse(src.subarray(20, end)), bin = src.subarray(end + 8);
  const pieces = [bin], joints = [], inverse = [], chains = { front: [], back: [] };
  let offset = bin.length;
  assert.equal(g.nodes.length, 1);
  assert(!g.skins);
  /** 新增四字节对齐的关节索引、归一化权重或矩阵。 */
  function append(data, type, componentType, count) {
    const bufferView = g.bufferViews.length;
    g.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.byteLength,
      ...(type === 'VEC4' ? { target: 34962 } : {}) });
    pieces.push(Buffer.from(data.buffer));
    offset += data.byteLength;
    assert.equal(offset % 4, 0);
    return g.accessors.push({ bufferView, componentType, count, type,
      ...(componentType === 5123 ? { normalized: true } : {}) }) - 1;
  }
  /** 骨骼以局部平移接入父节点，静止时矩阵与逆绑定矩阵正好相消。 */
  function joint(name, position, parent, extras = {}) {
    const index = joints.length;
    const translation = position.map((x, i) => x + (parent == null ? 0 : inverse[16 * parent + 12 + i]));
    const node = g.nodes.push({ name, translation, extras }) - 1;
    if (parent != null) (g.nodes[joints[parent]].children ??= []).push(node);
    inverse.push(1,0,0,0, 0,1,0,0, 0,0,1,0, -position[0],-position[1],-position[2],1);
    joints.push(node);
    return index;
  }
  joint('PawRoot', [0, 0, 0], null);
  g.scenes[g.scene ?? 0].nodes.push(joints[0]);
  for (const side of ['front', 'back']) {
    const sign = side === 'front' ? 1 : -1;
    const row = profile[side];
    for (const [i, [start, finish]] of row.entries()) {
      const name = (sign > 0 ? 'PawFront' : 'PawBack') + i;
      // 夹住余牌的内趾不动，外侧趾可在抽牌时单独放松。
      const free = i !== Math.floor(row.length / 2);
      const delay = i * .036 + (sign > 0 ? 0 : .027);
      const bend = sign * profile.bend * (free ? 1.04 : .96);
      const give = free ? bend * .34 : 0;
      const bone = joint(name + '0', [start, sign * .024, profile.base], 0,
        { pawBend: bend * .68, pawDelay: delay, pawGive: give * .53 });
      joint(name + '1', [finish, sign * .017, profile.tip], bone,
        { pawBend: bend * .32, pawDelay: delay + .054, pawGive: give * .47 });
      chains[side].push({ start, end: finish, bone });
    }
  }
  const used = new Set();
  for (const p of g.meshes[0].primitives) {
    const vertices = vectors(g, bin, p.attributes.POSITION);
    const motion = vectors(g, bin, p.targets[g.meshes[0].extras.targetNames.indexOf('CardReleaseOpen')].POSITION);
    const ids = new Uint8Array(vertices.length * 4), values = new Uint16Array(vertices.length * 4);
    for (let k = 0; k < vertices.length; k++) {
      const list = weights(vertices[k], motion[k][1], profile, chains);
      const sum = list.reduce((acc, pair) => acc + pair[1], 0);
      let rest = 65535;
      // 最强影响骨接收量化余数，保证每个顶点的权重和精确等于一。
      for (let j = list.length - 1; j >= 0; j--) {
        const [idx, weight] = list[j];
        ids[k * 4 + j] = idx;
        const val = j ? Math.round(weight / sum * 65535) : rest;
        values[k * 4 + j] = val;
        rest -= val;
        if (val) used.add(idx);
      }
      assert.equal(rest, 0);
    }
    p.attributes.JOINTS_0 = append(ids, 'VEC4', 5121, vertices.length);
    p.attributes.WEIGHTS_0 = append(values, 'VEC4', 5123, vertices.length);
  }
  assert.equal(used.size, joints.length);
  g.nodes[0].skin = 0;
  g.skins = [{ joints, skeleton: joints[0], inverseBindMatrices: append(new Float32Array(inverse), 'MAT4', 5126, joints.length) }];
  g.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(g));
  const aligned = (json.length + 3) & ~3;
  const header = Buffer.alloc(20 + aligned + 8, 32);
  src.copy(header, 0, 0, 20);
  header.writeUInt32LE(header.length + offset, 8);
  header.writeUInt32LE(aligned, 12);
  json.copy(header, 20);
  header.writeUInt32LE(offset, 20 + aligned);
  header.writeUInt32LE(0x004e4942, 24 + aligned);
  const out = Buffer.concat([header, ...pieces]);
  assert(bin.equals(out.subarray(header.length, header.length + bin.length)));
  fs.writeFileSync(new URL(role + '-grip-v8.glb', dir), out);
  console.log(role, used.size, 'weighted joints', out.length, 'bytes');
}

for (const [role, profile] of Object.entries(profiles)) build(role, profile);
