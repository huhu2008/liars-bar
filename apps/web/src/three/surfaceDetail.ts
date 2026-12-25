import type { MeshStandardMaterial } from 'three';

/** 沿用原图的亮度和材质分组，金饰只出现在指定配件上。 */
export function dressProp(mat:MeshStandardMaterial, kind:'cup'|'gun'|'dice', amber:boolean) {
  if (amber) mat.userData.vault = kind;
  if (kind === 'dice') {
    if (mat.name === 'Aged ivory') {
      mat.color.set('#aa521d');
      mat.roughness = .31;
    } else if (mat.name === 'Dark pips') {
      mat.color.set('#ffe29c');
      mat.emissive.set('#a25a18');
      mat.metalness = .36;
    }
    return;
  }
  if (kind === 'gun' && mat.name === 'Material_0') {
    if (amber) mat.color.set('#ffbe65');
    return;
  }
  // 在原物体坐标生成擦痕，镜头移动时细纹随模型走，远处按像素覆盖率滤除。
  const before = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key+'-wear-'+kind+'-'+amber;
  mat.onBeforeCompile = (shader, renderer) => {
    before(shader,renderer);
    shader.vertexShader='varying vec3 toolPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n toolPoint = position;');
    const wear = kind === 'cup' ? `
      float binding = max(smoothstep(.86,.89,cupY),1.-smoothstep(.12,.15,cupY));
      float inlay = 1.-smoothstep(.003,.011,abs(abs(cupY-.5)-.32));
      float gilt = max(binding,inlay);
      diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.3,.49,.18),vec3(.83,.43,.088) * (.42+diffuseColor.r),gilt);
      roughnessFactor = mix(.55,.26,gilt);
    ` : `
      vec2 grain = vec2(toolPoint.x,toolPoint.y+toolPoint.z*.38);
      float stripe = dot(grain,vec2(39.,371.));
      float fade = 1.-smoothstep(.4,2.6,fwidth(stripe));
      float scar = smoothstep(.9,.999,sin(stripe)) * smoothstep(.25,.89,sin(grain.x*28.+grain.y*19.)) * fade;
      float bevel = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      roughnessFactor = clamp(.37+.15*scar-.12*bevel,.25,.56);
      diffuseColor.rgb += vec3(.08,.066,.054)*(scar+bevel);
      ${amber?'diffuseColor.rgb = vec3(1.68,.78,.16) * (diffuseColor.r+.082);':''}
    `;
    shader.fragmentShader='varying vec3 toolPoint;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n'+wear);
  };
}
