import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [base='http://localhost:5183/',out='/tmp/tavern-cinema/cup-clearance',rounds='3']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const errors=[],report=[];
// 早出牌复现放平手牌但杯子尚未离桌的交接时机。
const early=process.env.PICKUP_EARLY==='1';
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
  await page.waitForTimeout(650);
  await page.evaluate(()=>{window.initial=window.__STORE__.getState().game});
  for(const count of [1,3])for(const seat of [1,2,3]){
   // 每次恢复真实手牌，等待前一动作完全交回骨架后重新举杯。
   await page.evaluate(()=>window.__STORE__.setState({game:window.initial,toastNight:false}));
   await page.waitForTimeout(550);
   await page.evaluate(()=>window.__STORE__.setState({toastNight:true}));
   if(early && ids[seat-1]!=='fox'){
    await page.waitForFunction(seat=>{
      const actor=window.scene.getObjectByName('OpponentStack-'+seat).parent.children[0];
      return actor.getObjectByName('CardRelease').userData.parkCard===1 && actor.getObjectByName('AmberAle').parent.position.y<.801;
    },seat,{timeout:4000});
   }else await page.waitForFunction(seat=>window.scene.getObjectByName('OpponentStack-'+seat).parent.children[0].getObjectByName('AmberAle').parent.position.y>1.01,seat,{timeout:4500});
   const result=await page.evaluate(async({seat,count})=>{
    const T=await import('/node_modules/.vite/deps/three.js');
    const {CARD_W,CARD_T,CARD_D,tableCardSlot}=await import('/src/three/constants.ts');
    const {scene,initial:game,__STORE__:store}=window;
    const cup=scene.getObjectByName('OpponentStack-'+seat).parent.children[0].getObjectByName('AmberAle').parent;
    // 只检测实体杯身、杯柄与杯箍，排除酒液贴面及图片加载占位。
    const meshes=[];
    cup.getObjectByName('tankard-trial.glb').traverseVisible(m=>{
     if(m.isMesh)meshes.push(m);
    });
    const faces=meshes.reduce((n,m)=>n+(m.geometry.index??m.geometry.attributes.position).count/3,0);
    if(faces<100)throw Error('酒杯实体未加载 '+faces);
    const hand=game.players[seat].hand;
    const players=game.players.map((p,i)=>i===seat?{...p,hand:hand.slice(count)}:p);
    const pendingPlay={seat,cards:hand.slice(0,count),claimCount:count,claimedRank:game.targetRank};
    const box=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(CARD_W,CARD_T,CARD_D));
    const tri=new T.Triangle(),matrix=new T.Matrix4(),bounds=new T.Box3();
    /** 把三角面变换到牌的局部空间，覆盖角、边和整张牌面。 */
    function intersects(card){
     for(const mesh of meshes){
      const g=mesh.geometry,attr=g.attributes.position;
      matrix.copy(card.matrixWorld).invert().multiply(mesh.matrixWorld);
      if(!g.boundingBox)g.computeBoundingBox();
      if(!bounds.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(box))continue;
      const idx=g.index;
      for(let j=0;j<(idx??attr).count;j+=3){
       tri.a.fromBufferAttribute(attr,idx?idx.getX(j):j).applyMatrix4(matrix);
       tri.b.fromBufferAttribute(attr,idx?idx.getX(j+1):j+1).applyMatrix4(matrix);
       tri.c.fromBufferAttribute(attr,idx?idx.getX(j+2):j+2).applyMatrix4(matrix);
       if(box.intersectsTriangle(tri))return true;
      }
     }
     return false;
    }
    let frames=0,landed=0,missing=0;
    // 在酒杯松开至掌心接牌期间，测量模型真实夹点离牌盒最近的距离。
    const grip=cup.parent.getObjectByName('GripFrame');
    const palm=cup.parent.getObjectByName('CardRelease');
    const local=new T.Vector3();
    let pickupFrames=0,maxGap=0;
    // 预先索引腕骨及指骨影响的三角形，避免取牌时遍历整个模型。
    const actor=cup.parent,wrist=grip.parent.parent;
    let maxSkinGapMm=0,centerCuts=0,outerContacts=0;
    const handSet = new Set(), skin = [];
    wrist.traverse(node => {
      handSet.add(node);
    });
    actor.traverseVisible(node => {
      if (!node.isSkinnedMesh) return;
      const { skinIndex, skinWeight } = node.geometry.attributes;
      const idx = node.geometry.index?.array;
      const flags = node.skeleton.bones.map(b => handSet.has(b));
      const marked = new Uint8Array(skinIndex.count);
      for (let i = 0; i < marked.length; i++) {
        for (let j = 0; j < 4; j++) {
          if (flags[skinIndex.getComponent(i, j)] && skinWeight.getComponent(i, j) > 0) marked[i] = 1;
        }
      }
      // 压缩成局部索引，避免逐帧重复计算整身数十万顶点。
      const vertices = new Map(), faces = [];
      for (let i = 0; i < (idx?.length ?? marked.length); i += 3) {
        const a = idx?.[i] ?? i, b = idx?.[i+1] ?? i+1, c = idx?.[i+2] ?? i+2;
        if (!marked[a] && !marked[b] && !marked[c]) continue;
        for (const key of [a,b,c]) {
          if (!vertices.has(key)) vertices.set(key, vertices.size);
          faces.push(vertices.get(key));
        }
      }
      if (vertices.size) skin.push({ node, keys: [...vertices.keys()], faces, world: Array.from(vertices, () => new T.Vector3()) });
    });
    // 分开统计切穿中面与接触外层，牌厚随叠放数量变化。
    const center=box.clone().expandByVector(new T.Vector3(-.0002,-CARD_T/2+.000005,-.0002));
    const paper=center.clone().expandByVector(new T.Vector3(0,count*CARD_T/2-.000205,0));
    const start=performance.now();
    store.setState({game:{...game,turnSeat:(seat+1)%4,players,pendingPlay}});
    const hits=[];
    while(performance.now()-start<3500&&landed<5){
     await new Promise(requestAnimationFrame);
     const cards=scene.getObjectsByProperty('name','OpponentPlayedCard').filter(c=>c.visible);
     if(cards.length!==count){if(frames)missing++;continue;}
     frames++;
     const park=palm.userData.parkCard??0;
     if(park>0&&park<.99){
      // 用变形后的真实手部测距，蹄缘承重时掌心挂点会离开牌面。
      const inv=cards[Math.floor(count/2)].matrixWorld.clone().invert();
      let dist=Infinity;
      for(const {node,keys,faces,world} of skin){
       matrix.multiplyMatrices(inv,node.matrixWorld);
       for(let i=0;i<keys.length;i++){
        const v=node.getVertexPosition(keys[i],world[i]).applyMatrix4(matrix);
        dist=Math.min(dist,box.distanceToPoint(v));
       }
       for(let j=0;j<faces.length;j+=3){
        tri.set(world[faces[j]],world[faces[j+1]],world[faces[j+2]]);
        if(paper.intersectsTriangle(tri))outerContacts++;
        if(center.intersectsTriangle(tri))centerCuts++;
       }
      }
      maxSkinGapMm=Math.max(maxSkinGapMm,dist*63/CARD_W);
      const card=cards[Math.floor(cards.length/2)];
      card.worldToLocal(grip.getWorldPosition(local));
      maxGap=Math.max(maxGap,box.distanceToPoint(local));
      pickupFrames++;
     }
     cards.forEach((card,i)=>{if(intersects(card))hits.push([i,Math.round(performance.now()-start)])});
     landed=cards.every((c,i)=>c.position.distanceTo(new T.Vector3(...tableCardSlot(i,count)))<.005)?landed+1:0;
    }
    return {seat,count,faces,frames,landed,hits,missing,pickupFrames,maxGap,maxSkinGapMm,centerCuts,outerContacts,home:cup.position.y};
   },{seat,count});
   const row={role:ids[seat-1],...result};
   report.push(row);console.log(JSON.stringify(row));
   writeFileSync(out+'/results.json',JSON.stringify(report));
   assert.ok(row.frames>10&&row.landed===5&&!row.missing&&Math.abs(row.home-.8)<.001,'未跟踪至落桌');
  }
 }finally{await page.close()}
}
try{
 for(let i=0;i<Number(rounds);i++)for(const trio of [['raven','rogue','fox'],['mage','cat','boar']])await test([...trio.slice(i),...trio.slice(0,i)]);
 assert.deepEqual(errors,[]);
 // 狐狸用另一只爪举杯，持牌侧全程不需要从牌摞重新取牌。
 for(const row of report)if(row.role!=='fox')assert.ok(row.pickupFrames>=3&&(row.role==='boar'||row.maxGap<.04)&&row.centerCuts===0&&row.maxSkinGapMm<10,JSON.stringify(row));
 assert.ok(report.every(r=>!r.hits.length),'杯体与牌相交');
}finally{await browser.close()}
