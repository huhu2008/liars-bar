import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 从原网格前表面量取门襟铆钉深度。两套马甲在腰部的收束和纽扣间距不同。
const seatedStuds = [[.015,.329,-.452],[.015,.28,-.455],[.015,.235,-.461],[.015,.19,-.466],[.015,.137,-.465]] as const;
const standingStuds = [[.015,.385,.179],[.015,.344,.181],[.015,.306,.181],[.015,.243,.172],[.015,.208,.176]] as const;

/** 以绑定空间腰线为中心，让皮带、贴图和扣具同步上移，向胸口和裤腿平滑归零。 */
export function waistProfile(seated:boolean){
  return `
    float waistY=position.y-${seated?'0.071':'0.146'};
    float waistWidth=1.-smoothstep(.168,.262,abs(position.x));
    float waistLift=smoothstep(-.225,-.071,waistY)*(1.-smoothstep(.062,.265,waistY));
    transformed.y+=${seated?'0.026':'0.044'}*waistLift*waistWidth;
  `;
}

/** 腰带的正面扣具与后腰承力带共用躯干根骨，按两版身体的实测截面分别弯折。 */
function makeBelt(seated:boolean,parts:THREE.BufferGeometry[]){
  const leather:THREE.BufferGeometry[]=[];
  const origin=new THREE.Vector3(seated?-.033:-.036,seated?.071:.146,seated?-.457:.192);
  // 扣针沿腰带上扬，坐姿下腹向外曲率较大，扣框右侧随之向前。
  const frame=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(seated?.15:.065,seated?-.19:.035,.188,'YXZ'));
  frame.setPosition(origin);
  /** 沿开口的黄铜框和扣针生成圆截面，端面以半球收尾。 */
  function wire(path:THREE.Curve<THREE.Vector3>,radius:number,segments:number){
    parts.push(new THREE.TubeGeometry(path,segments,radius,8,false).applyMatrix4(frame));
    for(const end of [0,1]){
      const pt=path.getPoint(end);
      parts.push(new THREE.SphereGeometry(radius,8,6).translate(pt.x,pt.y,pt.z).applyMatrix4(frame));
    }
  }
  const outline=new THREE.CatmullRomCurve3([
    [.033,.035],[.016,.035],[-.028,.035],[-.037,.032],[-.039,.024],
    [-.039,-.024],[-.037,-.032],[-.028,-.035],[.016,-.035],[.033,-.035]
  ].map(([x,y])=>new THREE.Vector3(x,y,.004)));
  wire(outline,.0046,40);
  wire(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.043,0,.006),new THREE.Vector3(-.032,0,.012),new THREE.Vector3(-.015,0,.001)),.0028,10);
  // 皮舌有厚度并嵌入原腰带，保留靠近马甲垂链的净空。
  // 皮舌沿扣眼真正挖孔，孔壁和外沿倒角在侧光下能分辨厚度。
  const holes=[-.014,.01,.032];
  const tongue=new THREE.Shape();
  tongue.moveTo(-.046,-.025);
  tongue.quadraticCurveTo(-.046,-.031,-.04,-.031);
  tongue.lineTo(.063,-.031);
  tongue.lineTo(.063,.031);
  tongue.lineTo(-.04,.031);
  tongue.quadraticCurveTo(-.046,.031,-.046,.025);
  tongue.closePath();
  for(const x of holes){
    const bore=new THREE.Path();
    bore.absarc(x,0,.0025,0,Math.PI*2,true);
    tongue.holes.push(bore);
  }
  const flap=new THREE.ExtrudeGeometry(tongue,{depth:.013,curveSegments:6,bevelSegments:2,bevelThickness:.001,bevelSize:.0006});
  const uv=flap.attributes.uv,pos=flap.attributes.position;
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+.046)/.109,(pos.getY(i)+.031)/.062);
  flap.setIndex(Array.from({length:pos.count},(_,i)=>i));
  leather.push(flap.translate(0,0,-.014).applyMatrix4(frame));
  // 皮舌下的带身沿腹部两侧向内收，金属框左侧与挂环相连。
  const strap=new THREE.BoxGeometry(.173,.060,.022,24,2,1);
  const band=strap.attributes.position;
  for(let i=0;i<band.count;i++){
    const x=band.getX(i)-.032,y=band.getY(i);
    const bend=THREE.MathUtils.smoothstep(-x,.079,.118);
    const turn=seated?.035:.046;
    band.setXYZ(i,x,y,band.getZ(i)-.017-bend*turn);
  }
  strap.computeVertexNormals();
  leather.push(strap.applyMatrix4(frame));
  leather.push(new THREE.BoxGeometry(.014,.077,.023).translate(.052,0,-.005).applyMatrix4(frame));
  for(const x of holes){
    parts.push(new THREE.TorusGeometry(.0031,.00065,5,12).translate(x,0,.0007).applyMatrix4(frame));
  }
  // 左跨带上的旧铜挂环略朝外侧翻，顶部埋入皮带钉下方。
  const ring=new THREE.Vector3(seated?-.087:-.105,seated?.025:.091,seated?-.466:.187);
  const outer=seated?.016:.019;
  // 绕上端铆钉悬挂，站姿下端越过原有凸起的斜挎皮带。
  parts.push(new THREE.TorusGeometry(outer,.0024,7,24).translate(0,-outer,0)
    .rotateY(seated?-.29:-.09).rotateX(seated?.17:-.52).translate(ring.x,ring.y+outer,ring.z+.003));
  parts.push(new THREE.SphereGeometry(.0085,12,8).scale(1,1,.59).translate(ring.x,ring.y+outer,ring.z+.004));
  // 铆钉的杆芯藏在折回带身的皮耳中，外侧只露钉帽。
  leather.push(new THREE.BoxGeometry(.019,.036,.025).rotateX(-.12)
    .translate(ring.x,ring.y+outer+.012,ring.z-.010));
  // 背带两端进入外套侧缝，中心略下垂，填合腰封与下摆之间原有的开口。
  const back=new THREE.BoxGeometry(.326,.059,.025,32,4,1);
  const p=back.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),t=x/.163;
    const depth=seated?.154-.045*t*t-.051*t**4:.138+.009*t-.032*t*t-.048*t**4;
    p.setXYZ(i,x,.087+y+.026*t*t,(seated?-.62:0)-depth+.0125+p.getZ(i)+.18*y);
  }
  back.computeVertexNormals();
  leather.push(back);
  const geo=mergeGeometries(leather);
  for(const part of leather)part.dispose();
  const mat=new THREE.MeshStandardMaterial({color:0x482315,roughness:.82});
  // 皮革细纹和缝线锚定在各段自身的 UV，远处缝线按像素宽度淡出。
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 beltUv; varying vec3 beltPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbeltUv=uv;beltPoint=position;');
    shader.fragmentShader='varying vec2 beltUv; varying vec3 beltPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grain=fract(sin(dot(floor(beltPoint*875.),vec3(12.9898,78.233,37.719)))*43758.54);
      float edge=min(beltUv.y,1.-beltUv.y);
      float repeatU=beltUv.x*(beltPoint.z<${seated?'-0.62':'0.'}?34.:13.);
      float fade=1.-smoothstep(.24,.63,fwidth(repeatU));
      float stitch=(1.-smoothstep(.017,.036,abs(edge-.092)))*fade*(1.-smoothstep(.21,.35,abs(fract(repeatU)-.5)));
      float scuff=sin(119.*beltPoint.x+39.*beltPoint.y+1.7*sin(115.*beltPoint.y));
      float crease=1.-smoothstep(.007,.038,abs(edge-.155));
      diffuseColor.rgb*=.44+.56*smoothstep(.0,.19,edge)+.32*(grain-.5)*fade+.09*scuff-.21*crease;
      diffuseColor.rgb+=vec3(.056,.026,.011)*stitch;
    `);
  };
  const belt=new THREE.Mesh(geo,mat);
  belt.name='RogueLeatherBelt';
  return belt;
}

/** 在原有马甲中心线加入有厚度的包边扣和垂链，合并成一次绘制。 */
export function mountBrass(model: THREE.Object3D, seated: boolean) {
  const root = model.getObjectByName('root');
  let surface: THREE.SkinnedMesh | undefined;
  model.traverse(node => {
    const part = node as THREE.SkinnedMesh;
    if (part.isSkinnedMesh && !Array.isArray(part.material) && part.material.name === 'rogue-reference-surface') surface = part;
  });
  const index = root && surface ? surface.skeleton.bones.indexOf(root as THREE.Bone) : -1;
  if (!surface || !root || index < 0) return;
  const parts: THREE.BufferGeometry[] = [];
  const studs = seated ? seatedStuds : standingStuds;
  // 扣心略低于外沿，保留侧光下的一圈细暗边。
  for (const [x,y,z] of studs) {
    parts.push(new THREE.SphereGeometry(.0105,14,8).scale(1,1,.55).translate(x,y,z+.002));
    parts.push(new THREE.TorusGeometry(.011,.00165,5,20).translate(x,y,z+.005));
  }
  // 链条仍挂在由下往上数第二枚大扣，补钮不改变两端的位置。
  const [x,y,z] = studs[3];
  const end = seated ? new THREE.Vector3(.127,.18,-.412) : new THREE.Vector3(.129,.219,.15);
  // 原画从金扣下方先陡降，再沿外襟回收，最低处比几何中心更靠近右侧挂点。
  const path = new THREE.CubicBezierCurve3(
    new THREE.Vector3(x,y,z+.009),
    new THREE.Vector3(.037,y-.103,seated ? -.437 : .195),
    new THREE.Vector3(.116,end.y-.077,seated ? -.396 : .177),
    end);
  parts.push(new THREE.SphereGeometry(.007,10,6).translate(end.x,end.y,end.z));
  // 扁环交替翻转，沿等弧长位置排布，末端固定在侧腰扣上。
  const count = Math.round(path.getLength() / .007);
  for (let i=0; i<=count; i++) {
    const center = path.getPointAt(i/count);
    const tangent = path.getTangentAt(i/count);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),tangent);
    parts.push(new THREE.TorusGeometry(.0038,.0012,4,10).scale(1.38,.88,1)
      .rotateX(i%2 ? .95 : -.3).applyQuaternion(q).translate(center.x,center.y,center.z));
  }
  const belt=makeBelt(seated,parts);
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const material = new THREE.MeshStandardMaterial({color:0xc8893d,metalness:.68,roughness:.37});
  // 两种配件都在原模型的绑定坐标中生成，沿用衣料的位移曲线。
  for(const part of [material,belt.material]){
    part.customProgramCacheKey=()=>`rogue-waist-${seated}`;
    part.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+waistProfile(seated));
    };
  }
  const brass = new THREE.Mesh(geometry,material);
  brass.name = 'RogueWaistcoatBrass';
  brass.matrixAutoUpdate = false;
  brass.matrix.multiplyMatrices(surface.skeleton.boneInverses[index]!,surface.bindMatrix);
  brass.add(belt);
  root.add(brass);
  // 只销毁新增的配件，角色缓存由加载器接管。
  return () => {
    brass.removeFromParent();
    belt.geometry.dispose();
    belt.material.dispose();
    geometry.dispose();
    material.dispose();
  };
}

// 以翻领内缘为起点，沿肩峰卷到后背。肩带、滚边和扣件共享连续的上臂权重。
export function mountShoulderLeather(surface:THREE.SkinnedMesh,seated:boolean){
  const rig=surface.skeleton;
  // 站姿服装直接绑定根骨，桌边版本由独立腰骨带动。
  const root=rig.bones.findIndex(b=>b.name===(seated?'RogueWaist':'root'));
  const arms=rig.bones.map((b,i)=>({i,name:b.name,x:rig.boneInverses[i]!.clone().invert().elements[12]!}))
    .filter(b=>b.name==='arm_L'||b.name==='arm_R').sort((a,b)=>a.x-b.x);
  if(root<0||arms.length!==2)return ()=>{};
  // 肩片与袖山共用躯干和上臂的混合曲线，向肘部逐渐还原原有动作权重。
  const shoulderWeight=(x:number)=>.30*THREE.MathUtils.smoothstep(Math.abs(x),.156,.303);
  const original=surface.geometry;
  const positions=original.getAttribute('position');
  const indices=original.getAttribute('skinIndex');
  const weights=original.getAttribute('skinWeight').clone();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i);
    if(y<.326||Math.abs(x)<.145)continue;
    const arm=arms[x>0?1:0]!.i;
    // 只调整原本由两根目标骨骼驱动的袖子，保留前臂和其他服装的额外影响。
    const a=indices.getX(i),b=indices.getY(i);
    if(!((a===root&&b===arm)||(a===arm&&b===root)))continue;
    const sum=weights.getX(i)+weights.getY(i);
    const mix=THREE.MathUtils.smoothstep(y,.326,.448);
    const fraction=shoulderWeight(x);
    const first=THREE.MathUtils.lerp(weights.getX(i),sum*(a===arm?fraction:1-fraction),mix);
    weights.setXY(i,first,sum-first);
  }
  // 只复制权重缓冲，原 GLB 及其他角色实例保持不变。
  const sleeve=new THREE.BufferGeometry();
  sleeve.index=original.index;
  sleeve.attributes={...original.attributes,skinWeight:weights};
  sleeve.morphAttributes=original.morphAttributes;
  sleeve.morphTargetsRelative=original.morphTargetsRelative;
  sleeve.groups=original.groups;
  sleeve.drawRange=original.drawRange;
  surface.geometry=sleeve;
  const pieces:THREE.BufferGeometry[]=[];
  for(const side of [-1,1]){
    // 截面从前胸向后绕肩，外端沿袖山下落，前角略收。
    const point=(u:number,v:number,h=0)=>{
      const a=.13+v*2.91;
      // 站姿上臂垂直，袖山比桌边姿态更窄，外端同时缩小弧高和前后跨度。
      // 原画肩甲外端比贴领一端低，增加外半片弧度，保留内侧翻领的接缝。
      const drop=seated?.023*u+.035*u**4:.018*u+.036*u**3;
      const taper=seated ? 0 : u*u;
      // 后缘收入袖山，前缘保留铆钉与翻领之间的净距。
      const backFold=u*u*THREE.MathUtils.smoothstep(v,.45,.94);
      return new THREE.Vector3(side*(.142+(seated?.132:.121)*u+.009*Math.sin(a)-.019*backFold),
        .465-drop+.022*backFold*(seated ? 1 : 0)+(.117+h-.012*taper)*Math.sin(a)+.016*(1-v)**8,
        (seated?-.637:.001)+(.146+h-.017*u-.028*taper-(seated ? .015 : .024)*backFold-(side<0?.030:.006)*(1-u)**3)*Math.cos(a));
    };
    // 合并前一次写入颜色及骨骼，保证铆钉和下层肩片始终贴合。
    const add=(part:THREE.BufferGeometry,color:number)=>{
      const p=part.getAttribute('position'),rgb=new THREE.Color(color);
      const ids:number[]=[],w:number[]=[],colors:number[]=[];
      for(let j=0;j<p.count;j++){
        const t=shoulderWeight(p.getX(j));
        ids.push(root,arms[side===1?1:0]!.i,0,0);w.push(1-t,t,0,0);
        colors.push(rgb.r,rgb.g,rgb.b);
      }
      part.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
      part.setAttribute('skinWeight',new THREE.Float32BufferAttribute(w,4));
      part.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      pieces.push(part);
    };
    const panel=new THREE.PlaneGeometry(1,1,18,32);
    const p=panel.getAttribute('position');
    for(let j=0;j<p.count;j++){
      const v=point(j%19/18,Math.floor(j/19)/32);
      p.setXYZ(j,v.x,v.y,v.z);
    }
    panel.computeVertexNormals();
    add(panel,0x38190f);
    // 肩片前缘向衣身内折，抬臂时从下方能看到有厚度的皮革内衬。
    const lining=new THREE.PlaneGeometry(1,1,18,6);
    const inner=lining.getAttribute('position');
    for(let j=0;j<inner.count;j++){
      const u=j%19/18,t=Math.floor(j/19)/6;
      const seam=point(u,0);
      inner.setXYZ(j,seam.x-side*.006*t*u,seam.y-.009*t,seam.z-.001-.012*t*t);
    }
    lining.computeVertexNormals();
    add(lining,0x542915);
    // 外侧袖山从肩片末圈向内翻卷到上臂，第一排直接复用外缘坐标和骨骼权重。
    // 前后两端沿袖筒回收，避免侧面看到空心肩片和后方场景。
    const gusset=new THREE.PlaneGeometry(1,1,10,32);
    const sleeveTop=gusset.getAttribute('position');
    for(let j=0;j<sleeveTop.count;j++){
      const t=(j%11)/10,v=Math.floor(j/11)/32;
      const seam=point(1,v);
      const arc=Math.sin(Math.PI*v);
      const fold=Math.sin(.5*Math.PI*t);
      const depth=seated ? -.637 : .001;
      const outer=seated ? .224 : .208;
      const x=THREE.MathUtils.lerp(seam.x,side*outer,t*t)-side*.006*fold;
      const y=THREE.MathUtils.lerp(seam.y,.443-.052*arc,fold);
      const z=THREE.MathUtils.lerp(seam.z,depth+(seam.z-depth)*.42,t);
      sleeveTop.setXYZ(j,x,y,z);
    }
    gusset.computeVertexNormals();
    add(gusset,0x512c1b);
    // 包边与接缝用圆截面皮条，外端双层压线沿弧面回折。
    for(const u of [0,.67,.97,1]){
      const path=Array.from({length:21},(_,j)=>point(u,j/20,.001));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),32,u===1?.004:.002,6),u===.97?0x97603a:0x34180f);
    }
    for(const v of [0,.018,1]){
      const path=Array.from({length:15},(_,j)=>point(j/14,v,.001));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),18,v===.018?.001:.003,6),v===.018?0xb57940:0x371a12);
    }
    for(const u of [.24,.52,.82]){
      const center=point(u,.067,.001);
      add(new THREE.SphereGeometry(.0061,12,8).scale(1,1,.62).translate(...center.toArray()),0xd08a38);
    }
  }
  const geometry=mergeGeometries(pieces);
  pieces.forEach(g=>g.dispose());
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.77});
  // 皮面磨痕依附原始网格，贴近接缝处提亮，交叠区保留翻领投影。
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 leatherP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleatherP=position;');
    shader.fragmentShader=`
      varying vec3 leatherP;
      // 双线性插值使皮纹在镜头移动时连续。
      float hideNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 n=fract(sin(dot(i,vec2(23.7,79.3))+vec4(0.,23.7,79.3,103.))*4375.);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 hideUV=vec2(abs(leatherP.x),leatherP.y-leatherP.z*.53);
      float grain=hideNoise(hideUV*96.)*.42+hideNoise(hideUV*318.)*.58;
      float fold=smoothstep(.155,.237,hideUV.x);
      float edge=1.-smoothstep(.0,.045,min(vUv.y,1.-vUv.y));
      if(vColor.r<.102){
        // 按原画回到深棕皮革，增强已存在的皮纹及缝边受光。
        float wearBand=edge*(.55+.45*grain);
        diffuseColor.rgb*=mix(.33,.86,fold)*(.39+grain*.91+wearBand*.39)*vec3(.91,.69,.53);
        diffuseColor.rgb+=vec3(.023,.010,.005)*wearBand;

      }
    `);
  };
  material.defines={USE_UV:''};
  const pads=new THREE.SkinnedMesh(geometry,material);
  // 站姿肩甲随上衣收肩，深度已由绑定坐标换算，避免再次偏移。
  if(!seated){
    const pos=geometry.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      const tuck=THREE.MathUtils.smoothstep(Math.abs(x),.155,.32)*(1-THREE.MathUtils.smoothstep(y,.5,.62));
      pos.setX(i,x-Math.sign(x)*.021*tuck);
    }
  }
  pads.name='RogueShoulderLeather';
  pads.bindMode=surface.bindMode;
  pads.bind(rig,surface.bindMatrix);
  pads.frustumCulled=false;
  surface.add(pads);
  return ()=>{
    pads.removeFromParent();geometry.dispose();material.dispose();
    surface.geometry=original;
    sleeve.index=null;sleeve.attributes={skinWeight:weights};sleeve.morphAttributes={};
    sleeve.dispose();
  };
}

/** 逐截面贴合希拉的衬衫门襟，扣件与缝边沿用该截面的蒙皮。 */
export function mountShirtPlacket(surface:THREE.SkinnedMesh,seated:boolean){
  const {position:p,skinIndex:ids,skinWeight:weights}=surface.geometry.attributes;
  const depth=seated?.62:0;
  const rows=24,cols=8,anchors:number[]=[],centers:THREE.Vector3[]=[];
  const candidates:number[]=[];
  // 只从前胸取样，避免站姿和坐姿的不同胸围造成扣子悬空。
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getX(i))<.025&&p.getY(i)>.331&&p.getY(i)<.445&&p.getZ(i)+depth>.104)candidates.push(i);
  }
  if(!candidates.length)return ()=>{};
  for(let j=0;j<=rows;j++){
    const t=j/rows,y=.345+.078*t,x=.007+.004*Math.sin(t*Math.PI);
    let best=Infinity,anchor=candidates[0]!;
    for(const i of candidates){
      const d=(p.getX(i)-x)**2+1.8*(p.getY(i)-y)**2;
      if(d<best){best=d;anchor=i}
    }
    anchors.push(anchor);
    centers.push(new THREE.Vector3(x,y,p.getZ(anchor)));
  }
  const points:number[]=[],colors:number[]=[],indices:number[]=[],bone:number[]=[],weight:number[]=[];
  // 三点平滑抑制小三角形的深度噪声，保留领口处折回的坡度。
  const spine=centers.map((v,i)=>.5*v.z+.25*(centers[Math.max(0,i-1)]!.z+centers[Math.min(rows,i+1)]!.z));
  /** 复制原网格的四个骨骼通道，硬扣整件使用同一挂点。 */
  function bindPoint(j:number){
    for(let k=0;k<4;k++){
      bone.push(ids.getComponent(anchors[j]!,k));
      weight.push(weights.getComponent(anchors[j]!,k));
    }
  }
  for(let j=0;j<=rows;j++){
    const c=centers[j]!,t=j/rows;
    const taper=THREE.MathUtils.smoothstep(t,0,.19)*(1-THREE.MathUtils.smoothstep(t,.78,1));
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1,v=Math.abs(u);
      const shade=i===1||i===cols-1?.64:i===0||i===cols?.84:1;
      points.push(c.x+.009*u*taper,c.y,spine[j]!+.006*taper-.004*v**4-.002*(1-taper));
      colors.push(.34*shade,.186*shade,.087*shade);
      bindPoint(j);
      const a=j*(cols+1)+i;
      if(j<rows&&i<cols)indices.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1);
    }
  }
  // 扣子截面由凸边、内凹扣心和中央铆点组成，底面嵌入门襟。
  for(const j of [seated?7:10,17]){
    const c=centers[j]!,start=points.length/3;
    // 在扣面覆盖的半径内取最外侧布面，扣脚埋入折边，扣心留在外侧。
    let seat=spine[j]!;
    for(const i of candidates){
      const dy=p.getY(i)-c.y;
      if((p.getX(i)-c.x)**2+dy*dy<.000081)seat=Math.max(seat,p.getZ(i)+.39*dy);
    }
    seat=Math.min(seat,spine[j]!+.006);
    const profile=[[.006,.001,.36],[.0065,.006,.63],[.0055,.008,1],[.004,.007,.52],[.002,.007,.4],[0,.009,.95]];
    for(const [ring,[radius,z,shade]] of profile.entries()){
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,dy=radius*Math.sin(a);
        points.push(c.x+radius*Math.cos(a),c.y+dy,seat+z-.39*dy);
        colors.push(.64*shade,.29*shade,.052*shade);
        bindPoint(j);
        const n=start+ring*16+i,m=start+ring*16+(i+1)%16;
        if(ring)indices.push(n-16,m-16,n,n,m-16,m);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bone,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weight,4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78});
  // 扣件与亚麻共用一次绘制，按金属色区分粗糙度。
  mat.customProgramCacheKey=()=> 'rogue-shirt-'+Number(seated);
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>',waistProfile(seated)+'\n#include <skinning_vertex>');
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float brass=1.-smoothstep(.1,.25,vColor.b/max(.001,vColor.r));
      metalnessFactor=.54*brass;
      roughnessFactor=mix(.78,.32,brass);
    `);
  };
  const mesh=new THREE.SkinnedMesh(geo,mat);
  mesh.name='RogueShirtPlacket';
  mesh.bindMode=surface.bindMode;
  mesh.bind(surface.skeleton,surface.bindMatrix);
  mesh.frustumCulled=false;
  surface.add(mesh);
  return ()=>{mesh.removeFromParent();geo.dispose();mat.dispose()};
}
