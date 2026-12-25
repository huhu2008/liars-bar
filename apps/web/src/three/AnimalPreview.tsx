import { configureEmulatorTextures } from './emulatorTextures';
import {mountCharacterFinish} from './characterFinish';
import { makeFaceMotion } from './faceMotion';
import { BondWear } from './BondWear';
import { mountBrass } from './rogueBrass';
import { makeRogueHair } from './rogueHair';
import { useGameGLTF } from './useGameGLTF';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { cardFaceTexture } from './cardTextures';
import { asset } from '../data/assetPath';
import type { Character } from '../data/characters';
import { characterModelPath } from './models';
import { GESTURE_SECONDS, selectionClips } from './selectionGesture';

type PreviewProps = { character: Character; replay?: number; onReady: (id: string) => void };

// 每位角色的半身取景高度、最小取景宽度，单位为标准化后的模型米。
const portraitSpan: Record<Character['species'], [number, number]> = {
  fox: [1.15, 1.1], raven: [1.12, 1.05], boar: [1.26, 1.38],
  cat: [1.24, 1.24], mage: [1.13, 1.1], rogue: [1.11, 1.06],
};

/** 准备站姿、相机与待机动作后，再由选角页用画布替换立绘。 */
function PreviewModel({ character, replay, onReady, full, yaw }: PreviewProps & { full: boolean; yaw: number }) {
  const modelPath = characterModelPath(character.species, false);
  const gltf = useGameGLTF(asset(`assets/models/characters/${modelPath}.glb`));
  const { model, mixer, clips } = useMemo(() => {
    const model = cloneSkeleton(gltf.scene);
    // 正面站姿直接取绑定姿势；有些牌桌 GLB 的第一个片段是出牌或受击。
    model.traverse((node) => { if (/card/i.test(node.name)) node.visible = false; });
    const original = new THREE.Box3().setFromObject(model, true);
    // 首次只逐顶点取一次真实包围盒，后续缩放在包围盒上同步计算。
    const scale = 1.85 / (original.max.y - original.min.y);
    model.scale.multiplyScalar(scale);
    const bounds = new THREE.Box3(original.min.multiplyScalar(scale), original.max.multiplyScalar(scale));
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, .925 - center.y, -center.z);
    bounds.translate(model.position);
    model.updateMatrixWorld(true);
    return { model, mixer: new THREE.AnimationMixer(model), clips: selectionClips(model, character.species, bounds) };
  }, [gltf.scene, character.species]);

  const face=useRef<ReturnType<typeof makeFaceMotion>|null>(null);
  const hair = useRef<ReturnType<typeof makeRogueHair>>(null);
  // 在同一个生命周期挂载表情与服饰，按相反顺序释放，避免重选时复用已销毁的材质。
  useLayoutEffect(()=>{
    const species=character.species;
    const rig=makeFaceMotion(model,species,false);
    face.current=rig;
    const clearBrass=species==='rogue'?mountBrass(model,false):undefined;
    hair.current=species==='rogue'?makeRogueHair(model,false):null;
    const releaseDetails=mountCharacterFinish(model,species,false);
    return ()=>{
      releaseDetails?.();
      clearBrass?.();
      hair.current?.dispose();
      hair.current=null;
      face.current=null;
      rig.dispose();
    };
  },[model,character.species]);
  const spark = useRef<THREE.Mesh>(null);
  const sleeveCard = useRef<THREE.Group>(null);
  const reduced = useRef(false);
  const { camera, size, invalidate } = useThree();
  const pivot = useRef<THREE.Group>(null);
  // 角色的头饰和肩宽不同。半身取景按标准化后的垂直跨度和最小横向跨度单独校准。
  const [bust, width] = portraitSpan[character.species];
  const aspect = size.width / Math.max(1, size.height);
  const span = Math.max(full ? 2.12 : bust, width / Math.max(.5, aspect));
  const focus = full ? .925 : 1.98 - span / 2;
  const view = useMemo(() => ({ span, focus }), [model]);
  useLayoutEffect(() => {
    // 仅绕角色中轴旋转，灯光和相机固定，侧面与背面同样有正面补光。
    if (pivot.current) pivot.current.rotation.y = yaw;
    invalidate();
  }, [yaw, full, model, invalidate, size]);

  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const gesture = mixer.clipAction(clips.gesture).setLoop(THREE.LoopOnce, 1);
    const idle = mixer.clipAction(clips.idle);
    /** 完成后转入轻微呼吸，快速换人时由下方 cleanup 取消旧动作。 */
    const breathe = () => { if (!reduced.current) idle.reset().play(); };
    /** 启用减少动态时立即恢复站姿，重新允许动态后直接待机。 */
    const syncMotion = () => {
      reduced.current = motion.matches;
      mixer.stopAllAction();
      if (spark.current) spark.current.visible = false;
      if (sleeveCard.current) sleeveCard.current.visible = false;
      if (!motion.matches) breathe();
      // 更新站姿或唤醒待机动作后，请画布绘制第一帧。
      invalidate();
    };
    syncMotion();
    if (!motion.matches) { idle.stop(); gesture.reset().play(); }
    mixer.addEventListener('finished', breathe);
    motion.addEventListener('change', syncMotion);
    return () => {
      motion.removeEventListener('change', syncMotion);
      mixer.removeEventListener('finished', breathe);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [clips, mixer, model, invalidate, replay]);

  useFrame((_, delta) => {
    // 取景切换不重启动画。减少动态模式下直接到达目标，静止后停止请求帧。
    const amount = reduced.current ? 1 : 1 - Math.exp(-Math.min(delta, .08) * 15);
    view.span = THREE.MathUtils.lerp(view.span, span, amount);
    view.focus = THREE.MathUtils.lerp(view.focus, focus, amount);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(0, view.focus, view.span / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))));
    cam.lookAt(0, view.focus, 0);
    if (reduced.current) return;
    // 静止期间不请求后续帧，恢复时避免将整段停顿计入动画。
    invalidate();
    mixer.update(Math.min(delta, 0.1));
    hair.current?.update(delta);
    const t = mixer.existingAction(clips.gesture)!.time / GESTURE_SECONDS;
    // 眼神先落在抬起的手上，再抬眼看人。拖动时限制视线追随角，侧后方不翻白眼。
    const attention=THREE.MathUtils.smoothstep(t,.12,.32)*(1-THREE.MathUtils.smoothstep(t,.48,.72));
    const glance=-.11*Math.sin(yaw)-.085*attention;
    const dt=Math.min(.065,delta);
    face.current?.update(dt,glance,.28*attention,false,false,dt,.18+.23*attention);
    if (sleeveCard.current) {
      // 从指间侧翻亮牌，绕握住的短边旋转，收手时原路藏回。
      const show = THREE.MathUtils.smoothstep(t, .35, .45) * (1 - THREE.MathUtils.smoothstep(t, .66, .76));
      const card = sleeveCard.current;
      card.visible = show > 0;
      if (card.visible) {
        clips.tip.getWorldPosition(card.position);
        pivot.current?.worldToLocal(card.position);
        card.position.z += .025;
        card.rotation.set(-.12, (1 - show) * Math.PI * .48, .18 + (1 - show) * .9);
        card.scale.setScalar(show);
      }
    }
    if (spark.current) {
      // 指尖追随真实前臂末端，光晕在画完一圈后渐灭。
      const alpha = THREE.MathUtils.smoothstep(t, .23, .37) * (1 - THREE.MathUtils.smoothstep(t, .69, .85));
      spark.current.visible = alpha > 0;
      if (alpha > 0) {
        clips.tip.getWorldPosition(spark.current.position);
        // 将世界空间指尖还原到旋转组内，星光始终正对观察者。
        pivot.current?.worldToLocal(spark.current.position);
        spark.current.rotation.y = -yaw;
        spark.current.position.z += .02;
        spark.current.scale.setScalar(.18 * alpha);
      }
    }
  });
  useEffect(() => { onReady(character.id); }, [character.id, onReady]);
  return <group ref={pivot}>
    <primitive object={model} />
    <BondWear model={model} species={character.species} seated={false} />
    {character.species === 'rogue' && (
      <group ref={sleeveCard} visible={false}>
        <mesh position={[0, .071, 0]}>
          <planeGeometry args={[.12, .17]} />
          <meshBasicMaterial map={cardFaceTexture('A', 'S')} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    )}
    {character.species === 'mage' && (
      <mesh ref={spark} visible={false} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}
          fragmentShader={'varying vec2 vUv; void main(){float d=length(vUv-.5)*2.;float glow=exp(-3.1*d)*(1.-smoothstep(.55,1.,d));vec2 a=abs(vUv-.5)*2.;float star=exp(-min(a.x,a.y)*35.)*(1.-smoothstep(.05,.82,max(a.x,a.y)));glow=min(1.,glow+star);gl_FragColor=vec4(mix(vec3(1.,.45,.06),vec3(1.,1.,.76),exp(-9.*d)),glow);}'} />
      </mesh>
    )}
  </group>;
}

/** 选角页异步挂载的三维站姿画布。 */
export default function AnimalPreview({ character, replay, onReady }: PreviewProps) {
  // 给帽檐和眼窝留少量暖色补光，保留皮肤材质本身的明暗。
  const humanPreview = character.species === 'mage' || character.species === 'rogue';
  const [full, setFull] = useState(false);
  const [yaw, setYaw] = useState(0);
  const drag = useRef<{ pointer: number; x: number; yaw: number } | null>(null);

  // 新角色从正面半身开始；重播当前角色动作时保留玩家选中的视角。
  useLayoutEffect(() => {
    drag.current = null;
    setFull(false);
    setYaw(0);
  }, [character.id]);

  return <>
    <div className="roster-orbit" tabIndex={0} role="group" aria-label="角色预览，左右拖动或按左右方向键旋转，Home 键回正"
      onPointerDown={event => {
        // 只跟踪主指针；纵向手势仍交给手机页面滚动。
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, yaw };
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.pointer !== event.pointerId) return;
        setYaw(start.yaw + (event.clientX - start.x) * Math.PI * 1.6 / event.currentTarget.clientWidth);
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={event => {
        if (event.key === 'Home') setYaw(0);
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          setYaw(value => value + (event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 12);
        } else return;
        event.preventDefault();
      }}>
      <Canvas onCreated={configureEmulatorTextures} frameloop="demand" dpr={[1, 2]} camera={{ position: [0, 0.9, 5], fov: 24 }}>
        {/* 冷色天光勾出发束，地面暖反射托住下颌和衣领的暗面。 */}
        <hemisphereLight args={['#ecf1fb','#935c48',1.08]} />
        <directionalLight position={[-2.6,2.25,-2.1]} intensity={3.35} color="#aacbe6" />
        <directionalLight position={[2.2, 3.6, 2.6]} intensity={2.3} color="#ffcf9c" />
        {/* 野猪围裙和眉弓的底色较深，单独用正面暖白光提亮五官。 */}
        {character.species === 'boar' && <directionalLight position={[-0.5, 1.4, 4]} intensity={9.8} color="#fff3dd" />}
        {humanPreview && <directionalLight position={[0, 1.8, 4]} intensity={3} color="#fff0da" />}
        {character.species === 'raven' && <directionalLight position={[-2, 2.5, 3]} intensity={6} color="#fff0d6" />}
        <directionalLight position={[1.6, 1.8, -1.4]} intensity={3.2} color="#f2d4ad" />
        {humanPreview && <pointLight position={[0, 1.6, 1.7]} intensity={5} distance={5} color="#ffdfbd" />}
        <pointLight position={[-1.7, 1.2, 1.5]} intensity={7} color={character.palette.accent} />
        <pointLight position={[1.9, 1.6, -1.3]} intensity={3.6} color="#748fae" />
        <Suspense fallback={null}>
          <PreviewModel character={character} replay={replay} onReady={onReady} full={full} yaw={yaw} />
        </Suspense>
        {/* 脚下光斑，别让人浮在虚空里 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
          <circleGeometry args={[0.62, 40]} />
          <meshStandardMaterial color="#241309" roughness={1} />
        </mesh>
      </Canvas>
    </div>
    <div className="roster-view-controls">
      <div role="group" aria-label="角色取景">
        <button type="button" aria-pressed={!full} onClick={() => setFull(false)}>半身</button>
        <button type="button" aria-pressed={full} onClick={() => setFull(true)}>全身</button>
      </div>
      <span aria-hidden="true">↔ 拖动旋转</span>
      <button type="button" onClick={() => setYaw(0)} disabled={!yaw}>回正</button>
    </div>
  </>;
}
