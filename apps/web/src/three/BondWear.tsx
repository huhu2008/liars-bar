import { useEffect, useState } from 'react';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadCareer } from '../career';
import type { ModelKey } from './models';

type Point=[number,number,number];
const anchor={
  fox:['Baked','mixamorigSpine1'],raven:['Material_0','head'],
  cat:['cat-reference-surface','spine'],boar:['boar-reference-surface','spine'],
  mage:['mage-reference-detail','seatedSpine'],rogue:['rogue-reference-surface','root'],
} as const;

// 在原有材质的绑定空间给布料染色。沿原模型的褶皱、光影和蒙皮运动，不另挂硬板。
const dyes:Partial<Record<ModelKey,string>>={
  cat:`
    float seam=abs(bondP.x)-.21*max(0.,.38-bondP.y);
    float dye=smoothstep(.03,.08,bondP.y)*(1.-smoothstep(.386,.416,bondP.y))*
      (1.-smoothstep(.29,.32,abs(bondP.x)))*smoothstep(.003,.016,seam);
    vec3 velvet=mix(vec3(.028,.40,.57),vec3(.055,.22,.51),smoothstep(.1,.3,abs(bondP.x)));
    dyeColor=mix(velvet,vec3(.98,.62,.21),1.-smoothstep(.005,.009,abs(seam-.024))); `,
  boar:`
    float seam=.265-.153*max(0.,bondP.y)-abs(bondP.x);
    float dye=smoothstep(.045,.09,bondP.z)*smoothstep(-.42,-.40,bondP.y)*
      (1.-smoothstep(.432,.437,bondP.y))*smoothstep(.0,.009,seam);
    dyeColor=mix(vec3(.45,.068,.034),vec3(.97,.58,.22),
      (1.-smoothstep(.002,.005,abs(seam-.018)))*step(.3,fract(bondP.y*54.))); `,
  raven:`
    float dye=smoothstep(.753,.775,bondP.y);
    dyeColor=mix(vec3(.032,.049,.08), vec3(.47,.12,.065),1.-smoothstep(.008,.011,abs(bondP.y-.811))); `,
};

/** 装备时继承当前角色的面部和衣料着色，卸下只移除本层。 */
function dyeCloth(mesh:T.SkinnedMesh,species:ModelKey){
  const mask=dyes[species];
  const prior=mesh.material;
  if(!mask || Array.isArray(prior)) return;
  const local=prior.clone();
  local.customProgramCacheKey=()=>prior.customProgramCacheKey()+'-bond-'+species;
  local.onBeforeCompile=(shader,renderer)=>{
    prior.onBeforeCompile(shader,renderer);
    shader.vertexShader='varying vec3 bondP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbondP=position;');
    shader.fragmentShader='varying vec3 bondP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 dyeColor;
      ${mask}
      float clothLight=dot(diffuseColor.rgb,vec3(.52,.36,.12));
      diffuseColor.rgb=mix(diffuseColor.rgb,dyeColor*(.035+1.55*clothLight),dye*.95);`);
  };
  mesh.material=local;
  return ()=>{if(mesh.material===local)mesh.material=prior;local.dispose()};
}

/** 同一附件的弧线、压边与金属铆钉合并绘制；符文单独发光。 */
function makeGift(species:ModelKey,seated:boolean){
  const parts:T.BufferGeometry[]=[];
  const gold=0xf8bc55,bronze=0x99612d,ink=0x241824;
  /** 给配件写顶点色，并统一索引格式后合批。 */
  function put(shape:T.BufferGeometry,color:number){
    const c=new T.Color(color);
    const g=shape.index?shape.toNonIndexed():shape;
    if(g!==shape)shape.dispose();
    const array=new Float32Array(g.getAttribute('position').count*3);
    for(let i=0;i<array.length;i+=3)c.toArray(array,i);
    g.setAttribute('color',new T.BufferAttribute(array,3));
    parts.push(g);
  }
  /** 弯曲金属丝和皮绳共享圆截面。 */
  function cord(points:Point[],radius:number,color=gold){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    put(new T.TubeGeometry(path,Math.max(4,points.length*3),radius,6,false),color);
  }
  /** 铆钉、表盘和胸针使用不同厚度的圆面。 */
  function disc(p:Point,r:number,color:number,depth=.005,sides=24){
    put(new T.CylinderGeometry(r,r,depth,sides).rotateX(Math.PI/2).translate(...p),color);
  }
  /** 镶边圆环共用低面数截面。 */
  function ring(p:Point,r:number,width:number,color=gold){
    put(new T.TorusGeometry(r,width,6,32).translate(...p),color);
  }
  const group=new T.Group();
  group.name='BondWear-'+species;
  if(species==='fox'){
    // 表壳斜贴在马甲上，时针、分针与十二刻度保留独立轮廓。
    group.position.set(.068,.294,.346); group.rotation.y=.39;
    disc([0,0,0],.044,bronze,.014);disc([0,0,.008],.038,0xffebbd);
    ring([0,0,.009],.041,.004);ring([0,.051,0],.009,.0025);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      put(new T.BoxGeometry(.0025,i%3?.005:.009,.002).rotateZ(-a).translate(.031*Math.sin(a),.031*Math.cos(a),.012),ink);
    }
    cord([[0,0,.014],[.016,.014,.014]],.0019,ink);
    cord([[0,0,.014],[-.01,.026,.014]],.0015,ink);
    disc([0,0,.015],.0035,bronze);
    cord([[0,.06,0],[-.018,.036,.003],[-.067,.03,.008],[-.112,.074,-.028]],.002);
  }else if(species==='raven'){
    // 原礼帽加黑羽、红缎和黄铜夹，头骨转动时整组跟随。
    group.position.set(.017,.80,.145);
    for(let i=0;i<3;i++){
      const angle=.24+i*.28;
      const length=.127-i*.016;
      put(new T.SphereGeometry(.018,10,8).scale(1,length/.036,.22).translate(0,length/2,0).rotateZ(-angle).translate(0,0,i*.003),[0x141626,0x26414d,0x171c28][i]!);
      cord([[0,0,.005+i*.003],[Math.sin(angle)*length*.92,Math.cos(angle)*length*.92,.005+i*.003]],.0011,0x647883);
    }
    disc([0,0,.009],.014,gold,.007);disc([0,0,.014],.009,0x8e1520);
  }else if(species==='boar'){
    // 皮质围裙上沿有两颗扣和一块刻有十字刀纹的铭牌。
    cord([[-.18,.409,.151],[-.10,.405,.183],[0,.40,.199],[.10,.405,.183],[.18,.409,.151]],.005);
    for(const s of [-1,1])disc([s*.152,.385,.187],.015,gold,.009);
    group.position.set(0,0,.004);
    disc([0,.32,.251],.041,bronze,.012,6);
    for(const s of [-1,1])put(new T.BoxGeometry(.012,.058,.01).rotateZ(s*.66).translate(0,.32,.263),gold);
  }else if(species==='cat'){
    group.position.set(0,.32,.303);
    ring([0,0,0],.039,.006);disc([0,0,.004],.032,0x23d6c8,.013,8);
    for(const s of [-1,1])cord([[s*.04,0,0],[s*.12,-.031,-.015],[s*.21,.012,-.074]],.004);
  }else if(species==='mage'){
    group.position.set(0,.403,.177);
    ring([0,0,0],.055,.0025,0x68dcff);
    cord([[0,.048,.001],[.027,0,.001],[0,-.048,.001],[-.027,0,.001],[0,.048,.001]],.0028,0x8af5ff);
    for(const s of [-1,1])cord([[s*.034,.023,0],[0,0,0],[s*.034,-.023,0]],.002,0xb9faff);
    disc([0,0,.003],.008,0xfef8c3,.006,6);
  }else{
    // 站姿和坐姿使用不同的绑定原点，刀鞘贴腰斜向身后，避开持牌侧。
    const z=seated?-.464:.19;
    group.position.set(.106,.35,z);
    put(new T.BoxGeometry(.043,.048,.012).translate(0,.023,-.004),0x862328);
    disc([0,0,.005],.033,bronze,.008,6);ring([0,0,.013],.025,.003);
    put(new T.BoxGeometry(.019,.019,.008).rotateZ(.785).translate(0,0,.014),gold);
    const sheath=new T.Group();
    sheath.position.set(.103,-.148,-.119);sheath.rotation.set(.65,0,.22);
    const leather=new T.MeshStandardMaterial({color:0x492323,roughness:.69});
    const shell=new T.Mesh(new T.CylinderGeometry(.021,.014,.356,10),leather);
    sheath.add(shell);
    for(const y of [-.168,.092,.158]){
      const collar=new T.Mesh(new T.CylinderGeometry(y<0?.017:.023,y<0?.017:.023,.015,10),new T.MeshStandardMaterial({color:bronze,metalness:.5,roughness:.46}));
      collar.position.y=y;sheath.add(collar);
    }
    group.add(sheath);
  }
  const merged=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.4,
    emissive:species==='mage'?0x209abe:0x000000,emissiveIntensity:species==='mage'?1.4:0});
  group.add(new T.Mesh(merged,material));
  return group;
}

/** 使用各自原模型的逆绑定矩阵定位，避免世界坐标写死导致换座漂浮。 */
export function mountGift(model:T.Object3D,species:ModelKey,seated:boolean){
  const [material,standard]=anchor[species];
  let surface:T.SkinnedMesh|undefined;
  model.traverse(node=>{
    const mesh=node as T.SkinnedMesh;
    if(mesh.isSkinnedMesh && !Array.isArray(mesh.material) && mesh.material.name===material && (!surface || mesh.geometry.attributes.position!.count>surface.geometry.attributes.position!.count))surface=mesh;
  });
  if(!surface)return;
  const boneName=!seated&&species==='mage'?'root':standard;
  const i=surface.skeleton.bones.findIndex(bone=>bone.name===boneName);
  if(i<0)return;
  const frame=new T.Group();
  frame.matrixAutoUpdate=false;
  frame.matrix.multiplyMatrices(surface.skeleton.boneInverses[i]!,surface.bindMatrix);
  const item=makeGift(species,seated);
  frame.add(item);
  surface.skeleton.bones[i]!.add(frame);
  const restore=dyeCloth(surface,species);
  // 不释放 GLB 自带的材质、贴图或骨骼。只释放本次挂载生成的物品。
  return ()=>{
    restore?.();
    frame.removeFromParent();
    frame.traverse(node=>{
      if(node instanceof T.Mesh){ node.geometry.dispose();node.material.dispose(); }
    });
  };
}

/** 同步收藏按钮与已存在的预览。装备选择不进入规则引擎。 */
export function BondWear({model,species,seated}:{model:T.Object3D;species:ModelKey;seated:boolean}){
  const [wearing,setWearing]=useState(()=>loadCareer().outfits.includes(species));
  useEffect(()=>{
    /** 更新当前角色并在离开预览时解除订阅。 */
    const sync=()=>setWearing(loadCareer().outfits.includes(species));
    sync();
    window.addEventListener('liars:outfit',sync);
    return ()=>window.removeEventListener('liars:outfit',sync);
  },[species]);
  useEffect(()=>wearing?mountGift(model,species,seated):undefined,[wearing,model,species,seated]);
  return null;
}
