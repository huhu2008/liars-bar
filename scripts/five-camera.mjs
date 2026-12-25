import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome'});
/** 实际读取相机轨迹，确认开场高度、手动优先和减少动态设置。 */
async function test(reducedMotion){
 const p=await b.newPage({viewport:{width:1200,height:800},reducedMotion});
 try{
  await p.addInitScript(()=>localStorage.setItem('liars-bar:tempo','immersive'));
  await p.goto('http://localhost:5183/?probe=1&turn=650000');
  await p.getByRole('button',{name:/入座/}).first().click();
  await p.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/@react-three_fiber.js')));
  await p.evaluate(async()=>{
    const fiber=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js')).name);
    window.eye=()=>[...fiber._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('TableMarks'))?.camera;
  });
  await p.waitForFunction(()=>!!window.eye());
  const y=await p.evaluate(()=>window.eye().position.y);
  await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
  await p.waitForTimeout(1600);
  const delta=await p.evaluate(y=>y-window.eye().position.y,y);
  assert.ok(reducedMotion==='reduce'?Math.abs(delta)<.02:delta>.1,String(delta));
  await p.mouse.move(490,407);await p.mouse.down();await p.mouse.move(615,407,{steps:10});await p.mouse.up();
  await p.waitForTimeout(500);
  const a=await p.evaluate(()=>window.eye().rotation.y);
  await p.evaluate(()=>window.__STORE__.setState({speakingSeat:3,feintSeat:3}));
  await p.waitForTimeout(650);
  const c=await p.evaluate(()=>window.eye().rotation.y);
  assert.ok(Math.abs(a)>.15&&Math.abs(a-c)<.02,JSON.stringify({a,c}));
  console.log(reducedMotion,{delta,a,c});
 }finally{await p.close()}
}
try{for(const mode of ['no-preference','reduce'])await test(mode)}finally{await b.close()}
