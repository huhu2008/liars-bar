// 仅在本次 Playwright 页面内替换座位模型，退出时不改动游戏和存档。
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const out=resolve(process.argv[3]||'/tmp/tavern-cinema');
await mkdir(out,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1540,height:860}});
 page.on('console',msg=>{if(msg.text().startsWith('落牌检查'))console.log(msg.text())});
 page.on('pageerror',err=>console.error(err.message));
 await page.route('**/review.glb',route=>route.fulfill({path:resolve(process.argv[2]),contentType:'model/gltf-binary'}));
 await page.goto(process.env.BASE||'http://localhost:5198/?turn=600000');
 await page.getByRole('button',{name:/入座/}).first().click({timeout:15000});
 await page.waitForFunction(()=>window.__STORE__?.getState().game?.players.length===4);
 // 三个位置同时使用浪人，保留实际机位、座椅、酒杯和灯光。
 await page.evaluate(async()=>{
  const {CHARACTERS}=await import('/src/data/characters.ts');
  const actor=CHARACTERS.find(c=>c.species==='rogue'),st=window.__STORE__,{game,characters}=st.getState();
  const players=game.players.map((p,i)=>i?{...p,name:actor.name}:p);
  st.setState({game:{...game,players,turnSeat:0,pendingPlay:null},characters:[characters[0],actor,actor,actor],thinkingSeat:null,speakingSeat:null,shotSeat:null});
 });
 const ready=async()=>{
  const urls=performance.getEntriesByType('resource').map(r=>r.name);
  const fiber=urls.find(u=>u.includes('/@react-three_fiber.js'));
  if(!fiber)return false;
  const {_roots}=await import(fiber);
  for(const {store} of _roots.values()){
   const root=store.getState(),bodies=root.scene.getObjectsByProperty('name','SeatedActorBody');
   if(bodies.length===3&&bodies.every(b=>b.getObjectByName('CardRelease'))){
    window.review={root,bodies,urls};return true;
   }
  }
  return false;
 };
 // 在主页面查询渲染树，防止隔离环境中的对象引用丢失。
 const deadline=Date.now()+45000;
 while(!await page.evaluate(ready)){if(Date.now()>deadline)throw Error('座位未就绪');await page.waitForTimeout(150)}
 await page.waitForTimeout(1400);
 // 固定游戏开局镜头，避免自动跟随改变比较视角。
 await page.evaluate(()=>{
  const {root}=window.review;
  root.setFrameloop('never');
  window.review.camera=root.camera.clone();
  window.review.snap=()=>{
   root.gl.render(root.scene,window.review.camera);
   return root.gl.domElement.toDataURL('image/jpeg',.95).split(',')[1]
  };
 });
 await writeFile(out+'/table-before.jpg',Buffer.from(await page.evaluate(()=>window.review.snap()),'base64'));
 console.log(await page.evaluate(async()=>{
  const {root,bodies,urls}=window.review;
  // 复用同一 Vite 实例中的 Three，避免跨版本复制骨骼。
  const T=await import(urls.find(u=>u.includes('/three.js?')));
  const {clone}=await import(urls.find(u=>u.includes('SkeletonUtils')));
  const {GLTFLoader}=await import(urls.find(u=>u.includes('GLTFLoader')) || '/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const asset=await new GLTFLoader().loadAsync('/review.glb');
  window.review.mixers=bodies.map(body=>{
   body.visible=false;
   // 只按游戏的椅面定位，灯光、比例和动画直接取自 GLB。
   const model=clone(asset.scene);
   const anchor=model.getObjectByName('SeatContact').getWorldPosition(new T.Vector3());
   model.position.set(-anchor.x,.005+.433*1.15-anchor.y,-.32-anchor.z);
   body.parent.add(model);
   const mixer=new T.AnimationMixer(model);
   mixer.clipAction(asset.animations.find(a=>a.name==='idle')).play();
   return mixer;
  });
  window.review.asset=asset;window.review.T=T;
  root.invalidate();
  return bodies.map(b=>b.parent.position.toArray());
 }));
 // 以确定的时间采样，便于不同版本逐座对照。
 for(const [label,t] of [['idle',1.48],['play',.92],['land',1.52]]){
  const frame=await page.evaluate(({label,t})=>{
   const {mixers,asset,root}=window.review;
   for(const mixer of mixers){
    mixer.stopAllAction();mixer.clipAction(asset.animations.find(a=>a.name===(label==='idle'?'idle':'play'))).play();mixer.setTime(t);
    const model=mixer.getRoot();
    if(label==='land'){
     const {T}=window.review,card=model.getObjectByName('ReleasedCard');
     const point=card.getWorldPosition(new T.Vector3());
     if(Math.abs(point.y-.73015)>.0001)throw Error('落牌高度错误 '+point.y);
     const ray=new T.Raycaster(new T.Vector3(point.x,.77,point.z),new T.Vector3(0,-1,0),0,.09);
     const surfaces=[];root.scene.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh)surfaces.push(o)});
     const hit=ray.intersectObjects(surfaces,false).find(h=>h.object!==card&&h.object.isMesh&&h.object.visible);
     console.log('落牌检查',point.toArray().join(','),hit?.object.name,hit?.point.y);
    }
   }
   // 样板已带持牌和离手动画，只在本次采样中关闭旧模型的外接手牌。
   for(const name of ['OpponentHeldCard','OpponentPlayedCard']){
    for(const obj of root.scene.getObjectsByProperty('name',name))obj.visible=false;
   }
   return window.review.snap();
  },{label,t});
  await page.waitForTimeout(500);
  await writeFile(out+'/table-'+label+'.jpg',Buffer.from(frame,'base64'));
 }
}finally{await browser.close()}
