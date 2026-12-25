// 试装独立上装与项目中的浪人手模。左、右手分别持有骨架副本。
import * as T from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
// 在皮革和两圈铜边中选出最靠手掌的末圈，避免用肘侧起圈作为腕点。
function wristEdge(scene,s){
 let best=null;
 scene.traverse(m=>{
  if(!m.isSkinnedMesh||!m.name.startsWith('Cuff'))return;
  const p=m.geometry.attributes.position;
  if(Math.sign(p.getX(0))!==s)return;
  const edge=Array.from({length:40},(_,i)=>new T.Vector3().fromBufferAttribute(p,p.count-40+i));
  const center=edge.reduce((sum,v)=>sum.add(v),new T.Vector3()).multiplyScalar(1/40);
  if(!best||s*center.x>s*best.center.x)best={center,edge};
 });
 if(!best)throw Error('未找到袖缘');
 return best
}
// 手腕中心和手牌夹点共用手模坐标；手牌尺寸按原模型握持比例换算。
export function mountHands(scene,source,texture,mixer){
 const hands=[],cardMat=new T.MeshStandardMaterial({map:texture,roughness:.65});
 for(const s of [-1,1]){
  const arm=scene.getObjectByName(s<0?'ForearmR':'ForearmL');
  const center=wristEdge(scene,s).center,holder=new T.Group(),hand=clone(source);
  const old=[];
  hand.traverse(m=>{if(m.isMesh&&m.material.name==='rogue-reference-surface')old.push(m)});
  for(const m of old)m.removeFromParent();
  holder.name=s<0?'PlayWrist':'HoldWrist';scene.add(holder);holder.add(hand);
  // 整只手随腕点等比调整，保持指节长度关系，牌仍为 63 × 88 毫米。
  const scale=.435;
  hand.scale.set(-s*scale,scale,scale);
  const wrist=new T.Vector3(-.163,.025,.34).multiply(hand.scale);
  hand.position.copy(wrist).negate();
  const fingers=[];
  for(const [index,digit] of ['Thumb','Index','Middle','Ring','Little'].entries())for(let j=0;j<3;j++){
   const joint=hand.getObjectByName('Grip'+digit+j);
   fingers.push({joint,index,j});
  }
  const card=new T.Mesh(new T.BoxGeometry(.063,.0003,.088),cardMat);
  card.name=s<0?'ReleasedCard':'HeldCard';scene.add(card);
  // 从腕口向前臂方向收进一圈皮革内衬，外缘和原袖口共享截面。
  const origin=arm.worldToLocal(center.clone());
  const edge=wristEdge(scene,s).edge.map(v=>arm.worldToLocal(v));
  const verts=[],faces=[];
  for(let j=0;j<4;j++)for(let i=0;i<40;i++){
   const v=edge[i].clone().sub(origin).multiplyScalar([1,.88,.5,.01][j]);
   v.add(origin).addScaledVector(origin.clone().normalize(),[0,.007,.005,-.01][j]);verts.push(...v);
   const a=40*j+i,b=40*j+(i+1)%40;if(j)faces.push(a,b,a-40,b,b-40,a-40)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();
  const lining=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x372017,side:T.DoubleSide,roughness:.82}));arm.add(lining);
  hands.push({s,arm,holder,hand,card,fingers,origin})
 }
 // 每帧从蒙皮使用的同一根前臂骨计算腕位，避免单独插值造成手袖分离。
 function pose(time){
  scene.updateMatrixWorld(true);
  for(const {s,arm,holder,hand,card,fingers,origin} of hands){
   const release=s<0?T.MathUtils.smoothstep(time,.83,1.02)*(1-T.MathUtils.smoothstep(time,1.65,2)):0;
   holder.position.copy(origin).applyMatrix4(arm.matrixWorld);
   holder.rotation.set(2.02+1.04*release,s*.41,0,'YXZ');
   for(const {joint,index,j} of fingers){
    joint.rotation.x=[.32,-.29,-.24,-.18,-.13][index]*[.52,.31,.17][j]*release;
    joint.rotation.y=j===0?[-.055,.07,.025,-.045,-.11][index]*release:0
   }
   hand.traverse(m=>{if(m.morphTargetDictionary?.CardReleaseOpen!==undefined)m.morphTargetInfluences[m.morphTargetDictionary.CardReleaseOpen]=release});
   holder.updateMatrixWorld(true);card.position.copy(hand.getWorldPosition(new T.Vector3()));card.quaternion.copy(holder.quaternion)
   // 出牌离手后使用固定的释放点，回放跳帧时不依赖上一帧。
   if(s<0&&time>.93&&start){
    const t=T.MathUtils.clamp((time-.93)/.33,0,1);
    card.position.lerpVectors(start.position,new T.Vector3(-.038,1.04,.74),t);
    card.position.y+=.058*4*t*(1-t);
    card.quaternion.copy(start.rotation).slerp(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.21),t);
   }
  }
 }
 // 使用出牌片段预采样松指位置，随后回到初始姿势。
 let start;
 mixer.setTime(.93);pose(.93);const thrown=hands[0].card;
 start={position:thrown.position.clone(),rotation:thrown.quaternion.clone()};
 mixer.setTime(0);pose(0);return pose
}
// 将姿势采样成标准 GLB 通道，使独立查看器可播放整套出牌动作。
export function bakeGrip(scene,mix,clip,pose){
 mix.stopAllAction();mix.clipAction(clip).setLoop(T.LoopOnce,1).play().clampWhenFinished=true;
 const tracks=[...clip.tracks],channels=[];
 // 使用唯一节点名，防止镜像手的关节通道被合并。
 for(const label of ['PlayWrist','HoldWrist','ReleasedCard','HeldCard']){
  const part=scene.getObjectByName(label);
  channels.push([part,'position',[]],[part,'quaternion',[]]);
  if(label.endsWith('Wrist')){
   let serial=0;
   part.traverse(node=>{
    if(node===part)return;
    if(!node.name.startsWith(label+'_'))node.name=label+'_'+(node.name||'Piece')+'_'+serial++;
    if(node.isBone)channels.push([node,'quaternion',[]]);
    if(node.morphTargetInfluences)channels.push([node,'morphTargetInfluences',[]])
   })
  }
 }
 const times=[];
 // 待机保持握持，手腕仍逐帧跟随呼吸中的前臂。
 const frames=Math.round(clip.duration*30);
 for(let i=0;i<=frames;i++){
  const t=i/30;times.push(t);mix.setTime(t);pose(clip.name==='idle'?0:t);
  for(const [part,key,data] of channels)data.push(...part[key])
 }
 for(const [part,key,data] of channels){
  const Track=key==='position'?T.VectorKeyframeTrack:key==='quaternion'?T.QuaternionKeyframeTrack:T.NumberKeyframeTrack;
  tracks.push(new Track(part.name+'.'+key,times,data).optimize())
 }
 mix.stopAllAction();pose(0);
 return new T.AnimationClip(clip.name,clip.duration,tracks)
}
