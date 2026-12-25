// 原创浪人面部截面，单位毫米。坐标依次为高度、颧弓半宽、前深、后深。
import * as T from 'three';
const profile=[[-110,1,63,62],[-108,18,76,40],[-102,32,80,12],[-91,45,84,-19],[-75,56,84,-46],[-53,64,86,-75],[-32,70,88,-89],[-10,72,86,-96],[11,73,91,-99],[38,74,89,-97],[63,70,78,-85],[84,55,57,-71],[98,29,27,-43],[104,1,-5,-8]];
const bell=(x,w)=>Math.exp(-((x/w)**2));
// Hermite 插值控制下颌和额头转折。
function section(y,k){
 let i=0;while(i<profile.length-2&&profile[i+1][0]<y)i++;
 const a=profile[Math.max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[Math.min(i+2,profile.length-1)];
 const h=c[0]-b[0],u=(y-b[0])/h;
 return T.MathUtils.lerp(b[k],c[k],u*u*(3-2*u))+h*u*(1-u)*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]))
}
// 在连续曲面上雕刻眼窝、鼻梁、鼻翼、唇峰和下巴。
function relief(x,y){
 const a=Math.abs(x);
 return 3*bell(a-39,21)*bell(y+31,18)-4*bell(a-31,18)*bell(y+10,10)
 +4*bell(a-30,24)*bell(y-6,8)+10*bell(x,10)*bell(y+24,26)
 +12*bell(x,11)*bell(y+42,10)+6*bell(a-11,6)*bell(y+46,6)
 -1.3*bell(x,14)*bell(y+52,4)+3*bell(a-4,3)*bell(y+57,6)
 +5*bell(x,24)*bell(y+69,12)-3*bell(x,18)*bell(y+84,5)+4*bell(x,20)*bell(y+98,8)
}
// 用同一深度函数放置五官，侧面随头部曲率转折。
function depth(x,y){
 const c=Math.sqrt(Math.max(0,1-(x/section(y,1))**2));
 return section(y,2)*c**.68+relief(x,y)*c
}
// 参数面按顶点写入底色，细节保留在三维网格。
function patch(parent,name,w,h,sample,rough=.68){
 const v=[],colors=[],idx=[];
 for(let i=0;i<=h;i++)for(let j=0;j<=w;j++){
  const [x,y,z,col]=sample(j/w,i/h);v.push(x,y,z);colors.push(...new T.Color(col));
  const k=i*(w+1)+j;if(i&&j)idx.push(k-w-2,k-w-1,k,k-w-2,k,k-1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:rough,side:T.DoubleSide}));m.name=name;parent.add(m);return m
}
// 颈部、面部与发型使用同一头部枢轴。
export function portrait(hair,clip,idle){
 // 在同一张曲面上采样表情目标，保留边界和原始顶点顺序。
 function expression(mesh,w,h,targets,rest,play){
  const g=mesh.geometry;
  g.morphAttributes.position=Object.values(targets).map(sample=>{
   const coords=[];
   for(let i=0;i<=h;i++)for(let j=0;j<=w;j++)coords.push(...sample(j/w,i/h));
   return new T.Float32BufferAttribute(coords,3)
  });
  mesh.updateMorphTargets();
  mesh.morphTargetDictionary=Object.fromEntries(Object.keys(targets).map((name,i)=>[name,i]));
  for(const [motion,keys] of [[idle,rest],[clip,play]]){
   motion.tracks.push(new T.NumberKeyframeTrack(mesh.name+'.morphTargetInfluences',keys.map(k=>k[0]),keys.flatMap(k=>k.slice(1))))
  }
 }
 // 侧目后稍迟再抬眉，落牌前收起笑意。
 const reaction=[[0,0],[1.06,0],[1.33,.76],[1.56,1],[2.28,.81],[2.95,.08],[3.34,0],[4,0]];
 const decision=[[0,0],[.68,0],[1.12,.24],[1.42,.45],[1.85,0],[2,0]];
 const head=new T.Group();head.scale.setScalar(.001);head.position.set(0,.068,.012);hair.getObjectByName('HeadMotion').add(head);
 patch(head,'SheilaFace',192,152,(u,v)=>{
  const a=(u-.5)*2*Math.PI,y=v*214-110,x=section(y,1)*Math.sin(a),c=Math.cos(a);
  const z=c>=0?depth(x,y):section(y,3)*(-c);
  const col=new T.Color(0xd49a80);
  if(c>0){
   const r=Math.abs(x);
   col.lerp(new T.Color(0xbc5146),.48*bell(r-42,21)*bell(y+38,15));
   col.lerp(new T.Color(0x633134),.68*bell(r-34,22)*bell(y+4,10));
   col.lerp(new T.Color(0xa94738),.32*bell(x,15)*bell(y+45,9));
   col.multiplyScalar(1-.22*bell(x,17)*bell(y+52,4)-.13*bell(x,23)*bell(y+81,5))
  }
  return [x,y,z,col]
 });
 // 后颈埋入领座，下端延伸到衬衣内侧。
 patch(head,'Neck',64,24,(u,v)=>{
  const a=u*2*Math.PI,y=-215+156*v,r=36+35*(1-v)**3+10*v**5;
  return [r*Math.sin(a),y,-10+12*(1-v)**2+(r+6)*Math.cos(a),0xbf8168]
 });
 for(const s of [-1,1]){
  // 耳廓与耳垂。
  patch(head,'Ear'+s,32,24,(u,v)=>{
   const a=u*2*Math.PI,r=Math.sin(v*Math.PI);
   return [s*(69+12*r*Math.cos(a)),-49+48*v,8+15*r*Math.sin(a),0xcb8161]
  });
  // 眼裂在外侧向上抬起，虹膜与瞳孔服从眼睑遮挡。
  function eye(u,v){
   const x=s*(15+34*u),f=Math.sin(Math.PI*u)**.78,y=-14+5*u+f*(-4.6+11.4*v);
   const z=depth(x,y)+1.1+5*f*(1-(v-.5)**2*2);
   return [x,y,z]
  }
  const gaze=patch(head,'Eye'+s,80,32,(u,v)=>{
   const [x,y,z]=eye(u,v),d=Math.hypot(x-s*30,y+10);
   const col=new T.Color(0xdcc7b8);
   if(d<7.8)col.setHex(d<4.4?0x180e0b:d>6.6?0x331a11:0x794528);
   if(Math.hypot(x-s*30+2,y+7.5)<1.4)col.setHex(0xffffff);
   return [x,y,z,col.multiplyScalar(1-.32*v**3)]
  },.32);
  // 沿眼白曲面重新分布虹膜顶点，眼角和上下眼睑边线保持固定。
  expression(gaze,80,32,{
   Glance:(u,v)=>eye(u+s*.126*Math.sin(Math.PI*u),v),
   Lower:(u,v)=>eye(u-.024*Math.sin(Math.PI*u),v-.213*Math.sin(Math.PI*v))
  },[[0,0,0],[.77,0,0],[.89,1,0],[1.03,.88,0],[1.61,.88,0],[1.74,.55,.14],[2.37,.55,.14],[2.51,0,0],[4,0,0]],
  [[0,0,0],[.09,0,0],[.23,0,.95],[.7,0,.95],[.91,.19,.73],[1.26,.19,.73],[1.43,0,0],[2,0,0]]);
  // 上睑从睫毛线沿眼球表面滑到下睑，眉弓一侧保持固定。
  for(const top of [0,1]){
   function lid(u,v,closed){
    const [x,y,z]=eye(u,top),f=Math.sin(Math.PI*u)**.6;
    const dy=(top?6:-3)*v*f;
    if(closed){
     const [cx,cy,cz]=eye(u,Math.min(1,v*1.25));
     return v<.8?[cx,cy,cz+.45]:[x,y+dy*(v-.8)*5,T.MathUtils.lerp(z+.45,depth(x,y+dy)+.2,(v-.8)*5)]
    }
    return [x,y+dy,T.MathUtils.lerp(z+.26,depth(x,y+dy)+.2,v)]
   }
   const lidMesh=patch(head,'Lid'+(s<0?'R':'L')+top,48,15,(u,v)=>[...lid(u,v,false),v<(top?.24:.1)?0x321419:top?0x96534a:0xbf755d]);
   if(top){
    const target=[];
    for(let i=0;i<=15;i++)for(let j=0;j<=48;j++)target.push(...lid(j/48,i/15,true));
    const g=lidMesh.geometry;g.morphAttributes.position=[new T.Float32BufferAttribute(target,3)];
    lidMesh.updateMorphTargets();lidMesh.morphTargetDictionary={Blink:0};
    clip.tracks.push(new T.NumberKeyframeTrack(lidMesh.name+'.morphTargetInfluences',[0,.32,.37,.4,.47,.53,2],[0,0,.78,1,.24,0,0]))
   }
  }
  const brow=patch(head,'Brow'+s,40,5,(u,v)=>{
   const x=s*(12+45*u),y=4+8*Math.sin(u*2.87)+u*1.5+v*(5.8-5*u);
   return [x,y,depth(x,y)+.8,0x321610]
  });
  // 单侧眉峰沿额头起伏，另一侧只微抬内眉。
  expression(brow,40,5,{Arch:(u,v)=>{
   const x=s*(12+45*u),y=4+8*Math.sin(u*2.87)+u*1.5+v*(5.8-5*u)+(s>0?4.7:1.2)*Math.sin(.35+u*2.62);
   return [x,y,depth(x,y)+.8]
  }},reaction,decision);
  patch(head,'Nostril'+s,20,6,(u,v)=>{
   const x=s*(5+8*u),y=-49+u+2*Math.sin(u*Math.PI)*(v-.5);
   return [x,y,depth(x,y)+.24,0x773a30]
  })
 }
 // 上唇双峰和下唇弧度共用嘴角。
 for(const top of [0,1]){
 const lip=patch(head,'Lip'+top,72,10,(u,v)=>{
  const x=(u-.5)*55,f=Math.sin(Math.PI*u)**.78;
  const y=-69+2.4*(1-f)+x*.035+(top?5.5+2*bell(Math.abs(x)-6,4):-7)*v*f;
  return [x,y,depth(x,y)+.5+2.1*f*Math.sin(v*Math.PI),v<.1?0x561e20:top?0x962e32:0xb84745]
 },.43);
 // 唇缝两侧共用同一位移，露出短促的偏侧笑意。
 expression(lip,72,10,{Smirk:(u,v)=>{
  const x=(u-.5)*55+2*u**3,f=Math.sin(Math.PI*u)**.78;
  const y=-69+2.4*(1-f)+x*.035+(top?5.5+2*bell(Math.abs(x)-6,4):-7)*v*f+4.6*u**3;
  return [x,y,depth(x,y)+.5+2.1*f*Math.sin(v*Math.PI)]
 }},reaction,decision)
 }
}
