// 每个角色的合眼、保持到、重新睁眼时刻（秒）。快慢与角色平时的眨眼节奏一致。
const reflex:Record<string,readonly [number,number,number]>={
  cat:[.054,.145,.30],fox:[.068,.158,.34],raven:[.059,.17,.32],
  rogue:[.071,.18,.38],boar:[.077,.205,.42],mage:[.089,.24,.52],
};

/** 每个角色独立计时。用初始相位生成间隔变化，避免逐帧读取随机数。 */
export function makeBlinkTiming(species:string, period:number, seed:number) {
  const duration=species==='mage'?.31:species==='cat'?.165:species==='boar'?.24:species==='raven'?.185:.20;
  const [shut,hold,reopen]=reflex[species]??reflex.fox;
  let due=.8+period*seed/(2*Math.PI);
  let start=-10, length=duration, index=0, silence=0, phrase=0, last=-10;
  let wasSpeaking=false, forced=false, closure=0;

  /** 只在自然眨眼将至时借用停顿。已经开始的动作不能被新台词截断。 */
  return function step(now:number, dt:number, speaking:boolean, amplitude:number, alertStart:boolean, steadyGaze=false, impact:'hit'|'recover'|null=null, age=0) {
    if(dt<=0)return closure;
    const ended=wasSpeaking&&!speaking&&phrase>.38;
    wasSpeaking=speaking;
    phrase=speaking?phrase+dt:0;
    silence=speaking&&amplitude<.07?silence+dt:0;
    const idle=now>=start+length;
    // 法师的警觉抬眼带一次短闭眼，避开刚刚发生的自然眨眼。
    if(alertStart&&species==='mage'&&idle&&now-last>.48){
      due=now+.07;
      forced=true;
    }
    // 乌鸦迎视时仍然保留原有的注视窗口。
    // 受击和空枪从同一拍开始，不在结果揭晓前预演。自然眨眼让出恢复期。
    if(steadyGaze||impact)due=Math.max(due,now+.28);
    if(idle&&!forced&&!steadyGaze&&!impact){
      const pause=phrase>.36&&silence>=.095&&silence<.095+dt;
      if((ended||pause)&&due-now<period*.32&&now-last>period*.47){
        due=Math.min(due,now+(ended?.055:0));
      }
    }
    // 强音最多让位 360 毫秒，连续说话也不会长时间瞪眼。
    const wait=!forced&&speaking&&amplitude>.17&&now<due+.36;
    if(idle&&now>=due&&!wait){
      start=last=now;
      forced=false;
      const angle=seed+(++index)*2.399963;
      length=duration*(1+.095*Math.sin(angle));
      due=now+length+period*(1+.31*Math.cos(angle*1.37));
    }
    // 快闭慢开，中间保留 43 毫秒供低帧率设备采样。
    const elapsed=now-start, close=length*.31;
    // 单帧跨过整个闭合平台时采样峰值。已结束的动作不补播，也不延后下次注视。
    if(elapsed<length&&elapsed>close+.043&&elapsed-dt<close-1e-8){
      closure=1;
      return closure;
    }
    const t=Math.max(0,Math.min(1,elapsed<close?elapsed/close:(length-elapsed)/(length-close-.043)));
    closure=t*t*(3-2*t);
    if(impact){
      // 空枪缓缓放松，受击则保持闭合，交给倒下动作承接。
      const phase=Math.max(0,Math.min(1,age/shut,impact==='hit'?1:(reopen-age)/(reopen-hold)));
      closure=Math.max(closure,phase*phase*(3-2*phase));
    }
    return closure;
  };
}
