import {smoothFaceNormals} from './faceNormals';
import {mageArch,mageFrown} from './facialMuscles';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Surface = THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
// 材质编译顺序不固定，所有通道都通过稳定的 uniform 容器共享。
function mageSignals(){
  return {articulation:{value:new THREE.Vector3()},strandLift:{value:new THREE.Vector2()},
    faceBeat:{value:new THREE.Vector4()},expression:{value:new THREE.Vector3()},
    lipShape:{value:new THREE.Vector2()},eyeA:{value:new THREE.Vector3(-.0371,.7565,.0983)},
    eyeB:{value:new THREE.Vector3(.028,.7565,.107)}};
}
type Guide = [number,number,number[]];

// 按原图须流和两套模型实测的绑定空间记录毫米坐标。宽度、颜色和拐点逐束独立。
const locks:Guide[]=[
  // 上唇中间留缝，顺着两边不对称的笑弧卷到颊侧。
  [5,0x94806a,[-3,692,136,-16,695,142,-33,699,136,-45,696,129,-54,688,118,-56,671,114]],
  [6,0xba9f81,[-5,688,133,-14,690,137,-30,693,138,-45,692,128,-55,681,119,-62,657,113]],
  [4,0x8c745e,[-6,684,128,-25,689,133,-42,687,128,-50,675,118,-55,663,114]],
  [5,0xb79a77,[0,691,135,12,693,136,25,701,125,40,710,122,52,706,122,64,692,115,69,670,114]],
  [6,0xcab394,[3,687,133,14,691,132,32,702,127,45,706,125,55,701,123,64,684,119,77,650,108]],
  [4,0x947457,[9,685,126,25,696,124,40,702,122,52,697,121,59,680,119,60,664,111]],
  // 下颌须分为明暗相间的长卷，头部与胸骨之间沿原蒙皮曲线逐步交接。
  [10,0x89725a,[-38,677,109,-50,646,114,-57,617,124,-46,590,151,-29,565,154,-28,543,147,-22,512,143,-6,484,156]],
  [8,0xaf9374,[-48,676,113,-68,644,111,-65,620,108,-53,596,125,-34,576,152,-36,549,157,-22,511,145,-1,481,154]],
  [9,0xc7a786,[-22,668,123,-31,637,140,-39,611,147,-32,587,150,-22,571,150,-28,545,157,-15,515,158,0,483,160]],
  [8,0xa8896a,[-13,661,126,-18,641,148,-34,618,149,-31,600,151,-15,579,148,-20,553,147,-6,520,165,2,486,166]],
  [11,0xdfc7a6,[1,658,132,-5,635,150,-17,611,155,-15,593,153,0,569,154,-8,537,168,1,510,169,6,481,166]],
  [10,0xd0b391,[9,662,123,16,642,141,6,615,152,2,600,148,14,572,159,7,543,170,12,515,171,9,483,169]],
  [9,0xb59677,[18,667,122,29,644,139,25,621,146,16,595,149,27,562,158,18,530,170,24,502,165,13,484,160]],
  [9,0xcbb090,[38,683,113,44,656,133,41,616,145,34,592,149,43,561,154,28,524,152,30,510,149,15,484,155]],
  [8,0x947353,[55,675,109,65,642,118,63,617,118,48,584,144,51,556,150,40,531,151,23,511,154,20,489,148]],
  [6,0x997b5e,[-60,673,108,-77,646,109,-73,618,114,-59,590,120,-54,577,131,-49,555,128,-51,535,119]],
  [6,0xbb9776,[68,671,104,78,642,110,75,619,112,63,602,125,64,575,120,51,552,139,44,533,128]],
  // 束环下露出自然散开的末梢。
  [7,0xcdaf8c,[-4,443,150,-13,425,168,-25,403,177,-16,377,176,-13,363,171,-21,353,156]],
  [9,0xdcc6a7,[6,446,154,2,425,172,-8,401,175,-3,377,172,-5,357,168,-14,344,152]],
  [7,0xba9672,[18,447,148,20,425,165,13,400,169,18,375,162,16,363,148]],
  [5,0x896b51,[-17,447,142,-22,425,161,-34,408,176,-32,388,179,-37,374,156]],
  // 眼尾上方的白眉与太阳穴碎发，留出眨眼和法帽帽檐。
  [4,0x9b8066,[-11,766,123,-26,773,128,-42,782,125,-57,787,117,-68,789,112,-75,788,106,-83,784,93,-89,779,70]],
  [4,0xbca184,[9,766,125,26,776,128,41,786,125,55,788,120,65,788,110,74,784,90,80,778,74]],
  [5,0x8f735e,[-79,790,89,-85,768,97,-97,747,78,-115,730,68,-120,711,75,-114,690,83,-128,668,74,-152,663,49]],
  [6,0xaa9178,[-91,761,77,-103,738,75,-127,722,61,-135,703,53,-126,682,59,-140,647,67,-157,638,44,-169,645,29]],
  [6,0xad9077,[83,783,82,91,754,91,105,735,84,123,711,73,119,684,66,122,665,59,141,651,42,154,657,30]],
  [5,0x886951,[96,761,70,108,738,79,132,714,66,133,690,54,143,668,35,155,663,17]],
  // 眉尾后方的短卷压住旧鬓毛边沿，发梢退到耳侧，避免挡住眼角。
  [7,0x9b8979,[-69,801,75,-75,786,88,-78,770,93,-88,754,90,-99,742,84,-115,740,72]],
  [5,0xbda889,[-75,797,81,-79,780,94,-84,759,96,-95,749,89,-104,739,81,-109,727,74]],
  [6,0xa38c74,[72,798,76,77,784,85,82,767,96,88,749,94,101,735,87,112,732,77]],
  [4,0xb49c83,[79,794,77,85,779,87,88,756,92,96,744,90,112,735,81,120,727,67]],
  [5,0xbfa58d,[-87,709,76,-100,676,97,-107,656,91,-127,637,81,-132,621,72,-128,607,68]],
  [5,0xb4987a,[92,703,77,104,678,91,101,656,79,119,634,74,124,612,66]],
];

/** 对齐实测的发根、颌骨与胸口权重，防止抬头时整条胡子像硬板一样抬起。 */
function headInfluence(y:number,seated:boolean){
  const weights=seated?[0,.16,.22,.29,.39,.52,.77,.87,.96,1]:[0,.03,.22,.31,.40,.54,.79,.86,.94,1];
  const q=THREE.MathUtils.clamp((y-.48)*50,0,8.999);
  return THREE.MathUtils.lerp(weights[Math.floor(q)]!,weights[Math.ceil(q)]!,q%1);
}

/** 每束中心发片带弧形截面，外层细丝按各自的弯曲相位散开，所有发束只增加一次绘制。 */
function groomBeard(source:Surface,seated:boolean,compact:boolean,signals:ReturnType<typeof mageSignals>){
  const head=source.skeleton.bones.findIndex(b=>b.name==='head');
  const body=source.skeleton.bones.findIndex(b=>b.name===(seated?'seatedSpine':'root'));
  if(head<0||body<0)return;
  // 只标记上髭的六条引导曲线。下垂的髭梢与下巴短须在空间上重叠，不能仅按高度判断。
  const moustacheArc:number[]=[];
  // 发束截面的横向距离、弧长和层级用于沿毛流采样，不新增网格。
  const fiberCoords:number[]=[];
  const positions:number[]=[],normals:number[]=[],colors:number[]=[],bones:number[]=[],weights:number[]=[],indices:number[]=[];
  const up=new THREE.Vector3(0,0,1),p=new THREE.Vector3(),axis=new THREE.Vector3(),side=new THREE.Vector3(),v=new THREE.Vector3();
  for(const [id,[width,tint,nodes]] of locks.entries()){
    const controls:THREE.Vector3[]=[];
    for(let i=0;i<nodes.length;i+=3)controls.push(new THREE.Vector3(nodes[i]!,nodes[i+1]!,nodes[i+2]!).multiplyScalar(.001));
    const path=new THREE.CatmullRomCurve3(controls);
    // 灰须保留暖色根部，沿原画把受光的鬓毛和胡须提到银灰色。
    const color=new THREE.Color(tint);
    const silver=new THREE.Color().setScalar((color.r*.213+color.g*.715+color.b*.072)*1.38);
    color.lerp(silver,id<15?.68:.42);
    // 眉弓上短毛分段生长，末端向外上方散开，避免一整条平行的亮线。
    const brow=id===21||id===22;
    const steps=compact?16:26;
    for(let strand=0;strand<(brow?(compact?14:29):(compact?4:9));strand++){
      const sections=strand===0?4:1;
      const phase=id*1.66+strand*2.39996;
      const wisp=brow&&strand>2;
      const spread=strand===0?0:Math.cos(phase)*(brow?.88:1.26);
      const start=wisp?.04+.67*((strand*.618034)%1):0;
      const length=wisp?Math.min(.98-start,.19+.11*(1+Math.sin(phase))):1;
      const radius=width*.001*(strand===0?.86:strand<3?.15:.047);
      for(let i=0;i<=steps;i++){
        const t=i/steps;
        const along=start+t*length;
        path.getPoint(along,p);path.getTangent(along,axis);side.crossVectors(up,axis).normalize();
        const curve=Math.pow(Math.sin(t*Math.PI),.52);
        const breadth=radius*(.03+.97*curve);
        const offset=width*.001*curve*(spread+.17*Math.sin(phase+t*12));
        const lift=(strand===0?0:.0018)*curve-.008*(1-t)**3-.003*t**3;
        for(let j=0;j<=sections;j++){
          const u=j*2/sections-1;
          const arch=Math.sqrt(Math.max(0,1-u*u));
          v.copy(p).addScaledVector(side,offset+u*breadth);
          if(wisp){
            // 眉头向上，眉尾逐渐转平。根部压入眉弓，梢端独立收尖。
            v.y+=.0035*(t-.38)*(1.4-along)+.0012*Math.sin(phase)*curve;
            v.z+=.0018*curve-.002*(1-t)**3;
          }else v.z+=lift+arch*breadth*.28;
          const base=positions.length/3;
          positions.push(v.x,v.y,v.z);
          moustacheArc.push(id<6 ? along : -1);
          fiberCoords.push(u*width+id*7.31,along,strand===0?1:0);
          const slope=u*(strand===0?.65:.11);
          normals.push(side.x*slope,side.y*slope,Math.sqrt(1-slope*slope));
          // 根部与原皮肤上的须影渐融，鬓角与眉毛采用更深的灰色。
          const sideLock=id>=21||id===15||id===16;
          const shade=(strand===0 ? .57+.24*arch : .71+.33*Math.sin(phase))*(.81+.15*Math.cos(t*10+phase))*(sideLock ? .76 : id<6 ? .68 : .80);
          const alpha=(strand===0 ? .23+.37*arch : .47)*Math.pow(curve,.74)*(sideLock ? .91 : 1);
          colors.push(color.r*shade,color.g*shade,color.b*shade,alpha*(brow?(wisp?1.23:.74):1));
          const w=headInfluence(v.y,seated);
          weights.push(w,1-w,0,0);bones.push(head,body,0,0);
          if(i<steps&&j<sections){
            const next=base+sections+1;
            indices.push(base,next,base+1,base+1,next,next+1);
          }
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('fiberCoord',new THREE.Float32BufferAttribute(fiberCoords,3));
  geo.setAttribute('moustacheArc',new THREE.Float32BufferAttribute(moustacheArc,1));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const mat=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,vertexColors:true,roughness:.91,side:THREE.DoubleSide});
  mat.forceSinglePass=true;
  // 发片两侧沿同一束毛的方向采光，保持明暗连续。
  mat.onBeforeCompile=shader=>{
    // 使用同一套口型时钟。上唇往外舒展，下唇带动下颌处的短须，束环处保持固定。
    Object.assign(shader.uniforms,signals);
    shader.vertexShader=`
      attribute float moustacheArc;
      attribute vec3 fiberCoord;
      varying vec3 comb;
      uniform vec3 articulation,expression,eyeA,eyeB;
      uniform vec2 strandLift,lipShape;
      uniform vec4 faceBeat;
      vec3 faceCoord;
      // 绑定空间距离与面部蒙皮一致。
      float region(vec3 center,vec3 radius){
        vec3 d=(faceCoord-center)/radius;
        return 1.-smoothstep(.04,1.,dot(d,d));
      }
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      comb=fiberCoord;
      if(position.y>.745 && position.y<.811){
        faceCoord=position;
        vec3 socket=position.x<.5*(eyeA.x+eyeB.x)?eyeA:eyeB;
        float span=max(.025,eyeB.x-eyeA.x);
        float sideSign=socket.x==eyeA.x?-1.:1.;
        float lift=sideSign<0.?strandLift.x:strandLift.y;
        float strain=expression.x;
        float response=faceBeat.y;
        ${mageArch}
        ${mageFrown}
      }
      float nearLip=(1.-smoothstep(.011,.058,abs(position.x)))*smoothstep(.575,.649,position.y)*(1.-smoothstep(.676,.704,position.y));
      if(moustacheArc>=0.){
        // 唇边立即收圆，弧线中段使用已有的延迟重音，末端渐收回颊侧的锚点。
        float root=1.-smoothstep(.08,.7,moustacheArc);
        float swing=sin(3.14159*moustacheArc);
        float follow=lipShape.y*swing;
        transformed.x+=(.0014*sign(position.x)*follow-(position.x+.003)*lipShape.x*root*.72);
        transformed.y+=.22*articulation.x*root+.0023*follow;
        transformed.z+=.012*lipShape.x*root+.0011*follow;
      }else{
        // 颌下短须跟随下唇，束环以下不叠加口型。
        transformed.y-=.86*articulation.x*nearLip;
        transformed.z-=.17*articulation.x*nearLip;
      }
    `);
    shader.fragmentShader='varying vec3 comb;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;').replace('#include <opaque_fragment>',`
      // 只在宽发片上绘制细丝，远景按实际像素覆盖率消退。
      float lineU=comb.x*.89+.16*sin(comb.y*14.+comb.x*.47);
      float resolved=comb.z*(1.-smoothstep(.15,.5,fwidth(lineU)));
      float filament=.63*sin(lineU*6.283)+.37*sin(lineU*4.14+comb.y*5.);
      float energy=dot(outgoingLight,vec3(.213,.715,.072));
      vec3 pearl=vec3(1.14,1.,.82)*(energy+.37*sqrt(max(0.,energy)));
      outgoingLight=mix(outgoingLight,pearl,.73)*(1.+.21*resolved*filament);
      #include <opaque_fragment>
    `);
  };
  const beard=new THREE.SkinnedMesh(geo,mat);
  beard.name='MageCombedLocks';
  beard.bind(source.skeleton,source.bindMatrix);
  beard.frustumCulled=false;
  source.add(beard);
  return ()=>{beard.removeFromParent();geo.dispose();mat.dispose()};
}

/** 束环位于颈部权重归零处。紧贴胡须根部的铜箍和双层卷边随胸口转动。 */
function mountClasp(mesh:Surface,seated:boolean){
  const index=mesh.skeleton.bones.findIndex(b=>b.name===(seated?'seatedSpine':'root'));
  if(index<0)return;
  const x=.003,y=.455,z=.148;
  const parts:THREE.BufferGeometry[]=[
    new THREE.CylinderGeometry(.032,.030,.021,28,1,true).scale(1,1,1.02).translate(x,y,z),
  ];
  for(const dir of [-1,1]){
    parts.push(new THREE.TorusGeometry(.0315+dir*.001,.002,5,28).rotateX(Math.PI/2).translate(x,y+dir*.0105,z));
  }
  // 菱纹在铜箍表面交错，转到斜侧时仍有可读的明暗分界。
  for(let i=-4;i<=4;i++){
    const angle=i*.35;
    parts.push(new THREE.OctahedronGeometry(.0043).scale(1,1.45,.49).rotateY(angle)
      .translate(x+.0313*Math.sin(angle),y,z+.0318*Math.cos(angle)));
  }
  const geometry=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
  for(const part of parts)part.dispose();
  const material=new THREE.MeshStandardMaterial({color:0xb17a37,roughness:.39,metalness:.63});
  const clasp=new THREE.Mesh(geometry,material);
  clasp.name='MageBeardClasp';
  clasp.matrixAutoUpdate=false;
  clasp.matrix.multiplyMatrices(mesh.skeleton.boneInverses[index]!,mesh.bindMatrix);
  mesh.skeleton.bones[index]!.add(clasp);
  return ()=>{clasp.removeFromParent();geometry.dispose();material.dispose()};
}

/** 依照帽带原画的弧度绕制旧铜方扣与圆章，在头骨局部空间合并绘制。 */
function mountHatBronze(mesh:Surface,compact:boolean){
  const head=mesh.skeleton.bones.findIndex(b=>b.name==='head');
  if(head<0)return;
  const parts:THREE.BufferGeometry[]=[];
  // 在毫米空间塑形。边缘磨亮，凹槽和背板保留褐色氧化层。
  function add(g:THREE.BufferGeometry,tint:number){
    const color=new THREE.Color(tint),count=g.getAttribute('position').count;
    const rgb=new Float32Array(count*3);
    for(let i=0;i<count;i++)color.toArray(rgb,i*3);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    parts.push(g);
  }
  // 用实测的帽冠表面深度控制扣框四角，扣舌一端压在横梁上。
  function wire(points:number[][],radius:number,closed=false){
    const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),closed);
    add(new THREE.TubeGeometry(path,points.length*(compact?2:4),radius,compact?5:8,closed),0xa7733c);
  }
  // 皮带从扣框下穿过，弯向右边的圆章，沿上、下边缘收出暗色折边。
  const strap=new THREE.PlaneGeometry(1,1,12,8);
  const pos=strap.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)+.5,v=pos.getY(i)*2;
    const x=4+48*u-3*u*v*v,y=879-6*u+12.7*v;
    const z=121.4+6*Math.max(v,0)*(1-u)-11*u*u-.85*(y-878)-2.5*v*v-4*Math.pow(u,8);
    pos.setXYZ(i,x,y,z);
  }
  strap.computeVertexNormals();
  // 皮革与黄铜的反射分开，避免烛光在带面留下镜面亮斑。
  const leather=new THREE.MeshLambertMaterial({color:0x341f12});
  const belt=new THREE.Mesh(strap.scale(.001,.001,.001),leather);
  // 压铆孔接住扣舌，内圈遮住舌尖与皮革的接缝。
  add(new THREE.TorusGeometry(2.25,.68,5,14).rotateX(-.69).translate(32,875.5,120.5),0x875028);
  wire([[8,891,112],[11,893,111],[30,890,108],[44,886,105],[47,882,111],[46,874,118],
    [44,865,124],[40,862,128],[10,865,133],[6,869,130]],2.15,true);
  wire([[7,877,124],[12,878,126],[26,876,125],[32,875.5,120]],1.55);
  // 圆章的局部法线沿右侧帽冠向外，金属底座嵌入原皮革。
  const normal=new THREE.Vector3(.49,.69,.54).normalize();
  const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  const segments=compact?20:36;
  /** 将章面、边圈和压花共用同一朝向，避免斜视时分层。 */
  function stamp(g:THREE.BufferGeometry,tint:number){
    add(g.applyQuaternion(rotation).translate(73,863,106),tint);
  }
  stamp(new THREE.CylinderGeometry(17,16,10,segments).rotateX(Math.PI/2).translate(0,0,-3),0x6e4021);
  stamp(new THREE.TorusGeometry(15,1.9,6,segments).translate(0,0,2),0xb98748);
  stamp(new THREE.TorusGeometry(11,.75,5,segments).translate(0,0,2),0xa66a32);
  stamp(new THREE.SphereGeometry(7,segments,8).scale(1,1,.56).translate(0,0,2),0xc78b42);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    stamp(new THREE.OctahedronGeometry(1.25).translate(12.9*Math.cos(a),12.9*Math.sin(a),2.25),0xe7b56b);
  }
  const geometry=mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)).scale(.001,.001,.001);
  for(const g of parts)g.dispose();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.55});
  const bronze=new THREE.Mesh(geometry,material);
  bronze.name='MageHatBronze';
  bronze.add(belt);
  bronze.matrixAutoUpdate=false;
  bronze.matrix.multiplyMatrices(mesh.skeleton.boneInverses[head]!,mesh.bindMatrix);
  mesh.skeleton.bones[head]!.add(bronze);
  return ()=>{bronze.removeFromParent();geometry.dispose();material.dispose();strap.dispose();leather.dispose()};
}

/** 保留原皮纹和法帽磨损，细分皮肤、须发和酒红色锦缎的响应。 */
function dressMage(mesh:Surface,compact:boolean,signals:ReturnType<typeof mageSignals>){
  const original=mesh.material, local=original.clone();
  local.customProgramCacheKey=()=>original.customProgramCacheKey()+'-mage-fabric-v4-'+Number(compact);
  local.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile(shader,renderer);
    // 直接引用面部驱动向量，不重复启动表情时钟。
    for(const [name,channel] of Object.entries(signals)){
      const key=name==="strandLift"?"browLift":name;
      if(shader.uniforms[key])channel.value=shader.uniforms[key].value;
    }
    shader.vertexShader='varying vec3 mageRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      mageRest=position;
      // 左鬓残留的水平发尖与头皮连通，围绕发根渐进下弯，保留原 UV 和蒙皮。
      vec2 lockDelta=position.xy-vec2(-.106,.776);
      float tip=smoothstep(.001,.027,-lockDelta.x)*smoothstep(.048,.066,position.z)
        *(1.-smoothstep(.075,.09,position.z))*(1.-smoothstep(.014,.026,abs(lockDelta.y)))
        *(1.-smoothstep(.031,.045,-lockDelta.x));
      float bend=tip*.91;
      transformed.xy+=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*lockDelta-lockDelta;
      transformed.z-=.015*tip;`);
    shader.fragmentShader='varying vec3 mageRest;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float mageX=abs(mageRest.x), mageY=mageRest.y;
        float skinGate=(1.-smoothstep(.063,.1,mageX))*smoothstep(.674,.722,mageY)*
          (1.-smoothstep(.80,.856,mageY))*smoothstep(.07,.095,mageRest.z);
        // 原贴图的紫色照明烘进了帽冠和外衣。按色相与绑定位置筛选，避开脸、白须和铜扣。
        float garment=max(smoothstep(.812,.855,mageY),1.-smoothstep(.61,.71,mageY));
        float fabricViolet=(diffuseColor.b-diffuseColor.g)/max(.018,diffuseColor.b);
        float wool=garment*smoothstep(.02,.32,fabricViolet)*(1.-skinGate);
        // 保留皮革旧痕与织物明暗，磨亮处偏赤铜色，暗部保留冷棕色。
        float dye=dot(diffuseColor.rgb,vec3(.46,.32,.22));
        vec3 umber=mix(vec3(.86,.39,.29),vec3(1.02,.53,.31),smoothstep(.08,.46,dye));
        diffuseColor.rgb=mix(diffuseColor.rgb,umber*dye,wool);
        roughnessFactor=mix(roughnessFactor,.81,wool);
        float grayGate=smoothstep(.057,.18,diffuseColor.g)*(1.-smoothstep(.062,.115,mageX))*
          smoothstep(.067,.114,mageRest.z)*smoothstep(.34,.42,mageY)*(1.-smoothstep(.64,.693,mageY));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.025,1.05,1.08),skinGate);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,1.085,1.11),grayGate);
        roughnessFactor=mix(roughnessFactor,.82,skinGate);
        roughnessFactor=mix(roughnessFactor,.91,grayGate);
        ${compact?'':`
        // 斜向经纬线仅在近景显示，按像素覆盖率过渡到原布纹。
        vec2 loom=mat2(.86,-.5,.5,.86)*(mageRest.xy+mageRest.z*vec2(.24,.35))*168.;
        vec2 pitch=fwidth(loom);
        float mageYarn=sin(6.283*loom.x)*sin(6.283*loom.y)*(1.-smoothstep(.16,.45,max(pitch.x,pitch.y)));
        diffuseColor.rgb*=1.+wool*mageYarn*.086;
        roughnessFactor=clamp(roughnessFactor+wool*mageYarn*.053,.04,1.);`}
      `)
      .replace('#include <opaque_fragment>',`
        // 从绑定空间选取胡须和太阳穴，避开帽檐、衣领及嘴唇。仅压低偏紫的溢色，保留烛光明暗。
        float beardArea=(1.-smoothstep(.065,.106,mageX))*smoothstep(.075,.114,mageRest.z)*
          smoothstep(.34,.44,mageY)*(1.-smoothstep(.665,.708,mageY));
        float temple=smoothstep(.055,.086,mageX)*(1.-smoothstep(.126,.167,mageX))*
          smoothstep(.607,.666,mageY)*(1.-smoothstep(.8,.84,mageY))*smoothstep(-.078,.01,mageRest.z);
        float hairArea=max(beardArea,temple);
        float lightness=dot(outgoingLight,vec3(.213,.715,.072));
        float violet=smoothstep(.012,.18,outgoingLight.b-outgoingLight.g*.86);
        // 发光贴图也含紫色，按最终光色补偿，铜扣和暖色边线保留原照明。
        float plum=smoothstep(.015,.29,(outgoingLight.b-outgoingLight.g)/max(.012,outgoingLight.b));
        float leather=max(garment,smoothstep(.108,.15,mageX))*(1.-hairArea);
        outgoingLight=mix(outgoingLight,lightness*vec3(1.28,.58,.33),plum*leather);
        vec3 silverLight=lightness*vec3(1.19,.98,.82);
        // 背光侧的紫色亮度低，按色相而非绝对亮度识别，避免留下紫色边线。
        float violetCast=max(violet,plum);
        outgoingLight=mix(outgoingLight,silverLight,hairArea*(.36+.62*violetCast));
        // 帽檐下保留深眼窝，减少原贴图和烛光两次叠加的紫红，保留雀斑和皱纹。
        float faceArea=skinGate*(1.-temple);
        float reflected=clamp(.32*length(irradiance),.22,1.);
        float midtone=smoothstep(.004,.052,lightness)*(1.-smoothstep(.36,.81,lightness));
        vec3 skinHue=lightness*vec3(1.76,.83,.47);
        vec3 skin=mix(outgoingLight,skinHue,.26+.48*plum);
        skin+=sqrt(max(skin,vec3(0.)))*vec3(.44,.46,.32)*midtone*reflected;
        outgoingLight=mix(outgoingLight,skin,faceArea);
        outgoingLight+=diffuseColor.rgb*skinGate*vec3(.06,.073,.087);
        // 鼻翼至上髭根部的烘焙紫光穿过了肤色边界。以脸部坐标限制校色，避开帽檐与眼睑。
        float upperBeard=smoothstep(.635,.666,mageY)*(1.-smoothstep(.71,.747,mageY))
          *(1.-smoothstep(.071,.11,mageX))*smoothstep(.045,.087,mageRest.z);
        float spill=smoothstep(.0,.14,(outgoingLight.b-.66*outgoingLight.g)/(lightness+.022));
        // 保留原有细纹和明暗，让肤色逐渐过渡至浅色髭须。
        vec3 warmth=mix(vec3(1.23,.97,.76),vec3(1.86,.82,.44),smoothstep(.667,.702,mageY));
        outgoingLight=mix(outgoingLight,lightness*warmth,upperBeard*spill*.84);
        #include <opaque_fragment>
      `);
  };
  mesh.material=local;
  return ()=>{if(mesh.material===local)mesh.material=original;local.dispose()};
}

// 只缓存被修整区域的坐标与法线，原网格被释放后缓存可随之回收。
const outlineCache=new WeakMap<THREE.BufferGeometry,Float32Array>();

/** 在缝合后的邻接图上收拢帽檐和耳后的细长尖刺。头像和坐姿分别使用各自的绑定坐标。 */
function softenMageOutline(geo:THREE.BufferGeometry,source:THREE.BufferGeometry){
  const p=geo.getAttribute('position'),idx=geo.index;
  if(!idx)return;
  const ramp=THREE.MathUtils.smoothstep;
  const normal=geo.getAttribute('normal');
  const cached=outlineCache.get(source);
  if(cached){
    for(let i=0;i<cached.length;i+=7){
      const k=cached[i]!;
      p.setXYZ(k,cached[i+1]!,cached[i+2]!,cached[i+3]!);
      normal.setXYZ(k,cached[i+4]!,cached[i+5]!,cached[i+6]!);
    }
    return;
  }
  const ids=new Map<number,number>(),points:THREE.Vector3[]=[],strength:number[]=[];
  const mapping=new Int32Array(p.count).fill(-1);
  // 将同一空间位置的 UV 拆点同步移动，颧骨、眼睛、唇须和帽冠固定。
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y<.618||y>.973)continue;
    const r=Math.hypot(x,z);
    const brim=ramp(r,.144,.192)*ramp(y,.663,.759)*(1-ramp(y,.898,.96));
    const hair=ramp(Math.abs(x),.073,.101)*(1-ramp(z,.06,.097))*ramp(y,.621,.682)*(1-ramp(y,.786,.846));
    const mask=Math.max(brim,hair);
    if(mask===0)continue;
    const key=(Math.round(y*1e5)*65536+Math.round(x*1e5))*65536+Math.round(z*1e5);
    let id=ids.get(key);
    if(id===undefined){
      id=points.length;ids.set(key,id);points.push(new THREE.Vector3(x,y,z));strength.push(mask);
    }
    mapping[i]=id;
  }
  const sums=points.map(()=>new THREE.Vector3()),counts=new Uint32Array(points.length);
  const edges:number[]=[];
  // 共享边按相邻面的数量计权，冻结选区边界以免把帽身向外拉开。
  for(let i=0;i<idx.count;i+=3){
    for(let j=0;j<3;j++){
      const a=mapping[idx.getX(i+j)]!,b=mapping[idx.getX(i+(j+1)%3)]!;
      if(a<0||a===b)continue;
      if(b<0){strength[a]=0;continue}
      edges.push(a,b);counts[a]!++;
    }
  }
  // 相邻层只沿拓扑边传递，避免薄帽檐正反面或耳后发束粘连。
  for(let pass=0;pass<13;pass++){
    for(const sum of sums)sum.set(0,0,0);
    for(let i=0;i<edges.length;i+=2)sums[edges[i]!]!.add(points[edges[i+1]!]!);
    for(let i=0;i<points.length;i++){
      if(!counts[i])continue;
      const delta=sums[i]!.multiplyScalar(1/counts[i]!).sub(points[i]!);
      // 后续只修复偏离邻域较大的尖端，停止收缩已平顺的薄边。
      const sharp=pass<4?1:ramp(delta.lengthSq(),.00000009,.000001);
      points[i]!.addScaledVector(delta.clampLength(0,.004),strength[i]!*.62*sharp);
    }
  }
  // 从帽檐下方的尖端向上追踪窄枝。只有单一上缘连接时才收回，避免带动鬓发和帽面。
  const tip=new THREE.Vector3(.129,.732,.065);
  const branch=new Set<number>();
  const rim=new Set<number>();
  const links=new Map<number,number[]>();
  for(let i=0;i<edges.length;i+=2){
    const a=edges[i]!,b=edges[i+1]!,v=points[a]!;
    if(v.x<.119||v.x>.135||v.y<.718||v.y>.763||v.z<.059||v.z>.074)continue;
    if(!links.has(a))links.set(a,[]);
    links.get(a)!.push(b);
    if(v.distanceToSquared(tip)<.000009)branch.add(a);
  }
  // Set 遍历会访问新加入的相邻点，边界点只作为连接检查的样本。
  for(const id of branch)for(const next of links.get(id)??[]){
    if(links.has(next))branch.add(next);else rim.add(next);
  }
  if(branch.size>8&&branch.size<110&&rim.size>=3&&rim.size<=15&&
      [...rim].every(id=>points[id]!.y>=.763)){
    const base=new THREE.Vector3();
    for(const id of rim)base.add(points[id]!);
    base.divideScalar(rim.size);
    for(const id of branch){
      const v=points[id]!;
      v.lerp(base,.955);
    }
  }
  // 耳后细脊的两端与原发际线连通，沿法向向内收束，避开外层卷须。
  for(const v of points){
    if(v.x<.104||v.x>.13||v.y<.696||v.y>.766)continue;
    const z=.0065-(v.y-.72)*.206;
    const ridge=1-ramp(Math.abs(v.z-z),.003,.008);
    v.x+=(.094-v.x)*ridge*ramp(v.x,.104,.109)*ramp(v.y,.696,.711)*(1-ramp(v.y,.741,.766))*(1-ramp(v.x,.117,.13));
  }
  for(let i=0;i<p.count;i++){
    const id=mapping[i]!;
    if(id<0)continue;
    const pt=points[id]!;p.setXYZ(i,pt.x,pt.y,pt.z);
  }
  // 在新表面上累计三角形面积法线；背向折痕沿用原来的分面方向。
  const ab=new THREE.Vector3(),ac=new THREE.Vector3(),n=new THREE.Vector3();
  for(const sum of sums)sum.set(0,0,0);
  for(let i=0;i<idx.count;i+=3){
    const a=mapping[idx.getX(i)]!,b=mapping[idx.getX(i+1)]!,c=mapping[idx.getX(i+2)]!;
    if(a<0||b<0||c<0)continue;
    ab.subVectors(points[b]!,points[a]!).cross(ac.subVectors(points[c]!,points[a]!));
    sums[a]!.add(ab);sums[b]!.add(ab);sums[c]!.add(ab);
  }
  const result:number[]=[];
  for(const sum of sums)sum.normalize();
  for(let i=0;i<p.count;i++){
    const id=mapping[i]!;
    if(id<0||!strength[id])continue;
    n.fromBufferAttribute(normal,i);
    const target=sums[id]!,fade=ramp(n.dot(target),.05,.65);
    n.lerp(target,fade*strength[id]!).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
    result.push(i,p.getX(i),p.getY(i),p.getZ(i),n.x,n.y,n.z);
  }
  outlineCache.set(source,new Float32Array(result));
}

/** 修整眉骨和鼻梁的法线，剔除悬在眉梢和鬓角的孤立网格。跨出检查区域的连通部分属于脸或帽檐。 */
function fitMageFace(mesh:Surface){
  const source=mesh.geometry, index=source.index, pos=source.getAttribute('position');
  if(!index||!pos)return;
  // 原模型按 UV 缝拆点，按绑定位置重新识别相邻三角形，零号代表区域外的主体。
  const vertices=new Map<number,number>();
  const parent=[0];
  /** 路径压缩，限制连续三角形的查询开销。 */
  function root(i:number):number{
    while(parent[i]!==i){parent[i]=parent[parent[i]!]!;i=parent[i]!}
    return i;
  }
  /** 使用十微米精度合并同位点，整数键在双精度安全范围内。 */
  function point(i:number):number{
    const y=pos.getY(i);
    if(y<.638||y>.834)return 0;
    const x=pos.getX(i),z=pos.getZ(i);
    if(Math.abs(x)>.18||z<0||z>.156)return 0;
    const key=(Math.round(y*1e5)*65536+Math.round(x*1e5))*65536+Math.round(z*1e5);
    const known=vertices.get(key);
    if(known!==undefined)return root(known);
    const id=parent.length;
    parent.push(id);vertices.set(key,id);
    return id;
  }
  const groups=new Uint32Array(index.count/3);
  for(let i=0;i<index.count;i+=3){
    const a=point(index.getX(i)),b=point(index.getX(i+1)),c=point(index.getX(i+2));
    const group=Math.min(a,b,c);
    parent[a]=parent[b]=parent[c]=groups[i/3]=group;
  }
  // 仅替换当前实例的索引，沿用原始顶点与骨骼权重。
  const counts=new Uint32Array(parent.length);
  for(const group of groups)counts[root(group)]!++;
  const kept=index.array.filter((_,i)=>{
    const group=root(groups[Math.floor(i/3)]!);
    return !group||counts[group]!>450;
  });

  const geometry=new THREE.BufferGeometry();
  for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
  geometry.setIndex(new THREE.BufferAttribute(kept,1));
  // 软檐从铜扣外缘向前及两侧卷起。只改实例副本，避免选角与牌桌重复变形。
  const shaped=pos.clone();
  geometry.setAttribute('position',shaped);
  const normal=source.getAttribute('normal');
  if(normal){
    const bent=normal.clone();
    geometry.setAttribute('normal',bent);
    const n=new THREE.Vector3();
    // 用高度场的梯度做逆转置变换，保留原来的光滑法线与 UV 接缝。
    const ramp=THREE.MathUtils.smoothstep;
    /** 平滑过渡区间内的一阶导数。 */
    function slope(v:number,a:number,b:number){
      const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
      return 6*t*(1-t)/(b-a);
    }
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(y<=.758||z<=.015)continue;
      const r=Math.hypot(x,z);
      if(r<=.145)continue;
      const edge=ramp(r,.145,.234),front=ramp(z,.015,.153),top=ramp(y,.758,.79);
      const lift=.043*edge*front*top;
      shaped.setY(i,y+lift);
      const radial=.043*slope(r,.145,.234)*front*top/r;
      const dy=.043*edge*front*slope(y,.758,.79);
      const dz=.043*edge*top*slope(z,.015,.153)+radial*z;
      const ny=normal.getY(i)/(1+dy);
      n.set(normal.getX(i)-ny*radial*x,ny,normal.getZ(i)-ny*dz).normalize();
      bent.setXYZ(i,n.x,n.y,n.z);
    }
    softenMageOutline(geometry,source);
    // 绒面外套只柔化肩颈和翻领，避开胡须、下颌以及胸前的金属搭扣。
    smoothFaceNormals(geometry,(x,y,z)=>{
      const side=Math.abs(x);
      if(y<.39||y>.67||side<.083||side>.32||z<-.115)return 0;
      const ramp=THREE.MathUtils.smoothstep;
      return .82*ramp(side,.083,.13)*(1-ramp(side,.26,.32))*ramp(y,.39,.48)*(1-ramp(y,.59,.67))*ramp(z,-.115,-.03);
    },true);
    smoothFaceNormals(geometry,(x,y,z)=>{
      if(y<.646||y>.854||z<.022||Math.abs(x)>.123)return 0;
      const ramp=THREE.MathUtils.smoothstep;
      return ramp(z,.022,.073)*ramp(y,.646,.694)*(1-ramp(y,.808,.854))*(1-ramp(Math.abs(x),.081,.123));
    });
  }
  geometry.morphAttributes=source.morphAttributes;
  geometry.morphTargetsRelative=source.morphTargetsRelative;
  mesh.geometry=geometry;
  // 卸载时归还缓存网格，只释放本实例新建的索引、位置和法线。
  return ()=>{
    mesh.geometry=source;
    const normal=geometry.getAttribute('normal');
    geometry.attributes={};geometry.morphAttributes={};
    geometry.setAttribute("position",shaped);
    if(normal)geometry.setAttribute('normal',normal);
    geometry.dispose();
  };
}

/** 站姿与牌桌共用卷须控制点。挂载在面部表情以后，离场时恢复缓存资源。 */
export function mountMageRebuild(model:THREE.Object3D,seated:boolean):()=>void{
  const compact=window.matchMedia('(pointer: coarse)').matches;
  const cleanup:Array<()=>void>=[];
  const meshes:Surface[]=[];
  model.traverse(node=>{
    const m=node as Surface;
    if(!m.isSkinnedMesh||Array.isArray(m.material))return;
    if(m.material.name==='mage-reference-detail'||m.material.name==='mage-reference-surface')meshes.push(m);
  });
  for(const mesh of meshes){
    const signals=mageSignals();
    cleanup.push(dressMage(mesh,compact,signals));
    if(mesh.material.name!=='mage-reference-detail')continue;
    const remove=groomBeard(mesh,seated,compact,signals);
    if(!remove)continue;
    cleanup.push(remove);
    const restoreHair=fitMageFace(mesh);
    if(restoreHair)cleanup.push(restoreHair);
    const unbuckle=mountHatBronze(mesh,compact);
    if(unbuckle)cleanup.push(unbuckle);
    const unclasp=mountClasp(mesh,seated);
    if(unclasp)cleanup.push(unclasp);
    // 只有新发束确实挂载后才退掉旧的直线发片，避免出现重叠尖刺。
    model.traverse(node=>{
      const part=node as Surface;
      if(node.name==='CostumeTufts'||part.material?.name==='mage reference hair tips'){
        const visible=node.visible;
        node.visible=false;
        cleanup.push(()=>{node.visible=visible});
      }
    });
  }
  return ()=>{for(const release of cleanup.reverse())release()};
}
