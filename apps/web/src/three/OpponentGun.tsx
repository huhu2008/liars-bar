import { makeTriggerGrip } from './gunGrip';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { Revolver } from './RevolverImg';
import { aimBarrel, useShotMotion } from './shotMotion';
import { reach } from './selectionGesture';
import type { PlayingHand } from './OpponentCard';
import type { ModelKey } from './models';

// 枪宽、握点横向距离、握点高度差、朝身前的距离。单位与牌桌、骨架一致。
const placement = {
  fox: [.30,.39,-.16,.11], cat: [.245,.35,-.15,.085], boar: [.325,.46,-.23,.12],
  mage: [.305,.385,-.15,.11], rogue: [.315,.395,-.15,.165], raven: [.29,.38,-.155,.11],
} as const;

/** 握把绑定现有掌心，枪管指向角色自身的眼侧。转动相机不再拖动对手的枪。 */
export function OpponentGun({ position, height, shooting, died, hand, species, yaw }: {
  position: [number,number,number]; height: number; shooting: boolean; died: boolean;
  hand: PlayingHand; species: ModelKey; yaw: number;
}) {
  const rig = useRef<THREE.Group>(null);
  const [width,side,lower,front] = placement[species];
  const motion = useShotMotion(shooting,died);
  const fingers=useRef<ReturnType<typeof makeTriggerGrip> | null>(null);
  const rest = useRef<{upper: THREE.Object3D; forearm: THREE.Object3D; a: THREE.Quaternion; b: THREE.Quaternion} | null>(null);
  const sockets = useRef<{anchor: THREE.Object3D; left?: THREE.Object3D; right?: THREE.Object3D} | null>(null);

  /** 撤销本帧旋转再让原动画更新，不累积骨骼偏移，退出和换座时也要复位。 */
  function restore() {
    fingers.current?.restore();
    const bones = rest.current;
    if (!bones) return;
    bones.upper.quaternion.copy(bones.a);
    bones.forearm.quaternion.copy(bones.b);
    rest.current = null;
  }
  useFrame(restore,-2);
  useLayoutEffect(() => restore, [species,shooting]);
  useFrame(() => {
    const gun = rig.current;
    if (!gun) return;
    const { weight, kick } = motion.current;
    gun.userData.shotTime=motion.current.time;
    gun.visible = shooting && weight > .003;
    if (!gun.visible) return;
    const sideSign = species === 'fox' ? 1 : -1;
    const facing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
    const aim = new THREE.Vector3(...position);
    aim.y += height * .74;
    const palm = hand.anchor;
    if (palm && (sockets.current?.anchor !== palm || !sockets.current.left?.parent || !sockets.current.right?.parent)) {
      const actor = gun.parent!;
      fingers.current=palm.parent?makeTriggerGrip(palm.parent,species):null;
      sockets.current = { anchor:palm, left:actor.getObjectByName('EyeSocketLeft'), right:actor.getObjectByName('EyeSocketRight') };
    }
    const eyes = sockets.current;
    if (eyes?.left && eyes.right && eyes.anchor === palm) {
      // 眼眶用自定义矩阵关闭了 matrixAutoUpdate。头骨本帧刚更新，必须重新合成
      // 两个眼眶的世界矩阵，否则 getWorldPosition 会读取上一帧的眼位。
      eyes.left.matrixWorldNeedsUpdate = true;
      eyes.right.matrixWorldNeedsUpdate = true;
      eyes.left.getWorldPosition(aim);
      aim.lerp(eyes.right.getWorldPosition(new THREE.Vector3()),.5);
    }
    // 以两眼中点为参照，向后、向持枪侧稍移，让枪口停在脸的轮廓外。
    aim.add(new THREE.Vector3(sideSign*.045,.008,-.055).applyQuaternion(facing));
    const target = aim.clone().add(new THREE.Vector3(sideSign*(side-.045+.048*kick),lower+.03*kick,front).applyQuaternion(facing));
    const forearm = species === 'fox' ? palm?.parent?.parent?.parent : palm?.parent?.parent;
    const upper = forearm?.parent;
    if (palm && upper && forearm) {
      rest.current = {upper,forearm,a:upper.quaternion.clone(),b:forearm.quaternion.clone()};
      reach(upper,forearm,palm,target,weight,sideSign,facing);
      palm.getWorldPosition(gun.position);
    } else {
      gun.position.copy(target);
      gun.position.y -= .48 * (1 - weight);
    }
    aimBarrel(gun,aim,width,-.95*(1-weight)+kick*.19);
    gun.scale.setScalar(THREE.MathUtils.smoothstep(weight,0,.16));
    if(palm) fingers.current?.close(gun,THREE.MathUtils.smoothstep(weight,.04,.57));
  }, -.2);
  return <group ref={rig} name="OpponentShotRig" visible={false}>
    <Revolver width={width} motion={motion} />
  </group>;
}
