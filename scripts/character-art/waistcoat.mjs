// 浪人独立马甲，米制 Y 向上，裁片参数按编辑器正面标尺与原画腰线设置。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
import {GLTFExporter} from '../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import {writeFile} from 'node:fs/promises';
// 仅供 Node 下的二进制 GLB 打包使用。
globalThis.FileReader=class{
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
import {mergeGeometries} from '../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {brocade} from './brocade.mjs';
const model=new T.Group(),pi=Math.PI;
const cloth=new T.MeshStandardMaterial({map:brocade(),roughness:.75,side:T.DoubleSide,vertexColors:true});
const gold=new T.MeshStandardMaterial({color:0xde9b42,metalness:.56,roughness:.34});
const seam=new T.MeshStandardMaterial({color:0x46141b,roughness:.69});
// 各截面的高度、半宽、前后深度、领口起角和袖窿终角。
const rows=[[.998,.157,.118,.12,0,pi],[1.058,.14,.111,.112,0,pi],[1.125,.126,.103,.109,0,pi],[1.189,.137,.116,.109,0,pi],[1.226,.15,.148,.112,.197,pi],[1.258,.163,.161,.116,.29,pi],[1.303,.166,.154,.117,.345,1.29],[1.352,.168,.129,.113,.36,1.13],[1.398,.18,.095,.107,.39,1.06],[1.43,.18,.068,.086,.45,.91]];
// 前后裁片沿同一侧缝相接，肩带在肩顶闭合。
function vertex(i,j,side,back){
 const [h,r,f,b,start,end]=rows[i],u=j/36;
 const a=T.MathUtils.lerp(back?Math.max(0,(i-8)*.39):start,i===5?pi/2:i===6?1.29:Math.min(pi/2,end),u);
 // 袖窿底端沿体侧向下弯，给衬衫袖根留出开口。
 const drop=[0,0,0,0,.01,.031,.027,0,0,0][i]*u**5;
 const y=h-drop-(i===0&&!back?.041*Math.exp(-((u-.18)**2)/.023):0)-(i===9?.018*u:0);
 // 以侧面量得的身体中线为基准，胸前按左右弧面分别放量。
 const center=[.035,.028,.011,-.002,-.009,-.009,-.009,-.01,-.006,-.004][i];
 const front=[.185,.184,.173,.173,.192,.204,.205,.164,.114,.082][i];
 const rear=[.15,.129,.133,.16,.173,.175,.171,.164,.151,.122][i];
 const width=[.186,.167,.159,.169,.181,.173,.18,.187,.192,.198][i];
 const z=center+(back?-rear:front)*Math.cos(a)**(back?.74:.59);
 // 中线贴合衬衣，两侧保留胸省，避免门襟向外悬挑。
 const dart=back?0:[0,0,0,.015,.026,.014,.01,0,0,0][i]*Math.exp(-((a/.32)**2));
 return new T.Vector3(side*width*Math.sin(a),y,z-dart)
}
// 缝线沿真实三维边缘布置。
function piping(points,r,mat){
 const path=new T.CurvePath();
 for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));
 model.add(new T.Mesh(new T.TubeGeometry(path,points.length*3,r,7,false),mat))
}
for(const side of [-1,1]){
 const tops=[];
 for(const back of [false,true]){
 const base=rows.map((_,i)=>Array.from({length:37},(_,j)=>vertex(i,j,side,back)));
 // 加密纵向裁片，减少拟合时门襟的跨面拉伸。
 const lines=base.flatMap((r,i)=>i===base.length-1?[r]:Array.from({length:4},(_,k)=>r.map((p,j)=>p.clone().lerp(base[i+1][j],k/4))));
 tops.push(lines.at(-1));const v=[],c=[],uv=[],idx=[];
 for(const [i,row] of lines.entries())for(const [j,p] of row.entries()){
 // 按米制坐标投影，前后片沿身侧补偿横向弧长。
 uv.push((Math.abs(p.x)+.43*(.19-Math.abs(p.z)))/.17,(1.44-p.y)/.21);
 v.push(...p);const factor=j<2?.58:j===10?.76:1-.16*j/36;c.push(factor,factor,factor);
 const n=i*37+j;if(i&&j){if((side>0)!==back)idx.push(n-38,n-37,n,n-38,n,n-1);else idx.push(n-38,n,n-37,n-38,n-1,n)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();model.add(new T.Mesh(geo,cloth));
 // 门襟从下摆连续延伸到两侧领边。
 if(!back)piping(lines.slice(side===1?0:12).map(r=>r[0]),.002,gold);
 piping(lines[0],.002,gold);
 piping(lines.map(r=>r[10]),.0012,seam);piping(lines.slice(20).map(r=>r[36]),.0035,seam)
 }
 // 肩桥缝合前后片。
 const geo=new T.BufferGeometry(),v=[],idx=[];
 for(let i=0;i<=12;i++)for(let j=0;j<=36;j++){
 const p=tops[0][j].clone().lerp(tops[1][j],i/12);p.y+=.02*Math.sin(pi*i/12);v.push(...p);
 const n=i*37+j;if(i&&j){if(side>0)idx.push(n-38,n-37,n,n-38,n,n-1);else idx.push(n-38,n,n-37,n-38,n-1,n)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();model.add(new T.Mesh(geo,cloth.clone()));model.children.at(-1).material.vertexColors=false;model.children.at(-1).material.map=null;model.children.at(-1).material.color.setHex(0x791923)
}
// 纽扣跟随门襟弧度，凸面与铜圈分件。
for(let k=0;k<5;k++){
 // 按门襟实际长度等距分布五粒扣。
 const t=.28+k*.68,i=Math.floor(t);
 const {y:h,z}=vertex(i,0,1,false).lerp(vertex(i+1,0,1,false),t-i);
 const cap=new T.Mesh(new T.SphereGeometry(.009,16,10),gold);cap.scale.z=.48;cap.position.set(0,h,z+.004);model.add(cap);
 const rim=new T.Mesh(new T.TorusGeometry(.009,.0014,6,18),gold);rim.position.copy(cap.position);model.add(rim)
}
// 腰侧链节沿衣面自然下垂，交替旋转使相邻铜环互扣。
function chainPoint(t){
 const j=t*15,k=Math.floor(j);
 // 从中间的纽扣搭到侧腰，留出环身半径。
 const level=1.64-.5*t-.38*Math.sin(pi*t);
 const p=vertex(1,k,1,false).lerp(vertex(1,k+1,1,false),j-k);
 const q=vertex(2,k,1,false).lerp(vertex(2,k+1,1,false),j-k);
 p.lerp(q,level-1);p.z+=.005+.005*Math.sin(pi*t);
 return p
}
const links=[];
const link=new T.TorusGeometry(.0033,.00082,6,12);
for(let i=0;i<=22;i++){
 const t=i/22,ring=new T.Mesh(link,gold);
 ring.position.copy(chainPoint(t));ring.scale.x=1.36;
 const tangent=chainPoint(t+.001).sub(chainPoint(t)).normalize();
 ring.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),tangent);
 ring.rotateX(i%2?1.08:-.28);ring.updateMatrix();links.push(link.clone().applyMatrix4(ring.matrix))
}
// 链尾铆接到衣面，所有链节合并为一次绘制。
const pin=new T.SphereGeometry(.0048,12,8);
pin.translate(...chainPoint(1));
model.add(new T.Mesh(mergeGeometries([...links,pin]),gold));
import {addShirt} from './shirt.mjs';
if(process.argv.includes('--shirt'))addShirt(model,vertex,gold);
import {addCoat} from './coat.mjs';
if(process.argv.includes('--coat'))addCoat(model,gold,piping);
import {addBoots} from './boots.mjs';
// 下装必须单独导入 bottom 槽位，使脚踝和鞋底能绑定到小腿与足部。
if(process.argv.includes('--boots')){model.clear();addBoots(model,gold,piping)}
import {finishLeather} from './tannery.mjs';
if(process.argv.includes('--leather'))finishLeather(model);
import {rigCoat} from './coat-rig.mjs';
const animations=process.argv.includes('--armature')?rigCoat(model):[];
const bytes=await new GLTFExporter().parseAsync(model,{binary:true,animations});await writeFile(process.argv[2],new Uint8Array(bytes))
