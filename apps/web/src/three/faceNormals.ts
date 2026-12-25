import * as THREE from 'three';

/** 只在实例私有法线上修复重复顶点的明暗断层，权重由各角色的绑定空间决定。 */
export function smoothFaceNormals(geometry:THREE.BufferGeometry,weight:(x:number,y:number,z:number)=>number,protectCreases=false){
 const {position:rest,normal:normals}=geometry.attributes;
 if(!rest||!normals)return;
 const direction=new THREE.Vector3(),source=new THREE.Vector3();
 // 原网格沿 UV 岛和三角形拆点，按绑定位置共享面法线，不合并 UV、骨权重或眼睑。
 const groups=new Map<string,{sum:THREE.Vector3,vertices:number[],fade:number}>();
 for(let i=0;i<rest.count;i++){
  const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i);
  const fade=weight(x,y,z);
  if(fade<=0)continue;
  const key=x+','+y+','+z;
  let group=groups.get(key);
  if(!group){
   group={sum:new THREE.Vector3(),vertices:[],fade};
   groups.set(key,group);
  }
  group.sum.add(source.fromBufferAttribute(normals,i));
  group.vertices.push(i);
 }
 for(const {sum,vertices,fade} of groups.values()){
  // 避免折回的正反面互相抵消，保留轮廓硬边。
  if(vertices.length<2||sum.lengthSq()<.16*vertices.length*vertices.length)continue;
  sum.normalize();
  for(const i of vertices){
   direction.fromBufferAttribute(normals,i);
   const aligned=direction.dot(sum);
   if(aligned<0)continue;
   // 衣料折回处的法线偏离平均值较大，渐退平滑权重以保留翻领和缝边的棱线。
   const blend=protectCreases?fade*THREE.MathUtils.smoothstep(aligned,.68,.93):fade;
   direction.lerp(sum,blend).normalize();
   normals.setXYZ(i,direction.x,direction.y,direction.z);
  }
 }
}
