import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
const url=new URL('?probe=1&speed=3.8',process.env.GAME_URL || 'http://localhost:5183/');

/** 每次使用独立的本地存储，确认从真实入口开局。 */
async function check(mode,width){
  const p=await browser.newPage({viewport:{width,height:820}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const button=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first();
  try {
    // 使用本页已加载实例，确保校验真实的暂停状态和演出偏好。
    await p.addInitScript(()=>{window.liveModule=path=>performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname===path).name});
    await p.goto(url.href);
    await button('设置').click();
    await p.getByRole('button',{name:'快速',exact:true}).click();
    await button('关闭设置').click();
    await button(/牌桌设置/).click();
    await p.getByRole('dialog').getByText(mode,{exact:true}).click();
    if(mode==='连胜挑战')await p.screenshot({path:'/tmp/ladder-'+width+'.jpg'});
    await button('确定设置').click();
    await button(/入座/).click();
    await p.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
    const result=await p.evaluate(async()=>{
      const s=window.__STORE__.getState();
      const {quickMode,skipRepeat}=await import(window.liveModule('/src/tempo.ts'));
      if(s.voiceOn)s.toggleVoice();
      return {config:s.matchConfig,count:s.game.players.length,increment:s.game.emptyIncrement,fast:quickMode(),
        repeat:[skipRepeat(1,'测验'),skipRepeat(1,'测验'),skipRepeat(2,'测验'),skipRepeat(undefined,'测验')]};
    });
    assert.equal(result.fast,true);
    assert.deepEqual(result.repeat,[false,true,false,false]);
    if(mode==='双人决斗')assert.equal(result.count,2);
    if(mode==='极速局'||mode==='双人决斗'){
      await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
      const remain=await p.evaluate(async()=>window.__STORE__.getState().deadline-(await import(window.liveModule('/src/gameClock.ts'))).gameNow());
      assert.ok(Math.abs(remain-(mode==='极速局'?10000:30000))<1000,remain);
    }
    if(mode==='极限诈唬'){
      assert.equal(result.increment,2);
      await p.reload();await button(/接着打这一局/).click();
      await p.waitForFunction(()=>window.__STORE__.getState().game.emptyIncrement===2);
    }
    if(mode==='连胜挑战'){
      assert.equal(result.config.difficulty,'easy');
      for(const [won,expected] of [[true,'standard'],[true,'hard'],[true,'hard'],[false,'easy']]){
        const next=await p.evaluate(won=>{
          const store=window.__STORE__,game=structuredClone(store.getState().game);
          const player=won?0:1;
          game.players.forEach(x=>{x.alive=x.seat<2});
          game.bullets=6;game.turnSeat=1-player;
          game.pendingPlay={seat:player,cards:[{...game.players[player].hand[0],rank:game.targetRank}],claimCount:1};
          store.setState({game});
          store.getState().dispatch({t:'CHALLENGE',seat:game.turnSeat});
          store.getState().rematch();
          return store.getState().matchConfig.difficulty;
        },won);
        assert.equal(next,expected);
      }
      const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:ladder:v1')));
      assert.equal(data.wins,0);assert.equal(data.best,3);
    }
    assert.deepEqual(errors,[]);
    console.log(width,mode,'通过');
  } finally {await p.close()}
}

/** 观测真实结算倒计时，覆盖复盘收起和直接继续两个出口。 */
async function review(width,manual){
  const p=await browser.newPage({viewport:{width,height:844}});
  try{
    // 使用本页已加载实例，确保校验真实的暂停状态和演出偏好。
    await p.addInitScript(()=>{window.liveModule=path=>performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname===path).name});
    await p.goto(url.href);
    await p.getByRole('button',{name:/入座/}).first().click();
    await p.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
    await p.evaluate(()=>{
      const st=window.__STORE__, game=structuredClone(st.getState().game);
      if(st.getState().voiceOn)st.getState().toggleVoice();
      game.turnSeat=1;game.bullets=6;
      game.pendingPlay={seat:2,cards:[{...game.players[2].hand[0],rank:game.targetRank}],claimCount:1};
      st.setState({game});st.getState().dispatch({t:'CHALLENGE',seat:1});
    });
    const summary=p.getByText(/本局复盘/);
    await summary.click();
    await p.getByText('计时已暂停').waitFor();
    await p.evaluate(async()=>{const clock=await import(window.liveModule('/src/gameClock.ts'));clock.setTableSettingsOpen(true);clock.setTableSettingsOpen(false)});
    await p.waitForTimeout(3200);
    assert.equal(await p.evaluate(()=>window.__STORE__.getState().game.round),1);
    await p.screenshot({path:'/tmp/paused-'+width+'.jpg'});
    if(manual)await p.getByRole('button',{name:'继续下一轮'}).click();
    else await summary.click();
    await p.waitForFunction(()=>window.__STORE__.getState().game.round===2,null,{timeout:5000});
    await p.waitForFunction(()=>!document.querySelector('details[open]'));
    const advances=await p.evaluate(async()=>{const {gameNow}=await import(window.liveModule('/src/gameClock.ts'));const t=gameNow();await new Promise(r=>setTimeout(r,150));return gameNow()-t});
    assert.ok(advances>90);
    console.log(width,'复盘停留 3.2 秒以及',manual?'手动继续':'收起后继续','通过');
  }finally{await p.close()}
}
try{
  await Promise.all([review(390,false),review(1280,true)]);
  for(const mode of ['连胜挑战','极速局','双人决斗','极限诈唬'])await Promise.all([check(mode,390),check(mode,1280)]);
}finally{await browser.close()}
