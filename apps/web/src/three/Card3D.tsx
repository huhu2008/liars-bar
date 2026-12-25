import { useFrame, useThree } from '@react-three/fiber';
import type { Card } from '@liars/engine';
import { useEffect, useMemo, useRef, type Ref, type RefObject } from 'react';
import * as THREE from 'three';
import { cardBackTexture, cardFaceTexture } from './cardTextures';

import { FAN, handHitTargets } from './handLayout';
import { CARD_W, CARD_D, CARD_T } from './constants';

// 保留裁剪坐标 w，牌面倾斜时用透视投影同步点击区域。
const hitCorners = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] as const;

/** 将按钮的两个局部轴映射到真实牌面，浏览器在命中测试时执行同一透视除法。 */
function projectHitTarget(button: HTMLElement, mesh: THREE.Object3D, camera: THREE.Camera, width: number, height: number) {
  const [tl, tr, bl] = hitCorners;
  tl.set(-CARD_W / 2, CARD_T / 2, -CARD_D / 2, 1);
  tr.set(CARD_W / 2, CARD_T / 2, -CARD_D / 2, 1);
  bl.set(-CARD_W / 2, CARD_T / 2, CARD_D / 2, 1);
  for (const v of hitCorners) {
    v.applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    v.x = (v.x + v.w) * width / 2;
    v.y = (v.w - v.y) * height / 2;
  }
  // 左上角归一到 w=1；62×88 是透明按钮自身的 CSS 宽高。
  const invW = 1 / tl.w;
  tr.sub(tl).multiplyScalar(invW / 62);
  bl.sub(tl).multiplyScalar(invW / 88);
  const transform = `matrix3d(${tr.x},${tr.y},0,${tr.w},${bl.x},${bl.y},0,${bl.w},0,0,1,0,${tl.x * invW},${tl.y * invW},0,1)`;
  if (button.style.getPropertyValue('--hand-pose') !== transform) button.style.setProperty('--hand-pose', transform);
}

/** 只弯曲手牌内侧，四边、厚度和点击定位点保持在原平面。 */
function paperGeometry(held:boolean) {
  const n=held ? 8 : 1;
  const geo=new THREE.BoxGeometry(CARD_W,CARD_T,CARD_D,n,1,n);
  if (held) {
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=2*pos.getX(i)/CARD_W, z=2*pos.getZ(i)/CARD_D;
      pos.setY(i,pos.getY(i)+CARD_T*.14*(1-x*x)*(1-z*z));
    }
    geo.computeVertexNormals();
  }
  return geo;
}

/** 正反面在相同的纸边范围出现纤维磨损，缩小到远景时淡出。 */
function weatherPaper(shader:Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0]) {
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    #ifdef USE_MAP
      vec2 border=min(vMapUv,1.-vMapUv)*vec2(1.,1.4);
      float fiber=dot(vMapUv,vec2(473.,362.));
      float wear=(1.-smoothstep(.001,.013,min(border.x,border.y)))*(1.-smoothstep(.005,.027,fwidth(vMapUv.x)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.44,.23),wear*(.47+.13*sin(fiber)));
    #endif
  `);
}

/** 在指骨坐标中计算纸面到指腹的距离，让每一张牌只接收落在自己表面的阴影。 */
function makeThumbContact() {
  const worldToThumb = new THREE.Matrix4();
  const active = { value: 0 };
  return {
    /** 每帧取指骨最终世界变换，模型加载前和手离场后关闭遮光。 */
    sync(grip: THREE.Group | null) {
      const tip = grip?.visible && (grip.getObjectByName('GripThumb2') ?? grip.getObjectByName('PawFront01') ?? grip.getObjectByName('PawFront00'));
      active.value = tip ? 1 : 0;
      if (tip) worldToThumb.copy(tip.matrixWorld).invert();
    },
    /** 复用标准材质的光照与色调映射，仅在输出前衰减被拇指挡住的光。 */
    compile(shader: Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0]) {
      weatherPaper(shader);
      shader.uniforms.worldToThumb = { value: worldToThumb };
      shader.uniforms.thumbActive = active;
      shader.vertexShader = 'uniform mat4 worldToThumb; varying vec3 thumbSpace;\n' +
        shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          thumbSpace = (worldToThumb * modelMatrix * vec4(transformed, 1.0)).xyz;
        `);
      shader.fragmentShader = 'uniform float thumbActive; varying vec3 thumbSpace;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          // 指腹轴线取自两套人手共用的末节，离开纸面时阴影变淡并扩散。
          vec2 pad = thumbSpace.xz - vec2(-0.031, 0.034);
          vec2 axis = vec2(0.049, -0.046);
          float along = clamp(dot(pad, axis) / dot(axis, axis), 0.0, 1.0);
          float distanceToPad = length(pad - axis * along);
          float gap = max(0.0, abs(thumbSpace.y) - 0.018);
          float shade = 1.0 - smoothstep(0.013, 0.032 + gap * 0.6, distanceToPad);
          shade *= thumbActive * (1.0 - smoothstep(0.0, 0.034, gap));
          float penumbra = (1.-smoothstep(.018,.048,distanceToPad))*thumbActive*(1.-smoothstep(.0,.04,gap));
          outgoingLight *= 1.-.12*penumbra;
          outgoingLight *= 1.0 - shade * vec3(0.52, 0.59, 0.64);
          #include <opaque_fragment>
        `);
    },
  };
}

export interface Card3DProps {
  /** 供手牌记录最近一次渲染使用的世界变换。 */
  meshRef?: Ref<THREE.Mesh>;
  /** 玩家手牌才需要与屏幕上的可操作按钮同步。 */
  handHitId?: string;
  /** 仅人类第一人称手牌传入握牌骨架所在的组。 */
  gripRef?: RefObject<THREE.Group | null>;
  card?: Card;
  position: [number, number, number];
  rotationY?: number;
  /** 基础俯仰（弧度）：0 = 平放桌面；π/2 = 立在镜头前 */
  pitch?: number;
  /** 在牌面平面内旋转（弧度）：手里的扇形展开用它 */
  roll?: number;
  faceUp?: boolean;
  selected?: boolean;
  /** 自定义牌背（角色专属），不传就用默认 */
  backTexture?: THREE.Texture;
  interactive?: boolean;
  scale?: number;
  onClick?: () => void;
}

export function Card3D({
  meshRef,
  handHitId,
  gripRef,
  card,
  position,
  rotationY = 0,
  pitch = 0,
  roll = 0,
  faceUp = false,
  selected = false,
  backTexture,
  interactive = false,
  scale = 1,
  onClick,
}: Card3DProps) {
  const group = useRef<THREE.Group>(null);
  const held=!!handHitId;
  const paper=useMemo(()=>paperGeometry(held),[held]);
  useEffect(()=>()=>paper.dispose(),[paper]);
  const contact = useMemo(() => gripRef ? makeThumbContact() : null, [gripRef]);
  const faceMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const size = useThree(state => state.size);
  // 选择、回退共用连续进度；快速反向从当前进度出发，柔和地显示牌面金光。
  const selectProgress = useRef(selected ? 1 : 0);
  // 第一帧就采用指定的面向和尺寸，避免平放牌堆在加载后原地翻穿桌面。
  const initialRotation = useRef<[number, number, number]>([faceUp ? pitch : pitch + Math.PI, rotationY, roll]);
  const initialScale = useRef(scale);
  const face = useMemo(
    () => (card ? cardFaceTexture(card.rank, card.suit, card.id) : null),
    [card?.rank, card?.suit],
  );
  const backMap = useMemo(() => cardBackTexture(), []);

  useEffect(() => () => {
    // 卸下手牌时撤掉过期的命中区域。
    if (handHitId) handHitTargets.get(handHitId)?.style.removeProperty('--hand-pose');
  }, [handHitId]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.pow(0.0015, Math.min(delta, 0.05)); // 帧率无关的趋近
    // 抬牌与撤回沿相同时间常数衔接，停顿或低帧率时也保持平稳。
    const selectionBlend = 1 - Math.exp(-18 * Math.min(delta, .08));
    selectProgress.current = THREE.MathUtils.lerp(selectProgress.current, selected ? 1 : 0, selectionBlend);
    // 沿牌面轻抽，亮边和露出的牌角共同标识选择。
    const lift = FAN.selectionLift * selectProgress.current;
    if (faceMaterial.current) faceMaterial.current.emissiveIntensity = .72 * selectProgress.current;
    g.position.x = THREE.MathUtils.lerp(g.position.x, position[0], k);
    g.position.y = handHitId ? position[1] + lift : THREE.MathUtils.lerp(g.position.y, position[1], k);
    g.position.z = THREE.MathUtils.lerp(g.position.z, position[2], k);
    const targetX = faceUp ? pitch : pitch + Math.PI;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetX, k);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, rotationY, k);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, roll, k);
    // 选择只移动实体；避免纸牌在指间突然胀大。
    g.scale.setScalar(handHitId ? scale : THREE.MathUtils.lerp(g.scale.x, scale, k));
  });

  return (
    <group ref={group} position={position} rotation={initialRotation.current} scale={initialScale.current}>
      <mesh
        ref={meshRef}
        onAfterRender={handHitId ? (_renderer, _scene, camera, _geometry, material) => {
          if (material !== faceMaterial.current) return;
          const button = handHitTargets.get(handHitId);
          const mesh = group.current?.children[0];
          if (button && mesh) projectHitTarget(button, mesh, camera, size.width, size.height);
        } : undefined}
        castShadow
        receiveShadow
        onClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          onClick?.();
        }}
      >
        <primitive attach="geometry" object={paper} />
        <meshStandardMaterial attach="material-0" color="#efe6d4" roughness={0.78} metalness={0.04} />
        <meshStandardMaterial attach="material-1" color="#e5d9c3" roughness={0.78} metalness={0.04} />
        {/* 人手与动物换座时隔离两种材质，避免移除回调后渲染器继续调用旧实例。 */}
        <meshStandardMaterial
          key={contact ? 'thumb-contact' : 'plain-face'}
          attach="material-2"
          map={face ?? backTexture ?? backMap}
          roughness={0.6}
          metalness={0.06}
          ref={faceMaterial}
          onBeforeCompile={contact?.compile ?? weatherPaper}
          {...(contact && gripRef ? {
            // 渲染回调发生在场景更新世界矩阵后，避免阴影落后一帧。
            onBeforeRender: () => contact.sync(gripRef.current),
          } : {})}
          emissive="#8a5a10"
          emissiveIntensity={0}
        />
        <meshStandardMaterial attach="material-3" onBeforeCompile={weatherPaper} map={backTexture ?? backMap} roughness={0.7} metalness={0.05} />
        <meshStandardMaterial attach="material-4" color="#efe6d4" roughness={0.78} metalness={0.04} />
        <meshStandardMaterial attach="material-5" color="#efe6d4" roughness={0.78} metalness={0.04} />
      </mesh>

    </group>
  );
}
