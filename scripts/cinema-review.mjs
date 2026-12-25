import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const [url='http://localhost:5183/',folder='/tmp/tavern-cinema/current',...chosen]=process.argv.slice(2);
const ids=['fox','raven','boar','cat','mage','rogue'];
const roles=chosen.length?chosen:ids;
mkdirSync(folder,{recursive:true});
const b=await chromium.launch({channel:'chrome'});
const errors=[];
/** 使用同一取景和光照档位，固定角色顺序，等待异步贴图真实可用。 */
async function inspect(){
 const p=await b.newPage({viewport:{width:1550,height:1050},deviceScaleFactor:1.5});
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(()=>{localStorage.setItem('liars-bar:quality','high');localStorage.setItem('liars-bar:voice-enabled','false')});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.goto(url+'?probe=1&turn=650000');
 const stage=p.locator('.roster-orbit');
 for(const id of roles){
  await p.locator('.roster-cards button').nth(ids.indexOf(id)).click();
  await p.locator('.roster-stage-model img[hidden]').waitFor({state:'attached'});
  await p.waitForTimeout(2500);
  for(const [label,steps] of [['front',0],['right',3],['side',3],['left',-9],['body',3]]){
   for(let i=0;i<Math.abs(steps);i++)await stage.press(steps>0?'ArrowRight':'ArrowLeft');
   if(label==='body')await p.getByRole('button',{name:'全身',exact:true}).click();
   await p.waitForTimeout(label==='body'?600:140);
   await stage.screenshot({path:folder+'/'+id+'-'+label+'.png'});
  }
  console.log('选角',id);
 }
 // 轮换对手让每位角色在三座分别出现一次。保留不同角色的真实相对身高。
 await p.setViewportSize({width:1440,height:850});
 for(const group of [['rogue','fox','cat'],['raven','mage','boar']]){
  if(!group.some(id=>roles.includes(id)))continue;
  for(let i=0;i<3;i++){
   const opponents=[...group.slice(i),...group.slice(0,i)];
   await p.evaluate(opponents=>{
    const s=window.__STORE__.getState();
    s.chooseCharacter(opponents.includes('fox')?'mage':'fox',4,{difficulty:'standard',opponents});
    window.__STORE__.setState({matchId:'cinema-baseline'});
   },opponents);
   await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null&&document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
   await p.waitForTimeout(1200);
   const actual=await p.evaluate(()=>window.__STORE__.getState().characters.slice(1).map(c=>c.id));
   assert.deepEqual(actual,opponents);
   await p.screenshot({path:folder+'/'+opponents.join('-')+'.jpg',quality:96});
   console.log('牌桌',opponents);
  }
 }
 assert.deepEqual(errors,[]);
}
try{await inspect()}finally{await b.close()}
