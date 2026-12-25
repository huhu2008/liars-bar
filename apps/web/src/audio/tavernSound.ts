import {useEffect,useRef,useState} from 'react';
import type {PlayerView} from '@liars/engine';
import {useGame} from '../store';
import {useFx} from '../fx';
import {onGameVisibility,setGameTimeout,clearGameTimeout} from '../gameClock';
import {effectContext,roomLevel} from './sfx';
import {seatOutput} from './seatAudio';

type Noise='mug'|'chair'|'sigh'|'chuckle'|'thunder';
let active:ReturnType<typeof createFoley>|undefined;

/** 一桌共用短促的木、铜、气流噪声，按真实接触速度和座位定位。 */
function createFoley(ctx:AudioContext){
  const buses=new Map<number,GainNode>();
  const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.9),ctx.sampleRate);
  const data=buffer.getChannelData(0);
  let seed=7823,amount=0,hidden=false;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)|0;
    data[i]=seed/2147483648;
  }
  /** 调节主音量或暂停时，同步处理仍在振动的声源。 */
  function sync(){
    for(const b of buses.values())b.gain.setTargetAtTime(hidden?0:amount,ctx.currentTime,.012);
  }
  const off=onGameVisibility(value=>{hidden=value;sync()});
  /** 不建立第二套空间声路，沿用现有座位的距离和摄像机朝向。 */
  function route(seat:number){
    let bus=buses.get(seat);
    if(!bus){
      bus=ctx.createGain();bus.gain.value=hidden?0:amount;
      bus.connect(seatOutput(ctx,seat));buses.set(seat,bus);
    }
    return bus;
  }
  /** 带通噪声模拟衣物、气流和摩擦，谐波包络模拟木头与金属的余振。 */
  function sound(kind:Noise,seat:number,intensity=1){
    if(hidden||!amount||ctx.state!=='running')return;
    const target=route(seat);
    /** 发射有自然衰减的短音，结束后节点可被回收。 */
    function note(freq:number,end:number,gain:number,duration:number,delay=0,noise=false,attack=.008){
      const t=ctx.currentTime+delay,env=ctx.createGain();
      const tone=ctx.createBiquadFilter();
      tone.type='bandpass';tone.Q.value=noise?1.45:2;
      tone.frequency.setValueAtTime(freq,t);
      tone.frequency.exponentialRampToValueAtTime(end,t+duration);
      const voice=noise?ctx.createBufferSource():ctx.createOscillator();
      if('buffer' in voice)voice.buffer=buffer;
      else {
        voice.type='triangle';
        voice.frequency.setValueAtTime(freq,t);
        voice.frequency.exponentialRampToValueAtTime(end,t+duration);
      }
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(gain*intensity,t+attack);
      env.gain.exponentialRampToValueAtTime(.00001,t+duration);
      voice.connect(tone).connect(env).connect(target);
      voice.start(t);voice.stop(t+duration);
    }
    if(kind==='mug'){
      note(183,105,.22,.24);note(1110,840,.094,.085,0,true);note(1460,1420,.022,.31,.007);
    }else if(kind==='chair'){
      note(287,179,.046,.35,0,false,.063);note(1040,370,.094,.58,.012,true,.1);
    }else if(kind==='thunder'){
      note(132,49,.56,1.85,0,true,.34);note(72,43,.036,1.62,.12,false,.35);
    }else if(kind==='sigh'){
      note(880,380,.127,.93,0,true,.18);note(166,93,.024,.76,.02,false,.18);
    }else{
      // 两次短促呼气，第二下声门更低更轻。无词回应不挤占对白队列。
      for(const i of [0,1]){
        const pitch=[155,180,128,160][seat%4]-i*17;
        note(pitch,pitch*.73,.05-i*.012,.255,i*.177,false,.038);
        note(pitch*3.8,pitch*2.5,.081,.24,i*.177,true,.042);
      }
    }
  }
  return {sound,
    /** 复用用户主音量和特效设置。 */
    volume(v:number){amount=v;sync()},
    /** 清空本桌所有短音输出，避免切换牌桌后串音。 */
    dispose(){off();for(const b of buses.values())b.disconnect();buses.clear()},
  };
}

/** 杯底回到桌面时才发声，放杯越快，木质撞击越明显。 */
export function setDown(seat:number,speed:number){
  active?.sound('mug',seat,Math.min(1.15,.26+speed*.92));
}

/** 从最近记录逆向找公开事件，不复制整桌日志。 */
function lastEvent(view:PlayerView,kind:'shot'|'challenge'){
  for(let i=view.log.length-1;i>=0;i--)if(view.log[i].kind===kind)return view.log[i];
}

/** 只比较已经公开的日志。读档不重播，窗口隐藏、离桌和换局都清理定时器。 */
export function useTavernSound(view:PlayerView){
  const match=useGame(s=>s.matchId);
  const volume=useGame(s=>s.volume);
  const voiceOn=useGame(s=>s.voiceOn);
  const raising=useGame(s=>s.shotSeat!==null && !!s.challengeReveal);
  const fx=useFx();
  const [silence,setSilence]=useState(false);
  const shot=lastEvent(view,'shot');
  const event=shot?.seq??-1;
  const previous=useRef({match,event});
  useEffect(()=>{
    const ctx=effectContext();
    active=ctx?createFoley(ctx):undefined;
    setSilence(false);
    return ()=>{active?.dispose();active=undefined;roomLevel(1)};
  },[match]);
  useEffect(()=>{active?.volume(volume*fx)},[match,volume,fx]);
  useEffect(()=>{
    const old=previous.current;
    previous.current={match,event};
    if(match!==old.match||event<0||event===old.event||!shot)return;
    const seat=shot.seat??0;
    const died=view.log.some(e=>e.kind==='eliminate'&&e.seq>event);
    if(died)active?.sound('chair',seat);
    if(voiceOn && !died)active?.sound('sigh',seat,.77);
    setSilence(true);
    const timer=setGameTimeout(()=>setSilence(false),died?1350:610);
    return ()=>clearGameTimeout(timer);
  },[match,event]);
  useEffect(()=>{
    roomLevel(!fx?1:raising?.23:silence?0:1);
  },[match,raising,silence,fx]);
  const last=view.log.at(-1);
  const cursor=useRef({match,seq:last?.seq});
  useEffect(()=>{
    const old=cursor.current;
    cursor.current={match,seq:last?.seq};
    if(old.match!==match||!last||last.seq===old.seq)return;
    const challenge=lastEvent(view,'challenge');
    if(last.kind==='challenge')active?.sound('chair',last.seat??0,.6);
    // 说谎被揭穿后，质疑者发出轻笑。真相未公开前不能听出输赢。
    if(voiceOn&&last.kind==='reveal'&&view.lastReveal?.truthful===false&&challenge)
      active?.sound('chuckle',challenge.seat??0,.84);
  },[last?.seq,match]);
  return raising||silence;
}

/** 远雷迟于窗外闪光到达，远小于枪声的峰值。 */
export function thunder(){active?.sound('thunder',0)}
