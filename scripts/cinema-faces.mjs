import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const [base='http://localhost:5183/',out='/tmp/tavern-cinema/faces',...requested]=process.argv.slice(2);
const roles=requested.length?requested:['fox','rogue','raven','mage','boar','cat'];
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
mkdirSync(out,{recursive:true});

/** 使用实际双人桌、原声队列及角色动画。仅取证视角靠近对面角色，游戏镜头和动作不写回。 */
async function capture(id){
 // 触屏模式实际启用精简发束和较低的面数，用相同取景比较口型。
 const page=await browser.newPage({viewport:{width:960,height:720},hasTouch:process.env.FACE_TOUCH==='1'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
 try{
  await page.routeWebSocket(/.*/,()=>{});
  await page.addInitScript(()=>{
   localStorage.setItem('liars-bar:quality','high');
   localStorage.setItem('liars-bar:tempo','quick');
   performance.setResourceTimingBufferSize(8000);
  });
  await page.goto(new URL('?probe=1&turn=650000',base).href);
  await page.waitForFunction(()=>window.__STORE__);
  await page.mouse.click(3,3);
  await page.evaluate(id=>window.__STORE__.getState().chooseCharacter(id==='fox'?'mage':'fox',2,{opponents:[id],difficulty:'standard'}),id);
  await page.waitForFunction(()=>window.__STORE__.getState().deadline!==null&&document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
  await page.waitForFunction(async()=>{
   const f=performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js'));
   if(!f||window.__STORE__.getState().deadline===null)return false;
   const {_roots}=await import(f.name);
   for(const {store} of _roots.values()){
    const state=store.getState();
    if(state.scene.getObjectByName('SeatedActorBody')?.getObjectByName('EyeSocketRight')){
     return true;
    }
   }
   return false;
  });
  await page.waitForTimeout(1150);
  const {movie,report}=await page.evaluate(async ({id,farewell,yaw})=>{
   // 读取同一 Vite 模块实例，避免热更新版本差异造成语音和骨架使用两个时钟。
   const live=path=>import(performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname===path)?.name??path);
   const {voice}=await live('/src/audio/voice.ts');
   const {seatOutput}=await live('/src/audio/seatAudio.ts');
   const {effectContext}=await live('/src/audio/sfx.ts');
   const {pairBook}=await live('/src/pairs.ts');
   // 遗言走角色本人的录音，并保留完整退场姿势。
   const {CHARACTERS,pickLineCue}=await live('/src/data/characters.ts');
   const hero=CHARACTERS.find(c=>c.id===id);
   const cue=farewell?pickLineCue(hero,'bang'):null;
   const line=cue?{name:hero.name,text:cue.text,src:cue.audio}:pairBook.flatMap(p=>p.chapters.flatMap(c=>c.lines)).filter(l=>l.actor===id).sort((a,b)=>b.text.length-a.text.length)[0];
   const {_roots}=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js')).name);
   const {gl,scene,camera}=[..._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('SeatedActorBody'));
   const actor=scene.getObjectByName('SeatedActorBody');
   // 近景与轻量模型各保留一组随头转动的专用卷发，禁止叠加通用短毛。
   const rings=id==='rogue'?['Left','Right'].map(side=>actor.getObjectByName('RogueHoop'+side)):[];
   const mounts=rings.map(ring=>ring.position.clone());
   let swingMin=Infinity,swingMax=-Infinity,tipLag=0;
   const curlsMesh=actor.getObjectByName('RogueCurls');
   if(id==='rogue'){
    // 原右耳金环与脸部网格相连，仅检查活动索引，缓存顶点无需删除。
    let trimmed=false;
    actor.traverse(node=>{
      if(node.material?.name!=='rogue-reference-detail'||!node.geometry.userData.trimmedHoop)return;
      const {index,attributes:{position:p}}=node.geometry;
      for(const i of index.array){
        if(p.getY(i)<.67||p.getY(i)>.69||p.getX(i)<.099||p.getX(i)>.134)continue;
        const z=p.getZ(i)+.62;
        if(z>.05&&z<.098)throw Error('右耳旧金环仍在渲染');
      }
      trimmed=true;
    });
    if(!trimmed)throw Error('右耳模型没有通过拓扑检查');
    const curls=actor.getObjectsByProperty('name','RogueCurls');
    if(curls.length!==1||curls[0].parent?.name!=='SeatedHeadPivot'||actor.getObjectByName('CostumeTufts'))
      throw Error('浪人卷发重复、挂点异常或仍在生成通用毛束');
   }
   const left=actor.getObjectByName('EyeSocketLeft'),right=actor.getObjectByName('EyeSocketRight');
   const lid=left.getObjectByName('Eyelids'),iris=left.getObjectByName('Cornea'),bill=actor.getObjectByName('RavenLowerBill');
   let u;
   actor.traverse(m=>{if(m.material&&gl.properties.get(m.material)?.uniforms?.browLift)u=gl.properties.get(m.material).uniforms});
   if(!u)throw Error('面部驱动未挂载 '+id);
   const a=left.getWorldPosition(camera.position.clone()),b=right.getWorldPosition(camera.position.clone());
   const gap=a.distanceTo(b),target=a.clone().lerp(b,.5);
   target.y-=gap*.29;
   const cam=camera.clone();
   cam.fov=20;cam.updateProjectionMatrix();
   const zoom={raven:19,cat:10,rogue:13,mage:16,fox:13,boar:14}[id];
   cam.position.copy(target).addScaledVector(camera.position.clone().sub(target).normalize(),gap*zoom);
   // 绕眼位转动验收镜头，单独观察唇边和牙弓遮挡，不改变对手朝向。
   if(yaw)cam.position.sub(target).applyAxisAngle(a.clone().set(0,1,0),yaw).add(target);
   cam.lookAt(target);
   // 眼窝随头骨转动，直接测其世界姿态，避免将眼珠扫视误算为甩头。
   const headTurn=cam.quaternion.clone(),lastTurn=headTurn.clone();
   let endedAt=Infinity,tailFrames=0,tailStep=0;
   const initialEye=left.getWorldQuaternion(cam.quaternion.clone()).invert();
   const ctx=effectContext();await ctx.resume();
   const audio=ctx.createMediaStreamDestination(),bus=seatOutput(ctx,1);
   bus.connect(audio);
   const stream=gl.domElement.captureStream(30);stream.addTrack(audio.stream.getAudioTracks()[0]);
   const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:5000000});
   // 同帧比较两眼局部转角，避免只验证左眼而遗漏单侧卡住。
   const otherIris=right.getObjectByName('Cornea');
   const chunks=[],rows=[];
   rec.ondataavailable=e=>chunks.push(e.data);
   const stopped=new Promise(resolve=>rec.onstop=resolve);
   const start=performance.now(),render=gl.render;
   // 角色的口腔只在张嘴时参与绘制，检查实际渲染帧的可见性与舌面驱动。
   const species=id[0].toUpperCase()+id.slice(1), human=id==='rogue'||id==='mage';
   const mouth=actor.getObjectByName(species+'Mouth'),tongue=mouth?.getObjectByName(human?'Tongue':species+'Tongue');
   const teeth=mouth?.getObjectByName(human?'UpperTeeth':id==='fox'?'FoxTeeth':'BoarIncisors'),anchor=teeth?.position.clone();
   // 确认上髭和颌下短须分区有效，逐帧核实须根与面部使用同一组口型信号。
   const floor=bill?.getObjectByName('RavenOralFloor');
   // 领结和镶座必须共享绑定空间，避免说话和侧头时各自漂移。
   const bow=actor.getObjectByName('RavenCravatBow');
   let setting;
   if(id==='raven'){
    actor.traverse(node=>{if(node.material?.name==='cravat_setting')setting=node});
    if(!bow||!setting||bow.skeleton!==setting.skeleton||!bow.bindMatrix.equals(setting.bindMatrix))
      throw Error('领结与胸针的蒙皮不匹配');
   }
   const beard=actor.getObjectByName('MageCombedLocks');
   const arc=beard?.geometry.attributes.moustacheArc;
   const strandVertices=arc?.count??0;
   if(id==='mage'&&(!arc||arc.count!==beard.geometry.attributes.position.count||
      !arc.array.some(t=>t<0)||!arc.array.some(t=>t>.45&&t<.55)))throw Error('上髭弧长分区缺失');
   let mouthFrames=0,mouthErrors=0,tipMin=0,tipMax=0;
   let peak=0,peakAt=0;
   voice.stop();voice.setEnabled(true);voice.setSpeed(1);
   // 读取当帧真实 GPU 控制量，检查眼珠、眼皮、眉峰、左右嘴角和下颌。
   gl.render=function(s,c){
    if(s!==scene||c!==camera)return render.call(gl,s,c);
    render.call(gl,s,cam);
    // 逐帧区分耳环自身的摆动与头部的整体旋转，耳钉必须固定。
    if(id==='rogue'){
      // 直接读取渲染器使用的控制量。发根权重须为零，长卷尾保留有限的滞后。
      const locks=gl.properties.get(curlsMesh.material).uniforms;
      const drag=locks.lockDrag.value,tip=locks.tipDrag.value;
      const attrs=curlsMesh.geometry.attributes;
      if(attrs.curl.getX(0)!==0||attrs.fiber.count!==attrs.position.count)throw Error('发根权重或发流切线异常');
      tipLag=Math.max(tipLag,Math.hypot(drag.x-tip.x,drag.y-tip.y));
      const studs=actor.getObjectByName('RogueFixedStuds');
      if(!studs||rings.some((ring,i)=>ring.parent!==studs.parent||!ring.position.equals(mounts[i])||
        Math.abs(ring.rotation.x)>.46||Math.abs(ring.rotation.z)>.26))throw Error('耳环脱离挂点或摆幅越界');
      const swing=rings[0].rotation.x-rings[1].rotation.x;
      swingMin=Math.min(swingMin,swing);
      swingMax=Math.max(swingMax,swing);
    }
    const signal=voice.sampleSpeech(id);
    const jaw=bill?bill.rotation.x:u.articulation.value.x;
    // 口腔沿用下喙转轴，舌尖预备量受到实际开度限制，停顿时不能悬在喙外。
    if(id==='raven'){
      if(!bow.matrixWorld.equals(setting.matrixWorld))mouthErrors++;
      const spread=jaw/.158;
      const [height,curl]=floor?.morphTargetInfluences??[];
      if(!floor||floor.parent!==bill||floor.visible!==(spread>.035)||
        !Number.isFinite(height+curl)||Math.abs(height-spread)>.00001||curl<0||curl>spread+.00001)mouthErrors++;
      if(floor?.visible){
        mouthFrames++;
        tipMax=Math.max(tipMax,curl);
      }
    }
    if(id==='mage'){
      const hair=gl.properties.get(beard.material).uniforms;
      if(hair?.articulation.value!==u.articulation.value||hair?.lipShape.value!==u.lipShape.value)mouthErrors++;
    }
    // 两位人类角色使用各自的头骨，舌尖随下颌移动，上颌相对头部固定。
    if(human){
      if(mouth?.visible!==(jaw>.0016)||!teeth||!anchor.equals(teeth.position)||!tongue||
        Math.abs(tongue.position.y-(-.0058-.71*jaw))>.00001||
        Math.abs(tongue.position.z-(-.009-.025*u.lipShape.value.x))>.00001)mouthErrors++;
      if(mouth?.visible)mouthFrames++;
    }
    // 狐狸的牙弓固定，舌尖在圆唇时后收，停顿时口腔不得外露。
    if(id==='fox'){
     if(mouth?.visible!==(jaw>.0015)||!teeth||!anchor.equals(teeth.position)||!tongue||
       Math.abs(tongue.position.y-(.636-.71*jaw))>.00001||
       Math.abs(tongue.position.z-(.402-.024*u.lipShape.value.x))>.00001)mouthErrors++;
     if(mouth?.visible)mouthFrames++;
    }
    // 野猪上齿固定，舌面随下颌下降，停顿时也检查归位。
    if(id==='boar'){
     if(mouth?.visible!==(jaw>.001)||!teeth||!anchor.equals(teeth.position)||!tongue||
       Math.abs(tongue.position.y-(.684-.83*jaw))>.00001||
       Math.abs(tongue.position.z-(.17-.03*u.lipShape.value.x))>.00001)mouthErrors++;
     if(mouth?.visible)mouthFrames++;
    }
    if(id==='cat'){
     if(mouth?.visible!==(jaw>.001))mouthErrors++;
     if(mouth?.visible){
      mouthFrames++;
      // 检查真实骨链、舌根同步及舌尖局部转角，避免只测到父节点运动。
      const [base,tip]=tongue?.skeleton?.bones??[];
      if(!base||!tip||tip.parent!==base||Math.abs(base.rotation.x-jaw*10)>.00001)mouthErrors++;
      else{
       tipMin=Math.min(tipMin,tip.rotation.x);
       tipMax=Math.max(tipMax,tip.rotation.x);
      }
     }
    }
    left.getWorldQuaternion(headTurn).normalize();
    const sinceEnd=performance.now()-endedAt;
    if(sinceEnd>=0 && sinceEnd<=700){
      tailFrames++;
      tailStep=Math.max(tailStep,headTurn.angleTo(lastTurn)*180/Math.PI);
    }
    lastTurn.copy(headTurn);
    rows.push([(performance.now()-start)/1000,signal?.open??null,jaw,iris.rotation.y,lid.material.uniforms.beat.value.x,u.browLift.value.x,u.lipPull.value.y,
      iris.rotation.x,Math.hypot(iris.rotation.x-otherIris.rotation.x,iris.rotation.y-otherIris.rotation.y),u.lipShape.value.x,signal?.prepare??0,
      // 记录双眉、颧肌和预读重音，区分口型同步与整句表演的时序。
      u.browLift.value.y,u.cheekLift.value.y,signal?.emphasis??null]);
    if(jaw>peak){peak=jaw;peakAt=rows.at(-1)[0]}
   };
   try{
    if(farewell){
      const game=structuredClone(window.__STORE__.getState().game);
      game.lastReveal={playSeat:1,challengerSeat:0,cards:game.players[1].hand.slice(0,1),truthful:false,punishedSeat:1,died:true,chamber:0,bullets:1};
      game.phase='round_end';game.players[1].alive=false;
      window.__STORE__.setState({game,handHidden:true});
      await new Promise(resolve=>setTimeout(resolve,1700));
      // 验收镜头随倒下后的眼位和头部朝向重新取景，避免下颌被画面裁掉。
      const turn=left.getWorldQuaternion(cam.quaternion.clone()).multiply(initialEye);
      const direction=cam.position.clone().sub(target).applyQuaternion(turn);
      left.getWorldPosition(a);right.getWorldPosition(b);
      target.copy(a).lerp(b,.5).add(a.set(0,-gap*.54,0).applyQuaternion(turn));
      cam.position.copy(target).add(direction);
      // 保持在桌面之上，避免低头时镜头穿到桌板下方。
      cam.position.y=Math.max(cam.position.y,.86,target.y-.24*gap);
      cam.lookAt(target);
    }
    rec.start();
    await new Promise(resolve=>setTimeout(resolve,500));
    await voice.speakAudio(line.text,{name:line.name},line.src,{seat:1,
     onStart:()=>window.__STORE__.setState({speakingSeat:1}),
     onEnd:()=>{endedAt=performance.now();window.__STORE__.setState({speakingSeat:null})}});
    // 让嘴角恢复，并等待一次真正的眨眼出现，最长观察十秒。
    const end=performance.now()+900;
    while(performance.now()<end||(!rows.some(r=>r[4]>.94)&&performance.now()-start<10000))await new Promise(resolve=>setTimeout(resolve,100));
   }finally{
    gl.render=render;rec.stop();await stopped;bus.disconnect(audio);stream.getTracks().forEach(t=>t.stop());
   }
   // 同帧切换眼球可见性，睁眼作为阳性对照，闭眼时必须遮住眼白和角膜高光。
   const occlusion=[];
   {
    const sockets=[left,right].map(socket=>({
     eye:socket.getObjectByName('Cornea'),beat:socket.getObjectByName('Eyelids').material.uniforms.beat.value,
    }));
    const original=sockets.map(({eye,beat})=>[eye.visible,beat.x]);
    const closure=u.eyeClosure.value.clone(),ctx2d=document.createElement('canvas').getContext('2d');
    ctx2d.canvas.width=480;ctx2d.canvas.height=360;
    // 每次读回前重绘同一姿势，避免交换缓冲和随机眨眼干扰对照。
    function pixels(visible){
     for(const {eye} of sockets)eye.visible=visible;
     render.call(gl,scene,cam);
     ctx2d.drawImage(gl.domElement,0,0,480,360);
     return ctx2d.getImageData(0,0,480,360).data;
    }
    try{
     for(const t of [0,...(['rogue','raven','boar','cat','mage'].includes(id)?[.95]:[]),1]){
      for(const {beat} of sockets)beat.x=t;
      u.eyeClosure.value.set(t,t);
      const before=pixels(true),after=pixels(false);
      let changed=0;
      for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])>15)changed++;
      occlusion.push(changed);
     }
    }finally{
     u.eyeClosure.value.copy(closure);
     sockets.forEach(({eye,beat},i)=>{[eye.visible,beat.x]=original[i]});
    }
   }
   const movie=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
   const range=index=>Math.max(...rows.map(r=>r[index]))-Math.min(...rows.map(r=>r[index]));
   return {movie,report:{id,tailFrames,tailStep,tipLag,hoopRange:rings.length?swingMax-swingMin:0,occlusion,strandVertices,mouthFrames,mouthErrors,tipRange:tipMax-tipMin,peakAt,line:line.text,frames:rows.length,voice:rows.filter(r=>r[1]!==null).length,peak,
    rest:rows.at(-1)?.[2],rounding:range(9),preview:range(10),lipRest:Math.abs(rows.at(-1)[9]),yaw:range(3),pitch:range(7),disparity:Math.max(...rows.map(r=>r[8])),blink:Math.max(...rows.map(r=>r[4])),brow:range(5),smile:range(6),samples:rows}};
  },{id,yaw:Number(process.env.FACE_YAW??0),farewell:process.env.FACE_FAREWELL==='1'});
  const file=out+'/'+id;
  writeFileSync(file+'.json',JSON.stringify(report));
  writeFileSync(file+'.webm',Buffer.from(movie.split(',')[1],'base64'));

  // 确认录屏中的实际声道与画面均可解码，不用离线重新拼接台词。
  execFileSync('ffmpeg',['-loglevel','error','-y','-i',file+'.webm','-map','0:v:0','-map','0:a:0','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',file+'.mp4']);
  // 从最终录像取最强发音和眼睑闭合两帧，避免读到交换缓冲后的空画布。
  const {samples,...stats}=report;
  // 对照每个有配音的实际渲染帧，不能只检查是否曾张嘴。
  const voiced=samples.filter(r=>r[1]!==null);
  const mean=i=>voiced.reduce((a,r)=>a+r[i],0)/voiced.length;
  const x=mean(1),y=mean(2);
  let xx=0,yy=0,xy=0;
  for(const row of voiced){
   const a=row[1]-x,b=row[2]-y;
   xx+=a*a;yy+=b*b;xy+=a*b;
  }
  stats.correlation=xy/Math.sqrt(xx*yy);
  assert.ok(stats.correlation>.80,'语音开合曲线和实际口型不同步');
  // 收音后至少有完整的采样段，连续两帧不可出现大角度跳变。
  assert.ok(report.tailFrames>=5 && report.tailStep<8,id+' 收音后头部跳变 '+report.tailStep);
  if(process.env.FACE_FAREWELL==='1'){
    // 已退场时不再做眼动及笑容测试，改为验证整句闭眼和收音后归位。
    assert.deepEqual(errors,[]);
    assert.ok(voiced.length>8&&voiced.every(r=>r[4]>.99),'遗言期间重新睁眼');
    assert.ok(stats.peak>.001&&stats.rest<.0001&&stats.lipRest<.001&&stats.mouthErrors===0,'遗言收音或口腔不同步');
    console.log(id,stats.frames,stats.correlation,stats.peak,stats.rest);
    return;
  }
  const blinkAt=samples.reduce((best,row)=>row[4]>best[4]?row:best)[0];
  for(const [at,postfix] of [[report.peakAt,''],[blinkAt,'-blink']]){
   execFileSync('ffmpeg',['-loglevel','error','-y','-abort_on','empty_output','-ss',String(Math.max(.01,at)),'-i',file+'.mp4','-frames:v','1','-vf','scale=out_range=full','-pix_fmt','yuvj420p','-q:v','2',file+postfix+'.jpg']);
  }

  console.log(stats,errors);
  assert.deepEqual(errors,[]);
  assert.ok(report.occlusion[0]>20&&report.occlusion.slice(1).every(n=>n===0),id+' 闭眼遮挡或睁眼对照失败');
  if(id==='rogue')assert.ok(report.tipLag>.00001 && report.tipLag<.04,'发梢未响应或位移越界');
  if(id==='rogue')assert.ok(report.hoopRange>.001,'金环没有响应转头');
  if(id==='raven')assert.ok(report.mouthFrames>8&&report.mouthErrors===0&&report.tipRange>.01,'乌鸦喙部与口腔开合不同步');
  if(id==='rogue')assert.ok(report.mouthFrames>8&&report.mouthErrors===0,'浪人牙弓与下颌不同步');
  if(id==='mage')assert.ok(report.mouthFrames>8&&report.mouthErrors===0,'法师上髭与唇形信号不同步');
  if(id==='fox')assert.ok(report.mouthFrames>8&&report.mouthErrors===0,'狐狸口腔与下颌不同步');
  if(id==='boar')assert.ok(report.mouthFrames>8&&report.mouthErrors===0,'野猪口腔与下颌不同步');
  if(id==='cat')assert.ok(report.mouthFrames>8&&report.mouthErrors===0&&report.tipRange>.01,'口腔显隐和下颌驱动必须同帧');
  assert.ok(report.voice>8&&report.peak>.001&&report.rest<.0001,'真实口型与归位');
  // 检查录音预读、喙部刚性与台词结束后的真实着色器参数。
  assert.ok(report.preview>.01&&report.lipRest<.001&&(id==='raven'?report.rounding===0:report.rounding>.005),'预备唇形和收音');
  assert.ok(report.pitch>.002&&report.disparity<.0001,'双眼同步且有纵向眼动');
  assert.ok(report.blink>.9&&report.yaw>.002&&report.brow>.002&&report.smile>.002,'眼动、闭眼与微表情');
 }finally{await page.close()}
}
try{
 for(const id of roles){
  try{await capture(id)}
  catch(e){console.error(id,e);process.exitCode=1}
 }
}finally{await browser.close()}
