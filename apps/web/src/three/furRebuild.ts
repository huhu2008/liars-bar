import {asset} from '../data/assetPath';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Skin=THREE.SkinnedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
type Species='cat'|'boar';

/** 修正野猪头部纹理岛边缘采到的浅色底图，只复制 UV，沿用原有顶点、索引与蒙皮。 */
function insetBoarSeams(mesh:Skin){
  const source=mesh.geometry, index=source.index;
  const {position,uv}=source.attributes;
  if(!index||!uv)return;
  // 同一纹理岛内的共享边朝向相反，两个内法向自然抵消，无需为整身建立边表。
  const inward=new Float32Array(uv.count*2);
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    // 耳根和后脑也有独立的纹理岛。仅剔除完全落在修正范围外的三角形，
    // 确保边界顶点的所有邻面都参与计算，避免将裁剪线误判为接缝。
    if(position.getY(a)<=.60&&position.getY(b)<=.60&&position.getY(c)<=.60)continue;
    const signed=(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))
      -(uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a));
    const sign=Math.sign(signed);
    for(let j=0;j<3;j++){
      const x=j===0?a:j===1?b:c,y=j===0?b:j===1?c:a;
      const dx=uv.getX(y)-uv.getX(x),dy=uv.getY(y)-uv.getY(x);
      const len=Math.sqrt(dx*dx+dy*dy);
      if(len<1e-8)continue;
      const k=sign/len;
      inward[x*2]-=dy*k;inward[x*2+1]+=dx*k;
      inward[y*2]-=dy*k;inward[y*2+1]+=dx*k;
    }
  }
  // 两档共用同一套展开比例。限制在原始 2K 贴图的亚像素范围，避免小岛被过度收缩。
  const local=new THREE.BufferGeometry(), fixed=uv.clone();
  for(let i=0;i<uv.count;i++){
    const x=inward[i*2],y=inward[i*2+1],len=Math.sqrt(x*x+y*y);
    if(len<.001)continue;
    const fade=THREE.MathUtils.smoothstep(position.getY(i),.60,.71)
      *THREE.MathUtils.smoothstep(position.getZ(i),-.28,-.18);
    const k=.80*fade/(2048*Math.max(.35,len));
    fixed.setXY(i,uv.getX(i)+k*x,uv.getY(i)+k*y);
  }
  local.setIndex(index);
  for(const [name,attr] of Object.entries(source.attributes))local.setAttribute(name,name==='uv'?fixed:attr);
  local.morphAttributes=source.morphAttributes;local.morphTargetsRelative=source.morphTargetsRelative;
  local.groups=source.groups.slice();local.setDrawRange(source.drawRange.start,source.drawRange.count);
  mesh.geometry=local;
  // 仅释放本实例拥有的 UV 缓冲，原模型仍可能由选角或牌桌实例使用。
  return ()=>{
    mesh.geometry=source;
    local.setIndex(null);local.morphAttributes={};
    for(const name of Object.keys(local.attributes))if(name!=='uv')local.deleteAttribute(name);
    local.dispose();
  };
}

/** 小猫的面部原网格在 UV 岛边界拆开了顶点。只合并同位置同朝向法线，保留眼眶的折边和全部骨骼。 */
function silkNormals(mesh:Skin){
  const original=mesh.geometry, geo=original.clone(), a=geo.attributes;
  const groups=new Map<number,number>();
  const normal=a.normal as THREE.BufferAttribute;
  const sums=new Float32Array(normal.count*3), group=new Int32Array(normal.count);
  for(let i=0;i<normal.count;i++){
    const x=Math.round(a.position.getX(i)*8192),y=Math.round(a.position.getY(i)*8192),z=Math.round(a.position.getZ(i)*8192);
    const id=x*32768*32768+y*32768+z;
    let g=groups.get(id);
    if(g===undefined){groups.set(id,i);g=i}
    group[i]=g;
    sums[3*g]+=normal.getX(i);sums[3*g+1]+=normal.getY(i);sums[3*g+2]+=normal.getZ(i);
  }
  // 提取原网格最大连通面，去掉被误重建成粗棍的旧胡须岛。单独蒙皮的细胡须在另一节点中保留。
  const edges=geo.index!;
  const parent=group.slice();
  /** 使用同位置顶点的等价类查找三角面的连通分量。 */
  function root(index:number){
    while(index!==parent[index]){parent[index]=parent[parent[index]];index=parent[index]}
    return index;
  }
  for(let i=0;i<edges.count;i+=3){
    const r=root(edges.getX(i));
    parent[root(edges.getX(i+1))]=r;parent[root(edges.getX(i+2))]=r;
  }
  const counts=new Map<number,number>();
  for(let i=0;i<edges.count;i+=3){
    const r=root(edges.getX(i));counts.set(r,(counts.get(r)??0)+1);
  }
  let main=0;
  for(const [r,n] of counts)if(n>(counts.get(main)??0))main=r;
  const kept:number[]=[];
  for(let i=0;i<edges.count;i+=3)if(root(edges.getX(i))===main)
    kept.push(edges.getX(i),edges.getX(i+1),edges.getX(i+2));
  if(kept.length>edges.count*.92)geo.setIndex(kept);
  // 口鼻处的单三角 UV 岛容易采到邻近暗纹。仅在三条边都能与邻面无缝衔接时重接。
  const uv=a.uv;
  if(uv){
    const neighbors=new Map<number,number[]>();
    const triangles:number[][]=[];
    for(let i=0;i<kept.length;i+=3){
      const v=kept[i]!;
      if(Math.abs(a.position.getX(v))>.105||Math.abs(a.position.getY(v)-.5)>.08||a.position.getZ(v)<.29)continue;
      const tri=kept.slice(i,i+3);
      triangles.push(tri);
      for(let j=0;j<3;j++){
        const start=tri[j]!,end=tri[(j+1)%3]!;
        neighbors.set(group[start]*normal.count+group[end],[start,end]);
      }
    }
    /** 相邻面必须给出完全相同的 UV，避免跨越正常的纹理分界。 */
    const matches=(i:number,j:number)=>uv.getX(i)===uv.getX(j)&&uv.getY(i)===uv.getY(j);
    for(const tri of triangles){
      const donors:number[]=[];
      for(let j=0;j<3;j++){
        const v=tri[j]!,g=group[v];
        if(Math.abs(a.position.getX(v))>.07||Math.abs(a.position.getY(v)-.5)>.04||a.position.getZ(v)<.33)break;
        const left=neighbors.get(g*normal.count+group[tri[(j+2)%3]!])?.[0];
        const right=neighbors.get(group[tri[(j+1)%3]!]*normal.count+g)?.[1];
        if(left===undefined||right===undefined||!matches(left,right)||matches(left,v))break;
        donors.push(left);
      }
      if(donors.length===3)tri.forEach((v,j)=>uv.setXY(v,uv.getX(donors[j]!),uv.getY(donors[j]!)));
    }
  }
  // 两束旧胡须与脸颊连成一体。仅把超出脸颊弧面的旧须收进嘴角，保留根部拓扑和原权重。
  for(let i=0;i<normal.count;i++){
    const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i);
    if(y<.40||y>.565||Math.abs(x)<.095||z<.275)continue;
    const limit=Math.max(.275,.423-.56*Math.abs(x));
    const blend=THREE.MathUtils.smoothstep(z-limit,0,.021)*THREE.MathUtils.smoothstep(Math.abs(x),.095,.148);
    if(blend>0)a.position.setXYZ(i,THREE.MathUtils.lerp(x,Math.sign(x)*.08,blend),
      THREE.MathUtils.lerp(y,.513,blend),THREE.MathUtils.lerp(z,.31,blend));
  }
  const v=new THREE.Vector3(),src=new THREE.Vector3();
  for(let i=0;i<normal.count;i++){
    const j=group[i]*3;
    v.fromArray(sums,j).normalize();
    src.fromBufferAttribute(normal,i);
    if(v.dot(src)<.48)continue;
    src.lerp(v,a.position.getY(i)>.38?.94:.67).normalize();
    normal.setXYZ(i,src.x,src.y,src.z);
  }
  mesh.geometry=geo;
  return ()=>{mesh.geometry=original;geo.dispose()};
}

/** 饰物与绒毛跟随源模型原来的蒙皮和局部动画，退出时只销毁本次生成的资源。 */
function attach(mesh:Skin,geo:THREE.BufferGeometry,material:THREE.MeshStandardMaterial,name:string){
  const overlay=new THREE.SkinnedMesh(geo,material);
  overlay.name=name;overlay.frustumCulled=false;
  overlay.bind(mesh.skeleton,mesh.bindMatrix);
  mesh.add(overlay);
  return ()=>{mesh.remove(overlay);geo.dispose();material.dispose()};
}

/** 只在头骨驱动的鬃区铺毛。按面积分层采样，纹理岛拆点不会让同一位置长出多束毛。 */
function scalpSampler(mesh:Skin){
  const {index,attributes:{position,normal,uv,skinIndex,skinWeight}}=mesh.geometry;
  const head=mesh.skeleton.bones.findIndex(b=>b.name==='head');
  if(!index||head<0)return;
  const eligible=new Uint8Array(position.count);
  for(let i=0;i<position.count;i++){
    // 额前发际线随两侧向后退，让侧鬓与头顶连成弧线。
    const x=position.getX(i);
    if(position.getY(i)>.951&&Math.abs(x)<.080&&position.getZ(i)<.041-6*x*x&&
       skinIndex.getX(i)===head&&skinWeight.getX(i)>.9999)eligible[i]=1;
  }
  const faces:number[]=[],ends:number[]=[];
  const triangle=new THREE.Triangle();
  let total=0,cursor=0;
  for(let k=0;k<index.count;k+=3){
    const a=index.getX(k);
    if(!eligible[a])continue;
    const b=index.getX(k+1),c=index.getX(k+2);
    if(!eligible[b]||!eligible[c])continue;
    triangle.setFromAttributeAndIndices(position,a,b,c);
    const area=triangle.getArea();
    if(area<=0)continue;
    total+=area;
    faces.push(k);
    ends.push(total);
  }
  if(!total)return;
  const tmp=new THREE.Vector3();
  /** 参数沿累积面积递增。用独立的低差异序列取面内重心坐标，保留其余部位的随机序列。 */
  return function sample(fraction:number,j:number,p:THREE.Vector3,n:THREE.Vector3,tex:THREE.Vector2){
    while(cursor<ends.length-1&&ends[cursor]<fraction*total)cursor++;
    const k=faces[cursor],a=index!.getX(k),b=index!.getX(k+1),c=index!.getX(k+2);
    const r=Math.sqrt(((j+1)*.754877666)%1),t=((j+1)*.569840296)%1;
    const u=1-r,v=r*(1-t),w=r*t;
    p.fromBufferAttribute(position,a).multiplyScalar(u).addScaledVector(tmp.fromBufferAttribute(position,b),v).addScaledVector(tmp.fromBufferAttribute(position,c),w);
    n.fromBufferAttribute(normal,a).multiplyScalar(u).addScaledVector(tmp.fromBufferAttribute(normal,b),v).addScaledVector(tmp.fromBufferAttribute(normal,c),w).normalize();
    tex.set(u*uv.getX(a)+v*uv.getX(b)+w*uv.getX(c),u*uv.getY(a)+v*uv.getY(b)+w*uv.getY(c));
    return a;
  };
}

// 鼻梁火焰纹与口鼻白毛共用绑定坐标，独立毛尖和底绒在转头时保持同色。
const catMarkings=`
  float creamPatch(vec3 p){
    float x=abs(p.x+.007),y=p.y;
    float fringe=.004*sin(328.*p.x+31.*y)+.003*sin(537.*p.x-85.*y);
    float blaze=1.-smoothstep(.019,.084,x+.022*sin(22.*y)+fringe);
    float pads=length(vec2((x-.086)/.152,(y-.531)/.078));
    float muzzle=1.-smoothstep(.62,1.24,pads+fringe*6.);
    float chin=(1.-smoothstep(.07,.172,x))*smoothstep(.393,.452,y)*(1.-smoothstep(.465,.51,y));
    float white=max(chin,max(muzzle,blaze*smoothstep(.495,.56,y)*(1.-smoothstep(.765,.817,y))));
    float eye=length(vec2((x-.139)/.082,(y-.632)/.056));
    float snout=length((p-vec3(-.007,.549,.365))*vec3(1.,1.34,.8));
    // 口裂、唇沟与鼻下中线保留原色，防止白毛覆盖闭口和说话时的阴影。
    float seam=abs(y-.508+.020*(sqrt(pow(x/.045,2.)+.012)-.062));
    float mouth=(1.-smoothstep(.001,.010,seam))*(1.-smoothstep(.038,.085,x));
    return white*(1.-.82*mouth)*smoothstep(.175,.266,p.z)*smoothstep(.85,1.2,eye)*smoothstep(.026,.047,snout);
  }
`;

/** 野猪原画是后梳硬鬃，猫耳内侧和脸颊是细短绒毛，分别按原网格局部区域种毛。 */
function fur(mesh:Skin,cat:boolean,compact:boolean){
  const a=mesh.geometry.attributes;
  // 只在保留下来的面上生成绒毛，避免已移除的旧须在脸侧留下悬空毛束。
  const visible=cat&&mesh.geometry.index?new Uint8Array(a.position.count):null;
  if(visible)for(const index of mesh.geometry.index!.array)visible[index]=1;
  const roots:number[][]=[[],[],[],[],[]];
  // 在模型绑定空间避开眼球、胡须、牙齿和耳朵缺口。拆分的 UV 边不影响常规分布。
  for(let i=0;i<a.position.count;i+=cat?1:3){
    if(visible&&!visible[i])continue;
    const y=a.position.getY(i),x=Math.abs(a.position.getX(i)),z=a.position.getZ(i);
    if(cat){
      if(y>.797&&x>.187&&z<.24)roots[0].push(i);
      else if(y>.451&&y<.579&&x>.093&&x<.269&&z>.225)roots[1].push(i);
      else if(y>.677&&y<.790&&x<.109&&z>.22)roots[2].push(i);
      else if(y>.455&&y<.497&&x<.120&&z>.212&&z<.334)roots[3].push(i);
    }else{
      if(y>.962&&x<.080&&z<.015)roots[0].push(i);
      // 牙根背后到鬓角的短鬃独立取样，避开眼窝和真正的牙面。
      else if(y>.714&&y<.847&&x>.128&&x<.218&&z>-.01&&z<.103)roots[4].push(i);
      else if(y>.625&&y<.800&&x>.184&&x<.295&&z<.137)roots[1].push(i);
      else if(y>.865&&y<.985&&x>.172&&z<.003)roots[2].push(i);
      else if(y>.585&&y<.667&&x<.187&&z>.044)roots[3].push(i);
    }
  }
  let seed=cat?153:975;
  /** 同一材质和姿势重新入场时保持毛流稳定。 */
  function random(){seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}
  const p=new THREE.Vector3(),n=new THREE.Vector3(),d=new THREE.Vector3(),w=new THREE.Vector3();
  const pos:number[]=[],uv:number[]=[],normals:number[]=[],index:number[]=[],joints:number[]=[],weights:number[]=[],colors:number[]=[];
  const scalp=cat?undefined:scalpSampler(mesh),tex=new THREE.Vector2();
  let cheekStart=0,maneEnd=0,jawStart=0;
  const density=cat?[790,700,180,170]:[870,1420,400,990,650];
  const lengths=cat?[.017,.013,.009,.011]:[.037,.024,.012,.018,.015];
  for(let k=0;k<roots.length;k++){
    if(k===1)maneEnd=pos.length/3;
    if(k===3)jawStart=pos.length/3;
    if(k===4)cheekStart=pos.length/3;
    const samples=roots[k];
    if(!samples.length)continue;
    const count=Math.round(density[k]*(compact?.48:1));
    for(let j=0;j<count;j++){
      const fraction=(j+random())/count;
      let i:number;
      if(k===0&&scalp)i=scalp(fraction,j,p,n,tex);
      else{
        i=samples[Math.floor(fraction*samples.length)];
        p.fromBufferAttribute(a.position,i);n.fromBufferAttribute(a.normal,i).normalize();
        tex.set(a.uv.getX(i),a.uv.getY(i));
      }
      const sign=Math.sign(p.x), angle=(random()-.5)*.42;
      // 同一撮鬃毛共享梳理方向，沿头顶从额前抬起，到后脑逐渐压低。
      const mane=!cat&&k===0;
      const wave=mane?Math.sin(171*p.x+21*p.z+1.3*Math.sin(53*p.z)):0;
      if(mane)d.set(.26+.22*wave+.52*angle,.38+.35*THREE.MathUtils.smoothstep(p.z,-.105,.01),-1);
      else if(k===0)d.set(.37*sign+angle,1,.11);
      if(k===1)d.set(.87*sign+angle,cat?-.21:-.53,-.43+angle);
      if(k===2)d.set(.46*sign+angle,.82,-.38);
      if(k===3)d.set(.34*sign+angle,-.85,-.18);
      if(k===4)d.set(.46*sign+angle,-.59+angle,-.91);
      // 鬃根从表皮伸出，毛尖保持背向，避免随破碎的头顶三角面法线向前翻。
      d.addScaledVector(n,(mane?-.24:-.79)*d.dot(n)).normalize();
      w.crossVectors(d,n).normalize();
      const length=lengths[k]*(.55+random()*.72)*(mane?1.64+.19*wave:1);
      const width=length*(.032+.037*random())*(mane?.67:1);
      const base=pos.length/3, tone=(cat?1:k===0?.61:k===4?1:.78)*(.67+.37*random());
      // 两段锥形毛束略微卷起，控制根部与尖端的高光差。
      for(const t of [0,.58,1])for (const side of [-1,1]){
        const lean=length*t, curl=length*(mane?-.047+.76*t-.54*t*t:-.053+.84*t-.42*t*t);
        const rootWidth=mane&&t===0?.38:1;
        const offset=(side*width*rootWidth*(1-.99*t)+angle*length*t*t);
        const sweep=mane?length*t*t:0;
        pos.push(p.x+d.x*lean+n.x*curl+w.x*offset+.16*sweep,p.y+d.y*lean+n.y*curl+w.y*offset-.21*sweep,p.z+d.z*lean+n.z*curl+w.z*offset-.3*sweep);
        normals.push(n.x+w.x*.16*side,n.y+w.y*.16*side,n.z+w.z*.16*side);
        uv.push(tex.x,tex.y);
        const shade=tone*(.86+.42*t);
        colors.push(shade,shade*(cat?1:.95),shade*(cat?.98:.87));
        for(let b=0;b<4;b++){joints.push(a.skinIndex.getComponent(i,b));weights.push(a.skinWeight.getComponent(i,b))}
      }
      for(const l of [base,base+2])index.push(l,l+1,l+2,l+2,l+1,l+3);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geo.setIndex(index);
  // 新鬃毛不能重采样原贴图的旧牙影，用顶点权重在同一批次内切换底色。
  if(!cat){
    // 负值标记头顶，正值标记脸颊。复用同一顶点通道和绘制批次。
    const region=new Int8Array(pos.length/3).fill(1,cheekStart);
    // 下颌硬鬃沿用底绒颜色，独立于脸颊与头顶。
    region.fill(2,jawStart,cheekStart);
    // 每对顶点对应根、中、尖三段。用现有通道插值自遮光，压住底部切边。
    for(let i=0;i<maneEnd;i+=6)region.set([-3,-3,-2,-2,-1,-1],i);
    geo.setAttribute('cheekBristle',new THREE.BufferAttribute(region,1));
  }
  const base=mesh.material;
  const mat=new THREE.MeshStandardMaterial({map:base.map,side:THREE.DoubleSide,vertexColors:true,roughness:.89});
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-guard-fur';
  mat.onBeforeCompile=(shader,renderer)=>{
    const fragment=shader.fragmentShader;
    // 耳朵、嘴角和鬃毛使用同一套实时面部形变参数，毛尖无需重复着色眼睛与嘴唇。
    base.onBeforeCompile(shader,renderer);
    shader.fragmentShader=fragment.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
      .replace('#include <opaque_fragment>',`
        float litFuzz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        outgoingLight+=vec3(.056,.026,.011)*litFuzz+.10*diffuseColor.rgb;
        ${cat?'':`
        // 硬鬃背光面采用柔和的高光压缩，防止双面薄片正对顶灯时变成白色。
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        vec3 darkMane=outgoingLight*vec3(.75,.65,.59)/(1.+2.65*peak);
        darkMane*=.21+.79*smoothstep(-3.,-1.35,warmGuard);
        outgoingLight=mix(outgoingLight,darkMane,clamp(-warmGuard,0.,1.));`}
        #include <opaque_fragment>`);
    if(cat){
      // 毛尖仍接受场景光照，向根部逐渐恢复原纹理的深浅。
      shader.fragmentShader=catMarkings+'varying vec3 furRest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float milk=creamPatch(furRest);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.58,.36),.38*milk);
      `);
    }else{
      shader.vertexShader='attribute float cheekBristle; varying float warmGuard;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwarmGuard=cheekBristle;');
      shader.fragmentShader='varying float warmGuard;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        // 保留原贴图的深浅，压低纹理岛亮边在鬃毛上复制出的白色条带。
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.112,.063),max(0.,1.-abs(warmGuard-1.)));
        diffuseColor.rgb+=vec3(.054,.026,.013)*max(0.,warmGuard-1.);
        vec3 guardBase=vec3(.103,.047,.027)+.28*min(diffuseColor.rgb,vec3(.235,.138,.086));
        diffuseColor.rgb=mix(diffuseColor.rgb,guardBase,clamp(-warmGuard,0.,1.));`);
    }
  };
  return attach(mesh,geo,mat,cat?'CatEarDown':'BoarGuardMane');
}

/** 在米拉原披肩下缘采样，滚边与流苏根部共用对应布面的蒙皮。 */
function mountShawl(mesh:Skin,compact:boolean){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const knots=[[-.315,.232,.201],[-.25,.239,.22],[-.17,.259,.272],[-.09,.259,.306],
    [-.02,.251,.318],[.056,.278,.295],[.118,.292,.267],[.181,.268,.232],[.25,.228,.207],[.318,.21,.184]];
  const seam=new THREE.CatmullRomCurve3(knots.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const count=compact?36:54,points=seam.getPoints(count);
  const index=mesh.geometry.index;
  if(!index)return ()=>{};
  // 在绑定空间沿深度轴投射到衣料三角面，取交点的重心权重，避免肩缝处跳到袖子上。
  const samples=points.map(()=>({z:-Infinity,bones:[] as number[],weights:[] as number[]}));
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const x=position.getX(a),y=position.getY(a);
    if(y<.13||y>.38||position.getZ(a)<.105)continue;
    const bx=position.getX(b)-x,by=position.getY(b)-y,cx=position.getX(c)-x,cy=position.getY(c)-y;
    const det=bx*cy-by*cx;
    if(Math.abs(det)<1e-10)continue;
    const left=Math.min(x,x+bx,x+cx),right=Math.max(x,x+bx,x+cx);
    for(let j=0;j<=count;j++){
      const p=points[j]!,sample=samples[j]!;
      if(p.x<left||p.x>right)continue;
      const u=((p.x-x)*cy-(p.y-y)*cx)/det,v=((p.y-y)*bx-(p.x-x)*by)/det;
      if(u<0||v<0||u+v>1)continue;
      const z=position.getZ(a)*(1-u-v)+position.getZ(b)*u+position.getZ(c)*v;
      if(z<=sample.z||z<.1)continue;
      const mix=new Map<number,number>();
      for(const [vertex,w] of [[a,1-u-v],[b,u],[c,v]]){
        for(let k=0;k<4;k++){
          const id=skinIndex.getComponent(vertex,k);
          mix.set(id,(mix.get(id)??0)+w*skinWeight.getComponent(vertex,k));
        }
      }
      const pairs=[...mix].sort((a,b)=>b[1]-a[1]).slice(0,4);
      const total=pairs.reduce((sum,pair)=>sum+pair[1],0);
      sample.z=z;sample.bones=pairs.map(pair=>pair[0]);sample.weights=pairs.map(pair=>pair[1]/total);
    }
  }
  if(samples.some(s=>!Number.isFinite(s.z)))return ()=>{};
  for(let j=0;j<=count;j++)points[j]!.z=samples[j]!.z+.005;
  const xyz:number[]=[],rgb:number[]=[],joints:number[]=[],blend:number[]=[],faces:number[]=[];
  /** 每个截面沿用一个挂点，松散纱线末端向下自然收尖。 */
  function thread(path:THREE.Vector3[],radius:number,color:number,hook?:number){
    const dye=new THREE.Color(color),start=xyz.length/3;
    const curve=new THREE.CatmullRomCurve3(path),steps=path.length-1;
    const frame=curve.computeFrenetFrames(steps,false);
    const sides=hook===undefined?7:4;
    for(let j=0;j<=steps;j++){
      const t=j/steps,src=samples[hook??j]!;
      const width=radius*(hook===undefined?1:1-.91*t*t);
      for(let k=0;k<sides;k++){
        const a=2*Math.PI*k/sides;
        const v=path[j]!.clone().addScaledVector(frame.normals[j]!,width*Math.cos(a)).addScaledVector(frame.binormals[j]!,width*Math.sin(a));
        xyz.push(v.x,v.y,v.z);
        const light=.82+.18*Math.cos(2*a+6*t);
        rgb.push(dye.r*light,dye.g*light,dye.b*light);
        for(let c=0;c<4;c++){joints.push(src.bones[c]??0);blend.push(src.weights[c]??0)}
        if(j===0)continue;
        const n=start+j*sides+k,m=start+j*sides+(k+1)%sides;
        faces.push(n-sides,m-sides,n,n,m-sides,m);
      }
    }
  }
  thread(points,.006,0x77351e);
  thread(points.map(p=>p.clone().add(new THREE.Vector3(0,.005,.003))),.0021,0xc17941);
  // 流苏用确定性的相位错开长度和分叉，触屏端减少次级散丝。
  for(let j=1;j<count;j++){
    const p=points[j]!,s=Math.sin(j*8.19),length=.017+.012*(1+s);
    for(let k=0;k<(compact?1:2);k++){
      const dx=.008*Math.sin(j*3.8)+k*.006;
      thread([p,p.clone().add(new THREE.Vector3(dx*.3,-.009,.005)),
        p.clone().add(new THREE.Vector3(dx,-length*.69,.009)),
        p.clone().add(new THREE.Vector3(dx+.004*s,-length*(1-.18*k),.012))],
        k?.0017:.0036,k?0xe49b50:j%3?0xac4a25:0x77321d,j);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(blend,4));
  geo.setIndex(faces);geo.computeVertexNormals();
  return attach(mesh,geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide}),'MiraShawlFringe');
}

/** 铜钱、月牙与背带扣以各自表面的重心权重连接。略微凸起的边缘在侧光下保留金属质感。 */
function ornaments(mesh:Skin,cat:boolean,seated:boolean){
  const pieces:THREE.BufferGeometry[]=[],indices:number[]=[],weights:number[]=[];
  /** 每个饰件以中心绑定一组权重，受力时仍保持硬质形状。 */
  function append(g:THREE.BufferGeometry,joints:number[],blend:number[]){
    for(let j=0;j<g.attributes.position.count;j++){indices.push(...joints);weights.push(...blend)}
    pieces.push(g);
  }
  if(cat){
    // 贴着原月牙轮廓重建一枚薄浮雕，保留内侧开口和后面的围裙。
    const moon=new THREE.Shape();
    moon.moveTo(-.021,.058);moon.bezierCurveTo(.055,.064,.064,-.051,-.021,-.057);
    moon.bezierCurveTo(.015,-.021,.018,.018,-.021,.058);
    const pendant=new THREE.ExtrudeGeometry(moon,{depth:.005,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2,curveSegments:14});
    append(pendant.translate(-.041,-.109,.450),[0,1,7,9],[.295,.247,.210,.248]);
    // 站姿右手轻压腰包，故最右边的吊坠分开取样。
    const pendants=[
      [-.184,-.018,.4003,.044,seated?.3372:.2617,seated?.6628:.7383,0,0],
      [-.110,-.055,.3883,.031,.329,.381,.033,.257],
      [.046,-.072,.4009,.026,.316,.290,.221,.173],
      [.164,-.070,.4109,.060,seated?.3604:.2768,seated?.3347:.2469,.3049,seated?0:.1714],
    ];
    for(const [x,y,z,r,...blend] of pendants){
      const bones=[0,1,7,x>.1?4:9];
      const tilt=y>-.06?-.44:-.10;
      append(new THREE.TorusGeometry(r,.0033,5,24).rotateX(tilt).translate(x,y,z+.014),bones,blend);
      if(x<.1){
        append(new THREE.SphereGeometry(r*.97,20,12).scale(1,1,.22).rotateX(tilt).translate(x,y,z+.011),bones,blend);
        append(new THREE.TorusGeometry(r*.72,.0015,4,22).rotateX(tilt).translate(x,y,z+.018),bones,blend);
      }
    }
  }else{
    for(const [x,y,z] of [[-.259,.450,.1286],[.246,.444,.1308]]){
      const hip=[1,0,0,0];
      append(new THREE.TorusGeometry(.020,.0038,6,24).rotateX(-.45).translate(x,y,z+.005),hip,hip);
      append(new THREE.SphereGeometry(.009,12,8).scale(1,1,.68).translate(x,y,z+.009),hip,hip);
      append(new THREE.TorusGeometry(.024,.004,6,24).scale(1,.69,1).rotateX(-.36).translate(x,y+.030,z-.006),hip,hip);
    }
  }
  // 月牙浮雕是展开的三角形，统一索引后与圆扣合成一次绘制。
  for(const part of pieces)if(!part.index)part.setIndex(Array.from({length:part.attributes.position.count},(_,i)=>i));
  const g=mergeGeometries(pieces);
  pieces.forEach(p=>p.dispose());
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const mat=new THREE.MeshStandardMaterial({color:cat?0xba8241:0x95623a,roughness:.39,metalness:.57,emissive:0x291404});
  return attach(mesh,g,mat,cat?'MiraBeltCharms':'ButcherApronStuds');
}

// 每个座位独立持有握力，换座或卸载后不保留旧模型。
const supportCurls=new WeakMap<THREE.Object3D,{value:number}>();

/** 使用托牌逆向运动学的同一权重，让爪尖先松开再随手臂收回。 */
export function setSupportCurl(model:THREE.Object3D,weight:number){
  const curl=supportCurls.get(model);
  if(curl)curl.value=weight;
}

/** 绒面、帆布和磨旧皮革按不同方向采样，经多级过滤避开移动端的高频闪烁。 */
function surface(mesh:Skin,cat:boolean,curl?:{value:number}){
  const original=mesh.material, local=original.clone();
  // 用同一模型的斜向绑定坐标展开眉骨、鼻梁和颊毛，保留鼻盘与獠牙的原 UV。
  const ready={value:0};
  const orbit=cat?null:new THREE.TextureLoader().load(asset('chars/boar-orbit.webp'),()=>{ready.value=1});
  if(orbit){orbit.colorSpace=THREE.SRGBColorSpace;orbit.flipY=false}
  // 原法线贴图含有压缩时留下的硬边，软组织采用更低的扰动强度。
  local.normalScale.multiplyScalar(cat?.24:.52);
  const data=new Uint8Array(128*128);
  let seed=57931;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=seed>>>24;
  }
  const texture=new THREE.DataTexture(data,128,128,THREE.RedFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
  local.customProgramCacheKey=()=>original.customProgramCacheKey()+'-fur-weave-'+Number(cat);
  local.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    shader.uniforms.hideDetail={value:texture};
    if(orbit){
      shader.uniforms.boarOrbit={value:orbit};
      shader.uniforms.orbitReady=ready;
      shader.fragmentShader='uniform sampler2D boarOrbit; uniform float orbitReady;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 plane=vec2(furRest.x,furRest.y-.34*furRest.z);
        vec2 chart=(plane-vec2(-.16,.94))/vec2(.32,-.18);
        vec2 fade=smoothstep(vec2(.035,.06),vec2(.17,.24),min(chart,1.-chart));
        float coverage=fade.x*fade.y*orbitReady*smoothstep(.021,.065,furRest.z);
        vec2 dx=dFdx(chart),dy=dFdy(chart);
        if(coverage>0.)diffuseColor.rgb=mix(diffuseColor.rgb,textureGrad(boarOrbit,chart,dx,dy).rgb*diffuse,coverage);
      `);
    }
    shader.vertexShader='varying vec3 furRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfurRest=position;');
    if(curl){
      shader.uniforms.miraCurl=curl;
      // 仅绕托牌爪的趾根旋转，腕带和另一只持牌爪保持原位。
      shader.vertexShader='uniform float miraCurl;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
        float toeWeight=smoothstep(.474,.531,position.x)*(1.-smoothstep(-.111,-.038,position.y));
        float toeArc=-miraCurl*toeWeight*(.38+.13*smoothstep(.138,.237,position.z));
        vec2 toeBase=vec2(.522,-.066);
        transformed.xy=toeBase+mat2(cos(toeArc),sin(toeArc),-sin(toeArc),cos(toeArc))*(transformed.xy-toeBase);
        #include <skinning_vertex>
      `);
    }
    shader.fragmentShader=(cat?catMarkings:'')+'varying vec3 furRest; uniform sampler2D hideDetail;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 hq=vec3(abs(furRest.x),furRest.yz);
        vec2 textileUV=furRest.xy+vec2(.49,.22)*furRest.z;
        vec2 furUV=vec2(hq.x+.45*hq.z+.52*hq.y,hq.y-.41*hq.z);
        float guard=texture2D(hideDetail,furUV*vec2(4.4,.52)).r-.5;
        float stitch=texture2D(hideDetail,textileUV*3.3).r-.5;
        `+(cat?`
          float softPelt=smoothstep(.407,.497,hq.y)*(1.-smoothstep(.765,.83,hq.y))*
            (1.-smoothstep(.225,.315,hq.x))*smoothstep(.162,.269,hq.z);
          // 侧脸底图烘焙了旧的白须，按绑定坐标柔化高频亮线，独立须丝仍用原蒙皮。
          #ifdef USE_MAP
          float cheekFur=smoothstep(.115,.179,hq.x)*(1.-smoothstep(.244,.287,hq.x))*
            smoothstep(.426,.47,hq.y)*(1.-smoothstep(.528,.568,hq.y))*smoothstep(.079,.16,hq.z);
          vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
          if(cheekFur>.001){
            vec3 coatMean=textureGrad(map,vMapUv,du*10.,dv*10.).rgb*diffuse;
            diffuseColor.rgb-=max(vec3(0.),diffuseColor.rgb-coatMean)*(.88*cheekFur);
          }
          #endif
          float hood=smoothstep(.348,.49,hq.y)*(1.-softPelt)*(1.-smoothstep(.818,.965,hq.y));
          float clothMask=max(hood,1.-smoothstep(.286,.414,hq.y));
          float nose=1.-smoothstep(.021,.045,length((furRest-vec3(-.007,.549,.365))*vec3(1.,1.37,.78)));
          diffuseColor.rgb*=1.+.25*guard*softPelt+.20*stitch*clothMask;
          // 鼻头保留原有的鼻孔深度，暖粉色只落在受光的鼻革上。
          float milk=creamPatch(furRest);
          float originalTone=dot(diffuseColor.rgb,vec3(.28,.58,.14));
          float hairTone=smoothstep(.013,.21,originalTone);
          vec3 cream=vec3(.86,.68,.46)*(.45+.55*hairTone+.18*guard);
          diffuseColor.rgb=mix(diffuseColor.rgb,cream,.57*milk*smoothstep(.006,.058,originalTone));
          // 兜帽的赭黄色保留旧布褶皱与耳侧遮光，避开耳内皮肤和眼窝。
          float canvas=smoothstep(.45,.74,hq.y)*(1.-smoothstep(.84,.92,hq.y))*
            smoothstep(.095,.205,hq.z)*smoothstep(.22,.30,hq.x+.93*max(0.,hq.y-.565));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.382,.081)*(.22+.78*hairTone+.13*stitch),canvas*.54);
          // 暖赭色披肩避开围裙和浅色袖口，沿用服装原有斜纹。
          float shawl=smoothstep(.215,.28,hq.y)*(1.-smoothstep(.363,.411,hq.y))
            *(1.-smoothstep(.26,.345,hq.x))*smoothstep(.124,.205,hq.z)
            *(1.-smoothstep(.44,.67,diffuseColor.g/max(.002,diffuseColor.r)));
          vec3 rust=vec3(.54,.155,.048)*(.32+.68*hairTone+.13*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,rust,.51*shawl);
          // 以展开臂轴定位袖口，随抬腕弯曲，避开披肩、腰带和裙摆。
          float armRun=.60*hq.x-.80*hq.y;
          float sleeveArea=smoothstep(.262,.332,hq.x)*smoothstep(-.025,.056,hq.y)
            *(1.-smoothstep(.192,.243,hq.y))*(1.-smoothstep(.148,.177,armRun));
          vec3 linen=vec3(.72,.535,.351)*(.62+.38*hairTone+.18*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,linen,.84*sleeveArea);
          // 酒红皮革包腕沿前臂斜绕，按屏幕像素足迹柔化边缘与两道压线。
          float cuffPixel=clamp(fwidth(armRun),.001,.012);
          float cuffDist=abs(armRun-.250);
          float cuffArea=smoothstep(.375,.435,hq.x)*(1.-smoothstep(.061-cuffPixel,.061+cuffPixel,cuffDist));
          float piping=1.-smoothstep(.001,.003+cuffPixel,abs(cuffDist-.050));
          vec3 cuffLeather=mix(vec3(.225,.066,.024)*(.66+.34*hairTone+.22*stitch),vec3(.63,.325,.109),piping*.83);
          // 皮条交叠处的窄暗缝与磨亮的折边随腕部旋转，远景滤去细缝。
          float overlap=armRun-.247+.18*(hq.z-.14);
          float foldFade=1.-smoothstep(.005,.021,cuffPixel);
          cuffLeather*=1.-.48*foldFade*(1.-smoothstep(.001,.006+cuffPixel,abs(overlap)));
          cuffLeather+=vec3(.083,.03,.008)*foldFade*(1.-smoothstep(.002,.008+cuffPixel,abs(overlap-.008)));
          diffuseColor.rgb=mix(diffuseColor.rgb,cuffLeather,.91*cuffArea);
          // 爪背的短毛从腕部深棕向趾尖的奶白过渡，保留趾缝遮光。
          float pawArea=smoothstep(.48,.53,hq.x)*smoothstep(.302,.317,armRun);
          float toeCream=smoothstep(.371,.446,armRun+.013*guard);
          vec3 pawFur=mix(vec3(.29,.113,.044),vec3(.83,.63,.42),toeCream);
          diffuseColor.rgb=mix(diffuseColor.rgb,pawFur*(.48+.52*hairTone+.28*guard),.79*pawArea);
          float noseLight=smoothstep(.025,.21,dot(diffuseColor.rgb,vec3(.30,.59,.11)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.211,.156),nose*.34*noseLight);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,1.05,.98),hood);
        `:`
          float nose=(1.-smoothstep(.075,.115,length((furRest-vec3(0.,.777,.260))*vec3(.86,1.2,.74))))*smoothstep(.169,.215,hq.z);
          float tusk=(1.-smoothstep(.031,.057,length((hq-vec3(.148,.774,.169))*vec3(1.,.61,.94))))*
            smoothstep(.082,.131,hq.z);
          float softPelt=smoothstep(.514,.629,hq.y)*(1.-nose)*(1.-tusk);
          float clothMask=1.-smoothstep(.39,.54,hq.y);
          float apron=clothMask*(1.-smoothstep(.25,.354,hq.x))*smoothstep(.06,.126,hq.z);
          diffuseColor.rgb*=1.+.34*guard*softPelt+.30*stitch*clothMask+.15*stitch*nose;
          // 原贴图把牙齿的亮边也烘进两侧颊毛。按绑定坐标重建这一小块底绒的方向与明暗。
          vec3 cheekUV=(hq-vec3(.156,.79,.049))/vec3(.066,.084,.076);
          float beardRoot=1.-smoothstep(.34,1.18,dot(cheekUV,cheekUV));
          float cheekGrain=texture2D(hideDetail,vec2(hq.y-.58*hq.z,hq.z)*vec2(5.4,.72)).r-.5;
          vec3 undercoat=vec3(.21,.089,.044)*(.93+.52*cheekGrain+.17*guard);
          diffuseColor.rgb=mix(diffuseColor.rgb,undercoat,.91*beardRoot);
          // 牙釉保留原有磨痕和裂纹，鼻盘降低红色饱和度，鼻孔仍由原贴图控制。
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.56,.36),.24*tusk);
          // 原贴图在鼻梁和鼻盘交界烘入锯齿亮带。沿弧形鼻背从短毛过渡到皮肤，避开两旁獠牙。
          float bridgeDepth=hq.z+.43*hq.x;
          // 鼻翼的接缝向后弯，沿横向加宽后沿，保留鼻翼底部的暗褶和獠牙根部。
          float wing=smoothstep(.056,.094,hq.x);
          float bridge=smoothstep(.187-.026*wing,.224-.016*wing,bridgeDepth)*(1.-smoothstep(.253,.288,bridgeDepth))
            *smoothstep(.794,.843,hq.y+.58*hq.x)*(1.-smoothstep(.099,.114,hq.x))*(1.-tusk);
          vec3 hide=mix(vec3(.24,.096,.062),vec3(.25,.113,.098),smoothstep(.207,.27,bridgeDepth));
          // 用鼻翼曲面位置恢复暗褶，避免从带锯齿的原图亮度反推遮罩。
          hide*=1.-.59*wing*(1.-smoothstep(.154,.211,hq.z));
          diffuseColor.rgb=mix(diffuseColor.rgb,hide*(1.+.12*stitch+.09*guard),bridge);
          // 两级鼻背截面交界处带有烘焙亮边，沿弧顶恢复短毛底色，保留鼻盘正面的皮肤纹理。
          float ridgeHeight=hq.y+.32*hq.x;
          float ridge=smoothstep(.797,.842,ridgeHeight)*(1.-smoothstep(.898,.922,ridgeHeight))
            *smoothstep(.113,.176,hq.z)*(1.-smoothstep(.079,.112,hq.x));
          vec3 nap=vec3(.226,.094,.051)*(1.+.17*guard+.12*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,nap,.68*ridge);
          // 沿下颌弧线恢复被贴图暗影压黑的底绒，口缝与獠牙根部不染色。
          float jawCoat=smoothstep(.527,.604,hq.y)*(1.-smoothstep(.673,.704,hq.y))
            *smoothstep(.016,.108,hq.z)*(1.-smoothstep(.175,.227,hq.x))*(1.-tusk);
          diffuseColor.rgb+=vec3(.048,.024,.012)*jawCoat*(1.+.52*guard+.31*cheekGrain);
          float snoutLuma=dot(diffuseColor.rgb,vec3(.30,.59,.11));
          diffuseColor.rgb=mix(diffuseColor.rgb,snoutLuma*vec3(1.68,1.08,.88),nose*.61);
          // 近景鼻盘的凹孔和牙釉的纵纹随绑定表面运动。背光鼻孔不接受湿亮高光。
          float leather=nose*smoothstep(.008,.06,snoutLuma);
          // 从椭圆鼻盘中心展开，前端保持原比例，侧翼按深度逐渐展开，防止掠射角拉成长线。
          vec3 bulb=furRest-vec3(0.,.771,.224);
          vec2 poreUV=bulb.xy*vec2(2.12,2.28)/(.55+7.2*max(bulb.z,0.));
          // 投影在鼻翼翻折处接近一条线时淡掉凹孔，保留原皮纹。
          vec2 poreX=dFdx(poreUV),poreY=dFdy(poreUV);
          float coverageRatio=2.*abs(poreX.x*poreY.y-poreX.y*poreY.x)/max(1.e-10,dot(poreX,poreX)+dot(poreY,poreY));
          float pore=texture2D(hideDetail,poreUV).r;
          float pits=smoothstep(.25,.72,coverageRatio)*smoothstep(.52,.92,pore)*(1.-smoothstep(.34,.91,128.*length(fwidth(poreUV))));
          vec2 ivoryUV=vec2(hq.x+.54*hq.z-.21*hq.y,hq.y+.26*hq.z);
          float ivory=texture2D(hideDetail,ivoryUV*vec2(2.65,.39)).r-.5;
          float enamel=tusk*smoothstep(.038,.16,snoutLuma);
          diffuseColor.rgb*=1.-.25*pits*leather+.19*ivory*enamel;
          // 按肩扣和围裙顶边的绑定坐标走线，衣料随胸腹呼吸，远景淡出细针脚。
          float bibX=furRest.x+.006;
          float edgeDist=.441+.32*bibX*bibX-hq.y;
          float bib=apron*(1.-smoothstep(.204,.233,abs(bibX)))*smoothstep(.035,.09,hq.y);
          float strapX=abs(bibX)-(.253+.077*(hq.y-.46));
          float strap=smoothstep(.493,.523,hq.y)*(1.-smoothstep(.627,.690,hq.y))*
            (1.-smoothstep(.027,.041,abs(strapX)))*smoothstep(.014,.063,hq.z);
          vec2 seams=vec2(bibX,hq.y)*72.;
          vec2 scaleAA=1.-smoothstep(vec2(.18),vec2(.58),fwidth(seams));
          vec2 thread=1.-smoothstep(vec2(.23),vec2(.38),abs(fract(seams)-.5));
          float hem=bib*(1.-smoothstep(.001,.0036,abs(edgeDist-.009)));
          float border=strap*(1.-smoothstep(.001,.003,abs(abs(strapX)-.023)));
          float wax=hem*thread.x*scaleAA.x+border*thread.y*scaleAA.y;
          float grain=texture2D(hideDetail,textileUV*1.21).r-.5;
          // 针脚下方压痕与边缘反光分开处理，斜视时不保留一条发亮的虚线。
          float piping=bib*(1.-smoothstep(.001,.005,abs(edgeDist-.004)));
          float crease=bib*(1.-smoothstep(.001,.007,abs(edgeDist-.016)));
          diffuseColor.rgb*=1.+.36*grain*apron+.34*stitch*strap+.20*piping-.24*crease-.21*border;
          diffuseColor.rgb+=vec3(.119,.072,.032)*wax*(.79+.42*grain);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.079,.035)*(.7+stitch*.4),apron*.09);
        `))
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.86+.08*stitch,.68*clothMask);
        ${cat?'':`roughnessFactor=mix(roughnessFactor,.59+.14*stitch,strap);
        roughnessFactor=mix(roughnessFactor,.71,clamp(wax,0.,1.));`}
        roughnessFactor=mix(roughnessFactor,.49,nose);
        ${cat?'':`roughnessFactor=mix(roughnessFactor,.385+.19*pits,leather);
        // 鼻梁干燥，湿润反光集中在鼻盘前端。
        roughnessFactor=mix(roughnessFactor,.61,bridge);
        // 鼻背短毛比湿润鼻盘更散光。
        roughnessFactor=mix(roughnessFactor,.84,ridge);
        roughnessFactor=mix(roughnessFactor,.39+.16*ivory,enamel);`}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${cat?'':`
          // 用屏幕空间高度差扰动视空间法线，按像素足迹消除远处的闪烁。
          float relief=-.00024*leather*pits+.00018*enamel*ivory;
          vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);
          vec3 axisX=cross(py,normal),axisY=cross(normal,px);
          float area=dot(px,axisX);
          vec3 slope=axisX*dFdx(relief)+axisY*dFdy(relief);
          normal=normalize(normal-sign(area)*slope/max(abs(area),1.e-9));`}`)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=.10*softPelt*diffuseColor.rgb;
        ${cat?`
          // 下颌和兜帽内侧保留暖色环境反射，近景逆光下仍能分出白毛。
          outgoingLight+=diffuseColor.rgb*(.12*milk+.13*canvas);
        `:`
          // 头顶密鬃遮住皮肤的直射光，按植毛区渐隐，耳缘和前额仍接受原有照明。
          float scalp=smoothstep(.944,.978,hq.y)*(1.-smoothstep(.055,.092,hq.x))*
            (1.-smoothstep(.004,.038,hq.z));
          outgoingLight*=1.-scalp*(.68-.15*guard);
          // 桌布反射只落在下颌和鼻盘，阴影里仍能分辨下唇与短鬃的边界。
          float chin=smoothstep(.54,.64,hq.y)*(1.-smoothstep(.695,.743,hq.y))
             *smoothstep(.08,.176,hq.z)*(1.-smoothstep(.11,.208,hq.x));
          outgoingLight+=diffuseColor.rgb*(vec3(.21,.25,.28)*nose+vec3(.31,.34,.36)*chin);
        `}
        #include <opaque_fragment>`);
  };
  mesh.material=local;
  return ()=>{mesh.material=original;orbit?.dispose();texture.dispose();local.dispose()};
}

/** 沿原来每根猫须的走向逐渐展开末梢，不挪动须根，保留模型自身的蒙皮和材质。 */
function fanWhiskers(model:THREE.Object3D){
  const mesh=model.getObjectByName('reference-whiskers') as THREE.Mesh|undefined;
  const source=mesh?.geometry;
  if(!mesh||!source)return;
  const local=source.clone(),p=local.getAttribute('position');
  // 按连通的三角面识别每根须，同一截面共享弯曲量，避免将须管拉扁。
  const indices=local.index;
  if(!indices){local.dispose();return}
  const groups=Array.from({length:p.count},(_,i)=>i);
  /** 压缩路径，找到整根须的代表顶点。 */
  function root(i:number):number{
    while(groups[i]!==i){groups[i]=groups[groups[i]];i=groups[i]}
    return i;
  }
  for(let i=0;i<indices.count;i+=3){
    const first=root(indices.getX(i));
    groups[root(indices.getX(i+1))]=first;
    groups[root(indices.getX(i+2))]=first;
  }
  const bounds=new Map<number,THREE.Box3>(),point=new THREE.Vector3();
  // 自动适配站姿和坐姿两种网格的须长。
  for(let i=0;i<p.count;i++){
    const id=root(i);
    if(!bounds.has(id))bounds.set(id,new THREE.Box3());
    bounds.get(id)!.expandByPoint(point.fromBufferAttribute(p,i));
  }
  for(let i=0;i<p.count;i++){
    const id=root(i),box=bounds.get(id)!;
    const x=p.getX(i),y=p.getY(i),side=Math.sign(x);
    const span=box.max.x-box.min.x;
    if(span<.035)continue;
    const t=THREE.MathUtils.clamp((side>0?x-box.min.x:box.max.x-x)/span,0,1);
    // 须根嵌进颊毛，末端按每根须的生长方向轻微错开。
    const roll=Math.sin(id*2.39),bend=Math.cos(id*4.13);
    const spread=THREE.MathUtils.clamp((box.max.y-.116)/.049,-1,1);
    const lift=(.019*spread-.009+.009*roll)*t*t+.006*bend*Math.sin(Math.PI*t);
    p.setXYZ(i,x+side*(.027+.014*bend)*t*t,y+lift,p.getZ(i)+.009*t-.009*(1-t)**3);
  }
  local.computeVertexNormals();
  local.computeBoundingBox();
  local.computeBoundingSphere();
  mesh.geometry=local;
  return ()=>{mesh.geometry=source;local.dispose()};
}

/** 角色独立挂载，无共享缓存污染，先撤下配饰，再归还原蒙皮和材质。 */
export function mountFurRebuild(model:THREE.Object3D,species:Species,seated:boolean):()=>void {
  let mesh:Skin|undefined;
  model.traverse(node=>{
    const m=node as Skin;
    if(m.isSkinnedMesh&&m.material.name===species+'-reference-surface')mesh=m;
  });
  if(!mesh)return ()=>{};
  const cat=species==='cat';
  const image=mesh.material.map?.image as {width?:number}|undefined;
  const compact=(image?.width??1024)<=768;
  const cleanup=cat?silkNormals(mesh):insetBoarSeams(mesh);
  const restoreWhiskers=cat?fanWhiskers(model):undefined;
  const shawl=cat?mountShawl(mesh,compact):undefined;
  const curl=cat&&seated?{value:0}:undefined;
  if(curl)supportCurls.set(model,curl);
  const restore=surface(mesh,cat,curl),detach=fur(mesh,cat,compact),remove=ornaments(mesh,cat,seated);
  return ()=>{supportCurls.delete(model);shawl?.();remove();detach();restore();restoreWhiskers?.();cleanup?.()};
}
