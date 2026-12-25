import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
/** 固定局号逐个走奇遇，验证整轮灯光和举杯信号，以及普通桌隔离。 */
async function run(width){
 const p=await browser.newPage({viewport:{width,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.routeWebSocket(/.*/,()=>{});
 await p.goto(new URL('?probe=1&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
 await p.waitForFunction(()=>window.__STORE__);
 // 旧版奇遇存档没有 night，恢复时不能擅自加入新的消费、天赋和随机规则。
 await p.evaluate(()=>{
  const st=window.__STORE__;
  st.getState().chooseCharacter('fox',4,{mode:'classic',difficulty:'standard',opponents:['cat','mage','rogue']});
  st.setState({matchId:'A',matchConfig:{...st.getState().matchConfig,mode:'encounters'}});
 });
 await p.waitForSelector('[data-night]');
 for(const [i,event] of ['stranger','storm','drink','bell','debt','last'].entries()){
  await p.evaluate(i=>{
   const st=window.__STORE__,game=structuredClone(st.getState().game);
   if(i===5)for(const seat of [2,3])game.log.push({kind:'eliminate',round:0,seat,text:'退场',seq:game.log.length+1});
   st.setState({matchId:String.fromCharCode(65+i),game});
  },i);
  await p.waitForSelector('[data-night="'+event+'"]',{timeout:4000});
  if(!i){await p.locator('[data-night] summary').click();await p.locator('[data-night] button').first().click()}
  if(i===3)await p.waitForFunction(()=>document.querySelector('[data-night]').textContent.includes('2 / 12'));
  await p.waitForTimeout(100);
  const vals=await p.evaluate(()=>{const s=window.__STORE__.getState();return [s.theaterEvent,s.toastNight]});
  assert.deepEqual(vals,[i===1?'blackout':null,i===2||i===5]);
 }
 const stats=await p.evaluate(async()=>{
  const v=await import(performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/vault.ts').name);
  for(let i=0;i<6;i++)v.addResult({id:String(i%5),won:true,correct:1,bluffs:3,debt:true});
  const data=v.ledger();
  const s=window.__STORE__.getState();s.backToSelect();
  return [data.games.length,data.seen.length,v.rewards(data).honors.filter(h=>h.done).length,v.rewards(data,new Date(2099,2,1)).weekly];
 });
 assert.deepEqual(stats,[5,6,6,0]);
 await p.getByText('我的战绩',{exact:true}).click();
 await p.getByText('酒窖',{exact:true}).click();
 await p.getByText('琥珀牌背',{exact:true}).click();
 await p.getByText('佩戴 · 识谎人',{exact:true}).click();
 await p.getByText('暴雨停电',{exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('audio[aria-label="奇遇回听"]')?.currentTime>0);
 await p.screenshot({path:'/tmp/six-vault-'+width+'.jpg'});
 await p.evaluate(()=>window.__STORE__.getState().chooseCharacter('fox',4,{mode:'classic'}));
 await p.waitForTimeout(1050);
 assert.equal(await p.locator('[data-night]').count(),0);
 assert.deepEqual(errors,[]);
 console.log(width,stats,'六奇遇、经典隔离、荣誉、回听通过');
 await p.close();
}
try{for(const width of [390,1280])await run(width)}finally{await browser.close()}
