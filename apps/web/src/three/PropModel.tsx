import { useTableFoot } from './TableContacts';
import { PropLight } from './PropLight';
import { useGameGLTF } from './useGameGLTF';
import { Component, Suspense, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { asset } from '../data/assetPath';

// 同一份桌模供多局使用，保留原缓冲区与贴图，只为桌面生成一次校平网格。
const levelTables = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** 按牌桌坐标校平绒布和金纹，避开底座，在牌摞外缘以外过渡到木边。 */
function levelPlayingSurface(table: THREE.Group) {
  table.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  table.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const original = node.geometry;
    const cached = levelTables.get(original);
    if (cached) { node.geometry = cached; return; }
    const geometry = original.clone();
    const position = geometry.getAttribute('position');
    const inverse = node.matrixWorld.clone().invert();
    // 四个座位的牌角都在半径 2 以内，原型绒布最低处比桌心低约 .02。
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
      if (point.y < -.04) continue;
      const radius = Math.hypot(point.x, point.z);
      if (radius >= 2.10) continue;
      point.y *= THREE.MathUtils.smoothstep(radius, 2.01, 2.10);
      point.applyMatrix4(inverse);
      position.setXYZ(i, point.x, point.y, point.z);
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    levelTables.set(original, geometry);
    node.geometry = geometry;
  });
}

/** 模型加载失败时保留原图片，避免单一道具影响整张场景。 */
export class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  /** 捕获模型加载异常并切换到后备图片。 */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** 正常显示模型，失败时显示原有图片。 */
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface ModelProps {
  /** 加载成功后才展示随模型安装的部件，图片回退时整组卸下。 */
  children?: ReactNode;
  src: string;
  size: number;
  dimension?: 'height' | 'width';
  anchor?: 'center' | 'top' | 'tabletop' | 'base';
  /** 仅桌子需要独立匹配地面至桌布的高度。 */
  supportHeight?: number;
  tilt?: number;
}

/** 按实际支撑面定位，桌面宽度与腿高独立标定。 */
function LoadedPropModel({ children, src, size, dimension = 'height', anchor = 'center', supportHeight, tilt = 0 }: ModelProps) {
  const gltf = useGameGLTF(asset(`models/props/${src}`));
  const model = useMemo(() => {
    const copy = gltf.scene.clone(true);
    // 桌面接收小道具投影，斜视桌布时保留纹理细节。
    if (anchor === 'tabletop' || anchor === 'base') {
      copy.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        if (anchor === 'base') node.castShadow = true;
        else node.receiveShadow = true;
        for (const material of [node.material].flat()) {
          const map = material.map;
          if (map && map.anisotropy < 8) {
            map.anisotropy = 8;
            map.needsUpdate = true;
          }
        }
      });
    }
    // 子弹源网格的长轴斜穿局部 XY 平面。先按顶点主轴摆平，再量真实长度。
    const cartridge = src === 'cartridge-trial.glb' && anchor === 'base';
    if (cartridge) {
      const axis = new THREE.Vector3(.850454, .524261, .043338).normalize();
      copy.quaternion.setFromUnitVectors(axis, new THREE.Vector3(1, 0, 0));
    }
    copy.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(copy, cartridge);
    const bounds = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const span = dimension === 'width' ? Math.max(bounds.x, bounds.z) : bounds.y;
    const factor = span > 0 ? size / span : 1;
    // 包边最高点高于绒布；在牌桌中央垂直取交点，让牌和桌面道具贴着同一张绒布。
    let anchorY = anchor === 'center' ? center.y : box.max.y;
    if (anchor === 'tabletop') {
      const above = new THREE.Vector3(center.x, box.max.y + 1, center.z);
      const ray = new THREE.Raycaster(above, new THREE.Vector3(0, -1, 0));
      anchorY = ray.intersectObject(copy, true)[0]?.point.y ?? box.max.y;
    }
    // 底座以旋转后的真实最低顶点为准，薄筹码、倾斜道具不再靠手填偏移量。
    if (anchor === 'base') {
      // 横放的子弹只绕桌面法线旋转，避免再次把弹头翘起。
      if (cartridge) copy.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), tilt);
      else copy.rotateX(tilt);
      const rotated = new THREE.Box3().setFromObject(copy, true);
      rotated.getCenter(center);
      anchorY = rotated.min.y;
    }
    copy.position.sub(center);
    const wrapper = new THREE.Group();
    wrapper.name = src;
    wrapper.add(copy);
    // 桌布的水平比例由直径决定，桌腿高度则取决于地板与桌布的间距。
    const rise = anchorY - box.min.y;
    const vertical = supportHeight && rise > 0 ? supportHeight / rise : factor;
    wrapper.scale.set(factor, vertical, factor);
    wrapper.position.y = (center.y - anchorY) * vertical;
    if (anchor === 'tabletop' && src === 'table-trial.glb') levelPlayingSurface(wrapper);
    return wrapper;
  }, [gltf.scene, src, size, dimension, anchor, supportHeight, tilt]);
  useTableFoot(model, anchor === 'base', size, tilt);
  return <>
    <primitive object={model} />
    {children}
    {(src === 'revolver-trial.glb' || src === 'tankard-trial.glb' || src === 'lantern-trial.glb' || src === 'table-trial.glb' || src.startsWith('die-reference-')) && <PropLight model={model} />}
  </>;
}

/** 异步加载三维道具；加载中或失败时沿用原有图片。 */
export function PropModel({ fallback, ...model }: ModelProps & { fallback: ReactNode }) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedPropModel {...model} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
