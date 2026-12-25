// 浪人衬衣可见裁片，与马甲共享肩线和门襟定位。
import {mergeGeometries} from '../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
const linen=new T.MeshStandardMaterial({color:0xe6c39a,side:T.DoubleSide,roughness:.88});
const leather=new T.MeshStandardMaterial({color:0x603325,side:T.DoubleSide,roughness:.56});
// 规则网格按左右镜像修正绕序，闭合筒面共用最后一圈顶点。
function panel(root,name,mat,count,steps,sample,reverse,loop=false){
 const v=[],idx=[],w=loop?count:count+1;
 for(let i=0;i<=steps;i++)for(let j=0;j<w;j++){
  v.push(...sample(i,j/count));
  if(!i||(!loop&&!j))continue;
  const d=i*w+j,c=i*w+(j+w-1)%w,a=c-w,b=d-w;
  if(reverse)idx.push(a,d,b,a,c,d);else idx.push(a,b,d,a,d,c)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
 const piece=new T.Mesh(g,mat);piece.name=name;root.add(piece)
}
// 衬衣袖山、肘部堆量、前臂蓬松段与皮革收口，截面为厘米。
const sleeve=[[15,136,7.3,7],[18,136,7.5,7],[20,135,7.6,7.6],[24,135,7.6,7.7],[33,135,6.9,7],[39,135,6.6,6.7],[42,135,7.6,7],[45,135,8,7.6],[49,135,8.1,7.6],[52,135,7.5,7],[54,135,6.7,6.3],[55,135,5.4,5.2],[56,135,4.6,4.4]];
// 曲线插值保留肘部弧度，袖口按实际腕径收紧。
function arm(root,side,gold){
 // 模板双臂下垂，导入时编辑器将其抬至预览姿势。
 function rest([x,y,z]){
  const a=-Math.PI/4,dx=(side*x-.17)*1.09,dy=y-1.36-.046*Math.max(0,dx)-.02*T.MathUtils.smoothstep(dx,.26,.52);
  const lift=.089*(1-T.MathUtils.smoothstep(dx,.008,.20))*T.MathUtils.smoothstep(-dy,-.008,.065);
  return [side*(.17+lift+dx*Math.cos(a)-dy*Math.sin(a)),1.36-.09*lift+dx*Math.sin(a)+dy*Math.cos(a),z+.006+.152*T.MathUtils.smoothstep(dx,.168,.54)]
 }
 const path=new T.CatmullRomCurve3(sleeve.map(([x,y,r])=>new T.Vector3(x,y,r)));
 // 纵向褶在袖口聚拢，肘弯处叠加短斜褶。
 panel(root,'Gathered linen',linen,64,48,(i,u)=>{
  const t=i/48,a=u*Math.PI*2,{x,y,z}=path.getPoint(t);
  const ridge=Math.cos(a*11+1.6*Math.sin(t*4))*.55+Math.cos(a*7-3*t)*.35;
  // 肘窝与前臂减少堆量，保留袖山和袖箍的缝合尺寸。
  const r=z*(1-.185*Math.sin(Math.PI*t))+.65*Math.sin(Math.PI*t)+ridge*(.27+.8*t)+.42*Math.sin(43*t+3*Math.sin(a))*(Math.sin(t*Math.PI)**2);
  return rest([side*x/100,(y+r*Math.cos(a)-1.8*Math.sin(t*Math.PI)**4)/100,(r*1.12*Math.sin(a)-1.4)/100])
 },side<0,true);
 // 护肩三片沿手臂向外搭接，边缘压出铜色滚边。
 // 柔软的肩部衬皮衔接马甲和硬质甲片，允许外层随手臂滑动。
 panel(root,'Leather shoulder lining',leather,40,12,(i,u)=>{
  const a=(u-.5)*3.88,t=i/12,r=.078+.003*Math.sin(t*Math.PI);
  return rest([side*(.103+t*.136),1.35+r*Math.cos(a),r*Math.sin(a)-.012])
 },side<0);
 const rivets=[];
 for(let layer=0;layer<3;layer++){
  // 以肩峰为圆心展开，保留腋下活动开口。
  function scalePoint(t,u,extra){
   // 下缘从腋窝退开，避免抬臂时体侧与上臂分别牵引同一块皮革。
   const a=(u-.5)*(2.67+.4*layer);
   const crown=Math.cos(a);
   // 缩短甲片向外延伸的距离，铆钉和滚边使用相同曲面。
   const x=.118+layer*.043+t*.084+.011*crown+.064*(1-crown)**2*(1-layer*.49)*(1-.45*t);
   const radius=.089+.010*t-.005*layer+.006*Math.sin(t*Math.PI)+extra;
   const y=1.35+radius*Math.cos(a),z=radius*Math.sin(a)-.012;
   return rest([side*x,y,z])
  }
  panel(root,'Shoulder leather',leather,32,8,(i,u)=>scalePoint(i/8,u,0),side<0);
  // 外缘向内包折，伸手时能看见皮革断面。
  panel(root,'Folded edge',leather,32,3,(i,u)=>scalePoint(1-i*.007,u,-i*.0018),side<0);
  for(const u of [.17,.32,.5,.68,.83]){
   const stud=new T.SphereGeometry(.0044,10,6);
   stud.translate(...scalePoint(.855,u,.0008));rivets.push(stud)
  }
  panel(root,'Shoulder trim',gold,32,2,(i,u)=>scalePoint(.958+i*.021,u,.0009),side<0)
 }
 // 同侧铆钉合批，保留每枚铆钉的独立几何。
 const studs=new T.Mesh(mergeGeometries(rivets),gold);studs.name='Brass studs';root.add(studs);
 // 袖箍上、下沿铜条独立着色。
 for(const [x,end,r1,r2,mat] of [[55,62,6.25,3.24,leather],[55,55.5,6.4,6.35,gold],[61.4,62,3.63,3.36,gold]]){
  panel(root,'Cuff',mat,40,4,(i,u)=>{
   const a=2*Math.PI*u,r=T.MathUtils.lerp(r1,r2,i/4);
   return rest([side*T.MathUtils.lerp(x,end,i/4)/100,(135+r*Math.cos(a))/100,(r*1.12*Math.sin(a)-1.4)/100])
  },side<0,true)
 }
}
// 沿马甲领边铺设内襟，翻领从颈侧折向肩头。
export function addShirt(root,vertex,gold){
 for(const side of [-1,1]){
  arm(root,side,gold);
  panel(root,'Shirt front',linen,20,6,(i,u)=>{
   const p=vertex(i+3,0,side,false);
   return [side*(Math.abs(p.x)+.008)*u,p.y-Math.max(0,i-4)*.022*(1-u),p.z+.009-.014*u**4+.001*Math.cos(u*15)]
  },side<0);
  // 领尖、折线及内缘在各截面保持同向。
  const collar=[[2,131,17,2.1,131,17],[3.5,135,16,9,132,18],[5,139,12,10,137,14],[5.8,143,8,11,141,10],[6,146,4,10,144,5],[6.5,146,0,10,144,0]];
  panel(root,'Turned collar',linen,12,5,(i,u)=>{
   const [x,y,z,X,Y,Z]=collar[i];
   return [side*T.MathUtils.lerp(x,X,u)/100,T.MathUtils.lerp(y,Y,u)/100,(T.MathUtils.lerp(z,Z,u)+.65*Math.sin(Math.PI*u))/100]
  },side<0)
 }
}
