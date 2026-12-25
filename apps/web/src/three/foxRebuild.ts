import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Skin = THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** 所有部件沿用本体的绑定矩阵。站姿和坐姿的顶点排列不同，逐个从当前实例取权重。 */
function bindPart(parent: Skin, geo: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, name: string) {
  const part = new THREE.SkinnedMesh(geo, mat);
  part.name = name;
  part.bind(parent.skeleton, parent.bindMatrix);
  part.frustumCulled = false;
  parent.add(part);
  return () => {
    parent.remove(part);
    geo.dispose();
    mat.dispose();
  };
}

/** 毛轴方向上的颜色变化更慢。纹理使用多级采样，缩小时自动滤掉细纹。 */
function hairGrain() {
  const pixels=new Uint8Array(128*128);
  let state=832;
  for (let i=0;i<pixels.length;i++) {
    state=(Math.imul(state,1664525)+1013904223)|0;
    pixels[i]=state>>>24;
  }
  const noise=new THREE.DataTexture(pixels,128,128,THREE.RedFormat);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=THREE.LinearFilter;
  noise.minFilter=THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;
  noise.needsUpdate=true;
  return noise;
}

/** 眼镜链已经是实体交错环。按绑定空间的链弧恢复铜色，避免给脸颊套一层金属。 */
function finishHead(face: Skin, grain: THREE.Texture) {
  const original = face.material, mat = original.clone();
  mat.customProgramCacheKey = () => original.customProgramCacheKey() + '-fox-metal';
  mat.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    shader.uniforms.foxGrain={value:grain};
    shader.vertexShader = 'varying vec3 foxRest;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfoxRest = position;');
    shader.fragmentShader = 'uniform sampler2D foxGrain; varying vec3 foxRest;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        // 链条从眼角绕开颧骨，向下贴近衣领。上端与原镜片共用同一枚吊耳。
        // 沿实测环心拟合两段曲线，链条绕过面颊后才向吊耳内收。
        float bend = smoothstep(.645,.739,foxRest.y);
        float clasp = smoothstep(.709,.757,foxRest.y);
        vec2 chainCenter = vec2(.1318-.004*clasp,.250+.039*bend-.006*smoothstep(.733,.753,foxRest.y));
        vec2 link = abs(foxRest.xz-chainCenter);
        float chain = (1.-smoothstep(.0027,.0038,link.x)) * (1.-smoothstep(.004,.006,link.y))
          * smoothstep(.522,.54,foxRest.y) * (1.-smoothstep(.746,.755,foxRest.y));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.67,.355,.091),chain*.83);
        // 耳缘逆光面降低烘焙贴图的白边，保留耳内浅色细绒。
        float crest = smoothstep(.86,.98,foxRest.y)*smoothstep(.08,.125,abs(foxRest.x));
        diffuseColor.rgb *= mix(vec3(1.),vec3(.80,.57,.46),crest);
        vec3 q=vec3(abs(foxRest.x),foxRest.yz);
        vec2 arc=vec2(q.y+.21*q.x+.27*q.z-.77*q.x*q.x, q.x-.31*q.z);
        vec2 comb=vec2(q.x-.43*q.y-.24*q.z+.049*sin(9.*q.y),q.y);
        vec2 fibers=mix(arc,comb,smoothstep(.803,.85,q.y)+1.-smoothstep(.605,.689,q.y));
        float tuft=texture2D(foxGrain,fibers*vec2(4.6,.54)).r-.5;
        // 鼻侧白毛的底绒跨过原图烘焙的直线黑缝，眼睑、鼻尖和真正的嘴角不参与。
        float leftCheek=1.-step(0.,foxRest.x);
        vec3 muzzleUV=(q-vec3(.069+.009*leftCheek,.697+.01*leftCheek,.356))/vec3(.055,.041,.073);
        float muzzleCoat=1.-smoothstep(.41,1.24,dot(muzzleUV,muzzleUV));
        float paleBand=1.-smoothstep(.006,.022,abs(q.y-.696-.64*(q.x-.065)-.008*leftCheek));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.49,.38)*(.86+.28*tuft),.63*muzzleCoat*paleBand);
        // 鼻尖后的烘焙黑斑位于右侧白毛上。用吻部曲面限定毛色，保留前端鼻翼和下方唇线。
        vec3 whiskerRoot=(foxRest-vec3(.041,.69,.431))/vec3(.015,.024,.022);
        float whiskerCoat=(1.-smoothstep(.37,1.48,dot(whiskerRoot,whiskerRoot)))
          *(1.-smoothstep(.438,.448,q.z))*smoothstep(.669,.683,q.y);
        vec3 creamFur=vec3(.56,.424,.314)*(.92+.33*tuft);
        diffuseColor.rgb=mix(diffuseColor.rgb,creamFur,whiskerCoat*.94);
        // 颧骨下方的浅色毛尖沿毛流过渡，保留嘴角下缘的表情阴影。
        float cheekDown=smoothstep(.044,.094,q.x)*(1.-smoothstep(.15,.19,q.x))
          *smoothstep(.644,.683,q.y)*(1.-smoothstep(.696,.737,q.y))*smoothstep(.175,.266,q.z);
        diffuseColor.rgb+=vec3(.097,.076,.055)*cheekDown*(1.+.48*tuft)*(1.-chain);
        float foxEye=1.-smoothstep(.044,.074,length(q.xy-vec2(.069,.774)));
        float bare=max(foxEye,smoothstep(.393,.424,q.z));
        diffuseColor.rgb*=1.+(.36*tuft)*(1.-bare)*(1.-chain);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor,.55,chain);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor,.27,chain);')
      .replace('#include <opaque_fragment>', 'outgoingLight += chain * vec3(.14,.065,.015);\n#include <opaque_fragment>');
  };
  face.material = mat;
  return () => { face.material = original; mat.dispose(); };
}

/** 从狐狸的真实表面长出耳绒、颊毛和颈毛，远近共用同一条毛流，调低画质只减少密度。 */
function groomFox(face: Skin, compact: boolean, body=false) {
  const a = face.geometry.attributes;
  const tail:number[]=[], arms:number[]=[], muzzle:number[]=[];
  const tailJoint=face.skeleton.bones.findIndex(b=>b.name==='tail_independent_trial');
  const ears: number[] = [], cheek: number[] = [], throat: number[] = [], crown: number[] = [];
  for (let i=0; i<a.position.count; i++) {
    const x=a.position.getX(i), y=a.position.getY(i), z=a.position.getZ(i), u=Math.abs(x);
    if (body) {
      // 尾巴在正面会遮住裤腿，归属只能按骨骼判断。手臂的末端避开掌指与袖口。
      if (a.skinIndex.getX(i)===tailJoint && y<-.14) tail.push(i);
      else if(u>.226 && y<.132 && y>-.09 && z>.04) arms.push(i);
      continue;
    }
    // 眼镜、链环和嘴鼻独立留空，防止胡须横跨镜面。
    if (x>.09 && x<.15 && y<.799 && z>.222) continue;
    if (x>.07 && y>.74 && y<.807 && z>.175) continue;
    // 顺鼻梁向脸颊梳理短绒，毛根留在嘴角上方。
    if(u>.041&&u<.098&&z>.316&&z<.388&&y>.669&&y<.725)muzzle.push(i);
    if (y>.84 && u>.081 && z<.31) ears.push(i);
    else if (y>.842 && u<.10 && z<.285) crown.push(i);
    else if (y>.686 && y<.787 && u>.105 && z<.305) cheek.push(i);
    else if (y>.503 && y<.628 && u<.077 && z>.163 && z<.30) throat.push(i);
  }
  let seed = 4713;
  /** 使用有种子的伪随机序列，重开和重进选角时不改变毛束形状。 */
  function rand() {
    seed = Math.imul(seed,1664525)+1013904223 | 0;
    return (seed>>>0)/4294967296;
  }
  const positions:number[]=[], normals:number[]=[], colors:number[]=[], tex:number[]=[];
  const bones:number[]=[], weights:number[]=[], indices:number[]=[];
  const root=new THREE.Vector3(), normal=new THREE.Vector3(), direction=new THREE.Vector3();
  const side=new THREE.Vector3(), point=new THREE.Vector3(), n=new THREE.Vector3();
  /** 毛束有脊线和弧度。根部压入皮肤，向外扫开的耳绒与脸颊分用两种截面。 */
  function lay(roots:number[], budget:number, scale:number) {
    if (!roots.length) return;
    const count=Math.min(roots.length,Math.round(budget*(compact?.47:1)));
    for (let j=0;j<count;j++) {
      const i=roots[Math.floor((j+rand())*roots.length/count)];
      root.fromBufferAttribute(a.position,i);
      normal.fromBufferAttribute(a.normal,i).normalize();
      const sign=Math.sign(root.x), r=rand(), jitter=(rand()-.5)*.29;
      const interior=roots===ears && normal.z>.35 && root.y<.955;
      const length=scale*(.40+.70*r);
      const width=length*(.034+rand()*.048);
      if (roots===tail) direction.set(-.49+jitter,-1,-.25+jitter);
      else if (roots===arms) direction.set(.45*sign+jitter,-1,-.08);
      else if (roots===muzzle) direction.set(.74*sign+jitter,.12+jitter,-.94);
      else if (roots===cheek) direction.set(sign, -.18+4.2*(root.y-.72)+jitter, -.51+jitter);
      else if (roots===ears) direction.set(sign*(interior?.44:.64)+jitter, .84, interior?.06:-.34);
      else if (roots===crown) direction.set(-.34+jitter,.81,-.55+jitter);
      else direction.set(root.x*4+jitter,-1,.03);
      // 沿皮肤切向梳理，避免远侧的毛尖穿入耳廓内部。
      direction.addScaledVector(normal, -.86*direction.dot(normal)).normalize();
      side.crossVectors(direction,normal).normalize();
      const start=positions.length/3;
      const shade=.73+.47*rand();
      for (const t of [0,.52,1]) {
        const thickness=width*(1-t*.992);
        const lift=length*(-.073+.78*t-.34*t*t);
        for (const branch of [-1,1]) {
          point.copy(root).addScaledVector(direction,length*t)
            .addScaledVector(normal,lift).addScaledVector(side,thickness*branch+jitter*length*t*t);
          n.copy(normal).addScaledVector(side,.27*branch).addScaledVector(direction,-.16*t).normalize();
          positions.push(point.x,point.y,point.z);
          normals.push(n.x,n.y,n.z);
          const dye=shade*(.81+t*.42);
          colors.push(dye*(interior?1.24:1),dye*(interior?1.17:.99),dye*(interior?1.09:.95));
          tex.push(a.uv.getX(i),a.uv.getY(i));
          for(let k=0;k<4;k++) {
            bones.push(a.skinIndex.getComponent(i,k));
            weights.push(a.skinWeight.getComponent(i,k));
          }
        }
      }
      for (const q of [start,start+2]) indices.push(q,q+1,q+2,q+2,q+1,q+3);
    }
  }
  lay(tail,1750,.036);
  lay(arms,730,.013);
  lay(ears,1400,.013);
  lay(crown,350,.021);
  lay(cheek,1390,.021);
  lay(throat,820,.014);
  lay(muzzle,560,.011);
  const geo=new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const base=face.material;
  const mat=new THREE.MeshStandardMaterial({map:base.map,side:THREE.DoubleSide,roughness:.94,vertexColors:true});
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-fox-groom';
  // 与脸部共享所有顶点动画和实时参数。毛尖使用散射光，背面不把法线翻成暗刺。
  mat.onBeforeCompile=(shader,renderer)=>{
    const fragment=shader.fragmentShader;
    base.onBeforeCompile(shader,renderer);
    shader.fragmentShader=(body ? shader.fragmentShader : fragment).replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <opaque_fragment>',`
        float silk=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight += (.12*diffuseColor.rgb + vec3(.072,.043,.021))*silk;
        #include <opaque_fragment>`);
    if(!body){
      // 白绒不再沿用毛根处烘焙的暗缝，沿用头部着色器已有的绑定坐标。
      shader.fragmentShader='varying vec3 foxRest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float whiteGuard=smoothstep(.303,.316,foxRest.z)*(1.-smoothstep(.725,.746,foxRest.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.43,.33),whiteGuard*.88);`);
    }
  };
  return bindPart(face,geo,mat,body?'FoxTailAndSleeveFur':'FoxCombedGuardHair');
}

/** 在同一个循环纹样内绘制藤叶与花蕊。由 GPU 的多级采样控制远景密度。 */
function damask() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#000';ctx.fillRect(0,0,192,192);
  ctx.strokeStyle='#bcbcbc';ctx.fillStyle='#969696';ctx.lineWidth=2.2;
  for(const x of [0,96,192])for(const y of x===96?[96]:[0,192]){
    ctx.save();ctx.translate(x,y);
    for(let k=0;k<4;k++){
      ctx.rotate(Math.PI/2);
      ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(-24,16,-15,36,0,53);
      ctx.bezierCurveTo(15,36,24,16,0,8);ctx.fill();
      ctx.beginPath();ctx.moveTo(6,6);ctx.bezierCurveTo(41,8,50,41,29,44);
      ctx.bezierCurveTo(12,44,18,21,30,29);ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,64);ctx.lineTo(6,71);ctx.lineTo(0,78);ctx.lineTo(-6,71);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return map;
}

/** 仅在马甲染红的区域织入暗花，衬衣、领口和袖带保留各自的漫反射颜色。 */
function tailor(vest: Skin, grain: THREE.Texture) {
  const original=vest.material, mat=original.clone(), brocade=damask();
  const tail=vest.skeleton.bones.findIndex(b=>b.name==='tail_independent_trial');
  mat.customProgramCacheKey=()=>original.customProgramCacheKey()+'-fox-jacquard';
  mat.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.uniforms.foxDamask={value:brocade};
    shader.uniforms.guardGrain={value:grain};
    shader.uniforms.tailId={value:tail};
    shader.vertexShader='uniform float tailId; varying float isBrush; varying vec3 vestRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvestRest = position;isBrush=1.-step(.5,abs(skinIndex.x-tailId));');
    shader.fragmentShader='uniform sampler2D guardGrain; varying float isBrush; uniform sampler2D foxDamask; varying vec3 vestRest;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float wine = smoothstep(.018,.092,diffuseColor.r-2.3*diffuseColor.g) *
          smoothstep(.026,.074,vestRest.y) * (1.-smoothstep(.16,.205,abs(vestRest.x)));
        vec2 clothUV = vec2(vestRest.x+.15*vestRest.z,vestRest.y-.13*vestRest.z);
        float petal = texture2D(foxDamask,clothUV*vec2(20.,17.)).r;
        vec3 ruby = vec3(.164,.021,.016) * (.48 + diffuseColor.r * 2.55);
        diffuseColor.rgb = mix(diffuseColor.rgb,ruby,wine*.48);
        diffuseColor.rgb += wine*(petal-.1)*vec3(.039,.012,.007);
        // 背面烘焙有不连续的亮斑，按尾骨和裤筒区间分别恢复原画的栗红、奶白与深棕。
        float tailMask=smoothstep(.12,.92,isBrush);
        vec2 brushUV=vec2(vestRest.x-.57*vestRest.y-.77*vestRest.z,vestRest.y+.21*vestRest.z);
        float guard=texture2D(guardGrain,brushUV*vec2(3.3,.33)).r-.5;
        float tip=1.-smoothstep(-.69,-.58,vestRest.y+.11*vestRest.x-.038*guard);
        vec3 pigment=mix(vec3(.41,.087,.022),vec3(.80,.61,.435),tip);
        diffuseColor.rgb=mix(diffuseColor.rgb,pigment*(.90+.5*guard),.86*tailMask);
        float pants=(1.-tailMask)*(1.-smoothstep(-.16,-.025,vestRest.y))*smoothstep(-.87,-.755,vestRest.y)
          *(1.-smoothstep(.225,.271,abs(vestRest.x)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.027,.020),pants*.94);
        float arms=smoothstep(.222,.29,abs(vestRest.x))*smoothstep(-.105,-.044,vestRest.y)*
          (1.-smoothstep(.12,.157,vestRest.y))*(1.-tailMask);
        diffuseColor.rgb*=1.+arms*guard*.32;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor,.75-.28*petal,wine);`);
  };
  vest.material=mat;
  return ()=>{vest.material=original;mat.dispose();brocade.dispose()};
}

/** 门襟四粒扣由原网格表面实测定位，扣心和卷边共享同一组胸腰蒙皮权重。 */
function studs(vest: Skin) {
  const parts:THREE.BufferGeometry[]=[], bones:number[]=[], weights:number[]=[];
  const rows=[
    [-.00583,.32735,.36753,.7137,.1479,.1384,0],
    [-.00483,.27105,.36641,.5952,.0028,.402,0],
    [-.00382,.21173,.36386,.3076,0,.6893,.0031],
    [-.00282,.14136,.35785,.0184,0,.6802,.3014],
  ];
  const joints=['mixamorigSpine1','mixamorigSpine2','mixamorigSpine','mixamorigHips'].map(name=>
    vest.skeleton.bones.findIndex(bone=>bone.name===name));
  if(joints.some(j=>j<0))return;
  for(const [x,y,z,...blend] of rows){
    for(const part of [
      new THREE.SphereGeometry(.010,16,9).scale(1,1,.44),
      new THREE.TorusGeometry(.0098,.00145,6,20).translate(0,0,.0022),
      new THREE.TorusGeometry(.0064,.00054,4,16).translate(0,0,.0034),
    ]){
      part.translate(x,y,z+.0014);
      for(let j=0;j<part.attributes.position.count;j++){ bones.push(...joints);weights.push(...blend) }
      parts.push(part);
    }
  }
  // 保留原画的双排袖箍。扣框和扣针组成整体，四路权重取自扣位三角面的重心插值。
  const upper=['mixamorigSpine2','mixamorigLeftShoulder','mixamorigLeftArm','mixamorigLeftForeArm'].map(name=>
    vest.skeleton.bones.findIndex(bone=>bone.name===name));
  if(upper.every(j=>j>=0))for(const [x,y,z,...blend] of [
    [.22943,.31931,.23771,.0408,.0237,.9173,.0182],
    [.23445,.29015,.23819,.0212,.0134,.9301,.0353],
  ]){
    const frame = [
      new THREE.BoxGeometry(.031,.003,.003).translate(0,.011,0),
      new THREE.BoxGeometry(.031,.003,.003).translate(0,-.011,0),
      new THREE.BoxGeometry(.003,.021,.003).translate(-.014,0,0),
      new THREE.BoxGeometry(.003,.021,.003).translate(.014,0,0),
      new THREE.BoxGeometry(.019,.002,.003).translate(-.006,0,.001),
    ];
    for(const part of frame){
      part.rotateZ(.34).rotateY(.23).translate(x,y,z+.0026);
      for(let j=0;j<part.attributes.position.count;j++){bones.push(...upper);weights.push(...blend)}
      parts.push(part);
    }
  }
  const geo=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const mat=new THREE.MeshStandardMaterial({color:0xcb8a43,metalness:.59,roughness:.32,emissive:0x381900});
  return bindPart(vest,geo,mat,'FoxRolledBrassButtons');
}

/** 每个狐狸实例独立装配，在卸载面部与服装控制器前原路释放。 */
export function mountFoxRebuild(model:THREE.Object3D,seated:boolean):()=>void {
  let face:Skin|undefined, vest:Skin|undefined;
  model.traverse(node=>{
    const part=node as Skin;
    if(!part.isSkinnedMesh)return;
    if(part.material.name==='Fox fur, eyes and muzzle')face=part;
    if(part.material.name==='Baked')vest=part;
  });
  const cleanups:Array<(()=>void)|undefined>=[];
  const grain=hairGrain();
  cleanups.push(()=>grain.dispose());
  const source=face?.material.map?.image as {width?:number}|undefined;
  const compact=(source?.width??1536)<=768;
  if(face)cleanups.push(finishHead(face,grain),groomFox(face,compact));
  if(vest) {
    cleanups.push(tailor(vest,grain),studs(vest));
    // 牌桌下看不到尾部，坐姿无需额外的长绒网格。
    if(!seated)cleanups.push(groomFox(vest,compact,true));
  }
  return ()=>{for(const remove of cleanups.reverse())remove?.()};
}
