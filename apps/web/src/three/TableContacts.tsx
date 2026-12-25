import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TABLE_KEY_Y, TABLE_TOP } from './constants';

type Foot = { base: THREE.Object3D; x: number; z: number; yaw: number; square: boolean; height:number };
const feet = new WeakMap<THREE.Scene, Set<Foot>>();

/** 只登记真实的桌面道具，按各自底部轮廓收窄投影，不把杯柄算入杯底。 */
export function useTableFoot(model: THREE.Group, onTable: boolean, size: number, tilt: number) {
  const scene = useThree(state => state.scene);
  useLayoutEffect(() => {
    const base = model.parent;
    if (!base || !onTable) return;
    const name = model.name;
    const square = name.startsWith('die-reference-');
    const bullet = name === 'cartridge-trial.glb';
    const radius = square ? .53 : bullet ? .52 : name === 'tankard-trial.glb' ? .42 :
      name === 'chip-trial.glb' ? .50 : name === 'lantern-trial.glb' ? .31 :
      name === 'bottle-trial.glb' ? .21 : 0;
    if (!radius) return;
    // 子弹和筹码按宽度装载，细瓶颈与灯笼提环不应投出整块实体阴影。
    const height = size*(bullet ? .28 : name==='chip-trial.glb' ? .085 :
      name==='bottle-trial.glb' ? .66 : name==='lantern-trial.glb' ? .72 : 1);
    const foot = { base, height, x: size * radius, z: size * (bullet ? .15 : radius), yaw: bullet ? tilt : 0, square };
    const set = feet.get(scene) ?? new Set<Foot>();
    feet.set(scene, set);
    set.add(foot);
    return () => { set.delete(foot); };
  }, [model, onTable, scene, size, tilt]);
}

/** 一次绘制全桌接触阴影。杯子离桌后阴影扩散并消失，回落时跟随实际杯底。 */
export function TableContacts() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { point, stamp, tint } = useMemo(() => ({
    point: new THREE.Vector3(), stamp: new THREE.Object3D(), tint: new THREE.Color(),
  }), []);
  useFrame(({ scene }) => {
    const mesh = ref.current;
    if (!mesh) return;
    let count = 0;
    for (const foot of feet.get(scene) ?? []) {
      if (count >= mesh.instanceMatrix.count) break;
      let parent: THREE.Object3D | null = foot.base;
      while (parent && parent.visible && parent !== scene) parent = parent.parent;
      if (parent !== scene) continue;
      foot.base.getWorldPosition(point);
      const lift = Math.abs(point.y - TABLE_TOP);
      if (lift > .14) continue;
      const fade = 1 - THREE.MathUtils.smoothstep(lift, 0, .14);
      stamp.position.set(point.x, TABLE_TOP + .00008, point.z);
      // 幸运骰绕桌面法线旋转时，方形接触影与骰子同步。
      stamp.rotation.set(-Math.PI / 2, foot.square ? foot.base.parent?.rotation.y ?? 0 : foot.yaw, 0, 'YXZ');
      stamp.scale.set(3.8 * foot.x + lift, 3.8 * foot.z + lift, 1);
      stamp.updateMatrix();
      mesh.setMatrixAt(count, stamp.matrix);
      // 实例颜色只传递接触强度、轮廓和投影比例，避免为每个道具单独创建材质。
      mesh.setColorAt(count++, tint.setRGB(fade, foot.square ? 1 : 0, foot.height/(TABLE_KEY_Y-TABLE_TOP-foot.height)));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} name="TableContacts" args={[undefined, undefined, 16]} frustumCulled={false}>
    <planeGeometry />
    <shaderMaterial transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}
      vertexShader={`
        varying vec2 coord, profile, shadowOffset;
        void main(){
          // 将顶灯照射方向投到道具局部平面，保持横放子弹的长短轴。
          vec2 away=instanceMatrix[3].xz*instanceColor.b;
          vec2 axisX=instanceMatrix[0].xz, axisY=instanceMatrix[1].xz;
          shadowOffset=3.8*vec2(dot(away,axisX)/max(.00001,dot(axisX,axisX)),
                         dot(away,axisY)/max(.00001,dot(axisY,axisY)));
          // 仅向背光侧扩展平面，保留原点作为杯底接触中心。
          coord=position.xy*3.8+.5*shadowOffset+position.xy*abs(shadowOffset);
          profile = instanceColor.rg;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(coord/3.8,0.,1.);
        }`}
      fragmentShader={`
        varying vec2 coord, profile, shadowOffset;
        void main(){
          vec2 p = abs(coord);
          float d = mix(length(p), length(max(p - .72, 0.)) + .72, profile.y);
          float shade = .38 * (1. - smoothstep(.75, 1.2, d)) + .28 * (1. - smoothstep(.6, 1.88, d));
          // 越远离底部，遮挡越弱、边缘越软。薄筹码仅保留紧贴桌面的阴影。
          float t=clamp(dot(coord,shadowOffset)/max(.0001,dot(shadowOffset,shadowOffset)),0.,1.);
          vec2 delta=abs(coord-shadowOffset*t);
          float edge=mix(length(delta),length(max(delta-.67,0.))+.67,profile.y);
          float penumbra=1.-smoothstep(.64-.29*t,1.25+.55*t,edge);
          float projected=.39*penumbra*(1.-.48*t)*smoothstep(.08,.78,length(shadowOffset));
          gl_FragColor = vec4(0., 0., 0., (shade+(1.-shade)*projected)*profile.x);
        }`} />
  </instancedMesh>;
}
