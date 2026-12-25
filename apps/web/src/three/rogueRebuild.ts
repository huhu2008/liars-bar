import {rogueUpperLip} from './humanMouth';
import { crownVolume, mountPlait } from './rogueHair';
import { smoothFaceNormals } from './faceNormals';
import { ridingStrap } from './handSurface';
import { waistProfile, mountShirtPlacket, mountShoulderLeather } from './rogueBrass';
import { mountRogueBoots } from './rogueBoots';
import { asset } from '../data/assetPath';
import * as THREE from 'three';

type Skin=THREE.SkinnedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;

/** 在鼻头局部共享邻域，跨 UV 接缝平顺鼻翼，保留原有蒙皮权重和鼻孔内壁。 */
function softenNose(geometry:THREE.BufferGeometry,seated:boolean){
  const source=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  const ramp=THREE.MathUtils.smoothstep;
  const samples=new Map<string,{p:THREE.Vector3,n:THREE.Vector3,indices:number[]}>();
  // 按空间位置去重，防止 UV 岛边界比周围网格占更高权重。
  for(let i=0;i<source.count;i++){
    const x=source.getX(i),y=source.getY(i),z=source.getZ(i)+(seated?.620:0);
    if(Math.abs(x-.001)>.031||y<.720||y>.785||z<.160)continue;
    const key=x+','+y+','+z;
    let sample=samples.get(key);
    if(!sample){
      sample={p:new THREE.Vector3(x,y,z),n:new THREE.Vector3(),indices:[]};
      samples.set(key,sample);
    }
    sample.n.add(new THREE.Vector3().fromBufferAttribute(normal,i));
    sample.indices.push(i);
  }
  const points=[...samples.values()];
  if(!points.length)return;
  const result=source.clone(),avg=new THREE.Vector3(),axis=new THREE.Vector3();
  // 按鼻梁高度排序，用滑动窗口排除半径之外的点，无需逐点遍历整个鼻部。
  points.sort((a,b)=>a.p.y-b.p.y);
  let start=0;
  for(const {n} of points)n.normalize();
  for(const {p,n,indices} of points){
    const side=Math.abs(p.x-.001);
    const mask=ramp(p.z,.169,.192)*ramp(p.y,.728,.739)*(1-ramp(p.y,.751,.774))*(1-ramp(side,.015,.026));
    if(!mask)continue;
    avg.setScalar(0);axis.setScalar(0);
    let total=0;
    // 只借用相邻且朝向相近的曲面，避免鼻翼背面和鼻孔在近距离内相互吸附。
    while(points[start].p.y<p.y-.012)start++;
    for(let j=start;j<points.length;j++){
      const q=points[j];
      if(q.p.y>p.y+.012)break;
      const d=p.distanceToSquared(q.p);
      if(d>.000144)continue;
      const w=Math.exp(-d/.000043)*ramp(n.dot(q.n),-.15,.65);
      avg.addScaledVector(q.p,w);axis.addScaledVector(q.n,w);total+=w;
    }
    if(total<1.01)continue;
    // 位移仅沿原表面法线，限制单点最大修整量以保持鼻背高度。
    const delta=THREE.MathUtils.clamp(avg.multiplyScalar(1/total).sub(p).dot(n),-.002,.002)*mask;
    axis.normalize().lerp(n,1-.88*mask).normalize();
    for(const i of indices){
      result.setXYZ(i,p.x+n.x*delta,p.y+n.y*delta,source.getZ(i)+n.z*delta);
      normal.setXYZ(i,axis.x,axis.y,axis.z);
    }
  }
  geometry.setAttribute('position',result);
}

/** 从当前实例的索引剔除左颊孤片和旧右耳环。原文件、顶点属性和其他实例不变。 */
function cleanFaceMesh(mesh:Skin,seated:boolean){
  const source=mesh.geometry,index=source.index,pos=source.getAttribute('position');
  if(!index||!pos)return;
  const region=new Uint8Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)+(seated?.620:0);
    if(x>-.0801&&x<-.0653&&y>.728&&y<.7471&&z>.1428&&z<.1469)region[i]=1;
    // 环的后端接近颈侧，前端更高。沿两端截面分开，绕开耳垂和邻近的鬓发。
    if(y<.664||y>.719||x<.093||x>.136||z<.045||z>.104)continue;
    if(x>.093+.018*THREE.MathUtils.clamp((z-.063)/.017,0,1)
      &&y<.704+.015*THREE.MathUtils.clamp((z-.065)/.017,0,1))region[i]=2;
  }
  const removed=new Set<number>();
  const cheek:number[]=[],ring:number[]=[],seams:number[]=[];
  let detached=true;
  for(let i=0;i<index.count;i+=3){
    const a=region[index.getX(i)],b=region[index.getX(i+1)],c=region[index.getX(i+2)];
    if(!a&&!b&&!c)continue;
    if(a===1||b===1||c===1){
      if(a===1&&b===1&&c===1)cheek.push(i);
      else detached=false;
    }else if(a&&b&&c)ring.push(i);
    else seams.push(i);
  }
  // 分别校验两块拓扑，避免资源升级后误切新网格。
  if(detached&&cheek.length===54)for(const i of cheek)removed.add(i);
  const caps:number[]=[];
  if(ring.length===654&&seams.length===71){
    for(const i of ring)removed.add(i);
    const anchors=[-1,-1];
    // 沿两个切口各自的边界取扇心，沿用原三角形绕序和蒙皮，避免露出空洞。
    for(const i of seams){
      removed.add(i);
      const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)];
      const edge=tri.filter(v=>!region[v]);
      if(edge.length!==2)continue;
      const side=pos.getZ(edge[0]!)+(seated?.620:0)>.073?1:0;
      if(anchors[side]===-1)anchors[side]=edge[0]!;
      const anchor=anchors[side]!;
      if(!edge.includes(anchor))for(const v of tri)caps.push(region[v]?anchor:v);
    }
  }
  if(!removed.size)return;
  const local=new THREE.BufferGeometry();
  local.attributes={...source.attributes};
  local.morphAttributes=source.morphAttributes;
  local.morphTargetsRelative=source.morphTargetsRelative;
  const kept=index.array.filter((_,i)=>!removed.has(i-i%3));
  const joined=new Uint32Array(kept.length+caps.length);
  joined.set(kept);joined.set(caps,kept.length);
  local.setIndex(new THREE.BufferAttribute(joined,1));
  local.userData.trimmedHoop=caps.length>0;
  // UV 岛共享位置但法线分裂，只为当前实例复制法线，不写入加载器缓存。
  local.setAttribute('normal',source.getAttribute('normal').clone());
  smoothFaceNormals(local,(x,y,depth)=>{
    const z=depth+(seated?.620:0),side=Math.abs(x-.002);
    if(y<.63||y>.857||z<.108||side>.095)return 0;
    const ramp=THREE.MathUtils.smoothstep;
    const skin=ramp(z,.108,.142)*ramp(y,.63,.661)*(1-ramp(y,.832,.857))*(1-ramp(side,.078,.095));
    // 鼻孔、口缝和眼角保留各自的折线。
    const mouth=(1-ramp(side,.024,.039))*(1-ramp(Math.abs(y-.705),.005,.014));
    const nostril=(1-ramp(side,.016,.024))*(1-ramp(Math.abs(y-.736),.003,.008));
    return skin*(1-Math.max(mouth,nostril));
  },true);
  softenNose(local,seated);
  mesh.geometry=local;
  // 仅释放实例独有的位置、法线和索引，蒙皮仍由原模型持有。
  return ()=>{mesh.geometry=source;local.attributes=Object.fromEntries(Object.entries(local.attributes).filter(([key,value])=>value!==source.attributes[key]));local.morphAttributes={};local.dispose()};
}

// 绑定空间内沿肩头量取辫心和前表面。两种姿态共用上段，胸前深度由坐姿补偿。
const braidProfile = `
  vec3 braidFrame(vec3 p){
    float y=p.y;
    float cx=-.104-.012*smoothstep(.56,.63,y)*(1.-smoothstep(.62,.65,y))
      -.014*(1.-smoothstep(.52,.60,y))+.013*(1.-smoothstep(.48,.53,y));
    // 耳环下方的首股朝颈侧弯曲，外轮廓沿肩线向下收拢。
    float crown=smoothstep(.594,.654,y);
    cx=mix(cx,-.105,crown);
    float x=(p.x-cx)/mix(.035,.043,crown);
    float front=.059+max(0.,.625-y)*.67+.009*smoothstep(.04,.085,.625-y)
      +.021*(1.-smoothstep(.452,.504,y));
    front-=.016*crown;
    float zone=smoothstep(.456,.479,y)*(1.-smoothstep(.664,.695,y))
      *(1.-smoothstep(.80,1.12,abs(x)))*smoothstep(-.031,-.012,p.z-front)
      *(1.-smoothstep(.027,.047,p.z-front));
    // 保留原画的金色束带，上下发结在束口向内收拢。
    float tie=abs(y-.536+.004*x-.007*x*x);
    zone*=smoothstep(.010,.019,tie);
    // 辫股轮流越过中线，外侧弯回发结，避开笔直的对称折痕。
    float row=(.633-y)*22.;
    float crossing=.24*sin(row*3.14159+.45);
    float across=x-crossing;
    float arc=row+.58*sqrt(across*across+.022)+.07*x*x+.105*x;
    return vec3(x,arc,zone);
  }
`;

// 衣摆内衬、外层和补齐的坐姿衣片共用同一套低对比提花。远处按纹样覆盖率退回布面。
const brocade=`
  float rogueBrocade(vec2 coord){
    vec2 tile=coord*vec2(13.,11.);
    vec2 pixel=fwidth(tile);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 q=abs(fract(tile)-.5);
    float petal=abs(length((q-vec2(.147,.132))*vec2(1.32,.91))-.134);
    float vine=abs(q.x+.61*q.y-.346);
    return (1.-smoothstep(.012,.049,min(petal,vine)))*(1.-smoothstep(.09,.31,max(pixel.x,pixel.y)));
  }
`;

/** 在原有衣摆深度内保留酒红里料，皮靴区域压低旧贴图里重复的扣环和鞋带。 */
function lowerTailoring(seated:boolean){
  return `
    vec3 clothP=rogueBind-vec3(0.,0.,${seated?'.620':'0.'});
    float span=abs(clothP.x);
    float shade=dot(diffuseColor.rgb,vec3(.26,.64,.10));
    float lining=${seated?`(1.-smoothstep(-.314,-.211,clothP.z))*(1.-smoothstep(-.29,-.214,clothP.y))`:
      `(1.-smoothstep(-.13,-.076,clothP.z))*(1.-smoothstep(-.22,-.108,clothP.y))`};
    // 后摆外侧保持橄榄色，靠内的翻卷与中缝才显出酒红里料。
    ${seated?'':'lining*=1.-smoothstep(.078,.162,span)*smoothstep(.43,.88,diffuseColor.g/(diffuseColor.r+.001));'}
    float motif=rogueBrocade(clothP.xy+vec2(.59,.14)*clothP.z);
    vec3 wine=vec3(.100,.009,.007)*(.64+.62*smoothstep(.002,.115,shade));
    diffuseColor.rgb=mix(diffuseColor.rgb,wine+motif*vec3(.040,.014,.006),lining*.86);
    float shaft=${seated?'smoothstep(-.231,-.151,clothP.z)*(1.-smoothstep(.377,.407,span))':'smoothstep(-.107,-.066,clothP.z)*(1.-smoothstep(.25,.282,span))'};
    shaft*=1.-smoothstep(${seated?'-.420,-.285':'-.526,-.452'},clothP.y);
    float sole=1.-smoothstep(-1.0,-.95,clothP.y);
    float wrinkle=sin(127.*clothP.y+8.*sin(28.*clothP.x)+49.*clothP.z);
    vec3 wornLeather=vec3(.055,.021,.011)*(.49+.75*smoothstep(.003,.126,shade)+.108*wrinkle);
    diffuseColor.rgb=mix(diffuseColor.rgb,wornLeather*(1.-.55*sole),shaft*.91);
    roughnessFactor=mix(roughnessFactor,.61+.11*wrinkle,shaft);
    ${seated?`
      // 消除坐姿后腰误烘焙的金色前襟，避免背带下方保留第二只铜扣。
      float seatBack=(1.-smoothstep(-.69,-.596,clothP.z))*(1.-smoothstep(.022,.078,clothP.y))*smoothstep(-.305,-.207,clothP.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.024,.012)*(.71+.47*shade),seatBack);
    `:''}
  `;
}

// 站姿和坐姿的原始网格共用连续后片。沿绑定坐标裁剪，转动角色时缝线不会游动。
const backPanel = `
  float backX=abs(rogueBind.x-.007);
  float behind=1.-smoothstep(-.076,-.024,rogueBind.z);
  // 背侧长发垂到肩胛，深度与衣身相差数厘米，分开两层以免金线越过发梢。
  float trail=(1.-smoothstep(-.185,-.149,rogueBind.z))*smoothstep(.229,.275,sy)*
    (1.-smoothstep(.17,.228,backX));
  float waist=.092+.13*backX;
  float width=.165+.084*smoothstep(.15,.51,sy);
  float panel=behind*(1.-trail)*smoothstep(.035,.126,sy)*(1.-smoothstep(.54,.632,sy))*
    (1.-smoothstep(width-.028,width+.016,backX));
  // 后肩育克为浅 V 形，中央缝、两道收腰省及腰封自然收至衣摆。
  float yoke=sy-.355-.48*backX;
  float dart=backX-.087-.27*abs(sy-.18);
  float seam=min(min(backX,abs(dart)),abs(yoke));
  float hem=abs(sy-waist);
  float aa=max(.0007,fwidth(sy)+fwidth(backX));
  float panelLine=1.-smoothstep(.001,.004+aa,seam);
  float piping=1.-smoothstep(.001,.003+aa,abs(abs(yoke)-.008));
  float beltEnd=1.-smoothstep(.114,.165,backX);
  float band=(1.-smoothstep(.023,.034+aa,hem))*beltEnd;
  float gold=1.-smoothstep(.0008,.0025+aa,abs(hem-.015));
  float fold=.92+.065*cos(72.*dart)+.05*sin(sy*93.+backX*32.);
  vec3 wool=mix(vec3(.063,.046,.021),vec3(.094,.062,.028),smoothstep(-.004,.004,yoke))*fold;
  // 只继承旧料的弱明暗起伏，不把正面纽扣、皮肤或大块红色带到外套上。
  float patina=smoothstep(.008,.23,dot(diffuseColor.rgb,vec3(.29,.6,.11)));
  float nap=sin(472.*sy+27.*sin(backX*11.))*sin(391.*backX+16.*sy);
  wool*=(.68+.34*patina+.11*nap*(1.-smoothstep(.002,.009,aa)))*(1.-.49*panelLine);
  wool=mix(wool,vec3(.083,.030,.012),band);
  wool+=vec3(.19,.097,.025)*(piping*.41+gold*.12*beltEnd);
  diffuseColor.rgb=mix(diffuseColor.rgb,wool,panel);
  roughnessFactor=mix(roughnessFactor,.81-.17*band,panel);
  // 后脑至颈背的卷发底层遮住旧投影内残留的肤色，发尾错开到肩线上方。
  float flow=rogueBind.x+.029*sin(21.*sy+rogueBind.x*22.)+.025*sin(10.*sy);
  float nape=smoothstep(.516+.08*sin(23.*flow),.61+.08*sin(23.*flow),sy);
  float rearHair=max(trail,nape*(1.-smoothstep(-.055,.004,rogueBind.z))*(1.-smoothstep(.148,.212,backX)));
  // 颈后内层在发束之间保持深色，避免转头露出旧的脖颈投影。
  rearHair=max(rearHair,smoothstep(.411,.557,sy)*(1.-smoothstep(-.123,-.074,rogueBind.z))*(1.-smoothstep(.115,.18,backX)));
  float yarn=flow*92.+sin(317.*flow)*.16;
  float locks=.55+.23*sin(177.*flow)+.14*sin(287.*flow+.4)
    +.12*cos(6.283*yarn)*(1.-smoothstep(.2,.6,fwidth(yarn)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.016,.007)*locks,rearHair);
  roughnessFactor=mix(roughnessFactor,.82,rearHair);
`;

/** 两套肩甲的外缘高度不同。按原网格分层给皮革滚边，袖布纹路沿肘弯走向展开。 */
function sleeveFinish(seated:boolean){
  return `
    {
      float z=rogueBind.z;
      float across=sx+.34*(sy-.35);
      float outer=smoothstep(.21,.254,across)*(1.-smoothstep(.052,.145,abs(z-.012)));
      float cap=outer*smoothstep(${seated?'.236,.272':'.212,.248'},sy)*(1.-smoothstep(.487,.56,sy));
      // 皮革亮度压缩原贴图中被横向拉长的高光，保留大块明暗与磨痕。
      float value=dot(diffuseColor.rgb,vec3(.27,.62,.11));
      float grain=sin(167.*z+sin(89.*sy))*sin(143.*sy+sin(121.*sx));
      float filterGrain=1.-smoothstep(.004,.017,length(fwidth(rogueBind)));
      vec3 hide=vec3(.097,.049,.019)*(.54+2.5*min(value,.39)+.11*grain*filterGrain);
      float hem=sy-.95*(z-.012)*(z-.012)+.17*(across-.31);
      float line=min(abs(hem-${seated?'.339':'.391'}),abs(hem-${seated?'.276':'.301'}));
      float aa=clamp(fwidth(hem),.0005,.015);
      float rim=1.-smoothstep(.0016,.0028+aa,line);
      hide*=1.-.37*(1.-smoothstep(.004,.012,line));
      hide+=vec3(.35,.18,.047)*rim*(.83+.17*grain)*filterGrain;
      diffuseColor.rgb=mix(diffuseColor.rgb,hide,.8*cap);
      roughnessFactor=mix(roughnessFactor,.61-.2*rim,cap);
      ${seated?`
        // 浅色衬袖延续到前臂，避开身侧的外套和护腕。
        float linen=smoothstep(.247,.304,sx)*smoothstep(-.014,.102,sy)
          *(1.-smoothstep(.194,.255,sy))*smoothstep(-.172,-.095,z)*(1.-smoothstep(.205,.267,z));
        // 在肘弯处收拢几道宽褶，远处按像素足迹淡出细小的明暗变化。
        float pleat=63.*z+32.*sy+15.*sx+1.14*sin(29.*sy+11.*z);
        float trough=1.-smoothstep(.02,.47,.5+.5*sin(pleat));
        float fold=(.12*cos(pleat-.25)-.32*trough+.09*sin(47.*z-31.*sy))
          *(1.-smoothstep(.6,2.5,fwidth(pleat)));
        vec3 cloth=vec3(.51,.327,.164)*(.54+min(value,.55)+fold+.042*grain*filterGrain);
        diffuseColor.rgb=mix(diffuseColor.rgb,cloth,.66*linen);
        roughnessFactor=mix(roughnessFactor,.91,linen);`:''}
    }
  `;
}

/** 按坐姿原画的鼻梁和颧骨标记，在统一绑定坐标中生成单通道色素图，单位毫米。 */
function makeCheekPigment(){
  const width=512,height=256,data=new Uint8Array(width*height);
  // 眼距与鼻翼对齐后量取的主雀斑。两侧独立分布，右颊的痣单独沿曲面定位。
  const marks=[
    [-69,753,1.35,.39],[-60,745,1.51,.37],[-52,751,1.05,.26],[-38,753,1.65,.35],
    [-31,759,.85,.26],[-21,761,1.12,.32],[-13,766,1.04,.34],[-6,764,1.2,.25],
    [5,765,.93,.32],[16,767,1.19,.28],[25,764,.87,.24],[35,754,1.45,.4],
    [48,758,1.1,.26],[68,742,1.23,.27],[54,748,.93,.18],[-33,740,1.22,.26],[-47,741,1.1,.24],
  ];
  // 固定种子，站姿、换座与重新进入牌桌时保持同一张脸。
  let seed=391;
  function variation(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<76;i++){
    const x=variation()*135-67;
    const y=763-.18*Math.abs(x)+(variation()-.5)*18;
    marks.push([x,y,.38+.66*variation(),.065+.14*variation()]);
  }
  for(const [x,y,r,amount] of marks){
    const cx=(x+96)*width/192,cy=(y-696)*height/96;
    const rx=r*width/192,ry=rx*(.73+.38*variation());
    // 以连续边缘取代实色圆点，降采样时按实际覆盖面积过滤。
    for(let j=Math.floor(cy-2*ry);j<=cy+2*ry;j++)for(let i=Math.floor(cx-2*rx);i<=cx+2*rx;i++){
      if(i<0||i>=width||j<0||j>=height)continue;
      const d=((i-cx)/rx)**2+((j-cy)/ry)**2;
      data[j*width+i]=Math.max(data[j*width+i],Math.round(255*amount*Math.exp(-.88*d)));
    }
  }
  const texture=new THREE.DataTexture(data,width,height,THREE.RedFormat);
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

/** 在蒙皮前取得统一的衣料坐标。高频织纹只在实际像素能分辨时才参与着色。 */
function dress(mesh:Skin,seated:boolean){
  const original=mesh.material;
  const local=original.clone();
  const face=original.name===(seated?'rogue-reference-detail':'rogue-reference-surface');
  const detail=!window.matchMedia('(pointer: coarse)').matches;
  const trimmed=face&&mesh.geometry.userData.trimmedHoop===true;
  // 从原 GLB 绑定表面烘焙连续的眼窝色图。加载期间仍使用原始材质。
  const ready={value:0};
  const marks=face?makeCheekPigment():null;
  const orbit=face?new THREE.TextureLoader().load(asset('chars/rogue-orbit.webp'),()=>{ready.value=1}):null;
  if(orbit){orbit.colorSpace=THREE.SRGBColorSpace;orbit.flipY=false}
  // 原画仅提供可见皮肤的色彩参考，眼睑、口腔和侧脸仍由当前三维网格渲染。
  const referenceReady={value:0};
  const faceReference=face?new THREE.TextureLoader().load(asset('chars/rogue-face-reference.webp'),()=>{referenceReady.value=1}):null;
  if(faceReference){faceReference.colorSpace=THREE.SRGBColorSpace;faceReference.flipY=false}
  // 复用原画卷草的明暗遮罩，只将其中的金线贴到现有织布上。
  const threadReady={value:0};
  const lapelThread=face?new THREE.TextureLoader().load(asset('chars/rogue-lapel-thread.webp'),()=>{threadReady.value=1}):null;
  if(lapelThread){
    lapelThread.wrapS=THREE.MirroredRepeatWrapping;
    lapelThread.wrapT=THREE.MirroredRepeatWrapping;
  }


  // 马甲的红线纹也从原画提取，保留游戏中的衣褶、暗部和扣件。
  const vestReady={value:0};
  const vestThread=face?new THREE.TextureLoader().load(asset('chars/rogue-vest-thread.webp'),()=>{vestReady.value=1}):null;
  if(vestThread){
    vestThread.wrapS=THREE.MirroredRepeatWrapping;
    vestThread.wrapT=THREE.MirroredRepeatWrapping;
  }
  // 保留原角色眼睑、语音口型、呼吸和服装惯性。所有分支共用原贴图，不改加载缓存。
  local.customProgramCacheKey=()=>original.customProgramCacheKey()+'-rogue-v67-'+Number(trimmed)+Number(seated)+Number(face)+Number(detail);
  local.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.vertexShader='varying vec3 rogueBind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrogueBind=position+vec3(0.,0.,'+(seated?'0.620':'0.')+');');
    // 保持原始采样坐标，腰线在蒙皮前随面料重排。
    shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>', `
      ${waistProfile(seated)}
      // 两块网格保留相同绑定坐标和位移，领尖外挑，肩甲和衬领不跟着拉伸。
      float collarFlareX=abs(rogueBind.x);
      float collarFlare=smoothstep(.110,.176,collarFlareX)*(1.-smoothstep(.232,.279,collarFlareX))
        *smoothstep(.516,.558,rogueBind.y)*(1.-smoothstep(.606,.655,rogueBind.y))
        *smoothstep(-.101,-.043,rogueBind.z)*(1.-smoothstep(.104,.151,rogueBind.z));
      transformed.x+=sign(rogueBind.x)*.027*collarFlare;
      transformed.y-=.024*collarFlare;
      transformed.z+=.012*collarFlare;
      #include <skinning_vertex>
    `);
    // 站姿两片网格共用同一条肩线，过渡到袖口前归零，避免改动腕骨和腰间金属件。
    if(!seated){
      shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`
        float shoulder=smoothstep(.155,.32,abs(position.x))*smoothstep(.125,.34,position.y)
          *(1.-smoothstep(.5,.62,position.y));
        transformed.x-=sign(position.x)*.021*shoulder;
        #include <skinning_vertex>
      `);
    }
    if(seated&&!face){
      // 原坐姿模型切除旧手掌后，胫骨上缘仍有两块水平切面，向裤管内收拢。
      shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`
        // 坐姿前臂已向前弯曲，肩甲只在上臂段向内收，肘腕及牌扇不动。
        float rogueSeatedShoulder=smoothstep(.192,.311,abs(position.x))*smoothstep(.205,.355,position.y)
          *(1.-smoothstep(.485,.59,position.y));
        transformed.x-=sign(position.x)*.006*rogueSeatedShoulder;
        float shin=smoothstep(-.49,-.337,position.y)*(1.-smoothstep(-.28,-.21,position.y));
        shin*=smoothstep(-.20,-.139,position.z)*smoothstep(.137,.189,abs(position.x))*(1.-smoothstep(.36,.394,abs(position.x)));
        float tuckedLeg=position.x<0.?-.292:.302;
        // 右膝由单独的裤片包围，内侧截面向膝心过渡，不能在交界处再冒出一角。
        float join=smoothstep(-.489,-.334,position.y)*(1.-smoothstep(-.265,-.184,position.y))
          *smoothstep(-.25,-.162,position.z)*smoothstep(-.404,-.368,position.x)*(1.-smoothstep(-.189,-.123,position.x));
        transformed.x=mix(transformed.x,-.297,.73*join);
        transformed.y+=.038*join;
        transformed.z=mix(transformed.z,-.123,.64*join);
        transformed.x=mix(transformed.x,tuckedLeg,.17*shin);
        transformed.z-=.026*shin;
        transformed.y+=.024*shin;
        #include <skinning_vertex>
      `);
    }
    if(face){
      // 在原高密度网格上做编结隆起，继续使用逐点的头颈和躯干权重。
      shader.vertexShader=braidProfile+shader.vertexShader.replace('#include <skinning_vertex>',`
        ${crownVolume(seated)}
        // 将原发帽露在额前的尖角收回主卷内侧，遮罩避开皮肤和独立发丝网格。
        float capFront=smoothstep(.174,.200,lockDepth)*smoothstep(.856,.883,position.y)
          *(1.-smoothstep(.902,.935,position.y))*(1.-smoothstep(.040,.081,abs(position.x-.011)));
        transformed.y+=.014*capFront;
        transformed.z-=.023*capFront;
        // 左侧旧发帽在发旋下方向外鼓起，沿头骨径向收回，给耳上后梳卷发留出厚度。
        float capBlend=smoothstep(.84,.903,position.y)*(1.-smoothstep(.925,.97,position.y))
          *(1.-smoothstep(.037,.121,abs(lockDepth-.024)));
        transformed.x+=max(0.,-position.x-.101)*.62*capBlend;
        // 右耳后旧发块沿耳垂下方向颈侧收拢，为金环后弧和转头摆幅留空。
        float hoopRoom=smoothstep(.079,.106,position.x)*(1.-smoothstep(.128,.168,position.x))
          *smoothstep(.646,.681,position.y)*(1.-smoothstep(.715,.741,position.y))
          *smoothstep(.003,.058,lockDepth)*(1.-smoothstep(.106,.135,lockDepth));
        transformed.x-=.017*hoopRoom;
        transformed.z-=.014*hoopRoom;
        // 肩后残留发尖沿耳后卷束收回，保留根部和衣领的原位置。
        float endCurl=smoothstep(.183,.251,rogueBind.x)*(1.-smoothstep(.012,.042,abs(rogueBind.y-.663)))
          *(1.-smoothstep(.021,.053,abs(rogueBind.z+.117)));
        transformed+=vec3(-.076,.036,.012)*endCurl;
        // 收拢旧长发的外翻薄片，向颈背连续过渡，避开肩甲和耳前发丝。
        float trailing=(1.-smoothstep(-.149,-.093,rogueBind.z))*smoothstep(.214,.356,rogueBind.y)
          *(1.-smoothstep(.565,.684,rogueBind.y))*(1.-smoothstep(.205,.239,abs(rogueBind.x)));
        transformed.x*=1.-.41*trailing;
        transformed.z+=.058*trailing;
        transformed.y+=.068*trailing;
        vec3 braid=braidFrame(rogueBind);
        float braidArch=.5+.5*cos(6.283185*braid.y);
        transformed.z+=braid.z*(.007*braidArch-.002);
        #include <skinning_vertex>
      `);
    }
    if(trimmed){
      // 按前后切口各自的轮廓收拢耳垂，顶点始终使用原有骨骼权重。
      shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',`
        vec3 ear=rogueBind;
        float rear=1.-smoothstep(.065,.074,ear.z);
        vec3 base=mix(vec3(.122,.719,.085),vec3(.106,.704,.054),rear);
        vec2 radius=mix(vec2(.011,.012),vec2(.014,.013),rear);
        float edge=length((ear.xz-base.xz)/radius);
        float tuck=(1.-smoothstep(.84,1.18,edge))*(1.-smoothstep(.002,.014,ear.y-base.y))
          *smoothstep(-.007,-.004,ear.y-base.y);
        vec3 anchor=mix(vec3(.116,.728,.083),vec3(.105,.717,.057),rear);
        transformed+=(anchor-ear)*tuck*.86;
        #include <skinning_vertex>
      `);
    }
    shader.fragmentShader=brocade+'varying vec3 rogueBind;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float sx=abs(rogueBind.x), sy=rogueBind.y;
      float hairUndercoat=0.;
      { ${backPanel} hairUndercoat=rearHair; }
      ${face?'':lowerTailoring(seated)}
      ${original.name==='rogue-reference-surface'?sleeveFinish(seated):''}
      float torsoGate=smoothstep(.04,.15,sy)*(1.-smoothstep(.52,.61,sy));
      float lapelGate=torsoGate*smoothstep(.104,.159,sx)*(1.-smoothstep(.30,.336,sx));
      float redVelvet=smoothstep(.015,.087,diffuseColor.r-diffuseColor.g*1.8)*
        (1.-smoothstep(.12,.16,sx))*(1.-smoothstep(.31,.425,sy))*torsoGate;
      float goldThread=smoothstep(.042,.19,diffuseColor.g)*smoothstep(.020,.065,diffuseColor.g-diffuseColor.b);
      // 原画的翻领为哑光深织物，铜线保留局部反射。
      roughnessFactor=mix(roughnessFactor,.84-.28*goldThread,lapelGate);
      roughnessFactor=mix(roughnessFactor,.88,redVelvet);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.59,.61),redVelvet);
      ${detail?`
      // 交叠斜纹服从曲面深度，远处按纹理导数平滑减弱，避免手机闪烁。
      vec2 threads=mat2(.86,.5,-.5,.86)*(rogueBind.xy+rogueBind.z*vec2(.24,.48))*175.;
      vec2 pitch=fwidth(threads);
      float visibleWeave=1.-smoothstep(.20,.47,max(pitch.x,pitch.y));
      float fibers=sin(threads.x*6.283)*sin(threads.y*6.283)*visibleWeave;
      diffuseColor.rgb*=1.+fibers*(.115*lapelGate+.095*redVelvet);
      `:''}
      ${face?`
      #ifdef USE_MAP
      // 旧皮肤色图里的颧骨斑点已被拉伸，取邻近层级的平均色，保留原有的脸颊明暗。
      vec2 cheekDelta=(rogueBind.xy-vec2(.002,.751))/vec2(.079,.023);
      float cheekFilter=(1.-smoothstep(.52,1.2,abs(cheekDelta.y)))*smoothstep(.016,.036,sx)
        *(1.-smoothstep(.079,.094,sx))*smoothstep(.115,.143,rogueBind.z);
      vec2 faceDx=dFdx(vMapUv),faceDy=dFdy(vMapUv);
      // 加宽旧痣周围的底色采样范围，避免两层色素在侧面形成重影。
      float oldMole=1.-smoothstep(.003,.010,length(rogueBind-vec3(.0765,.755,.155)));
      float blurScale=clamp((.009+.012*oldMole)/max(.00001,length(fwidth(rogueBind.xy))),1.,22.);
      if(cheekFilter>.001){
        vec3 baseTone=textureGrad(map,vMapUv,faceDx*blurScale,faceDy*blurScale).rgb*diffuse;
        diffuseColor.rgb=mix(diffuseColor.rgb,baseTone,max(.64*cheekFilter,oldMole));
      }
      // 在原贴图的眉弓带滤除旧眉细线，再由原画投影提供眉形。
      float oldBrowX=abs(rogueBind.x-.004);
      float oldBrowY=.829+.017*smoothstep(.015,.064,oldBrowX)-.012*smoothstep(.064,.083,oldBrowX);
      float oldBrowBand=(1.-smoothstep(.006,.016,abs(sy-oldBrowY)))
        *smoothstep(.008,.019,oldBrowX)*(1.-smoothstep(.069,.085,oldBrowX))*smoothstep(.127,.151,rogueBind.z);
      if(oldBrowBand>.001 && referenceReady>.5){
        float browBlur=clamp(.022/max(.0001,length(fwidth(rogueBind.xy))),1.,32.);
        vec3 cleanBrowSkin=textureGrad(map,vMapUv,faceDx*browBlur,faceDy*browBlur).rgb*diffuse;
        float oldInk=max(0.,dot(cleanBrowSkin-diffuseColor.rgb,vec3(.213,.715,.072)));
        diffuseColor.rgb=mix(diffuseColor.rgb,cleanBrowSkin,.92*oldBrowBand*smoothstep(.009,.095,oldInk));
      }
      // 原来悬空的卷发在两片 UV 上留下折线状暗影。沿脸颊弧度取同侧相邻的完整皮肤。
      vec2 cheekArc=vec2(rogueBind.z-.125,sy-.735);
      float trace=length(vec2(cheekArc.x/.024,(cheekArc.y+.24*cheekArc.x)/.016));
      float cover=(1.-smoothstep(.49,1.12,trace))*smoothstep(-.088,-.076,rogueBind.x)*(1.-smoothstep(-.055,-.046,rogueBind.x));
      // 选角与坐姿共用同一张脸图。用连续的绑定坐标推算纹理梯度，远处仍按原有层级过滤。
      vec2 clearSkin=vec2(.052+.41*cheekArc.y-.038*cheekArc.x,.271+.31*cheekArc.x+.04*cheekArc.y);
      vec2 skinDx=dFdx(clearSkin),skinDy=dFdy(clearSkin);
      if(cover>0.){
        vec3 nearby=textureGrad(map,clearSkin,skinDx,skinDy).rgb*diffuse;
        diffuseColor.rgb=mix(diffuseColor.rgb,nearby*vec3(.91,.83,.81),cover);
      }
      #endif
      // 颏底到耳下的旧色图已带深褐投影，先还原肤色，再由场景灯光塑造颌缘。
      float jawAlong=smoothstep(.012,.092,abs(rogueBind.x-.002));
      float jawLevel=.651+.045*jawAlong;
      float jawSkin=(1.-smoothstep(.011,.043,abs(sy-jawLevel)))
        *smoothstep(.067,.112,rogueBind.z)*(1.-smoothstep(.085,.098,sx))
        *(1.-smoothstep(.665,.694,sy)*(1.-smoothstep(.028,.046,sx)));
      float jawValue=dot(diffuseColor.rgb,vec3(.25,.65,.10));
      float bakedShade=1.-smoothstep(.026,.24,jawValue);
      vec3 jawBase=vec3(.46,.186,.094)*(.54+.38*smoothstep(.005,.17,jawValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,jawBase,.56*bakedShade*jawSkin);
      // 耳前底图混入原发丝和硬阴影。按颧弓向耳根的深度校正底色，保留皮肤上的痣和雀斑。
      float templeDepth=rogueBind.z-.09*(sy-.74);
      float sideSkin=smoothstep(.069,.094,sx)*(1.-smoothstep(.109,.127,sx))
        *smoothstep(.677,.719,sy)*(1.-smoothstep(.771,.808,sy))
        *smoothstep(.084,.112,templeDepth)*(1.-smoothstep(.132,.156,templeDepth));
      // 下颌向内收拢时同步收窄耳前区域，覆盖旧色图在颌角的直线接缝。
      float mandible=smoothstep(.036,.074,sx)*(1.-smoothstep(.093,.112,sx))
        *smoothstep(.645,.686,sy)*(1.-smoothstep(.704,.745,sy))
        *smoothstep(.071,.101,rogueBind.z)*(1.-smoothstep(.122,.148,rogueBind.z));
      sideSkin=max(sideSkin,mandible);
      float shadowInk=1.-smoothstep(.046,.231,jawValue);
      vec3 cheekBase=vec3(.406,.161,.083)*(.84+.16*smoothstep(.0,.145,jawValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,cheekBase,.90*sideSkin*shadowInk);
      // 沿下颌、锁骨和衬衫开口量取皮肤范围，深度门限把前翻的领尖剔除。
      float throatX=abs(rogueBind.x-.004);
      float throatSpan=.010+.032*smoothstep(.405,.527,sy)+.029*smoothstep(.552,.626,sy);
      float neckline=1.-smoothstep(throatSpan-.008,throatSpan+.008,throatX);
      float chestDepth=.105+.053*(1.-smoothstep(.435,.54,sy))+.055*smoothstep(.603,.663,sy);
      float neckSkin=neckline*smoothstep(.393,.437,sy)*(1.-smoothstep(.638,.679,sy))
        *smoothstep(-.006,.036,rogueBind.z)*(1.-smoothstep(chestDepth-.008,chestDepth+.009,rogueBind.z));
      // 消除旧图烘焙在脖子上的紫黑暗带和锁骨过曝，只保留适量原始起伏。
      float neckLuma=dot(diffuseColor.rgb,vec3(.27,.61,.12));
      // 内襟背面与颈侧共用一片旧投影，保留褶皱，滤掉胸前的深色孤点。
      float innerChest=smoothstep(.417,.45,sy)*(1.-smoothstep(.526,.559,sy))
        *(1.-smoothstep(.018,.044,throatX))*smoothstep(.071,.097,rogueBind.z)
        *(1.-smoothstep(.118,.145,rogueBind.z));
      float pigmentLoss=innerChest*(1.-smoothstep(.045,.177,neckLuma));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.173,.088),.87*pigmentLoss);
      // 原画的两条颈侧线从耳下向胸骨收束，锁骨向外上方延伸。
      float tendonX=throatX-.011-.51*clamp(sy-.486,0.,.163);
      float tendonSpan=smoothstep(.472,.515,sy)*(1.-smoothstep(.610,.655,sy));
      float tendon=exp(-pow(tendonX/.007,2.))*tendonSpan;
      float neckFold=exp(-pow((tendonX-.010)/.011,2.))*tendonSpan;
      float clavicleY=sy-(.466+.30*throatX-.74*throatX*throatX);
      float clavicleSpan=smoothstep(.007,.024,throatX)*(1.-smoothstep(.039,.070,throatX));
      float clavicle=exp(-pow(clavicleY/.008,2.))*clavicleSpan;
      float clavicleFold=exp(-pow((clavicleY-.011)/.013,2.))*clavicleSpan;
      float throatNotch=exp(-pow(throatX/.012,2.)-pow((sy-.476)/.019,2.));
      // 高光与骨下阴影沿同一弧线成对过渡，保持衣襟外侧原材质。
      float anatomy=.26*tendon-.16*neckFold+.24*clavicle-.15*clavicleFold-.18*throatNotch;
      vec3 neckBase=vec3(.49,.20,.104)*(.59+.58*smoothstep(.008,.48,neckLuma)+anatomy);
      diffuseColor.rgb=mix(diffuseColor.rgb,neckBase,(.52+.19*smoothstep(.51,.61,sy))*neckSkin);
      roughnessFactor=mix(roughnessFactor,.69,neckSkin);
      // 从胸前开口沿实测截面向上追到领尖，排除凹入的皮肤、外套及左侧发辫。
      float collarZ=rogueBind.z;
      float collarX=abs(rogueBind.x-.002);
      // 按门襟、胸前折面、领座和外翻领尖分别插值，胸口保留内凹深度。
      float frontRise=clamp((sy-.381)/.145,0.,1.);
      float turnOver=smoothstep(.515,.564,sy);
      float collarStand=smoothstep(.559,.611,sy);
      float collarInner=.002+.051*frontRise+.009*turnOver-.005*collarStand;
      float collarOuter=.013+.050*frontRise+.043*turnOver-.020*collarStand;
      float collarDepth=.153-.036*frontRise-.042*collarStand;
      float edgeWidth=clamp(fwidth(collarX)*.75,.00065,.003);
      float shirtBand=smoothstep(.379,.401,sy)*(1.-smoothstep(.582,.612,sy))
        *smoothstep(collarInner-.004-edgeWidth,collarInner+edgeWidth,collarX)
        *(1.-smoothstep(collarOuter-.007,collarOuter+.002,collarX))
        *smoothstep(collarDepth-.012,collarDepth+.003,collarZ);
      // 领下内折的深度低于外襟，沿原折缝向内延展，避开颈部皮肤。
      float innerFold=smoothstep(.424,.463,sy)*(1.-smoothstep(.531,.56,sy))
        *smoothstep(collarInner-.012,collarInner-.003,collarX)
        *(1.-smoothstep(.052,.065,collarX))*smoothstep(.091,.118,collarZ);
      shirtBand=max(shirtBand,innerFold)*(1.-neckSkin);
      float braidGuard=smoothstep(.062,.084,-rogueBind.x)*(1.-smoothstep(.53,.562,sy));
      shirtBand*=1.-braidGuard;
      // 外襟沿酒红马甲的内缘收窄，保留左侧发辫下方的织锦。
      float vestEdge=.014+.36*clamp(sy-.374,0.,.155)+.042*turnOver;
      shirtBand*=1.-smoothstep(vestEdge-.008,vestEdge+.002,collarX);
      // 下襟折痕紧靠马甲内缘，沿两侧折线定位原投影的暗带，避开中央锁骨。
      float dartX=rogueBind.x<0. ? .010+.65*(sy-.405) : .020+.81*(sy-.405);
      float creaseBand=(1.-smoothstep(.004,.011,abs(collarX-dartX)))
        *smoothstep(.395,.412,sy)*(1.-smoothstep(.445,.463,sy))
        *smoothstep(.106,.128,collarZ);
      shirtBand=max(shirtBand,.90*creaseBand);
      // 翻开领尖的底色与前襟共用暖亚麻，覆盖边缘旧图的青色反光。
      float collarTurn=smoothstep(.512,.557,sy)*(1.-smoothstep(.593,.628,sy))
        *smoothstep(.042,.064,collarX)*(1.-smoothstep(.091,.111,collarX))
        *smoothstep(.059,.099,collarZ)*(1.-smoothstep(.137,.169,collarZ));
      shirtBand=max(shirtBand,.79*collarTurn*(1.-neckSkin)*(1.-braidGuard));
      // 斜纹和压线跟随衬衫原网格，远处小于像素的纤维退回布料底色。
      float seamOffset=collarX-collarInner;
      float clothU=seamOffset+.20*collarZ;
      float clothV=sy-.55*collarZ;
      vec2 twill=vec2(clothU+clothV,clothU-clothV)*410.;
      vec2 shirtThread=sin(twill*6.283)*(1.-smoothstep(vec2(.15),vec2(.48),fwidth(twill)));
      // 将斜缝沿领口折面转向，压线两边保留窄亮边和凹槽。
      float foldU=seamOffset+.12*(collarZ-.135);
      float press=exp(-pow(abs(foldU-.005)*610.,2.));
      float facingFold=smoothstep(.495,.547,sy)*(1.-smoothstep(.545,.586,sy));
      float lipRoll=exp(-pow(abs(foldU-.002)*450.,2.));
      float seamLight=.78+.11*cos(foldU*176.)+.065*(shirtThread.x+shirtThread.y)-.24*press
        +.18*lipRoll-.15*facingFold*smoothstep(.012,.032,seamOffset);
      // 领口斜向缝线按实际投影尺寸淡出，防止远景出现白色虚线。
      float stitchPhase=(sy-.32*collarX)*181.;
      float stitchFade=1.-smoothstep(.16,.48,fwidth(stitchPhase));
      seamLight+=.23*press*stitchFade*smoothstep(-.35,.16,sin(6.283*stitchPhase));
      vec3 shirtLinen=vec3(.40,.259,.151)*seamLight*(1.-.14*facingFold);
      diffuseColor.rgb=mix(diffuseColor.rgb,shirtLinen,.97*shirtBand);
      roughnessFactor=mix(roughnessFactor,.83,shirtBand);
      // 从原翻领的橄榄色织物取分区，排除红马甲、衬衫、发辫与背侧衣料。
      float lapelHue=diffuseColor.g/max(.003,diffuseColor.r);
      float lapelDepth=smoothstep(.018,.052,rogueBind.z+.44*(sy-.56));
      float clothHue=smoothstep(.31,.53,lapelHue)*(1.-smoothstep(.62,.93,diffuseColor.b/max(.002,diffuseColor.g)));
      float lapelMask=(1.-shirtBand)*smoothstep(.092,.121,sx)*(1.-smoothstep(.213,.244,sx))
        *smoothstep(.168,.268,sy)*(1.-smoothstep(.584,.626,sy))*lapelDepth*clothHue;
      // 领座朝上翻折，轮廓高于前襟；沿旧织物分区把两片底布连起来。
      float standCollar=(1.-shirtBand)*smoothstep(.10,.134,sx)*(1.-smoothstep(.237,.278,sx))
        *smoothstep(.489,.55,sy)*(1.-smoothstep(.623,.671,sy))
        *smoothstep(.39,.69,lapelHue)*(1.-smoothstep(.64,.92,diffuseColor.b/max(.002,diffuseColor.g)));
      float coatCloth=max(lapelMask,.86*standCollar);
      // 沿内襟斜向编排成对卷草，收口的小叶以弧线接回主茎。
      vec2 silk=vec2(sx+.18*sy,sy-.38*sx-.32*rogueBind.z)*vec2(22.,19.5);
      float silkPixel=max(fwidth(silk.x),fwidth(silk.y));
      silk.x+=.08*sin(6.283*silk.y);
      vec2 leaf=fract(silk)-.5;
      leaf.x=abs(leaf.x);
      // 茎和内卷在圆弧右端相切，跨重复单元的顶底边界保持连续。
      vec2 bud=leaf-vec2(.206,.128);
      float angle=atan(bud.y,bud.x+.00001);
      float sweepAngle=angle<0.?angle+6.283185:angle;
      float spiral=abs(length(bud)-(.174-.021*sweepAngle));
      float vineT=smoothstep(-.39,.128,leaf.y);
      float stem=abs(leaf.x-mix(.0,.38,vineT))+.85*max(.0,leaf.y-.128);
      float crownLine=abs(leaf.x-.38*(1.-smoothstep(.128,.50,leaf.y)))+max(.128-leaf.y,.0);
      float seed=abs(length((leaf-vec2(.0,-.161))*vec2(1.5,.76))-.074);
      float tracery=min(min(spiral,seed),min(stem,crownLine));
      float embroidery=(1.-smoothstep(.007,.019+.36*silkPixel,tracery))
        *(1.-smoothstep(.06,.21,silkPixel));
      // 保留原网格衣褶的明暗，金线单独提高反射，远座逐渐退回织物底色。
      float coatValue=dot(diffuseColor.rgb,vec3(.28,.62,.10));
      // 沿肩片上下两条折边走金线，靠近衣领缺口自然收尖。
      float notch=max(0.,sx-.128);
      float upperHem=rogueBind.x<0. ? .498+.53*notch-1.7*notch*notch : .512+.77*notch-2.5*notch*notch;
      float lowerHem=.500-.37*notch-.82*notch*notch;
      float hemDistance=min(abs(sy-upperHem),abs(sy-lowerHem));
      float hemAA=clamp(.55*fwidth(hemDistance),.0004,.003);
      float edging=(1.-smoothstep(.0013,.0025+hemAA,hemDistance))*smoothstep(.127,.144,sx);
      // 原画的金线沿折边内侧留出一条更细的副线。
      float fineEdge=(1.-smoothstep(.00075,.0020+hemAA,abs(hemDistance-.0044)))*smoothstep(.127,.144,sx);
      float piping=max(max(.84*edging,.39*fineEdge),.24*smoothstep(.36,.62,coatValue));
      // 金线的位置沿绑定位曲面连续分布，镜像平铺避免柄部接缝跳变。
      vec2 embroideredUv=vec2(sx+.18*sy,sy-.38*sx-.32*rogueBind.z)*vec2(18.,14.);
      float sourcedThread=texture2D(lapelThread,embroideredUv).r;
      float threadBand=mix(embroidery,sourcedThread,.88*threadReady);
      float gilt=max(.75*threadBand*smoothstep(.003,.009,hemDistance),piping);
      // 原画翻领是暗橄榄底布，压低旧色图的大块金黄反光。
      vec3 twillBase=vec3(.040,.026,.012)*(.44+.65*smoothstep(.014,.21,coatValue));
      vec3 silkGold=vec3(.23,.086,.018)*(.66+.30*smoothstep(.02,.21,coatValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(twillBase,silkGold,gilt),coatCloth);
      roughnessFactor=mix(roughnessFactor,.88-.30*gilt,coatCloth);
      // 马甲的酒红织物接续至衬衫外沿，保留金扣、衣襟与发辫的原色。
      float vestRed=diffuseColor.r/max(.006,diffuseColor.g);
      // 沿 V 形内襟边界限定织纹，胸口的暖肤色也可能达到同一红色比例。
      float vestInner=smoothstep(vestEdge-.002,vestEdge+.010,collarX);
      float vestCloth=vestInner*(1.-neckSkin)*smoothstep(2.13,2.86,vestRed)*(1.-smoothstep(.133,.170,sx))
        *smoothstep(.162,.260,sy)*(1.-smoothstep(.493,.546,sy))*smoothstep(.059,.105,rogueBind.z)
        *(1.-shirtBand)*(1.-coatCloth);
      // 原画是暗红底布上的同色纹样，强光时仍保留深色织物的褶皱。
      vec2 vestFlow=vec2(rogueBind.x+.12*rogueBind.z,sy-.23*rogueBind.z)*vec2(2.18,2.38);
      // 按衣片深度贴合原画暗红线纹，贴图加载完成前沿用程序纹样。
      vec2 vestThreadUv=vec2(rogueBind.x+.12*rogueBind.z,sy-.23*rogueBind.z)*vec2(23.,17.);
      float weaveRose=mix(rogueBrocade(vestFlow),texture2D(vestThread,vestThreadUv).r,.92*vestReady);
      float vestValue=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      vec3 vestBurgundy=vec3(.083,.010,.010)*(.57+.64*smoothstep(.01,.19,vestValue));
      vec3 vestEmbroidery=vec3(.237,.032,.023)*(.63+.37*smoothstep(.02,.18,vestValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vestBurgundy,vestEmbroidery,weaveRose*.96),vestCloth*.85);
      roughnessFactor=mix(roughnessFactor,.89,vestCloth);
      // 原鼻部贴图包含侧影与高光。还原皮肤底色，鼻孔内壁继续沿用原纹理。
      vec2 noseCoord=rogueBind.xy-vec2(.001,.744);
      vec2 nostrilUV=(vec2(abs(noseCoord.x),noseCoord.y)-vec2(.009,-.009))/vec2(.004,.0024);
      float socketCore=exp(-dot(nostrilUV,nostrilUV));
      float noseZone=(1.-smoothstep(.48,1.22,length(noseCoord/vec2(.028,.047))))
        *smoothstep(.716,.731,sy)*smoothstep(.145,.18,rogueBind.z);
      float bareNose=noseZone*(1.-.91*smoothstep(.04,.90,socketCore));
      float noseWarm=exp(-dot(noseCoord/.019,noseCoord/.019));
      vec3 noseTone=mix(vec3(.46,.193,.094),vec3(.46,.132,.063),noseWarm);
      diffuseColor.rgb=mix(diffuseColor.rgb,noseTone,.56*bareNose);
      // 让鼻尖小范围接收场景高光，鼻翼两侧仍保留柔和过渡。
      vec3 noseSurface=(rogueBind-vec3(.001,.746,.203))/vec3(.013,.013,.022);
      float tipGloss=exp(-dot(noseSurface,noseSurface));
      roughnessFactor=mix(roughnessFactor,.39,tipGloss);
      // 鬓角与发顶保留暖栗色反光，不把背光染到眼球、皮肤或耳饰上。
      float hairBand=max(smoothstep(.875,.92,sy),smoothstep(.077,.111,sx)*smoothstep(.598,.682,sy)*(1.-sideSkin));
      // 额前沿原发旋向左梳起。绑定坐标使绒毛随头转动，远处滤去细丝。
      float browX=rogueBind.x;
      // 原画发根沿分缝偏向右上，额心到两侧是低频的拱形变化。
      float rootShape=exp(-pow(abs(browX-.018)/.040,2.));
      float rootY=.871+.012*rootShape+.0035*sin(48.*browX+.12)+.001*cos(138.*browX+.6);
      float hairDepth=sy-rootY;
      float hairU=browX+.46*hairDepth+6.*hairDepth*hairDepth;
      float strandU=hairU*640.+.22*sin(hairU*536.);
      float strandFade=1.-smoothstep(.18,.58,fwidth(strandU));
      float downy=sin(strandU*6.283)*strandFade;
      // 细丝在正常牌桌距离已小于像素，保留随分缝弯曲的小绺并过滤远景锯齿。
      float rootPixel=fwidth(hairU);
      float clump=sin(488.*hairU+.72*sin(227.*hairU))*(1.-smoothstep(.002,.006,rootPixel));
      float fringe=sin(1080.*hairU)*(1.-smoothstep(.001,.003,rootPixel));
      float tufts=.0011*clump+.0006*fringe+.0007*downy;
      float scalp=(1.-smoothstep(.038,.068,sx))*smoothstep(.129,.156,rogueBind.z)
        *(1.-smoothstep(.893,.913,sy));
      // 贴发处由稀到密，背光下仍让额头底色透过绒毛。
      float roots=smoothstep(-.013,.015,hairDepth+tufts)*scalp;
      vec3 chestnut=vec3(.032,.008,.003)*(.91+.27*downy+.26*sin(hairU*283.));
      diffuseColor.rgb=mix(diffuseColor.rgb,chestnut,.985*roots*roots);
      float amberEdge=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.8);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,.96,.87),hairBand);
      `:''}
    `).replace('#include <opaque_fragment>',`
      ${face?`
      // 眼窝旧网格的硬折会切断眉下高光。以眼角为基准重建渐变，保留环境光的左右差异。
      bool outerRight=rogueBind.x>.0034;
      vec3 socketCenter=outerRight?vec3(.05193,.79068,.15874):vec3(-.0451,.78658,.15513);
      vec3 socketDelta=rogueBind-socketCenter;
      float tailX=socketDelta.x*(outerRight?1.:-1.)/.0248;
      float lidY=(socketDelta.y-(outerRight?.16:.149)*tailX*.0248)/.0126;
      float contour=length(vec2(tailX*.83,lidY*(lidY<0.?.68:.52)));
      float blendEye=(1.-smoothstep(1.04,1.85,contour))*(1.-smoothstep(.019,.038,abs(socketDelta.z)));
      float browFold=lidY+.52*tailX*tailX;
      float creaseShade=exp(-pow(abs(browFold-1.8)*2.6,2.));
      float wingShade=smoothstep(.64,1.09,tailX)*(1.-smoothstep(.05,.42,abs(lidY-.85*(tailX-.87))));
      // 眼眶随皮肤接收环境光，只有靠近睫毛根的区域使用深色眼妆。
      float lashRoot=exp(-pow(abs(lidY-.54)*1.52,2.));
      vec3 shadowTone=mix(vec3(.46,.193,.088),vec3(.213,.075,.029),smoothstep(-1.17,1.1,lidY));
      shadowTone*=1.-.31*lashRoot;
      shadowTone*=1.-.26*creaseShade-.7*wingShade;
      shadowTone*=clamp(.77+.20*length(irradiance),.77,1.24);
      outgoingLight=mix(outgoingLight,shadowTone,blendEye*mix(.23,.55,smoothstep(-.84,.51,lidY)));
      // 原画上眼尾的眼线向太阳穴收尖，下眼缘保留暖棕色卧蚕阴影。
      float wingY=lidY-1.04*(tailX-.90);
      float wingTip=smoothstep(1.02,1.52,tailX);
      float wingWidth=mix(.36,.085,wingTip);
      float tailShade=smoothstep(.62,.86,tailX)*(1.-smoothstep(1.15,1.52,tailX))
        *(1.-smoothstep(.035,wingWidth,abs(wingY)))*(1.-smoothstep(.014,.036,abs(socketDelta.z)));
      float underEye=exp(-pow(abs(lidY+.78-.49*tailX*tailX)*3.8,2.))
        *(1.-smoothstep(.74,1.12,abs(tailX)))*blendEye;
      // 眉骨下的暖影沿眼裂外轮廓展开，内眼角保留鼻梁反光，眼尾增加眼窝深度。
      float socketArch=lidY+.59*tailX*tailX;
      float upperFold=exp(-pow(abs(socketArch-1.06)*3.9,2.));
      float eyeShade=smoothstep(.14,.65,socketArch)*(1.-smoothstep(.86,1.84,socketArch));
      float orbitalMask=(1.-smoothstep(.84,1.28,abs(tailX)))*(1.-smoothstep(.014,.034,abs(socketDelta.z)));
      // 下睫根部的眼影沿外眼角渐宽，向颧骨自然淡出。
      float kohlY=lidY+.94-.60*tailX*tailX;
      float kohl=smoothstep(-.52,.55,tailX)*exp(-pow(abs(kohlY)*2.55,2.))*orbitalMask;
      outgoingLight*=1.-.53*underEye;
      // 将下睫根的暗影向外眼角集中，内眼角保留原有湿线。
      float lashFan=smoothstep(.20,.62,tailX)*(1.-smoothstep(.98,1.23,tailX));
      float lashRootPattern=.74+.26*sin(22.*tailX+5.*kohlY)*(1.-smoothstep(.08,.26,fwidth(tailX)));
      outgoingLight*=1.-kohl*vec3(.61,.74,.75);
      outgoingLight*=1.-.37*lashFan*lashRootPattern*exp(-pow(abs(kohlY+.15)*3.2,2.))*orbitalMask;
      outgoingLight*=1.-orbitalMask*(.36*eyeShade+.20*upperFold)*vec3(.88,1.06,1.13);
      outgoingLight=mix(outgoingLight,vec3(.012,.003,.002),.94*tailShade);
      // 在原模型的绑定空间区分面颊、唇红和发际线，转头时遮罩与皮肤同步。
      // 颧骨与耳前暗部用较宽衰减带衔接，侧面保留真实体积。
      float complexion=(1.-smoothstep(.069,.104,sx))*smoothstep(.643,.687,sy)
        *(1.-smoothstep(.853,.881,sy))*smoothstep(.094,.141,rogueBind.z);
      float lipDistance=length((rogueBind.xy-vec2(.002,.705))/vec2(.034,.014));
      // 鼻唇区的皮肤着色从动态唇弓外侧开始，唇峰保持本身的材质。
      float lipBorder=.7046+rogueLipEdge(rogueBind.x-.0034,rogueLipMotion.x);
      float upperSkin=smoothstep(lipBorder-.001,lipBorder+.002,sy);
      float bareSkin=complexion*smoothstep(.75,1.22,lipDistance)*(1.-roots)
        *max(upperSkin,max(1.-smoothstep(.690,.701,sy),smoothstep(.021,.031,abs(rogueBind.x-.0034))));
      // 保持纹理亮暗顺序，压缩被暖灯叠加放大的红色，暗处按实际环境照度回填。
      float skinLight=dot(outgoingLight,vec3(.213,.715,.072));
      float pigment=smoothstep(.007,.068,skinLight);
      float indirect=clamp(length(irradiance)*.27,.18,1.);
      float softFill=indirect*pigment*(1.-smoothstep(.15,.72,skinLight));
      vec3 balanced=mix(outgoingLight,vec3(skinLight),.12*pigment);
      // 原画脸部阴影有明显的体积感，降低均匀补光并保留暖色反射。
      balanced+=sqrt(max(outgoingLight,vec3(0.)))*vec3(.28,.34,.30)*softFill;
      balanced/=1.+.36*max(0.,skinLight-.33);
      // 眉骨下方和鼻梁两侧形成连续的眼窝阴影，向脸颊外侧渐隐，避开活动眼球和睫毛。
      vec2 hollowUv=vec2(tailX*.76,(lidY-.19+.32*tailX*tailX)*.54);
      float hollow=(1.-smoothstep(.38,1.31,length(hollowUv)))*(1.-smoothstep(.018,.041,abs(socketDelta.z)));
      float browShade=smoothstep(-.48,.9,lidY);
      balanced*=1.-hollow*vec3(.38,.48,.51)*(.72+.28*browShade);
      // 暖光下保留额头和颧骨的颜色；暗部只抬起低亮度皮肤，不改变眉毛和发际线。
      float skinMid=smoothstep(.021,.13,skinLight)*(1.-smoothstep(.2,.61,skinLight));
      float highlight=smoothstep(.21,.76,skinLight);
      // 将额头与鼻梁的高亮还原到原画的暖陶色，压住顶光下发黄的皮肤。
      balanced*=mix(vec3(.96,.87,.83),vec3(.59,.365,.315),highlight);
      balanced+=vec3(.042,.016,.008)*skinMid*(1.-hollow);
      // 酒馆顶灯下保留暖棕肤色，背光侧颊部由周围皮肤提供反射色，避开眼窝和唇线。
      float blush=smoothstep(.021,.05,sx)*(1.-smoothstep(.074,.103,sx))
        *smoothstep(.671,.711,sy)*(1.-smoothstep(.744,.777,sy));
      balanced=mix(balanced,vec3(.32,.105,.052)*(.58+.42*indirect),.35*blush);
      // 额头保留发旋下的柔和遮光，颧骨的血色沿鼻梁向两侧渐退。
      float foreheadWarm=smoothstep(.797,.857,sy)*(1.-smoothstep(.048,.087,sx));
      vec2 flushUV=vec2((sx-.044)/.052,(sy-.746)/.030);
      float flush=exp(-dot(flushUV,flushUV))*smoothstep(.023,.19,skinLight);
      balanced*=1.-vec3(.16,.24,.23)*foreheadWarm;
      balanced*=1.-vec3(.0,.15,.13)*flush;
      balanced+=vec3(.043,.004,.002)*flush*indirect;
      // 使用已有面部纹理的明暗细节还原皮肤层次，屏幕像素不足时自动退回平滑底色。
      float skinDetail=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      float skinContrast=smoothstep(.045,.30,skinDetail);
      balanced*=mix(.79,1.03,skinContrast);
      balanced=mix(balanced,balanced*vec3(.88,.94,.98),.56);
      outgoingLight=mix(outgoingLight,balanced,bareSkin);
      // 暖色间接光只进入背光颌缘，口角和耳饰仍使用原材质。
      outgoingLight+=vec3(.031,.012,.006)*jawSkin*indirect*(1.-smoothstep(.035,.19,skinLight));
      // 颏下漫反射平滑过渡到颈侧。保留灯光方向并限制正对灯光的锁骨亮度。
      float underChin=smoothstep(.566,.656,sy);
      vec3 throatLight=outgoingLight/(1.+1.05*max(0.,skinLight-.12));
      throatLight*=vec3(.90,.82,.82)*(.80+.20*smoothstep(.48,.575,sy)-.27*underChin);
      throatLight+=vec3(.088,.036,.019)*indirect*(1.-smoothstep(.06,.34,skinLight));
      outgoingLight=mix(outgoingLight,throatLight*vec3(.86,.92,.94)*(1.+.78*anatomy),neckSkin);
      // 暖光从内襟反射到折面，保留背光深度，避免原图暗线与实时阴影叠黑。
      vec3 linenLight=outgoingLight/(1.+.82*max(0.,skinLight-.22));
      // 原画折面保留暖光，低饱和彩色反射在亚麻上柔和衰减。
      float coolLinen=smoothstep(-.05,.13,linenLight.b-linenLight.r);
      linenLight=mix(linenLight,linenLight*vec3(1.13,.88,.62),coolLinen*.87);
      linenLight+=vec3(.17,.083,.036)*seamLight*indirect*(1.-smoothstep(.02,.32,skinLight));
      // 缝底的间接反射与领面的直射高光分离，保留折痕深度。
      linenLight+=vec3(.165,.082,.034)*creaseBand*(1.-smoothstep(.016,.22,skinLight));
      outgoingLight=mix(outgoingLight,linenLight,shirtBand);
      // 依原画压暗大面积织物，高亮纹样仍比底布明亮，避免浅绿涂漆的观感。
      float coatLuma=dot(outgoingLight,vec3(.213,.715,.072));
      float coatTone=smoothstep(.08,.48,coatLuma);
      outgoingLight*=mix(vec3(1.),mix(vec3(.72,.65,.57),vec3(.74,.67,.59),coatTone),coatCloth);
      // 亚麻衬领沿现有色图轻微降低过曝，保留布面折线。
      outgoingLight*=mix(vec3(1.),vec3(.87,.88,.84),shirtBand);
      // 颊部纹理跟随蒙皮前的位置。低分辨率下由多级纹理过滤细节，鼻翼折返处自然衰减。
      vec2 pigmentUv=(rogueBind.xy-vec2(-.096,.696))/vec2(.192,.096);
      float freckles=texture2D(cheekPigment,pigmentUv).r;
      float cheekSkin=smoothstep(.113,.146,rogueBind.z)*bareSkin*(1.-smoothstep(.769,.779,sy));
      // 面颊中段的原画雀斑由面部投影提供，侧端保留补充纹理。
      float freckleFallback=mix(1.,.42,referenceReady*(1.-smoothstep(.045,.082,sx)));
      outgoingLight*=1.-freckles*cheekSkin*freckleFallback*vec3(.98,1.48,1.55);
      // 痣沿颧骨表面取三维距离，转头时自然缩短，远座按像素足迹衰减。
      vec3 moleDelta=(rogueBind-vec3(.0738,.759,.155))*vec3(.94,1.,.55);
      float moleDistance=length(moleDelta);
      float molePixel=max(.00025,fwidth(moleDistance));
      float mole=(1.-smoothstep(.00135-molePixel*.38,.00355+molePixel*.48,moleDistance))
        *(1.-smoothstep(.002,.007,molePixel));
      outgoingLight=mix(outgoingLight,vec3(.085,.019,.008)*(.55+.45*indirect),.82*mole);
      // 朝下的鼻底接收面颊反射。光越强补偿越小，留出鼻孔与唇峰。
      float underNose=(1.-smoothstep(.733,.749,sy))*bareNose;
      float softBounce=(1.-smoothstep(.025,.21,skinLight))*(.36+.64*indirect);
      outgoingLight+=vec3(.29,.12,.055)*underNose*softBounce;
      // 眉头处纤维近乎直立，向外顺着眉弓倾斜。像素不足时回到原图。
      float browOut=abs(rogueBind.x-.0034);
      float browArch=.826+.010*smoothstep(.018,.058,browOut)-.014*smoothstep(.059,.09,browOut);
      float browHeight=sy-browArch;
      float browMask=(1.-smoothstep(.005,.013,abs(browHeight)))*smoothstep(.009,.02,browOut)
        *(1.-smoothstep(.072,.087,browOut))*smoothstep(.117,.145,rogueBind.z);
      float grainU=(browOut-browHeight*(.25+smoothstep(.014,.07,browOut)*1.6))*528.;
      float detailFade=1.-smoothstep(.23,.56,fwidth(grainU));
      float strokes=sin(6.283*grainU+.57*sin(8.2*grainU))*.65+.35*sin(4.19*grainU);
      float browHair=browMask*(1.-smoothstep(.09,.22,skinLight));
      // 眉头的短毛沿鼻梁向外疏开，眉峰保留毛束，避免内缘出现实心色块。
      float rootFade=1.-smoothstep(.010,.021,browOut);
      outgoingLight*=1.+(.35*strokes*detailFade-.29)*browHair*(1.-rootFade);
      // 外侧短绒在原眉毛上缘形成细碎轮廓，近景可见，远处按像素覆盖率淡出。
      float strands=smoothstep(.09,.83,strokes)*detailFade*browMask*(1.-rootFade);
      outgoingLight*=1.-.27*strands*(1.-smoothstep(.12,.28,skinLight));
      // 沿发际线收掉原图的青绿底色。耳环和眼妆保留各自的反射。
      // 两侧鬓角起点不同，按蒙皮深度隔开眼尾和鬓发。保留耳饰和衣领的原色。
      float templeStart=outerRight?.086:.078;
      float temple=smoothstep(templeStart-.007,templeStart+.008,sx)
        *smoothstep(.762,.806,sy)*smoothstep(.119,.144,rogueBind.z);
      float coolLock=smoothstep(.42,.82,outgoingLight.g/(outgoingLight.r+.009));
      float lockValue=dot(outgoingLight,vec3(.213,.715,.072));
      outgoingLight=mix(outgoingLight,lockValue*vec3(1.44,.58,.34),hairBand*coolLock*.88);
      // 旧贴图上的绿灰光斑以栗色还原，明暗仍取自当前光照。
      outgoingLight=mix(outgoingLight,lockValue*vec3(1.62,.49,.22),temple*coolLock*.94);
      outgoingLight+=vec3(.048,.017,.006)*hairBand*amberEdge;
      // 原发块仅在头顶和鬓角压缩烘焙亮带，沿发束保留栗色反光，避开眉骨和耳饰。
      float crownCoat=smoothstep(.86,.916,sy)*smoothstep(.063,.132,rogueBind.z);
      float sideCoat=smoothstep(.089,.128,sx)*smoothstep(.759,.822,sy)*smoothstep(.041,.106,rogueBind.z);
      // 外卷伸在脸颊以外，向后绕回耳根；压低原发块浅色端面的烘焙高光。
      float freeCurl=(1.-smoothstep(-.232,-.18,rogueBind.x))*smoothstep(.60,.666,sy)
        *(1.-smoothstep(.79,.838,sy));
      // 耳后原发块的烘焙浅斑压回深栗底色，遮罩止于面颊和耳钉后侧。
      float behindEar=smoothstep(.111,.151,sx)*smoothstep(.627,.734,sy)
        *(1.-smoothstep(.044,.112,rogueBind.z));
      float capBack=smoothstep(.811,.914,sy)*(1.-smoothstep(.012,.119,rogueBind.z));
      // 左耳后的原投影夹有肤色和金边，按发束深度隔离，避免串到真实耳廓。
      float beneathHoop=smoothstep(.093,.124,-rogueBind.x)*smoothstep(.618,.667,sy)
        *(1.-smoothstep(.755,.796,sy))*smoothstep(.015,.052,rogueBind.z);
      // 右耳后发帽也带旧耳饰的金色投影，沿耳根至颈后的深度淡出，独立耳环不参与。
      float rightNape=smoothstep(.061,.091,rogueBind.x)*smoothstep(.624,.676,sy)
        *(1.-smoothstep(.744,.792,sy))*(1.-smoothstep(.064,.103,rogueBind.z));
      beneathHoop=max(beneathHoop,rightNape);
      float underLocks=max(beneathHoop,max(behindEar,capBack));
      outgoingLight=mix(outgoingLight,vec3(.085,.024,.012)*(.5+.5*indirect),.83*beneathHoop);
      float lockCover=max(underLocks,max(freeCurl,max(crownCoat,sideCoat)));
      outgoingLight*=1.-.75*underLocks;
      outgoingLight*=1.-.67*freeCurl;
      float lockLuma=dot(outgoingLight,vec3(.28,.6,.12));
      vec3 mahogany=vec3(1.52,.52,.24)*lockLuma/(1.+1.9*lockLuma);
      outgoingLight=mix(outgoingLight,mahogany,.78*lockCover);
      // 额前原发梢高出额骨约三厘米，按真实深度区分发丝与眉骨，去掉贴图背面的灰白亮边。
      float fringeDepth=smoothstep(.177,.193,rogueBind.z);
      float fringeLine=abs(rogueBind.x+.043+.45*(sy-.846));
      float fringeTip=fringeDepth*(1.-smoothstep(.009,.023,fringeLine))
        *smoothstep(.815,.841,sy)*(1.-smoothstep(.876,.9,sy));
      float curlU=(rogueBind.x+.45*sy+.13*rogueBind.z)*617.;
      float curlFiber=sin(6.283*curlU)*(1.-smoothstep(.12,.51,fwidth(curlU)));
      vec3 fringeTone=vec3(.041,.011,.005)*(1.+.22*curlFiber+.53*amberEdge);
      outgoingLight=mix(outgoingLight,fringeTone,.95*fringeTip);
      // 辫面反射来自衣领附近的环境光，保留明度并约束绿灰反光的色相。
      float braidLight=dot(outgoingLight,vec3(.213,.715,.072));
      // 深栗底色与上方卷发衔接，只让每股朝光的脊线保留铜色亮边。
      float glint=pow(ridge,5.)*(.76+.24*fiber);
      vec3 braidTone=vec3(1.88,.412,.142)*braidLight*(.25+.37*glint);
      outgoingLight=mix(outgoingLight,braidTone,.97*braid.z);
      // 消除额头皮肤高光在深色发根下形成的灰绿色带。
      outgoingLight=mix(outgoingLight,chestnut+vec3(.012,.003,.001)*amberEdge,.82*roots*roots);
      `:''}
      ${face?`
      // 用眼距横向定位，纵向按原画眼线、鼻尖、唇线、下巴分段对齐。
      float referenceX=518.+(rogueBind.x-.0034)*627.;
      float referenceY=sy>.789?207.-(sy-.789)*684.:
        sy>.744?mix(240.,207.,(sy-.744)/.045):
        sy>.705?mix(263.,240.,(sy-.705)/.039):mix(296.,263.,(sy-.637)/.068);
      vec2 referenceUv=(vec2(referenceX,referenceY)-vec2(440.,140.))/vec2(160.,167.);
      // 软遮罩避开角膜、发丝和耳根；远侧颞部与下颌继续使用原贴图。
      float sideView=smoothstep(.28,.79,normal.z);
      float faceMap=bareSkin*(1.-smoothstep(.066,.096,sx))*(1.-.88*blendEye)
        *mix(.57,1.,sideView);
      // 用原画上眼窝的棕色中间调衔接眉骨与上睑；低亮的眉毛与睫缘仍由各自材质绘制。
      vec2 warmSocketUv=referenceUv+vec2(0.,-1.5/167.);
      vec3 paintedOrbit=texture2D(faceReference,warmSocketUv).rgb;
      float orbitValue=dot(paintedOrbit,vec3(.213,.715,.072));
      float orbitArc=smoothstep(.53,.92,socketArch)*(1.-smoothstep(1.45,2.22,socketArch));
      float orbitTransfer=orbitArc*orbitalMask*smoothstep(.048,.092,orbitValue)
        *smoothstep(.39,.83,normal.z)*referenceReady;
      vec3 orbitWarm=paintedOrbit*clamp(.78+.25*skinLight,.78,1.12);
      outgoingLight=mix(outgoingLight,orbitWarm,.71*orbitTransfer);
      // 唇缘留给口型动画，眉区另行完整采样以覆盖旧眉纹。
      float browGuard=smoothstep(.010,.019,sx)*(1.-smoothstep(.070,.091,sx))
        *smoothstep(.797,.813,sy)*(1.-smoothstep(.849,.861,sy));
      float lipGuard=1.-smoothstep(.75,1.28,length((rogueBind.xy-vec2(.0034,.705))/vec2(.043,.020)));
      faceMap*=smoothstep(.623,.653,sy)*(1.-smoothstep(.849,.879,sy))*(1.-browGuard)*(1.-lipGuard);
      // 原画的下颌轮廓外是深色背景。侧面按下颌深度逐渐退出正面投影，
      // 让耳前皮肤延续自身受光，转头时不会把原画轮廓印在脸上。
      float jawTurn=smoothstep(.029,.062,sx)*(1.-smoothstep(.697,.748,sy));
      faceMap*=mix(1.,smoothstep(.120,.154,rogueBind.z),jawTurn);
      vec3 paintedSkin=texture2D(faceReference,referenceUv).rgb;
      float paintedValue=dot(paintedSkin,vec3(.213,.715,.072));
      float referenceSkinMask=smoothstep(.031,.085,paintedValue);
      float lightingMix=clamp(.77+.33*skinLight,.77,1.18);
      // 鼻尖与鼻翼依靠当前曲面受光，不在鼻尖投射带硬边的固定原画高光。
      float paintedNose=1.-smoothstep(.36,1.46,length((rogueBind.xy-vec2(.001,.744))/vec2(.024,.027)));
      outgoingLight=mix(outgoingLight,paintedSkin*lightingMix,faceMap*referenceSkinMask*.97*(1.-paintedNose)*referenceReady);
      // 提取原画中细小的深色斑点，保留三维曲面对大尺度明暗的响应。
      vec2 freckleStep=vec2(1.8/160.,1.8/167.);
      vec3 skinNeighborhood=.25*(texture2D(faceReference,referenceUv+vec2(freckleStep.x,0.)).rgb
        +texture2D(faceReference,referenceUv-vec2(freckleStep.x,0.)).rgb
        +texture2D(faceReference,referenceUv+vec2(0.,freckleStep.y)).rgb
        +texture2D(faceReference,referenceUv-vec2(0.,freckleStep.y)).rgb);
      float originalSpot=dot(skinNeighborhood-paintedSkin,vec3(.213,.715,.072));
      float fineFreckles=smoothstep(.014,.087,originalSpot)
        *smoothstep(.731,.747,sy)*(1.-smoothstep(.773,.785,sy))
        *(1.-smoothstep(.069,.091,sx))*bareSkin*(1.-blendEye)*(1.-paintedNose);
      // 屏幕像素不足时渐隐细雀斑，避免移动过程中出现一闪一闪的深色噪点。
      float referenceFootprint=max(fwidth(referenceX),fwidth(referenceY));
      outgoingLight*=1.-.52*fineFreckles*referenceSkinMask
        *(1.-smoothstep(.55,1.65,referenceFootprint))*referenceReady;
      // 颧骨亮面保留曲面的光照方向，使用原画的暖色过渡压低实拍中孤立的高亮色块。
      float cheekPeak=exp(-dot(vec2((sx-.061)/.033,(sy-.754)/.024),vec2((sx-.061)/.033,(sy-.754)/.024)));
      float cheekLuma=dot(outgoingLight,vec3(.213,.715,.072));
      float cheekHighlight=cheekPeak*smoothstep(.15,.34,cheekLuma)*smoothstep(.113,.147,rogueBind.z)
        *bareSkin*(1.-blendEye)*(1.-mole);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.84,.78,.74),.67*cheekHighlight);
      // 面颊下方用柔和反射连接颧骨与下颌，保留立体感并缓和口角外侧的凹影。
      vec2 lowerCheekUv=vec2((sx-.058)/.023,(sy-.711)/.027);
      float cheekFill=exp(-dot(lowerCheekUv,lowerCheekUv))*smoothstep(.104,.141,rogueBind.z)
        *bareSkin*(1.-smoothstep(.16,.37,cheekLuma))*(1.-.55*faceMap*referenceReady);
      outgoingLight+=vec3(.121,.057,.034)*cheekFill*(.65+.35*indirect);
      // 对齐后原画两侧颊部暗带不对称，沿表面压低眼下的过强亮度。
      vec2 leftCheekUv=(rogueBind.xy-vec2(-.062,.736))/vec2(.031,.039);
      vec2 nearNoseUv=(rogueBind.xy-vec2(.022,.732))/vec2(.016,.023);
      float portraitShade=.26*exp(-dot(leftCheekUv,leftCheekUv))+.28*exp(-dot(nearNoseUv,nearNoseUv));
      outgoingLight*=1.-portraitShade*smoothstep(.117,.153,rogueBind.z)*bareSkin*(1.-blendEye);
      // 人中采用原画鼻底至唇峰之间的肤色，让高光从鼻下渐入上唇。
      float grooveY=mix(253.,246.,smoothstep(.714,.733,sy));
      vec2 grooveUv=(vec2(referenceX,grooveY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 grooveColor=texture2D(faceReference,grooveUv).rgb*lightingMix;
      // 人中起点沿两侧唇峰上移，避免用肤色覆写唇红。
      float grooveMask=smoothstep(lipBorder-.0006,lipBorder+.004,sy)*(1.-smoothstep(.725,.737,sy))
        *(1.-smoothstep(.011,.026,abs(rogueBind.x-.002)))*smoothstep(.144,.170,rogueBind.z);
      outgoingLight=mix(outgoingLight,grooveColor,.78*grooveMask*referenceReady);
      // 原画人中暖而哑，压低旧色图在唇峰上方留下的浅色硬边。
      vec2 upperSeam=(rogueBind.xy-vec2(.0034,.717))/vec2(.024,.008);
      float paleRidge=exp(-dot(upperSeam,upperSeam))*smoothstep(.153,.175,rogueBind.z)
        *smoothstep(.15,.34,dot(outgoingLight,vec3(.213,.715,.072)));
      outgoingLight*=1.-vec3(.10,.20,.23)*paleRidge;

      // 鼻翼褶皱的投影保留暗芯，只抬亮鼻孔外侧与面颊相接的位置。
      float alaX=abs(rogueBind.x-.001);
      float wingFade=smoothstep(.010,.016,alaX)*(1.-smoothstep(.022,.033,alaX))
        *smoothstep(.723,.739,sy)*(1.-smoothstep(.748,.762,sy))*smoothstep(.145,.174,rogueBind.z);
      vec3 wingColor=texture2D(faceReference,referenceUv+vec2(sign(rogueBind.x-.001)*.042,-.008)).rgb*lightingMix;
      outgoingLight=mix(outgoingLight,wingColor,.25*wingFade*referenceReady);
      // 在真正的唇线外侧柔化旧贴图折痕，取原画相邻皮肤色而不覆盖嘴角暗芯。
      float smileX=abs(rogueBind.x-.0034);
      float smileFold=(1.-smoothstep(.006,.025,abs(smileX-.042)))
        *smoothstep(.030,.035,smileX)*(1.-smoothstep(.718,.735,sy))
        *smoothstep(.686,.700,sy)*smoothstep(.119,.153,rogueBind.z);
      vec2 smileSkinUv=referenceUv+vec2(sign(rogueBind.x-.0034)*.029,-.021);
      vec3 smileSkin=texture2D(faceReference,smileSkinUv).rgb*lightingMix;
      float smileValue=dot(outgoingLight,vec3(.213,.715,.072));
      float smileSourceValue=dot(smileSkin,vec3(.213,.715,.072));
      // 优先淡化嘴角外侧的宽暗折痕，保留窄唇缝末端。
      float oldCrease=smoothstep(.003,.042,smileSourceValue-smileValue);
      outgoingLight=mix(outgoingLight,smileSkin,.81*smileFold*oldCrease*referenceReady);
      // 唇色取原画的暖红比例，保持活动嘴唇自身的明暗及唇缝遮挡。
      vec2 lipReference=vec2(515.+(rogueBind.x-.0034)*690.,261.-(sy-.705)*640.);
      vec3 referenceLip=texture2D(faceReference,(lipReference-vec2(440.,140.))/vec2(160.,167.)).rgb;
      float lipRed=referenceLip.r/max(.025,referenceLip.g);
      float lipShapeMask=(1.-smoothstep(.73,1.02,length((rogueBind.xy-vec2(.0034,.704))/vec2(.029,.016))))
        *smoothstep(.152,.172,rogueBind.z)*smoothstep(2.9,4.6,lipRed);
      // 只采用色度，避免原画中的固定唇缝与说话时的唇缝叠在一起。
      float outputLipValue=dot(outgoingLight,vec3(.213,.715,.072));
      float referenceLipValue=dot(referenceLip,vec3(.213,.715,.072));
      vec3 lipChroma=referenceLip*min(2.0,outputLipValue/max(.032,referenceLipValue));
      outgoingLight=mix(outgoingLight,lipChroma,.43*lipShapeMask*referenceReady);
      // 合唇时取原画唇红的成对采样，减少固定明暗造成的视觉偏斜。
      vec2 reflectedLipUv=(vec2(1030.-lipReference.x,lipReference.y)-vec2(440.,140.))/vec2(160.,167.);
      vec3 balancedLip=.5*(referenceLip+texture2D(faceReference,reflectedLipUv).rgb);
      float restPaint=1.-smoothstep(.001,.006,rogueLipMotion.x);
      // 排除中央唇缝的暗芯，张口时逐渐回到原有动画材质。
      float lipSurface=(1.-smoothstep(.700,.705,sy))*smoothstep(.047,.12,referenceLipValue)*lipShapeMask
        *smoothstep(.42,.84,normal.z)*referenceReady;
      // 压低下唇过亮的横带，保留原画中央小范围反射。
      vec3 lipTone=balancedLip*lightingMix;
      outgoingLight=mix(outgoingLight,lipTone,.65*restPaint*lipSurface);
      outgoingLight*=1.-vec3(.10,.28,.25)*restPaint*lipSurface*smoothstep(.10,.32,outputLipValue);


      // 以眼线为参照，将原画整段眉形和邻近皮肤映射到同一蒙皮表面，覆盖旧眉边缘。
      float browOffset=7.0-2.2*smoothstep(.042,.079,sx);
      float browDistance=abs(rogueBind.x-.0034);
      // 以原画眉心至眉峰的采样位置为轴，增厚眉头，向外侧眉尾逐渐恢复原宽度。
      float browSampleY=referenceY+browOffset;
      float browCenterY=195.-15.*smoothstep(.015,.066,browDistance)
        +8.*smoothstep(.066,.088,browDistance);
      float browFullness=(1.-smoothstep(.026,.066,browDistance))
        *(1.-smoothstep(7.,15.,abs(browSampleY-browCenterY)));
      browSampleY=mix(browSampleY,browCenterY,.43*browFullness);
      float browTail=smoothstep(.059,.078,browDistance);
      // 将眉峰的抬升分摊到两侧，用连续弧线接上眉尾。
      float browPeakShift=exp(-pow(abs(browDistance-.061)/.021,2.));
      float browBand=1.-smoothstep(7.,15.,abs(browSampleY-browCenterY));
      browSampleY+=(4.1*browPeakShift-1.4*browTail)*browBand;
      vec2 browUv=(vec2(referenceX,browSampleY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 paintedBrow=texture2D(faceReference,browUv).rgb;
      // 从眉间向鬓角过渡，靠发根和眼窝处退回各自的材质。
      float browTransfer=smoothstep(.004,.012,sx)*(1.-smoothstep(.072,.092,sx))
        *smoothstep(.796,.809,sy)*(1.-smoothstep(.852,.877,sy))
        *smoothstep(.117,.147,rogueBind.z)*(1.-roots)*(1.-.33*blendEye);
      // 眉形偏移后，采样位置可能落入原画瞳孔。按原画眉弓下缘渐隐，
      // 避免把原画角膜上的灯影带到活动上睑。
      float browFloor=min(202.,browCenterY+18.);
      browTransfer*=1.-smoothstep(browFloor-12.,browFloor,browSampleY);
      // 只在眉毛周围保留原画皮肤对旧眉边缘的覆盖；额头亮度沿原曲面过渡。
      const vec3 skinLuminance=vec3(.213,.715,.072);
      float browValue=dot(paintedBrow,skinLuminance);
      float browInk=1.-smoothstep(.055,.13,browValue);
      float upperBrow=smoothstep(.830,.855,sy)*(1.-browInk);
      vec3 browColor=paintedBrow*lightingMix*(1.-.23*browInk);
      float existingValue=dot(outgoingLight,skinLuminance);
      float transferredValue=dot(browColor,skinLuminance);
      float excess=max(0.,transferredValue-existingValue-.025);
      // 排除旧眉暗芯，避免在擦除旧眉时留下重边。
      float smoothSkin=smoothstep(.075,.155,existingValue);
      browColor*=1.-upperBrow*smoothSkin*.92*excess/max(.025,transferredValue);
      outgoingLight=mix(outgoingLight,browColor,browTransfer*.95*referenceReady);
      // 按前卷遮蔽范围压住旧色图的额顶亮带，阴影在发际线向眉间连续淡出。
      float hairlineShade=smoothstep(.848,.881,sy)*(1.-smoothstep(.923,.959,sy))
        *(1.-smoothstep(.046,.083,sx))*smoothstep(.117,.147,rogueBind.z);
      // 稳定额顶高光的亮度，暗发仍保留自身反射。
      float foreheadValue=dot(outgoingLight,vec3(.213,.715,.072));
      // 发根遮蔽最靠近旧亮带的位置，额心仍保留原画的暖色过渡。
      float hairlineCore=hairlineShade*smoothstep(-.016,.013,hairDepth);
      outgoingLight*=1.-(.49*hairlineShade+.24*hairlineCore)*smoothstep(.048,.28,foreheadValue);
      // 用原画露出的额头色带替换旧贴图的黄边；继承实际曲面的照度。
      float foreheadX=clamp(527.+(rogueBind.x-.004)*385.,515.,544.);
      float foreheadY=mix(172.,151.,smoothstep(.845,.890,sy));
      vec2 foreheadUv=(vec2(foreheadX,foreheadY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 foreheadPaint=texture2D(faceReference,foreheadUv).rgb*lightingMix;
      float foreheadMask=smoothstep(.842,.860,sy)*(1.-smoothstep(.899,.924,sy))
        *smoothstep(.115,.149,rogueBind.z)*(1.-smoothstep(.034,.070,abs(rogueBind.x-.008)));
      // 发根绒毛及眉峰保留自己的着色，肤色从额心向两边自然淡出。
      foreheadMask*=(1.-roots)*(1.-.68*browTransfer);
      outgoingLight=mix(outgoingLight,foreheadPaint,.82*foreheadMask*referenceReady);
      // 耳前来自旧色图的饱和红影沿颧面柔和淡出，保留痣与下颌深度。
      float cheekEdge=smoothstep(.043,.077,sx)*(1.-smoothstep(.083,.106,sx))
        *smoothstep(.682,.723,sy)*(1.-smoothstep(.759,.795,sy))*smoothstep(.100,.138,rogueBind.z);
      float redEdge=smoothstep(.25,.61,(outgoingLight.r-outgoingLight.g)/max(.05,outgoingLight.r));
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.91,1.12,1.12),cheekEdge*redEdge*.77);

      `:''}
      // 背面两套材质使用相同的栗色底层，保留由曲面朝向产生的宽光带。
      float backGlow=clamp(dot(normal,normalize(vec3(-.36,.66,.71))),0.,1.);
      vec3 backTone=vec3(.045,.012,.005)*(.42+.96*backGlow);
      outgoingLight=mix(outgoingLight,backTone,.77*hairUndercoat*smoothstep(.41,.63,sy));
      #include <opaque_fragment>
    `);
    if(face){
      // 发丝顺着每个编结折返，像素不足时滤掉细线，保留交叠处的阴影。
      shader.fragmentShader=braidProfile+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        vec3 braid=braidFrame(rogueBind);
        // 发丝沿每股弧线聚拢，叠加细小的非等距变化，远景衰减。
        float strand=braid.y*15.8+.73*sin(braid.x*4.+braid.y*2.)+.22*sin(23.*braid.y);
        float fiber=(.59*sin(strand*6.283)+.41*sin(strand*4.17+braid.x*9.))
          *(1.-smoothstep(.22,.64,fwidth(strand)));
        float ridge=.5+.5*cos(braid.y*6.283);
        // 交叠处压暗，细丝在隆起处捕光。低分辨率下保留大股的明暗。
        float groove=smoothstep(.01,.22,ridge);
        vec3 auburn=vec3(.102,.023,.009)*(.19+.87*ridge+.19*fiber)*(.53+.47*groove);
        diffuseColor.rgb=mix(diffuseColor.rgb,auburn,braid.z);
        roughnessFactor=mix(roughnessFactor,.59,braid.z);
        #include <normal_fragment_begin>
      `);
    }
    if(lapelThread){
      shader.uniforms.lapelThread={value:lapelThread};
      shader.uniforms.threadReady=threadReady;
      shader.fragmentShader='uniform sampler2D lapelThread; uniform float threadReady;\n'+shader.fragmentShader;
    }
    if(vestThread){
      shader.uniforms.vestThread={value:vestThread};
      shader.uniforms.vestReady=vestReady;
      shader.fragmentShader='uniform sampler2D vestThread; uniform float vestReady;\n'+shader.fragmentShader;
    }
    if(faceReference){
      shader.uniforms.faceReference={value:faceReference};
      shader.uniforms.referenceReady=referenceReady;
      // 与活动口型共用开度；静态预览没有发音变量，使用闭嘴基准。
      shader.uniforms.rogueLipMotion=shader.uniforms.articulation??{value:new THREE.Vector3()};
      shader.fragmentShader=rogueUpperLip+'uniform sampler2D faceReference; uniform float referenceReady; uniform vec3 rogueLipMotion;\n'+shader.fragmentShader;
    }
    if(orbit){
      shader.uniforms.cheekPigment={value:marks};
      shader.fragmentShader='uniform sampler2D cheekPigment;\n'+shader.fragmentShader;
      shader.uniforms.orbitAtlas={value:orbit};
      shader.uniforms.orbitReady=ready;
      // 先衔接鼻梁和眉下碎片，再由原有眼球与眼睑遮罩处理眨眼。
      shader.fragmentShader='uniform sampler2D orbitAtlas; uniform float orbitReady;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 orbitUv=(rogueBind.xy-vec2(-.08,.826))*vec2(6.25,-12.5);
        // 以活动眼球的绑定位置构造椭圆眼窝。贴图边界只负责防止越界采样。
        bool rightOrbit=rogueBind.x>.0034;
        vec2 centerUv=rightOrbit?vec2(.82456,.4415):vec2(.21813,.49275);
        vec2 localUv=orbitUv-centerUv;
        float outerU=localUv.x*(rightOrbit?1.:-1.)/.12875;
        float below=localUv.y+.2575*outerU*(rightOrbit?.14:.105);
        float socketRadius=length(vec2(outerU*.66,below*3.24));
        vec2 orbitGate=smoothstep(vec2(.0),vec2(.115,.16),min(orbitUv,1.-orbitUv));
        float orbitMix=orbitGate.x*orbitGate.y*orbitReady*smoothstep(.107,.136,rogueBind.z)
          *(1.-smoothstep(.69,1.43,socketRadius));
        vec2 orbitDx=dFdx(orbitUv),orbitDy=dFdy(orbitUv);
        // 从同侧颧部过渡到活动眼睑，保留外眼角原有的上挑线条。
        float lowerBand=smoothstep(.002,.052,below)*(1.-smoothstep(.23,.42,below))
          *(1.-smoothstep(1.01,1.58,abs(outerU)));
        vec2 cheekUv=vec2(centerUv.x+localUv.x*.56,centerUv.y+.335+.27*(below-.21));
        orbitMix=max(orbitMix,lowerBand*orbitReady*smoothstep(.121,.143,rogueBind.z));
        if(orbitMix>0.){
          vec3 orbitColor=textureGrad(orbitAtlas,orbitUv,orbitDx,orbitDy).rgb;
          if(lowerBand>0.){
            vec3 cheekColor=textureGrad(orbitAtlas,cheekUv,orbitDx,orbitDy).rgb;
            float shade=smoothstep(.045,.31,below+.05*outerU*outerU);
            orbitColor=mix(orbitColor,cheekColor*mix(vec3(.45,.32,.27),vec3(1.),shade),lowerBand);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,orbitColor*diffuse,orbitMix);
        }
      `);
    }
  };
  mesh.material=local;
  // 清理时按挂载顺序的逆序恢复上层材质。
  return ()=>{if(mesh.material===local)mesh.material=original;orbit?.dispose();faceReference?.dispose();lapelThread?.dispose();vestThread?.dispose();marks?.dispose();local.dispose()};
}

/** 沿搭膝左手的护腕轴向添加皮面明暗与磨痕。 */
function finishRestingPalm(mesh:Skin){
  const original=mesh.material;
  const material=original.clone();
  material.customProgramCacheKey=()=>original.customProgramCacheKey()+'-resting-hide';
  // 皮革纹理跟随绑定空间，远离相机后逐渐淡去细纹，保留模型自带的铜边与缝线。
  material.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.vertexShader='varying vec3 wristRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wristRest=position-vec3(.289,.038,-.231);
    `);
    shader.fragmentShader='varying vec3 wristRest;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 direction=normalize(vec3(-.155,-.59,.799));
      float depth=dot(wristRest,direction);
      float across=dot(wristRest,normalize(vec3(1.,-.08,.13)));
      float leather=1.-smoothstep(.085,.091,depth);
      float grainFade=1.-smoothstep(.0007,.004,max(fwidth(depth),fwidth(across)));
      float pores=sin(across*713.+depth*112.)*sin(depth*375.);
      float wear=cos(depth*148.+2.*sin(across*68.));
      diffuseColor.rgb*=1.+leather*(.15*grainFade*pores+.12*wear);
    `);
  };
  mesh.material=material;
  return ()=>{mesh.material=original;material.dispose()};
}

/** 持牌腕的皮革与金线跟随原手臂蒙皮。 */
function dressBracer(mesh:Skin){
  const original=mesh.material;
  const material=original.clone();
  material.customProgramCacheKey=()=>original.customProgramCacheKey()+'-riding-bracer';
  material.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.vertexShader='varying vec2 guardUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 delta=position-vec3(-.244,-.045,-.172);
      vec3 axis=normalize(vec3(.49,-1.,.68));
      float along=dot(delta,axis);
      vec3 radial=delta-along*axis;
      vec3 tangent=normalize(cross(axis,vec3(0.,0.,1.)));
      guardUV=vec2(along,dot(radial,tangent));
      float rim=abs(along+.026)-.014;
      float leather=1.-smoothstep(.048,.078,rim);
      transformed+=radial*leather*(.079+.038*smoothstep(.034,.058,rim));
    `);
    shader.fragmentShader=ridingStrap+'varying vec2 guardUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float rim=abs(guardUV.x+.026)-.014;
      float aa=max(fwidth(guardUV.x),.0004);
      float edge=1.-smoothstep(.062-aa,.062+aa,rim);
      float trim=1.-smoothstep(.001,.001+aa,abs(rim-.056));
      float thread=1.-smoothstep(.0006,.0006+aa,abs(rim-.049));
      float stitch=thread*step(.38,fract(guardUV.y*118.))*(1.-smoothstep(.001,.005,fwidth(guardUV.y)));
      float grain=sin(guardUV.y*713.)*sin(guardUV.x*375.+guardUV.y*112.);
      vec3 hide=vec3(.062,.023,.009)*(1.+.16*grain+.24*cos(guardUV.x*151.));
      hide+=vec3(.34,.159,.046)*(trim+.6*stitch);
      // 坐姿手臂的纵轴朝向手掌，反向换算至第一人称护腕的有效长度。
      vec4 riding=ridingTrim(vec2((.038-guardUV.x)*.54,guardUV.y*.73),hide);
      diffuseColor.rgb=mix(diffuseColor.rgb,riding.rgb,edge);
    `);
  };
  mesh.material=material;
  // 同一实例退出时恢复原皮肤材质。
  return ()=>{mesh.material=original;material.dispose()};
}

/** 按原画裁出右侧骑装衣片。与坐姿裤腿共用根骨，衣摆从腰带绕过大腿外侧垂下。 */
function mountSkirt(mesh:Skin){
  // 每行从椅背延伸到前襟，控制点以模型局部千分之一单位记录。
  const rows=[
    [[-170,90,-625],[-201,103,-512],[-206,110,-408],[-155,80,-372],[-104,62,-344]],
    [[-256,12,-641],[-286,25,-515],[-313,34,-408],[-291,36,-298],[-218,6,-248]],
    [[-305,-92,-642],[-355,-63,-485],[-384,-64,-350],[-390,-59,-231],[-330,-58,-108]],
    [[-343,-203,-648],[-376,-172,-490],[-411,-157,-362],[-450,-144,-218],[-452,-162,-97]],
    [[-330,-406,-636],[-362,-380,-497],[-405,-346,-369],[-448,-309,-245],[-468,-264,-130]]
  ].map(row=>new THREE.CatmullRomCurve3(row.map(([x,y,z])=>new THREE.Vector3(x,y,z).multiplyScalar(.001))));
  const points:number[]=[],colors:number[]=[],faces:number[]=[];
  const width=64,height=40;
  for(let i=0;i<=width;i++){
    const u=i/width;
    const drop=new THREE.CatmullRomCurve3(rows.map(row=>row.getPoint(u)));
    for(let j=0;j<=height;j++){
      const v=j/height,p=drop.getPoint(v);
      // 褶皱随重力展开，前襟和下摆留一圈磨旧的金边。
      const fold=Math.sin(u*23+v*1.7);
      p.x-=v*(.014*fold+.006*Math.sin(u*42-v));
      points.push(p.x,p.y,p.z);
      const edge=Math.min(width-i,height-j);
      const dye=(edge===1 ? .29 : edge===2 ? .029 : .061)*(1+.22*fold+.08*Math.sin(71*u+42*v));
      colors.push(dye,dye*.49,dye*.16);
      const k=i*(height+1)+j;
      if(i&&j)faces.push(k-height-2,k-1,k,k-height-2,k,k-height-1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,side:THREE.DoubleSide});
  // 外层沿侧面展开，背面显露红色内衬。滚边沿原几何边缘保留。
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 coatPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoatPanel=position;');
    shader.fragmentShader=brocade+'varying vec3 coatPanel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float trim=smoothstep(.075,.24,diffuseColor.r);
      float flower=rogueBrocade(coatPanel.zy+coatPanel.x*vec2(.31,.22));
      vec3 fabric=gl_FrontFacing?vec3(.103,.012,.007):vec3(.081,.057,.023);
      diffuseColor.rgb=mix(fabric*(.7+diffuseColor.r*4.)+flower*vec3(.052,.022,.008),vec3(.35,.161,.043),trim);
    `);
  };
  const panel=new THREE.Mesh(geo,mat);
  panel.name='Rogue riding coat';
  const root=mesh.skeleton.bones[0]!;
  panel.matrixAutoUpdate=false;
  panel.matrix.multiplyMatrices(mesh.skeleton.boneInverses[0]!,mesh.bindMatrix);
  root.add(panel);
  // 角色切换时同步释放衣片。
  return ()=>{panel.removeFromParent();geo.dispose();mat.dispose()};
}

/** 坐姿补齐的裤腿与原网格共用膝部坐标，压平膝前弧度，外侧保留裤缝和弯折。 */
function finishKnee(mesh:Skin){
  const original=mesh.material;
  const local=original.clone();
  local.roughness=.78;
  local.customProgramCacheKey=()=>original.customProgramCacheKey()+'-bent-leather';
  local.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.vertexShader='varying vec3 kneeRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      kneeRest=position;
      float kneeCap=smoothstep(-.086,.04,position.z);
      float pleat=sin(position.z*102.+position.y*24.)*smoothstep(-.28,-.14,position.z)*(1.-kneeCap);
      transformed.z-=.024*kneeCap*smoothstep(-.22,-.103,position.y);
      // 从膝盖缓慢过渡到坐姿大腿，外侧裤片伸入外套下摆，遮住原袖口拆下后的缺口。
      float lap=(1.-smoothstep(-.31,-.11,position.z))*smoothstep(-.24,-.08,position.y);
      // 从膝前向下包覆胫骨，逐渐收细，保留裤缝在原来的高度。
      float cuff=(1.-smoothstep(-.332,-.219,position.y))*smoothstep(-.294,-.132,position.z);
      transformed.y+=.077*lap-.083*cuff;
      transformed.x=mix(transformed.x,-.296,.21*cuff);
      transformed.z-=.065*cuff;
      transformed.z-=.155*lap;
      transformed.x+=.004*pleat-.021*lap;
    `);
    shader.fragmentShader='varying vec3 kneeRest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 k=kneeRest;
      float path=k.y+.192+.13*k.z-.21*(k.x+.32);
      float welt=1.-smoothstep(.005,.009,abs(path));
      float stitches=1.-smoothstep(.0008,.0024,abs(abs(path)-.004));
      float along=(k.z-.52*k.x)*67.;
      stitches*=1.-smoothstep(.19,.37,abs(fract(along)-.5));
      stitches*=1.-smoothstep(.18,.48,fwidth(along));
      float grain=sin(615.*k.x+137.*k.z)*sin(528.*k.y-347.*k.z);
      float worn=smoothstep(-.13,.038,k.z)*smoothstep(-.29,-.14,k.y);
      float crease=sin(k.z*102.+k.y*24.)*(1.-smoothstep(-.16,-.034,k.z));
      float gathered=sin(107.*k.y+36.*k.z+1.7*sin(57.*k.x));
      vec3 hide=vec3(.055,.020,.010)*(1.+.26*crease+.24*worn+.078*grain+.075*gathered);
      diffuseColor.rgb=mix(hide,vec3(.037,.014,.007)+stitches*vec3(.12,.066,.025),welt);
    `);
  };
  mesh.material=local;
  // 退出牌桌时归还原材质，避免下次加载重复叠加。
  return ()=>{mesh.material=original;local.dispose()};
}

/** 为希拉装配衣料、面部与手部，耳饰和卷发共用头部运动控制器。 */
export function mountRogueRebuild(model:THREE.Object3D,seated:boolean):()=>void{
  const head=model.getObjectByName(seated?'SeatedHeadPivot':'head');
  const cleanup:Array<()=>void>=[];
  const surfaces:Skin[]=[];
  model.traverse(node=>{
    const m=node as Skin;
    if(seated&&m.isSkinnedMesh&&m.material.name==='Rogue resting palm')cleanup.push(finishRestingPalm(m));
    if(seated&&m.isSkinnedMesh&&m.material.name==='Rogue skin and nails')cleanup.push(dressBracer(m));
    if(seated&&m.isSkinnedMesh&&m.material.name==='Rogue stitched leather')cleanup.push(finishKnee(m),mountSkirt(m));
    if(m.isSkinnedMesh&&!Array.isArray(m.material)&&['rogue-reference-surface','rogue-reference-detail'].includes(m.material.name))surfaces.push(m);
  });
  for(const mesh of surfaces){
    // 站姿与坐姿的衣身材质槽顺序相反，肩片始终挂在衣身。
    if(mesh.material.name===(seated?'rogue-reference-surface':'rogue-reference-detail')){
      cleanup.push(mountShoulderLeather(mesh,seated));
    }
    if(mesh.material.name===(seated?"rogue-reference-surface":"rogue-reference-detail"))cleanup.push(mountRogueBoots(mesh,seated));
    if(head&&mesh.material.name===(seated?'rogue-reference-detail':'rogue-reference-surface')){
      cleanup.push(mountPlait(mesh,seated,model));
      cleanup.push(mountShirtPlacket(mesh,seated));
      const restore=cleanFaceMesh(mesh,seated);
      if(restore)cleanup.push(restore);
    }
    cleanup.push(dress(mesh,seated));
  }
  // 以颅顶为参照调整头身比。眼球、口腔、耳环和发束同属头骨，一次变换保持表情同步。
  if(head){
    const scale=head.scale.clone(),y=head.position.y;
    head.scale.multiplyScalar(.895);
    head.position.y+=.018;
    cleanup.push(()=>{head.scale.copy(scale);head.position.y=y});
  }
  return ()=>{for(const dispose of cleanup.reverse())dispose()};
}
