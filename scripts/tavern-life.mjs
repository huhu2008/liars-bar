import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({channel:'chrome'});
/** 使用正式引擎出牌、揭晓和判罚，读 WebGL 实例与音量节点，区分已公开和未公开的时刻。 */
async function inspect(width){
  const p=await browser.newPage({viewport:{width,height:800}});
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,280))});
  try{
    await p.addInitScript(()=>{
      // 监听真实声音包络，不修改原来的排期。
      const schedule=AudioParam.prototype.setValueAtTime;
      window.notes=[];
      AudioParam.prototype.setValueAtTime=function(...a){
        if(a[0]>20)window.notes.push(a[0]);
        return schedule.apply(this,a);
      };
    });
    // 不接收开发服务热更新，避免并行修改刷新正在验证的局面。
    await p.routeWebSocket(/.*/,()=>{});
    await p.goto(new URL('?probe=1&turn=600000&speed=1',process.env.GAME_URL||'http://localhost:5183/').href);
    await p.getByRole('button',{name:/入座/}).first().click();
    await p.waitForFunction(()=>window.__STORE__?.getState().deadline!=null);
    await p.evaluate(async()=>{
      const resource=performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js'));
      const fiber=await import(resource.name);
      window.room=[...fiber._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('TableMarks'));
      const store=window.__STORE__;
      if(store.getState().voiceOn)store.getState().toggleVoice();
      window.count=name=>window.room.scene.getObjectsByProperty('name',name).length;
    });
    await p.waitForFunction(()=>window.count('AmberAle')===4&&window.count('tankard-trial.glb')===4);
    for(const [id,night] of [['c','rain'],['d','storm'],['e','fog']]){
      await p.evaluate(matchId=>window.__STORE__.setState({matchId}),id);
      await p.waitForFunction(night=>window.count('TavernNight-'+night)===1,night);
    }
    await p.waitForTimeout(650);
    await p.screenshot({path:'/tmp/tavern-life-'+width+'.jpg'});
    await p.evaluate(()=>{
      const st=window.__STORE__;
      const game=structuredClone(st.getState().game);
      game.round=3;game.turnSeat=0;game.bullets=6;
      // 与引擎出牌路径一致，旧牌进弃牌堆，新牌必须从手中移走，避免换轮重复发牌。
      if(game.pendingPlay)game.discard.push(...game.pendingPlay.cards);
      const hand=game.players[1].hand;
      const index=hand.findIndex(c=>c.rank!=='JOKER');
      if(index<0)throw Error('测试座位缺少普通手牌');
      const [bluff]=hand.splice(index,1);
      // 只设定测试轮的目标点数，不改动牌本身，下一轮仍可正常洗牌。
      game.targetRank=bluff.rank==='Q'?'K':'Q';
      game.pendingPlay={seat:1,claimCount:1,cards:[bluff]};
      st.setState({game});
      window.beforeGain=window.__AMB__.gain.gain.value;
      st.getState().dispatch({t:'CHALLENGE',seat:0});
    });
    await p.waitForFunction(()=>window.__STORE__.getState().shotSeat===1);
    await p.waitForTimeout(220);
    const prior=await p.evaluate(()=>[window.count('SpentShell'),window.count('AbandonedCard'),window.__AMB__.gain.gain.value]);
    assert.deepEqual(prior.slice(0,2),[0,0]);
    await p.waitForFunction(()=>window.count('SpentShell')===1);
    await p.waitForTimeout(360);
    const shown=await p.evaluate(()=>[window.count('AbandonedCard'),window.count('AleRing'),window.count('AmberAle'),window.__AMB__.gain.gain.value]);
    assert.deepEqual(shown.slice(0,3),[2,8,4]);
    await p.screenshot({path:'/tmp/tavern-marks-'+width+'.jpg'});
    await p.waitForTimeout(1650);
    const after=await p.evaluate(()=>[window.beforeGain,window.__AMB__.gain.gain.value,window.notes.includes(287)]);
    assert.ok(prior[2]<after[0]&&shown[3]<.01&&after[1]>.015&&after[2],JSON.stringify({prior,shown,after}));
    // 沿正式换轮路径验证：本轮仍演出，下一轮空椅旁保留原杯和牌背。
    const ids=await p.evaluate(()=>window.room.scene.getObjectsByProperty('name','AmberAle').map(v=>v.uuid).sort());
    assert.equal(await p.evaluate(()=>window.count('SeatedActorBody')),3);
    await p.evaluate(()=>window.__STORE__.getState().nextRound());
    await p.waitForFunction(()=>window.count('SeatedActorBody')===2);
    const empty=await p.evaluate(()=>({ids:window.room.scene.getObjectsByProperty('name','AmberAle').map(v=>v.uuid).sort(),backs:window.count('AbandonedCard'),chairs:window.count('chair-prototype-trial.glb')}));
    assert.deepEqual(empty,{ids,backs:2,chairs:3});
    await p.screenshot({path:'/tmp/tavern-vacant-'+width+'.jpg'});
    assert.deepEqual(failures,[]);
    console.log(width,{prior,shown,after});
  }finally{
    if(failures.length)console.log(failures);
    await p.close();
  }
}
try{for(const width of [1280,390])await inspect(width)}finally{await browser.close()}
