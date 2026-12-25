// 只读取本地创作的曲线控制点，独立构造游戏用发片、蒙皮与动作。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
import {GLTFExporter} from '../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import {readFile,writeFile} from 'node:fs/promises';
import './brocade.mjs';
globalThis.FileReader=class{
 // 为 Node 下的二进制导出提供 Blob 读取。
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
const {locks}=JSON.parse(await readFile(new URL('../../release/Sheila-Auburn-326.locks.json',import.meta.url)));
const seams=[],pos=[],colors=[],uv=[],indices=[],weights=[],joints=[],tau=2*Math.PI;
// 周向细丝纹理沿发束连续，亮丝与暗部共享一致的根梢方向。
function strands(){
 const data=new Uint8Array(512*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<512;x++){
  const a=tau*x/512,t=y/127;
  const s=a+.012*Math.sin(7*a+t*9)+.006*Math.cos(4*a-12*t);
  const light=182+27*Math.sin(13*s)+23*Math.cos(29*s)+16*Math.sin(51*s)+11*Math.cos(87*s)+12*Math.sin(6*s+3*t);
  data.set([light,light*.97,light*.94,255],(y*512+x)*4)
 }
 const map=new T.DataTexture(data,512,128);map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;return map
}
// 颊侧、领尖和胸前采用同一条深度曲线，单位毫米。
function depth(t){
 return 47+126*Math.sin(t*1.52)**1.45-50*t*t+94*T.MathUtils.smoothstep(t,.18,.91)
}
// 平行移动截面，弯折处不依赖固定世界向上方向。
function sweep(lock,id){
 const braid=lock.points.length>=24;
 // 下颌以下沿肩线回收，将辫尾束到同一只铜箍中。
 if(braid&&id%2===1)return;
 const curve=new T.CatmullRomCurve3(lock.points.map(([x,y,z])=>{
  // 耳后大卷贴着颅骨向下过渡，避免急弯造成截面相交和突出的硬角。
  if(lock.name?.startsWith('Side 1')&&y<45&&y> -90){
   const w=Math.exp(-(((y+15)/37)**2));
   x=T.MathUtils.lerp(x,98+5*Math.sin(id*1.71+y*.043),.86*w)
  }
  if(braid&&y< -76){
   const t=(-y-76)/213;
   const gather=.8*Math.exp(-(((t-.85)/.074)**2));
   x=T.MathUtils.lerp(x,-84+14*t,gather);
   z=depth(t)+(z-47-126*Math.sin(t*1.52)**1.45)*(1-gather);
  }
  return new T.Vector3(x,y,z).multiplyScalar(.001)
 }));
 const count=braid?84:Math.max(32,lock.points.length*3),sides=lock.width<3?3:lock.width<6?4:9;
 const frame=curve.computeFrenetFrames(count,false),start=pos.length/3;
 const base=new T.Color(0x742913).lerp(new T.Color(0xe78345),lock.tint||0).multiplyScalar(.87+.32*Math.sin(id*3.7));
 for(let i=0;i<=count;i++){
  const t=i/count,p=curve.getPointAt(t),n=frame.normals[i],b=frame.binormals[i];
  const taper=1-.97*T.MathUtils.smoothstep(t,braid?.86:.67,1);
  const radius=taper*(braid?1-.37*T.MathUtils.smoothstep(t,.35,.62):1);
  // 辫骨按颈侧至发梢的高度连续加权，后发只跟随头骨。
  const bend=braid?(p.y>-.130?T.MathUtils.smoothstep(-p.y,.045,.130):T.MathUtils.clamp((-p.y-.078)/.052,1,4)):0;
  const bone=Math.floor(bend);
  // UV 两端保留各自坐标，导出前将接缝处的法线平均。
  seams.push([pos.length/3,pos.length/3+sides]);
  for(let j=0;j<=sides;j++){
   const a=tau*j/sides,q=p.clone().addScaledVector(n,.0006*radius*lock.width*Math.cos(a)).addScaledVector(b,.0006*radius*lock.depth*Math.sin(a));
   pos.push(...q);uv.push(j/sides,t);colors.push(...base.clone().multiplyScalar((.6+.65*Math.sin(t*2.1))*(1+.1*Math.sin(a*3+id))));
   joints.push(bone,Math.min(4,bone+1),0,0);weights.push(1-bend+bone,bend-bone,0,0);
   const k=start+i*(sides+1)+j;
   if(i&&j)indices.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1)
  }
 }
}
// 沿发缝向鬓角扇形铺设底层，保留额角高度。
for(const side of [-1,1])for(let i=0;i<8;i++){
 const u=i/7;
 sweep({points:[[12,98,24],[side*27,99,60],[side*47,76,82-u*47],[side*64,53,72-u*49],[side*74,25,54-u*52],[side*80,0,42-u*68],[side*81,-28,15-u*65]],width:22,depth:12,tint:0},150+i)
}
// 补齐额前分缝，并让鬓角细发绕开耳垂。
for(let i=0;i<4;i++)sweep({points:[[19,101,36],[21,88,82],[13,72,104],[-13,66,111],[-35,51,112],[-63,38,97],[-85,18,61]],width:17+i,depth:11,tint:.13},176+i);
// 斜视可见的发际线用交错短束铺底，不跨过眉峰。
for(let i=0;i<6;i++){
 const d=i*4;
 sweep({points:[[19,93,42],[6,88,81],[-12,77-d*.45,101],[-36,69-d,103],[-57,54-d,90],[-70,27-d,68]],width:22,depth:14,tint:0},192+i)
}
locks.forEach((lock,i)=>{
 sweep(lock,i)
});
// 沿主发束边缘添加细丝，错开末端，削弱粗发束的管状轮廓。
for(const [i,lock] of locks.entries()){
 if(lock.width<12||i%2||lock.points.length>=24)continue;
 const points=lock.points.map(([x,y,z],j)=>[x+Math.sign(x)*(7+4*Math.sin(i+j)),y+4*Math.cos(.7*j+i),z+Math.sign(z)*5]);
 sweep({points,width:1.1,depth:.85,tint:.38},i+300)
}
// 用原画中的非对称弧线引导额前碎发、颊侧小卷和鬓角回钩。
const curls=[
 [[18,99,76],[5,103,117],[-26,87,134],[-54,47,132],[-70,31,114],[-97,37,97],[-114,50,82]],
 [[32,86,84],[17,71,118],[-4,53,128],[-36,44,125],[-55,21,109],[-79,10,83],[-102,19,72]],
 [[21,102,53],[63,100,87],[91,64,78],[93,29,79],[76,6,79],[78,-16,68],[96,-26,53],[111,-20,43]],
 [[46,92,46],[80,76,62],[99,41,58],[113,32,47],[132,40,32],[140,58,21]],
 [[-49,90,89],[-88,63,91],[-93,17,79],[-78,-5,67],[-77,-32,63],[-99,-51,62],[-121,-46,50]],
 [[-26,111,46],[-60,127,49],[-93,112,45],[-112,85,38],[-136,81,21],[-145,91,17]],
 [[12,99,43],[37,139,38],[71,145,25],[94,133,14],[102,114,10]]
];
for(const [i,path] of curls.entries()){
 for(let k=0;k<6;k++){
  // 细发与主卷错开，梢部逐渐分离，根部埋入原发束。
  const points=path.map(([x,y,z],j)=>{
   const t=j/(path.length-1),d=k*(.52+1.46*t);
   return [x+d*Math.sin(j*.72+i+k*.43),y+d*Math.cos(j*.68+k*.77),z+d*Math.sin(k+i)]
  });
  const width=k===0?3.7:k===1?1.75:.65+.21*(k%3);
  sweep({points,width,depth:width*.75,tint:.22+.15*(k%4)},500+i*6+k)
 }
}
// 铜箍和辫尾共用骨权重，在摆动中保持相对位置。

for(let i=0;i<4;i++)for(let j=0;j<=24;j++){
 const a=tau*j/24,r=i===0||i===3?.016:.0175;
 pos.push(-.072+r*Math.sin(a),-.249-i*.005,depth((.173+i*.005)*1000/213)/1000+r*Math.cos(a));
 colors.push(1.55,.78,.19);uv.push(j/24,i/3);joints.push(3,4,0,0);const mix=(.249+i*.005-.234)/.052;weights.push(1-mix,mix,0,0);
 const k=pos.length/3-1;if(i&&j)indices.push(k-26,k-1,k,k-26,k,k-25)
}
const g=new T.BufferGeometry();
for(const [key,data,width] of [['position',pos,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,width));
g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setIndex(indices);g.computeVertexNormals();
// 消除发束上沿 UV 接口连续出现的折光硬线。
const normal=g.attributes.normal;
for(const [left,right] of seams){
 const n=new T.Vector3().fromBufferAttribute(normal,left).add(new T.Vector3().fromBufferAttribute(normal,right)).normalize();
 normal.setXYZ(left,n.x,n.y,n.z);normal.setXYZ(right,n.x,n.y,n.z)
}
// 将耳下发束分配给肩部参考骨，保持发尾对翻领的相对位置。
const hair=new T.SkinnedMesh(g,new T.MeshStandardMaterial({map:strands(),vertexColors:true,roughness:.58,side:T.DoubleSide}));hair.name='SheilaHair';
const bones=[],tracks=[];
for(let i=0;i<=4;i++){
 const bone=new T.Bone();bone.name=i?'Braid'+i:'HairRoot';
 if(i){
  const pivot=new T.Vector3(-.084+i*.0035,-.078-.052*(i-1),depth((2+52*(i-1))/213)/1000);
  bone.position.copy(pivot).sub(bones[i-1].getWorldPosition(new T.Vector3()));
  // 每节略微延迟，首尾姿势和角速度一致。
  const time=[],rot=[];
  for(let k=0;k<=60;k++){
   const a=tau*k/60-i*.43;time.push(k/15);
   rot.push(...new T.Quaternion().setFromEuler(new T.Euler(.009*Math.cos(a),.013*Math.sin(2*a),.031*Math.sin(a))))
  }
  tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',time,rot))
 }
 (bones.at(-1)||hair).add(bone);bones.push(bone)
}
// 肩部参考骨与头骨平级。头转动时，颈侧过渡到肩部，原有摆动链仍在其下。
const shoulder=new T.Bone();shoulder.name='BraidShoulder';hair.add(shoulder);
shoulder.add(bones[1]);bones.push(shoulder);
hair.updateMatrixWorld(true);hair.bind(new T.Skeleton(bones));
const scene=new T.Scene();scene.add(hair);
// 将实际头部局部转角反向施加到肩部骨，绕颈枢轴补偿平移。
const headPivot=new T.Vector3(0,-.068,-.012);
const headRig=new T.Group();headRig.name='HeadMotion';headRig.position.copy(headPivot);
const bodyRig=new T.Group();bodyRig.name='HairMount';bodyRig.add(headRig);
const actions=[];
for(const [name,pitch,yaw] of [['LookLeft',0,-30],['LookRight',0,30],['LookDown',22,0]]){
 const time=[],turn=[],counter=[],offset=[];
 for(let k=0;k<=60;k++){
  const t=k/60,amount=Math.sin(Math.PI*t)**2;
  const q=new T.Quaternion().setFromEuler(new T.Euler(pitch*amount*Math.PI/180,yaw*amount*Math.PI/180,0));
  time.push(t*3);turn.push(...q);
  // 头部转动时辫尾轻微滞后，首尾采用零速度包络以免循环顿挫。
  const follow=.094*amount-.06*Math.sin(2*Math.PI*t)*amount;
  q.setFromEuler(new T.Euler(pitch*(amount-follow)*Math.PI/180,yaw*(amount-follow)*Math.PI/180,0)).invert();
  counter.push(...q);
  offset.push(...headPivot.clone().sub(headPivot.clone().applyQuaternion(q)))
 }
 actions.push(new T.AnimationClip(name,3,[new T.QuaternionKeyframeTrack('HeadMotion.quaternion',time,turn),new T.QuaternionKeyframeTrack('BraidShoulder.quaternion',time,counter),new T.VectorKeyframeTrack('BraidShoulder.position',time,offset)]))
}
// 头饰槽用米制世界坐标，游戏成品仍保留头部局部坐标和完整蒙皮。
const preview=process.argv.includes('--fit');
if(preview){
 const geo=g.clone();geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');
 geo.translate(0,1.602,.012);
 scene.clear();scene.add(new T.Mesh(geo,hair.material))
}
// 耳环独立于辫骨，试戴与游戏使用同一局部尺寸。
const brass=new T.MeshStandardMaterial({color:0xe7a449,metalness:.72,roughness:.33});
for(const side of [-1,1]){
 const hoop=new T.Mesh(new T.TorusGeometry(.016,.0017,8,40),brass);
 hoop.name=side<0?'LeftHoop':'RightHoop';
 hoop.position.set(side*.079,-.059,.007);hoop.rotation.y=side*.42;
 if(preview)hoop.position.add(new T.Vector3(0,1.602,.012));
 scene.add(hoop)
}
// 静态试戴件保留编辑器世界坐标，动作文件带可单独驱动的头部节点。
if(!preview){
 for(const part of [...scene.children]){part.position.sub(headPivot);headRig.add(part)}
 scene.add(bodyRig);
 scene.updateMatrixWorld(true)
}
const bytes=await new GLTFExporter().parseAsync(scene,{binary:true,animations:preview?[]:[new T.AnimationClip('BraidSway',4,tracks),...actions]});
await writeFile(process.argv[2],new Uint8Array(bytes));
console.log(pos.length/3,indices.length/3,bytes.byteLength)
