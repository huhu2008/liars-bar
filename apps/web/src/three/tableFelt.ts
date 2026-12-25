import * as THREE from 'three';

// 每个花色由自身轮廓定义，不依赖浏览器字体，不随牌桌透视产生字形替换。
const suits = [
  'M0 -58 C-16 -35 -49 -20 -49 7 C-49 35 -17 39 -6 21 Q-7 42 -23 51 L23 51 Q7 42 6 21 C17 39 49 35 49 7 C49 -20 16 -35 0 -58Z',
  'M0 -29 C-13 -61 -54 -51 -54 -16 C-54 11 -18 30 0 56 C18 30 54 11 54 -16 C54 -51 13 -61 0 -29Z',
  'M0 -61 L44 0 L0 61 L-44 0Z',
  'M-15 -12 C-48 -69 48 -69 15 -12 C66 -29 63 54 7 24 Q8 42 22 53 H-22 Q-8 42 -7 24 C-63 54 -66 -29 -15 -12Z',
];

/** 四枚描金花饰共用一张小图集，留白和多级纹理过滤可防止远端细线闪动。 */
function suitAtlas(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='black';ctx.fillRect(0,0,1024,256);
  suits.forEach((path,index)=>{
    ctx.save();
    ctx.translate(128+256*index,128);
    ctx.fillStyle=ctx.strokeStyle='white';
    ctx.lineJoin='round';
    const suit=new Path2D(path);
    ctx.fill(suit);
    ctx.save();
    ctx.scale(.73,.73);
    ctx.lineWidth=3.5;
    ctx.strokeStyle='black';
    ctx.stroke(suit);
    ctx.restore();
    // 对称卷草、菱钉和两道不闭合的金边围住花色，避免挡住牌面。
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      ctx.lineWidth=3.5;
      ctx.stroke(new Path2D('M10 -79 C27 -57 64 -64 70 -19 C72 -3 91 0 103 -7 C102 11 83 17 72 7 C61 49 42 51 9 77'));
      ctx.lineWidth=2;
      ctx.stroke(new Path2D('M31 -73 Q76 -61 79 -24 C82 -12 96 -16 91 -24 C87 -30 82 -23 88 -21 M24 73 Q66 55 77 19'));
      ctx.restore();
    }
    for(const y of [-88,88])ctx.fill(new Path2D('M0 '+(y-10)+' l7 10 -7 10 -7 -10Z'));
    ctx.restore();
  });
  const texture=new THREE.CanvasTexture(canvas);
  texture.flipY=false;
  texture.anisotropy=4;
  return texture;
}

/** 可重复的双通道绒毛密度。局部坐标固定，镜头运动时由 mip 层级自然消退。 */
function napTexture(){
  const data=new Uint8Array(256*256*2);
  let seed=187;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const texture=new THREE.DataTexture(data,256,256,THREE.RGFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

/** 以桌心为原点重绘绒布内圈。先恢复原布色，再由收藏材质着色，最后压上金箔。 */
export function dressFelt(mat:THREE.MeshStandardMaterial,detail:boolean){
  const ink=suitAtlas(),nap=detail?napTexture():null;
  mat.addEventListener('dispose',()=>{ink.dispose();nap?.dispose()});
  const compile=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-felt-inlay-'+Number(detail);
  mat.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer);
    shader.uniforms.feltInk={value:ink};
    if(nap)shader.uniforms.feltNap={value:nap};
    shader.vertexShader='varying vec3 feltPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n feltPoint=position;');
    shader.fragmentShader='varying vec3 feltPoint;uniform sampler2D feltInk;uniform sampler2D feltNap;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // 原桌中心略偏离模型原点，平面宽度由 GLB 的实际边界决定。
        vec2 p=feltPoint.xz*2.24268+vec2(.00895,.00833);
        float radius=length(p);
        vec3 original=diffuseColor.rgb;
        float cloth=(1.-smoothstep(1.57,1.61,length(p*vec2(1.,.965))))*smoothstep(.53,.57,feltPoint.y);
        ${detail?`
        vec2 nap=texture2D(feltNap,p*vec2(2.9,4.7)).rg-.5;
        float mottling=texture2D(feltNap,p*.049).r-.5;
        `:`
        vec2 nap=vec2(0.);
        float mottling=0.;
        `}
        float fibers=.34*nap.r+.19*nap.g+.085*mottling;
        // 保留原绒布的明暗云纹，排除旧印花的黄色和中央拼缝。
        float clean=smoothstep(.05,.32,(original.g-original.r)/max(.001,original.g));
        float dye=mix(.014,clamp(original.g*.68,.011,.017),clean*.52);
        diffuseColor.rgb=mix(original,dye*vec3(.107,1.,.51)*(1.+fibers),cloth);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // 沿四个桌边折叠坐标，每个座位正对一个花色，转角留出完整双金线。
        bool lateral=abs(p.x)>abs(p.y);
        vec2 q=lateral?vec2(-p.y,p.x):p;
        float index=lateral?(q.y>0.?1.:3.):(q.y>0.?2.:0.);
        if(q.y<0.)q=-q;
        vec2 local=(q-vec2(0.,1.251))/.379+.5;
        float icon=texture2D(feltInk,vec2((index+clamp(local.x,.01,.99))*.25,clamp(local.y,.01,.99))).r;
        // 在图集分区之外显式清零，防止对角线两侧的导数跨区取到最小 mip。
        icon*=1.-smoothstep(.435,.49,max(abs(local.x-.5),abs(local.y-.5)));
        float aa=clamp(.57*fwidth(radius),.00032,.012);
        float edge=abs(radius-1.46);
        float border=1.-smoothstep(.005-aa,.005+aa,edge);
        float fine=1.-smoothstep(.0017-aa,.0017+aa,abs(radius-1.427));
        float printMask=max(icon,max(border,fine*.72));
        vec3 foil=vec3(.34,.183,.048)*(1.+.23*nap.g+.17*mottling);
        diffuseColor.rgb=mix(diffuseColor.rgb,foil,cloth*printMask);
        roughnessFactor=mix(roughnessFactor,mix(.94,.48,printMask)+.05*nap.r,cloth);
        metalnessFactor=mix(metalnessFactor,.39*printMask,cloth);
        // 木边沿用原贴图，只给原有擦痕增加方向性反光。
        float wood=smoothstep(.012,.085,original.r-original.g)*(1.-smoothstep(.36,.65,original.r))*(1.-cloth);
        float stripe=dot(feltPoint.xz,vec2(39.,371.));
        float scar=smoothstep(.9,.999,sin(stripe))*smoothstep(.25,.89,sin(dot(feltPoint.xz,vec2(28.,19.))))*(1.-smoothstep(.4,2.6,fwidth(stripe)));
        roughnessFactor=mix(roughnessFactor,.53+.23*scar,wood);
        diffuseColor.rgb+=vec3(.074,.036,.015)*scar*wood;
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // 密绒的高光被短纤维吸收，铜扣与箔印保持原有光泽。
        float sheen=1.-.91*cloth*(1.-printMask);
        material.specularColor*=sheen;
        material.specularColorBlended*=sheen;
      `);
  };
}
