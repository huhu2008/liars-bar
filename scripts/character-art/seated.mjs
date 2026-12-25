// 桌边服装使用独立坐姿裁片，保持站姿文件不变。
import * as T from 'three';
const smooth=T.MathUtils.smoothstep;
// 从大腿横截面沿膝盖圆弧转到小腿，保留靴筒、靴扣和鞋底相对位置。
function seatLeg(p){
 const h=p.y,t=smooth(h,.423,.583),angle=t*1.45;
 const spread=1-smooth(h,.45,.89);
 const axisZ=.401-.049*(1-smooth(h,0,.435))-.362*Math.max(0,(h-.505)/.39);
 const axisY=h<.43?h+.28+.035*smooth(h,0,.43):.745+.081*(1-Math.exp(-12*(h-.43)))+.068*Math.max(0,h-.54);
 const depth=p.z-.02*t;
 p.x+=Math.sign(p.x)*.043*spread;
 p.z=axisZ+depth*Math.cos(angle);
 p.y=axisY+depth*Math.sin(angle)
}
// 后摆向座椅两侧垂落，前襟随腿根外翻。
function seatTail(p){
 const drop=1-smooth(p.y,.64,.948);
 const front=smooth(p.z,-.145,.083);
 // 椅面内的后摆沿座面折起，越过左右椅缘后再自然下垂。
 const restY=p.y;
 p.x+=Math.sign(p.x)*drop*front*.056;
 p.z-=drop*(.059+.079*front);
 p.y+=front*.105*(1-smooth(p.y,.79,.94));
 const support=1-smooth(Math.abs(p.x),.289,.338);
 if(p.y<.80){
  const back=smooth(.80-restY,0,.36);
  p.y=T.MathUtils.lerp(p.y,.792+.009*Math.cos(16*p.x)+.008*back,support);
  p.z+=support*back*.29;
 }
}
// 遍历一次网格，避免多个材质共享顶点时重复变形。
export function seatOutfit(upper,lower){
 const done=new Set();
 for(const layer of [upper,lower])layer.traverse(m=>{
  if(!m.isMesh||done.has(m.geometry))return;
  done.add(m.geometry);
  const g=m.geometry,pos=g.attributes.position;
  g.computeBoundingBox();
  const legs=layer===lower;
  if(legs&&g.boundingBox.max.y>.917)return;
  // 仅处理外套骨架的裁片，手模坐标相对手腕，不能按世界高度变形。
  if(!legs&&(!m.isSkinnedMesh||m.skeleton.bones[0].name!=='CoatRoot'||g.boundingBox.min.y>.94))return;
  const p=new T.Vector3();
  for(let k=0;k<pos.count;k++){
   p.fromBufferAttribute(pos,k);
   if(legs)seatLeg(p);else seatTail(p);
   pos.setXYZ(k,...p)
  }
  pos.needsUpdate=true;g.computeVertexNormals();if(g.attributes.tangent)g.computeTangents();g.computeBoundingBox();g.computeBoundingSphere()
 });
 upper.add(lower);upper.position.y=-.271;upper.updateMatrixWorld(true)
}
