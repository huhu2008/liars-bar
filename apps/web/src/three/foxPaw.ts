import * as THREE from 'three';

/** 带有连续粗细变化的短绒。纹样固定在绑定坐标系中，换牌和松爪时不会在指面滑动。 */
function coatTexture() {
  const texels=new Uint8Array(128*128);
  let seq=7318;
  for(let i=0;i<texels.length;i++){
    seq=(Math.imul(seq,1664525)+1013904223)|0;
    texels[i]=seq>>>24;
  }
  const map=new THREE.DataTexture(texels,128,128,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// 根据每个末节的弧顶确定甲床中心，手掌内侧的夹持点完全保留原爪垫。
const fibers = `
  vec3 q=foxPawRest;
  vec2 hairs = vec2(q.x+.55*q.z+.38*q.y+.006*sin(44.*q.z),q.z-.28*q.x);
  float strand=texture2D(pawCoat,hairs*vec2(8.,1.16)).r-.5;
  float warmth=smoothstep(.149,.302,q.z);
  float root=smoothstep(.205,.35,q.z);
  vec3 chestnut=mix(vec3(.046,.019,.011),vec3(.46,.122,.038),warmth);
  diffuseColor.rgb=mix(diffuseColor.rgb,chestnut,.18+root*.17);
  diffuseColor.rgb*=1.+strand*.55;
`;
const keratin = `
  // 最前方爪趾朝镜头，后三趾朝桌面。短甲顺着末端的锥度收束。
  bool front=q.y>0.;
  vec2 tip=front ? vec2(-.020,.088) :
    q.x<-.065 ? vec2(-.075,.097) : q.x<-.026 ? vec2(-.037,.083) : vec2(-.020,.086);
  float along=(q.z-tip.y)/(front?.017:.015);
  float across=(q.x-tip.x+(front?.45:.17)*(q.z-tip.y))/(.0087+.0024*clamp(along,-1.,1.));
  float shape=length(vec2(across,along));
  float cap=(1.-smoothstep(.80,1.08,shape))*smoothstep(.007,.015,abs(q.y));
  float collar=(1.-smoothstep(.055,.28,abs(shape-1.)))*smoothstep(.009,.017,abs(q.y));
  diffuseColor.rgb*=1.-.33*collar;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.006,.004)+vec3(.028,.016,.009)*max(-along,0.),cap);
  // 仅在关节外层显示浅色逆毛和两侧暗褶，留出甲床和掌垫。
  float crease=abs(q.z-.142+.19*(q.x+.044));
  float joint=(1.-smoothstep(.001,.012,crease))*smoothstep(.01,.04,abs(q.y));
  diffuseColor.rgb*=1.-.19*joint;
`;

/** 加宽朝外的爪垫，贴牌面保持原坐标。毛束与皮肤采用同一绑定空间的变形。 */
function shapePad(mesh:THREE.SkinnedMesh){
  const original=mesh.geometry;
  const geo=original.clone();
  const p=geo.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    // 卷边内的毛皮沿前臂轴压入布料，避免袖后露出切断的红色毛块。
    if(z>.29){
      const t=(-.66*(x+.225)+.14*(y-.043)+z-.38)/1.4552;
      const compress=THREE.MathUtils.smoothstep(t,.004,.074)*.55;
      p.setXYZ(i,x+compress*(-.225-.66*t-x),y+compress*(.043+.14*t-y),z+compress*(.38+t-z));
      continue;
    }
    // 沿腕掌过渡加宽掌根。接触纸牌的内侧和趾尖仍使用原网格，毛束同步跟随。
    const palm=THREE.MathUtils.smoothstep(z,.114,.205)*(1-THREE.MathUtils.smoothstep(z,.221,.288));
    const outer=THREE.MathUtils.smoothstep(Math.abs(y),.006,.032);
    const center=-.064-.61*(z-.17);
    const flare=THREE.MathUtils.clamp(x-center,-.047,.047)*palm*outer;
    p.setXYZ(i,x+.53*flare,y+.012*palm*outer*Math.sign(y),z);
    if(y<=.005||z>.215)continue;
    const soft=THREE.MathUtils.smoothstep(y,.005,.022)*(1-THREE.MathUtils.smoothstep(z,.145,.215));
    const mid=-.020-.56*(z-.092);
    const spread=THREE.MathUtils.clamp(x-mid,-.019,.019);
    // 前趾背面沿趾骨分成趾尖、关节和掌根，内侧夹牌的接触面不动。
    const dorsal=THREE.MathUtils.smoothstep(y,.006,.020);
    const knuckle=Math.exp(-(((z-.128)/.018)**2));
    const toe=Math.exp(-(((z-.095)/.014)**2));
    const neck=Math.exp(-(((z-.109)/.008)**2));
    const padX=p.getX(i)+soft*spread*(.42+.23*toe-.10*neck+.32*knuckle);
    const padY=p.getY(i)+.008*soft+dorsal*(.003*toe-.001*neck+.005*knuckle);
    // 在原始蒙皮上隆起短甲，尖端略向牌面弯曲，保留整套松爪变形。
    const across=(padX+.021+.45*(z-.090))/.010;
    const nail=dorsal*Math.exp(-across*across-((z-.086)/.015)**2);
    p.setXYZ(i,padX,padY+.0035*nail,z-.002*nail);
  }
  // 毛束有单独的梳理法线，仅重算掌垫的连续表面。
  if((mesh.material as THREE.Material).name==='fox paw')geo.computeVertexNormals();
  mesh.geometry=geo;
  return ()=>{mesh.geometry=original;geo.dispose()};
}

/** 沿前臂轴缝制翻卷袖口。前后边缘向内收拢，压住原布料和毛皮的接合处。 */
function rolledCuff(mesh:THREE.SkinnedMesh,grain:THREE.DataTexture){
  const root=mesh.skeleton.bones.find(b=>b.name==='PawRoot');
  if(!root)return ()=>{};
  const axis=new THREE.Vector3(-.66,.14,1).normalize();
  const across=new THREE.Vector3(1,0,.66).normalize();
  const up=new THREE.Vector3().crossVectors(axis,across);
  const center=new THREE.Vector3(-.225,.043,.38);
  const points:number[]=[],colors:number[]=[],faces:number[]=[];
  // 折回的衬衫袖：薄缝线、平坦的袖面和斜向堆叠的布褶沿同一截面连接。
  // 从腕部内侧折回外缘，内环嵌入最窄的腕截面，避免视线穿入空心袖筒。
  const profile=[[-.101,.021,.24],[-.111,.034,.32],[-.116,.049,.48],[-.117,.069,.69],[-.113,.076,.78],[-.108,.083,.92],[-.101,.084,1],
    [-.098,.083,.59],[-.095,.083,.9],[-.068,.085,.94],[-.031,.089,.80],
    [-.016,.09,.94],[-.011,.087,.73],[-.009,.076,.34],[.001,.075,.45],
    [.012,.085,.86],[.038,.083,.93],[.047,.076,.64],[.054,.071,.52],
    [.069,.075,.91],[.092,.071,.82],[.117,.062,.76],[.128,.055,.66]];
  const sides=48;
  const seam:number[]=[];
  for(const [j,row] of profile.entries()){
    const [t,r,light]=row as [number,number,number];
    for(let k=0;k<sides;k++){
      const angle=k*2*Math.PI/sides;
      // 翻边受缝线约束，靠近手肘的布料更松，褶皱逐渐加深。
      const loose=THREE.MathUtils.smoothstep(t,-.035,.034);
      const fold=(.002+.005*loose)*Math.sin(5*angle+14*t)+.002*Math.cos(9*angle-21*t);
      // 袖口向手腕靠拢时顺着前臂弧度收拢，保持袖根接缝不动。
      const taper=1-THREE.MathUtils.smoothstep(t,-.116,-.02);
      const v=center.clone().addScaledVector(across,.018*taper).addScaledVector(up,-.014*taper)
        .addScaledVector(axis,t+(.006+.009*loose)*Math.sin(angle*2+12*t)+.011*Math.cos(angle))
        .addScaledVector(across,(r+fold)*Math.cos(angle))
        .addScaledVector(up,(r+fold)*.95*Math.sin(angle));
      points.push(v.x,v.y,v.z);
      // 经线固定在布褶上，角度用单位圆表示，避免首尾接缝处插值翻转。
      seam.push(Math.cos(angle),Math.sin(angle),t);
      const shadow=1-.18*Math.max(0,Math.sin(angle*5+14*t))**4;
      colors.push(.43*light*shadow,.29*light*shadow,.17*light*shadow);
      const a=j*sides+k,b=j*sides+(k+1)%sides;
      if(j)faces.push(a-sides,b-sides,b,a-sides,b,a);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('seam',new THREE.Float32BufferAttribute(seam,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96});
  // 沿袖口压出斜褶，沿用毛皮和衬衫共享的多级纹理，缩远时自动过滤细纱。
  mat.onBeforeCompile=shader=>{
    shader.uniforms.linen={value:grain};
    shader.vertexShader='attribute vec3 seam; varying vec3 cuffSeam; varying vec3 cuffPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncuffPos=position;cuffSeam=seam;');
    shader.fragmentShader='uniform sampler2D linen; varying vec3 cuffSeam; varying vec3 cuffPos;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 cloth=vec2(cuffPos.x+.66*cuffPos.z+.52*cuffPos.y,cuffPos.z-.66*cuffPos.x);
        float warp=texture2D(linen,cloth*vec2(6.,1.1)).r-.5;
        float weft=texture2D(linen,cloth*vec2(.83,4.)).r-.5;
        diffuseColor.rgb*=1.+.21*warp+.17*weft+.052*sin(cloth.x*185.+cloth.y*24.);
        // 两排间断回针沿卷边一周，远景按像素宽度逐渐淡出。
        float course=atan(cuffSeam.y,cuffSeam.x)*8.9126768;
        float hem=abs(abs(cuffSeam.z+.063)-.026);
        float aa=max(.00018,.6*fwidth(cuffSeam.z));
        float thread=1.-smoothstep(.00078-aa,.00078+aa,hem);
        float stitch=distance(fract(course+.5),.5);
        float fade=1.-smoothstep(.16,.56,fwidth(course));
        diffuseColor.rgb*=1.+fade*thread*(.21-.64*smoothstep(.20,.35,stitch));
        diffuseColor.rgb*=1.-.18*exp(-hem*260.);
      `);
  };
  const cuff=new THREE.Mesh(geo,mat);
  cuff.name='FoxRolledCuff';
  cuff.matrixAutoUpdate=false;
  cuff.matrix.multiplyMatrices(mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(root)]!,mesh.bindMatrix);
  root.add(cuff);
  return ()=>{cuff.removeFromParent();geo.dispose();mat.dispose()};
}

/** 将原衬衣藏进翻边的部分沿前臂径向收紧，袖根和手腕的轴线保持不动。 */
function seatSleeve(mesh:THREE.SkinnedMesh){
  const original=mesh.geometry,geo=original.clone();
  const p=geo.getAttribute('position');
  const center=new THREE.Vector3(-.225,.043,.38);
  const axis=new THREE.Vector3(-.66,.14,1).normalize();
  const delta=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    delta.fromBufferAttribute(p,i).sub(center);
    const t=delta.dot(axis);
    if(t>=.148)continue;
    const tuck=.26*(1-THREE.MathUtils.smoothstep(t,.094,.148));
    delta.addScaledVector(axis,-t).multiplyScalar(1-tuck).addScaledVector(axis,t).add(center);
    p.setXYZ(i,delta.x,delta.y,delta.z);
  }
  geo.computeVertexNormals();
  mesh.geometry=geo;
  return ()=>{mesh.geometry=original;geo.dispose()};
}

// 同一原始毛束几何在持牌、举杯和持枪间共享。仅缓存属性数据，副本单独释放。
const brushedCoats=new WeakMap<THREE.BufferGeometry,{normal:THREE.BufferAttribute;color:THREE.BufferAttribute}>();

/** 按绑定空间匹配爪面，让毛束从同一层底绒长出。只更新副本的颜色和法线。 */
function blendGuardHairs(pad:THREE.BufferGeometry,coat:THREE.BufferGeometry,original:THREE.BufferGeometry){
  const cached=brushedCoats.get(original);
  if(cached){
    coat.setAttribute('normal',cached.normal.clone());
    coat.setAttribute('color',cached.color.clone());
    return;
  }
  const skin=pad.getAttribute('position'),hair=coat.getAttribute('position');
  const normals=coat.getAttribute('normal'),colors=coat.getAttribute('color');
  const baseNormals=pad.getAttribute('normal'),baseColors=pad.getAttribute('color');
  if(!colors||!baseColors||!normals||!baseNormals)return;
  // 以 6 毫米为格，只在邻格查找。避免每根毛扫描整副爪子的顶点。
  const cells=new Map<number,number[]>();
  const here=new THREE.Vector3(),near=new THREE.Vector3(),source=new THREE.Vector3();
  /** 三个有符号坐标按 1024 格步长打包，覆盖整只爪子的模型空间。 */
  function cell(v:THREE.Vector3){
    return Math.floor(v.x/.006)+1024*Math.floor(v.y/.006)+1048576*Math.floor(v.z/.006);
  }
  for(let i=0;i<skin.count;i++){
    const id=cell(here.fromBufferAttribute(skin,i));
    const list=cells.get(id);
    if(list)list.push(i);
    else cells.set(id,[i]);
  }
  for(let i=0;i<hair.count;i++){
    const id=cell(here.fromBufferAttribute(hair,i));
    let best=.006**2,match=-1;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      const list=cells.get(id+x+y*1024+z*1048576);
      if(!list)continue;
      for(const j of list){
        const distance=near.fromBufferAttribute(skin,j).distanceToSquared(here);
        if(distance<best){best=distance;match=j}
      }
    }
    if(match<0)continue;
    // 离开爪面后逐渐恢复原始毛尖色差，避免梳过的外层毛变成一片平涂。
    const root=1-THREE.MathUtils.smoothstep(best,.000001,.000036);
    here.fromBufferAttribute(normals,i).lerp(source.fromBufferAttribute(baseNormals,match),.83*root).normalize();
    normals.setXYZ(i,here.x,here.y,here.z);
    here.fromBufferAttribute(colors,i).lerp(source.fromBufferAttribute(baseColors,match),.73*root);
    colors.setXYZ(i,here.x,here.y,here.z);
  }
  if(normals instanceof THREE.BufferAttribute && colors instanceof THREE.BufferAttribute){
    brushedCoats.set(original,{normal:normals,color:colors});
  }
}

/** 狐狸持牌、喝酒和拿枪共用同一副爪。保留原网格、指骨、松指与牌厚形变，只细化表面。 */
export function mountFoxPaw(model: THREE.Object3D):()=>void {
  const grain=coatTexture();
  let pad:THREE.BufferGeometry|undefined,coat:THREE.BufferGeometry|undefined,originalCoat:THREE.BufferGeometry|undefined;
  const remove:Array<()=>void>=[];
  model.traverse(node=>{
    const mesh=node as THREE.SkinnedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
    if(!mesh.isSkinnedMesh)return;
    const old=mesh.material;
    const paw=old.name==='fox paw', fur=old.name==='fox brushed fur', sleeve=old.name==='fox original upper sleeve repeat';
    if(!paw&&!fur&&!sleeve)return;
    if(fur)originalCoat=mesh.geometry;
    if(sleeve)remove.push(seatSleeve(mesh));
    else remove.push(shapePad(mesh));
    if(paw){pad=mesh.geometry;remove.push(rolledCuff(mesh,grain))}
    if(fur)coat=mesh.geometry;
    const local=old.clone();
    local.customProgramCacheKey=()=>old.customProgramCacheKey()+'-fox-paw-'+old.name;
    local.onBeforeCompile=(shader,renderer)=>{
      old.onBeforeCompile(shader,renderer);
      shader.uniforms.pawCoat={value:grain};
      shader.vertexShader='varying vec3 foxPawRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfoxPawRest = position;');
      shader.fragmentShader='varying vec3 foxPawRest; uniform sampler2D pawCoat;\n'+shader.fragmentShader;
      // 袖口使用原布纹，仅叠加亚像素自动衰减的交错纱线。
      if(sleeve){
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec2 linen=vec2(foxPawRest.x+.29*foxPawRest.y,foxPawRest.z);
          diffuseColor.rgb*=.91+.09*(texture2D(pawCoat,linen*vec2(4.,.63)).r+texture2D(pawCoat,linen*vec2(.62,5.)).r);`);
        return;
      }
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n'+fibers+(paw?keratin:''));
      if(paw) {
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(.89,.29,cap);')
          .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
            vec3 lipAxis=normalize(dFdx(vViewPosition)*dFdx(across)+dFdy(vViewPosition)*dFdy(across)+vec3(.000001));
            normal=normalize(normal-.19*lipAxis*across*cap);`);
      }
      // 外层毛束和爪背共用暖色轮廓光，爪甲仍然保留角质高光。
      if(paw||fur){
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float rimFur=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
            outgoingLight+=vec3(.046,.022,.008)*rimFur*${paw?'(1.-cap)':'1.'};
            #include <opaque_fragment>`);
      }
    };
    mesh.material=local;
    remove.push(()=>{if(mesh.material===local)mesh.material=old;local.dispose()});
  });
  if(pad&&coat&&originalCoat)blendGuardHairs(pad,coat,originalCoat);
  return ()=>{for(const release of remove)release();grain.dispose()};
}
