import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']});
try{
const p=await b.newPage({viewport:{width:1280,height:820}});
const c=await p.context().newCDPSession(p);
await p.addInitScript(()=>localStorage.setItem('liars-bar:quality','high'));
await p.goto(process.argv[2]+'?probe=1&turn=650000');
await p.waitForFunction(()=>window.__STORE__);
await p.evaluate(()=>{localStorage.setItem('liars-bar:quality','high');window.startAt=performance.now()});
// 固定同一角色组合，重复重开同桌，采集回收后的 JS 堆与真实浏览器帧耗时。
await p.evaluate(()=>window.__STORE__.getState().chooseCharacter('fox',4,{difficulty:'standard',opponents:['rogue','mage','cat']}));
await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
// 在手牌网格实际投影完成后计时，避免把规则就绪当成画面就绪。
await p.waitForFunction(()=>document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
console.log('start',await p.evaluate(()=>performance.now()-window.startAt));
for(let n=0;n<4;n++){
 if(n) await p.evaluate(()=>window.__STORE__.getState().restart());
 await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
 await c.send('HeapProfiler.collectGarbage');
 console.log(n,await p.evaluate(async()=>{
 const frames=[];
 let start=performance.now();
 for(let i=0;i<91;i++){
  const t=await new Promise(r=>requestAnimationFrame(r));
  if(i)frames.push(t-start);
  start=t;
 }
 frames.sort((a,b)=>a-b);
 return [frames[45],frames[85],Math.round(performance.memory.usedJSHeapSize/1048576),performance.getEntriesByType('resource').filter(e=>e.name.includes('.glb')).length];
 }));
}
}finally{await b.close()}
