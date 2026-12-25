import {lightAssets,useQuality} from '../quality';
import { useGLTF } from '@react-three/drei';
import { useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import type { Mesh, MeshStandardMaterial } from 'three';
import { asset } from '../data/assetPath';

/** 所有角色和道具共用随游戏部署的 Draco 解码器，支持子目录和离线加载。 */
export function useGameGLTF(url: string) {
  // 混合模型以 Draco 读取原有几何，并用内置 Meshopt 解码无损蒙皮与动画。
  const mode=useQuality();
  // 同一个实例不在抓牌途中替换骨骼。省电包和原包共用动画与权重。
  const lite=useRef(lightAssets(mode));
  // 桌面小道具沿用相同贴图和材质名称。骰子、牌桌和左轮有独立特写或定位逻辑，保留原网格。
  const smallProp=/\/models\/props\/(bottle|cartridge|chair-prototype|chip|lantern|tankard)-trial\.glb$/.test(url);
  const source=lite.current && (smallProp || /assets\/models\/(characters|hands)\//.test(url))
    ? url.replace(/\.glb$/, '-lite.glb') : url;
  const gltf = useGLTF(source, asset('draco/'), true);
  const gl = useThree(state => state.gl);
  // 选角与桌边共用角色贴图采样策略，让侧脸、衣领等斜视表面保留细节。
  useLayoutEffect(() => {
    if (!url.includes('models/characters/')) return;
    const limit = Math.min(4, gl.capabilities.getMaxAnisotropy());
    gltf.scene.traverse(node => {
      const mesh = node as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const map = (material as MeshStandardMaterial).map;
        if (map && map.anisotropy < limit) {
          map.anisotropy = limit;
          map.needsUpdate = true;
        }
      }
    });
  }, [gl, gltf.scene, url]);
  return gltf;
}
