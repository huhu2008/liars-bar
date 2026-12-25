import { isNightTruth } from './night';
import { type GameState, type Command, type LogEntry } from './types';

/** 仅在合法应答后记下本人已蒙混过关的出牌序号，绝不保存其他人的暗牌。 */
export function rememberBluff(before: GameState, command: Command, accepted: number[], seat = 0) {
  const play = before.pendingPlay;
  if (command.t !== 'PLAY' || play?.seat !== seat || command.seat === seat) return accepted;
  if (!play.cards.some(card => !isNightTruth(before,card,seat))) return accepted;
  // 打空手牌时末条日志可能是「打完了手牌」，向前找对应的出牌。
  for (let i = before.log.length - 1; i >= 0; i--) {
    const entry = before.log[i]!;
    if (entry.kind === 'play') return entry.seat === seat ? [...accepted, entry.seq] : accepted;
  }
  return accepted;
}

/** 公开的受罚座位决定质疑是否成功，未完成的质疑不计入分母。 */
export function reviewStats(log: readonly LogEntry[], accepted: readonly number[], seat = 0) {
  let challenger: number | undefined;
  let correct = 0, attempts = 0, caught = 0, streak = 0, best = 0;
  for (const entry of log) {
    if (entry.kind === 'challenge') challenger = entry.seat;
    if (entry.kind !== 'shot' || challenger === undefined) continue;
    if (challenger === seat) {
      attempts++;
      if (entry.seat !== seat) {
        correct++;
        best = Math.max(best, ++streak);
      } else streak = 0;
    } else if (entry.seat === seat) caught++;
    challenger = undefined;
  }
  return { correct, attempts, caught, successfulBluffs: accepted.length, challengeStreak: best };
}

/** 仅在本人出牌已被接受时调用，先检查座位以免读到电脑的盖牌。 */
export function doubleBluff(before: GameState, seat = 0) {
  const play = before.pendingPlay;
  return play?.seat === seat && play.cards.filter(c => !isNightTruth(before,c,seat)).length >= 2;
}

/** 只按已公开的质疑、亮牌与受罚座位判定，避免演出尚未揭晓就更新进度。 */
export function contractProgress(id: 'double' | 'bait' | 'detect', log: readonly LogEntry[], double: boolean, seat = 0) {
  const target = id === 'detect' ? 2 : 1;
  let count = id === 'double' && double ? 1 : 0;
  let challenger: number | undefined, player: number | undefined;
  for (const event of log) {
    if (count >= target || id === 'double') break;
    if (event.kind === 'challenge') challenger = event.seat;
    if (event.kind === 'reveal') player = event.seat;
    if (event.kind !== 'shot') continue;
    if (player !== undefined && challenger !== undefined) {
      if (id === 'bait' && player === seat && event.seat === challenger) count++;
      if (id === 'detect' && challenger === seat && event.seat === player) count++;
    }
    challenger = player = undefined;
  }
  return { count, target, done: count >= target };
}
