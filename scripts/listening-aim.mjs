import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const url=process.env.GAME_URL||'http://localhost:5183/';
// recall 轮换上轮质疑者，read 轮换每人的读牌时刻，viewer 检查玩家发言，duel 单独开双人桌，默认轮换三位电脑发言人。
const mode=process.argv[2]??'table';
assert.ok(['viewer','duel','table','survivor','read','recall'].includes(mode));
const samples=[], disparities=[];
const b=await chromium.launch({channel:'chrome'});
const errors=[];
/** 使用同一取景和光照档位，固定角色顺序，等待异步贴图真实可用。 */
async function inspect(){
 const p=await b.newPage({viewport:{width:1550,height:1050},deviceScaleFactor:1});
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(()=>{localStorage.setItem('liars-bar:quality','high');localStorage.setItem('liars-bar:voice-enabled','false')});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.goto(url+'?probe=1&turn=650000');
 // 轮换对手让每位角色在三座分别出现一次。保留不同角色的真实相对身高。
 await p.setViewportSize({width:1440,height:850});
 for(const group of [['rogue','fox','cat'],['raven','mage','boar']]){

  for(let i=0;i<3;i++){
   const opponents=mode==='duel'?[group[i]]:[...group.slice(i),...group.slice(0,i)];
   await p.evaluate(opponents=>{
    const s=window.__STORE__.getState();
    s.chooseCharacter(opponents.includes('fox')?'mage':'fox',opponents.length+1,{difficulty:'standard',opponents});
    window.__STORE__.setState({matchId:'cinema-baseline'});
   },opponents);
   await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null&&document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
   await p.waitForTimeout(1200);
   const actual=await p.evaluate(()=>window.__STORE__.getState().characters.slice(1).map(c=>c.id));
   assert.deepEqual(actual,opponents);
   if(mode==='recall'){
     // 同一座位先后由左右邻座质疑。用眼眶局部角度排除只转动头部的假阳性。
     const turns=await p.evaluate(async()=>{
       const {_roots}=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js')).name);
       const {scene,camera}=[..._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('OpponentStack-1'));
       const store=window.__STORE__, base=store.getState().game, movements=[];
       let seq=Math.max(0,store.getState().lastReactionSeq??0)+100;
       for(const seat of [1,2,3]){
         const actor=scene.getObjectByName('OpponentStack-'+seat).parent.children[0];
         const eyes=['Left','Right'].map(side=>actor.getObjectByName('EyeSocket'+side).getObjectByName('Cornea'));
         const turns=[];
         for(const offset of [1,3]){
           const challenger=(seat+offset)%4;
           const log=['challenge','reveal','shot'].map((kind,i)=>({kind,round:1,seat:i?seat:challenger,seq:seq++}));
           store.setState({game:{...base,round:2,turnSeat:seat,log},thinkingSeat:seat});
           // 眼球相对头骨的方向与世界视线分开测量，避免转头过量造成反向补偿被误判。
           const v=camera.position.clone(), target=v.clone(), dir=v.clone();
           const other=challenger?scene.getObjectByName('OpponentStack-'+challenger).parent.children[0].getObjectByName('EyeSocketLeft'):camera;
           const start=performance.now(), samples=[], angles=[];
           // 取抬眼后的短窗口，模拟对方打断回应，再给下一次独立起势留出时间。
           while(performance.now()-start<300){
             await new Promise(requestAnimationFrame);
             if(performance.now()-start>=150){
               samples.push((eyes[0].rotation.y+eyes[1].rotation.y)/2);
               other.getWorldPosition(target).sub(eyes[0].getWorldPosition(v)).normalize();
               eyes[0].getWorldDirection(dir).add(eyes[1].getWorldDirection(v)).normalize();
               angles.push([Math.atan2(dir.x,dir.z),Math.atan2(target.x,target.z)]);
             }
           }
           turns.push([samples.reduce((a,b)=>a+b,0)/samples.length,...angles[Math.floor(angles.length/2)]]);
           store.setState({game:base,thinkingSeat:null});
           await new Promise(r=>setTimeout(r,800));
         }
         movements.push(turns);
       }
       return movements;
     });
     turns.forEach(([left,right],idx)=>{
       console.log(opponents[idx],idx+1,left,right);
       // 每一侧的实际视线都要更靠近当前目标，角度跨越正负 π 时取短弧。
       const gap=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
       assert.ok(gap(left[1],left[2])<gap(left[1],right[2]) && gap(right[1],right[2])<gap(right[1],left[2]),'回应看向错误座位');
       samples.push(right[0]-left[0]);
     });
     continue;
   }
   const measurements=await p.evaluate(async mode=>{
     const {_roots}=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js')).name);
     const {scene,camera}=[..._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('SeatedActorBody'));
     const eyes=[];
     scene.traverse(m=>{if(m.name==='EyeSocketLeft')eyes.push(m)});
     const vec=camera.position.clone();
     // 固定玩家坐在零号位，从右到左依次为一、二、三号位。
     eyes.sort((a,b)=>b.getWorldPosition(vec).x-a.getWorldPosition(vec).x);
     // 左右眼中心的中点，避免因为瞳距引入固定偏差。
     const mid=e=>e.getWorldPosition(vec.clone()).lerp(e.parent.getObjectByName('EyeSocketRight').getWorldPosition(vec.clone()),.5);
     const seatX=eyes.map(e=>mid(e).x);
     const data=[];
     // 四人桌淘汰两席后保留原座位，分别模拟左右邻座和正对面成为唯一对手。
     const original=window.__STORE__.getState().game;
     for(const seat of mode==='survivor'?[-1,-2,-3]:mode==='table'||mode==='read'?[1,2,3]:[0]){
       // 直接换行动席位，避免电脑自动出牌与采样抢时序。
       const reading=mode==='read';
       if(reading){
         window.__STORE__.setState({game:{...original,turnSeat:seat},speakingSeat:null});
       }else if(seat<0){
         const players=original.players.map((player,k)=>k===0||k===-seat?player:{...player,alive:false,hand:[]});
         window.__STORE__.setState({game:{...original,players,turnSeat:0},speakingSeat:0});
       }else window.__STORE__.setState({speakingSeat:seat});
       await new Promise(r=>setTimeout(r,reading?530:1280));
       for(let i=0;i<eyes.length;i++){
         if((reading ? i!==seat-1 : i===seat-1) || (seat<0&&i!==-seat-1))continue;
         // 淘汰与重载会重建眼眶，按原座位的横坐标重新定位当前实例。
         let e=eyes[i];
         if(seat<0){
           const active=[];
           scene.traverse(m=>{if(m.name==='EyeSocketLeft')active.push(m)});
           e=active.find(m=>Math.abs(mid(m).x-seatX[i])<.55);
           if(!e)throw Error('幸存者眼眶未挂载 '+(-seat));
         }
         // 只用实际显示的牌，按距双眼的距离选择本座位持牌。
         let point;
         if(reading){
           const cards=[],center=mid(e);
           scene.traverseVisible(m=>{if(m.name==='OpponentHeldCard')cards.push(m.getWorldPosition(vec.clone()))});
           cards.sort((a,b)=>a.distanceToSquared(center)-b.distanceToSquared(center));
           point=cards[0];
           if(!point||point.distanceTo(center)>1.3)throw Error('缺少当前角色手牌 '+seat);
         }else point=seat<=0?camera.getWorldPosition(vec.clone()):mid(eyes[seat-1]);
         // 分眼测量目标夹角与角膜实际夹角，避免平均视线正确掩盖平行凝视。
         const right=e.parent.getObjectByName('EyeSocketRight');
         const baseline=right.getWorldPosition(vec.clone()).sub(e.getWorldPosition(vec.clone()));
         // 按瞳距归一化，防止小猫举牌时又把牌贴到鼻尖。
         const readDistance=reading?point.distanceTo(mid(e))/baseline.length():0;
         baseline.normalize();
         const project=v=>Math.asin(Math.max(-1,Math.min(1,v.dot(baseline))));
         const expected=socket=>project(point.clone().sub(socket.getWorldPosition(vec.clone())).normalize());
         const actual=socket=>project(socket.getObjectByName('Cornea').getWorldDirection(vec.clone()));
         const disparity=(expected(e)-expected(right)-actual(e)+actual(right))*180/Math.PI;
         const target=point.sub(mid(e)).normalize();
         const dir=e.getObjectByName('Cornea').getWorldDirection(vec.clone()).lerp(e.parent.getObjectByName('EyeSocketRight').getObjectByName('Cornea').getWorldDirection(vec.clone()),.5).normalize();
         // 用世界坐标测量转向，包含躯干、头骨和角膜的全部旋转。
         const yaw=v=>Math.atan2(v.x,v.z);
         const diff=yaw(dir)-yaw(target);
         data.push([i,seat,Math.round(Math.atan2(Math.sin(diff),Math.cos(diff))*57.3),Math.round((Math.asin(dir.y)-Math.asin(target.y))*57.3),disparity,readDistance]);
       }
     }
     return data;
   },mode);
   for(const [i,seat,y,pitch,disparity,readDistance] of measurements){
     if(mode==='read'&&opponents[i]==='cat'){
       assert.ok(readDistance>1.12,'小猫读牌过近，牌心距离为瞳距的 '+readDistance+' 倍');
       assert.ok(Math.abs(disparity)<25,'小猫两眼未朝手牌会聚');
     }
     disparities.push(Math.abs(disparity));
     samples.push(Math.hypot(y,pitch));
     console.log(opponents[i],i+1,seat,y,pitch,disparity.toFixed(2));
   }
  }
 }
 assert.deepEqual(errors,[]);
 // 两次眼球转动需要能分辨出不同的质疑方向，允许头部已经对齐其中一侧。
 if(mode==='recall'){
   assert.equal(samples.length,18);
   assert.ok(samples.every(delta=>delta>.06),'质疑者换边后眼球未区分方向');
   return;
 }
 assert.equal(samples.length,mode==='table'?36:mode==='duel'?6:18);
 const mean=samples.reduce((sum,error)=>sum+error,0)/samples.length;
 const separation=disparities.reduce((a,b)=>a+b,0)/disparities.length;
 console.log('双眼夹角平均误差',separation);
 // 平均视线合格也可能两眼平行。读牌限制内转幅度，远处对话则要求更精确的双眼落点。
 if(mode==='read')assert.ok(separation<10,'近距读牌未形成有效的双眼会聚');
 if(mode==='table')assert.ok(separation<3,'跨座对白双眼方向不一致');
 console.log('平均角度偏差',mean,'最大偏差',Math.max(...samples));
 // 近处手牌受帽檐、喙长和低头幅度限制，单独检查平均与最差座位。
 if(mode==='read')assert.ok(Math.max(...samples)<26,'单座读牌偏差过大');
 assert.ok(mean<(mode==='read'?12:4),'平均视线偏差过大');
}
try{await inspect()}finally{await b.close()}
