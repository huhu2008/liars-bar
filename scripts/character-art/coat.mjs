// 浪人长外套，按原画保留前开口、分叉后摆、翻驳领和铜边。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
const hide=new T.MeshStandardMaterial({color:0x523424,roughness:.63,side:T.DoubleSide});
const facing=new T.MeshStandardMaterial({color:0x74472c,roughness:.55,side:T.DoubleSide});
const crimson=new T.MeshStandardMaterial({color:0x681d19,roughness:.81,side:T.FrontSide});
// 高度、半宽、前深、后深、开口角。尺寸采用厘米。
const cuts=[[140,18,15,16,32],[136,19,19,18,32],[131,20,22,19,29],[126,20,23,20,28],[120,18.8,21,19,28],[113,18,20,17,28],[106,19,22,16,30],[99,21,24,16,32],[92,23,24,18,35],[85,24,24,19,39],[75,23,23,22,39],[61,25,23,25,42],[52,27,24,27,47],[42,29,25,29,51]];
// 统一处理镜像缝线、顺序与法线。
function surface(root,name,material,side,n,m,sample){
 const points=[],ids=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  points.push(...sample(i/n,j/m));
  const k=i*(m+1)+j;
  if(i&&j){
   const a=k-m-2,b=a+1,c=k-1;
   if(side>0)ids.push(a,c,k,a,k,b);else ids.push(a,b,k,a,k,c)
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(ids);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,material);mesh.name=name;root.add(mesh);return mesh
}
// 由一组横截面连续放样，保留前短后长的衣摆。
function coatPoint(side,t,u){
 const h=t*(cuts.length-1),i=Math.min(cuts.length-2,Math.floor(h));
 const [y,w,f,b,start]=cuts[i].map((v,j)=>T.MathUtils.lerp(v,cuts[i+1][j],h-i));
 const fall=T.MathUtils.smoothstep(t,.59,1);
 const a=T.MathUtils.lerp((start+34*fall)*Math.PI/180,Math.PI-.16*fall**2,u);
 const fold=fall*(1.1*Math.sin(17*u+.7*t)+.72*Math.sin(29*u));
 // 肩线向后领抬升，前襟保持开口，腰侧为手指留出空隙。
 const shoulder=4.7*u*(1-T.MathUtils.smoothstep(t,0,.16));
 const height=y+shoulder+fall*(18*(1-u)**3+8*u**8+3*Math.cos(u*13));
 const tuck=2.2*Math.exp(-(((y-89)/10)**2))*Math.sin(a)**4;
 const x=(w+fold-tuck)*Math.sin(a),z=(Math.cos(a)>0?f+1.1:b+1.3-1.4*(1-T.MathUtils.smoothstep(t,0,.155)))*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.69+fold*Math.cos(a);
 return new T.Vector3(side*x/100,height/100,z/100)
}
// 两段翻领分别放样，领口尖角独立于胸前长襟。
function lapel(side,rows,t,u){
 const s=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(s));
 const [x,y,z,X,Y,Z]=rows[i].map((v,k)=>T.MathUtils.lerp(v,rows[i+1][k],s-i));
 return new T.Vector3(side*T.MathUtils.lerp(x,X,u)/100,T.MathUtils.lerp(y,Y,u)/100,(T.MathUtils.lerp(z,Z,u)+.8*Math.sin(Math.PI*u))/100)
}
// 铜边复用原裁片坐标，保证转角处不脱离衣面。
export function addCoat(root,gold,piping){
 for(const side of [-1,1]){
  const shell=surface(root,'Long coat',hide,side,52,48,(t,u)=>coatPoint(side,t,u));
  // 内衬使用内向绕序，与皮面分离两毫米，避免试穿工具复用同一网格。
  shell.material.side=T.FrontSide;
  surface(root,'Wine lining',crimson,-side,52,48,(t,u)=>{
   const p=coatPoint(side,t,u);p.x*=.991;p.z*=.991;return p
  });
  piping(Array.from({length:53},(_,i)=>coatPoint(side,i/52,0)),.002,gold);
  piping(Array.from({length:49},(_,i)=>coatPoint(side,1,i/48)),.002,gold);
  // 肩顶从开襟上缘连续收至领座，沿颈部保留弧形开口。
  function shoulder(t,u){
   const a=.75+u*(Math.PI-.75);
   const neck=new T.Vector3(side*.072*Math.sin(a),1.459-.018*(1-u),.079*Math.cos(a));
   const q=coatPoint(side,0,u).lerp(neck,t);
   q.y+=.011*Math.sin(Math.PI*t);return q
  }
  surface(root,'Shoulder bridge',facing,-side,10,48,shoulder);
  // 后肩覆片压住马甲肩带，沿肩胛形成浅弧。
  function yoke(t,u){
   const p=coatPoint(side,t*(.16+.052*u),.52+.48*u);
   p.z-=.006;p.x*=1.015;return p
  }
  surface(root,'Back yoke',facing,side,12,24,yoke);
  piping(Array.from({length:25},(_,i)=>yoke(1,i/24)),.0017,gold);
  // 前腰斜盖袋沿外皮弧度放样。
  function pocket(t,u){
   const p=coatPoint(side,.475+.045*t-.039*u,.034+.214*u);
   p.x*=1.035;p.z*=1.04;return p
  }
  surface(root,'Pocket flap',facing,side,4,16,pocket);
  piping(Array.from({length:17},(_,i)=>pocket(1,i/16)),.0016,gold);
  const button=new T.Mesh(new T.SphereGeometry(.006,12,8),gold);
  button.position.copy(pocket(.57,.5));root.add(button);
  const leaves=[[[6,146,6,12,147,5],[7,142,11,17,143,10],[8,137,18,12,138,17]],[[8,138,18,12,138,17],[7.6,134,22,16,134,19],[8,129,24,13.5,126,22.7],[8.6,117,20,9,117,20]]];
  for(const rows of leaves){
   surface(root,'Lapel',facing,side,18,8,(t,u)=>lapel(side,rows,t,u));
   piping(Array.from({length:19},(_,i)=>lapel(side,rows,i/18,1)),.0023,gold)
  }
 }
}
