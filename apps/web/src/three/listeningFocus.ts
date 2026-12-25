import { MathUtils } from 'three';

/** 记录刚说完话的座位。对白短暂停顿时保持目光，牌桌动作可立即接管。 */
export function makeListeningFocus() {
  let seat:number|undefined;
  let age=0, silence=0, fromEye=0, fromHead=0;
  const pose={seat:undefined as number|undefined,eye:0,head:0,weight:0,orient:0};
  /** 使用实际播放秒数。复用当前目标，避免换人时跳回桌心。 */
  return function step(delta:number, speaker:number|undefined, canHold:boolean,
    yaw:number, head:number, delay:number, limit:number) {
    const dt=MathUtils.clamp(delta,0,.1);
    if(speaker!==undefined){
      if(seat!==speaker || pose.weight<1){
        fromEye=pose.weight>0?MathUtils.lerp(head,pose.eye,pose.weight):head;
        fromHead=head;
        seat=speaker;
        age=0;
      }
      silence=0;
      age+=dt;
      const target=MathUtils.clamp(yaw,-1.05,1.05);
      pose.weight=1;
      pose.orient=MathUtils.smootherstep(age,delay,delay+.085);
      pose.eye=MathUtils.lerp(fromEye,target,pose.orient);
      pose.head=MathUtils.lerp(fromHead,MathUtils.clamp(target*.78,-limit,limit),
        MathUtils.smootherstep(age,delay+.072,delay+.22));
    }else if(canHold&&seat!==undefined){
      // 短促插话只保留已经完成的转动，不在声音结束后继续追赶。
      silence+=dt;
      pose.weight=1-MathUtils.smootherstep(silence,.14+delay,.38+delay);
      if(!pose.weight)seat=undefined;
    }else{
      seat=undefined;
      pose.weight=0;
    }
    pose.seat=seat;
    return pose;
  };
}
