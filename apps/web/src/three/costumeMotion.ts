import { WINDOW_LIGHT } from './constants';
import { bindRogueTailoring } from './rogueCoat';
import * as THREE from 'three';

type Surface = THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

interface Groom {
  material: string;
  length: number;
  count: number;
  // 绑定空间的毛根区域，避开眼球、嘴唇、镜片和帽檐。
  roots: (x: number, y: number, z: number) => boolean;
  drag: string;
  // 衣料边沿只改变低频轮廓，肩线和握牌处固定。
  // 原模型绑定空间中的袖缘下界、峰值、上界以及离开躯干的横向距离。
  cuff: [number, number, number, number];
  coat: string;
  hem: string;
}

const grooms: Record<string, Groom> = {
  fox: {
    cuff: [.10, .18, .30, .195],
    material: 'Fox fur, eyes and muzzle', length: .009, count: 680,
    roots: (x, y, z) => (x > .131 && y > .689 && y < .776 && z > .16)
      || (y < .64 && y > .46 && x < .067 && z > .16 && z < .31),
    drag: '1.0 - smoothstep(.47, .65, position.y)',
    coat: 'Baked', hem: 'smoothstep(.08,.24,abs(position.x)) * (1.0 - smoothstep(.18,.40,position.y)) * smoothstep(.05,.15,position.y)',
  },
  cat: {
    cuff: [.065, .145, .24, .31],
    material: 'cat-reference-surface', length: .011, count: 550,
    roots: (x, y, z) => x > .115 && x < .256 && y > .434 && y < .54 && z > .20,
    drag: '0.0', coat: 'cat-reference-surface',
    hem: 'smoothstep(.30,.49,abs(position.x)) * smoothstep(-.72,-.53,position.y) * (1.0 - smoothstep(-.49,-.15,position.y))',
  },
  boar: {
    cuff: [.106, .19, .33, .39],
    material: 'boar-reference-surface', length: .013, count: 730,
    // 下唇会向下打开，鬃毛的根部须避开整个活动范围。
    roots: (x, y, z) => (y > .958 && x < .106 && z > -.19) || (y > .565 && y < .70 && x < .238 && z > .08 && (x>.074||y<.665||z<.15)),
    drag: 'smoothstep(.96,1.05,position.y)', coat: 'boar-reference-surface',
    hem: 'smoothstep(.16,.29,abs(position.x)) * (1.0 - smoothstep(.29,.42,abs(position.x))) * smoothstep(-.49,-.4,position.y) * (1.0 - smoothstep(-.4,-.12,position.y))',
  },
  mage: {
    cuff: [.025, .083, .19, .225],
    material: 'mage-reference-detail', length: .017, count: 770,
    roots: (x, y, z) => x < .116 && y < .667 && y > .45 && z > .089,
    drag: '(1.0 - smoothstep(.44,.68,position.y)) * smoothstep(.03,.115,position.z) * (1.0 - smoothstep(.10,.134,abs(position.x)))',
    coat: 'mage-reference-surface',
    hem: 'smoothstep(-.78,-.67,position.y) * (1.0 - smoothstep(-.64,-.34,position.y))',
  },
  raven: {
    cuff: [.186, .245, .31, .195],
    material: 'Material_0', length: .014, count: 460,
    roots: (x, y, z) => y > .584 && y < .682 && z < .122 && z > -.015 && x < .147,
    drag: '(1.0 - smoothstep(.58,.69,position.y)) * smoothstep(.55,.59,position.y) * (1.0 - smoothstep(.08,.12,position.z))',
    coat: 'Material_0', hem: '(1.0 - smoothstep(-.19,.06,position.y)) * smoothstep(-.38,-.30,position.y) * (1.0 - smoothstep(.0,.1,position.z))',
  },
  rogue: {
    cuff: [-.04, .032, .17, .24],
    material: 'rogue-reference-detail', length: .017, count: 560,
    roots: (x, y, z) => x > .116 && y > .60 && y < .907 && z > -.73,
    drag: 'smoothstep(.11,.185,abs(position.x)) * (1.0 - smoothstep(.58,.89,position.y))',
    coat: 'rogue-reference-surface',
    hem: 'smoothstep(.18,.28,abs(position.x)) * (1.0 - smoothstep(-.39,-.10,position.y)) * smoothstep(-.74,-.54,position.y)',
  },
};

// 毛尖根部半埋入表面，弧形毛束与原模型共用 UV、骨骼权重和漫反射颜色。
function makeTufts(mesh: Surface, groom: Groom, wind: THREE.Vector2, compact: boolean) {
  const attributes = mesh.geometry.attributes;
  const roots: number[] = [];
  const root = new THREE.Vector3();
  for (let i = 0; i < attributes.position.count; i++) {
    root.fromBufferAttribute(attributes.position, i);
    if (groom.roots(Math.abs(root.x), root.y, root.z)) roots.push(i);
  }
  if (!roots.length) return;
  // 固定种子，换座或重新挂载时不会重新长出不同的毛流。
  let seed = 4753;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const positions: number[] = [], normals: number[] = [], uv: number[] = [];
  const weights: number[] = [], bones: number[] = [], indices: number[] = [], tips: number[] = [];
  const normal = new THREE.Vector3(), axis = new THREE.Vector3(), side = new THREE.Vector3();
  const point = new THREE.Vector3();
  const count = Math.min(roots.length, compact ? Math.ceil(groom.count * .52) : groom.count);
  for (let j = 0; j < count; j++) {
    const i = roots[Math.floor((j + random()) * roots.length / count)];
    root.fromBufferAttribute(attributes.position, i);
    normal.fromBufferAttribute(attributes.normal, i).normalize();
    const length = groom.length * (.52 + random() * .76);
    const width = length * (.043 + .063 * random());
    const out = Math.sign(root.x) * THREE.MathUtils.smoothstep(Math.abs(root.x), .04, .15);
    const mane = groom === grooms.boar && root.y > .95;
    const swept = groom === grooms.fox || groom === grooms.cat;
    axis.set(out * (swept ? 1.1 : .17) + random() * .22 - .11, mane ? .75 : -.8, mane ? -.64 : -.15).normalize();
    side.crossVectors(normal, axis).normalize();
    const first = positions.length / 3;
    // 每束两段，发根贴服，发梢微向外翻。
    for (const t of [0, .55, 1]) {
      for (const sign of [-1, 1]) {
        point.copy(root).addScaledVector(axis, length * t)
          .addScaledVector(normal, length * (-.09 + .46 * t - .1 * t * t))
          .addScaledVector(side, sign * width * (1 - t * .98));
        positions.push(point.x, point.y, point.z);
        normals.push(normal.x, normal.y, normal.z);
        uv.push(attributes.uv.getX(i), attributes.uv.getY(i));
        tips.push(t);
        for (let k = 0; k < 4; k++) {
          weights.push(attributes.skinWeight.getComponent(i, k));
          bones.push(attributes.skinIndex.getComponent(i, k));
        }
      }
    }
    for (const k of [first, first + 2]) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  geometry.setAttribute('tip', new THREE.Float32BufferAttribute(tips, 1));
  const material = new THREE.MeshStandardMaterial({
    map: mesh.material.map, color: mesh.material.color, roughness: .9, side: THREE.DoubleSide,
  });
  // 毛尖稍迟于头部方向改变，毛根与原顶点共用蒙皮。
  material.onBeforeCompile = shader => {
    shader.uniforms.costumeDrag = { value: wind };
    shader.vertexShader = 'uniform vec2 costumeDrag; attribute float tip;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        transformed.xz += (.003 * tip * tip + .014 * (${groom.drag})) * costumeDrag;`);
    // 绒毛背面沿用同方向光照，减少逆光时翻面成黑色硬刺。
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;');
  };
  material.customProgramCacheKey = () => 'tufts-' + groom.material;
  const tufts = new THREE.SkinnedMesh(geometry, material);
  tufts.name = 'CostumeTufts';
  tufts.bind(mesh.skeleton, mesh.bindMatrix);
  tufts.frustumCulled = false;
  mesh.add(tufts);
  return () => {
    mesh.remove(tufts);
    geometry.dispose();
    material.dispose();
  };
}

// 在面部动画之后串接材质，沿用眼神、眨眼和原始皮肤材质的完整着色逻辑。
function dressSurface(mesh: Surface, groom: Groom, wind: Drapery, compact: boolean) {
  const original = mesh.material;
  const local = original.clone();
  const hair = original.name === groom.material ? groom.drag : '0.0';
  const fabric = original.name === groom.coat;
  const hem = fabric ? groom.hem : '0.0';
  const [low, peak, high, inner] = groom.cuff;
  // 袖口只在前臂布料的窄区间起伏，爪尖、手指、腕部与肩缝保持原蒙皮。
  const cuff = fabric ? `
    float cuff = smoothstep(${low}, ${peak}, position.y) * (1. - smoothstep(${peak}, ${high}, position.y))
      * smoothstep(${inner}, ${inner + .068}, abs(position.x));
    vec2 sleeve = position.x > 0. ? sleeveDrag.xy : sleeveDrag.zw;
    transformed.xz += .009 * cuff * sleeve;
    transformed.y += .003 * cuff * sleeve.y;
  ` : '';
  local.customProgramCacheKey = () => original.customProgramCacheKey() + '-cloth-' + groom.material + fabric + compact;
  local.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    shader.uniforms.costumeDrag = { value: wind.hair };
    shader.uniforms.hemDrag = { value: wind.hem };
    shader.uniforms.sleeveDrag = { value: wind.sleeves };
    shader.vertexShader = 'uniform vec2 costumeDrag, hemDrag; uniform vec4 sleeveDrag; varying vec3 garmentRest;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        garmentRest = position;
        transformed.xz += .014 * (${hair}) * costumeDrag + .018 * (${hem}) * hemDrag;
        ${cuff}`);
    // 世界坐标中的后窗投到观察空间，侧光随转头和座位变化，仅落在朝窗的绒毛和衣缘。
    shader.uniforms.tavernWindow={value:new THREE.Vector3(...WINDOW_LIGHT)};
    shader.fragmentShader='varying vec3 garmentRest; uniform vec3 tavernWindow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 toWindow=(viewMatrix*vec4(tavernWindow,1.)).xyz+vViewPosition;
      vec3 surfaceN=normalize(vNormal);
      float grazing=1.-clamp(abs(dot(surfaceN,normalize(vViewPosition))),0.,1.);
      float incidence=smoothstep(-.26,.58,dot(surfaceN,normalize(toWindow)));
      float falloff=1./(1.+.046*dot(toWindow,toWindow));
      float sheen=grazing*grazing*incidence*falloff;
      outgoingLight+=vec3(.09,.16,.24)*sheen*(.52+.48*roughnessFactor)*smoothstep(.0,.21,garmentRest.y);
      #include <opaque_fragment>`);
    if (!fabric || compact) return;
    // 织纹在绑定空间内固定，远景滤掉亚像素高频，避免镜头移动时闪烁。
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 yarn = (garmentRest.xy + vec2(.57,-.35) * garmentRest.z) * 117.;
        vec2 footprint = fwidth(yarn);
        float cloth = (1. - smoothstep(.16,.46,max(footprint.x,footprint.y)))
          * (1. - smoothstep(.24,.46,garmentRest.y)) * smoothstep(-.82,-.51,garmentRest.y);
        float weave = cloth * sin(yarn.x * 6.283) * sin(yarn.y * 6.283);
        roughnessFactor = clamp(roughnessFactor + .062 * weave, .04, 1.);
        diffuseColor.rgb *= 1. + .047 * weave;`);
  };
  if (groom.material === 'rogue-reference-detail') bindRogueTailoring(local);
  mesh.material = local;
  return () => {
    if (mesh.material === local) mesh.material = original;
    local.dispose();
  };
}

// 坐姿猫没有尾骨。以承托面为基准从裙摆后侧绕出，末端逐渐收细并随动。
function makeCatTail(model: THREE.Object3D, wind: THREE.Vector2, time: THREE.IUniform<number>) {
  const seat = model.getObjectByName('SeatContact');
  if (!seat) return;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(.09, .13, -.06), new THREE.Vector3(.28, .096, -.115),
    new THREE.Vector3(.423, .065, -.167), new THREE.Vector3(.49, -.086, -.214),
    new THREE.Vector3(.546, -.227, -.27), new THREE.Vector3(.608, -.244, -.37),
    new THREE.Vector3(.641, -.183, -.46),
  ]);
  const geometry = new THREE.TubeGeometry(curve, 72, .039, 12, false);
  const { position, uv } = geometry.attributes;
  const colors: number[] = [];
  const tip = new THREE.Color(0xf2d2a1), base = new THREE.Color(0x995f37), band = new THREE.Color(0x422313);
  const p = new THREE.Vector3(), center = new THREE.Vector3(), color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i);
    curve.getPointAt(u, center);
    p.fromBufferAttribute(position, i).sub(center)
      .multiplyScalar((1 - .29 * u) * Math.sqrt(1 - THREE.MathUtils.smoothstep(u, .94, 1))).add(center);
    position.setXYZ(i, p.x, p.y, p.z);
    const stripe = Math.cos(u * 41 + .54 * Math.sin(uv.getY(i) * 6.283));
    color.copy(base).lerp(band, THREE.MathUtils.smoothstep(stripe, -.33, .72) * .91)
      .lerp(tip, THREE.MathUtils.smoothstep(u, .86, .927));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
  material.onBeforeCompile = shader => {
    shader.uniforms.tailTime = time;
    shader.uniforms.tailDrag = { value: wind };
    shader.vertexShader = 'uniform float tailTime; uniform vec2 tailDrag;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        float arc = smoothstep(.27,1.,uv.x);
        float sway = tailTime * 1.86 - uv.x * 2.9 + .63 * sin(tailTime * .91);
        transformed.z += arc * (.067 * sin(sway) + .082 * tailDrag.x);
        transformed.y += arc * (.049 * cos(sway * 1.46) + .025 * tailDrag.y);`);
  };
  const tail = new THREE.Mesh(geometry, material);
  tail.name = 'CatTail';
  tail.position.copy(model.worldToLocal(seat.getWorldPosition(new THREE.Vector3())));
  tail.scale.set(1, 1, 1).divide(model.scale);
  model.add(tail);
  return () => {
    model.remove(tail);
    geometry.dispose();
    material.dispose();
  };
}

interface Drapery {
  hair: THREE.Vector2;
  hem: THREE.Vector2;
  sleeves: THREE.Vector4;
}

/** 追踪骨骼相对座位的角速度，短时加速后布料先滞后、再衰减回弹。 */
function drapeSpring(model: THREE.Object3D, joint: THREE.Object3D | undefined, frequency: number, sensitivity: number) {
  const rest = new THREE.Quaternion(), current = new THREE.Quaternion(), change = new THREE.Quaternion();
  const sway = new THREE.Vector2(), speed = new THREE.Vector2();
  let started = false;
  // 按父子层级累乘，不读取上一帧的世界矩阵，换座也不会把整个人物朝向算成惯性。
  const chain: THREE.Object3D[] = [];
  for (let node: THREE.Object3D | null = joint ?? null; node && node !== model; node = node.parent) chain.push(node);
  return (dt: number, fallbackX = 0, fallbackY = 0) => {
    current.identity();
    for (const node of chain) current.premultiply(node.quaternion);
    if (!chain.length) current.set(fallbackY * .5, fallbackX * .5, 0, 1).normalize();
    // 恢复前台和首次装载时重置基准，避免暂停期间的角度差产生巨大冲量。
    if (!started || dt > .16 || dt <= 0) {
      started = true;
      rest.copy(current);
      speed.set(0, 0);
      return sway.set(0, 0);
    }
    change.copy(rest).invert().premultiply(current);
    rest.copy(current);
    const k = (change.w < 0 ? -2 : 2) * sensitivity / dt;
    const x = Math.tanh((change.z - change.y) * k);
    const y = Math.tanh((change.x + .27 * change.y) * k);
    // 将低帧率和加速播放拆为小步长，保持二阶弹簧在不同设备上的回弹稳定。
    const steps = Math.ceil(dt * 120);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      speed.x += ((x - sway.x) * frequency - speed.x * 1.15) * frequency * h;
      speed.y += ((y - sway.y) * frequency - speed.y * 1.15) * frequency * h;
      sway.addScaledVector(speed, h).clampScalar(-1, 1);
    }
    return sway;
  };
}

/** 每个座位单独记录阻尼状态，离座时释放附属网格。 */
export function makeCostumeMotion(model: THREE.Object3D, species: string) {
  const groom = grooms[species];
  const compact = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const wind: Drapery = { hair: new THREE.Vector2(), hem: new THREE.Vector2(), sleeves: new THREE.Vector4() };
  // 法师与浪人的左手缺少单独的肘骨，按上臂取样；浪人衣摆使用根骨。
  const bone = (name: string) => model.getObjectByName(name);
  const head = drapeSpring(model, bone('head') ?? bone('mixamorigHead'), species === 'mage' ? 14 : 21, .58);
  const body = drapeSpring(model, bone('mixamorigSpine2') ?? bone('seatedSpine') ?? bone('spine') ?? bone('root'), 13, 1.35);
  const left = drapeSpring(model, bone('forearm_L') ?? bone('mixamorigLeftForeArm') ?? bone('arm_L'), 22, .35);
  const right = drapeSpring(model, bone('forearm_R') ?? bone('mixamorigRightForeArm') ?? bone('tableForearm_R'), 22, .35);
  const meshes: Surface[] = [];
  model.traverse(node => {
    const mesh = node as Surface;
    if (groom && mesh.isSkinnedMesh && (mesh.material.name === groom.material || mesh.material.name === groom.coat)) meshes.push(mesh);
  });
  const time = { value: 0 };
  // 小猫由 furRebuild 在旧胡须孤岛清除后植毛，避免在已经删去的面上重复生成悬空毛束。
  // 浪人用与选角相同的 RogueCurls。通用短毛沿面法线生长，会横穿鬓角卷发。
  const hasOwnGroom = species === 'cat' || species === 'rogue';
  const parts = hasOwnGroom ? [] : meshes.filter(mesh => mesh.material.name === groom.material).map(mesh => makeTufts(mesh, groom, wind.hair, compact));
  for (const mesh of meshes) parts.push(dressSurface(mesh, groom, wind, compact));
  if (species === 'cat') parts.push(makeCatTail(model, wind.hem, time));
  return {
    /** 只用瞬时角度差产生惯性，静止后归零。 */
    update(dt: number, turn: number, lean: number) {
      time.value += dt;
      wind.hair.copy(head(dt, turn, lean));
      wind.hem.copy(body(dt));
      const l = left(dt), r = right(dt);
      wind.sleeves.set(l.x, l.y, r.x, r.y);
    },
    /** 释放本实例资源，原始材质和骨架由角色加载器管理。 */
    dispose() {
      for (const remove of parts) remove?.();
    },
  };
}
