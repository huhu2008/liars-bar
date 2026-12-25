// 直接载入游戏的眼睑计时器，固定起始相位对比不同帧率下的语音与注视行为。
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage();
  await page.goto(process.env.GAME_URL||'http://localhost:5183/');
  const rows=await page.evaluate(async()=>{
    const {makeBlinkTiming}=await import('/src/three/blinkTiming.ts');
    const {makeLidFollower}=await import('/src/three/eyeRig.ts');
    const rows=[];
    for(const [role,period] of Object.entries({fox:4.1,cat:3.05,boar:4.9,raven:5.1,mage:5.7,rogue:3.65})){
      // 同一段低头、停留、抬眼的分段线性轨迹，比较各档帧率的关键时刻。
      let reference;
      for(const fps of [15,30,60,120]){
        const follow=makeLidFollower(role),samples=[];
        for(let i=1;i<=fps*2;i++){
          const t=i/fps,goal=-.45*Math.max(0,Math.min(1,3*t,4-3*t));
          const value=follow(goal,1/fps);
          if(value<-.450001||value>0||follow(.26,0)!==value)throw Error(role+' 眼睑过冲或暂停漂移');
          if(i%(fps/3)===0)samples.push(value);
        }
        if(!(samples[0]>-.45&&samples[0]<-.3&&samples[3]<-.01&&Math.abs(samples[5])<.00001))throw Error(role+' 眼睑延迟或回正异常');
        if(reference&&samples.some((v,i)=>Math.abs(v-reference[i])>1e-6))throw Error(role+' 不同帧率下眼睑轨迹不一致');
        reference=samples;
      }
      // 用两条同相位轨道核对揭晓前一致，揭晓后空枪恢复、受击保持，暂停不跳帧。
      for(const fps of [15,24,30,60,120]){
        const blank=makeBlinkTiming(role,period,2),hit=makeBlinkTiming(role,period,2);
        let peak=0;
        for(let i=-Math.floor(fps*.6);i<=Math.floor(.61*fps);i++){
          const age=i/fps,now=.75+age;
          const a=blank(now,1/fps,false,0,false,false,age<0?null:'recover',age);
          const b=hit(now,1/fps,false,0,false,false,age<0?null:'hit',age);
          if(age<=.14&&a!==b)throw Error(role+' 反应起势不一致');
          if(age<0&&a!==0)throw Error(role+' 提前闭眼');
          if(age>.12&&b!==1)throw Error(role+' 受击时提前睁眼');
          if(age>.55&&a!==0)throw Error(role+' 空枪后未恢复');
          if(blank(now,0,false,0,false)!==a)throw Error(role+' 暂停时丢失反应');
          peak=Math.max(peak,a);
        }
        if(peak!==1)throw Error(role+' 空枪未完全闭眼');
      }
      // 低帧率或偶发掉帧可能整段跨过闭眼平台，检查每次都有完整闭合和回落。
      for(const cadence of [[1/15],[1/20],[1/24],[.016,.016,.078,.033]]){
        const sample=makeBlinkTiming(role,period,1.2);
        let time=0,peak=0,count=0;
        for(let k=0;time<60;k++){
          const dt=cadence[k%cadence.length];
          time+=dt;
          const value=sample(time,dt,false,0,false);
          if(value===0&&peak>0){
            if(peak!==1)throw Error(role+' 未完整闭眼 '+cadence+' 峰值 '+peak);
            count++;
            peak=0;
          }
          peak=Math.max(peak,value);
        }
        if(count<7)throw Error(role+' 眨眼次数过少');
      }
      for(const fps of [30,60,120]){
        // 同一时刻安排重音、停顿、收句。比较第一次完全闭眼的时间。
        function first(mode){
          const step=makeBlinkTiming(role,period,0);
          for(let i=1;i<fps*3;i++){
            const t=i/fps;
            const speaking=mode==='loud'||mode==='pause'||(mode==='end'&&t<.53);
            const v=step(t,1/fps,speaking,mode==='pause'&&t>.46?0:.8,mode==='alert'&&i===1,mode==='hold'&&t<1.25);
            if(step(t,0,false,0,false)!==v)throw Error('暂停时眼皮移动');
            if(v===1)return t;
          }
          throw Error('未完全闭眼 '+role+' '+mode);
        }
        rows.push({role,fps,idle:first('idle'),loud:first('loud'),pause:first('pause'),end:first('end'),hold:first('hold'),alert:first('alert')});
      }
    }
    return rows;
  });
  for(const r of rows){
    assert.ok(r.loud-r.idle>=.32&&r.loud-r.idle<.41);
    assert.ok(r.pause<r.idle&&r.end<r.idle);
    assert.ok(r.hold>1.5&&r.alert<=(r.role==='mage'?.3:r.idle));
  }
  console.log('六人低帧率和长帧、三档常规帧率共',rows.length,'组，重音、停顿、收句、暂停、迎视和警觉通过');
}finally{await browser.close()}
