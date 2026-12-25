import {mountRavenHat} from './ravenHat';
import * as THREE from 'three';

type RavenBody=THREE.SkinnedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;

/** 以原网格的头骨权重和颊部轮廓确定羽根，羽轴与左右两片羽瓣合并到一个蒙皮网格。 */
function throatFeathers(body:RavenBody){
 const a=body.geometry.attributes;
 const head=body.skeleton.bones.findIndex(b=>b.name==='head');
 const roots=new Map<string,number>();
 const compact=((body.material.map?.image as {width?:number}|undefined)?.width??2048)<=768;
 // 轻量版把长轴细分留给轮廓，用更密的羽根替代少量过宽的羽瓣。
 const spacing=compact?.012:.011;
 const segments=compact?4:6;
 for(let i=0;i<a.position.count;i++){
  const x=a.position.getX(i)+.041,y=a.position.getY(i),z=a.position.getZ(i);
  // 喙的开合区、眼眶、礼帽和胸针周围不生长羽片。
  if(y<.578||y>.705||z>.157||Math.abs(x)<.042&&z>.075)continue;
  // 下颊过渡到颈部时沿用原网格的混合权重。避开中线，避免羽尖垂入领结。
  const jawline=y>.605&&y<.657&&Math.abs(x)>.044&&z>.085;
  if(a.skinIndex.getX(i)!==head||a.skinWeight.getX(i)<(jawline?.52:.74))continue;
  const outside=x*a.normal.getX(i)+(z-.063)*a.normal.getZ(i);
  if(outside<(jawline?.016:.036))continue;
  const angle=Math.atan2(x,z-.063);
  const ring=Math.floor((y-.578)/spacing);
  const cell=ring+'-'+Math.round(angle*.078/spacing+(ring%2)*.5);
  const prev=roots.get(cell);
  if(prev===undefined||Math.hypot(x,z-.063)>Math.hypot(a.position.getX(prev)+.041,a.position.getZ(prev)-.063))roots.set(cell,i);
 }
 const pos:number[]=[],uv:number[]=[],index:number[]=[],bones:number[]=[],weights:number[]=[],colors:number[]=[];
 // 近景细分羽瓣横截面，轻量模型保留三列。
 const edges=compact?[-1,0,1]:[-1,-.5,0,.5,1];
 const root=new THREE.Vector3(),normal=new THREE.Vector3(),side=new THREE.Vector3(),point=new THREE.Vector3();
 const down=new THREE.Vector3(0,-1,0);
 for(const i of roots.values()){
  root.fromBufferAttribute(a.position,i);
  normal.set(root.x+.041,0,root.z-.063).normalize();
  side.crossVectors(down,normal);
  const seed=Math.sin(root.x*218+root.y*177+root.z*841);
  const len=(.031+.009*seed)*(root.y>.664?.82:1.12);
  // 越靠近下颌，羽片越宽，向前包住颊侧；上下两端平滑回到原有轮廓。
  const mantle=THREE.MathUtils.smoothstep(root.y,.596,.624)*(1-THREE.MathUtils.smoothstep(root.y,.65,.68))
   *THREE.MathUtils.smoothstep(root.z,.078,.119);
  const width=spacing*(.65+.09*seed+.27*mantle);
  const start=pos.length/3;
  for(let j=0;j<=segments;j++){
   const v=j/segments;
   // 羽轴末端以锐角收束，左右边缘分别缺刻，避免规则的鳞片状轮廓。
   const w=width*(.012+.988*Math.pow(Math.sin(Math.PI*(.19+v*.81)),.91));
   // 轻量网格用一个尖端收束两侧，省掉末端两条几乎退化的窄三角形。
   const tip=compact&&j===segments;
   for(const [column,edge] of edges.entries()){
    if(tip&&edge!==0)continue;
    // 轴微凸，羽尖后掠。根部埋入皮肤，弧度随颊面法向变化。
    const nick=j>1&&Math.sin(seed*181+j*2.7+edge*4)>.76?(compact?.76:.91):1;
    point.copy(root).addScaledVector(side,edge*w*nick+seed*v*v*.005)
     .addScaledVector(normal,-.002+.011*v+.003*v*v-.0012*edge*edge)
     .addScaledVector(down,len*v);
    point.z-=v*(.007+.007*v-.012*mantle);
    pos.push(point.x,point.y,point.z);uv.push((edge+1)*.5,v);
    const value=(.70+.11*seed+.17*v)*(1.16-.16*edge*edge);
    colors.push(.009*value,.012*value,.017*value);
    for(let k=0;k<4;k++){bones.push(a.skinIndex.getComponent(i,k));weights.push(a.skinWeight.getComponent(i,k))}
    if(tip){
     const n=pos.length/3-1;
     index.push(n-3,n-2,n,n-2,n-1,n);
    }else if(j&&edge!==-1){
     const n=start+j*edges.length+column,prev=n-edges.length;
     index.push(prev-1,prev,n,prev-1,n,n-1);
    }
   }
  }
  // 沿后掠方向从羽瓣中段分出细羽丝，共用蒙皮和材质，近景打散整齐的片状边沿。
  const strands=compact?2:4;
  for(let strand=0;strand<strands;strand++){
   const sign=strand%2?1:-1;
   const t=.26+.39*strand/strands+.045*seed;
   const base=pos.length/3;
   // 轻量版每根羽丝仅保留根部两点和一个尖端，在相同预算下增加交错层数。
   for(let j=0;j<(compact?2:3);j++){
    const f=compact?j:j*.5,v=t+f*(.39+.08*Math.sin(seed*33+strand));
    const spread=sign*width*(.48+.78*f-.33*f*f);
    for(const edge of compact&&j===1?[0]:[-1,1]){
     point.copy(root).addScaledVector(side,spread+seed*v*v*.005+edge*(.0008-.00077*f))
      .addScaledVector(normal,-.002+.011*v+.003*v*v+.002*f)
      .addScaledVector(down,len*v);
     point.z-=v*(.007+.007*v-.012*mantle);
     pos.push(point.x,point.y,point.z);uv.push(.5+sign*.38,v);
     const shine=.8+.34*f+.15*seed;
     colors.push(.012*shine,.017*shine,.025*shine);
     for(let k=0;k<4;k++){bones.push(a.skinIndex.getComponent(i,k));weights.push(a.skinWeight.getComponent(i,k))}
    }
    const n=base+j*2;
    if(j&&compact)index.push(n-2,n-1,n);
    else if(j)index.push(n-2,n-1,n+1,n-2,n+1,n);
   }
  }
 }
 if(!index.length)return;
 const geom=new THREE.BufferGeometry();
 geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geom.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
 geom.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 geom.setIndex(index);geom.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78});
 // 羽小枝的方向从轴向两边分叉。远处消去高频纹，逆光下保留冷色羽缘。
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 quill;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nquill=uv;');
  shader.fragmentShader='varying vec2 quill;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float vane=abs(quill.x-.5)*2.;
    float flute=(quill.y-.19*vane)*19.;
    float visible=1.-smoothstep(.16,.52,fwidth(flute));
    diffuseColor.rgb*=1.+visible*(.24*sin(6.283*flute)+.45*(1.-smoothstep(.0,.085,vane)));
  `).replace('#include <opaque_fragment>',`
    // 羽片随视角从蓝灰过渡到微紫。根部被外层羽片遮住，反光集中在外露部分。
    float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    float grazing=1.-facing;
    float exposure=smoothstep(.08,.66,quill.y);
    vec3 sheen=mix(vec3(.014,.028,.044),vec3(.034,.023,.046),smoothstep(.38,.92,grazing));
    // 羽枝沿羽轴两侧分叉，远景逐渐合并为整片反光，避免转头时出现闪点。
    float rachis=(1.-smoothstep(.0,.15,vane))*(1.-smoothstep(.08,.46,fwidth(vane)));
    float relief=.63+.37*(1.-vane)+.22*visible*sin(6.283*flute)+.55*rachis;
    outgoingLight+=sheen*exposure*relief*(.15+.85*grazing*grazing);
    outgoingLight+=vec3(.004,.009,.014)*grazing*grazing*grazing;
    #include <opaque_fragment>
  `);
 };
 const mesh=new THREE.SkinnedMesh(geom,mat);
 mesh.name='RavenCheekPlumage';mesh.bind(body.skeleton,body.bindMatrix);mesh.frustumCulled=false;
 body.add(mesh);
 return ()=>{body.remove(mesh);geom.dispose();mat.dispose()};
}

/** 在胸针两侧缝出回折的丝绒领结，沿用镶座的蒙皮，低头时不会与胸针分离。 */
function mountCravat(body:RavenBody,setting:THREE.SkinnedMesh){
 const skin=setting.geometry.attributes;
 if(!skin.skinIndex||!skin.skinWeight||!setting.skeleton)return;
 const positions:number[]=[],colors:number[]=[],bones:number[]=[],weights:number[]=[],faces:number[]=[];
 const columns=14,rings=24;
 // 从镶座下缘向双侧展开，椭圆截面在外沿折回，中央压出两条深褶。
 for(const sign of [-1,1]){
  const start=positions.length/3;
  for(let i=0;i<=columns;i++){
   const t=i/columns;
   const lip=THREE.MathUtils.smoothstep(t,.79,1);
   for(let j=0;j<rings;j++){
    const angle=2*Math.PI*j/rings;
    const v=Math.sin(angle),front=Math.cos(angle);
    const ridge=Math.cos(v*7.4+.45*sign+.7*t);
    const x=.006+.041*t-.005*v*v*t;
    const y=.581+.006*t+(.009+.012*t-.003*lip)*v+.0015*sign*t;
    const z=.151-.016*t*t+.002*t+front*(.005+.010*t-.004*lip+.0023*ridge);
    positions.push(-.04+sign*x,y,z);
    const light=(.72+.22*ridge+.12*lip)*(.62+.38*front*front);
    colors.push(.047*light,.022*light,.016*light);
    for(let k=0;k<4;k++){
     bones.push(skin.skinIndex.getComponent(0,k));
     weights.push(skin.skinWeight.getComponent(0,k));
    }
    if(i===0)continue;
    const a=start+(i-1)*rings+j,b=start+(i-1)*rings+(j+1)%rings;
    if(sign>0)faces.push(a,a+rings,b,b,a+rings,b+rings);
    else faces.push(a,b,a+rings,b,b+rings,a+rings);
   }
  }
  // 封住两翼外端，侧视时保留完整的折边。
  const end=start+columns*rings;
  for(let j=1;j<rings-1;j++){
   if(sign>0)faces.push(end,end+j+1,end+j);
   else faces.push(end,end+j,end+j+1);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
 geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 geometry.setIndex(faces);
 geometry.computeVertexNormals();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.63});
 const bow=new THREE.SkinnedMesh(geometry,material);
 bow.name='RavenCravatBow';
 bow.bind(setting.skeleton,setting.bindMatrix);
 bow.frustumCulled=false;
 body.add(bow);
 return ()=>{bow.removeFromParent();geometry.dispose();material.dispose()};
}

/** 站姿与坐姿共用绑定坐标，分别处理帽毡、暗蓝礼服、黄铜扣和领巾。 */
export function mountRavenRebuild(model:THREE.Object3D){
 let surface:RavenBody|undefined;
 model.traverse(node=>{
  if(node instanceof THREE.SkinnedMesh&&node.material.name==='Material_0')surface=node as RavenBody;
 });
 if(!surface)return;
 const body=surface,old=body.material,mat=old.clone();
 mat.customProgramCacheKey=()=>old.customProgramCacheKey()+'-raven-tailoring-5';
 mat.onBeforeCompile=(shader,renderer)=>{
  old.onBeforeCompile(shader,renderer);
  shader.vertexShader='varying vec3 ravenRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nravenRest=position;');
  shader.fragmentShader='varying vec3 ravenRest;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    // 旧贴图含固定的橙色眼球。把眶周还原为炭灰羽色，让独立角膜负责眼神和反光。
    vec2 orbit=ravenRest.x<-.041 ? ravenRest.xy-vec2(-.07967,.716) : ravenRest.xy-vec2(-.00208,.7119);
    float sockets=(1.-smoothstep(.68,1.14,length(orbit/vec2(.026,.017))))*smoothstep(.104,.14,ravenRest.z);
    float bakedGold=smoothstep(.004,.055,diffuseColor.r-diffuseColor.b);
    float featherValue=min(.036,dot(diffuseColor.rgb,vec3(.19,.66,.15))*.23);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.88,1.)*(.007+featherValue),sockets*bakedGold);
    // 收暗眼下至喙根处的浅色贴图碎片，绕开眼球、眉弓和领巾。
    float cheek=smoothstep(.600,.635,ravenRest.y)*(1.-smoothstep(.704,.715,ravenRest.y))
      *smoothstep(.025,.047,abs(ravenRest.x+.041))*smoothstep(.058,.094,ravenRest.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.013,.019),.87*cheek);
    // 旧喙上方仍露出两块烘焙亮斑，按喙根曲面接回额羽，眼睑和独立上喙保持原材质。
    float browX=abs(ravenRest.x+.041);
    float bridgeDown=smoothstep(.139,.167,ravenRest.z)*(1.-smoothstep(.019,.032,browX))
      *smoothstep(.692,.708,ravenRest.y)*(1.-smoothstep(.726,.741,ravenRest.y));
    // 眉羽从喙根向太阳穴展开，顺着眼角的坡度排列。远处平滑衰减羽枝。
    float browLine=orbit.y-.28*orbit.x*sign(ravenRest.x+.041);
    float ridge=smoothstep(.002,.009,browLine)*(1.-smoothstep(.011,.026,browLine))
      *(1.-smoothstep(.015,.034,abs(orbit.x)))*smoothstep(.094,.136,ravenRest.z);
    vec2 quill=vec2(browX-.58*ravenRest.z,browLine+.084*ravenRest.z);
    float strand=quill.y*1770.+1.31*sin(282.*quill.x)+.84*sin(593.*quill.x+217.*ravenRest.x);
    float feather=sin(strand)*(1.-smoothstep(1.2,3.1,fwidth(strand)));
    float velvet=max(bridgeDown,ridge);
    vec3 downColor=vec3(.017,.019,.024)*(.82+.135*feather+.29*ridge);
    diffuseColor.rgb=mix(diffuseColor.rgb,downColor,velvet);
    roughnessFactor=mix(roughnessFactor,.86,velvet);
    // 眼下短羽沿喙根向颊侧后掠，交错的羽尖和羽枝按屏幕像素淡出。
    float alongFace=.716-ravenRest.y;
    float sweep=abs(ravenRest.x+.041)-.48*alongFace+.36*ravenRest.z;
    float vane=sweep*103.+.19*sin(alongFace*131.+sweep*78.);
    float row=alongFace*65.+.19*sin(vane*3.1);
    float lane=vane+.5*floor(row);
    float barb=fract(lane)-.5;
    float edge=fract(row)+1.25*barb*barb;
    float plumage=cheek*(1.-smoothstep(.16,.58,max(fwidth(vane),fwidth(row))));
    float tuft=(smoothstep(.42,.96,edge)-.52)*.42+.09*cos(6.283*lane);
    float shaft=sin(6.283*(vane*4.+row*.45))*(1.-smoothstep(.04,.125,fwidth(vane)));
    diffuseColor.rgb*=1.+plumage*(tuft+.14*shaft);
    roughnessFactor=mix(roughnessFactor,.69-.27*tuft,plumage);
    // 领巾从胸针向下散开。用绑定姿态追踪褶线，避免转头时纹理滑动。
    float drop=clamp((.575-ravenRest.y)/.16,0.,1.);
    float span=.025+.032*drop;
    float across=(ravenRest.x+.040)/span;
    float bib=smoothstep(.386,.409,ravenRest.y)*(1.-smoothstep(.581,.599,ravenRest.y))
      *smoothstep(.137+.026*drop,.156+.023*drop,ravenRest.z)*(1.-smoothstep(.86,1.12,abs(across)));
    float fold=across*10.6+.55*sin(5.*drop+across*3.)+.4*sin(across*6.);
    float crease=pow(.5-.5*cos(fold),3.);
    vec2 cravatYarn=vec2(across*26.,ravenRest.y*630.);
    vec2 clearThread=1.-smoothstep(vec2(.18),vec2(.53),fwidth(cravatYarn));
    float silk=dot(sin(cravatYarn*6.283)*clearThread,vec2(.044,.031));
    vec3 linen=vec3(.46,.39,.30)*(.91+.09*cos(fold)-.42*crease+silk);
    linen*=.64+.36*smoothstep(.0,.24,drop);
    // 原贴图烘焙的铜色斑点位于领结背后，用内领的暗色与新丝绒衔接。
    float collarX=abs(ravenRest.x+.04);
    float collar=smoothstep(.535,.565,ravenRest.y)*(1.-smoothstep(.636,.663,ravenRest.y))
      *(1.-smoothstep(.042,.061,collarX))*smoothstep(.096,.126,ravenRest.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.010,.013),.995*collar);
    diffuseColor.rgb=mix(diffuseColor.rgb,linen,.96*bib*(1.-smoothstep(.555,.579,ravenRest.y)));
    float felt=smoothstep(.735,.788,ravenRest.y);
    float wool=smoothstep(-.42,-.32,ravenRest.y)*(1.-smoothstep(.535,.588,ravenRest.y));
    float brass=smoothstep(.049,.19,diffuseColor.r-diffuseColor.b)*smoothstep(.008,.043,diffuseColor.g-diffuseColor.b);
    float darkFabric=1.-smoothstep(.06,.19,max(diffuseColor.r,diffuseColor.b));
    float coat=wool*darkFabric*(1.-brass);
    vec2 twill=vec2(ravenRest.x+.36*ravenRest.y,ravenRest.y+ravenRest.z*.5)*230.;
    float ravenWeave=sin(twill.x*6.283)*sin(twill.y*6.283)*(1.-smoothstep(.23,.49,max(fwidth(twill.x),fwidth(twill.y))));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.81,.91,1.17),coat+.6*felt);
    diffuseColor.rgb*=1.+.084*ravenWeave*(felt+coat);
    roughnessFactor=mix(roughnessFactor,.82,coat+.78*felt);
    roughnessFactor=mix(roughnessFactor,.35,brass*wool);
    // 以胸骨中线定位左右翻领。领尖向腰部收窄，缺口跟随原模型折返。
    float chestX=abs(ravenRest.x+.0408);
    float chestY=ravenRest.y;
    float rise=clamp((chestY-.30)/.24,0.,1.);
    float notch=1.-smoothstep(.0,.012,abs(chestY-.553));
    float outer=.061+.050*rise-.027*notch-.051*smoothstep(.566,.627,chestY);
    float inner=.049+.010*sin(rise*3.14);
    float margin=min(outer-chestX,chestX-inner);
    float front=smoothstep(.080,.126,ravenRest.z+.034*smoothstep(.52,.62,chestY));
    float panel=front*smoothstep(.294,.352,chestY)*(1.-smoothstep(.598,.629,chestY));
    float lapel=panel*smoothstep(-.004,.003,margin);
    // 肩袖用深蓝羊毛，避开袖口、金属扣、羽毛和领巾。
    float sleeve=smoothstep(.112,.161,chestX)*smoothstep(.223,.257,chestY);
    float shoulder=smoothstep(.046,.086,chestX)*smoothstep(.32,.43,chestY);
    float jacket=max(sleeve,shoulder)*(1.-smoothstep(.533,.603,chestY))*(1.-bib);
    float shade=clamp(dot(diffuseColor.rgb,vec3(.25,.55,.20))*6.,0.,1.);
    vec3 navy=vec3(.019,.022,.041)*(.69+.82*shade);
    diffuseColor.rgb=mix(diffuseColor.rgb,navy,jacket*.79*(1.-brass));
    // 缎面滚边使用像素覆盖率衰减，远景保留轮廓，隐藏过密针脚。
    float px=max(.0004,fwidth(margin));
    float piping=1.-smoothstep(.0008,.0016+px,abs(margin-.0026));
    float thread=1.-smoothstep(.0002,.0006+px,abs(margin-.0057));
    float stitch=.5+.5*sin(chestY*930.+chestX*217.);
    float detail=1.-smoothstep(.001,.004,px);
    vec3 satin=vec3(.048,.048,.065)*(.77+.60*shade);
    satin*=.78+.22*smoothstep(.0,.010,margin);
    satin+=vec3(.06,.055,.052)*piping*(.42+.58*detail);
    satin+=vec3(.093,.074,.051)*thread*stitch*detail;
    diffuseColor.rgb=mix(diffuseColor.rgb,satin,.94*lapel);
    roughnessFactor=mix(roughnessFactor,.74,jacket);
    roughnessFactor=mix(roughnessFactor,.48-.11*piping,lapel);
    roughnessFactor=mix(roughnessFactor,.61+.17*crease,bib);
  `).replace('#include <opaque_fragment>',`
    // 帽底的接触阴影沿原帽檐截面渐暗，避免额心三角面在顶光下露出亮边。
    float brimShadow=smoothstep(.748,.763,ravenRest.y+.19*ravenRest.z)
      *smoothstep(.12,.15,ravenRest.z)*(1.-smoothstep(.056,.091,abs(ravenRest.x+.041)));
    // 帽底压暗原有光照，保留眉羽和眼下短羽从侧面接到的环境反射。
    outgoingLight*=1.-.985*brimShadow;
    float browGrazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=downColor*(.25+.36*browGrazing)*velvet;
    outgoingLight+=vec3(.006,.008,.012)*cheek*(.76+.42*tuft);
    #include <opaque_fragment>
  `);
 };
 body.material=mat;
 // 保留原镶座与宝石的蒙皮，分别表现旧金反光和蓝灰色弧面。
 const jewelry: Array<()=>void>=[];
 model.traverse(node=>{
  if(!(node instanceof THREE.Mesh)||!(node.material instanceof THREE.MeshStandardMaterial))return;
  const original=node.material;
  if(!['cravat_setting','cravat_stone'].includes(original.name))return;
  const stone=original.name==='cravat_stone';
  if(!stone&&node instanceof THREE.SkinnedMesh){
   const removeBow=mountCravat(body,node);
   if(removeBow)jewelry.push(removeBow);
  }
  const finish=original.clone();
  finish.color.set(stone?0x355367:0xb4894e);
  finish.roughness=stone?.22:.36;
  finish.metalness=stone?.12:.63;
  if(stone)finish.onBeforeCompile=shader=>{
   // 弧面边缘反射冷色环境，中心保留深色。
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
     outgoingLight+=vec3(.046,.09,.12)*rim;
     #include <opaque_fragment>
   `);
  };
  node.material=finish;
  jewelry.push(()=>{node.material=original;finish.dispose()});
 });
 const removeHat=mountRavenHat(body,((old.map?.image as {width?:number}|undefined)?.width??2048)<=768);
 const release=throatFeathers(body);
 return ()=>{jewelry.forEach(restore=>restore());release?.();removeHat?.();body.material=old;mat.dispose()};
}
