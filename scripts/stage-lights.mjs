import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];
// 允许分别验证低档无方向光贴图和高档双光源。
if(process.env.LIGHT_QUALITY)await page.addInitScript(q=>localStorage.setItem('liars-bar:quality',q),process.env.LIGHT_QUALITY);
// 记录着色器编译错误，不能只看 React 是否正常挂载。
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,500))});
/** 从同一个真实渲染帧读取灯光、目标点和着色器使用情况。 */
async function sample() {
  return page.evaluate(()=>{
    const {scene,gl}=window.auditScene;
    const spot=scene.getObjectByName('PublicSpot');
    const cup=scene.getObjectByName('tankard-trial.glb');
    let bands=false;
    cup?.traverse(obj=>{ if(obj.material?.customProgramCacheKey()==='tankard-bands') bands=true });
    return {
      spot:spot.intensity, target:spot.target.position.toArray(), ambient:scene.getObjectByName('TableAmbient').intensity,
      flame:scene.getObjectByName('Flame_emissive_test')?.scale.y,
      top:scene.getObjectByName('LanternLight').intensity, bands,
      programs:gl.info.programs.every(p=>!p.diagnostics || p.diagnostics.runnable),
    };
  });
}
try {
  await page.goto(new URL('?probe=1&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
  await page.getByRole('button',{name:/入座/}).first().click();
  await page.waitForFunction(()=>window.__SEL__?.myTurn);
  await page.evaluate(async()=>{
    const end=performance.now()+15000;
    while(performance.now()<end){
    await new Promise(resolve=>setTimeout(resolve,100));
    const src=performance.getEntriesByType('resource').find(e=>e.name.includes('/@react-three_fiber.js'));
    if(!src) continue;
    const fiber=await import(src.name);
    window.auditScene=[...fiber._roots.values()].map(r=>r.store.getState()).find(r=>r.scene.getObjectByName('PublicSpot'));
    if(window.auditScene?.scene.getObjectByName('Flame_emissive_test') && window.auditScene.scene.getObjectByName('tankard-trial.glb')) return;
    }
    throw Error('未取得灯焰或酒杯');
  });
  await page.waitForTimeout(550);
  const first=await sample();
  await page.waitForTimeout(220);
  const second=await sample();
  assert.equal(first.bands,true);
  assert.equal(first.programs,true);
  assert.notEqual(first.top,second.top);
  assert.notEqual(first.flame,second.flame);
  assert.equal(first.spot,0);
  await page.screenshot({path:'/tmp/stage23-full.png'});
  // 两侧实际出牌组件都应在首次落桌后扬起细尘，弹起不超过 0.014 个场景单位。
  for (const seat of [0,2]) {
    const landing=await page.evaluate(async seat=>{
      const store=window.__STORE__;
      const game=structuredClone(store.getState().game);
      const {tableCardSlot}=await import('/src/three/constants.ts');
      const count=seat===0?3:1;
      const cards=game.players[seat].hand.splice(0,count);
      game.pendingPlay={seat,cards,claimCount:count};
      game.turnSeat=(seat+1)%4;
      store.setState({game});
      const scene=window.auditScene.scene;
      const start=performance.now();
      let peak=0, samples=0, last=0, checked=0, darkened=0;
      const {gl,camera}=window.auditScene;
      const ctx=gl.getContext();
      // 对同一帧分别绘制有影和无影的桌面，统计真实变暗像素。
      function pixels(){
        gl.render(scene,camera);
        const data=new Uint8Array(ctx.drawingBufferWidth*ctx.drawingBufferHeight*4);
        ctx.readPixels(0,0,ctx.drawingBufferWidth,ctx.drawingBufferHeight,ctx.RGBA,ctx.UNSIGNED_BYTE,data);
        return data;
      }
      while(performance.now()-start<3400) {
        await new Promise(requestAnimationFrame);
        const dust=scene.getObjectByName('FeltDust');
        const card=scene.getObjectByName(seat===0?'SelfPlayedCard':'OpponentPlayedCard');
        if(card?.visible && card.position.y>.73){
          const shadows=scene.getObjectsByProperty('name','CardTableShadow');
          const batch=scene.getObjectsByProperty('name',card.name);
          if(shadows.length!==count || shadows.some((s,i)=>!s.material.uniforms.activeCard.value ||
             !s.material.uniforms.cardWorld.value.equals(batch[i].matrixWorld)))throw Error('投影没有跟随牌面 '+JSON.stringify([count,shadows.length,shadows.map(s=>s.material.uniforms.activeCard.value),batch.map(c=>c.position.y),shadows.map(s=>s.material.uniforms.cardWorld.value.elements[13])]));
          checked++;
          if(!darkened && card.position.y>.82 && Math.hypot(card.position.x,card.position.z)<.8){
            for(const s of shadows)s.visible=false;
            const before=pixels();
            for(const s of shadows)s.visible=true;
            const after=pixels();
            for(let i=0;i<before.length;i+=4)if(before[i]+before[i+1]+before[i+2]-after[i]-after[i+1]-after[i+2]>4)darkened++;
          }
        }
        if(!dust?.visible || !card) { if(samples) break; continue; }
        const height=card.position.y-tableCardSlot(0,1)[1];
        peak=Math.max(peak,height);
        samples++;
        last=height;
      }
      return {samples,peak,last,checked,darkened};
    },seat);
    console.log(seat,landing);
    assert.ok(landing.checked>10 && landing.darkened>20);
    assert.ok(landing.samples>2 && landing.peak>.003 && landing.peak<.014 && Math.abs(landing.last)<.0001);
  }
  // 固定两名幸存者和一张真牌，灯光应先转向被质疑者，枪响后再照亮赢家。
  await page.evaluate(async()=>{
    const store=window.__STORE__;
    const game=structuredClone(store.getState().game);
    game.turnSeat=0;
    game.players.forEach((p,i)=>p.alive=i===0||i===2);
    game.bullets=6;
    game.pendingPlay={seat:2,cards:[{...game.players[2].hand[0],rank:game.targetRank}],claimCount:1};
    store.setState({game});
  });
  await page.waitForTimeout(800);
  assert.ok((await sample()).ambient<.63);
  // 区分原始底层结算与演出公开时刻，过早触发实弹脉冲视为失败。
  await page.evaluate(()=>{
    const store=window.__STORE__;
    const key=window.auditScene.scene.getObjectByName('TableKey');
    window.pulse={before:0,after:0};
    function step() {
      const phase=store.getState().challengeReveal?'before':'after';
      window.pulse[phase]=Math.max(window.pulse[phase],key.intensity);
      if(!window.stopSampling) requestAnimationFrame(step);
    }
    store.getState().dispatch({t:'CHALLENGE',seat:0});
    requestAnimationFrame(step);
  });
  await page.waitForTimeout(530);
  const challenge=await sample();
  assert.ok(challenge.spot>11 && challenge.target[2]<-1);
  await page.screenshot({path:'/tmp/stage23-challenge.png'});
  await page.waitForFunction(()=>!window.__STORE__.getState().challengeReveal);
  await page.waitForTimeout(600);
  const winner=await sample();
  const pulse=await page.evaluate(()=>{ window.stopSampling=true;return window.pulse });
  assert.ok(winner.spot>21 && pulse.after>22 && pulse.before<17);
  await page.evaluate(async()=>{ (await import('/src/fx.ts')).setFx(0) });
  await page.waitForTimeout(430);
  const off=await sample();
  assert.equal(off.spot,0);
  assert.equal(off.bands,false);
  assert.equal(off.top,26);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({first,challenge,winner,pulse,off}));
} finally {
  if(errors.length) console.log(errors.slice(0,4));
  await browser.close();
}
