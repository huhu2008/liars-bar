// 由同一张可平铺高度场派生皮革颜色、粗糙度和切线法线，避免高光与沟槽错位。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
const size=512;
// 周期格点噪声，固定种子使各版本可直接叠图比较。
function noise(x,y,n){
 const u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v);
 // 两次整数混合，重复边缘使用相同的随机数。
 function hash(a,b){
  let k=Math.imul(a%n,1597334677)^Math.imul(b%n,3812015801);
  k=Math.imul(k^(k>>>16),2246822519);return ((k^(k>>>13))>>>0)/4294967296
 }
 const s=T.MathUtils.smoothstep(u-i,0,1),t=T.MathUtils.smoothstep(v-j,0,1);
 return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j),hash(i+1,j),s),T.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),s),t)
}
// 细碎皮纹叠加大面积鞣色变化，粗糙度使用 glTF 的绿色通道。
function grain(){
 const height=new Float32Array(size*size),maps=Array.from({length:3},()=>new Uint8ClampedArray(size*size*4));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,fine=noise(x,y,256),pore=noise(x,y,96),mottle=noise(x,y,21);
  const crease=Math.exp(-Math.abs(noise(x,y,46)-.5)*19);
  const stain=52*(noise(x,y,6)-.5)+39*(mottle-.5)+32*(fine-.5)+28*(pore-.5)-18*crease;
  height[i]=.33*fine+.42*pore-.26*crease+.16*mottle;
  maps[0].set([200+stain,191+stain,178+stain,255],4*i);
  maps[1].set([255,184-.53*stain+28*crease,255,255],4*i)
 }
 // 跨边界采样，贴图拼接处也使用中心差分。
 const sample=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const v=new T.Vector3(sample(x-1,y)-sample(x+1,y),sample(x,y-1)-sample(x,y+1),1.65).normalize();
  maps[2].set([128+127*v.x,128+127*v.y,128+127*v.z,255],4*(y*size+x))
 }
 return maps.map((data,i)=>{
  const tex=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  tex.name=['Tanned hide','Hide roughness','Grain normals'][i];
  if(!i)tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;return tex
 })
}
// 按裁片网格展开，闭合筒面的缝合点复制法线，UV 分别取零和完整周长。
function unwrap(g,cols,closed){
 const p=g.attributes.position,rows=p.count/cols,width=cols+Number(closed),index=[],uv=[],colors=[];
 const ids=Array.from({length:rows*width},(_,k)=>Math.floor(k/width)*cols+k%width%cols);
 // 每行平均弧长确定纹理密度，避免随褶皱逐行跳动。
 const lengths=[0];
 for(let i=1;i<rows;i++){
  let sum=0;
  for(let j=0;j<cols;j++)sum+=new T.Vector3().fromBufferAttribute(p,i*cols+j).distanceTo(new T.Vector3().fromBufferAttribute(p,(i-1)*cols+j));
  lengths.push(lengths[i-1]+sum/cols)
 }
 let span=0;
 for(let k=1;k<ids.length;k++)if(k%width)span+=new T.Vector3().fromBufferAttribute(p,ids[k]).distanceTo(new T.Vector3().fromBufferAttribute(p,ids[k-1]));
 span/=rows;
 for(let k=0;k<ids.length;k++){
  const i=Math.floor(k/width),s=(k%width)/(width-1),t=lengths[i];
  uv.push(s*(closed?Math.max(1,Math.round(span/.31)):span/.31),t/.31);
  const edge=Math.min(t,lengths.at(-1)-t,closed?1:Math.min(s,1-s)*span);
  const wear=Math.exp(-edge/.004);
  colors.push(1+wear*.72,1+wear*.48,1+wear*.2)
 }
 // 仅跨缝三角形使用新顶点，保留原始法线和镜像绕序。
 if(closed){
  for(let i=0;i<g.index.count;i+=3){
   const tri=Array.from(g.index.array.slice(i,i+3)),wrap=tri.some(k=>k%cols===cols-1);
   for(const k of tri)index.push(k+Math.floor(k/cols)+(wrap&&k%cols===0?cols:0))
  }
  for(const key of ['position','normal']){
   const a=g.attributes[key];g.setAttribute(key,new T.Float32BufferAttribute(ids.flatMap(k=>[a.getX(k),a.getY(k),a.getZ(k)]),3))
  }
  g.setIndex(index)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}
// 同一套贴图跨服装实例复用，保留不同裁片的底色和光泽差异。
export function finishLeather(root){
 const [map,packed,normalMap]=grain(),cache=new Map();
 // 米色衬衣保留经纬线起伏，不使用皮革沟槽。
 const cotton=new Uint8ClampedArray(256*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const thread=5*Math.cos(i*Math.PI/2)+6*Math.cos(j*Math.PI/2)+18*(noise(i*2,j*2,18)-.5)+14*(noise(i*2,j*2,124)-.5);
  cotton.set([239+thread,232+thread,224+thread,255],4*(j*256+i))
 }
 const weave=new T.DataTexture(new Uint8Array(cotton.buffer),256,256);
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.colorSpace=T.SRGBColorSpace;weave.needsUpdate=true;
 const linen={'Gathered linen':-64,'Turned collar':13,'Shirt front':21};
 const grids={'Shoulder bridge':49,'Long coat':49,'Back yoke':25,'Pocket flap':17,Lapel:9,'Shoulder leather':33,'Leather shoulder lining':41,Cuff:-40,'Riding boot':-48,'Boot strap':-48,'Waist belt':-48,Breeches:-48,'Hip yoke':-48};
 for(const mesh of root.children){
  const n=grids[mesh.name]||linen[mesh.name],mat=mesh.material;
  // 在铜件曲面上按实际空间位置生成斑驳色差，保持各片泛光连续。
  if(mat.metalness>.4){
   const p=mesh.geometry.attributes.position,tones=[];
   for(let i=0;i<p.count;i++){
    const patina=.5+.5*Math.sin(173*p.getX(i)+2*Math.cos(238*p.getY(i))+Math.sin(309*p.getZ(i)));
    tones.push(.62+.38*patina,.48+.52*patina,.38+.62*patina)
   }
   mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
   mat.vertexColors=true;mat.metalness=.74;mat.roughness=.39;continue
  }
  if(!n||mat.metalness>.4)continue;
  unwrap(mesh.geometry,Math.abs(n),n<0);
  // 明确切线空间，使左右镜像裁片沿各自 UV 解释法线。
  mesh.geometry.computeTangents();
  if(linen[mesh.name]){
   mat.map=weave;mat.roughness=.92;continue
  }
  if(!cache.has(mat)){
   const copy=mat.clone();copy.color.multiplyScalar(1.48);
   Object.assign(copy,{map,metalnessMap:packed,roughnessMap:packed,normalMap,roughness:Math.min(1,mat.roughness*1.43),vertexColors:true});
   copy.normalScale.setScalar(mat.roughness>.8?.23:.42);cache.set(mat,copy)
  }
  mesh.material=cache.get(mat)
 }
}
