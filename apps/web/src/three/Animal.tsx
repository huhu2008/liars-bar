import { setSupportCurl } from './furRebuild';
import { dressMagePalm } from './handSurface';
import { makeListeningFocus } from './listeningFocus';
import {mountCharacterFinish} from './characterFinish';
import {useGame} from '../store';
import { BondWear } from './BondWear';
import { useQuality } from '../quality';
import { makeCadence, makeSpeechGesture, victoryMotion } from './characterCadence';
import { dramaticPose, type DramaCue } from './dramaticPose';
import { makeHabits } from './tableHabits';
import { useFx } from '../fx';
import { makeSignature, makeSignatureArm, mountChain, SignatureDust, Tankard } from './signatureEffects';
import { reach } from './selectionGesture';
import { mountBrass } from './rogueBrass';
import { makeRogueHair } from './rogueHair';
import { makeBodyActing } from './bodyActing';
import { makeCostumeMotion } from './costumeMotion';
import type { HeardShot } from './shotMotion';
import { smoothBodyClips } from './jointMotion';
import { makeExpression, type Feeling } from './tableEmotion';
import { makeFaceMotion } from './faceMotion';
import { gameNow, setGameTimeout, clearGameTimeout } from '../gameClock';
import { useFrame } from '@react-three/fiber';
import { useGameGLTF } from './useGameGLTF';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { asset } from '../data/assetPath';
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Character } from '../data/characters';
import { CharStandee } from './CharStandee';
import { CARD_D, CARD_W, FLOOR_Y, TABLE_TOP, CUP_RADIUS, CUP_SIDE } from './constants';
import { PropImage } from './PropImage';
import { characterModelPath, CHARACTER_STANDEES, MODEL_RENDER_HEIGHT } from './models';

import type { PlayingHand } from './OpponentCard';
import { consumeTableReaction, SPEED } from '../store';
import { foxGazeClips } from './foxGaze';
import { glowTexture } from './sceneTextures';
import { mageFingertip, makeReactionArm, reactionAngles, reactionArmWeight, type TableReaction } from './tableReaction';

// 倾角使用弧度，延迟使用秒。长喙侧听、猫的快瞥与法师的慢抬头保留不同节奏。
const listeningStyle = {
  fox:   { delay: 0,    speed: 8,  limit: .85, pitch: -.09, tilt: 0,    down: 0 },
  raven: { delay: .08,  speed: 10, limit: .94, pitch: -.04, tilt: .12,  down: .18 },
  boar:  { delay: .04,  speed: 8,  limit: .68, pitch: -.17, tilt: .02,  down: .16 },
  cat:   { delay: .075, speed: 16, limit: .89, pitch: -.06, tilt: -.10, down: .21 },
  mage:  { delay: .10,  speed: 5,  limit: .69, pitch: -.18, tilt: .03,  down: .20 },
  rogue: { delay: .03,  speed: 12, limit: .62, pitch: -.04, tilt: -.04, down: .12 },
};

// 听见质疑后，先移眼再转肩。保留快瞥、侧听、挺胸和慢抬头各自的停留时间。
const observerStyle = {
  fox:   {hold:.42, lean:.033, pitch:-.052, roll:.042},
  raven: {hold:.53, lean:.022, pitch:.032,  roll:.128},
  boar:  {hold:.56, lean:-.025,pitch:-.116, roll:.012},
  cat:   {hold:.30, lean:.046, pitch:.047,  roll:-.074},
  mage:  {hold:.68, lean:.024, pitch:-.11,  roll:.029},
  rogue: {hold:.38, lean:-.018,pitch:-.037, roll:-.063},
};

// 听到撞针后的反应延迟、回落时长（秒），以及低头、缩肩、侧倾幅度（弧度）。
const startleStyle = {
  fox:   {delay:.095, end:.55, pitch:.054, shoulder:.036, tilt:.065},
  raven: {delay:.075, end:.64, pitch:.102, shoulder:.024, tilt:.045},
  boar:  {delay:.115, end:.58, pitch:-.061,shoulder:.051, tilt:.018},
  cat:   {delay:.052, end:.48, pitch:.078, shoulder:.086, tilt:.078},
  mage:  {delay:.148, end:.78, pitch:.066, shoulder:.018, tilt:.026},
  rogue: {delay:.084, end:.62, pitch:.032, shoulder:.032, tilt:.094},
};

// 每位角色的起势、回落、受击过渡到倒下的时间（秒）、呼吸角频率与侧倾幅度（弧度）。
const bodyStyle = {
  fox:   { enter: .21, settle: .38, fall: .40, breath: 1.64, sway: .032 },
  raven: { enter: .25, settle: .43, fall: .46, breath: 1.32, sway: .022 },
  boar:  { enter: .23, settle: .46, fall: .52, breath: 1.51, sway: .043 },
  cat:   { enter: .15, settle: .28, fall: .52, breath: 2.18, sway: .038 },
  mage:  { enter: .28, settle: .49, fall: .40, breath: 1.18, sway: .019 },
  rogue: { enter: .16, settle: .31, fall: .34, breath: 1.79, sway: .026 },
};

// 质疑时视线领先肩背，重心稍后跟上。各列为起势时间、前倾角、偏头角和收手时间。
const challengeStyle = {
  fox:   { rise: .40, lean: -.034, glance: .058, back: .45 },
  raven: { rise: .51, lean: .038, glance: -.074, back: .69 },
  boar:  { rise: .57, lean: .054, glance: .030, back: .71 },
  cat:   { rise: .31, lean: .076, glance: -.112, back: .39 },
  mage:  { rise: .60, lean: .058, glance: .068, back: .56 },
  rogue: { rise: .36, lean: .032, glance: -.055, back: .39 },
};

/** 临界阻尼的解析步进。目标改变时保留角速度，转头换向会先减速再回转。 */
function easeAngle(axis: 'angle' | 'lift' | 'roll', velocity: Record<'angle' | 'lift' | 'roll', number>,
  current: number, target: number, frequency: number, dt: number) {
  const offset = current - target;
  const slope = velocity[axis] + frequency * offset;
  const decay = Math.exp(-frequency * dt);
  velocity[axis] = (velocity[axis] - frequency * slope * dt) * decay;
  return target + (offset + slope * dt) * decay;
}

export type Mood = 'idle' | 'think' | 'shock' | 'win' | 'dead';

/** 单个模型加载失败时保留原有立绘，避免中断整个牌桌。 */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** 揭牌回应时允许放低的举牌比例，空爪的动作单独处理。 */
const cardDips: Record<Character['species'], number> = {
  fox: .09, boar: .16, mage: .13, cat: .22, rogue: .10, raven: .18,
};

/** 按角色原骨架分配前臂旋转和腕部转角。牌与掌垫共同转动，不改变指长。 */
function readingPose(model:THREE.Object3D,species:Character['species']) {
  const fit={
    rogue:['tableForearm_R','RogueWristGrip',-.41,0,.39,-.50,0],
    // 把牌收到胸前，减少宽檐下压时对视线的遮挡。
    mage:['tableForearm_R','MageFingerWrist',-.46,-.36,0,0,0],
    boar:['forearm_R','BoarHoofWrist',-.1,-.42,0,0,0],
    fox:['mixamorigLeftForeArm','mixamorigLeftHand',-.24,.04,1.32,-.12,.52],
    // 屈肘把牌收至胸前，限制向内翻转，侧座也能看清喙部。
    raven:['forearm_R','RavenTalonWrist',-.39,-.78,0,.34,.43],
    // 小猫眼距较宽，肘部向前，爪腕将牌上沿送离鼻尖。
    cat:['forearm_R','CatPawWrist',.12,0,0,.42,0],
  } as const;
  const profile=fit[species];
  if(!profile)return null;
  const [armName,wristName,lift,turnArm,roll,pitch,yaw]=profile;
  const arm=model.getObjectByName(armName),wrist=model.getObjectByName(wristName);
  if(!arm?.parent||!wrist?.parent)return null;
  // 狐狸和小猫由肩部前送，肘部反向补偿，腕部单独调整牌面。
  const shoulder=species==='fox'?model.getObjectByName('mixamorigLeftArm'):species==='cat'?arm.parent:null;
  const advance=species==='cat' ? .24 : .42;
  const shoulderRest=new THREE.Quaternion();
  const armRest=new THREE.Quaternion(),wristRest=new THREE.Quaternion();
  const axis=new THREE.Vector3(),turn=new THREE.Quaternion(),frame=new THREE.Quaternion();
  const velocity={angle:0,lift:0,roll:0};
  let weight=0,applied=false;
  let releaseStart:number|undefined;
  /** 先转换到当前座位的方向，再把转轴放回骨骼父空间。 */
  function rotate(bone:THREE.Object3D,x:number,y:number,z:number,angle:number,progress=weight){
    axis.set(x,y,z).normalize().applyQuaternion(frame).applyQuaternion(bone.parent!.getWorldQuaternion(turn).normalize().invert());
    bone.quaternion.premultiply(turn.setFromAxisAngle(axis,angle*progress));
  }
  return {
    /** 还原混合器输出，避免跨帧累积。 */
    restore(){
      if(applied){shoulder?.quaternion.copy(shoulderRest);arm.quaternion.copy(armRest);wrist.quaternion.copy(wristRest)}
      applied=false;
    },
    /** 举牌时前臂先稳定，离手前让出原动画的飞牌轨迹。 */
    update(dt:number,holding:boolean,phase:number,response:number){
      // 长行程的举牌动作保留肘部速度，避免起手第一帧突然弹起。
      if(phase>=0){
        // 半途出牌按实际举起幅度缩放整段收臂曲线，避免等待固定高度再突然加速。
        const remaining=1-THREE.MathUtils.smootherstep(phase,.13,.71);
        // 保留切换瞬间的抬臂或回落速度，积分指数减速，避免出牌第一帧硬停。
        // 衰减比举牌和落腕更快，收臂包络仍在原定离手前归零。
        const decay=Math.exp(-32*dt);
        releaseStart=THREE.MathUtils.clamp((releaseStart??weight)+velocity.lift*(1-decay)/32,0,1);
        velocity.lift=remaining===0?0:velocity.lift*decay;
        weight=releaseStart*remaining;
      }else{
        releaseStart=undefined;
        // 回应时持牌手随动作略沉，避免把整副牌放下再举起。
        const target = holding ? 1 - response : 0;
        // 长前臂在相同角速度下爪尖走得更快，留出屈肘和回落时间。
        const frequency=species==='raven' ? (holding?8:11) : (holding?12:18);
        weight=easeAngle('lift',velocity,weight,target,frequency,dt);
      }
      if(weight<.001){weight=0;return}
      armRest.copy(arm.quaternion);wristRest.copy(wrist.quaternion);
      model.getWorldQuaternion(frame).normalize();
      if(shoulder){
        shoulderRest.copy(shoulder.quaternion);
        rotate(shoulder,1,0,0,-advance);
        rotate(arm,1,0,0,advance);
      }
      rotate(arm,1,0,0,lift);
      // 乌鸦先抬肘再收牌。沿同一条曲线反向放下，中途被打断也不会跳到另一套姿势。
      const lag=species==='raven' ? weight*(1-weight) : 0;
      const wristProgress=weight-.55*lag;
      if(turnArm)rotate(arm,0,1,0,turnArm,weight-.28*lag);
      // 蹄和手套随前臂一起翻转，避免单独扭腕挤压牌角。
      if(species==='boar'||species==='mage')rotate(arm,0,0,1,-.65);
      if(roll)rotate(shoulder?arm:wrist,0,0,1,roll);
      rotate(wrist,1,0,0,pitch,wristProgress);
      if(yaw)rotate(wrist,0,1,0,yaw,wristProgress);
      applied=true;
    },
  };
}

/** 浪人沿牌短边收指，狐狸用对向爪垫扣住牌角。旋转轴都以握点为基准。 */
function cardPinch(model: THREE.Object3D, fox:boolean) {
  const grip=model.getObjectByName('GripFrame');
  if(!grip)return null;
  // 使用原生爪垫骨骼，牌锚点与爪垫是独立分支，扣爪不会带动纸牌。
  const names=fox?['FoxPadOppose','TablePadOpposing0']:['TableThumb0','TableIndex0','TableMiddle0'];
  const localAxis=fox?new THREE.Vector3(-2,-2,1).normalize():new THREE.Vector3(1,0,0);
  // 指根对向，下一节绕自己的关节弯到牌角正面。旋转向量按握点坐标系的弧度标定。
  const padCurl=new THREE.Vector3(.14,.35,.63);
  const angles=fox?[.19,padCurl.length()]:[.047,-.049,-.026];
  padCurl.normalize();
  const joints=names.flatMap((name,i)=>{
    const bone=model.getObjectByName(name);
    return bone?.parent ? [{bone,parent:bone.parent,rest:new THREE.Quaternion(),axis:fox&&i===1?padCurl:localAxis,angle:angles[i]!}] : [];
  });
  const frame=new THREE.Quaternion(),turn=new THREE.Quaternion(),axis=new THREE.Vector3();
  let weight=0;
  return {
    /** 牌角仅在指节合拢后深入爪垫，松指时按同一权重退出。 */
    contact(){return weight},
    /** 混合动画前撤回上次旋转，防止指根角度累积。 */
    restore(){
      if(weight)for(const j of joints)j.bone.quaternion.copy(j.rest);
    },
    /** 同步手中牌的坐标系，手腕倾斜时仍向牌面收指。 */
    follow(held:boolean,untilRelease:number,dt:number){
      // 出牌时预留三张牌的叠厚，离手前约两帧开始松指。
      // 狐狸开始送牌就松开对向爪垫，原片段随后接管翻腕。
      const target=fox ? (held ? 1 : 0) : held ? .62 : untilRelease>.04 ? .5 : 0;
      weight=THREE.MathUtils.damp(fox ? weight : Math.min(weight,untilRelease>0 ? .5 : 1),target,target ? 18 : fox ? 20 : 32,dt);
      if(weight<.001){weight=0;return}
      grip.getWorldQuaternion(frame).normalize();
      for(const j of joints){
        j.rest.copy(j.bone.quaternion);
        axis.copy(j.axis).applyQuaternion(frame).applyQuaternion(j.parent.getWorldQuaternion(turn).normalize().invert());
        j.bone.quaternion.premultiply(turn.setFromAxisAngle(axis,j.angle*weight));
      }
    },
  };
}

/** 由桌边蒙皮近景标定。猫靠掌垫托牌，狐狸以爪侧夹牌，浪人给虎口留出净空。 */
const gripOffsets: Partial<Record<Character['species'], THREE.Vector3>> = {
  cat: new THREE.Vector3(0,.018,0),
  fox: new THREE.Vector3(0,-.009,0),
  rogue: new THREE.Vector3(0,0,.0035),
};

/** 野猪 v7 两档网格共用蹄缘顶点，按实际蒙皮位置计算牌背支撑面。 */
function boarContact(model: THREE.Object3D) {
  const grip = model.getObjectByName('GripFrame');
  const mesh = model.getObjectsByProperty('isSkinnedMesh', true).find(node =>
    node instanceof THREE.SkinnedMesh && node.geometry.attributes.position.count === 156896
  ) as THREE.SkinnedMesh | undefined;
  if (!grip || !mesh) return;
  const rim = [129414, 129723, 129725, 129726, 129990];
  // 屈腕时外缘越过原来的支撑点，额外量取外缘并在回正前平滑让位。
  const edge=[129745,129746,129747];
  const normal = new THREE.Vector3(), origin = new THREE.Vector3(), point = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  /** 更新握牌骨链后沿牌面法线投影，保留最靠外的蹄缘。 */
  return () => {
    grip.updateWorldMatrix(true, false);
    grip.parent?.parent?.updateWorldMatrix(false, true);
    mesh.updateWorldMatrix(true, false);
    normal.set(0, 1, 0).applyQuaternion(grip.getWorldQuaternion(rotation).normalize());
    origin.setFromMatrixPosition(grip.matrixWorld);
    let height = 0;
    for (const index of rim) {
      mesh.getVertexPosition(index, point).applyMatrix4(mesh.matrixWorld).sub(origin);
      height = Math.max(height, point.dot(normal));
    }
    const park=grip.parent?.userData.parkCard??0;
    if(grip.parent?.userData.takingCard){
      let outer=height;
      for(const index of edge){
        mesh.getVertexPosition(index,point).applyMatrix4(mesh.matrixWorld).sub(origin);
        outer=Math.max(outer,point.dot(normal));
      }
      height=THREE.MathUtils.lerp(height,outer,THREE.MathUtils.smoothstep(park,.12,.31));
    }
    return height;
  };
}

/** 用原左爪托住右爪所夹纸牌的侧边，出牌时提前松开，保持肩肘骨长。 */
function catSupportPaw(model: THREE.Object3D) {
  const tip = model.getObjectByName('CatSupportPad');
  const lower = tip?.parent;
  const upper = lower?.parent;
  const grip = model.getObjectByName('GripFrame');
  if (!tip || !lower || !upper || !grip) return null;
  const a = new THREE.Quaternion(), b = new THREE.Quaternion();
  const center = new THREE.Vector3(), goal = new THREE.Vector3();
  const frame = new THREE.Quaternion(), facing = new THREE.Quaternion();
  let influence = 0;
  return {
    /** 在下一帧混合基础动作之前还原原片段的肩肘旋转。 */
    restore() {
      if (!influence) return;
      upper.quaternion.copy(a);
      lower.quaternion.copy(b);
    },
    /** 跟随牌面朝向，爪垫靠近侧边，给牌的厚度和爪尖留出净空。 */
    follow(holding: boolean, dt: number) {
      influence = THREE.MathUtils.damp(influence, holding ? 1 : 0, holding ? 14 : 24, dt);
      // 与托牌臂共用衰减，避免牌已离手而趾尖仍夹紧。
      setSupportCurl(model,influence < .001 ? 0 : influence);
      if (influence < .001) { influence = 0; return; }
      a.copy(upper.quaternion);
      b.copy(lower.quaternion);
      grip.getWorldQuaternion(frame).normalize();
      goal.set(-CARD_W / 2 - .026, -.024, -CARD_D * .27).add(gripOffsets.cat!)
        .applyQuaternion(frame).add(grip.getWorldPosition(center));
      reach(upper, lower, tip, goal, influence, 1, model.getWorldQuaternion(facing));
    },
  };
}

/** 绕角色自己的肘关节抬高手牌，牌和手指共用同一套变换，不改变腕部握点。 */
function tableArmClearance(model: THREE.Object3D, species: Character['species']) {
  // 野猪蹄掌托牌较低，送牌时抬起前臂，让整叠下沿越过杯口。
  const rimAllowance = species === 'boar' ? .159 : species === 'cat' ? .026 : 0;
  // 浪人下落时每帧可跨过约 32 毫米，至少留两帧让前臂减速。
  const margin = species === 'rogue' ? .072 : .024;
  const grip = model.getObjectByName('GripFrame');
  // 六套手腕层级不同，从握点沿父链定位真正承重的前臂。
  let joint = grip?.parent;
  while (joint && !/forearm/i.test(joint.name)) joint = joint.parent;
  if (!grip || !joint?.parent) return null;
  const forearm = joint;
  const parent = joint.parent;
  const rest = new THREE.Quaternion(), frame = new THREE.Quaternion(), turn = new THREE.Quaternion();
  const start = new THREE.Vector3(), reach = new THREE.Vector3(), axis = new THREE.Vector3();
  let applied = false;
  return {
    /** 动画混合前先撤销上一帧的附加转角，避免每帧越抬越高。 */
    restore() {
      if (applied) forearm.quaternion.copy(rest);
      applied = false;
    },
    /** 以整张牌的半对角线作净空，覆盖倾斜的牌角与凸起的包边。 */
    lift() {
      forearm.getWorldPosition(start);
      grip.getWorldPosition(reach).sub(start);
      const height = TABLE_TOP + Math.hypot(CARD_W, CARD_D) / 2 + .032 + rimAllowance - start.y;
      const gap = reach.y - height;
      if (gap >= margin) return;
      // 二次曲线两端分别与安全高度和自然轨迹相切，最低点仍满足整张牌的净空。
      const target = gap <= -margin ? height : height + (gap + margin) ** 2 / (4 * margin);
      const length = reach.length();
      if (length < .001) return;
      const angle = Math.asin(THREE.MathUtils.clamp(target / length, -1, 1)) - Math.asin(THREE.MathUtils.clamp(reach.y / length, -1, 1));
      parent.getWorldQuaternion(frame).invert();
      axis.set(-reach.z, 0, reach.x).normalize().applyQuaternion(frame);
      if (axis.lengthSq() < .5) return;
      rest.copy(forearm.quaternion);
      forearm.quaternion.premultiply(turn.setFromAxisAngle(axis, Math.min(.8, angle)));
      applied = true;
    },
  };
}

// 原型椅模型从底到顶的 43.3% 处是椅面；深度取椅面中央略靠前的承托点。
const CHAIR_HEIGHT = 1.15;
const CHAIR_CENTER_Y = FLOOR_Y + CHAIR_HEIGHT / 2;
const CHAIR_SURFACE_Y = CHAIR_CENTER_Y + (0.433 - 0.5) * CHAIR_HEIGHT;

/** 加载独立骨架实例并播放与游戏状态对应的角色动作。 */
function AnimatedAnimal({ cup, drama, casual, asideYaw, composure, won, failedChallenge, feeling, species, height, action: requestedAction, playSignal, observedPlay, observedHand, speaking, consideringHand, seated, chairDepth, seatAngle, playerYaw, challengerYaw, attentionYaw, torsoLean, reaction, hand, onPlayEnd }: {
  drama: DramaCue; casual: boolean; asideYaw?: number; composure: number;
  cup: React.RefObject<THREE.Group | null>; won: boolean; failedChallenge: boolean; feeling: Feeling | null; species: Character['species']; height: number; action: string; playSignal?: string; observedPlay?: string; observedHand?: PlayingHand; speaking: boolean; consideringHand: boolean; seated: boolean; chairDepth: number; seatAngle: number; playerYaw: number; challengerYaw?: number; attentionYaw?: number; torsoLean: number; reaction: TableReaction | null; hand: PlayingHand; onPlayEnd: (key: string) => void;
}) {
  // 一次揭牌只演一次质疑，片段结束即混回呼吸，后续配音不再把骨架锁在尾帧。
  const [challengeDone, setChallengeDone] = useState(false);
  const action = requestedAction === 'challenge' && challengeDone ? 'idle' : requestedAction;
  useLayoutEffect(() => {
    // 离开本次质疑后，下一轮才能再次触发。
    if (requestedAction !== 'challenge') setChallengeDone(false);
  }, [requestedAction]);
  // 牌桌按角色加载带坐标锚点的资源，浪人使用其独立坐姿。
  const humanSeat = seated && (species === 'mage' || species === 'rogue');
  const modelPath = characterModelPath(species, seated);
  const gltf = useGameGLTF(asset(`assets/models/characters/${modelPath}.glb`));
  const model = useMemo(() => {
    const scene = cloneSkeleton(gltf.scene);
    // 缩放：用「实测渲染高度」反推（各模型根节点自带的缩放差了 100 倍）
    // 坐姿资源的原始高度由浏览器实际包围盒测得。
    const renderH = humanSeat ? (species === 'mage' ? 1.77 : 2) : (MODEL_RENDER_HEIGHT[species] ?? 1.9);
    const scale = height / renderH;
    scene.scale.multiplyScalar(scale);

    scene.updateMatrixWorld(true);
    const contact = seated && scene.getObjectByName('SeatContact');
    if (contact) {
      // 模型锚点位于臀部或袍底的承托面。三个方位共用椅子局部坐标，旋转后仍然贴合。
      const anchor = contact.getWorldPosition(new THREE.Vector3());
      scene.position.set(-anchor.x, CHAIR_SURFACE_Y - anchor.y, chairDepth + 0.10 - anchor.z);
    } else {
      scene.position.y = -new THREE.Box3().setFromObject(scene).min.y;
    }
    return scene;
  }, [gltf.scene, height, humanSeat, species, chairDepth, seated]);
  const fx = useFx();
  const toastNight=useGame(s=>s.toastNight);
  const quality = useQuality();
  const speechGesture = useMemo(() => makeSpeechGesture(species), [species,model]);
  const cadence = useMemo(() => makeCadence(species), [species,model]);
  // 复用座位包围球，避免每帧遍历蒙皮顶点或分配矩阵。
  const visibility = useMemo(() => ({
    cone:new THREE.Frustum(), matrix:new THREE.Matrix4(),
    bounds:new THREE.Sphere(new THREE.Vector3(),Math.max(.88,height*.55)), elapsed:0, ready:false,
  }), [model,height]);
  const theatrics = useMemo(() => dramaticPose(model, species, seatAngle), [model, species, seatAngle]);
  const habits = useMemo(() => makeHabits(model, species, seatAngle), [model, species, seatAngle]);
  const signature = useMemo(() => makeSignature(species), [model, species]);
  const salute = useMemo(() => seated ? makeSignatureArm(model, species) : undefined, [model, seated, species]);
  useLayoutEffect(() => species === 'fox' && seated ? mountChain(model, signature.pose) : undefined, [model, signature, species, seated]);
  // 浪人仍使用原来的头发及点头轨道，新增腰骨只负责出牌重心。
  const waist = useMemo(() => model.getObjectByName('RogueWaist'), [model]);
  // v13 的蒙皮几何由加载器共享，仅释放当前座位的骨骼纹理。
  useEffect(() => {
    if (!waist) return;
    return () => model.traverse(mesh => {
      if (mesh instanceof THREE.SkinnedMesh) mesh.skeleton.dispose();
    });
  }, [model,waist]);
  const torso = useMemo(() => model.getObjectByName('SeatedTorsoPivot'), [model]);
  const head = useMemo(() => !torso && seated ? model.getObjectByName('head') : undefined, [model, torso, seated]);
  // 浪人的发束和脸绑定在两个并列节点，点头及回忆动作要同步应用、同步撤销。
  const hairPivot = useMemo(() => head && species === 'rogue'
    ? model.getObjectByName('SeatedHeadPivot') : undefined, [head, species, model]);
  // 面部实例归当前座位所有，重挂时先释放上一份材质。
  const acting = useMemo(() => makeBodyActing(model, species), [model, species]);
  const hair = useRef<ReturnType<typeof makeRogueHair>>(null);
  const costume = useRef<ReturnType<typeof makeCostumeMotion> | null>(null);
  const face = useRef<ReturnType<typeof makeFaceMotion> | null>(null);
  useLayoutEffect(() => {
    if (!seated) return;
    const motion = makeFaceMotion(model, species);
    face.current = motion;
    const details = makeCostumeMotion(model, species);
    costume.current = details;
    // 发束在蒙皮材质就绪后再附到头骨，跟随当前座位释放。
    const clearBrass = species === 'rogue' ? mountBrass(model, true) : undefined;
    hair.current = species === 'rogue' ? makeRogueHair(model, true) : null;
    const releaseDetails=mountCharacterFinish(model,species,true);
    const releasePalm=species==='mage' ? dressMagePalm(model) : undefined;
    return () => {
      releasePalm?.();
      releaseDetails?.();
      clearBrass?.();
      hair.current?.dispose();
      hair.current = null;
      costume.current = null;
      details.dispose();
      face.current = null;
      motion.dispose();
    };
  }, [model, seated, species]);
  const nod = useRef(0);
  // 叠加在身体上半部，保持椅面接触；浪人独立头部则使用原头骨。
  const memoryJoint = torso ?? head;
  const pose = useMemo(() => ({ arm: undefined as ReturnType<typeof makeReactionArm> | undefined }), [model]);
  const spark = useRef<THREE.Sprite>(null);
  const fingertip = useMemo(() => ({ anchor: undefined as THREE.Object3D | null | undefined }), [model]);
  const overlay = useMemo(() => ({
    elapsed: 1, strength: 0, reaction: null as TableReaction | null, target: new THREE.Quaternion(), angles: new THREE.Euler(), rotation: new THREE.Quaternion(),
  }), [model]);
  const event = reaction?.revealSeq;
  useLayoutEffect(() => {
    if (event !== undefined && consumeTableReaction(event)) {
      overlay.reaction = reaction;
      overlay.strength = 1;
      overlay.elapsed = 0;
    }
  }, [event, overlay]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  // 先平顺身体骨骼，再叠加按座位计算的头颈朝向。
  const bodyClips = useMemo(() => seated
    ? smoothBodyClips(gltf.animations, species, model.getObjectByName('CardRelease')?.userData.releaseTime ?? .65)
    : gltf.animations, [model, seated, species, gltf.animations]);
  const clips = useMemo(() => seated && species === 'fox'
    ? foxGazeClips(bodyClips, playerYaw) : bodyClips, [seated, species, bodyClips, playerYaw]);
  // 在模型自身的正前方定义视线；浪人的独立头发蒙皮与头骨使用同一转角。
  // 独立的外观随机数避免干扰游戏决策，每个事件只在起始时取样。
  const expression = useMemo(() => {
    const bits = new Uint32Array(1);
    return makeExpression(species, () => crypto.getRandomValues(bits)[0]! / 4294967296);
  }, [species, model]);
  const listener = useMemo(() => {
    if (!seated) return null;
    const names = species === 'fox' ? ['mixamorigHead'] : species === 'rogue' ? ['head', 'SeatedHeadPivot'] : ['head'];
    const joints = names.flatMap(name => {
      const bone = model.getObjectByName(name);
      return bone?.parent ? [{ bone, rest: new THREE.Quaternion() }] : [];
    });
    // 次级动作跟在转头之后；肩部和收腕各自绕原骨骼旋转，髋腿保持就座。
    const support = species === 'raven' || species === 'boar' ? model.getObjectByName('spine')
      : species === 'rogue' ? model.getObjectByName('tableForearm_R') : undefined;
    return { joints, support, supportRest: new THREE.Quaternion(), velocity: { angle: 0, lift: 0, roll: 0 }, follow: 0, angle: 0, lift: 0, roll: 0, elapsed: 0, heard: false, returning: 0,
      voiceFocus:makeListeningFocus(),
      witnessTime:0, consideredFor: 0, cardCenter: new THREE.Vector3(), handPoint: new THREE.Vector3(), eyePoint: new THREE.Vector3(),
      seenPlay: undefined as string | undefined, sincePlay: Infinity, flightAge: Infinity, tableLean: 0, active: false, parentFrame: new THREE.Quaternion(), seatFrame: new THREE.Quaternion(),
      applied: new THREE.Quaternion(), rotation: new THREE.Quaternion(), angles: new THREE.Euler(0, 0, 0, 'YXZ') };
  }, [model, seated, species]);
  const reading = useMemo(() => seated ? readingPose(model,species) : null,[model,seated,species]);
  const pinch = useMemo(() => seated && (species === 'rogue'||species === 'fox') ? cardPinch(model,species==='fox') : null, [model, seated, species]);
  const supportPaw = useMemo(() => seated && species === 'cat' ? catSupportPaw(model) : null, [model, seated, species]);
  const contact = useMemo(() => seated && species === 'boar' ? boarContact(model) : undefined, [model, seated, species]);
  const clearance = useMemo(() => seated ? tableArmClearance(model, species) : null, [model, seated, species]);
  const style = bodyStyle[species];
  const cue = challengeStyle[species];
  // 快速切换时保留混合中的所有姿势及其实际权重，避免重新从单一动作开始。
  const blend = useMemo(() => ({
    sources: new Map<THREE.AnimationAction, number>(),
    current: null as THREE.AnimationAction | null, elapsed: 0, duration: 0,
  }), [mixer]);
  // 只有播放出牌动作时，新出牌标识才需要重启动画；其他反应不受其清空影响。
  const playKey = action === 'play' ? playSignal : undefined;
  useLayoutEffect(() => {
    nod.current = 0;
    hand.anchor = model.getObjectByName('CardRelease');
    hand.gripFrame = model.getObjectByName('GripFrame');
    // 野猪持牌侧紧邻杯口，离手先向上抛。
    hand.highToss = seated && species==='boar';
    hand.cornerGrip = seated && species==='fox' ? pinch?.contact : undefined;
    hand.stackSupport = seated ? (species === 'cat' ? 'pad' : species === 'mage' ? 'finger' : undefined) : undefined;
    hand.gripOffset = seated ? gripOffsets[species] : undefined;
    return () => { hand.highToss = false; hand.stackSupport = undefined; hand.hoofHeight = undefined; hand.cornerGrip = undefined; hand.gripOffset = undefined; hand.gripFrame = undefined; hand.anchor = undefined; hand.play = undefined; hand.key = undefined; hand.finished = undefined; };
  }, [model, hand, seated, species, pinch]);
  useFrame((_state, delta) => {
    // 仅节流完全离屏且没有事件的待机骨架。重新入镜时补回累计时间；
    // 若开始出牌或举枪，旧待机积时不计入新片段，不能跳过松指与枪响帧。
    // 举杯和收腕期间保持完整更新，避免转向侧座时用积攒的时间跳过抓柄动作。
    const background=visibility.ready && seated && !toastNight && !signature.pose.serving && requestedAction==='idle' && !reaction && !won &&
      !failedChallenge && !consideringHand && !speaking && challengerYaw===undefined && attentionYaw!==undefined &&
      !drama.feint && !drama.observing && !drama.witness && !drama.danger && !blend.sources.size;
    if (background && cup.current?.parent) {
      const {cone,matrix,bounds}=visibility;
      cup.current.parent.localToWorld(bounds.center.set(0,CHAIR_SURFACE_Y+.46,chairDepth*.5));
      cone.setFromProjectionMatrix(matrix.multiplyMatrices(_state.camera.projectionMatrix,_state.camera.matrixWorldInverse));
      visibility.elapsed+=delta;
      if (!cone.intersectsSphere(bounds) && visibility.elapsed < (quality==='low' ? .10 : .065)) return;
      delta=visibility.elapsed;
    }
    visibility.elapsed=0;
    visibility.ready=true;
    // 浪人沿用原骨架，用头部轻点回应说话；先撤销上一帧叠加，防止姿势累积。
    // 每帧先撤销上一帧的记忆反应，再由动画混合器正常更新原动作。
    salute?.restore();
    habits.restore();
    pinch?.restore();
    supportPaw?.restore();
    clearance?.restore();
    reading?.restore();
    theatrics.restore();
    acting.restore();
    let arm = pose.arm;
    if (arm?.applied) {
      arm.upper.quaternion.copy(arm.restUpper);
      arm.lower.quaternion.copy(arm.restLower);
      arm.applied = false;
    }
    if (spark.current) spark.current.visible = false;
    if (memoryJoint) {
      overlay.rotation.invert();
      memoryJoint.quaternion.multiply(overlay.rotation);
      hairPivot?.quaternion.multiply(overlay.rotation);
    }
    overlay.rotation.identity();
    if (head) head.rotateX(-nod.current);
    hairPivot?.rotateX(-nod.current);
    if (listener?.active) {
      for (const { bone, rest } of listener.joints) bone.quaternion.copy(rest);
      listener.support?.quaternion.copy(listener.supportRest);
    }
    const step = delta * SPEED;
    blend.elapsed += step;
    if (blend.current && blend.sources.size) {
      const amount = THREE.MathUtils.smoothstep(blend.elapsed, 0, blend.duration);
      let remaining = 0;
      for (const [source, weight] of blend.sources) {
        const influence = weight * (1 - amount);
        remaining += influence;
        source.setEffectiveWeight(influence);
        if (amount === 1) source.stop();
      }
      blend.current.setEffectiveWeight(1 - remaining);
      if (amount === 1) blend.sources.clear();
    }
    mixer.update(step);
    const accent = signature.step(step, fx, requestedAction === 'challenge' || challengerYaw !== undefined,
      won, action === 'recover', failedChallenge, seated && toastNight, requestedAction==='idle' && !drama.observing && challengerYaw===undefined);
    // 空蹄落下触桌时轻震一次。沿用摄像机瞬时振动，减弱档不晃动画面。
    if (species === 'boar' && action === 'challenge' && fx === 1 && accent.age >= .52 && accent.age - step < .52) {
      _state.camera.userData.shotImpulse = { at: gameNow(), amount: .004 };
    }
    // 反应被对局动作打断时短暂衰减，避免上一帧的抬手突然消失。
    const activeReaction = overlay.reaction;
    let ravenResponse = 0, cardDip = 0;
    // 乌鸦的长前臂与躯干一起缓停，动作被打断时保留原速度，落稳时速度归零。
    const fadeTime = species === 'raven' ? .39 : .28;
    if (!reaction || action !== 'idle') overlay.strength = Math.max(0, overlay.strength - step / fadeTime);
    const responding = memoryJoint && activeReaction && overlay.elapsed < 1 && overlay.strength > 0;
    const responseWeight = THREE.MathUtils.smoothstep(overlay.strength, 0, 1);
    let glanceYaw = 0;
    if (responding) {
      overlay.elapsed = Math.min(1, overlay.elapsed + delta * SPEED / (species==='raven' ? 1.14 : .72));
      reactionAngles(species, activeReaction, overlay.elapsed, overlay.angles);
      // 狐狸侧目主要靠转头，肩线只跟随小部分角度，避免持牌爪甩向外侧。
      if (species === 'fox' && torso && listener?.joints.length) {
        glanceYaw = overlay.angles.y * .73;
        overlay.angles.y -= glanceYaw;
      }
    }
    if (listener) {
      const listening = challengerYaw !== undefined;
      const dt = delta * SPEED;
      const observer=action==='idle' && fx>0 ? drama.observing : undefined;
      const role=observerStyle[species];
      listener.witnessTime=observer?listener.witnessTime+Math.min(dt,.1):0;
      const emotion = expression(feeling, dt, action === 'idle' && !listening && !observer);
      const gesture = listeningStyle[species];
      if (listening && !listener.heard) listener.elapsed = 0;
      if (!listening && listener.heard) listener.returning = 1;
      listener.heard = listening;
      listener.elapsed += dt;
      listener.returning = Math.max(0, listener.returning - dt / .65);
      const alert = listening && listener.elapsed >= gesture.delay;
      // 坐着等牌时先观察行动者，偶尔低头看桌面，短暂停留后才抬头。
      // 座位相位与性格节奏错开，避免整桌同时点头。
      const waiting = !observer && !listening && listener.returning === 0 && action === 'idle' && attentionYaw !== undefined;
      // 在发言人切换的瞬间记录当前头部方向，眼球先找目标，颈部稍后跟随。
      const available=waiting && !reaction && !consideringHand && !won && !speaking && fx>0;
      const focus=listener.voiceFocus(delta, available ? drama.speaker : undefined,
        available && !!drama.holdSpeaker, attentionYaw??0, listener.angle, gesture.delay, gesture.limit);
      const orient=focus.orient*focus.weight;
      const habit = habits.step(dt, casual && waiting && !reaction && !speaking, waiting && !reaction, composure, fx);
      const quiet=waiting && !speaking && !reaction && habit.weight<.02 && !won;
      const response=cadence(dt,feeling,quiet && consideringHand,quiet,fx);
      const celebration=won ? victoryMotion(species,accent.victory,fx) : null;
      const beat = THREE.MathUtils.euclideanModulo(mixer.time / (8 + 14 / gesture.speed) + seatAngle * .37 + gesture.limit, 1);
      const idlePeek = waiting ? (1-orient)*THREE.MathUtils.smoothstep(beat, .47, .58) * (1 - THREE.MathUtils.smoothstep(beat, .70, .84)) : 0;
      // 听到出牌后先看向桌面，停留片刻才重新观察对手；速度和偏头习惯沿用各角色的性格。
      if (observedPlay && observedPlay !== listener.seenPlay) {
        listener.seenPlay = observedPlay;
        listener.flightAge=0;
        // 牌落桌后事件会清空，仍让已开始的注视自然走完。
        // 先看出牌人的手，接近松指时才追踪落牌；玩家直接出牌，省去起手时间。
        const windup = observedHand ? observedHand.anchor?.userData.releaseTime ?? .65 : 0;
        listener.sincePlay = -Math.max(0, windup - .19) - gesture.delay - .6 / gesture.speed;
      }
      listener.sincePlay += dt;
      // 挂载新牌发生慢帧时，给眼睛留出起势时间，避免第一帧跳到目标。
      listener.flightAge+=Math.min(dt,.05);
      const age = listener.sincePlay;
      const tracking = waiting ? THREE.MathUtils.smoothstep(age, 0, .17 + 1.2 / gesture.speed) *
        (1 - THREE.MathUtils.smoothstep(age, .48 + gesture.delay, .88 + 2.5 / gesture.speed)) : 0;
      // 视线先到，肩背随后略探再放松；只绕躯干承托点转动，不挪髋部。
      listener.tableLean = THREE.MathUtils.damp(listener.tableLean, tracking * (.05 + gesture.down * .16), gesture.speed * .45, dt);
      // 轮到自己时先扫过手中真实的牌，再抬眼观察对面。转角由本角色的头骨与握点决定。
      // 下一位的读牌动作等飞牌落稳再开始，思考和规则计时保持独立。资源异常时按时释放。
      const flight=drama.flight;
      const followCards=observedPlay && flight && fx>0 && listener.flightAge<2.25;
      const readyToRead=consideringHand && (!followCards || flight.landedFor>.10+gesture.delay);
      listener.consideredFor = readyToRead ? listener.consideredFor + dt : 0;
      // 上轮的质疑者优先于本轮的新牌。扫视先于转头，随后把视线平滑交给手牌。
      const recall = responding && waiting && !speaking && !won
        ? responseWeight * THREE.MathUtils.smoothstep(overlay.elapsed, 0, .09)
          * (1 - THREE.MathUtils.smootherstep(overlay.elapsed, .39, .74)) : 0;
      let study = 0, handYaw = 0, handPitch = 0;
      const eyes = listener.joints[0]?.bone;
      if (waiting && readyToRead && eyes && hand.gripFrame) {
        study = THREE.MathUtils.smoothstep(listener.consideredFor, 0, .22) *
          (1 - THREE.MathUtils.smoothstep(listener.consideredFor, .6, 1.3 + gesture.delay));
        // 读牌用上一帧实际渲染的牌心与双眼中点，避免把偏心夹点当牌面中心。
        const card=hand.held?.visible ? hand.held : hand.gripFrame;
        card.getWorldPosition(listener.cardCenter);
        if(face.current?.locate)face.current.locate(listener.eyePoint);
        else eyes.getWorldPosition(listener.eyePoint);
        const direction=model.worldToLocal(listener.handPoint.copy(listener.cardCenter))
          .sub(model.worldToLocal(listener.eyePoint));
        // 眼球承担最后一点偏转，避免低头过深或下巴贴肩。
        // 骨架按 XYZ 欧拉角叠加。先在视线方向上分配俯仰与左右转角，再反解骨架角度。
        const yaw=THREE.MathUtils.clamp(Math.atan2(direction.x,direction.z)*.84,-.84,.84);
        const pitch=THREE.MathUtils.clamp(Math.atan2(-direction.y,Math.hypot(direction.x,direction.z))*.78,0,.68);
        handYaw=Math.asin(Math.sin(yaw)*Math.cos(pitch));
        handPitch=Math.min(species==='raven' ? .31 : species==='mage' ? .21 : .71,Math.atan2(Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)));
      }
      // 先看牌、再瞥一眼仍在桌边的对手，收回时让真实出牌片段接手。
      study *= (1-response.scan) * (1-recall);
      // 正在读牌时让出随机看桌面的动作，避免与同一时刻的低头角度互相抵消。
      // 飞牌时先转动眼球，头部稍后跟进。读自己的手牌、质疑和对白优先。
      const pursuit=waiting && followCards && flight.visible && !reaction && !speaking
        ? THREE.MathUtils.smootherstep(listener.flightAge,gesture.delay,gesture.delay+.14)
          *(1-THREE.MathUtils.smootherstep(flight.landedFor,.10+gesture.delay,.38+1.2/gesture.speed))
          *(1-THREE.MathUtils.smootherstep(listener.flightAge,1.95,2.25))
          *(1-study)*(1-orient)*fx : 0;
      let flightYaw=0,flightPitch=0;
      if(pursuit && flight && eyes){
        if(face.current?.locate)face.current.locate(listener.eyePoint);
        else eyes.getWorldPosition(listener.eyePoint);
        const ray=model.worldToLocal(listener.handPoint.copy(flight.center)).sub(model.worldToLocal(listener.eyePoint));
        flightYaw=THREE.MathUtils.clamp(Math.atan2(ray.x,ray.z)*.8,-gesture.limit,gesture.limit);
        flightPitch=THREE.MathUtils.clamp(Math.atan2(-ray.y,Math.hypot(ray.x,ray.z))*.74,-.08,species==='raven'?.24:.36);
      }
      const peek=idlePeek*(1-study)*(1-pursuit)*(1-recall);
      const downward = Math.max(peek, tracking);
      const watch = waiting ? THREE.MathUtils.clamp(THREE.MathUtils.lerp(attentionYaw, asideYaw ?? attentionYaw, Math.max(response.scan,habit.aside)), -.64, .64) * (.85 - .64 * downward) : 0;
      // 呼吸、观察与换重心使用不同周期，身体滞后于头部，外侧座位也避免同时摆动。
      const phase = mixer.time * style.breath + seatAngle * 1.83;
      const shift = Math.sin(phase * .39) * Math.sin(phase * .23 + 1.2);
      const extra = theatrics.sample(dt, drama, action, fx);
      // 撞针事件由枪声与后坐共用。排除本人及主动出牌，后台暂停时不消耗反应时间。
      const heard=_state.camera.userData.heardShot as HeardShot|undefined;
      const reflex=startleStyle[species];
      const since=heard && heard.seat!==drama.eyeSeat && (action==='idle'||action==='challenge') && fx>0
        ? (gameNow()-heard.at)*SPEED/1000-reflex.delay : -1;
      const startled=since>=0 && since<reflex.end;
      // 质疑还未收手时仅眨眼，避免额外的肩部偏转改变手腕轨迹。
      const flinch=startled && action==='idle' ? fx*(heard?.loud?1:.24)*THREE.MathUtils.smootherstep(since,0,.12)
        *(1-THREE.MathUtils.smootherstep(since,.14,reflex.end)) : 0;
      const recoilBlink=startled ? fx*(heard?.loud?1:.36)*THREE.MathUtils.smoothstep(since,0,.06)
        *(1-THREE.MathUtils.smoothstep(since,.14,.31)) : 0;
      const breath = .9 * extra.breath - 1.45 * accent.sigh + emotion.breath * Math.sin(phase + .22 * Math.sin(phase * .47));
      // 质疑打断抚袖、摸脸和闲看；原关节控制器在几帧内完成收手。
      const actingPose = acting.sample(dt, action === 'idle' && !reaction && !observer, breath, study, listening || !!observer,
        action === 'play' ? blend.current?.time ?? 0 : -1, hand.anchor?.userData.releaseTime ?? .65, speaking || consideringHand || drama.witness || overlay.strength>0 && overlay.elapsed<1 ? 0 : fx);
      // 连续受挫会略收下颌和前倾，连胜时抬头后靠。旁观者也保留上轮的余韵。
      // 头、肩与手臂共用同一条时间曲线，不重复播放原动画片段。
      // 沿当前注视方向偏开，避免两侧玩家一齐朝同一边倒。手指与持牌握点继续由骨架驱动。
      actingPose.lift+=reflex.pitch*flinch;
      actingPose.shoulder+=reflex.shoulder*flinch;
      actingPose.lean-=.045*flinch;
      actingPose.flick+=reflex.tilt*flinch*Math.tanh(listener.angle*4);
      actingPose.lift += extra.pitch - .076 * habit.mood;
      actingPose.scan += extra.yaw;
      actingPose.flick += extra.roll;
      actingPose.lean += extra.lean + .035*response.load - .032*response.memory;
      actingPose.lift += -.048*response.swallow - .027*response.memory;
      actingPose.shoulder += .018*response.swallow - .014*response.memory;
      // 庆祝只由演出层公开的胜者触发，保持原角色的杯柄与腕骨约束。
      if (celebration) {
        actingPose.lean+=celebration.lean;
        actingPose.flick+=celebration.roll;
        actingPose.lift+=celebration.pitch;
        actingPose.scan+=celebration.yaw;
      }
      actingPose.lean -= .047 * habit.mood;
      actingPose.tilt += .024 * habit.mood;
      if(species === 'fox') actingPose.lift -= .078 * habit.weight;
      if(species === 'cat') actingPose.tilt -= .082 * habit.weight;
      const relaxed = waiting && !consideringHand ? 1 - downward : 0;
      // 头先偏向对方，躯干接力，手臂停留时身体仍在回落。用片段时间兼容变速。
      const time = action === 'challenge' ? blend.current?.time ?? 0 : 0;
      const glanceLead = THREE.MathUtils.smoothstep(time, 0, cue.rise * .62)
        * (1 - THREE.MathUtils.smoothstep(time, cue.rise, cue.rise + .72));
      const transfer = THREE.MathUtils.smoothstep(time, .09, cue.rise + .14)
        * (1 - THREE.MathUtils.smoothstep(time, cue.rise + .15, cue.rise + .91));
      // 浪人的肩臂直接读取前倾量，不能旋转同时承载双腿的根节点。
      if (species === 'rogue') actingPose.lean += cue.lean * transfer;
      // 等待举证时目光先移到当事人，头部随后跟进；翻牌时改看桌心。
      const ageOfCall=listener.witnessTime;
      const eyeYaw=!observer || observer.cards ? 0 : ageOfCall<role.hold ? observer.challenger : observer.claimant;
      const followYaw=!observer || observer.cards ? 0 : ageOfCall<role.hold+.075 ? observer.challenger : observer.claimant;
      const catchUp=THREE.MathUtils.smootherstep(ageOfCall,gesture.delay,gesture.delay+.13);
      const attention=fx*catchUp;
      const follow=THREE.MathUtils.clamp(followYaw,-gesture.limit,gesture.limit);
      const settle=THREE.MathUtils.smoothstep(ageOfCall,.12,.42)*fx;
      actingPose.lean+=settle*(observer?.cards ? .058 : role.lean);
      actingPose.lift+=attention*(observer?.cards ? .22 : role.pitch);
      actingPose.flick+=attention*role.roll*Math.sign(followYaw);
      const baseTarget = observer ? THREE.MathUtils.lerp(listener.angle,follow*fx,catchUp) : alert ? THREE.MathUtils.clamp(challengerYaw!, -gesture.limit, gesture.limit) : THREE.MathUtils.lerp(watch, handYaw, study) + (.04 * shift + actingPose.glance) * relaxed + cue.glance * glanceLead + actingPose.scan;
      // 头部受颈部转角限制，眼睛保留朝向发言人所需的余角，避免转完又盯回桌心。
      const priority=focus.weight*(1-tracking);
      // 颈部只分担剩余转角，保留狐狸侧目和浪人扬下巴等原有表演。
      const eyeSeat = recall > 0 ? activeReaction?.challenger : focus.seat;
      const speakerEye=drama.eyePositions?.[eyeSeat??-1];
      let recalledYaw = activeReaction?.yaw ?? 0;
      // 侧座并非等角分布，沿模型本地前向测量实际眼位；位置尚未登记时保留座位估算。
      if (recall && speakerEye && speakerEye.lengthSq() > .01 && face.current?.locate) {
        face.current.locate(listener.eyePoint);
        const ray = model.worldToLocal(listener.handPoint.copy(speakerEye)).sub(model.worldToLocal(listener.eyePoint));
        recalledYaw = Math.atan2(ray.x, ray.z);
      }
      const orientHead = recall * THREE.MathUtils.smoothstep(overlay.elapsed, .07, .25);
      // 眼球分担约八度，扣除身体与狐狸单独侧目的转角，避免同一转向重复叠加。
      const neckYaw = THREE.MathUtils.clamp(recalledYaw * .86, -gesture.limit, gesture.limit)
        - (overlay.angles.y + glanceYaw) * responseWeight;
      const tracked=THREE.MathUtils.lerp(THREE.MathUtils.lerp(baseTarget,focus.head,priority),flightYaw,pursuit);
      const target=THREE.MathUtils.lerp(tracked, neckYaw, orientHead);
      // 眼球和颈部分别从前一位说话人的方向过渡，避免间歇时反向扫视。
      const eyeGoal = observer ? eyeYaw*fx : listening ? challengerYaw : THREE.MathUtils.lerp(baseTarget,focus.eye,priority);
      // 无可见飞牌时才按原出牌时间预判，淡入淡出，避免松指时猛然低头。
      const anticipate=waiting ? .75*THREE.MathUtils.smootherstep(age,-.06,.065)
        *(1-THREE.MathUtils.smootherstep(age,.14,.25))*(1-pursuit) : 0;
      const glance = Math.max(observer?.cards ? .92*fx : 0,downward,study,anticipate);
      // 下颌与播放时间同步，重音带动头部，手牌保持原来的离手时刻。
      const ownEye=drama.eyePositions?.[drama.eyeSeat??-1];
      if(ownEye)face.current?.locate?.(ownEye);
      // 对手使用实时眼位，玩家使用相机位置。目标尚在眼眶后方时先按座位方向扫视。
      const gazeWeight=recall > 0 ? recall : focus.orient*priority;
      const eyeYawGoal=THREE.MathUtils.lerp(eyeGoal,recalledYaw,recall)-listener.angle;
      // 手中牌与桌面牌各自拥有独立目标，过渡时按注视强度插值，不在两点间瞬移。
      const ownRead=study*(1-downward)*(1-priority);
      const cardWeight=pursuit+ownRead;
      if(pursuit && flight)listener.cardCenter.lerp(flight.center,pursuit/cardWeight);
      // 使用同一片段时钟控制眼睑和身体，暂停、倍速与末帧钳制保持一致。
      if(action==='eliminated')face.current?.settle(dt,blend.current?.time??0,speaking,delta);
      // 只读取已触发的受击或空枪片段，不从预先计算的胜负状态推断表情。
      const impact=action==='hit'||action==='recover'?action:null;
      const emphasis = action === 'eliminated' ? 0 :
        face.current?.update(dt, eyeYawGoal, glance, listening || !!observer, speaking, delta, Math.min(emotion.value + response.memory*.44 + accent.toast*.64*fx, accent.doubt > .02 ? -.93 * accent.doubt : 1), emotion.variant, emotion.onset, accent.pulse, accent.sweep, accent.flick, response.swallow, speakerEye, gazeWeight, listener.cardCenter, cardWeight, impact, blend.current?.time??0, recoilBlink);
      // 对白只在空闲时驱动头肩。主动动作继续使用原有手腕、离牌和枪口约束。
      const phrase=speechGesture(delta,emphasis ?? 0,emphasis != null && speaking && action==='idle' && !observer && !alert && !reaction,fx);
      actingPose.lean+=phrase.lean;
      actingPose.shoulder+=phrase.shoulder;
      actingPose.flick+=phrase.roll;
      // 慢性格也要在短暂的读牌停顿结束前看清牌，抬眼后恢复各自节奏。
      const readSpeed=THREE.MathUtils.lerp(gesture.speed,Math.max(gesture.speed,10),study);
      // 短暂回望使用独立于读牌的跟随速度，不改变平时的呼吸、听牌和低头速度。
      const yawSpeed = THREE.MathUtils.lerp(readSpeed * (waiting ? .9 : 1.8), 12 + gesture.speed * .5, recall);
      listener.angle = easeAngle('angle', listener.velocity, listener.angle, target, yawSpeed, dt);
      listener.lift = easeAngle('lift', listener.velocity, listener.lift, alert ? gesture.pitch : .126 * accent.doubt + .114 * accent.sigh - .053 * accent.toast + emotion.lift + actingPose.lift + phrase.pitch + gesture.down * Math.sin(Math.PI * listener.returning) + .18 * peek + THREE.MathUtils.lerp(.24 * tracking * (1 - peek),flightPitch,pursuit) + handPitch * study * (1 - downward), readSpeed * 1.5, dt);
      listener.roll = easeAngle('roll', listener.velocity, listener.roll, alert ? Math.sign(target) * gesture.tilt : emotion.roll + actingPose.flick + gesture.tilt * tracking + 1.25 * style.sway * shift * relaxed, gesture.speed * 1.3, dt);
      if (waist) {
        const strength = action === 'play' ? fx : 0;
        waist.rotation.y = THREE.MathUtils.damp(waist.rotation.y, actingPose.turn * strength, 13, dt);
        waist.rotation.x = THREE.MathUtils.damp(waist.rotation.x, actingPose.drive * strength, 10, dt);
        waist.rotation.z = THREE.MathUtils.damp(waist.rotation.z, actingPose.drop * strength, 8, dt);
      }
      if (torso) {
        // 腰部只绕座椅承托点转动，逐渐让出出牌动作所需空间。
        const rest = action === 'idle';
        const turn = THREE.MathUtils.clamp(listener.angle, -.55, .55);
        // 出牌按离手时钟带动肩背，动作被打断时从当前角度接回注视方向。
        const throwing = action === 'play';
        const yaw = rest ? .16 * turn : cue.glance * transfer * .46 + actingPose.turn * fx;
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, yaw, throwing ? 12 : gesture.speed * .6, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, style.sway * shift * relaxed + actingPose.tilt, 4, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x,
          actingPose.lean + cue.lean * transfer + (rest ? torsoLean + listener.tableLean + .036 * study : 0), 9, dt);
      }
      listener.follow = THREE.MathUtils.damp(listener.follow, alert ? 1 : observer ? .52*settle : species === 'rogue' && waiting ? .27 * study + .12 * (1 + breath) : 0, species === 'rogue' ? 14 : 5, dt);
      listener.active = (listener.support ? listener.follow : 0) + Math.abs(listener.angle) + Math.abs(glanceYaw) + Math.abs(listener.lift) + Math.abs(listener.roll) > .0001;
      if (listener.active) {
        // 把座位局部旋转换算到各自的骨骼父空间，避免镜像骨架朝反方向看。
        model.getWorldQuaternion(listener.seatFrame);
        listener.rotation.setFromEuler(listener.angles.set(listener.lift, listener.angle + glanceYaw * responseWeight, listener.roll));
        if (listener.support) {
          listener.supportRest.copy(listener.support.quaternion);
          if (species === 'rogue') listener.support.rotateX(-.10 * listener.follow);
          else if (species === 'raven') listener.support.rotateY(.16 * listener.angle * listener.follow);
          else listener.support.rotateX(-.09 * listener.follow);
        }
        for (const { bone, rest } of listener.joints) {
          rest.copy(bone.quaternion);
          bone.parent!.getWorldQuaternion(listener.parentFrame).invert().multiply(listener.seatFrame);
          listener.applied.copy(listener.parentFrame).multiply(listener.rotation).multiply(listener.parentFrame.invert());
          bone.quaternion.premultiply(listener.applied);
        }
      }
    }
    if (head) {
      nod.current = THREE.MathUtils.damp(nod.current, action === 'idle' ? torsoLean : 0, 9, step);
      head.rotateX(nod.current);
      hairPivot?.rotateX(nod.current);
    }
    if (responding) {
      overlay.rotation.identity().slerp(overlay.target.setFromEuler(overlay.angles), responseWeight);
      memoryJoint.quaternion.multiply(overlay.rotation);
      hairPivot?.quaternion.multiply(overlay.rotation);
      // 收爪与待机共用同一条骨链，揭牌时只切换力度。
      const gesture = reactionArmWeight(species, activeReaction, overlay.elapsed) * responseWeight;
      if (species === 'raven') ravenResponse = gesture;
      // 只跟随回应的有效拍点。狐狸护牌，法师轻放，浪人的收袖由手臂承担。
      cardDip = gesture * cardDips[species];
      if (arm === undefined) arm = pose.arm = makeReactionArm(model, species, height);
      if (arm) {
        const amount = gesture;
        arm.restUpper.copy(arm.upper.quaternion);
        arm.restLower.copy(arm.lower.quaternion);
        arm.upper.quaternion.slerp(arm.goalUpper, amount);
        arm.lower.quaternion.slerp(arm.goalLower, amount);
        arm.applied = true;
      }
      // 蒙皮在首次进桌后才应用坐姿；此时采样当前手的位置并缓存挂点。
      if (spark.current && fingertip.anchor === undefined) fingertip.anchor = mageFingertip(model);
      if (spark.current && fingertip.anchor) {
        const amount = gesture;
        // 可见指尖是蒙皮末端，光从指腹前方亮起，手部仍正常遮挡火光。
        const dot = spark.current;
        fingertip.anchor.getWorldPosition(dot.position);
        dot.parent!.worldToLocal(dot.position);
        dot.position.y += .046;
        dot.position.z += .045;
        dot.scale.setScalar(.19 * amount * fx);
        dot.visible = amount > .12;
      }
    }
    if (listener) {
      acting.apply(ravenResponse);
      theatrics.apply();
      reading?.update(step,action==='idle' && !accent.park && !hand.anchor?.userData.parkCard && !!hand.held?.visible && !won && !drama.witness,
        action==='play'?(blend.current?.time??0)/(hand.anchor?.userData.releaseTime??.65):-1,cardDip);
      if (action !== 'eliminated') clearance?.lift();
      pinch?.follow(action === 'idle' && !!hand.held?.visible,
        action === 'play' ? (hand.anchor?.userData.releaseTime ?? .65) - (blend.current?.time ?? 0) : 0, step);
      supportPaw?.follow(!drama.witness && action === 'idle' && !!hand.held?.visible && !reaction, step);
      habits.apply(hand.luckyDie);
      salute?.apply(accent, cup.current, action === 'challenge', habits.pose.weight, step, action==='play' ? hand.stack : null);
      if (contact) hand.hoofHeight = contact();
      // 所有骨骼叠加完成后再采样衣物惯性，避免漏掉抬手和收腕。
      // 倒下阶段仍采样真实骨骼惯性，末帧后留出阻尼收尾时间，关闭主动甩发。
      if (action !== 'eliminated' || blend.elapsed < 3) {
        costume.current?.update(step, listener.angle, listener.lift);
        hair.current?.update(step, action==='eliminated'?0:accent.flick);
      }
    }
  }, -1);
  useLayoutEffect(() => {
    const clip = THREE.AnimationClip.findByName(clips, action)
      ?? THREE.AnimationClip.findByName(clips, 'idle');
    if (!clip) return;
    const next = mixer.clipAction(clip);
    const previous = blend.current;
    const loop = action === 'idle';
    // 用混合器的对局时间延续呼吸周期；不同座位错开起点，收手后也不会齐齐从第一帧吸气。
    const rate = humanSeat && loop ? .7 : action === 'challenge' && species === 'boar' ? .81 : 1;
    next.reset();
    if (loop && clip.duration > 0) {
      next.time = THREE.MathUtils.euclideanModulo(mixer.time * rate + seatAngle / (2 * Math.PI) * clip.duration, clip.duration);
    }
    // 出牌和反应动作只播放一次，淘汰状态停在末帧。
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    // 人类角色的呼吸节奏适当放慢，事件动作仍按原速播放。
    next.setEffectiveTimeScale(rate);
    next.clampWhenFinished = !loop;
    // 只改变姿态权重，动作时钟与手牌的离手标记继续使用原片段时间。
    if (previous && previous !== next) {
      blend.sources.set(previous, previous.getEffectiveWeight());
      blend.sources.delete(next);
      let total = 0;
      for (const source of blend.sources.keys()) {
        const weight = source.getEffectiveWeight();
        blend.sources.set(source, weight);
        total += weight;
      }
      blend.elapsed = 0;
      // 质疑时持牌臂从胸前转到身侧，比向前出牌的行程长，单独放缓过渡，保留出牌时标。
      // 长臂收回需要更长的减速距离，只延长质疑回位，不改变出牌与落桌时间。
      // 受击时头颈仍在后仰或侧转。让倾倒与后仰的后半程重叠，不延迟片段起点和退场。
      const from=previous.getClip().name;
      blend.duration = action === 'eliminated' && from === 'hit' ? style.fall
        : loop && from === 'challenge' ? cue.back
        : loop ? style.settle : action === 'challenge' ? style.settle
        : action === 'play' ? style.enter : .2;
      next.setEffectiveWeight(Math.max(0, 1 - total));
    } else if (!previous) {
      next.setEffectiveWeight(1);
    }
    // 待机片段没有指节轨道。首次启用出牌轨道前撤销附加弯曲，防止混合器把握姿保存为骨骼原姿。
    pinch?.restore();
    next.play();
    blend.current = next;
    hand.play = playKey ? next : undefined;
    hand.key = playKey;
    if (!playKey && action !== 'challenge') return;
    // 根据本角色真正的片段结束事件归位，避免猫咪等较长动作被截断。
    const finish = (event: { action: THREE.AnimationAction }) => {
      if (event.action !== next) return;
      // 只响应当前片段，混出中的旧片段结束时不能打断新动作。
      if (action === 'challenge') {
        setChallengeDone(true);
        return;
      }
      if (!playKey) return;
      hand.finished = playKey;
      onPlayEnd(playKey);
    };
    mixer.addEventListener('finished', finish);
    return () => mixer.removeEventListener('finished', finish);
  }, [action, clips, mixer, playKey, humanSeat, hand, onPlayEnd, seatAngle, blend, style, cue, pinch]);
  useEffect(() => () => { mixer.stopAllAction(); mixer.uncacheRoot(model); }, [mixer, model]);
  return <>
    <primitive object={model} />
    <BondWear model={model} species={species} seated={seated} />
    {seated && fx > 0 && (species === 'raven' || species === 'boar' || species === 'mage') &&
      <SignatureDust model={model} species={species} pose={signature.pose} />}
    {fx > 0 && species === 'mage' && <sprite ref={spark} name="MemorySpark" visible={false}>
      <spriteMaterial map={glowTexture()} color="#ffba50" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </sprite>}
  </>;
}

export function Actor({
  drama = {},
  character,
  hand,
  position,
  rotationY,
  playerYaw,
  challengerYaw,
  alive = true,
  vacant = false,
  isTurn = false,
  mood = 'idle',
  variant = 'table',
  shooting = false,
  shotDied = false,
  speaking = false,
  gaze = 0,
  casual = false, asideYaw, composure = 0,
  thinking = false,
  feeling = null,
  reaction = null,
  tense = false,
  pressure = 0,
  playSignal,
  observedPlay,
  observedHand,
  failedChallenge = false,
  challenge = false,
}: {
  drama?: DramaCue;
  character: Character;
  hand: PlayingHand;
  position: [number, number, number];
  rotationY: number;
  /** 从本座位正前方看向玩家眼位所需的水平转角。 */
  playerYaw: number;
  /** 被质疑时相对本座位的质疑者方向。 */
  challengerYaw?: number;
  alive?: boolean;
  /** 公开淘汰的下一轮卸下角色，桌椅与原酒杯继续使用同一实例。 */
  vacant?: boolean;
  isTurn?: boolean;
  mood?: Mood;
  variant?: 'table' | 'preview';
  /** 正在举枪顶着自己脑袋 */
  shooting?: boolean;
  /** 这一枪有没有打中 */
  shotDied?: boolean;
  /** 正在说这句台词（高亮，让玩家知道话是谁说的） */
  speaking?: boolean;
  /** 视线方向：别人说话时头会偏过去 */
  gaze?: number;
  casual?: boolean; asideYaw?: number; composure?: number;
  /** 正在斟酌出哪张牌（身体微微前倾） */
  thinking?: boolean;
  /** 上轮公开质疑产生的动作。 */
  feeling?: Feeling | null;
  reaction?: TableReaction | null;
  /** 公开手牌数量很少时显得紧张。 */
  tense?: boolean;
  /** 局势压力 0–1：手牌越少越紧张（1 = 只剩一张） */
  pressure?: number;
  /** 新出牌事件的稳定标识，变化时重新播放出牌动作。 */
  playSignal?: string;
  /** 其他座位的实际出牌，用于驱动旁观视线。 */
  observedPlay?: string; observedHand?: PlayingHand;
  /** 仅在公开翻牌证实本人质疑有误时做懊恼反应。 */
  failedChallenge?: boolean;
  /** 本角色正在质疑。 */
  challenge?: boolean;
}) {
  const cup = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const speechBody = useRef<THREE.Group>(null);
  // 引擎先更新胜负，画面需等举枪和枪声后才展示受击与淘汰。
  const [shotStage, setShotStage] = useState<'waiting' | 'impact' | 'finished'>('waiting');
  useEffect(() => {
    // 空枪结束后清除阶段，防止下一次举枪先闪现上一次受击动作；淘汰角色保留终态。
    if (!shooting) {
      if (alive) setShotStage('waiting');
      return;
    }
    setShotStage('waiting');
    const impact = setGameTimeout(() => setShotStage('impact'), 750 / SPEED);
    const finish = setGameTimeout(() => setShotStage('finished'), 1450 / SPEED);
    return () => { clearGameTimeout(impact); clearGameTimeout(finish); };
  }, [shooting, shotDied]);

  // 出牌事件即使被紧接着的质疑清除，也让手牌动画有时间完成。
  const [activePlay, setActivePlay] = useState<string | undefined>();
  useLayoutEffect(() => {
    if (shooting || !alive) setActivePlay(undefined);
    else if (playSignal) setActivePlay(playSignal);
  }, [playSignal, shooting, alive]);
  // 只结束刚刚播放的那一次动作，连续出牌时不会清掉较新的片段。
  const finishPlay = useCallback((key: string) => {
    setActivePlay(current => current === key ? undefined : current);
  }, []);
  // 枪击演出结束后保持淘汰姿态，到下一轮发牌时腾出座位。
  const eliminated = !alive && (!shotDied || shotStage === 'finished');
  const effectiveMood: Mood = eliminated ? 'dead' : alive ? mood : 'idle';
  const action = eliminated ? 'eliminated'
    : shooting && shotStage === 'impact' ? (shotDied ? 'hit' : 'recover')
    : activePlay ? 'play' : challenge && !shooting ? 'challenge' : 'idle';

  // 挂点布局按身高缩放；枪本身用固定世界尺寸，不跟着人一起变巨
  const spec = CHARACTER_STANDEES[character.species];
  // 按实际侧面坐姿对齐椅座；两只高个角色的臀部不能沿用统一的前后偏移。
  const chairDepth = character.species === 'fox' ? -.19 : character.species === 'raven' ? -0.35 : character.species === 'cat' ? -0.1 : -0.42;
  const seatedModelOffsetY = variant === 'table' && character.species === 'boar' ? -0.05 : 0;
  const anchoredSeat = variant === 'table';
  // 躯干旋转量使用弧度，在说话、思考和压力同时发生时也保持轻微前倾。
  const torsoLean = alive
    ? (speaking ? 0.035 : 0) + (thinking ? 0.05 : 0) + (tense ? 0.025 : 0) + pressure * 0.02
    : 0;
  // 野猪沿用原坐姿模型的前后偏移。
  const seatedModelOffsetZ = variant === 'table'
    ? character.species === 'boar' ? -0.24 : 0
    : 0;

  /** 出场动画：从下方升起 + 淡入，像刚坐下 */
  const introAt = useRef<number | null>(null);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + position[0];
    if (!anchoredSeat && introAt.current === null) introAt.current = state.clock.elapsedTime + (position[0] * 0.35 + 0.6);

    // 说话高亮平滑进入和退出，避免台词切换时角色突然放大或位移。
    if (speechBody.current && !anchoredSeat) {
      const blend = 1 - Math.exp(-10 * Math.min(delta, 0.1));
      const targetScale = speaking ? 1.05 : 1;
      speechBody.current.scale.setScalar(THREE.MathUtils.lerp(speechBody.current.scale.x, targetScale, blend));
      speechBody.current.position.z = THREE.MathUtils.lerp(speechBody.current.position.z, speaking ? 0.08 : 0, blend);
    }

    if (ring.current) {
      const mat = ring.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isTurn ? 0.7 + Math.sin(t * 3) * 0.5 : 0;
      mat.opacity = isTurn ? 0.9 : 0.15;
    }

    if (body.current) {
      // 压力：手牌少的人呼吸更快、身体更往前压（像在死撑）
      const press = Math.max(0, Math.min(1, pressure));
      const breatheSpeed = 1.35 + press * 0.85;
      const breatheAmp = 0.008 + press * 0.009;
      // 牌桌骨架从挂载时就开始观察和落肩，固定髋部，避免表演在桌下播完。
      if (anchoredSeat) {
        body.current.position.y = 0;
        return;
      }
      // 入场：还没到出场时刻就藏在桌面下，之后升上来（叠加到呼吸位移之上）
      const since = state.clock.elapsedTime - (introAt.current ?? 0);
      const raw = since < 0 ? 1 : Math.max(0, 1 - Math.min(1, since / 0.7));
      const rise = raw * raw;

      // 思考时身体往前压一点，像趴在桌上挑牌
      const leanTarget = (thinking ? 0.055 : 0) + (tense ? 0.035 : 0) + press * 0.03;
      body.current.position.z = THREE.MathUtils.lerp(
        body.current.position.z,
        leanTarget,
        0.06,
      );
      body.current.position.y =
        Math.sin(t * breatheSpeed) * breatheAmp - (thinking ? 0.012 : 0) - press * 0.02 - rise * 1.3;
      // 终局：赢家站起来（上浮 + 比例微增），其他人保持原样
      const standing = effectiveMood === 'win' ? 1 : 0;
      body.current.position.y += standing * 0.16;
      const targetScale = 1 + standing * 0.04;
      body.current.scale.setScalar(
        THREE.MathUtils.lerp(body.current.scale.x, targetScale, 0.04),
      );
      body.current.rotation.z = THREE.MathUtils.lerp(
        body.current.rotation.z,
        effectiveMood === 'dead' ? 0.32 : 0,
        0.05,
      );
    }


  });

  // 立绘单独等待纹理，避免一位角色的占位图片延迟整桌渲染。
  const standeeFallback = (
    <Suspense fallback={null}>
      <CharStandee species={character.species} mood={effectiveMood} alive={alive}
        seated={variant === 'table'} gaze={gaze} tense={tense} tellAmp={character.tell?.amp ?? 0.5} />
    </Suspense>
  );

  return (
    <group key={character.species} position={position} rotation={[0, rotationY, 0]}>
      {variant === 'table' && (
        <PropImage
          src={asset('assets/props/chair.png')}
          size={CHAIR_HEIGHT}
          position={[0, CHAIR_CENTER_Y, chairDepth]}
          opacity={0.92}
        />
      )}

      {/* 酒杯属于座位，独立于角色加载、躯干动作及特效档位。桌边留空给牌堆和随身物件。 */}
      {anchoredSeat && <group ref={cup} name={effectiveMood === 'win' ? 'VictoryTankard' : character.species === 'fox' ? 'IdleTankard' : 'SeatTankard'}
        position={[CUP_SIDE, TABLE_TOP + .07, Math.hypot(position[0],position[2]) - CUP_RADIUS]}
        rotation-y={Math.PI}>
        <Tankard />
      </group>}
      {!vacant && <group ref={body} name="SeatedActorBody">
        <group ref={speechBody} position={[0, seatedModelOffsetY, 0]}>
          <ModelBoundary key={character.species} fallback={standeeFallback}>
            <Suspense fallback={standeeFallback}>
              <group position={[0, 0, seatedModelOffsetZ]}>
                <AnimatedAnimal
                  cup={cup}
                  drama={drama}
                  casual={casual && alive && !shooting && !challenge}
                  asideYaw={asideYaw}
                  composure={composure}
                  won={effectiveMood === 'win'}
                  failedChallenge={failedChallenge}
                  species={character.species}
                  height={spec.height}
                  action={action}
                  speaking={speaking}
                  consideringHand={isTurn && alive && !speaking && !shooting && !challenge}
                  observedPlay={observedPlay}
                  observedHand={observedHand}
                  playSignal={activePlay}
                  seated={variant === 'table'}
                  seatAngle={rotationY}
                  playerYaw={playerYaw}
                  challengerYaw={challengerYaw}
                  attentionYaw={alive && !shooting && !challenge ? gaze : undefined}
                  chairDepth={chairDepth}
                  torsoLean={torsoLean}
                  feeling={alive && !shooting ? feeling : null}
                  reaction={alive && !shooting && !challenge ? reaction : null}
                  hand={hand}
                  onPlayEnd={finishPlay}
                />
              </group>
            </Suspense>
          </ModelBoundary>
        </group>

      </group>}

      {!vacant && variant === 'table' && (
        <mesh ref={ring} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.33, speaking ? 0.5 : 0.41, 36]} />
          <meshStandardMaterial
            color={character.palette.accent}
            emissive={character.palette.accent}
            emissiveIntensity={speaking ? 1.6 : isTurn ? 0.7 : 0.35}
            transparent
            opacity={speaking ? 0.85 : isTurn ? 0.45 : 0.25}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}
