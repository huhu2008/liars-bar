import { Ale } from './Ale';
import { victoryMotion } from './characterCadence';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { asset } from '../data/assetPath';
import { useFx } from '../fx';
import { SPEED } from '../store';
import { CAT_PICKUP_YAW, TABLE_TOP, CUP_RADIUS, CUP_SIDE } from './constants';
import type { ModelKey } from './models';
import { PlayerCardGrip } from './PlayerCardGrip';
import { PropImage } from './PropImage';
import { glowTexture } from './sceneTextures';
import { reach } from './selectionGesture';
import { mageFingertip } from './tableReaction';

/** 升降时留出抬臂和落腕的缓冲区。 */
function pulse(t: number, a: number, b: number, c: number, d: number) {
  return THREE.MathUtils.smootherstep(t, a, b) * (1 - THREE.MathUtils.smootherstep(t, c, d));
}

/** 每次质疑只触发一次；即使输赢已经算出，只有公开后的信号才能驱动情绪。 */
export function makeSignature(species: ModelKey) {
  // 入手时刻、送到嘴边、开始放杯、回桌时刻及饮用时的额外倾角。所有动作都在原事件窗口内。
  const [start, arrive, leave, end, tip] = ({
    raven: [.34,1.42,1.90,2.86,.066],
    fox: [.31,1.32,1.81,2.78,.092],
    cat: [.29,1.18,1.69,2.65,.048],
    boar: [.28,1.25,1.86,2.84,.145],
    mage: [.39,1.49,1.82,2.87,.054],
    rogue: [.29,1.44,1.76,2.87,.078],
  } as const)[species];
  let served=false,serveAge=9;
  let active = false, won = false, recovering = false, lost = false;
  const pose = { age: 9, victory: 9, sighAge: 9, lossAge: 9, pulse: 0, flick: 0, sweep: -1, sigh: 0, doubt: 0, toast: 0, sip: 0, park: 0, interrupted: false, victoryToast: false, serving: false, fx: 0, slap: 0 };
  return {
    pose,
    /** 使用动画混合器相同的秒数，避免切后台或重播时错帧。 */
    step(dt: number, fx: number, cue: boolean, victory: boolean, recovery: boolean, failure: boolean, serving=false, idle=true) {
      pose.age = cue && !active ? 0 : pose.age + dt;
      pose.victory = victory && !won ? 0 : pose.victory + dt;
      pose.sighAge = recovery && !recovering ? 0 : pose.sighAge + dt;
      pose.lossAge = failure && !lost ? 0 : pose.lossAge + dt;
      active = cue; won = victory; recovering = recovery; lost = failure;
      const t = pose.age;
      pose.fx = fx;
      pose.pulse = fx * pulse(t,.07,.27,.5,1.03);
      pose.flick = pose.pulse * Math.sin(23 * t);
      // 降档取消扫光，仅保留低幅度的角色动作。
      pose.sweep = fx === 1 ? 2 * THREE.MathUtils.smoothstep(t,.12,.59) - 1 : -1;
      pose.sigh = fx * pulse(pose.sighAge,.06,.46,.54,1.35);
      pose.doubt = fx * pulse(pose.lossAge,.08,.36,.56,1.25);
      // 酒保送酒只触发举杯手势，不能提前触发胜利表情或抢占出牌手。
      if(serving&&!served)serveAge=0;
      served=serving;
      if(!idle&&serveAge>0)serveAge=9;
      if(idle)serveAge+=dt;
      // 传递线性进度，分别在抓握、举杯两个阶段缓动，避免叠加缓动导致中段突然冲向脸部。
      const progress=Math.min((serveAge-start)/(arrive-start),(end-serveAge)/(end-leave));
      pose.toast = !fx ? 0 : victory ? pulse(pose.victory,.28,.99,2.11,2.87)
        : serving && idle ? THREE.MathUtils.clamp(progress,0,1) : 0;
      // 杯沿到嘴边后小幅抬高杯底，放杯前先恢复手腕。
      pose.sip = !victory && serving && idle ? tip*pulse(serveAge,arrive-.08,arrive+.15,leave-.1,leave+.11) : 0;
      pose.serving = serving && serveAge < 4.15;
      pose.victoryToast = victory;
      pose.interrupted = !idle && !victory;
      pose.park = fx && serving && idle && !victory ? pulse(serveAge,0,.28,2.87,3.19) : 0;
      pose.slap = fx * pulse(t,.05,.32,.33,.52);
      return pose;
    },
  };
}
type Pose = ReturnType<typeof makeSignature>['pose'];

/** 绑定空间里的怀表链两端保持固定，中间链环随侧头左右摇摆。 */
export function mountChain(model: THREE.Object3D, pose: Pose) {
  let mesh: THREE.Mesh | undefined;
  model.traverse(node => {
    if (node instanceof THREE.Mesh && node.material.name === 'antique brass waistcoat chain') mesh = node;
  });
  if (!mesh) return;
  const chain = mesh;
  const original = chain.material as THREE.MeshStandardMaterial;
  const local = original.clone();
  local.onBeforeCompile = shader => {
    shader.uniforms.chainSway = { get value() { return pose.fx * Math.sin(pose.age * 12) * pulse(pose.age,0,.24,.33,1.53) } };
    shader.vertexShader = 'uniform float chainSway;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float chainArc = sin(3.14159 * clamp((position.x + .002)/.116, 0., 1.));
      transformed.z += chainArc * .012 * chainSway;
      transformed.x += chainArc * .007 * chainSway;`);
  };
  chain.material = local;
  return () => { chain.material = original; local.dispose() };
}

/** 从面部原网格定位嘴唇或喙尖，转入头骨局部空间后随转头和呼吸移动。 */
function drinkingPoint(model: THREE.Object3D, species: ModelKey) {
  const landmarks: Record<ModelKey,[string,number,number,number]> = {
    fox:['Fox fur, eyes and muzzle',.001,.6428,.424],cat:['cat-reference-surface',-.006,.508,.359],
    rogue:['rogue-reference-detail',.0034,.7046,-.438],mage:['mage-reference-detail',-.003,.6818,.113],
    boar:['boar-reference-surface',.004,.7056,.245],raven:['Material_0',-.0408,.598,.308],
  };
  const [name,x,y,z] = landmarks[species];
  const boneName = species === 'fox' ? 'mixamorigHead' : species === 'rogue' ? 'SeatedHeadPivot' : 'head';
  let point: {bone:THREE.Bone;local:THREE.Vector3} | undefined;
  model.traverse(node=>{
    if (point || !(node instanceof THREE.SkinnedMesh) || node.material.name !== name) return;
    const i = node.skeleton.bones.findIndex(b=>b.name===boneName);
    if (i>=0) point={bone:node.skeleton.bones[i]!,local:new THREE.Vector3(x,y,z)
      .applyMatrix4(node.bindMatrix).applyMatrix4(node.skeleton.boneInverses[i]!)};
  });
  return point;
}

/** 共用一个座位酒杯解算日常喝酒和胜利举杯，保留野猪拍桌时的独立空闲臂。 */
export function makeSignatureArm(model: THREE.Object3D, species: ModelKey) {
  // 狐狸用空闲右爪端杯，其他角色在放下手牌后端杯。
  const fox = species === 'fox';
  const palm = model.getObjectByName(fox ? 'mixamorigRightHand' : 'CardRelease');
  let joint = palm?.parent;
  while (joint && !/forearm/i.test(joint.name)) joint = joint.parent;
  if (!joint?.parent || !palm) return;
  const lower = joint, upper = joint.parent;
  const spare = species === 'boar' ? model.getObjectByName('forearm_L') : null;
  // 拍桌与归杯可同时发生，左右两臂分别保存混合器的输出。
  const spareUpper=new THREE.Quaternion(),spareLower=new THREE.Quaternion();
  let slapped=false;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), facing = new THREE.Quaternion();
  const goal = new THREE.Vector3(), mirrored = new THREE.Object3D();
  const rest = new THREE.Vector3(), raised = new THREE.Vector3(), temp = new THREE.Vector3();
  // 长喙使杯柄离肩更远，肘尖向下收在肋侧，避免前臂横过胸口。
  const elbowReserve = .012;
  const gripFrame=model.getObjectByName('GripFrame');
  // 取牌时由腕骨带着夹点翻转，手指与牌面共用同一个旋转中心。
  const wrist=gripFrame?.parent?.parent;
  const wristRest=new THREE.Quaternion(),flat=new THREE.Quaternion(),rot=new THREE.Quaternion();
  const current=new THREE.Quaternion(),relative=new THREE.Quaternion(),next=new THREE.Quaternion();
  const offset=new THREE.Vector3(),center=new THREE.Vector3();
  const pole=new THREE.Vector3(),twistAxis=new THREE.Vector3();
  const twist=new THREE.Quaternion(),delta=new THREE.Quaternion();
  // 猫爪从上面压住牌角，其余手型从下方承托。
  const pickupTurn=species==='cat'
    ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),CAT_PICKUP_YAW)
    : new THREE.Quaternion(1,0,0,0);
  let bent=false;
  /** 先求夹点能贴近桌面的腕位，再将手掌朝向变换回父骨空间。 */
  function rollWrist(stack:THREE.Group,weight:number){
    if(!wrist?.parent||!gripFrame||weight<=0)return;
    wristRest.copy(wrist.quaternion);
    bent=true;
    gripFrame.getWorldQuaternion(current).normalize();
    stack.getWorldQuaternion(flat).multiply(pickupTurn);
    rot.copy(current).slerp(flat,weight);
    wrist.getWorldQuaternion(relative).normalize().premultiply(current.invert());
    wrist.getWorldPosition(offset).sub(gripFrame.getWorldPosition(center)).applyQuaternion(current).applyQuaternion(rot);
    goal.copy(center).add(offset);
    // 沿上一段屈肘方向追随腕位，松手时平滑撤去求解，防止肘尖突然偏转。
    lower.getWorldPosition(pole).sub(upper.getWorldPosition(temp)).normalize();
    reach(upper,lower,wrist,goal,THREE.MathUtils.smoothstep(weight,0,.42),-1,undefined,pole,elbowReserve);
    // 绕肘腕连线分担旋前动作，不改变腕心位置或骨段长度。
    wrist.getWorldPosition(twistAxis).sub(lower.getWorldPosition(temp)).normalize();
    delta.copy(rot).multiply(relative).multiply(wrist.getWorldQuaternion(next).normalize().invert());
    const axial=delta.x*twistAxis.x+delta.y*twistAxis.y+delta.z*twistAxis.z;
    const radians=2*Math.atan2(axial*Math.sign(delta.w),Math.abs(delta.w));
    twistAxis.applyQuaternion(upper.getWorldQuaternion(next).normalize().invert());
    lower.quaternion.premultiply(twist.setFromAxisAngle(twistAxis,THREE.MathUtils.clamp(radians*.76,-.97,.97)));
    wrist.parent.getWorldQuaternion(next).normalize().invert();
    wrist.quaternion.copy(next).multiply(rot).multiply(relative);
  }
  const cupGuide = species === 'raven' ? new THREE.Vector3(-.38,-1,.28) : undefined;
  const mouth = drinkingPoint(model,species);
  const handle = new THREE.Vector3();
  const torso=model.getObjectByName('SeatedTorsoPivot');
  const pivot=new THREE.Vector3(), arm=new THREE.Vector3(), hinge=new THREE.Vector3();
  const axis=new THREE.Vector3(), localAxis=new THREE.Vector3();
  const torsoRest=new THREE.Quaternion(), parentTurn=new THREE.Quaternion();
  let leaned=false;
  /** 按当前肩、肘和腕的间距求最小前倾角，髋部保持在椅子上。 */
  function leanToHandle(seat:THREE.Object3D, strength:number, cardWeight=0){
    if(!torso?.parent || !palm || strength<=0)return;
    torso.getWorldPosition(pivot);
    upper.getWorldPosition(arm);
    lower.getWorldPosition(hinge);
    // 握柄点和牌面夹点的有效臂长不同，松杯时连续切换，避免肩部瞬间弹回。
    const handLength=hinge.distanceTo(palm.getWorldPosition(temp));
    const tipLength=cardWeight && gripFrame ? hinge.distanceTo(gripFrame.getWorldPosition(temp)) : handLength;
    const length=arm.distanceTo(hinge)+THREE.MathUtils.lerp(handLength,tipLength,cardWeight)-elbowReserve;
    seat.localToWorld(temp.copy(goal));
    if(arm.distanceTo(temp)<=length)return;
    axis.set(1,0,0).applyQuaternion(seat.getWorldQuaternion(parentTurn));
    arm.sub(pivot);
    temp.sub(pivot);
    // 只在伸手期间求解，十次二分足以将肩部误差控制在一个像素以内。
    let lo=0,hi=.56;
    for(let i=0;i<10;i++){
      const angle=(lo+hi)/2;
      if(hinge.copy(arm).applyAxisAngle(axis,angle).distanceTo(temp)>length)lo=angle;
      else hi=angle;
    }
    torsoRest.copy(torso.quaternion);
    localAxis.copy(axis).applyQuaternion(torso.parent.getWorldQuaternion(parentTurn).invert());
    torso.quaternion.premultiply(parentTurn.setFromAxisAngle(localAxis,hi*strength));
    leaned=true;
  }
  // 举杯中途接到出牌指令时，从上一帧实测杯位开始落杯。狐狸使用另一只手持牌。
  const startCup=new THREE.Vector3(),startTurn=new THREE.Quaternion();
  const upright=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);
  let returning=false,elapsed=0,initialGrip=0,lastGrip=0,initialPark=0;
  let park = 0;
  let applied = false, amount = 0;
  return {
    /** 在下一帧混合之前恢复同一对骨骼的局部四元数。 */
    restore() {
      if(bent&&wrist){wrist.quaternion.copy(wristRest);bent=false;}
      if(slapped && spare?.parent){
        spare.parent.quaternion.copy(spareUpper);
        spare.quaternion.copy(spareLower);
        slapped=false;
      }
      if (!applied) return;
      upper.quaternion.copy(qa); lower.quaternion.copy(qb);
      if(leaned&&torso)torso.quaternion.copy(torsoRest);
      leaned=false;
      applied = false;
    },
    /** 杯柄跟随持牌用的真实掌心，肘部持续受骨段长度约束。 */
    apply(pose: Pose, cup: THREE.Group | null, challenge: boolean, habit: number, dt: number, stack?:THREE.Group|null) {
      if (!cup?.parent) return;
      // 触发打断时也要先落杯。约束下降速度，避免切到说话或思考时从嘴边瞬移。
      const target = Math.max(pose.toast, fox && !pose.serving ? habit : 0);
      // 先让空蹄响应质疑，不等待持杯侧完成回桌。
      if(challenge && spare?.parent && pose.fx && pose.age<.94){
        const parent=spare.parent;
        spareUpper.copy(parent.quaternion);spareLower.copy(spare.quaternion);
        slapped=true;
        model.getWorldQuaternion(facing);
        lower.worldToLocal(palm.getWorldPosition(mirrored.position));
        mirrored.position.x*=-1;
        spare.add(mirrored);
        goal.set(.32,0,.44).applyQuaternion(facing).add(model.parent!.getWorldPosition(temp));
        goal.y=TABLE_TOP+.052+.21*pose.slap+.022*Math.sin((pose.age-.52)*47)*pulse(pose.age,.5,.53,.56,.76);
        reach(parent,spare,mirrored,goal,pulse(pose.age,.01,.26,.57,.93)*pose.fx,1,facing);
        mirrored.removeFromParent();
      }
      const seat=cup.parent;
      rest.set(CUP_SIDE,TABLE_TOP+.07,Math.hypot(seat.position.x,seat.position.z)-CUP_RADIUS);
      if(!fox && pose.interrupted && !returning && (amount>0 || park>0)){
        returning=true;
        elapsed=0;
        initialGrip=lastGrip;
        initialPark=park;
        startCup.copy(cup.position);
        startTurn.copy(cup.quaternion);
        amount=0;
      }
      if(returning){
        // 先沿杯柄送回，再让出肩肘。按角色的真实离手时刻限定总时长。
        // 即便尚未握杯，已经放平的牌也要重新探手去取。
        const pickup=stack && gripFrame && initialPark>.99;
        palm.userData.takingCard=!!pickup;
        const duration=Math.min(pickup ? .56 : .42,(palm.userData.releaseTime??.65)*.88);
        const t=Math.min(1,elapsed/duration);
        elapsed+=dt;
        const down=THREE.MathUtils.smoothstep(t,0,pickup ? .35 : .54);
        const release=THREE.MathUtils.smoothstep(t,pickup ? .32 : .46,pickup ? .67 : 1);
        cup.position.lerpVectors(startCup,rest,down);
        cup.quaternion.slerpQuaternions(startTurn,upright,down);
        // 先绕过杯口，再压到牌面。指尖抵达前，暗牌保持平放。
        const liftCard=THREE.MathUtils.smoothstep(t,.65,1);
        park=initialPark*(1-(pickup?liftCard:release));
        palm.userData.parkCard=park;
        if(t<1){
          if(initialGrip>0 || pickup){
            qa.copy(upper.quaternion);qb.copy(lower.quaternion);applied=true;
            goal.set(.085,0,.025).applyQuaternion(cup.quaternion).add(cup.position);
            const strength=initialGrip*(1-release);
            // 从握杯过渡到捏牌，躯干的支点不变，按夹点可达距离前倾。
            if(pickup && release>0){
              handle.copy(goal);
              stack.localToWorld(goal.set(0,.012,0));
              seat.worldToLocal(goal).lerp(handle,1-release);
              leanToHandle(seat,strength+release*(1-liftCard),release);
              goal.copy(handle);
            }else leanToHandle(seat,strength);
            reach(upper,lower,palm,seat.localToWorld(goal),strength,-1,model.getWorldQuaternion(facing),cupGuide,cupGuide?elbowReserve:undefined);
            if(pickup && t>.32){
              // 夹点与杯柄挂点不同，按当前骨长重新求解，抬腕由前臂带动。
              stack.localToWorld(goal.set(0,0,0));
              // 野猪的蹄缘由蒙皮单独计算，腕部只留出贴桌净空，接牌后再抬高避开杯缘。
              const height=species==='boar' ? .58 : species==='mage' ? .49 : .39;
              goal.y+=(species==='cat' ? -.006 : species==='boar' ? .032 : .014)+height*THREE.MathUtils.smoothstep(t,.65,.91)+.155*Math.sin(Math.PI*release);
              reach(upper,lower,gripFrame,goal,release*(1-THREE.MathUtils.smoothstep(liftCard,.23,1)),-1,facing,cupGuide,elbowReserve);
              rollWrist(stack,release*(1-liftCard));
            }
          }
          return;
        }
        returning=false;
        palm.userData.takingCard=false;
        lastGrip=0;
      }
      if (!fox) {
        park = Math.max(pose.park, amount ? 1 : park-dt*4);
        palm.userData.parkCard = park;
      }
      if (!amount && !target) return;
      amount = Math.max(target, amount - dt * 2.9);
      if (amount < .001) amount = 0;
      const drinking = pose.serving && !pose.victoryToast;
      const lift = THREE.MathUtils.smootherstep(amount, drinking ? .36 : .23, drinking ? 1 : .96);
      const grip = THREE.MathUtils.smootherstep(amount, 0, drinking ? .36 : .26);
      lastGrip=grip;
      // 浪人的肘至指尖比上臂长，转腕把杯柄朝外，避免折肘到极限时把杯沿顶到眼眶。
      const turn = species==='rogue' && !pose.victoryToast ? 2.29*lift : 0;
      qa.copy(upper.quaternion);qb.copy(lower.quaternion);
      applied=true;
      model.getWorldQuaternion(facing);
      // 酒杯中心偏离杯身。用同一旋转求出近侧杯沿和杯柄，避免倾斜时手穿过木杯。
      const toast = pose.victoryToast ? victoryMotion(species,pose.victory,pose.fx) : null;
      cup.rotation.set(toast ? 0 : -(.42+pose.sip)*lift, Math.PI, (.09+(toast?.twist ?? 0))*lift);
      if(turn)cup.rotateY(turn);
      handle.set(.085,0,.025).applyQuaternion(cup.quaternion);
      goal.copy(rest).add(handle);
      // 先探身再起杯，回落时反向执行，肩膀和掌心共用本帧的坐标。
      leanToHandle(seat,grip*(1-THREE.MathUtils.smoothstep(lift,0,.86)));
      if (mouth && !toast) {
        seat.worldToLocal(mouth.bone.localToWorld(raised.copy(mouth.local)));
        raised.sub(temp.set(-.028-.056*Math.sin(turn),.108,.056*Math.cos(turn)).applyQuaternion(cup.quaternion)).add(handle);
      } else {
        raised.set(-.04,.073*pose.fx,.40).applyQuaternion(facing).add(upper.getWorldPosition(temp));
        seat.worldToLocal(raised);
        raised.y += toast?.raise ?? 0;
      }
      goal.lerp(raised,lift);
      goal.y += .055*Math.sin(Math.PI*lift);
      reach(upper,lower,palm,seat.localToWorld(goal),grip,-1,facing,cupGuide,cupGuide ? elbowReserve : undefined);
      // 只转动现有骨段，超出臂长的目标由手臂可达范围限制。
      seat.worldToLocal(palm.getWorldPosition(cup.position)).sub(handle);
      cup.position.lerp(rest,1-THREE.MathUtils.smoothstep(lift,0,.04));
      cup.position.y = Math.max(cup.position.y,rest.y+.018*lift);
    },
  };
}

/** 胜利时与场景沿用同一只带金属箍的木酒杯。 */
export function Tankard() {
  return <><PropImage src={asset('assets/props/mug.png')} size={.19} position={[0,-.07,0]} /><Ale /></>;
}

/** 第一人称使用当前角色本身的手和袖子，摄像机旋转时仍托住杯身。 */
export function PlayerToast({ species, won }: { species: ModelKey; won: boolean }) {
  const group = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const fx = useFx();
  const pose = useRef({ open: .07, relief: .65, stackDepth: .014 });
  const rest = useMemo(()=>new THREE.Vector3(.29,TABLE_TOP+.07,1.34),[]);
  useFrame(({camera},dt) => {
    const g = group.current;
    if (!g) return;
    elapsed.current = won ? elapsed.current + dt*SPEED : 0;
    const t = elapsed.current;
    const rise = fx ? pulse(t,.26,1.02,2.21,2.97) : 0;
    // 第一人称手臂先从画幅下伸入，搭住杯柄后才抬杯，落稳后再退回画幅下。
    if (hand.current) {
      const grasp = pulse(t,.01,.26,2.97,3.26);
      hand.current.visible = grasp > 0;
      hand.current.position.set(0,-.75*(1-grasp),.63*(1-grasp));
      pose.current.open = .07+.86*(1-grasp);
    }
    if (!rise) {
      g.position.copy(rest);
      g.quaternion.identity();
      return;
    }
    const k = camera instanceof THREE.PerspectiveCamera ? Math.tan(camera.fov * Math.PI/360) : .5;
    const width = camera instanceof THREE.PerspectiveCamera ? camera.aspect : 1;
    g.position.set(-Math.min(.19,width*.19), k * (-.19 + .08 * fx), -.74);
    // 同一角色的第一人称敬酒与旁观节奏一致，手、杯、袖子共用父节点。
    const toast= victoryMotion(species,t,fx);
    g.position.y += toast.raise;
    g.position.applyQuaternion(camera.quaternion).add(camera.position).lerp(rest,1-rise);
    g.position.y += .058*Math.sin(Math.PI*rise);
    g.quaternion.identity().slerp(camera.quaternion,rise);
    g.rotateZ((-.095*fx+toast.twist)*rise);
  });
  return <group ref={group} position={rest} name={won && fx ? 'PlayerToast' : 'PlayerTankard'}>
    <group rotation-y={Math.PI}><Tankard /></group>
    {won && fx > 0 && <group ref={hand} visible={false}>
      <group rotation={[Math.PI/2-.19,.13,-.14]} position={species === 'cat' ? [0,.135,.022] : [-.083,.158,.025]}>
        <PlayerCardGrip species={species} releasePose={pose} />
      </group>
    </group>}
  </group>;
}

/** 用细长弧线和侧枝绘制一片黑羽，保留透明边缘。 */
function featherMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 80; canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  for (let i=1; i<79; i++) {
    const t = i / 80;
    const x = 31 + 19*t*t, y = 189 - 175*t;
    const size = 26 * Math.sin(Math.PI*t) ** .64;
    for (const side of [-1,1]) {
      if ((i + 7 * side) % 23 === 0) continue;
      ctx.strokeStyle = side > 0 ? '#16111c' : '#392d34';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+size*.8*side,y-6,x+side*size,y-size); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#937353'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(31,189); ctx.quadraticCurveTo(31,103,50,14); ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** 手指、头部与鼻翼使用不同的发射点，少量粒子在角色局部空间移动。 */
export function SignatureDust({ model, species, pose }: { model: THREE.Object3D; species: ModelKey; pose: Pose }) {
  const root = useRef<THREE.Group>(null);
  const fx = useFx();
  const feather = species === 'raven', magic = species === 'mage';
  const map = useMemo(()=>feather ? featherMap() : glowTexture(),[feather]);
  useLayoutEffect(()=>()=>{ if (feather) map.dispose() },[map,feather]);
  const anchors = useMemo(()=>({ tip:null as THREE.Object3D | null, base:new THREE.Vector3(), eye:new THREE.Vector3() }),[model]);
  useLayoutEffect(()=>()=>{ anchors.tip?.removeFromParent() },[anchors]);
  useFrame(()=>{
    const g = root.current;
    if (!g) return;
    const t = pose.age;
    g.visible = fx > 0 && t > .08 && t < (feather ? 1.63 : 1.14);
    if (!g.visible) return;
    if (magic) {
      anchors.tip ??= mageFingertip(model);
      if (!anchors.tip) { g.visible = false; return }
      g.worldToLocal(anchors.tip.getWorldPosition(anchors.base));
      anchors.base.y += .026;
      anchors.base.z += .037;
    } else {
      const eye = model.getObjectByName('EyeSocketLeft'), right = model.getObjectByName('EyeSocketRight');
      if (!eye || !right) { g.visible=false; return }
      eye.getWorldPosition(anchors.base).lerp(right.getWorldPosition(anchors.eye),.5);
      g.worldToLocal(anchors.base);
    }
    for (let i=0; i<g.children.length; i++) {
      const s = g.children[i] as THREE.Sprite;
      const u = (t-.08-i*(feather ? .24 : .051))/(feather ? 1.28 : magic ? .63 : .69);
      s.visible = u>0 && u<1;
      if (!s.visible) continue;
      const side = i%2 ? -1 : 1;
      s.position.copy(anchors.base);
      s.material.opacity = Math.sin(Math.PI*u)*fx;
      if (feather) {
        s.position.x += side*(.19 + .1*u + .052*Math.sin(7*u));
        s.position.y -= .11 + .64*u;
        s.position.z += .014 + .11*u;
        s.material.rotation = side*(.63+1.21*Math.sin(6*u));
        s.scale.set(.075,.164,1);
      } else if (magic) {
        s.position.x += .073 * Math.sin(i*3.61 + 2*u)*u;
        s.position.y += .153*u - .034*u*u;
        s.position.z += .03*u;
        s.scale.setScalar(i === 0 ? .12 : .043*(1-u*.59));
      } else {
        s.position.x += side*(.054+.082*u);
        s.position.y += -.122 - .12*u + .091*u*u;
        s.position.z += .17+.24*u;
        s.material.opacity *= .49;
        s.scale.setScalar(.05+.163*u);
      }
    }
  },-.92);
  const count = feather ? 2 : magic ? 8 : 6;
  return <group ref={root} visible={false} name={'SignatureDust-'+species}>
    {Array.from({length:fx === 1 ? count : count/2},(_,i)=><sprite key={i}>
      <spriteMaterial map={map} transparent depthWrite={false} color={magic ? i%2 ? '#ffb05b' : '#ffe6ac' : feather ? '#ffffff' : '#ebd9c4'}
        blending={magic ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </sprite>)}
  </group>;
}
