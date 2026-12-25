import { MathUtils } from 'three';
import type { ModelKey } from './models';
import type { Feeling } from './tableEmotion';

// 半衰时间、吞咽延迟、窥视时刻、指腹动作周期与幅度，各自用独立节奏。
const style = {
  fox:   { half:2.8, delay:.61, glance:.64, interval:4.2, stroke:.037 },
  raven: { half:4.7, delay:1.2, glance:.86, interval:6.3, stroke:.021 },
  cat:   { half:2.1, delay:.38, glance:.46, interval:3.5, stroke:.041 },
  mage:  { half:5.1, delay:1.5, glance:1.02, interval:5.7, stroke:.034 },
  boar:  { half:3.5, delay:.78, glance:.72, interval:4.7, stroke:.018 },
  rogue: { half:3.1, delay:.54, glance:.51, interval:3.9, stroke:.045 },
};

/** 在进入与退出时速度均为零，松指帧不会留下斜率突变。 */
function arc(t:number, start:number, peak:number, hold:number, end:number) {
  return MathUtils.smootherstep(t,start,peak)*(1-MathUtils.smootherstep(t,hold,end));
}

/** 在公开裁决之后单独保持一段情绪记忆；不会因换轮、拿牌或其他人的台词归零。 */
export function makeCadence(species:ModelKey) {
  const tone=style[species];
  let key='', age=100, residual=0, decision=0, swallowAge=100, pending=false, shifted=0;
  const pose={memory:0,swallow:0,scan:0,load:0};
  return function sample(dt:number, feeling:Feeling|null, considering:boolean, quiet:boolean, level:number) {
    if (feeling?.key.endsWith('-verdict') && key!==feeling.key) {
      key=feeling.key;
      age=0;
      residual=feeling.intensity;
      pending=residual<0;
    }
    age+=dt;
    // 说话、喝酒和举枪时避开吞咽；只有安静下来才接上，过期不补演。
    if (pending && age>tone.delay && quiet) {
      if(age<6) swallowAge=0;
      pending=false;
    }
    swallowAge+=dt;
    const weight=2**(-age/tone.half)*MathUtils.smoothstep(age,.18,.86);
    pose.memory=MathUtils.damp(pose.memory,residual*weight*level,4.8,dt);
    pose.swallow=MathUtils.damp(pose.swallow, quiet?level*arc(swallowAge,0,.14,.20,.48):0,22,dt);
    // 先从牌扇抬眼，再探肩观察邻座；进入出牌动作时目光比肩膀早回位。
    decision=considering?decision+dt:0;
    const elapsed=decision-tone.glance;
    pose.scan=MathUtils.damp(pose.scan,level*arc(elapsed,0,.13,.37,.74),15,dt);
    shifted=MathUtils.damp(shifted,pose.scan,5.4,dt);
    pose.load=MathUtils.damp(pose.load,shifted*level,4,dt);
    return pose;
  };
}

/** 第一人称的指腹沿牌面来回磨两下，绕纸面法线转动，保持夹牌深度。 */
export function thumbStroke(species:ModelKey, time:number, pressure:number) {
  const tone=style[species];
  const phase=time%tone.interval;
  const stroke=arc(phase,.74,1.07,1.16,1.59)-.57*arc(phase,1.4,1.67,1.72,1.98);
  const tremor=.11*pressure*(Math.sin(time*41)+.38*Math.sin(time*54));
  return (stroke+tremor)*tone.stroke;
}

/** 狐狸歪头致意，乌鸦垂喙，野猪挺胸大笑，小猫两次点头，法师欠身，浪人侧目挑杯。 */
export function victoryMotion(species:ModelKey,time:number,level:number) {
  const hold=arc(time,.23,.93,1.67,2.69)*level;
  const short=arc(time,.61,.95,1.04,1.39)*level;
  const reply=arc(time,1.23,1.52,1.56,1.96)*level;
  switch(species) {
    case 'fox': return {yaw:.15*hold,pitch:-.084*hold+.086*reply,roll:-.14*hold,lean:-.045*hold,raise:.022*short,twist:.09*hold};
    case 'raven': return {yaw:-.21*hold,pitch:.158*short,roll:.12*hold,lean:.034*short,raise:-.028*short,twist:-.075*hold};
    case 'boar': return {yaw:0,pitch:-.121*hold+.07*(short+reply),roll:.025*hold,lean:-.085*hold+.04*reply,raise:.056*hold,twist:.048*reply};
    case 'cat': return {yaw:.073*hold,pitch:.14*short+.10*reply,roll:.145*(short-reply),lean:.04*(short+reply),raise:.045*(short+reply),twist:.105*(short-reply)};
    case 'mage': return {yaw:0,pitch:.129*hold-.08*reply,roll:-.038*hold,lean:.064*hold,raise:.034*reply,twist:-.045*hold};
    case 'rogue': return {yaw:-.265*hold,pitch:-.054*short,roll:-.082*hold,lean:-.037*hold,raise:.036*short,twist:.13*short};
  }
}

// 句间最短间隔（秒）、抬颌、偏头和重心转移（弧度）。野猪挺胸，乌鸦侧听，猫的回应更短。
const diction = {
  fox:   { gap:.58, pitch:-.052, roll: .033, lean:-.018 },
  raven: { gap:.68, pitch: .038, roll:-.071, lean: .022 },
  boar:  { gap:.71, pitch:-.087, roll: .013, lean:-.047 },
  cat:   { gap:.43, pitch: .049, roll: .052, lean: .026 },
  mage:  { gap:.86, pitch:-.057, roll:-.021, lean: .019 },
  rogue: { gap:.55, pitch:-.034, roll:-.049, lean:-.026 },
};

/** 重音只在新的语音上升沿触发。头部先动，肩背延后承接，避免每个音节都点头。 */
export function makeSpeechGesture(species:ModelKey){
  const style=diction[species];
  const pose={pitch:0,roll:0,lean:0,shoulder:0};
  let baseline=0, elapsed=2, strength=0, pause=1, first=true;
  // 句首确立姿态，后续重音只作小幅反向回应。短停顿不让重心反复弹回原位。
  let sustain=0, lead=true, hasSpoken=false, previous=0;
  // 短中断后新句可能在上一姿态尚未放松时开始，保留这部分余势。
  const carry={pitch:0,roll:0,lean:0};
  // 临界阻尼的剩余幅度为 (1+kt)exp(-kt)，头颈先松开，肩膀和胸廓随后落下。
  const settleRate=12/style.gap;
  let releaseAge=0, carryAge=0;
  /** 用相邻时刻的幅度比从当前姿态继续，不保存过期目标，也不在抢话时反弹。 */
  function releaseRatio(rate:number,dt:number,age=releaseAge){
    return (1+rate*dt/(1+rate*age))*Math.exp(-rate*dt);
  }
  const breathSize=species==='boar'?.024:species==='cat'?.012:.017;
  /** 使用音频实际经过的秒数，让动画倍速不影响重音位置。 */
  return function sample(seconds:number, envelope:number, enabled:boolean, level:number){
    const dt=Math.min(.12,Math.max(0,seconds));
    // 停表期间保留上升沿和呼吸状态，避免恢复播放时漏掉第一个重音。
    if(dt===0)return pose;
    // 抢话、切动作或关闭特效时取消未完成的重音。只衰减当前姿态，不继续沿旧曲线抬头。
    if(!enabled || level<=0 || (!hasSpoken && envelope<.09)){
      hasSpoken=false;
      first=true;
      pause=1;
      elapsed=style.gap;
      previous=baseline=strength=sustain=0;
      // 下颌先松开，躯干稍后归位。静音恢复时保持同样的退势，直到新的有声起点。
      const release=level<=0 ? 0 : releaseRatio(settleRate,dt);
      pose.pitch*=release;
      pose.roll*=release;
      pose.lean*=level<=0 ? 0 : releaseRatio(settleRate*.75,dt);
      pose.shoulder*=level<=0 ? 0 : releaseRatio(settleRate*.88,dt);
      releaseAge+=dt;
      return pose;
    }
    if(!hasSpoken){
      // 新句沿用上一句已经过的收势时间，保留余势的速度和方向。
      carryAge=releaseAge;
      carry.pitch=pose.pitch;
      carry.roll=pose.roll;
      carry.lean=pose.lean;
    }
    releaseAge=0;
    const fade=releaseRatio(settleRate,dt,carryAge);
    carry.pitch*=fade;
    carry.roll*=fade;
    carry.lean*=releaseRatio(settleRate*.75,dt,carryAge);
    carryAge+=dt;
    elapsed+=dt;
    const voice=envelope;
    if(voice<.09)pause+=dt;
    else {
      if(pause>.26)first=true;
      hasSpoken=true;
      pause=0;
    }
    // 持续长音只触发一次，局部峰值需要高于近期语音平均强度。
    if(elapsed>=style.gap && voice>.19 && voice>previous && voice-baseline>.105){
      lead=first;
      strength=0;
      elapsed=0;
      first=false;
    }
    // 跨过阈值后的短窗口内继续采集峰值，避免高刷新率下总在音节起始处截断力度。
    if(elapsed<.085){
      const peak=MathUtils.clamp(.43+1.18*(voice-baseline),.48,1)*(lead?1:.73);
      strength=Math.max(strength,peak);
    }
    previous=voice;
    // 句中停顿带动一次轻微吸气，动作被打断时取消吸气，避免手臂偏移。
    const breath=MathUtils.smootherstep(pause,.075,.22)*(1-MathUtils.smootherstep(pause,.23,.48));
    const hold=1-MathUtils.smootherstep(pause,.16,.49);
    sustain=MathUtils.damp(sustain,hold,hold>sustain?6:4,dt);
    baseline=MathUtils.damp(baseline,voice,5,dt);
    const phase=elapsed/style.gap;
    const drive=strength*level*.88;
    const head=MathUtils.smootherstep(phase,0,.27)*(1-MathUtils.smootherstep(phase,.31,.89));
    const body=MathUtils.smootherstep(phase,.09,.49)*(1-MathUtils.smootherstep(phase,.52,1));
    // 随说话节奏维持轻微偏头，次重音只收颌，肩膀晚于头部放松。
    pose.pitch=carry.pitch+style.pitch*(drive*(lead?head-.22*body:-.57*head+.16*body)+.19*sustain*level);
    pose.roll=carry.roll+style.roll*(.42*sustain*level+drive*(lead ? .68 : -.25)*(.68*head+.32*body));
    pose.lean=carry.lean+style.lean*(.44*sustain*level+drive*body*(lead ? .76 : .32));
    pose.shoulder=MathUtils.damp(pose.shoulder,breathSize*(level*breath-.38*drive*body),10,dt);
    return pose;
  };
}
