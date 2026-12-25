import { CardDust, CardTableShadow, useCardLanding } from './CardLanding';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { SPEED } from '../store';
import { Card3D } from './Card3D';
import { CAT_PICKUP_YAW, CARD_SURFACE_Y, TABLE_CARD_SPACING, CARD_W, CARD_T, CARD_D, cardHalfHeight } from './constants';

// 暗牌在牌堆中的局部翻面角度。
const faceDown=new THREE.Quaternion(1,0,0,0);

/** 卡牌与骨架共用本次出牌片段的播放游标，锚点是掌心的世界位置。 */
export interface PlayingHand {
  /** 当前座位的幸运骰，供空闲爪按世界坐标触碰。 */
  luckyDie?: THREE.Group;
  anchor?: THREE.Object3D;
  /** 模型内按夹持面校准的纸牌中心，随腕部一起移动和转动。 */
  gripFrame?: THREE.Object3D;
  /** 以牌宽、法线、牌长为三个轴，记录掌垫相对握点的位移。 */
  gripOffset?: THREE.Vector3;
  /** 狐狸以靠近掌心的下角为支点，收腕时牌背朝向掌垫。 */
  cornerGrip?: () => number;
  /** 掌垫和指腹分别贴着牌叠的两个相反面。 */
  stackSupport?: 'pad' | 'finger';
  /** 野猪蹄缘沿牌背法线的实时高度，由持牌侧蒙皮采样。 */
  hoofHeight?: number;
  /** 靠近杯沿的握姿需要更陡的初始抛角。 */
  highToss?: boolean;
  /** 桌边牌摞按掌中这张牌的实际可见性计数，加载模型时也不会少一张。 */
  held?: THREE.Group | null;
  /** 临时放牌时复用牌摞隐藏的顶张位置，保留牌数和牌背。 */
  stack?: THREE.Group | null;
  play?: THREE.AnimationAction;
  key?: string;
  finished?: string;
}

/** 同一张暗牌从手里飞到桌上；没出牌时仅在掌心显示一张牌背。 */
export function OpponentCard({ hand, playKey, showAfter, yaw, index = 0, count = 1, back, fallback, target }: {
  hand: PlayingHand; playKey?: string; showAfter?: string; yaw: number; index?: number; count?: number;
  back: THREE.Texture; fallback?: [number, number, number]; target?: [number, number, number];
}) {
  const group = useRef<THREE.Group>(null);
  const started = useRef<number | null>(null);
  const launch = useRef<{ time: number; position: THREE.Vector3; rotation: THREE.Quaternion } | null>(null);
  // 牌摞朝向与最终落桌朝向独立，避免侧座出牌后整排旋转。
  const stackNormal = useRef(new THREE.Vector3());
  const stackTurn = useRef(new THREE.Quaternion());
  const flat = useRef(new THREE.Quaternion());
  const localOffset = useRef(new THREE.Vector3());
  const spread = index - (count - 1) / 2;

  const { landed, rebound } = useCardLanding();
  useFrame(({ clock }) => {
    const card = group.current;
    if (!card) return;
    const now = clock.elapsedTime * SPEED;
    started.current ??= now;
    // 尚有余牌时，收手完成后再显示下一张，不能与正在打出的牌重叠。
    if (!playKey && (hand.play || (showAfter && hand.finished !== showAfter))) {
      card.visible = false;
      return;
    }
    // 同一手牌共享朝向、中心轨迹和飞行时间，直到展开后才消除厚度间隔。
    let blend = 0;
    if (!launch.current) {
      const palm = hand.anchor;
      if (!palm && !fallback) { card.visible = false; return; }
      if (palm) palm.getWorldPosition(card.position);
      else card.position.fromArray(fallback!);
      if (hand.gripFrame) {
        hand.gripFrame.getWorldPosition(card.position);
        hand.gripFrame.getWorldQuaternion(card.quaternion).normalize();
        // 法师的指腹托住底牌，两侧手指同时夹持，仅沿法线让出三分之一新增半厚度，避免底牌切进指腹。
        if (hand.stackSupport === 'finger') {
          // 翻腕时由拇指限位，回正后压力转移到下侧指腹。
          // 出牌前段拇指仍压紧，接近翻腕结束时才由指腹接过牌叠。
          const phase = hand.play ? hand.play.time / (palm?.userData.releaseTime ?? .65) : 0;
          const support = THREE.MathUtils.smoothstep(phase, .42, .68)
            * (1 - THREE.MathUtils.smoothstep(palm?.userData.parkCard ?? 0, .04, .18));
          card.translateY(support * (count - 1) * CARD_T / 6);
        }
        // 最内层贴近蹄面，按真实牌厚补偿整叠中心的位置。
        if (hand.hoofHeight !== undefined) card.translateY(hand.hoofHeight + CARD_T * count / 2 + .0006);
        if (hand.gripOffset) {
          // 出牌时爪垫会向内卷曲，逐渐让出牌叠的空间。沿牌长轴的虎口间距保持不变。
          const offset=localOffset.current.copy(hand.gripOffset);
          const phase=playKey && hand.key===playKey && hand.play
            ? hand.play.time/(palm?.userData.releaseTime ?? .65) : 0;
          offset.y*=1-THREE.MathUtils.smoothstep(phase,.06,.55);
          card.position.add(offset.applyQuaternion(card.quaternion));
          if(hand.cornerGrip){
            // 固定夹点旋转纸牌，随出牌前半段展腕回正，离手轨迹保持不变。
            const hold=1-THREE.MathUtils.smootherstep(phase,0,.48);
            card.translateX(CARD_W/2).translateZ(-CARD_D/2);
            card.rotateX(-.24*hold).rotateY(.19*hold);
            card.translateX(-CARD_W/2).translateZ(CARD_D/2);
            // 按 63 毫米牌宽换算，沿牌面向爪内送入 1 毫米，短边避开指缝，背面贴回掌垫。
            const curl=hand.cornerGrip();
            // 按实体牌厚留出半张纸的余量，低头读牌时爪垫仍能夹住牌角。
            const contact=THREE.MathUtils.smootherstep(curl,.76,1)*(CARD_W/63-CARD_T/2);
            // 展腕时牌边先沿指腹滑出约一毫米，叠牌按半厚度加宽。使用出牌时钟，倍速下仍在翻腕前完成抽离。
            const slide=THREE.MathUtils.smootherstep(phase,0,.075)*(1-THREE.MathUtils.smootherstep(phase,.21,.46));
            const clearance=(CARD_W/63+CARD_T*(count-1)*.5)*slide;
            card.translateX(contact-clearance).translateY(-.65*contact).translateZ(2*contact);
          }
        }
      } else {
        // 模型加载中的飞牌仍从对应座位出发。
        card.rotation.set(1.05, yaw, 0, 'YXZ');
        card.translateZ(-CARD_D / 2);
        card.translateY(.035);
      }
      // 共用同一只手的角色先把这张暗牌交回牌摞，再抓杯。出牌始终优先。
      // 中途出牌也从牌摞接起，握杯的手尚未松开时牌留在桌面。
      const park = palm?.userData.parkCard;
      const stack = hand.stack;
      if (park && stack) {
        // 暗牌占原来的顶层，刚打出的整叠从余牌上方抽起。清空时从桌面起算。
        const layer=playKey ? stack.children.length : Math.max(0,stack.children.length-1);
        const base=localOffset.current.set(layer*CARD_W*.008,(layer+(count-1)/2)*CARD_T,-layer*CARD_D*.008);
        // 手已到达牌面后只混合短暂的接触段，翻转沿用手腕的实际位置。
        stack.localToWorld(base);
        const taking=playKey && palm?.userData.takingCard;
        // 手腕已经对齐桌面，只在触牌瞬间交还世界变换，避免两套插值切过指节。
        const weight=taking ? THREE.MathUtils.smoothstep(park,.997,1) : park;
        if(taking && hand.stackSupport === 'pad'){
          // 掌垫在翻腕中段离开原夹点，沿牌面法线补偿，起落两端保持原位置。
          const pad=THREE.MathUtils.smoothstep(1-park,0,.12)*THREE.MathUtils.smoothstep(park,0,.28);
          card.translateY(pad*((2-6*THREE.MathUtils.smoothstep(1-park,.17,.38))*CARD_W/63-(count-1)*CARD_T/2));
        }
        // 蹄缘先托起整叠，再沿牌面抽向掌心。把横移投影在纸面内，保持与蹄面的法向间距。
        if(taking && hand.hoofHeight!==undefined){
          const normal=stackNormal.current.set(0,1,0).applyQuaternion(card.quaternion);
          base.sub(card.position);
          const along=base.dot(normal);
          card.position.addScaledVector(normal,along*weight);
          card.position.addScaledVector(base.addScaledVector(normal,-along),THREE.MathUtils.smoothstep(park,.84,1));
        }else card.position.lerp(base,weight);
        stack.getWorldQuaternion(stackTurn.current);
        // 爪垫斜压时让纸牌保持原来的桌面朝向，抬腕后才逐渐随掌心转动。
        if(taking && hand.stackSupport==='pad')card.rotateY(-CAT_PICKUP_YAW*THREE.MathUtils.smoothstep(park,.65,1));
        else if(taking)stackTurn.current.multiply(faceDown);
        card.quaternion.slerp(stackTurn.current,weight);
        if(!taking)card.position.y+=.057*Math.sin(Math.PI*park);
        card.position.y = Math.max(card.position.y, CARD_SURFACE_Y + cardHalfHeight(card.quaternion, 1));
      }
      card.visible = true;
      if (playKey && target) {
        const action = hand.key === playKey ? hand.play : undefined;
        const releaseTime = palm?.userData.releaseTime ?? .65;
        const elapsed = now - started.current;
        if (action ? action.time >= releaseTime : elapsed >= (palm ? 1.7 : .65)) {
          launch.current = { time: now, position: card.position.clone(), rotation: card.quaternion.clone() };
        }
      }
    }

    const origin = launch.current;
    if (origin && target) {
      // 侧向夹牌的手爪需要先沿纸面抽离，再向桌心翻转。总飞行时间仍为半秒。
      const slideX = hand.anchor?.userData.slideX ?? 0;
      const slideTime = slideX ? .026 : 0;
      const elapsed = now - origin.time;
      const t = THREE.MathUtils.clamp((elapsed - slideTime) / (.5 - slideTime), 0, 1);
      blend = 1 - (1 - t) ** 3;
      // 翻面和展开仍由夹点净空决定。牌心保留一部分向前的速度，避免提前悬在落点上方。
      // 二次项保留原始离手速度，爪尖分离以后才逐渐改变轨迹。
      const travel = blend - .46 * t * t * (1 - t) * (3 - 2 * t);
      // 起手避开杯沿，越过桌边后以较低的弧线投向桌心。
      const arc = .34 - .11 * THREE.MathUtils.smoothstep(t, .08, .48) + (hand.highToss ? .85 * (1 - t) ** 10 : 0);
      card.position.set(
        THREE.MathUtils.lerp(origin.position.x, target[0] - spread * TABLE_CARD_SPACING, travel),
        THREE.MathUtils.lerp(origin.position.y, target[1], travel) + Math.sin(t * Math.PI) * arc,
        THREE.MathUtils.lerp(origin.position.z, target[2], travel),
      );
      if (slideTime) {
        // 使用离手那一帧的牌面局部横轴，保证左右座位的抽牌方向跟随爪尖。
        const distance = slideX * Math.min(1, elapsed / slideTime) * (1 - blend);
        card.position.add(localOffset.current.set(distance, 0, 0).applyQuaternion(origin.rotation));
      }
      // 单面托牌时沿掌垫法线推出，避免快速翻平时后缘扫回爪尖。
      if (hand.gripOffset?.y && hand.gripOffset.y > 0) {
        const push = -hand.gripOffset.y * 4.5 * THREE.MathUtils.smoothstep(t, 0, .024)
          * (1 - THREE.MathUtils.smoothstep(t, .13, .42));
        card.position.add(localOffset.current.set(0, push, 0).applyQuaternion(origin.rotation));
      }
      card.quaternion.slerpQuaternions(origin.rotation, flat.current, blend);
      if (t === 1) card.position.y += rebound(clock.elapsedTime);
    }
    // 夹持期间各张纸牌共用同一夹点，仅沿厚度错开；离手后再向各自的桌面牌位展开。
    const spacing = TABLE_CARD_SPACING * blend;
    // 抓持与落桌用同一张实体牌的厚度。
    const thickness = CARD_T;
    // 只有相邻牌的侧边已经分开，才把高度差收为零；偏移沿牌面法线，保证倾斜时也不相交。
    const nest = 1 - THREE.MathUtils.smoothstep(spacing - CARD_W, 0, .03);
    localOffset.current.set(spread * spacing, spread * thickness * nest, 0).applyQuaternion(card.quaternion);
    // 用盒体投影到世界 Y 轴的半高检查整个牌面，而不是只限制牌心的高度。
    // 整叠一起抬高；若只托高最低的那一张，反会把两张原本平行的牌挤入彼此。
    const q = card.quaternion;
    const tangentY = 2 * (q.x * q.y + q.w * q.z);
    const normalY = 1 - 2 * (q.x * q.x + q.z * q.z);
    const spreadDrop = (count - 1) * (Math.abs(tangentY) * spacing * .5 + Math.abs(normalY) * thickness * nest);
    // 手中位置由指尖决定；牌离手向桌内飞行时，平滑接入整叠牌的桌面净空。
    if (origin) {
      const floor = CARD_SURFACE_Y + cardHalfHeight(q, 1) + spreadDrop;
      card.position.y += Math.max(0, floor - card.position.y) * THREE.MathUtils.smoothstep(blend, 0, .15);
    }
    card.position.add(localOffset.current);
  });

  return <><group ref={node => {
    group.current = node;
    if (!playKey) hand.held = node;
  }} name={playKey ? 'OpponentPlayedCard' : 'OpponentHeldCard'} visible={false}>
    <Card3D position={[0, 0, 0]} faceUp backTexture={back} />
  </group>{target && <CardTableShadow source={group} />}{target && <CardDust target={target} landed={landed} />}</>;
}
