import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [base='http://localhost:5183/',out='/tmp/tavern-cinema/drinks',rounds='3']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const errors=[],report=[];
/** 在四人实桌上改变对手顺序，用酒馆事件驱动举杯。 */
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
   return [1,2,3].every(i=>window.scene?.getObjectByName('OpponentStack-'+i)?.parent.children[0].getObjectByName('EyeSocketLeft'));
  });
  // 牌摞贴近外圈金纹。检查实际网格顶点，桌心射线无法发现包边遮住底牌。
  if(!report.length){
   await page.waitForFunction(()=>window.scene.getObjectByName('table-trial.glb'));
   const surface=await page.evaluate(async()=>{
    const {TABLE_TOP,CARD_SURFACE_Y}=await import('/src/three/constants.ts');
    const table=window.scene.getObjectByName('table-trial.glb'),point=table.position.clone();
    table.updateWorldMatrix(true,true);
    let highest=-Infinity,edge=0;
    table.traverse(node=>{
     if(!node.isMesh)return;
     const position=node.geometry.attributes.position;
     for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld);
      const radius=Math.hypot(point.x,point.z);
      if(radius>2)continue;
      highest=Math.max(highest,point.y);
      if(radius>1.75 && Math.abs(point.y-TABLE_TOP)<.0001)edge++;
     }
    });
    return {highest,edge,limit:CARD_SURFACE_Y};
   });
   assert.ok(surface.edge>0&&surface.highest<surface.limit,JSON.stringify(surface));
  }
  await page.waitForTimeout(650);
  await page.evaluate(async()=>{
   const {CUP_SIDE,CUP_RADIUS,TABLE_TOP}=await import('/src/three/constants.ts');
   const {scene,__STORE__:store}=window;
   const cards=scene.getObjectsByProperty('name','OpponentHeldCard');
   /** 按真实卡牌夹点匹配画面中的手牌，不依赖组件加载顺序。 */
   const entries=[1,2,3].map(i=>{
    const stack=scene.getObjectByName('OpponentStack-'+i),body=stack.parent.children[0];
    const cup=body.getObjectByName('AmberAle').parent;
    const release=body.getObjectByName('CardRelease'),finger=body.getObjectByName('GripFrame')??release;
    const p=finger.getWorldPosition(cup.position.clone());
    const card=cards.slice().sort((a,b)=>a.position.distanceTo(p)-b.position.distanceTo(p))[0];
    const role=store.getState().characters[i].species;
    const palm=role==='fox'?body.getObjectByName('mixamorigRightHand'):release;
    // 乌鸦的持杯手在桌边最容易伸直反跳，独立记录抓取与松手两个阶段。
    const elbow=role==='raven'?body.getObjectByName('forearm_R'):null;
    return {cup,palm,card,stack,release,elbow,rest:cup.position.clone().set(CUP_SIDE,TABLE_TOP+.07,Math.hypot(cup.parent.position.x,cup.parent.position.z)-CUP_RADIUS),row:{i,role,peak:0,park:0,countErrors:0,grip:0,frames:0,changed:0}};
   });
   const contacts=scene.getObjectByName('TableContacts');
   // 比对真实杯底与绘制批次中的实例，避免酒杯移走后桌布仍留下黑斑。
   function hasContact(center){
    const data=contacts.instanceMatrix.array;
    for(let i=0;i<contacts.count;i++){
     if(Math.hypot(data[i*16+12]-center.x,data[i*16+14]-center.z)<.012)return true;
    }
    return false;
   }
   // 用至少 60 毫秒的位移估计速度，避免单帧计时精度影响判断。
   const motion=entries.map(({cup})=>({point:cup.position.clone(),time:performance.now()}));
   let lastElbow;
   /** 同步采样举杯、回落和接触阴影。 */
   function sample(){
    for(const {cup,palm,card,rest,stack,release,elbow,row} of entries){
     if(!cup.visible||!scene.getObjectByProperty('uuid',cup.uuid)||cup.scale.x!==1)row.changed++;
     const h=cup.position.y-rest.y;
     row.frames++;
     // 在杯内量取实际液面周界，并用世界法线检查稳住杯口后是否仍跟着杯子倾斜。
     const surface=cup.getObjectByName('AmberAle'),m=surface.matrix.elements;
     const slope=Math.hypot(m[1],m[9]);
     row.top=Math.max(row.top??0,m[13]+slope*surface.children[0].geometry.parameters.radius);
     row.level=m[13];
     if(h>.25){
       const normal=rest.clone().set(-m[1],1,-m[9]).normalize().applyQuaternion(cup.quaternion);
       const tilt=Math.acos(Math.min(1,rest.clone().set(0,1,0).applyQuaternion(cup.quaternion).y));
       if(tilt>.46)row.residual=Math.min(row.residual??1,Math.acos(Math.min(1,normal.y)));
     }
     // 杯子尚未离桌也要采样，此时只检查掌心已到杯柄附近的帧。
     if(elbow && h<.01){
       const handle=cup.localToWorld(rest.clone().set(.085,0,.025));
       if(handle.distanceTo(palm.getWorldPosition(rest.clone()))<.05){
         const phase=row.peak>.12?'releaseAngle':'grabAngle';
         // 直接量上臂与前臂的空间夹角，伸直时为零，与骨骼绑定方向无关。
         const joint=elbow.getWorldPosition(rest.clone());
         const arm=joint.clone().sub(elbow.parent.getWorldPosition(rest.clone()));
         const forearm=palm.getWorldPosition(rest.clone()).sub(joint);
         const angle=arm.angleTo(forearm)*180/Math.PI;
         const now=performance.now();
         // 用实际间隔折算到 60 帧，抓握与松手间隔较长，不能跨阶段相减。
         if(lastElbow?.phase===phase){
           const delta=elbow.quaternion.angleTo(lastElbow.q)*180/Math.PI;
           row.elbowStep=Math.max(row.elbowStep??0,delta*16.67/Math.max(16.67,now-lastElbow.time));
         }
         lastElbow={phase,time:now,q:elbow.quaternion.clone()};
         row[phase]=Math.min(row[phase]??180,angle);
       }
     }
     const prev=motion[row.i-1], now=performance.now();
     const dt=now-prev.time;
     if(dt>=60){
      row.peakSpeed=Math.max(row.peakSpeed??0,prev.point.distanceTo(cup.position)*1000/dt);
      prev.point.copy(cup.position);
      prev.time=now;
     }
     // 用杯口法线量倾角，浪人转腕时欧拉角会跨越正负半周。
     if(h>.12){
      const up=rest.clone().set(0,1,0).applyQuaternion(cup.quaternion);
      row.tip=Math.max(row.tip??0,Math.acos(Math.min(1,up.y)));
     }
     const home=cup.parent.localToWorld(rest.clone());
     if(h>.22&&!hasContact(home))row.shadowLifted=true;
     if(row.shadowLifted&&h<.001&&hasContact(home))row.shadowBack=true;
     row.peak=Math.max(row.peak,h);
     row.park=Math.max(row.park,release.userData.parkCard??0);
     row.end=cup.position.distanceTo(rest);
     row.finalPark=release.userData.parkCard??0;
     // 杯底刚离桌也检查握柄，避免漏掉刚抬起或即将落下时的滑动。
     if(h>.001){
      if(!row.measured&&performance.now()-started>1200) {
       const turn=row.role==='rogue'?2.29:0;
       const rim=cup.localToWorld(rest.clone().set(-.028-.056*Math.sin(turn),.108,.056*Math.cos(turn)));
       const eye=cup.parent.getObjectByName('EyeSocketLeft').getWorldPosition(rest.clone()).lerp(cup.parent.getObjectByName('EyeSocketRight').getWorldPosition(rest.clone()),.5);
       let elbow=palm.parent;
       while(!/forearm/i.test(elbow.name))elbow=elbow.parent;
       const shoulder=elbow.parent;
       const here=n=>cup.parent.worldToLocal(n.getWorldPosition(rest.clone()));
       row.joints=[shoulder,elbow,palm].map(n=>[n.name,...here(n).toArray().map(v=>v.toFixed(3))].join(' '));
       row.joints.push('eye '+cup.parent.worldToLocal(eye.clone()).toArray().map(v=>v.toFixed(3)).join(' '));
       row.measured=cup.parent.worldToLocal(rim).sub(cup.parent.worldToLocal(eye)).toArray().map(v=>v.toFixed(3));
      }
      const handle=cup.localToWorld(rest.clone().set(.085,0,.025));
      // 保留偏离最大的实际帧，区分起杯、喝酒和回落时的握点误差。
      const gap=handle.distanceTo(palm.getWorldPosition(rest.clone()));
      if(gap>row.grip){
       row.grip=gap;
       row.gripFrame={ms:Math.round(performance.now()-started),height:h,tilt:cup.rotation.x,position:cup.position.toArray()};
      }
      if(stack.children.filter(c=>c.visible).length+Number(card.visible)!==stack.children.length)row.countErrors++;
      if(row.role!=='fox'&&card.position.distanceTo(stack.children.at(-1).getWorldPosition(rest.clone()))>.006)row.countErrors++;
     }
    }
    window.check=requestAnimationFrame(sample);
   }
   const started=performance.now();
   window.rows=entries.map(e=>e.row);
   store.setState({toastNight:true});
   sample();
  });
  await page.waitForTimeout(1490);
  await page.screenshot({path:out+'/'+ids.join('-')+'.jpg',quality:93});
  await page.waitForTimeout(2240);
  const rows=await page.evaluate(()=>{cancelAnimationFrame(window.check);return window.rows});
  for(const row of rows){
   // 两个接触窗口均须保留屈肘，避免连续帧突然翻折。
   if(row.role==='raven')assert.ok(row.grabAngle>9&&row.releaseAngle>9&&row.elbowStep<8,JSON.stringify(row));
   assert.ok(row.top<=.11701 && row.level<.099 && row.level>.077 && row.residual<.08,JSON.stringify(row));
   assert.ok(row.shadowLifted&&row.shadowBack,JSON.stringify(row));
   // 坐姿喝酒应出现第二次抬腕，限速以场景单位计，不能靠快速冲到嘴边完成动作。
   assert.ok(row.peakSpeed<4 && row.tip>.43&&row.tip<.65,JSON.stringify(row));
  }
  // 重放同一事件，在右座举杯时切入出牌。轮换后六人都要交还出牌手。
  await page.evaluate(()=>window.__STORE__.setState({toastNight:false}));
  await page.waitForTimeout(150);
  await page.evaluate(()=>window.__STORE__.setState({toastNight:true}));
  await page.waitForFunction(()=>window.scene.getObjectByName('OpponentStack-1').parent.children[0].getObjectByName('AmberAle').parent.position.y>.95,null,{timeout:4000});
  await page.evaluate(()=>{
   const store=window.__STORE__,{game}=store.getState();
   // 记录抢出牌前后的实测掌心、杯心和临时停牌权重。
   const actor=window.scene.getObjectByName('OpponentStack-1').parent.children[0];
   const palm=actor.getObjectByName('CardRelease'),cup=actor.getObjectByName('AmberAle').parent;
   const origin=performance.now(),v=cup.position.clone();
   window.steps=[];
   /** 一直采样到杯子回桌和手牌离手。 */
   function record(){
     const t=performance.now()-origin;
     const played=window.scene.getObjectByName('OpponentPlayedCard');
     const stack=window.scene.getObjectByName('OpponentStack-1');
     const gap=played?.visible&&stack?played.getWorldPosition(v).distanceTo(stack.getWorldPosition(cup.position.clone())):null;
     window.steps.push([t,...cup.parent.worldToLocal(palm.getWorldPosition(v)).toArray(),...cup.position.toArray(),palm.userData.parkCard??0,gap]);
     if(t<520)requestAnimationFrame(record);
   }
   record();
   const players=game.players.map((p,i)=>i===1?{...p,hand:p.hand.slice(1)}:p);
   const pendingPlay={seat:1,cards:[game.players[1].hand[0]],claimCount:1,claimedRank:game.targetRank};
   store.setState({game:{...game,turnSeat:2,players,pendingPlay}});
  });
  await page.waitForFunction(()=>window.scene.getObjectByName('OpponentPlayedCard')?.visible);
  await page.waitForTimeout(550);
  rows[0].interrupt=await page.evaluate(()=>{
   const scene=window.scene,body=scene.getObjectByName('OpponentStack-1').parent.children[0];
   const cup=body.getObjectByName('AmberAle').parent;
   return {steps:window.steps,height:cup.position.y,park:body.getObjectByName('CardRelease').userData.parkCard??0,played:scene.getObjectsByProperty('name','OpponentPlayedCard').filter(c=>c.visible).length};
  });
  // 六人都须连续移掌。用同手举杯者在松杯前不得把牌瞬移到杯柄。
  const {steps}=rows[0].interrupt;
  const peak=Math.max(...steps.slice(1).map((r,i)=>Math.hypot(r[1]-steps[i][1],r[2]-steps[i][2],r[3]-steps[i][3])));
  assert.ok(steps.length>5&&peak<.16,ids[0]+' 中断移掌 '+peak);
  if(ids[0]!=='fox'){
    const waiting=steps.filter(r=>r[7]>.99&&r[8]!==null);
    assert.ok(waiting.length&&waiting.every(r=>r[8]<.02),ids[0]+' 未从桌边取牌 '+JSON.stringify(waiting.find(r=>r[8]>=.02)));
    assert.ok(steps.some(r=>r[7]>0&&r[7]<1),ids[0]+' 未过渡至持牌');
  }
  console.log(rows);report.push(...rows);
  writeFileSync(out+'/results.json',JSON.stringify(report,null,2));
 }finally{await page.close()}
}
try{
 for(let i=0;i<Number(rounds);i++)for(const ids of [['rogue','raven','fox'],['cat','boar','mage']])await test([...ids.slice(i),...ids.slice(0,i)]);
 assert.deepEqual(errors,[]);
 for(const {interrupt} of report.filter(r=>r.i===1))assert(interrupt.park===0&&interrupt.played===1&&Math.abs(interrupt.height-.8)<.001,JSON.stringify(interrupt));
 for(const row of report)assert(row.peak>.12&&row.grip<.04&&row.end<.001&&row.finalPark===0&&!row.countErrors&&!row.changed&&(row.role==='fox'||row.park===1),JSON.stringify(row));
}finally{await browser.close()}
