import {fitGripSleeve} from './gripSleeves';
import {mountFoxPaw} from './foxPaw';
import {dressAnimalGrip,dressHumanGrip} from './handSurface';
import { thumbStroke } from './characterCadence';
import { getFx } from '../fx';
import { useGame, SPEED } from '../store';
import { closeGunHand } from './gunGrip';
import { Suspense, useMemo, useLayoutEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Object3D, type Group, type Mesh } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { asset } from '../data/assetPath';
import type { Character } from '../data/characters';
import { ModelErrorBoundary } from './PropModel';
import { useGameGLTF } from './useGameGLTF';

interface GripProps {
  /** 持枪时只取惯用爪，牌扇仍保留小猫的双爪。 */
  single?: boolean;
  species: Character['species'];
  releasePose: RefObject<{ open: number; relief: number; stackDepth: number; time?: number }>;
}

// 发牌入场开度最高为 .65，只有出完余牌后才允许分趾。
const toeReleaseStart=.66;

/** 各角色的掌爪、毛发和原袖口共用牌面坐标，握姿对应形态权重零。 */
function LoadedGrip({ species, releasePose, single, pawSide }: GripProps & {pawSide?:'left'|'right'}) {
  const wrist=useRef<Group>(null);
  // 人手按夹点重排指节和掌垫，保持袖口位置，动物保留各自的爪型。
  const human = species === 'mage' || species === 'rogue';
  const version = human ? 13 : 8;
  const gltf = useGameGLTF(asset(`assets/models/hands/${species}-grip-v${version}-packed.glb`));
  const grip = useMemo(() => {
    // 复制每个实例的骨架，避免换角色时共享缓存的指关节。
    const model = cloneSkeleton(gltf.scene);
    if (single) closeGunHand(model,species);
    const joints = [];
    // 拇指向掌外打开，食指和中指稍后放松，无名指和小指保持半屈。
    if (human) {
      for (const [digit, name] of ['Thumb', 'Index', 'Middle', 'Ring', 'Little'].entries()) {
        for (let segment = 0; segment < 3; segment++) {
          const bone = model.getObjectByName('Grip' + name + segment);
          if (!bone) continue;
          const bend = [0.32, -0.29, -0.24, -0.18, -0.13][digit] * [0.52, 0.31, 0.17][segment];
          const delay = digit * .034 + segment * .045;
          // 手指只在掌指关节侧向分开，指间关节向掌心弯曲。
          const spread = segment === 0 ? [-.055, .07, .025, -.045, -.11][digit] : 0;
          const curl = [0, .48, .6, .73, .84][digit] * [0, .6, .4][segment];
          // 后三指向牌背依次松开，拇指与食指仍维持对捏。
          const give = [0, 0, -.095, -.16, -.21][digit] * [.22, .46, .32][segment];
          joints.push({ bone, bend, delay, spread, curl, give, relaxed: 0 });
        }
      }
    }
    // 每个实例记录自己的形态权重，下次切换角色时不会改到缓存模型。
    const stackTargets: { weights: number[]; index: number }[] = [];
    const targets: { weights: number[]; index: number }[] = [];
    // 爪趾沿各自掌垫的弯曲方向转动，辅助爪独立复制骨架。
    const paws: { bone: Object3D; bend: number; delay: number; give: number; fan: number; hook: number; settle: number }[] = [];
    model.traverse(node => {
      const { pawBend, pawDelay, pawGive } = node.userData;
      if (typeof pawBend === 'number') {
        // 按原模型的趾序确定左右方向。只转前趾根节，保持后侧支撑趾的夹持轨迹。
        const digit=/^PawFront([0-2])([01])$/.exec(node.name);
        const toe=digit?Number(digit[1]):0;
        const root=digit?.[2]==='0';
        const fan=root?(species==='raven'?[.103,.012,-.091][toe]:species==='boar'?[.046,-.046][toe]:0):0;
        // 乌鸦末节向掌侧回钩，中趾保留较小弯度。分蹄仍保持硬质整体。
        const hook=digit&&!root&&species==='raven'?[.148,.116,.171][toe]:0;
        paws.push({ bone:node, bend:pawBend, delay:pawDelay, give:pawGive??0, fan:fan??0, hook:hook??0, settle:0 });
      }
      const mesh = node as Mesh;
      const index = mesh.morphTargetDictionary?.CardReleaseOpen;
      const stackIndex = mesh.morphTargetDictionary?.CardStackDepth;
      if (stackIndex !== undefined && mesh.morphTargetInfluences) {
        stackTargets.push({ weights: mesh.morphTargetInfluences, index: stackIndex });
      }
      if (index !== undefined && mesh.morphTargetInfluences) targets.push({ weights: mesh.morphTargetInfluences, index });
    });
    // 前侧的拇指或第一枚爪趾才轻捻牌角，其余指腹仍封住背面。
    const pad = model.getObjectByName(human?'GripThumb0':'PawFront00');
    return { model, targets, stackTargets, joints, paws, pad, time:0, touch:0, pressure:0 };
  }, [gltf.scene, human, single, species]);
  // 袖管沿各自原腕骨延伸，持枪和托牌共享相同的衣料轮廓。
  useLayoutEffect(()=>fitGripSleeve(grip.model,species),[grip,species]);
  const surface=useRef<ReturnType<typeof dressHumanGrip>|null>(null);
  // 同一副手套或袖口在举杯、握枪、出牌时分别绑定，不污染其它角色。
  useLayoutEffect(()=>{
    if(species==='fox')return mountFoxPaw(grip.model);
    if(species==='raven'||species==='boar')return dressAnimalGrip(grip.model,species);
    if(!human)return;
    const finish=dressHumanGrip(grip.model,species==='mage');
    surface.current=finish;
    return ()=>{surface.current=null;finish.dispose()};
  },[grip,human,species]);
  // 与牌扇共用同一时钟，跟随实际出牌速度与前后台暂停。
  useFrame((_,dt) => {
    if (single) return;
    // 在牌离手时逐节转动；仍有余牌时保留夹持，避免整只手张开。
    const { open, relief: pressureRelease, time=0 } = releasePose.current;
    // 米拉左爪稳住余牌，右爪在抽牌时多松一点。末牌离手前两腕仍保持原夹点。
    const support=pawSide==='left';
    const relief=support?pressureRelease*.36:pressureRelease;
    if(pawSide&&wrist.current){
      // 使用牌桌的动画时钟，低帧率与后台恢复后不会累积位置偏差。
      const clear=open>toeReleaseStart;
      const follow=clear?MathUtils.smootherstep(time,support ? .108 : .068, support ? .275 : .216):0;
      // 右侧父节点已镜像，本地负 X 分别朝左右外侧。先分腕，再把前爪卷回袖口方向。
      wrist.current.position.set(-follow*(support ? .036 : .060),follow*(support ? .009 : .021),follow*(support ? .018 : .052));
      wrist.current.rotation.set(.12*follow,follow*(support ? .15 : .22),-.09*follow);
    }
    if(surface.current)surface.current.release.value=MathUtils.damp(surface.current.release.value,
      Math.min(1,open+relief*.65),24,Math.min(dt,.08)*SPEED);
    for (const joint of grip.joints) {
      const { bone, bend, delay, spread, curl, give } = joint;
      const loosen = MathUtils.smoothstep(open, delay, 1);
      // 牌离开后才放松末节，避免夹着余牌时扫过纸面。
      const relax = MathUtils.smoothstep(open, .36 + delay, 1);
      // 夹点按原时刻放开，末两节稍后自然弯曲。慢帧限制单次转动，重新持牌时立即恢复净空。
      joint.relaxed = open <= .36 ? 0 : MathUtils.damp(joint.relaxed, relax, 13, Math.min(dt * SPEED, .021));
      bone.rotation.set(bend * loosen, spread * loosen, curl * joint.relaxed + give * MathUtils.smoothstep(relief, delay, 1));
    }
    for (const paw of grip.paws) {
      const {bone,bend,delay,give,fan,hook}=paw;
      bone.rotation.x = bend * MathUtils.smoothstep(open, delay, 1) + give * MathUtils.smoothstep(relief, delay, 1);
      // 余牌松压最大开度低于分趾阈值，重新夹牌立即复位，避免残留横向偏移。
      if(fan||hook){
        const target=MathUtils.smoothstep(open,toeReleaseStart+delay,1);
        const rate=hook?13:22;
        paw.settle=open<=toeReleaseStart?0:MathUtils.damp(paw.settle,target,rate,Math.min(dt*SPEED,.04));
        bone.rotation.y=fan*paw.settle;
        bone.rotation.x-=hook*paw.settle*paw.settle;
      }
    }
    if (grip.pad) {
      const st=useGame.getState();
      const level=getFx();
      // 第一人称敬酒和枪械也会复用手模型，只有真实牌扇的手能轻捻。
      const holding=grip.model.parent?.parent?.name==='PlayerCardGrip' ||
        grip.model.parent?.parent?.parent?.name==='PlayerCardGrip';
      const canRub=holding && !st.handHidden && !st.selected.length && !st.challengeReveal && st.game.phase==='turn';
      const tense=canRub && (st.game.players[0]!.hand.length<=2 || st.game.bullets>=4);
      const step=Math.min(dt,.085)*SPEED;
      grip.time+=step;
      grip.pressure=MathUtils.damp(grip.pressure,tense && level===1?1:0,5,step);
      grip.touch=MathUtils.damp(grip.touch,canRub?level:0,14,step);
      // 手模本地 Y 是牌面法线，只在纸面内小幅旋转。松指时将控制权交还形态与指骨。
      const stroke=thumbStroke(species,grip.time+(support ? .46 : 0),grip.pressure)*grip.touch*(1-MathUtils.smoothstep(open+relief,0,.045));
      if (human) grip.pad.rotation.y+=stroke;
      // 首趾的捻牌与分趾共用转轴，两段运动互斥。
      else if(open<=toeReleaseStart||!(species==='raven'||species==='boar'))grip.pad.rotation.y=stroke;
    }
    // 后侧指腹随牌摞厚度收拢，正面的夹点留在最前一层。
    for (const target of grip.stackTargets) target.weights[target.index] = releasePose.current.stackDepth;
    for (const target of grip.targets) target.weights[target.index] = human ? open : open * .30;
  });
  // 野猪的蹄缝比爪垫浅，沿牌底退约 3.4 毫米，给外侧牌角的旋转留出空间。
  return <group ref={wrist} name={pawSide?'MilaWrist-'+pawSide:undefined} position-z={species === 'boar' ? .011 : 0}>
    <primitive object={grip.model} dispose={null} />
  </group>;
}

/** 手牌和点击区先显示；加载手部素材时不打断发牌或玩家操作。 */
export function PlayerCardGrip({ species, releasePose, single = false }: GripProps) {
  return (
    <ModelErrorBoundary key={species} fallback={null}>
      <Suspense fallback={null}>
        {/* 小猫以两侧爪垫托住下缘，镜像同一角色的前臂与袖口。 */}
        {species === 'cat' && !single ? <>
          <group position-x={-.061}><LoadedGrip pawSide="left" species={species} releasePose={releasePose} /></group>
          <group position-x={.061} scale-x={-1}><LoadedGrip pawSide="right" species={species} releasePose={releasePose} /></group>
        </> : <LoadedGrip single={single} species={species} releasePose={releasePose} />}
      </Suspense>
    </ModelErrorBoundary>
  );
}
