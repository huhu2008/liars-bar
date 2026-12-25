import * as THREE from 'three';

type Point = [number, number, number];
type Socket = [number, number, number];

interface EyeFit {
  eyes: [Point, Point];
  shape: [number, number, number, number];
  iris: number;
  white: number;
  lid: number;
}

// 各眼独立测量内外眼角的深度梯度、上下眼睑坡度和中央弧面高度，按眼宽归一化。
const sockets: Record<string, [Socket, Socket]> = {
  fox: [[.86, .16, .105], [-.81, .05, .095]],
  mage: [[.87, .82, .14], [-1.08, 1.01, .12]],
  // 希拉的外眼角沿颧骨向后收，让侧视时鼻根可以自然挡住远眼。
  rogue: [[.10, .12, .11], [-.14, .065, .10]],
  cat: [[.09, -.1, .052], [-.12, -.12, .052]],
  boar: [[.82, .48, .28], [-.4, -.08, .17]],
  raven: [[.68, .81, .245], [-.32, .42, .12]],
};

/** 面部着色器与眼球共用绑定空间斜率，避免调整一侧后眼窝仍沿用旧角度。 */
export function socketSlopes(species: string) {
  const [left,right]=sockets[species]!;
  return new THREE.Vector4(left[0],left[1],right[0],right[1]);
}

const radius = 1.55;
// 希拉眼眶、角膜和睑缘使用同一椭球深度，中心顶点固定在原有视线高度。
export const rogueCornea = { radius, depth: .86 } as const;

// 上睑下行距离比下睑上行距离长。收拢时以弯曲的睫毛线相接，眼角固定。
// 角膜裁切、上下睑网格和泪膜共用相同的局部坐标，杜绝闭合期间的亮缝。
const lidCurve = `
  uniform vec2 amberEye;
  vec2 lidLimits(float x, vec4 motion, float makeup, float human, float gaze, float catEye, float side) {
    // 按角色眼裂宽度让上下睑在闭眼末段提前贴合，避免残余角膜高光从睑缝漏出。
    float elder=human*(1.-makeup);
    float shut = clamp(motion.x+(elder*.055+catEye*.085+makeup*.064+.052*(amberEye.x+amberEye.y))*smoothstep(.68,.92,motion.x),0.,1.);
    float arc = sqrt(max(0.,1.-x*x));
    float seam = -.16 - (human*.22+catEye*.24)*(1.-x*x);
    // 浪人眼头和眼尾收尖，睑缘与角膜在同一条弧线上闭合。
    arc*=mix(1.,.66+.34*arc,makeup);
    // 浪人保留上挑眼尾，眼睑与角膜共用同一开合曲线。
    // 上睑遮住虹膜上缘，读牌时随眼球下移，回看对手时自然打开。
    // 希拉的静息眼裂按原画收窄，眼球裁切与实体睑缘共用此曲线。
    float top = mix(.91,.442-.082*motion.y+.10*clamp(gaze,-.4,.26),makeup);
    float low = mix(-.91,-.56,makeup);
    // 猫的上睑自然压住虹膜上缘，向下读牌时跟随瞳孔，受惊时短暂睁大。
    top -= catEye*(.339-.193*clamp(motion.y,0.,1.));
    // 法师的眉骨压低上睑，警觉时微张；下睑保持托住虹膜。
    top-=elder*(.13-.095*clamp(motion.y,0.,1.));
    low+=.055*elder;
    // 窄眼角色保留眼角，低头时上睑追随虹膜，下睑只作小幅配合。
    float animal=1.-max(human,catEye);
    float follow=human+.86*catEye+animal*(.76-.18*amberEye.x-.10*amberEye.y);
    float track = clamp(gaze,-.48,.26)*follow;
    vec2 open = vec2(low+.14*track,top+.42*track);
    // 内眼角贴向鼻梁，外侧下睑托住眼球。上下睑一起移动泪点，闭合时没有断口。
    float corner=x*side;
    float inner=makeup*smoothstep(.42,.99,-corner);
    float outer=makeup*smoothstep(.04,.96,corner);
    // 浪人下眼睑在外眼角托起，内侧留出泪阜，闭眼时仍归到原睑缝。
    open.x+=.055*inner+.018*outer;
    // 内半弧更接近原画的圆润开口，睑缘仍在眼角固定。
    // 内眼角坐标可为负，显式平方避免移动端求幂产生无效睑缘。
    float medialOffset=(corner+.37)/.37;
    float medialBow=exp(-medialOffset*medialOffset);
    open.y+=makeup*(.124*(1.-x*x)+.079*medialBow)-.145*inner-.046*outer;
    // 希拉外眼角在原画中上扬。睑缘与角膜共用该开口，闭眼仍回归同一接缝。
    open+=vec2(.032*outer);
    // 让下睑最低点略偏内侧，沿虹膜下方形成宽弧，并在两端收进眼角。
    float lowerBow=max(0.,1.-x*x);
    // 中央下睑保留弧度，两端提前收拢，减少内外眼角露出的巩膜。
    open.x+=makeup*(.125*x*x-.078*lowerBow*(1.-.27*corner));
    open.y-=makeup*(.092+.054*x*x);
    return arc*mix(open,vec2(seam),shut)-.15*inner*arc;
  }
`;

/** 上下眼皮共用一条闭合线，在弧面上滑移，外边缘始终停在眼眶。 */
function makeLids(height: number, slant: number, tint: number, beat: THREE.Vector4, relaxed: boolean, human:boolean, gaze:THREE.Vector2, cat:boolean, outer:number, amber:THREE.Vector2) {
  const geometry = new THREE.BufferGeometry();
  const coordinates: number[] = [];
  const indices: number[] = [];
  const segments = human?40:28;
  const rows=human||cat?8:4;
  for (const sign of [-1, 1]) {
    const base = coordinates.length / 3;
    for (let i = 0; i <= segments; i++) {
      const x = Math.sin((i / segments - .5) * Math.PI);
      for (let row = 0; row <= rows; row++) {
        coordinates.push(x, row / rows, sign);
        if (i < segments && row < rows) {
          const a = base + (rows+1) * i + row;
          indices.push(a, a + rows+1, a + 1, a + 1, a + rows+1, a + rows+2);
        }
      }
    }
  }
  // 浪人上睑外侧的扇形睫毛共用眼皮网格。第三坐标 2、3 表示羽片两边。
  if (relaxed) {
    for(let i=0;i<19;i++){
      const root=outer*(-.46+1.39*i/18+.016*Math.sin(i*4.1));
      const start=coordinates.length/3;
      for(let j=0;j<=4;j++){
        coordinates.push(root,j/4,2,root,j/4,3);
        const n=start+2*j;
        if(j)indices.push(n-2,n-1,n+1,n-2,n+1,n);
      }
    }
    // 下睫仅在外侧成束生长，负编号让它们使用下睑曲线。
    for(let i=0;i<12;i++){
      // 四组长短错开的下睫毛，组间留出湿润睑缘，避免等距的梳齿轮廓。
      const root=outer*(.19+.201*Math.floor(i/3)+.036*(i%3)+.009*Math.sin(i*3.7));
      const start=coordinates.length/3;
      for(let j=0;j<=3;j++){
        coordinates.push(root,j/3,-2,root,j/3,-3);
        const n=start+2*j;
        if(j)indices.push(n-2,n-1,n+1,n-2,n+1,n);
      }
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      amberEye:{value:amber},lashSide:{value:outer}, feline:{value:Number(cat)}, shape: { value: new THREE.Vector3(height, slant, radius) },
      relaxed: { value: Number(relaxed) }, humanEye:{value:Number(human)}, gaze:{value:gaze}, beat: { value: beat }, pigment: { value: new THREE.Color(tint) },
    },
    // 浪人的眼窝有原画眼妆，仅在外缘混合肤色，眼球和睫毛仍由深度缓冲遮挡。
    transparent: relaxed, forceSinglePass: true,
    side: THREE.DoubleSide,
    vertexShader: `
      ${lidCurve}
      uniform float humanEye,feline,lashSide;
      uniform vec2 gaze;
      uniform float relaxed;
      uniform vec3 shape;
      uniform vec4 beat;
      varying vec4 lidCoord;
      void main() {
        float x = position.x;
        float edge = sqrt(max(0., 1. - x*x));
        vec2 limits = lidLimits(x,beat,relaxed,humanEye,gaze.y,feline,sign(shape.y));
        float cover = position.z>0.?limits.y:limits.x;
        float outside = position.z*1.06*edge;
        float y = shape.y*x + shape.x*mix(cover,outside,position.y);
        float distanceToRim = abs(outside-cover)*position.y;
        // 上睑中部保留软组织厚度，睫毛根部略向外翻。
        float bulge = (humanEye+.94*feline)*edge*(.026*sin(position.y*3.14159)+.008*exp(-distanceToRim*15.));
        float z = sqrt(max(0.,shape.z*shape.z-x*x-y*y))+.014+bulge;
        lidCoord=vec4(x,position.y,position.z,distanceToRim);
        // 从上睑开合曲线采样根部，闭眼时顺势前倾，眼尾长于眼头。
        if(position.z< -1.5){
          // 睫毛从下睑湿线外侧向下弯，合眼时跟随下睑抬起。
          float t=position.y;
          float fan=smoothstep(.1,.9,x*lashSide);
          float reach=(.043+.152*fan)*(1.+.31*sin(x*43.));
          float baseY=shape.y*x+shape.x*limits.x;
          float baseZ=sqrt(max(0.,shape.z*shape.z-x*x-baseY*baseY))+.023;
          x+=lashSide*reach*t*(.17+.44*fan)+(position.z+2.5)*.062*(1.-.98*t);
          y=baseY-reach*t*(.69+.22*t);
          // 睫梢轻微前翻，侧视时仍能从下睑曲面露出。
          z=baseZ+.024+reach*t*(1.08-.32*t);
        }else if(position.z>1.5){
          float t=position.y;
          float fan=smoothstep(-.52,.94,x*lashSide);
          float reach=(.044+.28*fan)*(1.+.17*sin(x*53.));
          float baseY=shape.y*x+shape.x*limits.y;
          float baseZ=sqrt(max(0.,shape.z*shape.z-x*x-baseY*baseY))+.022;
          // 睫毛末端保留少许几何宽度，使用渐隐处理亚像素尖端。
          float halfWidth=(.018+.054*fan)*(1.-.86*t);
          x+=lashSide*reach*t*(.20+.92*fan)+(position.z-2.5)*2.*halfWidth;
          // 原画外眼角睫毛上挑，眨眼时仍由同一睑缘带动。
          y=baseY+reach*t*(.24+.60*t-.94*beat.x);
          z=baseZ+reach*t*(1.16-.48*t+.26*beat.x);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.);
      }`,
    fragmentShader: `
      uniform vec3 pigment;
      uniform float relaxed,humanEye,feline,lashSide;
      uniform vec4 beat;
      varying vec4 lidCoord;
      void main() {
        float u=lidCoord.x, v=lidCoord.y;
        float upper=step(0.,lidCoord.z);
        float d=lidCoord.w;
        float edge=sqrt(max(0.,1.-u*u));
        float shade=mix(.16,mix(.65,.93,upper),smoothstep(.0,.45,v));
        vec3 skin=pigment;
        if(humanEye>.5){
          float aa=clamp(fwidth(d)*.6,.012,.16);
          // 内眼角只保留细湿线，外眼角的睫根再渐渐加深。
          float outerLid=smoothstep(-.58,.76,u*lashSide);
          float width=mix(.042+relaxed*(.032*outerLid-.022),.084+.067*relaxed,upper)*edge;
          // 眼线向外侧逐渐加宽，保持原画眼尾的细线，并随眨眼收束。
          float liner=relaxed*upper*smoothstep(-.64,.78,u*lashSide);
          width+=.25*liner*edge;
          width*=1.-.38*relaxed*beat.x;
          float lash=1.-smoothstep(width-aa,width+aa,d);
          float crease=exp(-pow(abs(v-.77+.08*u*u)*12.,2.))*upper*beat.x;
          float fold=sin(3.14159*v)*edge;
          float roll=.30+.39*fold+.12*edge-.052*crease+relaxed*.20*smoothstep(.52,.95,v);
          float tear=(1.-upper)*(1.-smoothstep(.0,.09,abs(d-.073)))*(1.-beat.x);
          // 泪膜反光随像素覆盖率过渡，避免形成一条等宽亮线。
          if(relaxed>.5)tear*=.32+.68*(1.-outerLid);
          float age=mix(.77,.98,relaxed);
          shade=roll*age*mix(.58,1.,edge);
          skin=mix(pigment,vec3(.138,.046,.018),relaxed*upper*smoothstep(.38,.97,v)*.65);
          skin=mix(skin*shade,vec3(.013,.004,.003),lash*mix(.52,.97,upper));
          skin+=tear*vec3(.08,.053,.035)*edge*(1.-.65*relaxed);
          // 上睑从深色睫缘过渡到暖棕眼影，浅褶在眨眼时逐渐展开。
          if(relaxed>.5){
            float creaseAt=.61-.14*u*u+.08*beat.x;
            float groove=1.-smoothstep(.012,.10+fwidth(v),abs(v-creaseAt));
            float velvet=.71+.29*smoothstep(.15,.74,v);
            skin*=1.-upper*edge*(1.-velvet+.29*groove);
            skin+=vec3(.026,.010,.003)*upper*fold*(1.-lash);
            // 下睑外侧睫根逐渐加深，内侧保留湿润的泪线。
            float lowerRoot=(1.-upper)*smoothstep(-.64,.54,u*lashSide)*(1.-smoothstep(.04,.48,d));
            skin*=1.-vec3(.21,.28,.30)*lowerRoot;
            // 泪点附近的下睑受光更亮，向外眼角渐隐，闭眼时跟随泪膜消退。
            skin+=vec3(.115,.066,.042)*tear*(1.-outerLid)*smoothstep(.08,.55,edge);
          }
          // 老年眼皮的浅褶沿睑缘收束，外圈逐渐过渡到原画的深色眼窝。
          if(relaxed<.5){
            float groove=abs(v-.67-.07*sin(u*4.)+.16*u*u);
            float wrinkle=1.-smoothstep(.012,.065+fwidth(v),groove);
            skin*=1.-.23*wrinkle*upper*edge*beat.x-.42*smoothstep(.54,1.,v);
          }
        }else if(feline>.5){
          // 眼窝外侧接深色短毛，内侧受鼻梁暖光，闭合时仅留下细弧线。
          float aa=clamp(fwidth(d)*.55,.012,.12);
          // 金色虹膜上方保留厚睑缘，合眼时收成细线。
          float width=.036+upper*(.042+.065*edge)*(1.-.82*beat.x);
          float rim=1.-smoothstep(width-aa,width+aa,d);
          float fold=sin(v*3.14159)*edge;
          float fiber=sin(93.*u+5.*v+2.*sin(21.*u))*(1.-smoothstep(.012,.034,fwidth(u)));
          float velvet=(.36+.43*fold+.17*edge+.047*fiber)*(.62+.38*edge);
          // 睫缘下方的阴影随开度收窄，避免上眼皮出现亮色硬线。
          // 眼睛睁开时，眉骨投影覆盖上睑外圈，消除两条深边之间突兀的浅色条带。
          velvet*=1.-upper*.49*(1.-smoothstep(.035,.26,d));
          velvet*=1.-upper*.68*smoothstep(.12,.88,v)*(1.-smoothstep(.1,.8,beat.x));
          skin=mix(pigment*velvet*vec3(1.,.89,.77),vec3(.021,.008,.004),.94*rim);
        }else skin*=shade;
        if(lidCoord.z< -1.5)skin=vec3(.046,.015,.007)*(1.+v);
        if(lidCoord.z>1.5)skin=vec3(.011,.004,.003)*(1.+.65*v);
        // 睑缘保持实色，向眉骨和卧蚕过渡。睫毛片使用独立坐标，避免末端随眼皮消失。
        float opacity=1.;
        if(relaxed>.5 && abs(lidCoord.z)<1.5){
          float soft=smoothstep(.31,.94,v)*smoothstep(.035,.17,d);
          // 避免睑缘随皮肤一起变透明，保留眼尾的深色收笔。
          float rootInk=upper*(1.-smoothstep(.19,.38,d))*smoothstep(-.54,.63,u*lashSide);
          // 下眼睑只在接触巩膜的区域保持厚度，向面颊连续淡出。
          float lowerFade=smoothstep(.035,.63,v)*smoothstep(.018,.18,d);
          opacity=1.-mix(lowerFade,soft,upper)*(1.-rootInk);
        }
        if(lidCoord.z< -1.5)opacity=.71-.53*v;
        // 合眼时睫毛转为掠射角，减弱细梢造成的锯齿。
        if(lidCoord.z>1.5)opacity=1.-(.74+.18*beat.x)*smoothstep(.32,1.,v);
        gl_FragColor = vec4(skin,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}

/** 真球体的局部坐标携带虹膜，眼眶和高光分别固定在头部及相机光照空间。 */
function makeGlobe(fit: EyeFit, slant: number, beat: THREE.Vector4, relaxed: boolean, accent: THREE.Vector3,human:boolean,gaze:THREE.Vector2,cat:boolean,amber:THREE.Vector2) {
  const material = new THREE.MeshStandardMaterial({ roughness: .63, metalness: 0 });
  const orientation = new THREE.Matrix3();
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      amberEye:{value:amber},feline:{value:Number(cat)}, globeRotation: { value: orientation }, relaxed: { value: Number(relaxed) }, humanEye:{value:Number(human)}, gaze:{value:gaze},
      shape: { value: new THREE.Vector2(fit.shape[1] / fit.shape[0], slant) },
      irisColor: { value: new THREE.Color(fit.iris) }, sclera: { value: new THREE.Color(fit.white) },
      eyeBeat: { value: beat }, signatureLight: { value: accent },
    });
    // 从被压扁的眼球恢复眼眶的正交坐标，避免左右眼的剪切量改变反光方向。
    shader.vertexShader = 'varying vec3 lens; varying vec3 corneaAxis; varying vec3 localSight; uniform mat3 globeRotation;\n' + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      lens = position;
      mat3 orbitBasis=mat3(modelViewMatrix)*transpose(globeRotation);
      vec3 forward=normalize(orbitBasis[2]);
      vec3 horizontal=normalize(cross(orbitBasis[1],forward));
      vec3 vertical=cross(forward,horizontal);
      vec3 eyePoint=globeRotation*position;
      // 角膜隆起中心随眼球光轴转动，保留眼眶方向对入射角的影响。
      vec2 domeAxis=mix(eyePoint.xy,position.xy,.66);
      mat3 basis=mat3(horizontal,vertical,forward);
      corneaAxis=basis*vec3(domeAxis,.47);
      // 用正交基还原眼球局部视线，避免眼窝缩放改变折射方向。
      localSight=transpose(globeRotation)*transpose(basis)*(-(modelViewMatrix*vec4(position,1.)).xyz);
    `);
    shader.fragmentShader = `
      varying vec3 lens;
      varying vec3 corneaAxis;
      varying vec3 localSight;
      ${lidCurve}
      uniform float humanEye;
      uniform vec2 gaze;
      uniform float relaxed;
      uniform float feline;
      uniform mat3 globeRotation;
      uniform vec3 irisColor, sclera;
      uniform vec2 shape;
      uniform vec4 eyeBeat;
      uniform vec3 signatureLight;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 socket = globeRotation * lens;
      float y = (socket.y - socket.x * shape.y) / shape.x;
      vec2 limits=lidLimits(socket.x,eyeBeat,relaxed,humanEye,gaze.y,feline,sign(shape.y));
      // 在裁切前求像素足迹，避免远座的高光随亚像素移动突然消失。
      float footprint=clamp(max(length(dFdx(socket.xy)),length(dFdy(socket.xy))),.005,.85);
      if (dot(vec2(socket.x,y),vec2(socket.x,y)) > 1. || socket.z < 0. ||
          y > limits.y || y < limits.x || eyeBeat.x>.998) discard;
      float r = length(lens.xy) * mix(1., 1.12, relaxed);
      float spokes = sin(atan(lens.y,lens.x)*34. + r*14.);
      vec3 iris = irisColor * (.91 + spokes*.07) * (1. - .74*smoothstep(.4,.66,r));
      // 其余角色保留圆瞳。
      float pupil = length(lens.xy);

      iris *= .035 + .965*smoothstep(.31,.38,pupil);
      diffuseColor.rgb = mix(iris,sclera,smoothstep(.60,.70,r)) * (.84 - .53*smoothstep(-.48,.74,y));
      if(amberEye.x+amberEye.y>.5){
        // 帽檐与眉弓在虹膜上方投影，底缘反射桌面暖光。瞳孔始终保留暗芯。
        float aa=min(.23,.54*footprint);
        float ring=smoothstep(.335-aa,.385+aa,r)*(1.-smoothstep(.57-aa,.75+aa,r));
        float under=1.-smoothstep(-.49,.21,lens.y);
        float fibers=spokes*(1.-smoothstep(.025,.115,footprint));
        vec3 tint=mix(vec3(.425,.143,.037),vec3(.88,.242,.023),amberEye.x);
        float shade=.53+.47*smoothstep(.0,.49,limits.y-y);
        vec3 eyeBase=mix(vec3(.009,.005,.003),sclera*.56,smoothstep(.63,.84,r));
        diffuseColor.rgb=shade*(eyeBase+tint*ring*(.62+.39*under+.092*fibers));
      }
      if(feline>.5){
        // 深色角膜缘与上睑投影沿球面变化，虹膜下半部保留原画的琥珀色透光。
        float rim=1.-smoothstep(.52,.76,r);
        float sun=1.-smoothstep(-.42,.11,lens.y);
        float fibers=sin(atan(lens.y,lens.x)*53.-r*6.);
        // 下半部呈麦芽金色，远景滤掉细密放射纹。
        float detail=1.-smoothstep(.025,.115,footprint);
        vec3 honey=irisColor*vec3(1.,1.35,1.06)*(.52+.53*sun+detail*(.065*spokes+.04*fibers))*(.18+.82*rim);
        // 酒馆暗光下仍保留竖椭圆轮廓。收缩只改变宽度，瞳孔尖端随曲率自然收拢。
        vec2 axis=lens.xy*vec2(1.13+1.22*signatureLight.x,.88);
        float pupilEdge=length(axis)+.32*abs(axis.x*axis.y);
        float blur=clamp(fwidth(pupilEdge)*.72,.022,.085);
        honey*=.023+.977*smoothstep(.394-blur,.394+blur,pupilEdge);
        // 阴影贴着活动的上眼睑，减轻睁眼时的亮圆环。
        float lidShade=(.78-.54*smoothstep(-.32,.63,y))*(.51+.49*smoothstep(.0,.36,limits.y-y));
        diffuseColor.rgb=mix(honey,sclera,smoothstep(.69,.81,r))*lidShade;
      }
      if(humanEye>.5 && relaxed<.5){
        // 法师的棕金虹膜在上睑下形成投影，保留瞳孔暗芯和下缘反光。
        float aa=clamp(footprint*.45,.018,.13);
        float fiber=spokes*(1.-smoothstep(.02,.1,footprint));
        float rim=smoothstep(.28-aa,.32+aa,r)*(1.-smoothstep(.50,.62,r));
        vec3 hazel=irisColor*(.013+rim*(.53+.37*(1.-smoothstep(-.33,.08,lens.y))+.09*fiber));
        float shadow=(.88-.44*smoothstep(-.38,.52,y))*(.52+.48*smoothstep(0.,.39,limits.y-y));
        diffuseColor.rgb=mix(hazel,sclera*.66,smoothstep(.60-aa,.67+aa,r))*shadow;
      }
      if (relaxed > .5) {
        // 眼睑投影沿上眼线移动，虹膜上缘压暗，避免眼白与虹膜在暗处像平面贴纸。
        float shadow = smoothstep(-.67,.55,y);
        float lidShadow=smoothstep(.0,.44,limits.y-y);
        // 虹膜下缘保留暖色透光，瞳孔与眼白分别压暗，避免高光把眼白冲成亮环。
        float aa=clamp(.46*footprint,.014,.09);
        // 以略高于眼裂中线的光轴安放虹膜，让下方金色弧带露出，保持眼球随骨骼转动。
        // 角膜下的虹膜近似为浅平面，视线折入后求交。边缘厚度平滑归零，保持角膜缘连续。
        vec3 incoming=refract(-normalize(localSight),normalize(lens),1./1.376);
        float chamber=.112*(1.-smoothstep(.55,.83,length(lens.xy)));
        vec2 irisPoint=lens.xy+incoming.xy*(chamber/max(.42,-incoming.z))-vec2(0.,.079);
        // 按原画眼距约 160 像素、虹膜直径约 35 像素校准，瞳孔和虹膜保持同轴。
        float irisR=length(irisPoint)*1.49;
        float ring = smoothstep(.278-aa,.327+aa,irisR) * (1. - smoothstep(.48,.635,irisR));
        float caustic = 1. - smoothstep(-.23,.025,irisPoint.y);
        // 压低直射光下的黄圈，保留朝下的浅棕色虹膜纹理。
        // 暖色透光集中在虹膜下缘，随瞳孔一起转动；上眼睑投影仍以眼眶为准。
        // 瞳孔和放射纹共用光轴，像素不足时依照圆周上的采样距离滤掉细纹。
        float polar=atan(irisPoint.y,irisPoint.x+.00001);
        float grain=sin(polar*19.+1.3*sin(7.*polar)+irisR*6.);
        float filaments=sin(polar*47.+grain*.8-irisR*5.);
        float visible=1.-smoothstep(.012,.062,footprint);
        float rays=grain*.125*visible+filaments*.092*(1.-smoothstep(.008,.032,footprint));
        // 原画虹膜上缘偏深棕，下缘才出现琥珀光，转动时保留这种层次。
        vec3 irisTint=mix(vec3(.83,.66,.56),vec3(1.,.91,.80),caustic);
        vec3 amber = irisColor * irisTint * (.014 + ring * (.37 + .59 * caustic + rays));
        // 虹膜下沿的琥珀透光沿半径收拢，随虹膜转动，远景按像素覆盖率衰减。
        float arcGlow=exp(-pow(abs(irisR-.449)*13.,2.))*caustic;
        amber+=vec3(.066,.044,.011)*ring*arcGlow;
        // 眼白在两侧眼角被眼窝遮蔽，上睑遮光随眨眼移动，虹膜下沿保留环境光。
        float canthus=smoothstep(.44,.99,abs(socket.x));
        float lidDistance=min(limits.y-y,y-limits.x);
        float bounce=smoothstep(.0,.32,lidDistance);
        vec3 ivory=sclera*vec3(.77,.81,.86)*(.43+.55*bounce)*(1.-.56*canthus);
        diffuseColor.rgb = mix(amber, ivory, smoothstep(.59,.69,irisR)) * (.93 - .50 * shadow) * (.39+.61*lidShadow) *
          (1. - .44 * pow(abs(socket.x), 3.));
        // 泪阜在鼻侧眼角，沿睑缘收尖，随眼球裁切和眨眼遮挡。
        float nasal=-socket.x*sign(shape.y);
        float duct=smoothstep(.67,.93,nasal-.22*abs(y+.15));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.047,.031),duct);
        float meniscus=1.-smoothstep(.0,.115,abs(y-limits.x));
        // 原画内眦湿线短而清晰，亮带沿下睑向中央衰减。
        float wetCorner=smoothstep(.26,.79,nasal)*(1.-smoothstep(.88,1.,nasal));
        diffuseColor.rgb+=vec3(.060,.039,.026)*meniscus*wetCorner;

      }
    `).replace('#include <opaque_fragment>', 'outgoingLight = diffuseColor.rgb * min(vec3(1.7), reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.004))) + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n#include <opaque_fragment>').replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      // 角膜高光随相机方向移动，眼球本身不会把反光点一起拖走。
      vec3 reflection = reflect(-normalize(vViewPosition), normal);
      float glint = pow(max(0.,dot(reflection,normalize(vec3(-.36,.51,1.)))),76.);
      float lamp = 1. - smoothstep(.014,.085,length(socket.xy - vec2(-.14,.084) + .045 * normal.xy));
      if(amberEye.x+amberEye.y>.5){
        float spread=.056+.49*footprint;
        vec2 delta=socket.xy-vec2(-.14,.084)+.045*normal.xy;
        lamp=exp(-dot(delta,delta)/(spread*spread))*.064/spread;
      }
      // 浪人小眼裂内的烛光按像素覆盖率过滤，远座摊开光斑但不放大总亮度。
      if(relaxed>.5){
        // 用视线和左上方主灯的半程向量确定角膜亮点，灯芯与暖晕各自按像素面积过滤。
        vec3 halfRay=normalize(normalize(vViewPosition)+normalize(vec3(.29,.38,1.)));
        vec3 deviation=normalize(corneaAxis)-halfRay;
        float distance2=dot(deviation,deviation);
        float blur=.58*footprint*footprint;
        float core=.0052+blur;
        float halo=.012+blur;
        lamp=exp(-distance2/core)*.0102/core+exp(-distance2/halo)*.0024/halo;
        // 掠射角下高光在角膜边缘衰减，避免眼白上形成独立亮点。
        lamp*=smoothstep(.0,.17,limits.y-y)*(1.-smoothstep(.30,.44,length(lens.xy-vec2(0.,.035))));
        glint*=.34;
      }
      // 眼光在角膜遮罩内扫过，闭眼时一并被裁切。
      float sweep = 1. - smoothstep(.04,.28,abs(socket.x - socket.y*.28 - signatureLight.z));
      totalEmissiveRadiance += vec3(1.5,.42,.045) * signatureLight.y * (1.-smoothstep(.15,.78,r))
        + vec3(.45,.83,1.15) * sweep * max(.0,1.-abs(signatureLight.z));
      // 下眼睑的薄泪膜与窗光随视角变化，眨眼时在前面的眼裂裁切内收起。
      float wet = 1.-smoothstep(.01,.077,abs(y-limits.x));
      float windowDot = pow(max(0.,dot(reflection,normalize(vec3(.45,.21,1.)))),122.);
      // 野猪眼球斜度大，压窄侧窗反光，避免侧看时整颗瞳孔泛灰。
      windowDot=mix(windowDot,.55*windowDot*windowDot,amberEye.y);
      // 希拉只保留侧窗的小范围倒影，抑制瞳孔上的蓝灰光幕。
      windowDot=mix(windowDot,.23*windowDot*windowDot,relaxed);
      totalEmissiveRadiance += vec3(.57,.70,.84)*(.19*windowDot+.073*wet*(1.-abs(socket.x)));
      totalEmissiveRadiance += diffuseColor.rgb * eyeBeat.w + vec3(.86,.75,.59)*(glint*.17 + lamp*.48) * mix(1., .68, relaxed);
    `);
  };
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), material), orientation };
}

// 视线先落点，眼睑的软组织随后到位。单位为秒，角色共用同一时间轴。
const lidDelay:Record<string,number>={cat:.029,fox:.037,raven:.033,rogue:.042,boar:.054,mage:.064};

/** 对两帧间线性变化的视线积分，避免低帧率下眼皮与眼球同时跳到目标。 */
export function makeLidFollower(species:string){
  const delay=lidDelay[species]??.04;
  let last=0,current=0;
  // 暂停时不更新上一帧目标，恢复后从原位置连续运动。
  return function follow(target:number,dt:number){
    if(dt<=0)return current;
    const step=dt/delay,weight=-Math.expm1(-step);
    current+=(last-current)*weight+(target-last)*(1-weight/step);
    last=target;
    return current;
  };
}

/** 由头骨逆绑定矩阵恢复面部原点。蒙皮动画和视线转动分别在父子空间执行。 */
export function createEyeRig(face: THREE.SkinnedMesh, species: string, fit: EyeFit, beat: THREE.Vector4, shift=0) {
  const skeleton = face.skeleton;
  const headName = species === 'fox' ? 'mixamorigHead' : species === 'rogue' && !shift ? 'SeatedHeadPivot' : 'head';
  const index = skeleton.bones.findIndex(bone => bone.name === headName);
  if (index < 0) return;
  const width = fit.shape[0];
  const height = fit.shape[1] / width;
  const accent = new THREE.Vector3(0, 0, -1);
  const human=species==='rogue'||species==='mage';
  const gaze=new THREE.Vector2();
  const followLids=makeLidFollower(species);
  // 乌鸦与野猪的眼裂在桌边只有数像素，着色与眼睑必须共用收口时刻。
  const amber=new THREE.Vector2(Number(species==='raven'),Number(species==='boar'));
  const eyes = fit.eyes.map(([x, y, z], side) => {
    const [dx, dy, lift] = sockets[species][side]!;
    const slant = side ? fit.shape[3] : -fit.shape[2];
    const socket = new THREE.Group();
    socket.name = side ? 'EyeSocketRight' : 'EyeSocketLeft';
    socket.matrixAutoUpdate = false;
    // 保留原眼形宽高及眼角深度，控制球体从面部露出的弧度。
    const depth=species==='rogue'?rogueCornea.depth:.62;
    socket.matrix.set(
      width, 0, 0, x,
      0, width, 0, y,
      width * dx, width * dy, width * depth, z + shift + width * (lift - radius * depth),
      0, 0, 0, 1,
    );
    socket.matrix.premultiply(face.bindMatrix).premultiply(skeleton.boneInverses[index]!);
    const eyelid=beat.clone();
    const globe = makeGlobe(fit, slant, eyelid, species === 'rogue', accent,human,gaze,species==='cat',amber);
    const lids = makeLids(height, slant, fit.lid, eyelid, species === 'rogue',human,gaze,species==='cat',side?1:-1,amber);
    globe.mesh.name = 'Cornea';
    lids.name = 'Eyelids';
    socket.add(globe.mesh, lids);
    skeleton.bones[index]!.add(socket);
    return { socket, globe, lids, eyelid, side };
  });
  const center=new THREE.Vector3(), other=new THREE.Vector3(), ray=new THREE.Vector3();
  const inverse=new THREE.Matrix4();
  // 近看时虹膜中心最多移动到眼裂半宽的 46%。
  const nearLimit=.46;
  let convergence=0;
  return {
    /** 读取已渲染的眼眶矩阵，避免在本帧骨骼叠加尚未结束时采到半成品。 */
    locate(out:THREE.Vector3){
      center.setFromMatrixPosition(eyes[0]!.socket.matrixWorld);
      other.setFromMatrixPosition(eyes[1]!.socket.matrixWorld);
      out.copy(center).lerp(other,.5);
    },
    /** 反解各自的眼眶变换。眼球共用扫视方向，按左右眼到目标的夹角分配水平内转。 */
    aim(target:THREE.Vector3, out:THREE.Vector2, near=false){
      out.set(0,0);
      let difference=0;
      for(const {socket,side} of eyes){
        inverse.copy(socket.matrixWorld).invert();
        ray.copy(target).applyMatrix4(inverse);
        if(ray.z<=0)return false;
        // 先逐眼限制可达角度，再求中线。单眼触及边缘时不把超出部分转移给另一眼。
        const desired=Math.atan2(ray.x,ray.z)*radius;
        const yaw=(near ? THREE.MathUtils.clamp(desired,-nearLimit,nearLimit) : desired)*.5;
        out.x+=yaw;
        difference+=side ? -yaw : yaw;
        out.y+=Math.atan2(ray.y,Math.hypot(ray.x,ray.z))*radius*.5/height;
      }
      // 近处按两眼真实射线分配内转。斜眼眶在侧视时放大差值，给虹膜离眼角留出余量。
      // 远处听牌仍限制在眼宽的百分之九内，避免转头途中出现短暂的对眼。
      convergence=THREE.MathUtils.clamp(difference,0,near ? .31 : .09);
      return true;
    },
    get convergence(){return convergence;},
    /** 只转动球体，眼皮闭合线跟着眼眶保留在骨骼空间。 */
    look(offset: THREE.Vector2, pulse = 0, sweep = -1, closure?: THREE.Vector2, inward=0, reading=0, dt=0) {
      // 角膜裁切和实体睑缘共享延迟后的位移，眼球转动仍直接采用本帧目标。
      gaze.set(offset.x,followLids(offset.y,dt));
      accent.set(species === 'cat' ? pulse : 0, species === 'raven' ? pulse : 0, species === 'rogue' ? sweep : -1);
      for (const { globe,eyelid,side } of eyes) {
        // 眼球裁切和真实眼睑始终读取同一侧信号，闭眼时杜绝高光漏出。
        eyelid.copy(beat);
        eyelid.x=closure?.getComponent(side)??beat.x;
        // 远望保留共同方向。近距侧读时只约束触及眼角的那只眼，另一眼继续看牌。
        const shift=Math.min(inward,Math.max(0,.375-Math.abs(offset.x)));
        const sign=side ? -1 : 1;
        const independent=THREE.MathUtils.clamp(offset.x+sign*inward,-nearLimit,nearLimit);
        const yaw=THREE.MathUtils.lerp(offset.x+sign*shift,independent,reading);
        globe.mesh.rotation.set(-offset.y * height / radius, yaw / radius, 0, 'YXZ');
        globe.mesh.updateMatrix();
        globe.orientation.setFromMatrix4(globe.mesh.matrix);
      }
    },
    /** 退出牌桌时逐眼归还几何体与着色器资源。 */
    dispose() {
      for (const { socket, globe, lids } of eyes) {
        socket.removeFromParent();
        for (const mesh of [globe.mesh, lids]) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      }
    },
  };
}
