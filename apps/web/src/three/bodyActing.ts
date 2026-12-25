import * as THREE from 'three';
import type { ModelKey } from './models';

// 吸气、从容后靠、收肩和出牌探身的幅度分别按体型标定，单位为弧度。
const acting = {
  fox:   { inhale: .018, rest: -.072, shrug: .035, reach: .062 },
  raven: { inhale: .014, rest: -.022, shrug: .046, reach: .052 },
  boar:  { inhale: .032, rest: .028, shrug: .048, reach: .105 },
  cat:   { inhale: .019, rest: -.017, shrug: .072, reach: .076 },
  mage:  { inhale: .013, rest: .019, shrug: .022, reach: .045 },
  rogue: { inhale: .018, rest: -.036, shrug: .035, reach: .048 },
};

// 以离手为基准指定送肩的幅度、到位时刻和收势时长。狐狸用左爪，方向相反。
const delivery = {
  fox:   { yaw: -.106, peak: .77, back: .48 },
  raven: { yaw: .119, peak: .83, back: .56 },
  rogue: { yaw: .128, peak: .86, back: .49 },
  mage:  { yaw: .079, peak: .93, back: .62 },
  cat:   { yaw: .103, peak: .70, back: .42 },
  boar:  { yaw: .084, peak: .90, back: .59 },
};

// 到桌时的观察顺序和坐稳节奏。角度使用弧度，时间使用对局秒数。
const arrival = {
  fox:   { span: 1.72, scan:  .29, dip: .12, lean: -.085, tilt:  .062 },
  cat:   { span: 1.26, scan: -.36, dip: .18, lean:  .098, tilt: -.092 },
  boar:  { span: 1.86, scan:  .16, dip: .14, lean:  .126, tilt:  .028 },
  raven: { span: 2.05, scan: -.27, dip: .17, lean:  .072, tilt: -.105 },
  mage:  { span: 2.24, scan:  .18, dip: .23, lean:  .091, tilt:  .034 },
  rogue: { span: 1.58, scan: -.31, dip: .13, lean:  .096, tilt:  .067 },
};

/** 起手、停留、回落三个阶段共用连续速度，端点速度为零。 */
function beat(t: number, start: number, peak: number, hold: number, end: number) {
  return THREE.MathUtils.smootherstep(t, start, peak) * (1 - THREE.MathUtils.smootherstep(t, hold, end));
}

/** 浪人没有独立胸骨。绕支撑点带动上臂，避免肩部运动把扶膝手和持牌手一起抬起。 */
function rogueShoulder(arm: THREE.Object3D, forearm?: THREE.Object3D) {
  // 左袖口取自坐姿原网格，右侧使用实时肘关节。支点都转换到上臂局部空间。
  const cuff = new THREE.Vector3(.112, -.469, .11).applyQuaternion(arm.quaternion.clone().invert());
  const origin = new THREE.Vector3(), offset = new THREE.Vector3();
  const turn = new THREE.Quaternion(), before = new THREE.Quaternion();
  const angles = new THREE.Euler();
  let pitch = 0;
  return {
    /** 原有动画混合器只覆盖部分位置轨道，每帧先还原肩部位置。 */
    restore() { arm.position.copy(origin); },
    /** 持牌肩先行，扶膝肩稍后跟上，腕部继续服从原片段的离手时刻。 */
    apply(dt: number, lean: number, tilt: number) {
      pitch = THREE.MathUtils.damp(pitch, lean, forearm ? 12 : 7, dt);
      origin.copy(arm.position);
      before.copy(arm.quaternion);
      const pivot = forearm?.position ?? cuff;
      offset.copy(pivot).applyQuaternion(before);
      turn.setFromEuler(angles.set(pitch, 0, tilt));
      arm.quaternion.premultiply(turn);
      arm.position.add(offset).sub(offset.copy(pivot).applyQuaternion(arm.quaternion));
      // 抵消上臂新增的旋转，让右前臂及其子节点保持原来的朝向。
      if (forearm) forearm.quaternion.premultiply(turn.copy(arm.quaternion).invert().multiply(before));
    },
  };
}

/** 为每个座位保留独立的换重心节奏和肩背惯性。 */
export function makeBodyActing(model: THREE.Object3D, species: ModelKey) {
  const style = acting[species];
  const entry = arrival[species];
  let entering = true;
  let entryWeight = 0;
  const fox = species === 'fox';
  const human = species === 'mage' || species === 'rogue';
  const left = model.getObjectByName(fox ? 'mixamorigLeftShoulder' : human ? 'arm_L' : 'upper_arm_L');
  const right = model.getObjectByName(fox ? 'mixamorigRightShoulder' : human ? 'arm_R' : 'upper_arm_R');
  const tail = fox ? model.getObjectByName('tail_independent_trial') : undefined;
  const fingers = species === 'mage' ? model.getObjectByName('MageFingerCurl') : undefined;
  const thumb = species === 'mage' ? model.getObjectByName('MageFingerOppose') : undefined;
  // 乌鸦空爪沿原有肘关节向内收，避免以胸前的近距离目标反解出向上翻的肘部。
  const elbow = species === 'raven' ? model.getObjectByName('forearm_L') : undefined;
  // 左侧空爪独立绑定，旧模型与选角模型没有这两个关节。
  const wrist = elbow?.getObjectByName('RavenFreeWrist');
  const knuckle = wrist?.getObjectByName('RavenFreeKnuckle');
  // 对指两节与前爪四列均从模型读取，沿用角色自身的网格和袖口。
  const talons = ['Thumb', 'ThumbTip', 'Outer', 'Ring', 'Middle', 'Index']
    .map(name => wrist?.getObjectByName('RavenFree' + name));
  const [opposed, tip, outer, ring, middle, index] = talons;
  let grasp=0;
  let brushTurn=true;
  let brushAllowed=false;
  // 前臂旋转跟随屈肘，回落时稍迟复位，避免沿原轨迹机械倒放。
  let clawTurn=0;
  // 空爪没有单独的腕骨，先由上臂卸力，再让肘和前臂依次收拢。
  let armLead=0;
  // 仅坐姿浪人具备桌边前臂。旧角色资源缺少该节点时仍按原方式播放。
  const forearm = species === 'rogue' ? model.getObjectByName('tableForearm_R') : undefined;
  const shoulders = left && right && forearm?.parent === right
    ? { left: rogueShoulder(left), right: rogueShoulder(right, forearm), dt: 0 } : null;
  // 左手只带动搭膝的两指，肩臂和发牌腕保持独立。
  const resting = species === 'rogue'
    ? ['RestIndexBase','RestIndexBend','RestMiddleBase','RestMiddleBend'].map(name=>model.getObjectByName(name)) : [];
  let indexLift=0, middleLift=0;
  const joints = [...resting, left, right, tail, fingers, thumb, elbow, wrist, knuckle, ...talons, forearm].flatMap(bone => bone ? [{ bone, rest: bone.quaternion.clone() }] : []);
  let applied = false;
  let time = 0;
  let settle = 0;
  let shoulder = 0;
  let lateral = 0;
  let glance = 0;
  let next = entry.span + .55 + Math.random() * 1.9;
  let direction = Math.random() < .5 ? -1 : 1;
  let duration = 2.6;
  const pose = { drive: 0, drop: 0, turn: 0, scan: 0, brush: 0, flick: 0, lean: 0, tilt: 0, glance: 0, lift: 0, shoulder: 0, rub: 0, tail: 0 };

  return {
    /** 先撤销次级动作，再交还给基础骨架。 */
    restore() {
      if (applied) {
        shoulders?.left.restore();
        shoulders?.right.restore();
        for (const { bone, rest } of joints) bone.quaternion.copy(rest);
      }
      applied = false;
    },
    /** 不读取牌面。出牌预备和回落以实际松指时间为中心，空闲动作在出牌前淡出。 */
    sample(dt: number, idle: boolean, breath: number, study: number, alert: boolean, playTime: number, release: number, spareHand=1) {
      if (shoulders) shoulders.dt = dt;
      // 忽略资源解码拖长的首帧。中途开始出牌时让出控制，不在回位后重播入座。
      time += Math.min(dt, .1);
      if (!idle || alert || time > entry.span) entering = false;
      if (time > next + duration) {
        brushTurn=!brushTurn;
        next = time + 1.4 + Math.random() * 2.6;
        duration = 2 + Math.random() * 1.8;
        direction = -direction;
      }
      const phase = (time - next) / duration;
      const weight = beat(phase, 0, .32, .54, 1);
      settle = THREE.MathUtils.damp(settle, idle ? 1 : 0, 8, dt);
      // 头先转向观察目标，肩背随后承重，动作结束时让视线先回到牌面。
      glance = THREE.MathUtils.damp(glance, idle ? direction * weight : 0, 10, dt);
      lateral = THREE.MathUtils.damp(lateral, idle ? glance : 0, idle ? 4 : 8, dt);
      const prepare = beat(playTime, 0, release * .28, release * .32, release * .71);
      const reach = beat(playTime, release * .28, release * .94, release + .025, release + .57);
      // 准备出牌时食指先松，中指稍后跟上。收回到膝盖即止，不向下穿入衣料。
      if (resting[0]) {
        const think = idle && !alert && !brushTurn ? spareHand * study : 0;
        const first = .19*beat(playTime,0,release*.34,release*.46,release*.98)
          + .115*think*beat(phase,.07,.24,.27,.48);
        const second = .095*beat(playTime,release*.14,release*.53,release*.58,release+.12)
          + .065*think*beat(phase,.14,.31,.34,.55);
        indexLift=THREE.MathUtils.damp(indexLift,first,17,dt);
        middleLift=THREE.MathUtils.damp(middleLift,second,15,dt);
      }
      const tension = alert ? 1 : study * .46;
      shoulder = THREE.MathUtils.damp(shoulder, idle ? style.shrug * (tension + .38 * breath) : 0, 6, dt);
      pose.lean = settle * (style.rest * (1 - study) + style.inhale * breath) + style.reach * (reach - .38 * prepare);
      // 反向蓄力后肩线先行，腕部离牌后肩背再回正。
      const motion = delivery[species];
      const send = beat(playTime, release * .19, release * motion.peak, release + .055, release + motion.back);
      pose.turn = motion.yaw * (send - .286 * prepare);
      pose.drive = style.reach * (reach - .38 * prepare);
      pose.drop = motion.yaw * .30 * send;
      pose.tilt = lateral * (fox ? .064 : .034) + pose.drop;
      pose.glance = glance * (species === 'cat' ? .19 : .095);
      pose.lift = settle * (species === 'boar' ? -.065 * tension : species === 'cat' ? .055 * tension : -.018 * breath);
      // 浪人先偏头甩开鬓发，再小幅回摆，发梢随头部惯性收住。
      const toss = beat(phase, .06, .23, .26, .54) - .32 * beat(phase, .29, .49, .52, .81);
      pose.flick = species === 'rogue' ? -.155 * toss * settle : 0;
      // 每隔一次换重心才收爪。被打断后跳过剩余半拍，避免突然从中段起手。
      if(phase<=.04)brushAllowed=brushTurn;
      if(!idle || alert || !spareHand)brushAllowed=false;
      const curl=elbow && brushAllowed ? beat(phase,.06,.38,.44,.9)*spareHand : 0;
      pose.brush=THREE.MathUtils.damp(pose.brush,curl,brushAllowed?10:14,dt);
      if(elbow){
        // 提前约一成秒启动，屈肘尚未结束时肩膀已开始放松。
        const lead=brushAllowed ? beat(phase,.015,.32,.39,.83)*spareHand : 0;
        armLead=THREE.MathUtils.damp(armLead,lead,brushAllowed?11:18,Math.min(dt,.08));
        // 只在空闲时保留转腕惯性，出牌或举杯时及时让出手臂。
        // 指根最后收拢，切换道具时快速放松，不继承上一轮握姿。
        grasp=THREE.MathUtils.damp(grasp,brushAllowed ? clawTurn : 0,brushAllowed?9:22,Math.min(dt,.08));
        const follow=brushAllowed ? 8 : 18;
        clawTurn=THREE.MathUtils.damp(clawTurn,brushAllowed ? pose.brush : 0,follow,Math.min(dt,.08));
      }
      pose.shoulder = shoulder;
      pose.rub = settle * study * Math.sin(time * 17) * .055;
      pose.tail = settle * (.09 * Math.sin(time * 1.37) + .18 * lateral);
      // 先看桌面，再侧目观察，肩背滞后坐稳。肘腕和视线各自有独立的缓入缓出。
      const t = time / entry.span;
      entryWeight = THREE.MathUtils.damp(entryWeight, entering ? 1 : 0, 12, dt);
      const active = entryWeight * settle;
      const scan = beat(t, .09, .33, .42, .88) - .35 * beat(t, .48, .71, .76, 1);
      const load = beat(t, .03, .31, .35, .74) - .26 * beat(t, .48, .74, .78, 1);
      pose.scan = entry.scan * scan * active;
      pose.lift += active * entry.dip * (beat(t, 0, .18, .21, .53) - .42 * beat(t, .25, .54, .63, .92));
      pose.flick += entry.tilt * active * scan;
      pose.lean += entry.lean * active * load;
      pose.tilt += entry.tilt * active * .55 * beat(t, .16, .44, .48, .92);
      pose.shoulder += active * style.shrug * 1.45 * beat(t, .06, .25, .29, .67);
      // 等牌期间偶尔沿视线换重心，持续给肩臂保留不对称的呼吸。
      pose.lean += settle * lateral * style.inhale * 1.35;
      pose.shoulder += settle * style.shrug * .38 * Math.sin(phase * 3.2) * weight;
      return pose;
    },
    /** 以原肩关节作轻微提肩，左右错开；避免移动椅面和腿部。 */
    apply(response = 0) {
      for (const { bone, rest } of joints) rest.copy(bone.quaternion);
      if (shoulders) {
        // 左肩承重，右肩随呼吸和探牌先动；幅度限定在原袖口的活动范围内。
        shoulders.left.apply(shoulders.dt, pose.lean * .48, pose.shoulder * .55 + pose.tilt * .34);
        shoulders.right.apply(shoulders.dt, pose.lean * .78, -pose.shoulder * .64 + pose.tilt * .52);
      } else {
        left?.rotateZ(pose.shoulder + pose.tilt * .55);
        right?.rotateZ(-pose.shoulder * .8 + pose.tilt * .35);
      }
      // 近节伸展、远节保持微弯，指甲随末节一起走。
      resting[0]?.rotateX(-indexLift);
      resting[1]?.rotateX(.36*indexLift);
      resting[2]?.rotateX(-middleLift);
      resting[3]?.rotateX(.32*middleLift);
      if (elbow && left && Math.max(armLead,pose.brush,clawTurn,grasp,response) > .001) {
        // 空爪靠近桌沿，揭牌替换待机幅度，避免两次屈肘叠加。肩先动，指尖稍后才收紧。
        const lift = THREE.MathUtils.lerp(.093 * pose.brush, .215, response);
        // 腕部随屈肘渐收，避免接近峰值才猛然翻掌。
        const turn = THREE.MathUtils.lerp(clawTurn, .78, response);
        const close = THREE.MathUtils.lerp(grasp, 1, response * response);
        left.rotateX(-THREE.MathUtils.lerp(.023 * armLead, .045, response));
        elbow.rotateX(-lift);
        elbow.rotateZ(-.22 * lift);
        elbow.rotateY(-.16 * lift);
        // 腕部轻压抵消前臂上抬，让爪尖朝向桌面。
        wrist?.rotateY(-.035 * turn);
        wrist?.rotateX(.085 * turn);
        // 掌骨只承担部分弯曲，外侧先扣，内侧保留开口。对指朝其余爪尖合拢。
        knuckle?.rotateZ(outer ? .078*close : .165*close);
        outer?.rotateZ(.134*turn);
        ring?.rotateZ(.117*close);
        middle?.rotateZ(.098*close);
        index?.rotateZ(.076*close*close);
        opposed?.rotateX(.148*close);
        tip?.rotateX(.126*close*close);
      }
      tail?.rotateY(pose.tail);
      // 法师思考时拇指与指腹反向轻捻，不移动纸牌挂点。
      fingers?.rotateX(pose.rub);
      thumb?.rotateZ(-.45 * pose.rub);
      applied = true;
    },
  };
}
