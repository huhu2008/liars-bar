import * as THREE from 'three';
import type { ModelKey } from './models';
import { reach } from './selectionGesture';

export interface DramaCue {
  /** 上一渲染帧的双眼中点，未加载的座位保持零向量。 */
  eyePositions?: THREE.Vector3[];
  eyeSeat?: number;
  /** 同一手公开飞牌的可见几何中心，不传递点数或牌面。 */
  flight?: { center:THREE.Vector3; visible:boolean; landedFor:number };
  /** 对话间隙允许保留上一位发言人的方向，主动动作必须撤销。 */
  holdSpeaker?: boolean;
  /** 仅传递公开发言人的座位，用于区分换人和同一人持续说话。 */
  speaker?: number;
  danger?: boolean;
  feint?: boolean;
  witness?: 'laugh' | 'shake' | 'clap';
  /** 只有公开的两席方位和翻牌状态，动作不能预知牌面或受罚者。 */
  observing?: { challenger: number; claimant: number; cards: boolean };
}

// 倒下后狐狸偏头、乌鸦压喙、野猪后仰、猫缩肩、法师低头、浪人转身避视。
const farewell: Record<ModelKey, [number,number,number,number]> = {
  fox:[.04,-.20,.16,.50], raven:[.24,.05,-.045,.74], boar:[-.16,-.06,-.09,.42],
  cat:[.11,.04,.19,.38], mage:[.16,-.13,-.08,.87], rogue:[-.05,.24,.10,.62],
};

/** 只在角色局部坐标内转动承重手臂，握点、牌面和手指继续执行同一套蒙皮。 */
export function dramaticPose(model: THREE.Object3D, species: ModelKey, offset:number) {
  const grip = model.getObjectByName('GripFrame');
  let arm = grip?.parent;
  while (arm && !/forearm/i.test(arm.name)) arm = arm.parent;
  // 浪人的肘骨到夹牌点最长，收小转角使牌角前移量保持在约十厘米内。
  const advanceAngle = species === 'rogue' ? .145 : .23;
  const fox = species === 'fox';
  const palm = model.getObjectByName(fox ? 'mixamorigRightHand' : 'CatSupportPad');
  const lower = palm?.parent, upper = lower?.parent;
  const turn = new THREE.Quaternion(), frame = new THREE.Quaternion(), axis = new THREE.Vector3();
  const goal = new THREE.Vector3(), gap = new THREE.Vector3();
  const rest = new THREE.Quaternion(), shoulder = new THREE.Quaternion(), elbow = new THREE.Quaternion();
  let moved=false, clapped=false, feint=0, watch=0, exit=0, time=offset;
  const pose={pitch:0,yaw:0,roll:0,lean:0,breath:0,advance:0,clap:0,shake:0};
  const [pitch,yaw,roll,duration]=farewell[species];
  return {
    /** 每帧在混合器更新前恢复附加层，防止骨骼角度累加。 */
    restore() {
      if(moved) arm!.quaternion.copy(rest);
      if(clapped){ upper!.quaternion.copy(shoulder); lower!.quaternion.copy(elbow) }
      moved=clapped=false;
    },
    /** 假动作有短暂停顿，旁观反应只播一次，退场保持最后姿态。 */
    sample(dt:number, cue:DramaCue, action:string, level:number) {
      time+=dt;
      const idle=action==='idle' ? level : 0;
      feint=cue.feint ? feint+dt : 0;
      watch=cue.witness ? watch+dt : 0;
      exit=action==='eliminated' ? exit+dt : 0;
      const out=THREE.MathUtils.smootherstep(exit,0,duration)*level;
      const witness=idle*THREE.MathUtils.smoothstep(watch,0,.24)*(1-THREE.MathUtils.smoothstep(watch,.89,1.26));
      const laugh=cue.witness==='laugh' ? witness*(.55+.45*Math.sin(watch*21)) : 0;
      pose.clap=cue.witness==='clap' ? witness : 0;
      pose.advance=idle*THREE.MathUtils.smootherstep(feint,0,.37)*(1-THREE.MathUtils.smootherstep(feint,.46,.88));
      pose.breath=cue.danger ? idle*Math.sin(time*4.3) : 0;
      pose.shake=cue.danger ? idle*(.013*Math.sin(39*time)+.006*Math.sin(61*time)) : 0;
      pose.pitch=pitch*out+.103*laugh-.07*pose.advance+.053*pose.clap;
      pose.yaw=yaw*out+(cue.witness==='shake' ? .19*witness*Math.sin(14*watch) : 0);
      pose.roll=roll*out+.053*laugh;
      pose.lean=.074*pose.advance+.039*laugh+.016*pose.breath+.18*pitch*out;
      return pose;
    },
    /** 手臂沿前方送出，旁观时空手跟向持牌手的掌根，预留手掌厚度。 */
    apply() {
      if(!arm?.parent || !grip || !(pose.advance || pose.shake || pose.clap)) return;
      rest.copy(arm.quaternion);
      moved=true;
      model.getWorldQuaternion(frame);
      axis.set(1,0,0).applyQuaternion(frame).applyQuaternion(arm.parent.getWorldQuaternion(turn).invert());
      arm.quaternion.premultiply(turn.setFromAxisAngle(axis,advanceAngle*pose.advance+pose.shake));
      if(!pose.clap || !palm || !lower || !upper) return;
      shoulder.copy(upper.quaternion); elbow.copy(lower.quaternion); clapped=true;
      grip.getWorldPosition(goal);
      const distance=.092+.12*(.5+.5*Math.cos((watch-.25)*18));
      goal.add(gap.set(fox?-distance:distance,-.055,-.035).applyQuaternion(frame));
      reach(upper,lower,palm,goal,pose.clap,fox?-1:1,frame);
    },
  };
}
