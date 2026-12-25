import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
const folder=process.env.NIGHT_OUTPUT||'/tmp/night-ui';
mkdirSync(folder,{recursive:true});
const url=new URL('?probe=1&turn=650000&speed=4',process.env.GAME_URL||'http://localhost:5183/');

/** 以真实引擎创建指定的教学局，回复场景让四人各打出一手再交还玩家。 */
async function table(p,role,event,reply=false){
 await p.evaluate(async({role,event,reply})=>{
  const store=window.__STORE__;
  const module=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname.endsWith('/engine/src/reducer.ts'));
  const {createGame,applyCommand}=await import(module.name);
  const others=['fox','boar','cat','raven','mage','rogue'].filter(r=>r!==role).slice(0,event==='last'?1:3);
  store.getState().chooseCharacter(role,others.length+1,{mode:'encounters',opponents:others,difficulty:'standard'});
  const cast=store.getState().characters;
  let game=createGame({names:cast.map(c=>c.name),seed:7851,botSeats:others.map((_,i)=>i+1),
   night:{mode:'encounters',roles:cast.map(c=>c.id),event}});
  if(reply)for(let seat=0;seat<cast.length;seat++){
   const result=applyCommand(game,{t:'PLAY',seat,cardIds:[game.players[seat].hand[0].id]});
   if(result.error)throw Error(result.error);
   game=result.state;
  }
  store.setState({game});
 },{role,event,reply});
 await p.waitForSelector('[data-night="'+event+'"]');
 await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
}

/** 实点按钮及手牌，确认完成结算后再关闭，记录倒计时是否被重置。 */
async function run(width,height){
 const p=await browser.newPage({viewport:{width,height}});
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 p.setDefaultTimeout(30000);
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(on=>{localStorage.setItem('liars-bar:voice-enabled',String(on));localStorage.setItem('liars-bar:tempo','quick')},width===390);
 await p.goto(url.href);
 await p.waitForFunction(()=>window.__STORE__);
 /** 实机截图使用不同宽度与功能名，避免横竖屏相互覆盖。 */
 const shot=tag=>p.screenshot({path:folder+'/'+width+'-'+tag+'.jpg',quality:93});
 /** 检查窗口范围、互斥面板和水平溢出。 */
 async function open(page){
  await p.locator('[data-night-tab="'+page+'"]').click();
  await p.getByRole('dialog',{name:'奇遇手册'}).waitFor();
  assert(await p.locator('.night-book').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight));
 }
 /** 比对当前座位可见投影，不读取对手暗牌。 */
 const read=()=>p.evaluate(()=>{const s=window.__STORE__.getState();return {deadline:s.deadline,night:s.view().night,phase:s.view().phase,hand:s.view().me.hand.map(c=>c.id),selected:s.selected}});
 /** 需要换牌时点击自己的可用手牌，测试取消后能否继续原先的操作。 */
 async function trigger(key,count=0){
  const before=await read();
  await p.locator('[data-night-action="'+key+'"]').click();
  if(count){
   const cards=p.locator('.night-cards button:enabled');
   for(let i=0;i<count;i++)await cards.nth(i).click();
   if(key==='drink')await shot('pick');
   await p.locator('[data-night-confirm="'+key+'"]').click();
  }
  await p.locator('.night-book').waitFor({state:'hidden'});
  const after=await read();
  if(key!=='allIn')assert.equal(after.deadline,before.deadline);
  if(['talent','nervous','confident','allIn'].includes(key)){
   assert.equal(after.night.talent,before.night.talent-1);
   assert.equal(after.night.lastTalent.seat,0);
   await p.locator('[data-talent="'+after.night.roles[0]+'"]').waitFor();
   // 竖屏开启真实原声并等待播放时间前进；其余视口确认静音仍触发动作。
   if(width===390)await p.waitForFunction(async id=>{
    const file=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/audio/voice.ts');
    const {voice}=await import(file.name);
    return window.__STORE__.getState().speakingSeat===0&&voice.audio?.currentSrc.includes(id+'_signature_0.mp3')&&voice.audio.currentTime>0;
   },after.night.roles[0]);
  }else assert.equal(after.night.chips,before.night.chips-before.night.costs[key]);
  if(count&&key!=='devil')assert.equal(before.hand.filter(id=>!after.hand.includes(id)).length,count);
  console.log(width,before.night.event,before.night.roles[0],key);
  return after;
 }
 try{
  await table(p,'fox','drink');
  await p.waitForFunction(()=>document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
  // 避免横屏入口吞掉手牌或操作栏的触摸，允许非交互文字覆盖桌面。
  const overlaps=await p.locator('.night-handles').evaluate(panel=>{
   const a=panel.getBoundingClientRect();
   return [...document.querySelectorAll('[data-card],[data-mhud="actions"],[aria-label="更多操作"]')].some(button=>{
    const b=button.getBoundingClientRect();
    return b.width>0&&b.height>0&&b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top;
   });
  });
  assert.equal(overlaps,false,'入口遮挡手牌或操作区');
  await shot('dock');
  await open('rule');await shot('rule');
  await trigger('drink',2);await open('rule');await trigger('nervous');
  await open('contract');await shot('contract');await p.keyboard.press('Escape');
  if(height<500){assert.deepEqual(errors,[]);return}
  await table(p,'cat','storm');await open('rule');await trigger('talent',1);
  await table(p,'boar','bell');await open('rule');await trigger('talent');
  await table(p,'mage','twin');await open('rule');await trigger('talent');
  await table(p,'raven','debt',true);await open('rule');assert((await trigger('talent')).night.peek);
  await table(p,'fox','stranger',true);await open('market');await shot('market');
  assert.equal(typeof (await trigger('intel')).night.intel,'boolean');
  await open('market');assert((await trigger('peek')).night.peek);
  await table(p,'cat','death');await open('market');assert(await p.locator('[data-night-action="devil"]').isDisabled());await trigger('swap',1);
  await table(p,'cat','blood');await open('market');assert((await trigger('devil',1)).night.devilId);
  await table(p,'fox','greed');await open('rule');assert.equal((await trigger('confident')).night.minimum,2);
  await table(p,'rogue','last',true);await open('rule');assert((await trigger('raise')).night.raised);
  await open('rule');await trigger('allIn');
 } finally {await p.close()}
 assert.deepEqual(errors,[]);
}
try{for(const [w,h] of [[390,844],[1280,820],[740,360],[640,320],[568,320]])await run(w,h)}finally{await browser.close()}
