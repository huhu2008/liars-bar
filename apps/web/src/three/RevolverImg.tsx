import { decor } from '../vault';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { asset } from '../data/assetPath';
import { PropModel } from './PropModel';
import type { ShotMotion } from './shotMotion';
import { useFx } from '../fx';

/** 从原网格解码得到弹巢区间 x=-.31 至 .01，轴心 y=.234，z=-.004。
 * 槽和滚边直接压在外筒表面，用单个网格保留原枪身的连接件。 */
function cylinderSurface() {
  const geo = new THREE.CylinderGeometry(.087,.087,.161,72,12,true);
  const pos = geo.attributes.position;
  const colors = [];
  for (let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const edge=Math.abs(y);
    const flute=Math.max(0,Math.cos(Math.atan2(x,z)*6))*(1-THREE.MathUtils.smoothstep(edge,.034,.061));
    const band=Math.abs(edge-.069)<.005;
    const scale=1-.025*flute+(band?.012:0);
    pos.setXYZ(i,x*scale,y,z*scale);
    const tone=band?.86:.44-.29*flute;
    colors.push(tone,tone*.88,tone*.75);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  geo.rotateZ(Math.PI/2);
  return geo;
}

/** 几何体以枪柄木片中心为原点，实际枪膛沿 +X。尺寸取自 GLB 局部包围盒。 */
export function Revolver({ motion, width, children }: {
  motion: RefObject<ShotMotion>; width: number; children?: ReactNode;
}) {
  const texture = useTexture(asset('assets/props/revolver.png'));
  const flashTex = useTexture(asset('assets/fx/muzzle-flash.png'));
  const fx = useFx();
  const drum = useRef<THREE.Mesh>(null);
  const drumGeo = useMemo(cylinderSurface,[]);
  const amber = useMemo(() => decor('gun'),[]);
  useEffect(() => () => drumGeo.dispose(),[drumGeo]);
  const flash = useRef<THREE.Sprite>(null);

  const smoke = useRef<THREE.Group>(null);
  const muzzle = useRef<THREE.Group>(null);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const axis = useMemo(() => new THREE.Vector3(), []);
  const emitted = useRef(false);
  // 用软边烟团而非整屏白闪；烟团只需要一张小纹理。
  const mist = useMemo(() => {
    const map = document.createElement('canvas');
    map.width = map.height = 64;
    const ctx = map.getContext('2d')!;
    const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'#ddd5bf');
    gradient.addColorStop(.45,'#a298874d');
    gradient.addColorStop(1,'#988e8000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,64,64);
    return new THREE.CanvasTexture(map);
  }, []);
  useEffect(() => () => mist.dispose(), [mist]);
  useFrame(({ scene, camera }) => {
    if (!flash.current || !smoke.current || !muzzle.current) return;
    const { blast, live, age } = motion.current;
    // 击发前转过六分之一圈，实弹与空枪共享同样的动画。
    if (drum.current) drum.current.rotation.x = Math.PI/3 * THREE.MathUtils.smootherstep(motion.current.time,.37,.71);
    const fire = flash.current;
    fire.visible = blast > 0;
    fire.material.opacity = blast;
    // 将焰心锁在枪口，沿枪管在当前镜头中的投影方向喷出。
    if (blast > 0) {
      const barrel = muzzle.current;
      const start = barrel.getWorldPosition(new THREE.Vector3());
      const end = new THREE.Vector3(.1,0,0).applyMatrix4(barrel.matrixWorld);
      const light = scene.getObjectByName('ShotLight') as THREE.PointLight | undefined;
      if (light) {
        light.position.copy(start);
        light.intensity = blast * width * width * 7;
      }
      start.project(camera);
      end.project(camera);
      fire.material.rotation = Math.atan2(end.y-start.y, (end.x-start.x)*(camera as THREE.PerspectiveCamera).aspect);
    }
    // 锁定击发瞬间的世界坐标，手腕后坐或放下时烟仍独立上浮。
    const plume = smoke.current;
    plume.visible = live && age < .63 && fx > 0;
    if (!plume.visible) { emitted.current = false; return; }
    const nozzle = muzzle.current;
    if (!emitted.current) {
      nozzle.getWorldPosition(origin);
      axis.set(1,0,0).transformDirection(nozzle.matrixWorld);
      emitted.current = true;
    }
    const worldWidth = width * nozzle.getWorldScale(plume.scale).x;
    plume.scale.setScalar(1);
    const t = Math.max(0,age);
    plume.children.forEach((child,i) => {
      const puff = child as THREE.Sprite;
      const time = Math.max(0,t - i*.049);
      puff.position.copy(origin).addScaledVector(axis, worldWidth * (1 - Math.exp(-time*9)) * (.22 + i*.044));
      puff.position.y += worldWidth * time * (.65 + i*.1);
      plume.worldToLocal(puff.position);
      puff.scale.setScalar(width * (.12 + .58 * time));
      puff.material.opacity = fx * .36 * THREE.MathUtils.smoothstep(time,0,.055) * (1 - THREE.MathUtils.smoothstep(t,.1,.63));
    });
  });
  return <>
    <group name="GunHandle">
      <group position={[.33*width,.12*width,0]}>
        <PropModel src="revolver-trial.glb" size={width} dimension="width" fallback={
          <mesh>
            <planeGeometry args={[width, width * .667]} />
            <meshBasicMaterial map={texture} transparent alphaTest={.35} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        }>
          {/* 由原枪口截面量得内径约为模型宽度的 8%。内膛向深处收束，开口退入金属外沿。 */}
          <mesh name="RevolverBore" position={[.445*width,.122*width,0]} rotation-z={-Math.PI/2} scale={width}>
            <cylinderGeometry args={[.041,.001,.087,40,1,false,0,Math.PI*2]} />
            {/* 只渲染内壁及底面，近端圆盖背向镜头，不遮挡枪口。 */}
            <meshStandardMaterial side={THREE.BackSide} color="#151216" roughness={.88} metalness={.18} />
          </mesh>
          <mesh ref={drum} name="RevolverCylinder" geometry={drumGeo} position={[-.074*width,.119*width,-.002*width]} scale={width}>
            <meshStandardMaterial vertexColors color={amber?'#ffac49':'#9e9b96'} roughness={.34} metalness={.77} />
          </mesh>
        </PropModel>
      </group>
      <group ref={muzzle} name="GunMuzzle" position={[.826*width,.247*width,0]}>
        <sprite ref={flash} center={[.36,.5]} visible={false} scale={[.54*width,.40*width,1]}>
          <spriteMaterial map={flashTex} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
        </sprite>

      </group>
      {children}
    </group>
    <group name="GunSmoke" ref={smoke} visible={false}>
      {[0,1,2].map(i=><sprite key={i}><spriteMaterial map={mist} transparent depthWrite={false} /></sprite>)}
    </group>
  </>;
}

/** 全桌复用一盏常驻枪口灯，避免举枪首帧更改灯数导致所有着色器重新编译。 */
export function ShotLight() {
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => { if (light.current) light.current.intensity = 0; }, -.1);
  return <pointLight name="ShotLight" ref={light} intensity={0} distance={1.05} color="#ffbf75" />;
}
