import * as THREE from 'three';

// 头骨绑定空间中的纵截面，依次为前深、合喙线、半宽、上喙高度、下喙厚度，单位毫米。
const contour=[
 [141,650,35,62,15],[161,651,44,58,16],[179,649,40,55,16],
 [196,647,32,49,15],[218,641,26,44,13],[239,634,22,39,11],
 [258,625,18,33,9],[275,615,14,27,7],[289,606,10,20,4],
 [298,601,7,15,.2],[305,596,4,10,0],[310,590,.3,.4,0],
] as const;

/** 用三次插值连续连接上下喙共享的咬合线。 */
function section(t:number,k:0|1|2|3|4){
 const i=Math.floor(t),u=t-i;
 // 端点处复制边界截面，防止取到轮廓外的数据。
 const at=(j:number)=>contour[THREE.MathUtils.clamp(i+j,0,contour.length-1)]![k];
 const a=at(-1),b=at(0),c=at(1),d=at(2);
 return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);
}

/** 封闭的角质外壳。鼻孔直接压入曲面，咬合内侧为暗红口腔。 */
function makeBill(lower:boolean,lite:boolean){
 const shellUV:number[]=[],pos:number[]=[],rgb:number[]=[],tri:number[]=[];
 const steps=lite?5:10,sides=lite?40:80,n=(lower?9:11)*steps;
 for(let i=0;i<=n;i++){
  const t=i/steps,z=section(t,0),y=section(t,1),w=section(t,2),h=section(t,lower?4:3);
  for(let j=0;j<sides;j++){
   const angle=2*Math.PI*j/sides,c=Math.cos(angle),s=Math.sin(angle);
   // 保留羽根接缝，让上下喙从鼻梁向前同步收窄。
   const taper=1-.125*THREE.MathUtils.smoothstep(z,168,235);
   const x=w*c*taper*(lower?.895:1);
   // 上喙近鼻梁处的两侧凹槽沿喙脊斜向收拢，避免圆孔和过亮的硬边。
   const r=Math.hypot((z-190)/18,(Math.abs(c)-.69+(z-190)*.006)/.066);
   // 将截面位置作为角质纹理的坐标，保持张嘴时纹路与外壳同步。
   shellUV.push(c,s>=0&&!lower?z:-z);
   const pit=!lower&&s>0?1-THREE.MathUtils.smoothstep(r,.48,1.13):0;
   const edge=!lower&&s>0?Math.exp(-Math.pow((r-1.15)*5,2)):0;
   const peak=Math.pow(Math.max(0,s),lower?1:1.42);
   const arch=s>=0?h*peak:1.35*s;
   const height=y+(lower?-arch-.45:arch)-pit*2.1+edge*.24;
   pos.push(x*.001,(height-651)*.001,(z-161)*.001);
   const grain=.96+.04*Math.sin(j*3.7+z*.038)+.023*Math.cos(j*8.1+z*.24);
   const value=(lower?.086:.174)*(.58+.63*peak+.55*Math.pow(peak,15))*
    (.56+.44*THREE.MathUtils.smoothstep(z,155,193))*(1-.45*THREE.MathUtils.smoothstep(z,277,310))*grain;
   const tone=value*(1-.62*pit)+.013*edge;
   if(j>sides/2)rgb.push(.018,.006,.005);
   else rgb.push(tone,tone*.845,tone*.626);
   if(i){
    const a=i*sides+j,b=i*sides+(j+1)%sides;
    if(lower)tri.push(a-sides,a,b-sides,b-sides,a,b);
    else tri.push(a-sides,b-sides,a,b-sides,b,a);
   }
  }
 }
 // 闭合两端，低机位看不到网格内部。
 for(let j=1;j<sides-1;j++){
  const end=n*sides;
  if(lower)tri.push(0,j,j+1,end,end+j+1,end+j);
  else tri.push(0,j+1,j,end,end+j,end+j+1);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(shellUV,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 geometry.setIndex(tri);geometry.computeVertexNormals();
 const shell=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.59}));
 // 鼻孔的内壁遮光和喙缘角质随截面变化，在低像素覆盖率时衰减细纹。
 shell.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 billSection;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbillSection=uv;');
  shader.fragmentShader=`
    varying vec2 billSection;
    // 用截面坐标生成连续角质纹，随下喙转动，避免屏幕空间噪点闪动。
    float billHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    // 平滑插值相邻四点，打散规则纵纹。
    float billNoise(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(billHash(i),billHash(i+vec2(1,0)),u.x),
                 mix(billHash(i+vec2(0,1)),billHash(i+1.),u.x),u.y)-.5;
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float along=abs(billSection.y)-190.;
    float side=abs(billSection.x);
    float hole=length(vec2(along/17.,(side-.69+along*.006)/.046));
    float aa=clamp(.45*fwidth(hole),.035,.42);
    float cavity=(1.-smoothstep(.67-aa,.67+aa,hole))*step(.0,billSection.y);
    vec2 fiber=vec2(billSection.x*56.+.7*sin(along*.074+side*5.),along*.094);
    float fade=1.-smoothstep(.35,1.4,max(fwidth(fiber.x),fwidth(fiber.y)));
    float grain=fade*billNoise(fiber)+.52*billNoise(fiber*vec2(.23,.54));
    float ridge=1.-smoothstep(.025,.18,side);
    // 上喙保留柔和的角质高光，暗部仍能看清喙缘和开合线。
    float upper=step(.0,billSection.y);
    float lip=smoothstep(.83,.99,side);
    diffuseColor.rgb*=vec3(.79,.88,1.03)*(.81+.32*ridge+.16*grain-.45*lip);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.77,.91)*(1.-.24*ridge),upper);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.0015,.0012),cavity);
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.56+.08*grain+.4*cavity-.16*ridge+upper*(.08+.16*ridge),.34,.98);
  `);
 };
 shell.name=lower?'RavenLowerBill':'RavenUpperBill';
 return shell;
}

/** 用与喙壳相同的截面搭出口腔。舌根宽、舌尖渐收，开合时始终附着于下喙。 */
function makeOralFloor(lite:boolean){
 const positions:number[]=[],heights:number[]=[],curl:number[]=[],colors:number[]=[],indices:number[]=[];
 const rows=lite?18:36,cols=lite?12:24;
 for(let i=0;i<=rows;i++){
  const along=i/rows,t=1.32+7.59*along;
  const z=section(t,0)-161,y=section(t,1)-651;
  // 根部贴着口角，末端止于角质喙尖内侧。
  const half=section(t,2)*(.85-.57*THREE.MathUtils.smoothstep(along,.48,1));
  const root=1-THREE.MathUtils.smoothstep(along,.17,.48);
  const tip=1-THREE.MathUtils.smoothstep(along,.79,1);
  for(let j=0;j<=cols;j++){
   const u=2*j/cols-1,side=Math.abs(u);
   const mid=1-THREE.MathUtils.smoothstep(side,.48,.83);
   const arch=Math.sqrt(Math.max(0,1-u*u));
   const groove=Math.exp(-u*u*85);
   const blade=(.03+.37*mid+.16*arch-.075*groove)*tip;
   // 在下喙局部坐标内，咽壁向上接入上喙，舌面只占张口高度的一部分。
   const base=y+.96*arch-.51;
   const rise=z*.158*(root*1.12+(1-root)*blade);
   positions.push(u*half*.001,base*.001,z*.001);
   heights.push(0,rise*.001,0);
   // 舌尖预备下一个音节时稍微抬起，后壁、舌根和两侧附着点保持原位。
   const flex=THREE.MathUtils.smoothstep(along,.42,.79)*tip*mid;
   curl.push(0,.0033*flex,-.004*flex);
   const light=(.17+.83*mid)*(.14+.86*(1-root))*(.4+.6*tip)*(1-.4*groove);
   colors.push(.002+.048*light,.0007+.006*light,.001+.008*light);
   if(i&&j){
    const k=i*(cols+1)+j;
    indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[new THREE.Float32BufferAttribute(heights,3),new THREE.Float32BufferAttribute(curl,3)];
 geo.computeVertexNormals();
 const floor=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,side:THREE.DoubleSide,forceSinglePass:true}));
 floor.name='RavenOralFloor';
 floor.visible=false;
 return floor;
}

/** 眉弓向外上挑，内侧压住上眼窝，避开活动的眼睑和瞳孔。 */
function makeBrow(side:number){
 const curve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(side*.009,.069,.006),new THREE.Vector3(side*.028,.073,.005),
  new THREE.Vector3(side*.046,.079,-.002),new THREE.Vector3(side*.059,.083,-.017),
 ]);
 const geometry=new THREE.TubeGeometry(curve,16,.004,8,false);
 const p=geometry.attributes.position;
 // 眉羽末端收尖，避免圆管般的断面。
 for(let i=0;i<=16;i++){
  const center=curve.getPointAt(i/16);
  for(let j=0;j<=8;j++){
   const k=i*9+j,pt=new THREE.Vector3().fromBufferAttribute(p,k).lerp(center,Math.pow(i/16,3));
   p.setXYZ(k,pt.x,pt.y+(side<0?.001:-.002),pt.z);
  }
 }
 geometry.computeVertexNormals();
 return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x221e1d,roughness:.85}));
}

/** 上喙固定在头骨，下喙绕口角独立转动。原喙顶点保留在新喙内侧以维持面部连续性。 */
export function mountMandible(face:THREE.SkinnedMesh){
 const skeleton=face.skeleton,index=skeleton.bones.findIndex(b=>b.name==='head');
 if(index<0)return;
 const joint=new THREE.Group();
 joint.name='RavenJawHinge';
 joint.matrixAutoUpdate=false;
 joint.matrix.makeTranslation(-.0408,.651,.161).premultiply(face.bindMatrix).premultiply(skeleton.boneInverses[index]!);
 const lite=(((face.material as THREE.MeshStandardMaterial).map?.image as {width:number})?.width??2048)<=768;
 const lower=makeBill(true,lite),upper=makeBill(false,lite),left=makeBrow(-1),right=makeBrow(1);
 const floor=makeOralFloor(lite);
 let preparation=0;
 lower.add(floor);
 const parts=[lower,upper,left,right];
 joint.add(...parts);skeleton.bones[index]!.add(joint);
 return {
  /** 音量包络驱动下颌，停顿时上下咬合线复位。 */
  speak(open:number,next:number,dt:number){
   const spread=THREE.MathUtils.smoothstep(open,.01,.97);
   lower.rotation.x=.158*spread;
   // 微小缝隙内由喙缘遮住舌面，静音时不额外绘制口腔。
   floor.visible=spread>.035;
   floor.morphTargetInfluences![0]=spread;
   preparation=THREE.MathUtils.damp(preparation,THREE.MathUtils.clamp(next,0,1),28,dt);
   floor.morphTargetInfluences![1]=spread*preparation;
  },
  /** 释放本实例的几何与材质。 */
  dispose(){joint.removeFromParent();for(const part of [...parts,floor]){part.geometry.dispose();part.material.dispose()}},
 };
}
