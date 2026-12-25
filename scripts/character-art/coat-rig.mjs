// 自制上装的米制骨架，前方为 +Z，使用导入模板原始斜臂姿势绑定。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
const V=T.Vector3,Q=T.Quaternion;
const sleeves=new Set(['Gathered linen','Leather shoulder lining','Shoulder leather','Folded edge','Shoulder trim','Brass studs','Cuff']);
// 由衣袖中心线推导肩肘位置，左右臂分别计算世界旋转。
export function rigCoat(model){
 const bones=[],sides=[];
 // 所有枢轴由世界坐标转为父节点局部坐标。
 function joint(name,parent,world){
  const b=new T.Bone();b.name=name;b.position.copy(world).sub(parent.getWorldPosition(new V()));
  parent.add(b);bones.push(b);return b
 }
 const pelvis=joint('CoatRoot',model,new V(0,.93,0)),chest=joint('CoatChest',pelvis,new V(0,1.08,0));
 for(const s of [-1,1]){
  const start=new V(.17*s,1.36,-.008),mid=new V(.333*s,1.181,.006),end=new V(.488*s,.987,.14);
  const upper=joint(s<0?'UpperR':'UpperL',chest,start),lower=joint(s<0?'ForearmR':'ForearmL',upper,mid);
  sides.push({s,start,mid,end,upper,lower})
 }
 model.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(bones);
 for(const mesh of [...model.children]){
  if(!mesh.isMesh)continue;
  mesh.updateMatrix();const geo=mesh.geometry.clone().applyMatrix4(mesh.matrix);
  const pos=geo.attributes.position,idx=[],weights=[];
  const arm=sleeves.has(mesh.name),p=new V();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i);
   let a=0,b=1,w=T.MathUtils.smoothstep(p.y,.97,1.22);
   if(arm){
    const {s,start,mid,upper,lower}=sides[Number(p.x>0)];
    // 沿上臂轴渐变，肘部弯曲时同一截面使用近似一致的角度。
    const distance=(Math.abs(p.x)-.17)*.707+(1.36-p.y)*.707;
    const elbow=mid.distanceTo(start);
    a=bones.indexOf(upper);b=bones.indexOf(lower);
    w=mesh.name==='Cuff'?1:mesh.name==='Gathered linen'?T.MathUtils.smoothstep(distance,elbow-.074,elbow+.078):0;
    if(distance<.074){b=a;a=1;w=T.MathUtils.smoothstep(distance,-.04,.074)}
   }
   idx.push(a,b,0,0);weights.push(1-w,w,0,0)
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const part=new T.SkinnedMesh(geo,mesh.material);part.name=mesh.name;model.remove(mesh);model.add(part);part.bind(skeleton,new T.Matrix4())
 }
 // 先抬肘再伸腕，出牌末段减速，收手阶段按相反顺序回位。
 function take(play){
  const duration=play?2:4,frames=play?60:120,times=[],keys=bones.map(()=>[]);
  for(let i=0;i<=frames;i++){
   const t=i/frames,breath=Math.sin(t*Math.PI*2);
   times.push(t*duration);
   const reach=play?T.MathUtils.smoothstep(t,.08,.49)*(1-T.MathUtils.smoothstep(t,.55,.98)):0;
   const elbow=play?T.MathUtils.smoothstep(t,0,.38)*(1-T.MathUtils.smoothstep(t,.64,1)):0;
   keys[1].push(...new Q().setFromEuler(new T.Euler(.055+.011*breath+.095*reach,-.11*elbow,0)));
   for(const {s,start,mid,end,upper,lower} of sides){
    const lead=s<0?1:0;
    const u=new V(s*.20,-.92+.41*elbow*lead,.34+.62*elbow*lead).normalize();
    const f=new V(-s*(.42-.24*reach*lead),.31+.045*breath-.46*reach*lead,.89).normalize();
    const qu=new Q().setFromUnitVectors(mid.clone().sub(start).normalize(),u);
    const qf=new Q().setFromUnitVectors(end.clone().sub(mid).normalize(),f);
    keys[bones.indexOf(upper)].push(...qu);keys[bones.indexOf(lower)].push(...qu.clone().invert().multiply(qf))
   }
  }
  return new T.AnimationClip(play?'play':'idle',duration,bones.slice(1).map((b,i)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,keys[i+1])))
 }
 return [take(false),take(true)]
}
