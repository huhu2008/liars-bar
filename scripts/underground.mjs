import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const url=process.env.GAME_URL||'http://localhost:5183/';
const out=process.env.NIGHT_OUTPUT||'/tmp/tavern-cinema/route';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});

/** 用真实规则跑完整桌，选择符合场景的战果，再用最后一步命令接回前端演出与保存。 */
async function settle(page,win){
 return page.evaluate(async win=>{
  const store=window.__STORE__,st=store.getState();
  const entry=performance.getEntriesByType('resource').find(r=>r.name.includes('/engine/src/index.ts'));
  const {createGame,chooseAction,applyCommand}=await import(entry.name);
  const n=st.game.night;
  for(let seed=1;seed<=120;seed++){
   let game=createGame({seed,names:st.characters.map(c=>c.name),botSeats:[1,2,3],
    night:{mode:n.mode,journey:n.journey,event:n.forced,stage:n.stage,perks:n.perks,curses:n.curses,roles:n.roles,chips:st.matchConfig.run.chips}});
   for(let i=0;i<300;i++){
    const cmd=game.phase==='round_end'?{t:'NEXT_ROUND'}:chooseAction(game,game.turnSeat,{difficulty:'standard'});
    const result=applyCommand(game,cmd);
    if(result.error)throw Error(result.error);
    if(result.state.phase==='game_end'){
     if((result.state.winnerSeat===0)===win){
      store.setState({game,inputLocked:false,revealAt:null,challengeReveal:null});
      store.getState().dispatch(cmd);
      return {seed,stage:n.stage,turns:i+1};
     }
     break;
    }
    game=result.state;
   }
  }
  throw Error('未生成目标战果');
 },win);
}

/** 实测模式入口、三选一、重复点击、刷新续局、精英与首领，以及通关和失败的重置。 */
async function run(width){
 const p=await browser.newPage({viewport:{width,height:width<600?844:850}});
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(()=>{localStorage.setItem('liars-bar:quality','low');localStorage.setItem('liars-bar:quick','1');localStorage.setItem('liars-bar:voice-enabled','false')});
 await p.goto(url+'?probe=1&speed=3.8&turn=650000');
 await p.getByRole('button',{name:'地下酒馆',exact:true}).click();
 await p.getByRole('button',{name:/进入地窖/}).filter({visible:true}).first().click();
 for(let stage=1;stage<=7;stage++){
  await p.waitForFunction(k=>window.__STORE__?.getState().game.night?.stage===k,stage);
  const state=await p.evaluate(()=>window.__STORE__.getState().game.night);
  assert.equal(state.perks.length,stage-1);
  assert.equal(state.curses.length,Math.floor((stage-1)/2));
  if(stage===4)assert.equal(state.seats[1].chips,9);
  if(stage===7)assert.equal(state.seats[1].talent,2);
  await p.waitForFunction(()=>document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
  console.log(width,await settle(p,true));
  const rewards=p.getByLabel('地下赌局奖励').getByRole('button');
  if(stage<7){
   await rewards.first().waitFor({timeout:25000}).catch(async err=>{console.log(await p.evaluate(()=>{const s=window.__STORE__.getState();return [s.game.phase,s.revealAt,s.game.winnerSeat,document.hidden,document.body.innerText.slice(-300)]}));throw err});
   const names=await rewards.allTextContents();
   assert.equal(new Set(names).size,3);
   if(stage===1){
    await p.reload();
    await p.waitForFunction(()=>!!window.__STORE__);
    assert(await p.evaluate(()=>window.__STORE__.getState().resumeSaved()));
    await rewards.first().waitFor();
    assert.deepEqual(await rewards.allTextContents(),names);
    await p.waitForTimeout(500);
    await p.screenshot({path:out+'/'+width+'-gift.jpg'});
   }
   await rewards.nth(stage%3).click();
   await rewards.first().waitFor({state:"detached"});
   await p.evaluate(()=>window.__STORE__.getState().takeGift('purse'));
   assert.equal(await p.evaluate(()=>window.__STORE__.getState().matchConfig.run.stage),stage+1);
  }else{
   await p.getByText(/七桌通关/).waitFor();
   await p.getByRole('button',{name:'重新闯关'}).click();
  }
 }
 assert.equal(await p.evaluate(()=>window.__STORE__.getState().game.night.stage),1);
 console.log('失败',await settle(p,false));
 await p.getByText(/止步第/).waitFor();
 await p.getByRole('button',{name:'重新闯关'}).click();
 assert.deepEqual(await p.evaluate(()=>window.__STORE__.getState().game.night.perks),[]);
 assert.deepEqual(errors,[]);
 await p.close();
}
try{for(const w of process.argv.slice(2).length?process.argv.slice(2).map(Number):[390,1280])await run(w)}finally{await browser.close()}
