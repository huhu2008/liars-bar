import {smoothFaceNormals} from './faceNormals';
import {asset} from '../data/assetPath';
import * as THREE from 'three';

/** 帽型由截面旋转得到，坐姿和站姿共享绑定空间。每个截面依次为半径、高度、卷边量、线性色值。 */
type Ring=[number,number,number,number];

/** 保留原画中两侧翘起、前沿低垂的弧线，内外层和包边共用一圈顶点。 */
function makeHat(steps:number){
 const points:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[],felt:number[]=[];
 // 从帽底沿外边翻回帽顶，缎带和铜色滚线直接织进截面。
 const profile:Ring[]=[
  [.001,.727,0,.009],[.059,.729,0,.009],[.084,.744,.004,.011],
  [.105,.75,.012,.013],[.126,.754,.023,.014],[.14,.757,.032,.022],
  [.143,.758,.034,.045],[.144,.76,.034,.083],[.143,.762,.034,.065],
  [.14,.763,.032,.027],[.127,.761,.023,.025],[.104,.759,.011,.023],
  [.083,.759,.003,.019],[.075,.762,0,.016],[.074,.766,0,.012],
  [.075,.767,0,.088],[.075,.769,0,.081],[.073,.77,0,.011],
  [.071,.78,0,.009],[.07,.785,0,.017],[.07,.787,0,.046],[.069,.788,0,.014],
  [.066,.801,0,.024],[.063,.828,0,.026],[.064,.85,0,.024],
  [.067,.871,0,.026],[.071,.89,0,.03],[.072,.894,0,.048],
  [.071,.897,0,.06],[.068,.899,0,.035],[.062,.898,0,.021],
  [.055,.896,0,.019],[.001,.895,0,.018]
 ];
 for(const [j,[r,h,curl,luma]] of profile.entries()){
  const crown=THREE.MathUtils.smoothstep(h,.76,.9);
  for(let i=0;i<steps;i++){
   const t=i*2*Math.PI/steps,s=Math.sin(t),c=Math.cos(t);
   const wear=.0009*Math.sin(15*t+1.7)+.00055*Math.cos(27*t);
   // 对齐原画高礼帽的腰线。帽带下的接缝和两侧卷边仍留在原位置。
   const taper=THREE.MathUtils.smoothstep(h,.765,.808);
   const radius=r*(1-.105*taper)+wear*(j>=26||j===7?1:.2);
   const rise=Math.max(0,h-.77)*.16;
   const x=s*radius,z=c*radius*(1.19-.13*crown);
   // 前倾部分沿帽轴偏移，给眼眶留出视线，帽冠有少量手工压痕。
   // 仅整形帽带前方的自由边，保留帽冠和头部原来的接缝。
   const front=THREE.MathUtils.smoothstep(z,.077,.172);
   // 前半圈整体抬起，给眉眼留空间。内外截面同步，保持帽檐厚度。
   const clearance=.007*THREE.MathUtils.smoothstep(z,.083,.14);
   points.push(-.041+x+.006*crown,h+rise+clearance-.151*z+front*.033+curl*s*s-.028*x+.002*Math.sin(3*t)*crown*r/.07,.104+z+.029*crown-front*.024);
   const trim=j===15||j===16||j===20;
   const tone=luma*(1+.07*Math.sin(7*t+h*93)+.045*Math.cos(13*t-h*49));
   colors.push(tone*(trim?1.45:.94),tone*(trim?.84:1),tone*(trim?.32:1.21));
   // 只取原画礼帽内部的磨损和纤维。沿圆周展开，背面在折返处连续。
   const height=THREE.MathUtils.clamp((h-.788)/.109,0,1);
   // 帽檐和帽顶以圆盘展开。沿半径也要有纹理变化，避免同一条像素被拉满整个帽面。
   const disk=j<14||j>=29;
   const radial=r/(j<14?.144:.068);
   const sourceX=disk?128+31*s*radial:124+6*height+Math.sin(t)*(34+6*height);
   const sourceY=disk?66+41*c*radial:j<21?141-(h-.766)*710:116-height*107;
   // 滚边保留窄高光，宽毡面吸收顶灯，缎带仍沿用原来的反射。
   const panel=j<6||(j>=9&&j<14)||j>=29;
   const piping=j===6||j===8||j===28;
   felt.push(panel ? 1 : piping ? .48 : 0);
   uv.push(.325+.35*sourceX/288,1-.25*sourceY/382);
   if(j){
    const a=j*steps+i,b=j*steps+(i+1)%steps;
    indices.push(a-steps,b-steps,a,b-steps,b,a);
   }
  }
 }
 // 封闭轴心的小圆，避免仰视时透光。
 const end=points.length/3-steps;
 for(let i=1;i<steps-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('feltWeight',new THREE.Float32BufferAttribute(felt,1));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 // 原画仅提供表面颜色，帽冠和帽檐的厚度、转折均来自曲面。
 const cloth=new THREE.TextureLoader().load(asset('chars/raven.png'));
 cloth.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
 // 在物体空间采样细密毡毛，远处按像素覆盖率衰减。
 material.onBeforeCompile=shader=>{
  shader.uniforms.feltSample={value:cloth};
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 sampleColor=texture2D(feltSample,hatUv).rgb;
   vec3 patina=clamp(sampleColor/vec3(.032,.03,.032),vec3(.28),vec3(3.8));
   diffuseColor.rgb*=mix(vec3(1.),patina,.76);
   vec3 q=hatLocal*480.;
   float detail=1.-smoothstep(.45,2.4,length(fwidth(q)));
   float fuzz=fract(sin(dot(floor(q),vec3(12.98,78.23,53.17)))*43758.54)-.5;
   diffuseColor.rgb*=1.+detail*.36*fuzz;
  `);
  // 毡面只降低镜面反射和漫反射率，仍由场景光实时照明。
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.97,matteFelt);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.56,.64),matteFelt);
  `).replace('#include <lights_physical_fragment>',`
   #include <lights_physical_fragment>
   // 直接光和环境光各自读取一份镜面颜色，掠射角也需约束。
   float feltReflection=1.-.91*matteFelt;
   material.specularColor*=feltReflection;
   material.specularColorBlended*=feltReflection;
   material.specularF90*=feltReflection;
  `).replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   // 按帽子自身的法线区分底面，桌面暖色反光由外向内衰减，随原画毡纹变化。
   float radial=length(vec2(hatLocal.x+.041,(hatLocal.z-.104)/1.19));
   float underside=underFelt*matteFelt*smoothstep(.036,.116,radial);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.34,1.02,.83)*underside;
  `);
  shader.fragmentShader='varying float matteFelt,underFelt; uniform sampler2D feltSample; varying vec2 hatUv; varying vec3 hatLocal;\n'+shader.fragmentShader;
  shader.vertexShader='attribute float feltWeight; varying float matteFelt,underFelt; varying vec2 hatUv; varying vec3 hatLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nunderFelt=smoothstep(.1,.74,-normal.y);hatLocal=position;hatUv=uv;matteFelt=feltWeight;');
 };
 material.addEventListener('dispose',()=>cloth.dispose());
 return new THREE.Mesh(geometry,material);
}

/** 仅替换原帽的索引，保留脸部顶点、眼部权重与原始资源，卸载时还原实例。 */
export function mountRavenHat(body:THREE.SkinnedMesh,compact:boolean){
 const bone=body.skeleton.bones.findIndex(b=>b.name==='head');
 const original=body.geometry,index=original.index;
 if(bone<0||!index)return;
 const p=original.attributes.position,remaining:number[]=[];
 // 切面顺着原帽檐的前倾角，喙与双眼位于切面以下。
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
  const level=p.getY(a)+p.getY(b)+p.getY(c)+.19*(p.getZ(a)+p.getZ(b)+p.getZ(c));
  if(level<3*.768)remaining.push(a,b,c);
 }
 const local=original.clone();
 local.setIndex(remaining);
 // 保留原有拓扑和 UV，旧喙向内收进新上喙。沿眼窝下缘连续过渡，避免三角形切口露出背景。
 const rest=local.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+.0408,y=p.getY(i),z=p.getZ(i);
  if(z<=.145||y>=.715||y<.576||Math.abs(x)>.061)continue;
  const blend=(1-THREE.MathUtils.smoothstep(y,.696,.715))*(1-THREE.MathUtils.smoothstep(Math.abs(x),.043,.061));
  const depth=.145+.011*Math.tanh((z-.145)/.011);
  const toward=THREE.MathUtils.smoothstep(z,.174,.295);
  rest.setXYZ(i,x*(1-.72*toward*blend)-.0408,THREE.MathUtils.lerp(y,.669,blend*toward),THREE.MathUtils.lerp(z,depth,blend));
 }
 // 旧喙压缩后重建过渡区法线，防止原来的高光在眼下呈现破碎三角形。
 const normals=local.attributes.normal;
 const before=normals.clone();
 local.computeVertexNormals();
 const direction=new THREE.Vector3(),source=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
  const blend=THREE.MathUtils.smoothstep(p.getZ(i),.134,.158)
   *(1-THREE.MathUtils.smoothstep(Math.abs(p.getX(i)+.0408),.061,.078))
   *(1-THREE.MathUtils.smoothstep(p.getY(i),.699,.715))
   *THREE.MathUtils.smoothstep(p.getY(i),.576,.608);
  direction.fromBufferAttribute(before,i).lerp(source.fromBufferAttribute(normals,i),blend).normalize();
  normals.setXYZ(i,direction.x,direction.y,direction.z);
 }
 // 保留颈羽、帽檐和喙底的硬边。
 smoothFaceNormals(local,(x,y,z)=>Math.abs(x+.041)>.105?0:
  THREE.MathUtils.smoothstep(z,.08,.12)*THREE.MathUtils.smoothstep(y,.625,.665)
  *(1-THREE.MathUtils.smoothstep(y,.727,.755)));
 // 只处理礼服上半部，肩部向袖缝衰减，颊羽的羽根仍按原法线取样。
 smoothFaceNormals(local,(x,y,z)=>{
  const side=Math.abs(x+.041);
  if(y<.19||y>.578||side>.36||z<-.19)return 0;
  const ramp=THREE.MathUtils.smoothstep;
  return .91*ramp(y,.19,.29)*(1-ramp(y,.54,.578))*(1-ramp(side,.285,.36))*ramp(z,-.19,-.09);
 },true);
 body.geometry=local;
 const hat=makeHat(compact?48:96);
 hat.name='Raven curved felt hat';
 hat.matrixAutoUpdate=false;
 hat.matrix.multiplyMatrices(body.skeleton.boneInverses[bone]!,body.bindMatrix);
 body.skeleton.bones[bone]!.add(hat);
 return ()=>{hat.removeFromParent();hat.geometry.dispose();hat.material.dispose();body.geometry=original;local.dispose()};
}
