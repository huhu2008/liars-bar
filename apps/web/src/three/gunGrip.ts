import * as THREE from 'three';
import type { ModelKey } from './models';

// 以 GLB 木柄中心为原点。逐套用指腹和蹄垫测量掌心偏移，保持同一只手的骨长不变。
export const gunHands = {
  rogue: { pos: [.016, .016, .049], rotation: [.5,-.821,-.465], scale: [.68,.79,.76] },
  mage: { pos: [.018,.013,.048], rotation: [.5,-.802,-.48], scale: [.68,.79,.76] },
  fox: { pos: [.034,.021,.001], rotation: [0,-.16,-.22], scale: [.88,.82,.88] },
  boar: { pos: [.026,.016,.002], rotation: [-.03,-.24,-.14], scale: [.87,.88,.92] },
  cat: { pos: [-.007,.021,.004], rotation: [0,-.18,-.15], scale: [.89,.87,.92] },
  raven: { pos: [.016,.032,.006], rotation: [.07,-.24,-.22], scale: [.84,.85,.85] },
} as const;

// 掌指、近端和远端关节各有屈曲与对握两轴；食指落在扳机护圈前，后三指包住木柄。
const humanJoints = {
  rogue: [
    [-.62,.52, .43,-.59, -.49,-.85],
    [-.85,.25, -.19,-.42, .25,.0],
    [-.78,-.17, .44,.46, .85,.85],
    [-.26,-.54, .27,.85, .85,.85],
    [-.32,-.44, .34,.85, .69,.65],
  ],
  mage: [
    [-.55,.48, .41,-.57, -.48,-.85],
    [-.85,.28, -.23,-.45, .31,.035],
    [-.85,-.11, .51,.41, .85,.85],
    [-.31,-.49, .27,.85, .85,.85],
    [-.35,-.38, .37,.81, .66,.6],
  ],
};
// 爪根向两侧撑开容纳木柄，爪尖再往内绕，分蹄仅做小幅对合。
const pawJoints = {
  cat: [.17,-.37,.11], fox: [.19,-.46,.17], raven: [.15,-.49,.18], boar: [.11,-.22,.09],
};

/** 只作用于开枪专用的骨架副本，跳过张牌形态和持牌骨骼驱动。 */
export function closeGunHand(model: THREE.Object3D, species: ModelKey) {
  if (species==='mage' || species==='rogue') {
    for (const [digit, name] of ['Thumb','Index','Middle','Ring','Little'].entries()) {
      const pose=humanJoints[species][digit];
      for (let i=0;i<3;i++) {
        model.getObjectByName('Grip'+name+i)?.rotation.set(pose[i*2],0,pose[i*2+1]);
      }
    }
    return;
  }
  const [base,tip,fan]=pawJoints[species];
  model.traverse(bone=>{
    const match=/^Paw(Front|Back)(\d)(\d)$/.exec(bone.name);
    if (!match) return;
    const side = match[1] === 'Front' ? 1 : -1;
    const outside=Number(match[2]) - (species==='boar'? .5:1);
    bone.rotation.set((match[3]==='0'?base:tip)*side, outside*fan, 0);
  });
}

// 桌边掌骨与第一人称的坐标轴不同。由枪柄两侧实际位置约束弯曲的方向。
const flex = { fox:.4, raven:.59, boar:.23, cat:.32, mage:.52, rogue:.55 };

/** 缓存指骨链，在原动画姿势上叠加近节到远节的包握，下一帧先复原。 */
export function makeTriggerGrip(wrist: THREE.Object3D, species: ModelKey) {
  const joints: {bone:THREE.Object3D;next:THREE.Object3D;rest:THREE.Quaternion;offset:number;limit:number}[]=[];
  wrist.traverse(bone=>{
    const match=/^Table(\w+?)(\d)$/.exec(bone.name);
    const next=bone.children.find(child=>child.name.startsWith('Table'));
    if(!match||!next) return;
    const row=['Index','Middle','Ring','Little'].indexOf(match[1]);
    joints.push({
      bone, next, rest: bone.quaternion.clone(),
      offset: row < 0 ? .008 : .028 - row * .019,
      limit: flex[species] * (match[2] === '0' ? .72 : 1),
    });
  });
  let applied=false;
  const p=new THREE.Vector3(), q=new THREE.Vector3(), goal=new THREE.Vector3();
  const parent=new THREE.Quaternion(), turn=new THREE.Quaternion(), identity=new THREE.Quaternion();
  return {
    /** 先移除上一帧的抓握，防止与出牌片段相乘。 */
    restore(){
      if (applied) for(const joint of joints) joint.bone.quaternion.copy(joint.rest);
      applied=false;
    },
    /** 只旋转关节，不移动关节原点，也不改变蒙皮和手臂比例。 */
    close(gun:THREE.Group,weight:number) {
      if(weight<=0) return;
      gun.updateWorldMatrix(true,false);
      for(const {bone,next,rest,offset,limit} of joints){
        rest.copy(bone.quaternion);
        bone.getWorldPosition(p);
        next.getWorldPosition(q);
        // 保留手指当前所在的握把侧，向木柄中轴靠近，同时限制关节最大屈曲。
        goal.copy(q).sub(gun.position).applyQuaternion(parent.copy(gun.quaternion).invert());
        goal.set(-.012+offset*.36,offset,goal.z < 0 ? -.019 : .019).applyMatrix4(gun.matrixWorld);
        turn.setFromUnitVectors(q.sub(p).normalize(),goal.sub(p).normalize());
        turn.rotateTowards(identity,Math.max(0,turn.angleTo(identity)-limit*weight));
        bone.parent!.getWorldQuaternion(parent);
        turn.multiply(parent).premultiply(parent.invert());
        bone.quaternion.premultiply(turn);
      }
      applied=true;
    },
  };
}
