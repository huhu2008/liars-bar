import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [base='http://localhost:5183/',out='/tmp/tavern-cinema/raven']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
/** 在四人实桌上改变对手顺序，模拟揭牌及第二次回应中断。 */
async function test(ids){
 const page=await browser.newPage({viewport:{width:1500,height:780}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.routeWebSocket(/.*/,()=>{});
 await page.addInitScript(()=>{performance.setResourceTimingBufferSize(8000);localStorage.setItem('liars-bar:quality','high')});
 try{
  await page.goto(new URL('?probe=1&turn=650000&speed=1',base).href);
  await page.waitForFunction(()=>window.__STORE__);
  await page.evaluate(ids=>window.__STORE__.getState().chooseCharacter(ids.includes('fox')?'mage':'fox',4,{opponents:ids,difficulty:'standard'}),ids);
  await page.waitForFunction(()=>window.__STORE__.getState().deadline!==null&&document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
  await page.waitForFunction(async()=>{
   const f=performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js'));
   if(!f)return false;
   const {_roots}=await import(f.name);
   window.scene=[..._roots.values()].map(r=>r.store.getState().scene).find(s=>s.getObjectByName('OpponentStack-1'));
   window.stage=[..._roots.values()].map(r=>r.store.getState()).find(s=>s.scene===window.scene);
   return [1,2,3].every(i=>window.scene?.getObjectByName('OpponentStack-'+i)?.parent.children[0].getObjectByName('EyeSocketLeft'));
  });

  const seat=ids.indexOf('raven')+1;
  const data=await page.evaluate(async seat=>{
    const actor=window.scene.getObjectByName('OpponentStack-'+seat).parent.children[0];
    const upper=actor.getObjectByName('upper_arm_L'), lower=actor.getObjectByName('forearm_L');
    const a=upper.position.clone(),b=a.clone(),q=lower.quaternion.clone();
    // 按实际绑定权重定位空爪网格，取样蒙皮后的世界坐标。
    const wrist=actor.getObjectByName('RavenFreeWrist'),cup=actor.getObjectByName('AmberAle').parent;
    const points=[],v=a.clone(),prev=wrist.getWorldPosition(a.clone()),center=cup.getWorldPosition(a.clone());
    actor.traverse(m=>{
      if(!m.isSkinnedMesh)return;
      const ids=m.skeleton.bones.map(b=>b.name.startsWith('RavenFree'));
      if(!ids.some(Boolean))return;
      const {skinIndex:i,skinWeight:w}=m.geometry.attributes;
      for(let j=0;j<i.count;j++)for(let k=0;k<4;k++)if(ids[i.getComponent(j,k)]&&w.getComponent(j,k)>.04){points.push([m,j]);break}
    });
    if(!points.length)throw Error('空爪蒙皮缺失');
    // 固定观察镜头，直接记录每次实际绘制后的画布和时间。
    const {gl,camera}=window.stage, fixed=camera.clone(),render=gl.render.bind(gl);
    const canvas=gl.domElement, crop=document.createElement('canvas');
    crop.width=crop.height=600;
    const ctx=crop.getContext('2d'),frames=[],rows=[];
    const aim=upper.getWorldPosition(v).clone().lerp(lower.getWorldPosition(b),.65);
    fixed.lookAt(aim);fixed.updateMatrixWorld();
    const start=performance.now();
    // 后处理完成才读取默认帧缓冲，跳过离屏景深和阴影通道。
    gl.render=(scene,cam)=>{
      render(scene,cam===camera?fixed:cam);
      if(gl.getRenderTarget()!==null)return;
      const time=performance.now()-start;
      if(time-(frames.at(-1)?.time??-50)<23)return;
      const size=canvas.height*.68;
      ctx.drawImage(canvas,(canvas.width-size)/2,(canvas.height-size)/2,size,size,0,0,600,600);
      frames.push({time,jpeg:crop.toDataURL('image/jpeg',.94).split(',')[1]});
    };
    // 第一轮完整回应，第二轮在抬臂中途撤掉思考状态。
    let fired=0;
    while(performance.now()-start<4300){
      const ms=performance.now()-start;
      if((!fired&&ms>400)||(fired===1&&ms>2300)){
        fired++;
        const game=window.__STORE__.getState().game;
        const log=['challenge','reveal','shot'].map((kind,i)=>({kind,round:1,seat:i?seat:0,seq:200*fired+i}));
        window.__STORE__.setState({game:{...game,round:2,turnSeat:seat,log},thinkingSeat:seat});
      }
      if(fired===2&&ms>2660){window.__STORE__.setState({thinkingSeat:null});fired++}
      await new Promise(requestAnimationFrame);
      upper.getWorldPosition(a);lower.getWorldPosition(b);
      const step=wrist.getWorldPosition(v).distanceTo(prev);prev.copy(v);
      // 以杯心为原点，保守覆盖杯柄和杯口。
      let gap=Infinity;
      for(const [m,j] of points){
        m.getVertexPosition(j,v).applyMatrix4(m.matrixWorld).sub(center);
        gap=Math.min(gap,Math.hypot(Math.max(0,Math.hypot(v.x,v.z)-.12),Math.max(0,Math.abs(v.y)-.12)));
      }
      rows.push([performance.now()-start,a.y-b.y,q.angleTo(lower.quaternion),step,gap,points.length]);
    }
    // 最后一次渲染若为空，不能将录像当作有效的动作证据。
    const pixels=ctx.getImageData(0,0,600,600).data;
    if(!pixels.some((value,i)=>i%4!==3 && value>80))throw Error('收爪录像为空');
    gl.render=render;
    return {rows,frames};
  },seat);
  // 完整录到中断之后，检查两次动作都有起伏且最终回到桌边。
  assert.ok(data.frames[0]?.time<150 && data.frames.at(-1)?.time>4150);
  for(const [start,end] of [[400,1400],[2300,2900]]){
    assert.ok(data.rows.some(([t,,angle])=>t>=start && t<end && angle>.15),'缺少屈肘动作');
  }
  assert.ok(data.rows.at(-1)[2]<.12,'前臂未回落');
  assert.ok(data.rows.every(row=>row[4]>0),'空爪进入杯体包围范围');
  const folder=out+'/'+seat;
  mkdirSync(folder,{recursive:true});
  const list=data.frames.map(({time,jpeg},i)=>{
    writeFileSync(folder+'/'+i+'.jpg',Buffer.from(jpeg,'base64'));
    return 'file '+i+'.jpg\nduration '+((data.frames[i+1]?.time??(time+33))-time)/1000;
  });
  writeFileSync(folder+'/frames.txt',list.join('\n'));
  console.log(seat,list.length,data.frames[0].time,data.frames.at(-1).time);
  writeFileSync(out+'/'+seat+'.json',JSON.stringify(data.rows));
  console.log(seat,data.rows.length,Math.min(...data.rows.map(r=>r[1])),Math.max(...data.rows.map(r=>r[2])));
 }finally{await page.close()}
}
try{for(const ids of [['raven','fox','cat'],['mage','raven','boar'],['rogue','fox','raven']])await test(ids);assert.deepEqual(errors,[])}finally{await browser.close()}
