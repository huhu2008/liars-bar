import * as THREE from 'three';
import { reach } from './selectionGesture';
import type { ModelKey } from './models';
import { TABLE_TOP } from './constants';

/** 各自的停留时长和抬腕时刻错开，避免一桌人同时做动作。 */
const cadence: Record<ModelKey, number> = {fox:3.7,cat:5.5,raven:4.7,mage:6.3,rogue:3.2,boar:7.3};

/** 每个实例只动非持牌侧。真实牌局动作接管时还原上一帧姿势。 */
export function makeHabits(model: THREE.Object3D, species: ModelKey, angle: number) {
  const fox = species === 'fox', cat = species === 'cat', boar = species === 'boar';
  const human = species === 'mage' || species === 'rogue';
  const tip = model.getObjectByName('CatSupportPad');
  const lower = boar ? model.getObjectByName('forearm_L') : tip?.parent;
  const upper = human ? model.getObjectByName('arm_L') : lower?.parent;
  const palm = model.getObjectByName('CardRelease');
  const mirror = model.getObjectByName('forearm_R');
  const hoof = new THREE.Object3D();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), frame = new THREE.Quaternion();
  const goal = new THREE.Vector3(), temp = new THREE.Vector3();
  let leftEye: THREE.Object3D | undefined, rightEye: THREE.Object3D | undefined;
  const pose = { aside:0, mood:0, weight:0 };
  // 记录打断瞬间的抬手幅度，收手期间保持原动作目标，避免拍桌相位倒跳。
  let releaseAge=1, releaseStart=0;
  const releaseDuration=cat?.37:.31;
  let time=0, applied=false, active=false, phase=0;
  // 每次只在爪垫碰到骰子后推进转角，打断时保留已经拨过的角度。
  let flick=0, playDie=false, proud=false, launched=false;
  let next=cadence[species]+Math.abs(angle)*.32;
  const duration=fox?3.1:2.35;
  return {
    pose,
    /** 在上一个姿势完全撤销后，再让混合器更新本帧骨架。 */
    restore() {
      if(!applied) return;
      upper?.quaternion.copy(qa);
      lower?.quaternion.copy(qb);
      applied=false;
    },
    /** 先看相邻座位，再分角色完成动作。情绪独立缓入，不会随短表情归零。 */
    step(dt:number, available:boolean, idle:boolean, composure:number, level:number) {
      time+=Math.min(dt,.12);
      const age=time-next;
      if (age >= 0 && !active && available && level) {
        active=true;
        flick=0;
        if(cat){
          proud=composure>.25 && level===1;
          playDie=level===1 && (proud || !playDie);
          launched=false;
        }
      }
      if (!available || !level || age>duration) {
        if(active && (cat || boar)){
          releaseStart=pose.weight;
          releaseAge=0;
        }
        if(active || age>0) next=time+(active ? 8+cadence[species]+Math.random()*3 : .85);
        active=false;
      }
      if(active) phase=Math.max(0,age)/duration;
      const t=active ? phase : 0;
      const raised=THREE.MathUtils.smootherstep(t,0,.33)*(1-THREE.MathUtils.smootherstep(t,.65,1));
      // 受打断时空闲手仍有几帧放回过程，不在切换片段的一帧直接弹回原位。
      if(!active && releaseAge<releaseDuration){
        // 从当前姿势沿平滑曲线释放，首尾速度都为零，持牌侧仍由出牌片段立即接管。
        releaseAge+=Math.min(dt,.12);
        pose.weight=releaseStart*(1-THREE.MathUtils.smootherstep(releaseAge,0,releaseDuration));
      }else{
        pose.weight=level ? THREE.MathUtils.damp(pose.weight, idle ? raised*level : 0, active?22:idle?16:24, dt) : 0;
      }
      pose.aside=THREE.MathUtils.damp(pose.aside,available ? level * THREE.MathUtils.smoothstep(t,.01,.16)*(1-THREE.MathUtils.smoothstep(t,.24,.45)) : 0,14,dt);
      pose.mood=THREE.MathUtils.damp(pose.mood,idle ? THREE.MathUtils.clamp(composure,-1,1)*level : 0, idle?2:15,dt);
      return pose;
    },
    /** 狐狸的空闲手交给统一的端杯解算，避免两套 IK 叠加在同一只手上。 */
    apply(die?:THREE.Group) {
      if (fox) return;
      const weight=pose.weight;
      if (!upper || !model.parent || weight<.002) return;
      qa.copy(upper.quaternion);
      if(lower) qb.copy(lower.quaternion);
      applied=true;
      const t=phase;
      if (human) {
        // 人类空手侧没有独立肘骨，沿衣袖原方向小幅顺衣、收肩。
        upper.rotateX(weight*(species==='mage'?-.11:.09));
        upper.rotateZ(weight*(.08+.036*Math.sin(t*23)));
        return;
      }
      if (!lower) return;
      const parent=model.parent;
      model.getWorldQuaternion(frame);
      // 眼眶由面部控制器在布局阶段建立，首次抬爪时才可以取得实际挂点。
      if(cat) {
        leftEye ??= model.getObjectByName('EyeSocketLeft');
        rightEye ??= model.getObjectByName('EyeSocketRight');
      }
      if (boar && mirror && palm) {
        // 按持牌蹄的骨长镜像，拍击目标留出蹄厚和桌沿。
        mirror.worldToLocal(palm.getWorldPosition(hoof.position));
        hoof.position.x *= -1;
        lower.add(hoof);
        parent.localToWorld(goal.set(.36,0,.49));
        goal.y=TABLE_TOP+.064+.048*(.5+.5*Math.cos(33*t));
        reach(upper,lower,hoof,goal,weight,1,frame);
        hoof.removeFromParent();
      } else if(cat && tip && playDie && die){
        // 先落爪再从骰面划过，腕部只旋转肩肘，不改变前臂长度。
        const stroke=THREE.MathUtils.smootherstep(t,.39,.60);
        // 赢下质疑后才短抛。爪子沿骰面上方先挑起再压回，飞行中留出净空。
        const flight=die.userData.flight;
        const lift=flight===undefined ? 0 : 4*flight*(1-flight);
        die.getWorldPosition(goal);
        goal.add(temp.set(.028-.056*stroke,.119+.035*(1-weight)+lift*.062,0).applyQuaternion(frame));
        reach(upper,lower,tip,goal,weight,1,frame);
        if(active && weight>.85 && tip.getWorldPosition(temp).distanceTo(goal)<.035){
          if(proud && !launched && t>=.42 && t<.47){
            launched=true;
            die.userData.startYaw=die.rotation.y;
            die.userData.flight=0;
          }
          if(!launched)die.rotation.y+=(stroke-flick)*1.17;
        }
        flick=stroke;
      } else if (cat && tip && leftEye && rightEye) {
        // 从双眼中心向下定位口鼻或下巴，避免侧头时手移到另一侧。
        leftEye.getWorldPosition(goal).lerp(rightEye.getWorldPosition(temp),.5);
        goal.add(temp.set(.075,-.135,.056).applyQuaternion(frame));
        reach(upper,lower,tip,goal,weight,1,frame);
      }
    },
  };
}
