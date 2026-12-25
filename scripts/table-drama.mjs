import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
/** 真实设置入口、WebGL 翻牌及结算。用节点参数验证声音触发和静音档位。 */
async function check(width,truth) {
  const p=await browser.newPage({viewport:{width,height:820}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  try {
    await p.addInitScript(()=>{
      // 只监听振荡器的频率排期，不改变浏览器音频图。
      const schedule=AudioParam.prototype.setValueAtTime;
      window.tones=[];
      AudioParam.prototype.setValueAtTime=function(...args){
        if(args[0]>20) window.tones.push(args[0]);
        return schedule.apply(this,args);
      };
    });
    await p.goto(new URL('?probe=1&turn=60000&speed=1.6',process.env.BASE||'http://localhost:5183/').href);
    const btn=name=>p.getByRole('button',{name,exact:true}).first();
    await btn('设置').click();
    await btn('关闭').click();
    assert.equal(await p.evaluate(()=>localStorage.getItem('liars-bar:fx')),'0');
    await btn('减弱').click();
    await btn('完整').click();
    await btn('关闭设置').click();
    await p.getByRole('button',{name:/入座/}).first().click();
    await p.waitForFunction(()=>window.__SEL__?.myTurn);
    await p.evaluate(async()=>{
      // 在页面主环境中取得渲染器，避免测试沙箱和页面的模块实例不一致。
      for(let i=0;i<160;i++) {
      await new Promise(resolve=>setTimeout(resolve,100));
      const src=performance.getEntriesByType('resource').find(e=>e.name.includes('/@react-three_fiber.js'));
      if (!src) continue;
      const fiber=await import(src.name);
      window.fiber=fiber; window.audit=[...fiber._roots.values()].map(r=>r.store.getState()).find(r=>r.scene.getObjectByName('PublicSpot'));
      if(window.audit?.scene.getObjectByName('tankard-trial.glb')) return;
      }
      throw Error('场景未加载');
    });
    await p.evaluate(()=>{
      const st=window.__STORE__;
      if(st.getState().voiceOn) st.getState().toggleVoice();
    });
    await p.evaluate(truth=>{
      const st=window.__STORE__, game=structuredClone(st.getState().game);
      game.players.forEach((x,i)=>{x.alive=i<2});
      game.turnSeat=0;game.bullets=6;
      const other=game.targetRank==='K'?'Q':'K';
      game.players[0].hand[0].rank=other;
      game.players[1].hand[0].rank=truth?game.targetRank:other;
      st.setState({game});
      for(const seat of [0,1])st.getState().dispatch({t:'PLAY',seat,cardIds:[game.players[seat].hand[0].id]});
    },truth);
    await p.locator('.bluff-glint').waitFor();
    await p.evaluate(()=>window.__STORE__.getState().dispatch({t:'CHALLENGE',seat:0}));
    await p.locator('.drama-focus').waitFor();
    assert.equal(await p.evaluate(()=>!!window.audit.scene.getObjectByName('VerdictLight')),false);
    await p.waitForFunction(()=>window.audit?.scene.getObjectByName('VerdictLight')?.visible);
    const signal=await p.evaluate(()=>{
      const mesh=window.audit.scene.getObjectByName('VerdictLight');
      return [mesh.material.uniforms.lie.value,window.__STORE__.getState().challengeReveal?.turned];
    });
    assert.deepEqual(signal,[Number(!truth),1]);
    await p.screenshot({path:'/tmp/drama-flip-'+width+'.jpg'});
    await p.locator('.victory-coins').waitFor();
    await p.waitForTimeout(480);
    await p.screenshot({path:'/tmp/drama-win-'+width+'.jpg'});
    const tones=await p.evaluate(()=>window.tones);
    assert.ok(tones.includes(105) && tones.includes(1740) && tones.includes(1175) && tones.includes(truth?587:180),JSON.stringify(tones));
    await p.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await p.evaluate(async()=>(await import('/src/fx.ts')).getFx()),.5);
    await p.evaluate(async()=>{(await import('/src/fx.ts')).setFx(0)});
    await p.locator('.table-drama').waitFor({state:'detached'});
    assert.equal(await p.locator('.victory-coins').count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,truth?'真牌扫光':'假牌裂纹','公开时序、诈唬、心跳、枪声余响、胜利金币及强度设置通过');
  } catch(e){console.log(width,await p.evaluate(()=>[window.__TABLE__,window.tones?.slice(-16),window.__STORE__?.getState().challengeReveal?.turned,document.body.innerText.slice(0,140)]));throw e} finally { if(errors.length)console.log(errors.slice(0,2)); await p.close() }
}
try {await Promise.all([check(1280,false),check(390,true)])} finally {await browser.close()}
