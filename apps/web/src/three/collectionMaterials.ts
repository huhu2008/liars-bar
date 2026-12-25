import { createContext } from 'react';
import * as THREE from 'three';
import type { Skin } from '../progress';

/** 入座时取一次装备快照，桌上道具与举杯动画共用，不逐帧读取本地存储。 */
export const Equipped = createContext<readonly Skin[]>([]);

/** 根据模型和原始材质分组判断要替换的表面，保留酒杯内壁和黄铜饰件。 */
export function skinFor(model: string, surface: string, equipped: readonly Skin[]): Skin | undefined {
  if (model === 'table-trial.glb' && equipped.includes('cloth')) return 'cloth';
  if (model === 'tankard-trial.glb' && surface === 'Material_0' && equipped.includes('cup')) return 'cup';
  if (model.startsWith('die-reference-') && (surface === 'Aged ivory' || surface === 'Dark pips') && equipped.includes('dice')) return 'dice';
}

/** 克隆材质上保留现有杯箍反光与原纹理明暗，只改变指定表面的颜色。 */
export function finishSkin(mat: THREE.MeshStandardMaterial, skin: Skin) {
  mat.userData.collection = skin;
  if (skin === 'dice') {
    if (mat.name === 'Aged ivory') {
      mat.color.set('#268f83');
      mat.roughness=.35;
    } else {
      mat.color.set('#ffdb8f');
      mat.emissive.set('#70471f');
      mat.metalness=.28;
    }
    return;
  }
  const compile = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => skin+'-'+key;
  mat.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    // 桌面与木框共用同一张图，按原绒布绿色分量区分，金线和木框保持原色。
    const tint = skin === 'cloth' ? `
      vec3 feltRGB = diffuseColor.rgb;
      float feltMask = smoothstep(.03,.25,(feltRGB.g - feltRGB.r)/max(.002,feltRGB.g));
      diffuseColor.rgb = mix(feltRGB,vec3(1.68,.165,.39)*feltRGB.g,feltMask);`
      : `
      float silver = dot(diffuseColor.rgb,vec3(.48,.42,.10));
      diffuseColor.rgb = vec3(.82,1.17,1.8)*silver + vec3(.02,.028,.047);`;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n'+tint);
  };
}
