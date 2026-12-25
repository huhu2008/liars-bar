// 在真实 Vite 模块上以相同重音序列重放，检查暂停、抢断和多帧率时序。
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 await page.goto(process.env.GAME_URL||'http://localhost:5198/');
 const results=await page.evaluate(async()=>{
  const {createMuscles}=await import('/src/three/facialMuscles.ts');
  // 每组仅改变采样率，连续发声一秒，中途没有足够的静音再次起眉。
  function run(fps,interrupted){
   const face=createMuscles('rogue'),u=face.uniforms;
   const frames=[];
   for(let i=0;i<=fps*2;i++){
    const t=i/fps;
    const active=t<(interrupted?.18:1);
    face.step(1/fps,t,0,0,0,0,0,active&&t>.1?.68:0,0,active?.86:null);
    const row=[t,u.browLift.value.y,u.lipPull.value.y,u.cheekLift.value.y];
    frames.push(row);
    // 暂停期间不允许硬切任何面肌。
    face.step(0,t,0,0,0,0,0,0,0,null);
    if(u.browLift.value.y!==row[1]||u.lipPull.value.y!==row[2])throw Error('暂停时面肌值变化');
   }
   // 取每个通道的动作峰值及发生时间。
   const peak=k=>frames.reduce((a,b)=>a[k]>b[k]?a:b);
   return {fps,interrupted,smileMax:peak(2)[2],brow:peak(1)[0],smile:peak(2)[0],cheek:peak(3)[0],late:Math.max(...frames.filter(r=>r[0]>.85).map(r=>r[1])),rest:frames.at(-1)[1]};
  }
  return [30,60,120].flatMap(fps=>[run(fps,false),run(fps,true)]);
 });
 for(const r of results){
  assert.ok(r.brow<.4&&r.late<.15&&Math.abs(r.rest)<.05);
  if(r.interrupted)assert.ok(r.brow<=.2&&r.cheek<=.2&&r.smileMax<.06);
  else assert.ok(r.smile>r.brow+.08&&r.cheek>r.brow+.08);
 }
 console.table(results);
}finally{await browser.close()}
