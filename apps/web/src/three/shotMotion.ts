import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { gameNow } from '../gameClock';
import { useFx } from '../fx';
import { sfx } from '../audio/sfx';
import { SPEED, useGame } from '../store';

/** 只有撞针真正落下时才写入当前镜头，旁观者无法提前读取结果。 */
export interface HeardShot { at:number; seat:number; loud:boolean }

export interface ShotMotion {
  time: number;
  weight: number;
  kick: number;
  blast: number;
  age: number;
  live: boolean;
}

/** 两种视角都用演出时钟，以 750 毫秒为撞针时刻，切后台时与声音一起暂停。 */
export function useShotMotion(active: boolean, died: boolean, self = false) {
  const fx = useFx();
  const started = useRef<number | null>(null);
  const fired = useRef(false);
  const motion = useRef<ShotMotion>({ time: -1, weight: 0, kick: 0, blast: 0, age: -1, live: false });
  useLayoutEffect(() => {
    started.current = active ? gameNow() : null;
    fired.current = false;
  }, [active]);
  useFrame(({ camera }) => {
    const m = motion.current;
    const t = m.time = started.current === null ? -1 : (gameNow() - started.current) * SPEED / 1000;
    const dt = m.age = t - .75;
    const strike = dt >= 0 && !fired.current;
    if (strike) {
      fired.current = true;
      const seat=useGame.getState().shotSeat;
      if(seat!==null)camera.userData.heardShot={at:gameNow(),seat,loud:died} satisfies HeardShot;
      sfx(died ? 'gun-shot' : 'gun-empty', 1, seat ?? undefined);
      if (fx === 1 && dt < .15) camera.userData.shotImpulse = { at: gameNow(), amount: (self ? 1 : .53) * (died ? .012 : .003) };
    }
    m.weight = THREE.MathUtils.smootherstep(t, 0, .56) * (1 - THREE.MathUtils.smootherstep(t, died ? .87 : 1.23, died ? 1.42 : 1.83));
    // 空枪仅有一次很短的机械回弹；实弹后坐快速抬起、缓慢收回，不提前透露裁决。
    m.live = died && dt >= 0 && fx > 0;
    const phase = Math.max(0, dt) * (died ? 14 : 32);
    m.kick = phase * Math.exp(1 - phase) * (died ? 1 : .18) * fx;
    m.blast = m.live ? fx * (strike && dt < .2 ? 1 : 1 - THREE.MathUtils.smoothstep(dt, .01, .105)) : 0;
  }, -.7);
  return motion;
}

/** 叠加瞬时衰减，不写回玩家拖动的角度。 */
export function applyShotImpulse(camera: THREE.Camera) {
  const hit = camera.userData.shotImpulse;
  if (!hit) return;
  const t = (gameNow() - hit.at) * .001;
  if (t >= .27) {
    delete camera.userData.shotImpulse;
    return;
  }
  const strength = hit.amount * Math.exp(-15 * t);
  camera.rotation.x += Math.sin(56 * t) * strength;
  camera.rotation.z += Math.sin(42 * t) * strength * .6;
}

/** 以握把为原点，按模型的枪管高度消除瞄准视差。+X 沿实际枪管，+Y 指向准星。 */
export function aimBarrel(rig: THREE.Group, target: THREE.Vector3, width: number, angle: number) {
  const forward = target.clone().sub(rig.position);
  const offset = Math.asin(Math.min(.95, .247 * width / Math.max(.001, forward.length())));
  forward.normalize();
  const normal = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(normal, forward);
  rig.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(forward, up, normal));
  rig.rotateZ(angle - offset);
}
