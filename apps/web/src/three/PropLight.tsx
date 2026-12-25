import { decor } from '../vault';
import { useQuality } from '../quality';
import { dressFelt } from './tableFelt';
import { dressProp } from './surfaceDetail';
import { Equipped, skinFor, finishSkin } from './collectionMaterials';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useContext } from 'react';
import * as THREE from 'three';
import { useFx } from '../fx';
import { useGame } from '../store';

/** 仅克隆需要加工的局部材质，不直接编辑 GLTF 缓存或同场的其他道具。 */
export function PropLight({model}: {model: THREE.Group}) {
  const equipped = useContext(Equipped);
  const fx = useFx();
  const detail = useQuality() !== 'low';
  const blackout = useGame(s => s.theaterEvent === 'blackout');
  const outage = useRef(0);
  const flames = useRef<THREE.MeshStandardMaterial[]>([]);
  const wicks = useRef<{ node: THREE.Mesh; height: number; angle: number; light: number }[]>([]);
  useLayoutEffect(() => {
    const kind = model.name.startsWith('die-reference-') ? 'dice' : model.name.startsWith('revolver-') ? 'gun'
      : model.name.startsWith('tankard-') ? 'cup' : model.name.startsWith('table-') ? 'table' : null;
    const amber = !!kind && kind !== 'table' && decor(kind);
    const clean: (() => void)[] = [];
    model.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      const original = node.material;
      const flame = original.name === 'Flame_emissive';
      const cup = model.name === 'tankard-trial.glb' && original.name === 'Material_0';
      // 新旧收藏互斥，卸下琥珀外观后恢复原先的配色。
      const skin = amber ? undefined : skinFor(model.name, original.name, equipped);
      const dress = kind && (kind !== 'cup' || cup) && (amber || kind === 'table' || (detail && kind === 'gun'));
      if (!dress && !skin && (!fx || (!flame && !cup))) return;
      const mat = original.clone();
      node.material = mat;
      const rest = node.scale.clone();
      const angle = node.rotation.z;
      clean.push(() => {
        node.material = original;
        node.scale.copy(rest);
        node.rotation.z = angle;
        mat.dispose();
      });
      if (!flame && (!cup || (!fx && !amber))) {
        if (skin) finishSkin(mat, skin);
        // 各档共用同一桌面图案，省电档仅跳过纤维细节。
        if (kind === 'table') dressFelt(mat,detail);
        else if (dress && kind) dressProp(mat,kind,amber);
        return;
      }
      if (flame) {
        flames.current.push(mat);
        wicks.current.push({node, height:rest.y, angle, light:original.emissiveIntensity});
        return;
      }
      // 原模型的木板与黄铜箍共用材质，根据网格局部高度分开粗糙度，反射来自现有 HDR 环境。
      node.geometry.computeBoundingBox();
      const bounds = node.geometry.boundingBox!;
      mat.onBeforeCompile = shader => {
        shader.uniforms.cupRange = { value: new THREE.Vector2(bounds.min.y,bounds.max.y) };
        shader.uniforms.cupFx = { value: fx };
        shader.vertexShader = 'varying float cupY; uniform vec2 cupRange;\n' + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n cupY = (position.y-cupRange.x)/(cupRange.y-cupRange.x);');
        shader.fragmentShader = 'varying float cupY; uniform float cupFx;\n' + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          float brassBand = cupFx * max(smoothstep(.88,.945,cupY),1.-smoothstep(.05,.12,cupY));
          roughnessFactor = mix(roughnessFactor,.29,brassBand);
        `).replace('#include <metalnessmap_fragment>',`
          #include <metalnessmap_fragment>
          metalnessFactor = mix(metalnessFactor,.52,brassBand);
        `);
      };
      mat.customProgramCacheKey = () => 'tankard-bands';
      if (skin) finishSkin(mat, skin);
      if (amber) dressProp(mat,'cup',true);
    });
    return () => {
      for (const dispose of clean) dispose();
      flames.current = [];
      wicks.current = [];
    };
  }, [fx,model,equipped,detail]);
  useFrame(({clock}, dt) => {
    // 灯芯收缩和自发光同步衰减，不能让火焰熄灭时修改杯子等其他材质。
    if (!flames.current.length) return;
    const shade = outage.current = THREE.MathUtils.damp(outage.current, blackout ? fx : 0, 7, Math.min(dt,.1));
    const t = clock.elapsedTime;
    for (const [i,mat] of flames.current.entries()) {
      const wick = wicks.current[i];
      const flicker = .55*Math.sin(8*t+i)+.28*Math.sin(14.7*t)+.17*Math.sin(19*t);
      mat.emissiveIntensity = wick.light * (1 + fx*.23*flicker) * (1-.98*shade);
      wick.node.rotation.z = wick.angle + fx*.095*Math.sin(6.5*t);
      wick.node.scale.y = wick.height * (1 + fx*.15*flicker) * (1-.9*shade);
    }
  });
  return null;
}
