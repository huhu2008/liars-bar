import { effectContext } from './sfx';
import { clearGameTimeout, onGameVisibility, setGameTimeout, type GameTimer } from '../gameClock';

/** 所有效果共用游戏音频上下文和一个可静音的增益节点。 */
export function createDrama() {
  const ctx = effectContext();
  if (!ctx) return null;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(ctx.destination);
  // 乐声单独淡入和让位，灯光、音效、胜负提示不经过配乐推子。
  const score=ctx.createGain();
  score.gain.value=0;
  score.connect(bus);
  const string=ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.35,.19,.12,.06,.035]));
  let volume = 0, paused = false, duel = false, last = false, beat = 0;
  let timer: GameTimer | undefined;
  /** 快速淡入淡出消除暂停、切档与静音时的爆音。 */
  function mix() {
    bus.gain.setTargetAtTime(paused ? 0 : volume, ctx!.currentTime, .012);
  }
  const unlisten = onGameVisibility(hidden=>{paused=hidden; mix()});
  /** 短包络音符，结束时由 Web Audio 自动释放声源。 */
  function tone(from:number,to:number,seconds:number,gain:number,delay=0,type:OscillatorType='sine',output:GainNode=bus) {
    const c=bus.context, t=c.currentTime+delay;
    const osc=c.createOscillator(), env=c.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+seconds);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+Math.min(.024,seconds*.2));
    env.gain.exponentialRampToValueAtTime(.00001,t+seconds);
    osc.connect(env).connect(output);
    osc.start(t); osc.stop(t+seconds);
  }
  // 独立噪声序列，不消耗发牌、机器人或语音的随机源。
  const rain=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), wet=ctx.createGain();
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const data=buffer.getChannelData(0);
  let seed=74219;
  for(let i=0;i<data.length;i++){
    seed=Math.imul(1664525,seed)+1013904223|0;
    data[i]=seed/2147483648*(.5+.5*Math.sin(i*.07)**8);
  }
  rain.buffer=buffer; rain.loop=true;
  filter.type='bandpass';filter.frequency.value=1850;filter.Q.value=.55;
  wet.gain.value=.048;
  rain.connect(filter).connect(wet).connect(bus);rain.start();
  // 低频带通塑造近处呼吸，复用环境底噪，不追加资源和网络请求。
  const airway=ctx.createBiquadFilter(), breath=ctx.createGain();
  airway.type='bandpass'; airway.frequency.value=660; airway.Q.value=1.4;
  breath.gain.value=0;
  rain.connect(airway).connect(breath).connect(bus);
  let breathing=false, inhaleTimer: GameTimer | undefined;
  /** 一次吸气和较长的呼气。游戏时钟暂停时不安排下一次呼吸。 */
  function inhale() {
    const now=bus.context.currentTime;
    breath.gain.setTargetAtTime(.095,now,.17);
    breath.gain.setTargetAtTime(.009,now+.38,.08);
    breath.gain.setTargetAtTime(.064,now+.64,.14);
    breath.gain.setTargetAtTime(0,now+1.04,.16);
    inhaleTimer=setGameTimeout(inhale,1460);
  }
  /** 每四拍换弓，两根弦错开三音分产生缓慢拍频。只在决斗中添加柔和的长音。 */
  function bow(root:number){
    const now=score.context.currentTime;
    for(const cents of [-1.5,1.5]){
      const source=score.context.createOscillator(),env=score.context.createGain();
      source.setPeriodicWave(string);
      source.frequency.setValueAtTime(root*2,now);
      source.detune.setValueAtTime(cents,now);
      env.gain.setValueAtTime(0,now);
      env.gain.linearRampToValueAtTime(.014,now+.48);
      env.gain.linearRampToValueAtTime(.009,now+2.15);
      env.gain.linearRampToValueAtTime(0,now+3.32);
      source.connect(env).connect(score);
      source.start(now);source.stop(now+3.34);
    }
  }
  /** 双人时用低音弦乐和稀疏的拨弦形成循环，随单人暂停时钟推进。 */
  function pulse() {
    if (!duel && !last) return;
    const root=[73.42,73.42,65.41,69.3][Math.floor(beat/4)%4];
    if(duel&&!last&&beat%4===0)bow(root);
    tone(root,root*.995,1.65,.095,0,'triangle',score);
    tone(root*[3,4,2,4.75][beat%4],root*2,.68,.027,.21,'sine',score);
    // 末牌在同一条节拍线上加进短促拨弦，不与双人配乐重复起拍。
    if(last) {
      tone(root*4,root*4,.35,.041,0,'triangle',score);
      tone(root*6,root*6,.24,.032,.27,'sine',score);
    }
    // 最后两位对手按四拍轮流应答。末牌改为更紧凑的原有拨弦节奏。
    if(duel&&!last&&beat%2===1){
      const fifth=root*(beat%4===1?2.997:2.378);
      tone(fifth,fifth*.997,.54,.027,.49,'triangle',score);
    }
    beat++;
    timer=setGameTimeout(pulse,last ? 560 : 850);
  }
  /** 终局只奏一次，按局号选择调式和尾音。主旋律留出报幕的人声频带。 */
  function ending(won:boolean,variant:number){
    const keys=won?[[293.66,369.99,440,587.33],[392,493.88,587.33,783.99]]:[[246.94,196,164.81,123.47],[293.66,220,174.61,146.83]];
    // 原有结算提示音保留作共同起音，随后才进入胜负各自的调式。
    tone(1175,1150,.36,.029);
    const melody=keys[variant%keys.length];
    melody.forEach((hz,i)=>{
      tone(hz,hz*.998,.94,.044,.18*i,'triangle');
      tone(hz*.5,hz*.5,1.25,.039,.18*i);
    });
  }
  return {
    ending,
    /** 一次切换只启动一个循环。 */
    update(gain:number,finalPair:boolean,lastCard=false,danger=false,night='rain',hush=false) {
      wet.gain.setTargetAtTime(hush?.003:night==='fog'?.006:night==='storm'?.06:.048,ctx!.currentTime,.09);
      volume=gain;mix();
      if(breathing!==danger) {
        breathing=danger;
        if(danger) inhale();
        else {
          if(inhaleTimer) clearGameTimeout(inhaleTimer);
          const now=bus.context.currentTime;
          breath.gain.cancelScheduledValues(now);
          breath.gain.setTargetAtTime(0,now,.035);
        }
      }
      // 举枪时逐渐收弓。双人桌进入末牌保持原节拍，避免重复触发同一个起音。
      const active=duel||last,playing=finalPair||lastCard;
      score.gain.setTargetAtTime(playing?(hush?.13:1):0,ctx!.currentTime,hush?.055:active?.16:.37);
      if(duel===finalPair && last===lastCard) return;
      if(!playing&&timer){clearGameTimeout(timer);timer=undefined}
      if(!active)beat=0;
      last=lastCard;
      duel=finalPair;
      if(!active&&playing)pulse();
    },
    /** 每个提示由已经公开的演出节点触发。 */
    cue(id:'heart'|'lie'|'truth'|'empty'|'bang'|'win'|'bluff') {
      switch(id){
        case 'heart': tone(105,43,.25,.25);tone(88,47,.19,.16,.19);break;
        case 'lie': tone(180,39,.4,.23,0,'triangle');tone(395,64,.19,.08);break;
        case 'truth': tone(587,587,.54,.052);tone(880,880,.75,.042,.085);break;
        case 'empty': tone(1590,920,.09,.031,0,'triangle');tone(1260,860,.12,.027,.07);break;
        case 'bang': tone(1740,1450,.85,.022,.09);break;
        case 'win': [1175,1568,1760,2349].forEach((f,i)=>tone(f,f*.98,.46,.032,.12*i));break;
        case 'bluff': tone(392,587,.32,.04);break;
      }
    },
    /** 离桌、关闭特效或卸载时释放所有长驻资源。 */
    dispose(){ unlisten(); if(inhaleTimer)clearGameTimeout(inhaleTimer); if(timer)clearGameTimeout(timer);rain.stop();score.disconnect();bus.disconnect() }
  };
}
