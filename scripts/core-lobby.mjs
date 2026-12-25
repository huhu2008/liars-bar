import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
const out=process.env.CORE_OUTPUT||'/tmp/tavern-cinema/core';
mkdirSync(out,{recursive:true});
const current=process.env.GAME_URL||'http://localhost:5183/';
const old=process.env.PREVIOUS_URL;
const errors=[];
/** 每个视口独立保存。屏蔽开发热更新，测试实际页面资源。 */
async function open(url,width,height){
 const p=await browser.newPage({viewport:{width,height}});
 p.on('pageerror',e=>errors.push(e.message));
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(()=>{localStorage.setItem('liars-bar:quick','1');localStorage.setItem('liars-bar:voice-enabled','false')});
 await p.goto(url+'?probe=1&turn=650000&speed=3.8');
 await p.waitForFunction(()=>!!window.__STORE__);
 return p;
}
/** 直接使用上一版安装包写入的原始字符串，校验新版本逐桌恢复。 */
async function saves(){
 const source=await open(old,1024,760);
 const snapshots=await source.evaluate(()=>{
  const modes=['classic','theater','blitz','duel','extreme','ladder','campaign','tournament','duelSeries','endless','weekly','encounters','underground'];
  return modes.map(mode=>{
   const store=window.__STORE__;
   store.getState().chooseCharacter('cat',4,{mode,difficulty:'standard',opponents:[]});
   const raw=localStorage.getItem('liars-bar:save');
   store.getState().backToSelect();
   return [mode,raw];
  });
 });
 await source.close();
 const p=await open(current,1280,820);
 for(const [mode,raw] of snapshots){
  const save=JSON.parse(raw);
  assert.equal(save.matchConfig.mode??'classic',mode);
  const result=await p.evaluate(raw=>{
   localStorage.setItem('liars-bar:save',raw);
   const store=window.__STORE__;
   if(!store.getState().resumeSaved())return null;
   const {game,characters,matchConfig}=store.getState();
   return {game,roles:characters.map(c=>c.name),mode:matchConfig.mode};
  },raw);
  assert(result,mode);
  assert.equal(result.mode??'classic',mode);
  assert.deepEqual(result.roles,save.game.players.map(c=>c.name));
  assert.deepEqual(result.game,save.game);
  await p.waitForFunction(()=>!!document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
  await p.evaluate(()=>window.__STORE__.getState().backToSelect());
  console.log('旧档恢复',mode);
 }
 await p.close();
}
/** 检查首页空间和可点击入口，确认自定义规则传到正常牌桌。 */
async function lobby(width,height){
 const p=await open(current,width,height);
 const button=name=>p.getByRole('button',{name,exact:true}).filter({visible:true}).first();
 await p.locator('.roster-stage-model img[hidden]').waitFor({state:'attached'});
 await p.waitForTimeout(600);
 assert.deepEqual(await p.locator('.roster-match>button').allTextContents(),['骗子牌桌','骗子骰子','地下酒馆']);
 await p.screenshot({path:out+'/'+width+'.jpg',quality:92});
 for(const name of ['骗子牌桌','角色档案','酒馆悬赏','地下酒馆']){
  await button(name).click();
  const panel=p.getByRole('dialog').last();
  await panel.waitFor();
  assert(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1),name);
  await panel.getByRole('button',{name:'关闭',exact:true}).first().click();
  await panel.waitFor({state:'detached'});
 }
 await button('骗子牌桌').click();
 for(const name of ['3 人','高手','20 秒'])await button(name).click();
 await p.getByRole('checkbox',{name:/高风险/}).check();
 await button('确定设置').click();
 await p.getByRole('button',{name:/入座/}).filter({visible:true}).first().click();
 await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
 assert.deepEqual(await p.evaluate(()=>{
  const {matchConfig,game}=window.__STORE__.getState();
  return [game.players.length,game.players[0].hand.length,game.emptyIncrement,matchConfig.difficulty,matchConfig.seconds,!!game.night];
 }),[3,5,2,'hard',20,false]);
 console.log(width,'首页、档案、悬赏、地下酒馆、经典设置通过');
 await p.close();
}
try{
 if(old)await saves();
 if(!process.env.SAVES_ONLY)for(const [w,h] of [[390,844],[1280,820],[320,568],[740,360],[568,320]])await lobby(w,h);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
