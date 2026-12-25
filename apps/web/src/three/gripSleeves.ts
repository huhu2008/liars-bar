import * as THREE from 'three';
import type { ModelKey } from './models';

type Sleeve = {
  material:string; cut:number; center:[number,number]; slope:[number,number];
  radius:number; cloth:number; edge:number; gather:number;
};

// 按各自腕骨的绑定坐标记录衣料起点、前臂方向、袖宽和原画颜色。
const tailoring:Partial<Record<ModelKey,Sleeve>>={
  raven:{material:'Material_0',cut:.385,center:[-.076,.026],slope:[-.32,.11],radius:.071,cloth:0x40384b,edge:0x271f25,gather:.05},
  cat:{material:'cat original upper sleeve repeat',cut:.364,center:[-.087,.009],slope:[-.34,.14],radius:.079,cloth:0xd3af83,edge:0x795036,gather:.13},
  boar:{material:'boar-reference-surface',cut:.359,center:[-.113,.073],slope:[-.38,.12],radius:.096,cloth:0xbda580,edge:0x775039,gather:.105},
  mage:{material:'mage-reference-surface',cut:.357,center:[-.207,.048],slope:[-.59,.22],radius:.097,cloth:0x502d29,edge:0xae7942,gather:.085},
  rogue:{material:'rogue-reference-surface',cut:.338,center:[-.198,.048],slope:[-.67,.24],radius:.092,cloth:0xd6be92,edge:0x936036,gather:.145},
};

/** 按浪人掌根截面的宽、厚分别收口，沿前臂过渡到原皮护腕。 */
function fitRogueBracer(pos:THREE.BufferAttribute|THREE.InterleavedBufferAttribute){
  const origin=new THREE.Vector3(-.152,.013,.270);
  const axis=new THREE.Vector3(-.58,.36,1).normalize();
  const side=new THREE.Vector3(1,0,.58).normalize();
  const up=new THREE.Vector3().crossVectors(axis,side);
  const v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).sub(origin);
    const t=v.dot(axis);
    if(t>=.064)continue;
    // 原皮边半轴约 .077 和 .052。留出皮料厚度，避免圆筒在掌背一侧悬空。
    const blend=1-THREE.MathUtils.smoothstep(t,-.006,.064);
    const x=v.dot(side),y=v.dot(up);
    v.addScaledVector(side,blend*((x+.013)*.625-.009-x))
      .addScaledVector(up,blend*(y*-.41-.002)).add(origin);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
}

/** 从原袖口向肘部放量。纵向褶皱逐渐松开，袖边顺腕轴内收。 */
function sew(s:Sleeve,species:ModelKey){
  const [dx,dy]=s.slope;
  const point=new THREE.Vector3(...s.center,s.cut);
  const axis=new THREE.Vector3(dx,dy,1).normalize();
  const side=new THREE.Vector3(1,0,-dx).normalize();
  const up=new THREE.Vector3().crossVectors(axis,side);
  const fabric=new THREE.Color(s.cloth),edge=new THREE.Color(s.edge);
  const seam:number[]=[];
  const formal=species==='raven',robe=species==='mage',rolled=species==='boar';
  const folds=formal?3:robe?4:rolled?5:species==='cat'?6:7;
  const positions:number[]=[],colors:number[]=[],faces:number[]=[];
  // 浪人近景有七道细褶，增加周向采样，避免褶尖出现直角。
  const sides=species==='rogue'?84:40;
  // 前六排构成内翻接缝，其余各排沿臂轴展开，避免复用一截袖口造成周期性断层。
  const profile=[[-.054,.43,.45],[-.037,.82,.65],[-.018,1.03,.82],[-.008,1.06,1],
    [.005,1.02,.91],[.014,.96,.61],[.027,1.03,.86],[.049,1.1,1],[.075,1.04,.81],
    [.096,1.01,.75],[.12,1.11,.95],[.148,1.13,1],[.177,1.06,.82],[.21,1.1,.93],
    [.26,1.12,1],[.34,1.11,.94],[.49,1.18,.96],[.76,1.22,.92],[1.25,1.31,.89],[2.6,1.42,.88]];
  for(const [i,[t,scale,shade]] of profile.entries()){
    for(let k=0;k<sides;k++){
      const a=k*Math.PI*2/sides;
      // 袖口硬衬限制皱褶，袖身各自放量，延伸到屏幕外的前臂仍沿同一条轴线。
      const release=THREE.MathUtils.smoothstep(t,.014,robe?.126:.091);
      const swell=release*(1-THREE.MathUtils.smoothstep(t,.16,.34));
      const fold=(Math.sin(folds*a+8*t)+.43*Math.sin((folds+4)*a-13*t))*(.46+.54*release);
      let width=scale;
      if(formal)width=1+(scale-1)*.62-.068*release;
      if(robe)width+=.12*(1-release)-.056*swell;
      if(rolled)width+=.066*Math.cos((t+.008)*76)*(1-release);
      if(species==='cat')width+=.164*swell-.05*(1-release);
      // 皮边收于护腕尾部，浅色布料从皮边后方逐步放松。
      if(species==='rogue')width+=.09*swell-.216*(1-THREE.MathUtils.smoothstep(t,.003,.073));
      if(i<2)width=scale;
      // 将内翻边藏进皮护腕，消除袖管前端突出的多边形。
      if(species==='rogue'&&i<4)width=[.22,.39,.57,.73][i];
      seam.push(Math.cos(a),Math.sin(a),t);
      const radius=s.radius*(width+s.gather*fold);
      const drift=(.011*Math.sin(2*a+18*t)+.006*Math.sin(3*a-15*t))*(formal?.36:robe?.54:1);
      const p=point.clone().addScaledVector(axis,t+drift)
        .addScaledVector(side,radius*Math.cos(a)).addScaledVector(up,radius*.95*Math.sin(a));
      positions.push(p.x,p.y,p.z);
      const c=fabric.clone().lerp(edge,i===4 ? .85 : i<3 ? .41 : 0).multiplyScalar(shade*(1+.09*fold));
      colors.push(c.r,c.g,c.b);
      const j=i*sides+k,b=i*sides+(k+1)%sides;
      if(i)faces.push(j-sides,b-sides,b,j-sides,b,j);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('seam',new THREE.Float32BufferAttribute(seam,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  // 经纬纱线固定在局部空间，缩远时按像素覆盖范围淡出。
  // 分角色编译袖口材质，避免切换角色后复用前一个角色的花纹。
  mat.customProgramCacheKey=()=> 'tailored-cuff-'+species;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 seam; varying vec3 cuff; varying vec3 weavePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nweavePoint=position;cuff=seam;');
    shader.fragmentShader='varying vec3 cuff; varying vec3 weavePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvCloth=vec2(weavePoint.x+.53*weavePoint.y+.41*weavePoint.z,weavePoint.z-.4*weavePoint.x);
      float detail=1.-smoothstep(.001,.005,length(fwidth(uvCloth)));
      diffuseColor.rgb*=1.+.18*detail*sin(uvCloth.x*1040.)*sin(uvCloth.y*790.)+.064*sin(uvCloth.x*150.);
      // 以袖管截面作为圆周坐标，缝线随衣褶起伏，远处自动滤掉小于像素的细线。
      float theta=atan(cuff.y,cuff.x);
      float along=cuff.z;
      float aa=clamp(fwidth(along),.00025,.012);
      float stitches=(.5+.5*cos(38.*theta))*(1.-smoothstep(.025,.11,length(fwidth(cuff.xy))));
      float seamLine=1.-smoothstep(.001,.0018+aa,abs(along-.024));
      ${robe?`
        // 法师深色宽翻边，双道旧金滚线之间绣有连续菱纹。
        float rim=abs(along-.05);
        float braid=1.-smoothstep(.001,.0025+aa,abs(rim-.031));
        float diamonds=abs(abs(sin(8.*theta))-.92*rim/.022);
        float thread=(1.-smoothstep(.045,.085+aa*30.,diamonds))*(1.-smoothstep(.018,.024,rim));
        diffuseColor.rgb*=.59+.41*smoothstep(.075,.091,along);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.256,.075),.76*braid+.46*thread);`
      :formal?`
        // 乌鸦礼服的黑色缎面接缝，窄边只留一线冷灰滚绳。
        diffuseColor.rgb*=.52+.48*smoothstep(.033,.043,along);
        diffuseColor.rgb+=vec3(.047,.037,.03)*seamLine*(.48+.52*stitches);`
      :rolled?`
        // 野猪的粗麻翻卷内侧保留暗折线。
        diffuseColor.rgb*=.78+.22*smoothstep(.002,.019,abs(along-.035));
        diffuseColor.rgb*=1.-.35*stitches*seamLine;`
      :species==='cat'?`
        // 小猫袖边由粗线缝起，针脚略有错落。
        float hem=1.-smoothstep(.003,.006+aa,abs(along-.028-.002*sin(7.*theta)));
        diffuseColor.rgb*=1.-.66*hem*stitches-.18*seamLine;`
      :`
        // 浪人束口处有窄皮边和一圈浅色手缝线。
        float leather=1.-smoothstep(-.013,-.009,along);
        // 袖褶谷底的接触阴影随褶线走，袖缘保留一圈暖灰色内衬。
        float pleat=sin(7.*theta+8.*along)+.43*sin(11.*theta-13.*along);
        diffuseColor.rgb*=.48+.52*smoothstep(-1.35,.48,pleat);
        diffuseColor.rgb*=.48+.52*smoothstep(-.011,.018,along);
        seamLine=1.-smoothstep(.0007,.0013+aa,abs(along+.016));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.023,.009),.96*leather);
        diffuseColor.rgb+=vec3(.36,.19,.077)*seamLine*stitches;`}

    `);
  };
  return new THREE.Mesh(geo,mat);
}

/** 只在独立手模实例上裁去重复袖管，原手指和袖口保留蒙皮及形态键。 */
export function fitGripSleeve(model:THREE.Object3D,species:ModelKey){
  const fit=tailoring[species];
  if(!fit)return;
  const meshes:THREE.SkinnedMesh[]=[];
  model.traverse(node=>{if(node instanceof THREE.SkinnedMesh)meshes.push(node)});
  const source=meshes.find(m=>(m.material as THREE.Material).name===fit.material);
  if(!source)return;
  const root=source.skeleton.bones.find(b=>b.name==='GripPalm'||b.name==='PawRoot');
  if(!root)return;
  // 仅有独立蹄腕的模型才可替换旧袖，兼容不含分件的旧资源。
  if(species==='boar'&&!meshes.some(m=>(m.material as THREE.Material).name==='Boar split hoof'))return;
  const undo:Array<()=>void>=[];
  for(const mesh of meshes){
    const name=(mesh.material as THREE.Material).name;
    // 野猪的旧袖口是独立网格，蹄和鬃毛另有蒙皮。只在本实例卸下旧布料，避免两层翻边重叠。
    if(species==='boar'&&mesh===source){
      const visible=mesh.visible;
      mesh.visible=false;
      undo.push(()=>{mesh.visible=visible});
      continue;
    }
    // 蹄腕和鬃毛使用同一截面。变化从掌根之后开始，趾骨、夹点与指尖均保留原坐标。
    if(species==='boar'&&(name==='Boar split hoof'||name==='Boar wrist bristles')){
      const old=mesh.geometry,geo=old.clone(),pos=geo.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        if(z<=.216)continue;
        const t=THREE.MathUtils.smoothstep(z,.216,.318);
        const extension=.105*t;
        const radius=1+.29*t-.135*Math.sin(Math.PI*Math.sqrt(t));
        const cx=-.064-.29*(z-.23),cy=.05+.25*(z-.23);
        pos.setXYZ(i,cx+(x-cx)*radius-.38*extension-.008*Math.sin(Math.PI*t),cy+(y-cy)*radius+.12*extension,z+extension);
      }
      if(name==='Boar split hoof')geo.computeVertexNormals();
      geo.computeBoundingSphere();
      mesh.geometry=geo;
      undo.push(()=>{mesh.geometry=old;geo.dispose()});
      continue;
    }
    const underWrap = name==='Mila bound wrist'||name==='cat paw'||name==='Mage aged hand'||name==='Rogue skin and nails';
    if(mesh!==source&&!underWrap&&name!=='raven original upper sleeve repeat')continue;
    const old=mesh.geometry;
    const p=old.getAttribute('position'),index=old.index;
    const keep:number[]=[];
    for(let i=0;i<(index?.count??p.count);i+=3){
      const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;
      if(Math.min(p.getZ(a),p.getZ(b),p.getZ(c))<fit.cut+.009)keep.push(a,b,c);
    }
    const geo=old.clone();
    if(!underWrap)geo.setIndex(keep);
    // 在布料覆盖的内层压紧缠带和旧袖边，保持手掌到腕部的原始轮廓。
    const pos=geo.getAttribute('position');
    // 仅修改实例的护腕，原手掌、骨骼与抓牌夹点保持不动。
    if(species==='rogue'&&mesh===source)fitRogueBracer(pos);
    const axis=new THREE.Vector3(...fit.slope,1).normalize();
    const center=new THREE.Vector3(...fit.center,fit.cut);
    const delta=new THREE.Vector3();
    for(let i=0;i<pos.count;i++){
      delta.fromBufferAttribute(pos,i).sub(center);
      const depth=delta.dot(axis);
      if(depth<-.041||pos.getZ(i)<.225)continue;
      const tuck=.65*THREE.MathUtils.smoothstep(depth,-.041,.011);
      delta.addScaledVector(axis,-depth).multiplyScalar(1-tuck).addScaledVector(axis,depth).add(center);
      pos.setXYZ(i,delta.x,delta.y,delta.z);
    }
    if(species==='rogue'&&mesh===source)geo.computeVertexNormals();
    mesh.geometry=geo;
    undo.push(()=>{mesh.geometry=old;geo.dispose()});
  }
  const sleeve=sew(fit,species);
  sleeve.name='TailoredSleeve';
  sleeve.matrixAutoUpdate=false;
  sleeve.matrix.multiplyMatrices(source.skeleton.boneInverses[source.skeleton.bones.indexOf(root)]!,source.bindMatrix);
  root.add(sleeve);
  // 释放克隆网格和材质，恢复缓存资源供下次切换使用。
  return ()=>{sleeve.removeFromParent();sleeve.geometry.dispose();sleeve.material.dispose();for(const restore of undo)restore()};
}
