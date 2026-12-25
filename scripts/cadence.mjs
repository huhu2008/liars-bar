// 对照六人短反应和持续记忆，在不同采样频率下验证同一条时间曲线。
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage();
  const base=process.env.GAME_URL||'http://localhost:5183/';
  await page.goto(base);
  const rows=await page.evaluate(async()=>{
    const {makeCadence,makeSpeechGesture,thumbStroke,victoryMotion}=await import('/src/three/characterCadence.ts');
    const roles=['fox','raven','boar','cat','mage','rogue'];
    /** 首音被打断后，空白帧只能继续回落。紧接的新句仍应触发独立的首重音。 */
    function interrupted(role,fps){
      const step=makeSpeechGesture(role),dt=1/fps;
      const keys=['pitch','roll','lean','shoulder'];
      let rebound=0,restart=0;
      for(const length of [1,Math.round(.15*fps)]){
        for(let i=0;i<length;i++)step(dt,.9,true,1);
        let last={...step(dt,0,false,1)};
        for(let i=0;i<Math.ceil(.12*fps);i++){
          const now=step(dt,0,true,1);
          for(const k of keys)rebound=Math.max(rebound,Math.abs(now[k])-Math.abs(last[k]));
          last={...now};
        }
        let peak=0;
        for(let i=0;i<Math.ceil(.3*fps);i++)peak=Math.max(peak,Math.abs(step(dt,.85,true,1).pitch));
        if(peak>.02)restart++;
        if(Object.values(step(dt,.9,true,0)).some(Boolean))throw Error(role+' 关闭特效残留动作');
      }
      return {rebound,restart};
    }
    /** 以相同的长音结束姿态为基准，测量收音首帧、六分之一秒和一秒的剩余幅度。 */
    function release(role,fps){
      const step=makeSpeechGesture(role),dt=1/fps;
      let last;
      for(let i=0;i<fps;i++)last={...step(dt,.8,true,1)};
      const initial={...last};
      let first,head,torso;
      for(let i=1;i<=fps;i++){
        const pose={...step(dt,0,false,1)};
        for(const key of Object.keys(pose)){
          if(Math.abs(pose[key])>Math.abs(last[key])+1e-9)throw Error(role+' 收势反弹 '+key);
          if(step(0,0,false,1)[key]!==pose[key])throw Error(role+' 暂停漂移');
        }
        if(i===1)first=pose.pitch/initial.pitch;
        if(i===fps/6){head=pose.pitch/initial.pitch;torso=pose.lean/initial.lean;}
        last=pose;
      }
      return {first,head,torso,end:Math.abs(last.lean/initial.lean)};
    }
    // 裁决后第二秒仍有反应，重复的同一条日志不能不停触发吞咽。
    function sample(role,fps) {
      const run=makeCadence(role);
      const verdict={key:'1-verdict',intensity:-.96};
      let first=0,late=0,gulp=0,peak=0,glance=0,pre=0;
      for(let frame=1;frame<=fps*18;frame++) {
        const t=frame/fps;
        const v=run(1/fps,t<=4?verdict:null,t<2,true,1);
        if(frame===fps*2) first=v.memory;
        if(frame===fps*18) late=v.memory;
        if(v.swallow>.5 && pre<=.5) gulp++;
        pre=v.swallow;
        glance=Math.max(glance,v.scan);
        peak=Math.max(peak,Math.abs(thumbStroke(role,t,1)));
      }
      const muted=makeCadence(role);
      const off=muted(1,verdict,true,true,0);
      // 关闭特效时没有额外转腕和迎视，误判后的吞咽也不能插进说话时段。
      const busy=makeCadence(role);
      let speech=0;
      for(let i=0;i<fps*2;i++)speech=Math.max(speech,busy(1/fps,verdict,false,false,1).swallow);
      return {release:release(role,fps),...interrupted(role,fps),first,late,gulp,glance,peak,speech,off:Object.values(off).every(v=>v===0)};
    }
    return roles.map(role=>({role,slow:sample(role,24),fast:sample(role,90),
      win:victoryMotion(role,.94,1),reset:victoryMotion(role,3.1,1),mid:victoryMotion(role,.94,.5)}));
  });
  assert.equal(new Set(rows.map(r=>JSON.stringify(r.win))).size,6);
  for(const {role,slow,fast,win,mid,reset} of rows){
    for(const row of [slow,fast]){
      assert.ok(row.first<-.3 && row.late>-.1 && row.gulp===1 && row.glance>.94 && row.peak<.055 && row.peak>.015,role);
      assert.ok(row.rebound===0&&row.restart===2,role+JSON.stringify(row));
      assert.ok(row.speech===0&&row.off,role);
    }
    // 低帧率首帧也应保留过半姿态，躯干晚于头部收势。
    assert.ok(slow.release.first>.55 && fast.release.first>.93,role+JSON.stringify(slow.release));
    for(const {release:r} of [slow,fast])assert.ok(r.head<r.torso && r.end<.001,role);
    assert.ok(Math.abs(slow.release.head-fast.release.head)<.001,role);
    assert.ok(Math.abs(slow.first-fast.first)<.01,role);
    assert.ok(Object.keys(win).every(key=>mid[key]===win[key]*.5 && reset[key]===0),role);
    console.log(role,'两秒残余',fast.first.toFixed(3),'十八秒残余',fast.late.toFixed(3),'吞咽',fast.gulp,'捻牌弧度',fast.peak.toFixed(4));
  }
} finally { await browser.close() }
