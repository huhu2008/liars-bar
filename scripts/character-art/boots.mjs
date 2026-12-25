// 浪人骑装，截面顺序为高度、中心横坐标、纵深、左右半径、前后半径，单位厘米。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
const pants=new T.MeshStandardMaterial({color:0x452e26,roughness:.84,side:T.DoubleSide});
const boot=new T.MeshStandardMaterial({color:0x38221d,roughness:.49,side:T.DoubleSide});
const strap=new T.MeshStandardMaterial({color:0x75452a,roughness:.62,side:T.DoubleSide});
const sole=new T.MeshStandardMaterial({color:0x211815,roughness:.83,side:T.DoubleSide});
// 由站姿映射到试穿模板，沿膝踝逐渐增加外展量。
function legPoint(x,y,z){
 const f=1-T.MathUtils.smoothstep(y,0,84),side=Math.sign(x);
 // 脚尖顺着脚掌外转，避免鞋底内缘跨过两腿的拟合分界。
 const toe=(1-T.MathUtils.smoothstep(y,7,16))*Math.max(0,z)*.27;
 const calf=T.MathUtils.smoothstep(y,7,22)*(1-T.MathUtils.smoothstep(y,34,48));
 return new T.Vector3((side*Math.max(.04-.48*T.MathUtils.smoothstep(y,68,76),Math.abs(x)+1.8*f+.25-.7*T.MathUtils.smoothstep(y,54,76)+toe))*.01,(y)*.01,(z-0.6*f+.4+2.8*(1-T.MathUtils.smoothstep(y,5,11))*T.MathUtils.smoothstep(z,4,19)-.35*calf)*.01)
}
// 连续闭环共用缝边法线，左右腿镜像时反转绕序。
function rings(root,name,material,side,rows,fold=0){
 const points=[],indices=[],n=48;
 for(const [i,[y,x,z,w,d]] of rows.entries())for(let j=0;j<n;j++){
  const a=j*2*Math.PI/n;
  const r=fold*Math.sin(i*2.37+2.6*Math.sin(a)+.6*Math.cos(3*a))*Math.sin(i*Math.PI/(rows.length-1));
  const ease=x&&y>10&&y<43?0.4:0;
  const q=side*Math.max(x?2.2-2.16*T.MathUtils.smoothstep(y,52,76):-100,x+(w+r+ease+(material===pants&&x?.55:0))*Math.sin(a)),h=y+r*.46,b=z+(d+r+ease+(material===pants&&x?1.8:0))*Math.cos(a);
  if(x)points.push(...legPoint(q,h,b));else points.push(q*.01,h*.01,b*.01)
  const k=i*n+j,l=i*n+(j+1)%n;
  if(i)indices.push(...(side>0?[k,l,k-n,l,l-n,k-n]:[k,k-n,l,l,k-n,l-n]))
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,material);m.name=name;root.add(m)
}
// 四边圆管铜扣，贴合腰带或靴带的正面。
function buckle(piping,gold,x,y,z,w,h){
 // 腰扣固定在腰围上，靴扣跟随足踝坐标变换。
 const project=(u,v,d)=>y<60?legPoint(u,v,d):new T.Vector3(u/100,v/100,d/100);
 const pts=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>project(x+u*w,y+v*h,z));
 piping(pts,.0027,gold);piping([project(x-w,y,z),project(x+.55*w,y,z+.35)],.002,gold)
}
// 膝内收、胫骨略向后，按原画在小腿上段和脚踝增加皮带。
export function addBoots(root,gold,piping){
 rings(root,'Hip yoke',pants,1,[[102,0,3,18,17],[95,0,3,20,17],[89,0,2,21,16],[84,0,2,20,15],[80,0,3,15,13],[77,0,3,9,10],[76,0,3,1,1]]);
 rings(root,'Waist belt',strap,1,[[99,0,3,20,19],[98,0,3,20.4,19.4],[93,0,3,21,19.4],[92,0,3,20.8,19]]);
 buckle(piping,gold,0,95.5,22.7,3.8,3.3);
 for(const side of [-1,1]){
  rings(root,'Breeches',pants,side,[[91,10,2,9,13],[85,10,2,11,15],[80,10,2,11,14],[76,10,2,10.7,13],[72,10,2,10.1,12],[68,10,2,9.4,11.5],[63,10,2,8.8,11],[60,10,2,8.4,10],[57,10,2,8,9.6],[54,10,2,7.7,9],[51,10,2,7.7,8.7],[48,10,2,7.4,8.5],[45,10,2,7.2,8],[42,10,1,7,8],[38,10,0,6.8,7]],.85);
  rings(root,'Riding boot',boot,side,[[43,10,1,8.2,9],[41,10,1,8.4,9.4],[38,10,0,8,9],[34,10,-1,8,9.2],[30,10,-1,7.8,9],[26,10,-1,7,8],[22,10,-1,6.5,7.3],[18,10,-1,6,7],[15,10,-1,6,7],[12,10,0,6,7],[10,10,1,6.1,8],[8,10,4,6.7,11.5],[6,10,7,7.2,15],[3,10,7,7.3,15.5],[1,10,7,7.1,15]],.38);
  rings(root,'Welt sole',sole,side,[[2.5,10,7,7.6,15.9],[.1,10,7,7.7,16],[-.5,10,7,7.45,15.8],[-.5,10,7,0,0]]);
  for(const [y,z,w,d] of [[41,1,8.7,9.8],[35,-1,8.6,9.9],[18,-1,6.7,7.6],[12,0,6.7,7.8]]){
   rings(root,'Boot strap',strap,side,[[y+1.5,10,z,w,d],[y,10,z,w+.2,d+.2],[y-1.5,10,z,w,d]]);
   buckle(piping,gold,side*12,y,z+d+.68,1.8,1.42)
  }
 }
}
