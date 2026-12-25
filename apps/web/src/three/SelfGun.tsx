import { gunHands } from './gunGrip';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Revolver, ShotLight } from './RevolverImg';
import { aimBarrel, useShotMotion } from './shotMotion';
import { PlayerCardGrip } from './PlayerCardGrip';
import type { ModelKey } from './models';

/** 相机空间确定瞄准目标。握把始终从右下进入，枪口向镜头右侧靠近。 */
export function SelfGun({ active, died, species }: { active:boolean; died:boolean; species:ModelKey }) {
  const root = useRef<THREE.Group>(null);
  const gun = useRef<THREE.Group>(null);
  const pose = useRef({open:0, relief:1,stackDepth:1});
  const motion = useShotMotion(active,died,true);
  const width = .32;
  const {pos,rotation,scale:handScale}=gunHands[species];
  const prepared=useRef<THREE.Object3D|null>(null);
  useFrame(({camera,gl,scene})=>{
    const frame = root.current, grip = gun.current;
    if (!frame || !grip) return;
    const {weight,kick} = motion.current;
    grip.userData.shotTime=motion.current.time;
    frame.visible = active && weight > .001;
    if (!frame.visible) {
      // 握枪手在首轮发牌时已挂载。趁隐藏期间完成贴图上传与材质编译，避免首次抬枪跨过瞄准段。
      const hand=grip.getObjectByName('TriggerGrip')?.children[0]?.children[0]?.children[0];
      if(hand&&prepared.current!==hand){
        prepared.current=hand;
        hand.traverse(node=>{
          if(!(node instanceof THREE.Mesh)||Array.isArray(node.material))return;
          const mat=node.material as THREE.MeshStandardMaterial;
          for(const tex of [mat.map,mat.normalMap,mat.roughnessMap,mat.metalnessMap])if(tex)gl.initTexture(tex);
        });
        void gl.compileAsync(grip,camera,scene);
      }
      return;
    }
    frame.position.copy(camera.position);
    frame.quaternion.copy(camera.quaternion);
    const lens = camera as THREE.PerspectiveCamera;
    const hh = Math.tan(THREE.MathUtils.degToRad(lens.fov/2))*.52;
    const hw = hh*lens.aspect;
    const scale = Math.min(1,hw/.255,hh/.25);
    grip.scale.setScalar(scale);
    grip.position.set(hw*.61+.025*kick,hh*(-1.85+1.48*weight+.105*kick),-.52-.022*kick);
    const aim = new THREE.Vector3(.106*scale,.062*scale,0);
    aimBarrel(grip,aim,width*scale,-.52*(1-weight)+kick*.16);
  },-.2);
  return <><ShotLight /><group ref={root} visible={false}>
    <group name="PlayerShotRig" ref={gun}>
      <Revolver motion={motion} width={width}>
        {/* 同一角色的袖口、手与枪柄共用后坐轴。人手绕握把转腕，爪垫以较宽一侧承托。 */}
        <group name="TriggerGrip" rotation={[Math.PI/2+rotation[0],rotation[1],rotation[2],'ZYX']}
          position={pos} scale={handScale}>
          <group position-z={-.132} rotation-z={-.23}>
            <PlayerCardGrip single species={species} releasePose={pose} />
          </group>
        </group>
      </Revolver>
    </group>
  </group></>;
}
