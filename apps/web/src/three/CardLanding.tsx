import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { useFx } from '../fx';
import { SPEED } from '../store';
import { CARD_D, CARD_W, TABLE_KEY_Y, TABLE_RADIUS, TABLE_TOP } from './constants';
import { dotTexture } from './sceneTextures';

const motes = 9;

/** 真实牌面触桌才触发；回弹不附加旋转，确保牌角永远在原始桌面以上。 */
export function useCardLanding() {
  const fx = useFx();
  const landed = useRef<number | null>(null);
  /** 以首次接触为零点，0.12 秒内回落到原始落点。 */
  function rebound(elapsed: number) {
    landed.current ??= elapsed;
    const u = Math.min(1,(elapsed-landed.current)*SPEED/.12);
    return fx * .013 * 4*u*(1-u);
  }
  return { landed, rebound };
}

/** 牌边细尘独立于牌面在桌面坐标中扩散，不会随着牌的回弹上下移动。 */
export function CardDust({target, landed}: {target: [number,number,number]; landed: {current: number | null}}) {
  const fx = useFx();
  const cloud = useRef<THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>>(null);
  const coords = useMemo(() => new Float32Array(motes * 3), []);
  const map = useMemo(dotTexture, []);
  useFrame(({clock}) => {
    const dust = cloud.current;
    if (!dust) return;
    const u = landed.current === null ? 1 : (clock.elapsedTime-landed.current)*SPEED/.37;
    dust.visible = u >= 0 && u < 1;
    if (!dust.visible) return;
    for(let i=0; i<motes; i++) {
      const a = i*2.4 + target[0]*3;
      const spread = u*(.036+.016*(i%4));
      coords[3*i] = Math.cos(a)*(CARD_W*.55+spread);
      coords[3*i+1] = .005+u*(.04+(i%3)*.023)-.022*u*u;
      coords[3*i+2] = Math.sin(a)*(CARD_D*.54+spread);
    }
    dust.geometry.attributes.position.needsUpdate = true;
    dust.material.opacity = .48*(1-u)**2;
  });
  if (fx !== 1) return null;
  return <points ref={cloud} name="FeltDust" position={target} visible={false} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[coords,3]} /></bufferGeometry>
    <pointsMaterial map={map} color="#e6c593" size={.013} transparent depthWrite={false} />
  </points>;
}

/** 用桌顶灯的透视投影生成纸牌软影。只覆盖牌周围的小片桌布，不另开阴影贴图。 */
export function CardTableShadow({ source }: { source: RefObject<THREE.Group | null> }) {
  const uniforms = useMemo(() => ({
    cardWorld: { value: new THREE.Matrix4() },
    lightY: { value: TABLE_KEY_Y },
    feltY: { value: TABLE_TOP + .00006 },
    radius: { value: TABLE_RADIUS - .17 },
    halfSize: { value: new THREE.Vector2(CARD_W / 2, CARD_D / 2) },
    activeCard: { value: 0 },
  }), []);
  return <mesh name="CardTableShadow" frustumCulled={false} raycast={() => null}
    onBeforeRender={(_renderer,_scene,_camera,_geometry,material) => {
      // 此时整帧骨架、飞牌和回弹都已完成更新，直接读取本帧世界矩阵。
      const card = source.current;
      // R3F 为材质保留独立的 uniform 容器，必须更新实际参与绘制的实例。
      const live = (material as THREE.ShaderMaterial).uniforms as typeof uniforms;
      live.activeCard.value = card?.visible ? 1 : 0;
      if (card) live.cardWorld.value.copy(card.matrixWorld);
    }}>
    <planeGeometry />
    <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} forceSinglePass
      uniforms={uniforms} vertexShader={`
        uniform mat4 cardWorld;
        uniform float lightY, feltY;
        uniform vec2 halfSize;
        varying vec2 localPaper;
        varying vec2 onFelt;
        varying float height;
        void main() {
          // 在牌的局部平面留出半影，齐次投影让斜放纸牌的四条边保持直线。
          localPaper = position.xy * (2.0 * halfSize + .16);
          vec3 p = (cardWorld * vec4(localPaper.x, 0., localPaper.y, 1.)).xyz;
          height = max(0., p.y - feltY);
          float w = max(.01, lightY - p.y);
          onFelt = p.xz * (lightY - feltY);
          gl_Position = projectionMatrix * viewMatrix * vec4(onFelt.x, feltY*w, onFelt.y, w);
        }
      `} fragmentShader={`
        uniform vec2 halfSize;
        uniform float lightY, feltY, radius, activeCard;
        varying vec2 localPaper;
        varying vec2 onFelt;
        varying float height;
        void main() {
          // 越接近桌布，投影越紧实。裁掉木框以外的投影。
          vec2 felt = onFelt / max(.01, lightY-feltY-height);
          vec2 d = abs(localPaper)-halfSize;
          float edge = length(max(d,0.)) + min(max(d.x,d.y),0.);
          float soft = min(.078,.009+.16*height)+min(.015,.5*fwidth(edge));
          float shade = (1.-smoothstep(-soft,soft,edge)) * (.32/(1.+3.*height));
          shade *= 1.-smoothstep(radius-.025,radius,length(felt));
          gl_FragColor = vec4(0.,0.,0.,shade*activeCard);
        }
      `} />
  </mesh>;
}
