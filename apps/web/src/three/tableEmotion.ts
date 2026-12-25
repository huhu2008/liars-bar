import type { PlayerView } from '@liars/engine';
import type { ModelKey } from './models';

/** 只接受演出层已经公开的座位及事件，排除手牌、未翻牌面和弹仓结果。 */
type PublicTable = Pick<PlayerView, 'round' | 'turnSeat' | 'phase' | 'seats' | 'pendingPlay' | 'bullets'> & {
  log: readonly Pick<PlayerView['log'][number], 'seq' | 'round' | 'kind' | 'seat'>[];
  lastReveal: Pick<NonNullable<PlayerView['lastReveal']>, 'playSeat' | 'challengerSeat' | 'punishedSeat'> | null;
};
export interface Feeling { key: string; intensity: number }

/** 从公开的质疑双方及受罚者计算近三轮气势，不把无人质疑的声明视为成功撒谎。 */
export function readComposure(view: PublicTable): number[] {
  const scores = view.seats.map(() => 0);
  let challenger: number | undefined;
  let player: number | undefined;
  for (const entry of view.log) {
    const age = view.round - entry.round;
    if (age > 3 || age < 1) continue;
    if (entry.kind === 'challenge') challenger = entry.seat;
    if (entry.kind === 'reveal') player = entry.seat;
    if (entry.kind === 'shot' && player !== undefined && challenger !== undefined) {
      for (const seat of [player, challenger]) {
        scores[seat] = (scores[seat] ?? 0) + (entry.seat === seat ? -.48 : .4) * .6 ** (age - 1);
      }
      challenger = player = undefined;
    }
  }
  return scores;
}

/** 身体的持续姿态与短暂表情使用同一份公开记忆，不借用未公开的手牌。 */
export function readFeelings(view: PublicTable): (Feeling | null)[] {
  const scores = readComposure(view);
  const last = view.log.at(-1);
  const reveal = view.lastReveal;
  return view.seats.map(({ seat, cardCount, alive }) => {
    if (!alive || !last) return null;
    // 公布裁决后只让这两人回应一次，后续枪声和淘汰日志不重复触发。
    if (view.phase !== 'turn' && reveal) {
      if (seat !== reveal.playSeat && seat !== reveal.challengerSeat) return null;
      return { key: view.round + '-verdict', intensity: reveal.punishedSeat === seat ? -.96 : .91 };
    }
    const challenged = last.kind === 'challenge';
    const acting = view.phase === 'turn' && view.turnSeat === seat;
    const claimed = view.pendingPlay?.seat === seat;
    if (challenged && last.seat === seat) return { key: last.seq + '-challenge', intensity: .57 };
    if (!acting && !claimed && !challenged) return null;
    // 质疑前后的紧张只取决于公开局势，与所扣的牌是否属实无关。
    const risk = Math.min(.36, (view.bullets - 1) * .09) + (cardCount <= 1 ? .32 : 0);
    const intensity = (scores[seat] ?? 0) + (challenged ? -.55 : claimed ? .34 : -.29) - risk;
    return { key: view.round + '-' + last.seq, intensity: Math.max(-1, Math.min(1, intensity)) };
  });
}

// 对应紧张时低头、自信时抬头、侧倾幅度和呼吸强度，单位为弧度和比例。
const styles = {
  fox: [.04, -.045, .046, .15], raven: [.035, -.025, .099, .11],
  boar: [.058, -.092, .015, .46], cat: [.052, -.035, .09, .21],
  mage: [.067, -.026, .018, .1], rogue: [.06, -.043, .039, .16],
} as const;

/** 以独立随机源挑选一次短反应，避免消耗发牌或策略随机数。 */
export function makeExpression(species: ModelKey, random: () => number) {
  const [down, up, tilt, breath] = styles[species];
  const pose = { value: 0, onset: 0, variant: 0, lift: 0, roll: 0, breath: 1 };
  let previous = '', age = 10, strength = 0, duration = 0;
  // 眼神先行，头部随后接力，呼吸最后恢复；无新事件时不会循环播放。
  return function sample(cue: Feeling | null, dt: number, idle: boolean) {
    age += dt;
    if (cue && cue.key !== previous) {
      previous = cue.key;
      const verdict = previous.endsWith('-verdict');
      if (verdict || age > 1.25) {
        age = -.04 - .14 * random();
        pose.variant = random() < .5 ? 0 : 1;
        duration = (species === 'mage' ? 2 : 1.45) + .45 * random();
        // 偶尔掩饰压力或按兵不动；同样的动作不对应固定牌型。
        const mask = random();
        strength = cue.intensity * (mask < .16 && !verdict ? 0 : mask < .32 ? -.66 : .84 + .16 * random());
      }
    }
    pose.onset = Math.max(0, age);
    const rise = Math.min(1, pose.onset / .18);
    const fall = Math.max(0, Math.min(1, (duration - age) / .62));
    const goal = strength * rise * rise * (3 - 2 * rise) * fall * fall * (3 - 2 * fall);
    pose.value += (goal - pose.value) * (1 - Math.exp(-22 * dt));
    const body = idle ? Math.abs(pose.value) * Math.min(1, Math.max(0, age - .12) * 4) : 0;
    const nod = species === 'mage' && pose.value > 0 ? .07 * Math.sin(Math.min(Math.PI, pose.onset * 4)) : 0;
    pose.lift = body * ((pose.value < 0 ? down : up) + nod);
    pose.roll = body * tilt * (pose.variant ? -1 : 1);
    pose.breath += (1 + body * breath * (pose.value < 0 ? 1 : -.5) - pose.breath) * (1 - Math.exp(-4 * dt));
    return pose;
  };
}
