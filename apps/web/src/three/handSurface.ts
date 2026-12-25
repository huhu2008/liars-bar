import {Mesh,MeshStandardMaterial,type Object3D} from 'three';

/** 原画护腕的斜绕带与三颗铜铆钉。输入沿腕长度、横向距离和皮革底色，输出皮色与铜面遮罩。 */
export const ridingStrap=`
  vec4 ridingTrim(vec2 uv,vec3 hide){
    float along=uv.x;
    float across=uv.y+.008-.18*along;
    float aa=clamp(max(fwidth(across),fwidth(along)),.00025,.009);
    float fade=1.-smoothstep(.003,.009,aa);
    // 斜带从纵向压条下穿过，压暗两侧切边，保留皮革自身颗粒。
    float wrap=abs(along-.031+.43*across);
    float strap=abs(across);
    float edge=1.-smoothstep(.006,.006+aa,wrap);
    vec3 color=hide*(1.-.6*(1.-smoothstep(.007,.012,wrap)));
    color=mix(color,hide*1.48,edge);
    color*=.47+.53*smoothstep(.009,.015,strap);
    float panel=1.-smoothstep(.008,.008+aa,strap);
    color=mix(color,hide*1.27,panel);
    color+=vec3(.092,.036,.011)*fade*(1.-smoothstep(.00035,.00085+aa,abs(strap-.007)));
    // 三枚圆头钉分别落在护腕头、中、尾，近景保留暗座、铜边与偏心高光。
    float row=clamp(floor((along-.011)/.023+.5),0.,2.);
    vec2 p=vec2(across,along-.011-row*.023);
    float r=length(p);
    float cap=1.-smoothstep(.0035,.0035+aa,r);
    color*=.32+.68*smoothstep(.004,.006+aa,r);
    vec3 gold=vec3(.53,.229,.046)*(.61+.45*smoothstep(.001,.0036,r));
    gold+=vec3(.72,.5,.21)*fade*(1.-smoothstep(.0003,.0019+aa,length(p-vec2(-.001,.0013))));
    float area=smoothstep(.001,.006,along)*(1.-smoothstep(.062,.07,along));
    return vec4(mix(hide,mix(color,gold,cap),area),cap*area);
  }
`;

/** 写在原手模绑定空间，保证皮肤纹理、指关节折痕随手指运动，不在屏幕空间游移。 */
export function dressHumanGrip(model:Object3D,elder:boolean){
 const release={value:0};
 const cleanup:Array<()=>void>=[];
 model.traverse(mesh=>{
  if(!(mesh instanceof Mesh)||!(mesh.material instanceof MeshStandardMaterial))return;
  const original=mesh.material;
  const skin=original.name===(elder?'Mage aged hand':'Rogue skin and nails');
  const cuff=original.name===(elder?'mage-reference-surface':'rogue-reference-surface');
  if(!skin&&!cuff)return;
  const local=original.clone();
  local.customProgramCacheKey=()=>'grip-surface-'+original.name;
  local.onBeforeCompile=shader=>{
   shader.uniforms.gripRelease=release;
   shader.vertexShader='varying vec3 handRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhandRest=position;');
   // 指甲和皮肤的高光分开。指腹只有在夹持时轻微褪色，离手后回到原肤色。
   const grain=skin?`
     vec3 finger=handRest-vec3(-.016,.019,.132);
     float along=dot(finger.xz,vec2(.682,-.731));
     float across=dot(finger.xz,vec2(.731,.682));
     float thumb=(1.-smoothstep(.017,.028,abs(across)))*smoothstep(-.004,.014,handRest.y);
     float nail=(1.-smoothstep(.82,1.,length(vec2((along-.031)/.019,across/.012))))*thumb;
     float fold=along+.004*cos(across*97.);
     float joint=exp(-pow(abs(fold)/.0022,2.))+.48*exp(-pow(abs(fold+.006)/.0016,2.));
     float detail=1.-smoothstep(.001,.006,fwidth(along));
     float pore=fract(sin(dot(floor(handRest*790.),vec3(17.2,38.7,59.1)))*4738.);
     diffuseColor.rgb*=1.+(pore-.5)*detail*.085;
     diffuseColor.rgb*=1.-joint*thumb*detail*${elder?'.28':'.17'};
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.07,1.17,1.21),nail*(1.-.48*gripRelease));
     // 皮肤色差锁在绑定空间，远处淡出细纹，避免移动中闪烁。
     float palm=1.-smoothstep(.19,.227,handRest.z);
     float flush=thumb*exp(-abs(along-.014)*52.)*(.58+.42*gripRelease);
     float mottling=sin(handRest.x*181.+sin(handRest.z*236.))*sin(handRest.z*173.);
     diffuseColor.rgb*=mix(vec3(1.),${elder?'vec3(.93,1.015,1.07)':'vec3(1.14,1.045,.98)'},palm);
     diffuseColor.rgb*=1.+palm*detail*mottling*${elder?'.085':'.025'};
     diffuseColor.rgb*=1.+flush*vec3(.11,-.065,-.045);
     ${elder?`
     // 法师手背的肤色层次随原有骨骼运动，避开甲床、指腹和衣袖。
     float backSkin=smoothstep(.001,.024,handRest.y)*(1.-smoothstep(.295,.36,handRest.z))*(1.-nail);
     float wrist=handRest.z-.18;
     float tendon=handRest.x+.052+.39*wrist+.007*sin(wrist*44.);
     // 拇指根部两条浅静脉在腕部合流，分叉沿肌腱走向渐隐。
     float branch=tendon-.023*smoothstep(-.021,.059,-wrist);
     float veinDist=min(abs(tendon),abs(branch+.003*sin(wrist*65.)));
     float vein=(1.-smoothstep(.001,.007,veinDist))*smoothstep(.13,.20,handRest.z);
     vec2 spotUv=handRest.xz*68.+handRest.y*vec2(12.,-21.);
     vec2 cell=floor(spotUv);
     vec3 seed=fract(sin(vec3(dot(cell,vec2(23.,57.)),dot(cell,vec2(59.,37.)),dot(cell,vec2(31.,17.))))*1783.);
     vec2 spotDelta=fract(spotUv)-.23-.54*seed.xy;
     float ageSpot=(1.-smoothstep(.035,.13+.11*seed.z,length(spotDelta)))*smoothstep(.54,.85,seed.z);
     // 关节细褶弯向指节两侧，抬指时减弱折痕。
     float seam=fold+.0012*sin(across*318.);
     float fineWrinkle=exp(-abs(seam+.012)*720.)+.7*exp(-abs(seam-.005)*950.);
     diffuseColor.rgb*=1.-backSkin*(vein*vec3(.23,.065,.034)+ageSpot*detail*vec3(.27,.43,.49)
       +thumb*fineWrinkle*detail*(.32-.11*gripRelease));
     `:''}
     // 甲缘和甲根保留浅色弧线，放开时甲床恢复血色。
     float edge=smoothstep(.039,.048,along)+.44*(1.-smoothstep(.014,.021,along+.003*cos(across*150.)));
     diffuseColor.rgb+=nail*edge*vec3(.11,.085,.065);
     float polish=nail;
   `:`
     vec2 grainUv=vec2(handRest.x+.34*handRest.z, handRest.z-.34*handRest.x);
     float density=1.-smoothstep(.001,.006,max(fwidth(grainUv.x),fwidth(grainUv.y)));
     float rib=sin(grainUv.x*920.)*sin(grainUv.y*843.);
     diffuseColor.rgb*=1.+density*rib*.095;
     float polish=0.;
   `;
   // 以手腕轴向为基准，出牌与握枪共用桌边的深色皮面、铜边和浅色缝线。
   const bracer=elder?'':`
     vec3 wristAxis=normalize(vec3(-.58,.36,1.));
     vec3 wristLocal=handRest-vec3(-.152,.013,.270);
     float lengthwise=dot(wristLocal,wristAxis);
     float transverse=dot(wristLocal,normalize(vec3(1.,0.,.58)));
     float aa=max(fwidth(lengthwise),.00035);
     float band=smoothstep(-.014-aa,-.014+aa,lengthwise);
     float edgeLine=1.-smoothstep(.0012,.0012+aa,abs(lengthwise+.008));
     float threadLine=1.-smoothstep(.0007,.0007+aa,abs(lengthwise+.002));
     float stitches=threadLine*step(.36,fract(transverse*110.))*(1.-smoothstep(.002,.006,fwidth(transverse)));
     float ridges=sin(transverse*713.+lengthwise*112.)*sin(lengthwise*375.);
     vec3 leather=vec3(.062,.023,.009)*(1.+.15*ridges*(1.-smoothstep(.002,.005,aa))+.12*cos(lengthwise*148.));
     leather+=vec3(.34,.159,.046)*(edgeLine+.6*stitches);
     vec4 trim=ridingTrim(vec2(lengthwise,transverse),leather);
     diffuseColor.rgb=mix(diffuseColor.rgb,trim.rgb,band);
     polish=max(polish,trim.a);
   `;
   shader.fragmentShader=(elder?'':ridingStrap)+'uniform float gripRelease; varying vec3 handRest;\n'+shader.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\n'+grain+bracer)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.37,polish);');
  };
  mesh.material=local;
  cleanup.push(()=>{mesh.material=original;local.dispose()});
 });
 return {release,dispose:()=>cleanup.forEach(fn=>fn())};
}

/** 桌边手背的皱纹跨过手腕大面时降低对比，指节与指甲保留原图细节。 */
export function dressMagePalm(model:Object3D){
  const restore:Array<()=>void>=[];
  model.traverse(mesh=>{
    if(!(mesh instanceof Mesh)||mesh.material.name!=='Mage aged hand')return;
    const original=mesh.material as MeshStandardMaterial;
    const skin=original.clone();
    skin.customProgramCacheKey=()=>'mage-table-palm';
    skin.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 baseSkin=diffuseColor.rgb;
        #include <map_fragment>
        #ifdef USE_MAP
          float palm=1.-smoothstep(.155,.17,vMapUv.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,baseSkin*vec3(.78,.625,.52),palm*.8);
        #endif
      `);
    };
    mesh.material=skin;
    restore.push(()=>{mesh.material=original;skin.dispose()});
  });
  return ()=>restore.forEach(fn=>fn());
}

/** 以原始蒙皮坐标区分鸟足鳞片和分蹄角质，材质只属于当前持牌实例。 */
export function dressAnimalGrip(model:Object3D,species:'raven'|'boar'){
  const bird=species==='raven';
  const cleanup:Array<()=>void>=[];
  // 只处理趾骨网格，避开独立羽毛、鬃毛和袖口。
  model.traverse(node=>{
    const mesh=node as Mesh;
    if(!mesh.isMesh||Array.isArray(mesh.material))return;
    const source=mesh.material as MeshStandardMaterial;
    if(source.name!==(bird?'Raven slate talons':'Boar split hoof'))return;
    const surface=source.clone();
    surface.customProgramCacheKey=()=>source.customProgramCacheKey()+'-keratin-'+species;
    // 纹理沿趾根至趾尖展开，细节小于一个屏幕像素时降低对比度。
    surface.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer);
      shader.vertexShader='varying vec3 digitRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ndigitRest=position;');
      const pattern=bird?`
        // 中趾伸出较远，左右趾依各自趾轴弯曲，鳞缘随关节收窄。
        float center=1.-smoothstep(.009,.021,abs(p.x+.033));
        float tipZ=.109-.016*center;
        float toe=1.-smoothstep(.166,.208,p.z);
        float nail=1.-smoothstep(tipZ+.004,tipZ+.016,p.z);
        // 趾腹向两侧弯折，关节处的鳞片间距更宽，甲尖保持光滑。
        float plate=(p.z+.0016*sin(171.*p.x+8.*p.z)+.12*p.y)*85.+.29*sin(79.*p.z+105.*p.x);
        float visible=1.-smoothstep(.19,.54,fwidth(plate));
        float ridge=cos(6.283*plate);
        float scales=toe*(1.-nail)*visible;
        diffuseColor.rgb*=1.+scales*(.11*ridge-.18*smoothstep(.61,.99,-ridge));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.88,1.04),toe);
        float polish=.25*toe+.66*nail;
        float relief=.000092*scales*ridge;
      `:`
        // 两瓣蹄壳沿各自生长方向展开细纹，蹄缘带有轻微磨损。
        float axis=p.x+.23*(p.z-.11);
        float wall=1.-smoothstep(.133,.166,p.z+.003*sin(axis*116.));
        float grain=axis*128.+.32*sin(p.z*62.+axis*47.)+.17*sin(axis*302.);
        float visible=1.-smoothstep(.18,.52,fwidth(grain));
        float grooves=sin(6.283*grain)*visible;
        float wear=1.-smoothstep(.096,.119,p.z+.006*sin(axis*87.));
        float growth=sin(p.z*410.+3.*sin(axis*84.));
        diffuseColor.rgb*=1.+wall*(.091*grooves+.035*growth);
        diffuseColor.rgb+=wall*vec3(.033,.018,.009)*(.23+.77*wear);
        float polish=wall*(.34+.29*wear+.04*grooves);
        float relief=wall*(.000045*grooves+.000038*growth);
      `;
      shader.fragmentShader='varying vec3 digitRest;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          vec3 p=digitRest;
          ${pattern}
          roughnessFactor=mix(roughnessFactor,.31,polish);`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          // 用实际屏幕足迹计算微表面坡度，关节转动时反光随表面一起变化。
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 tx=cross(dy,normal),ty=cross(normal,dx);
          float area=dot(dx,tx);
          vec3 slope=(dFdx(relief)*tx+dFdy(relief)*ty)*sign(area)/max(abs(area),1e-8);
          normal=normalize(normal-slope/(1.+length(slope)));`);
    };
    mesh.material=surface;
    cleanup.push(()=>{if(mesh.material===surface)mesh.material=source;surface.dispose()});
  });
  // 换角色时还原共享材质，释放这副爪子的着色器引用。
  return ()=>cleanup.forEach(restore=>restore());
}
