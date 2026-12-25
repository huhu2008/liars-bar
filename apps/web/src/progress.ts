import type { GameState, LogEntry } from '@liars/engine';
import { CHARACTERS } from './data/characters';

/** 收藏只影响外观；解锁后随时可在原装与收藏款之间切换。 */
export const SKINS = {
  back: { category: '牌背', name: '夜金密印', need: 10, color: '#312347' },
  dice: { category: '骰子', name: '翠玉金点', need: 20, color: '#276f67' },
  cup: { category: '酒杯', name: '月银酒杯', need: 40, color: '#a9bfca' },
  cloth: { category: '桌布', name: '波尔多红', need: 65, color: '#882742' },
} as const;
export type Skin = keyof typeof SKINS;
export const SKIN_IDS = Object.keys(SKINS) as Skin[];
export const TITLES = [
  [0,'新来客'], [20,'酒馆熟客'], [60,'老牌手'], [120,'读心高手'], [240,'不败传说'],
] as const;

/** 仅保留对阵双方的公开交锋结果，未揭开的诈唬不会进入对手记忆。 */
export interface Encounter {
  exposed: number;
  trusted: number;
  caught: number;
  misread: number;
}
export type Rivalries = Record<string, Encounter>;

/** 空白关系不默认任何猜测。 */
export function newEncounter(): Encounter {
  return { exposed: 0, trusted: 0, caught: 0, misread: 0 };
}

/** 公开的一次质疑，只有看到受罚事件才落定，避免提前展示结果。 */
function clashes(log: readonly LogEntry[]) {
  const resolved: { challenger:number; player:number; loser:number; reveal:LogEntry }[] = [];
  let challenger: number | undefined, reveal: LogEntry | undefined;
  for (const e of log) {
    if (e.kind === 'round' || e.kind === 'challenge') {
      challenger = e.kind === 'challenge' ? e.seat : undefined;
      reveal = undefined;
    }
    if (e.kind === 'reveal') reveal = e;
    if (e.kind !== 'shot' || challenger === undefined || reveal?.seat === undefined) continue;
    if (e.seat === challenger || e.seat === reveal.seat) {
      resolved.push({ challenger, player: reveal.seat, loser:e.seat, reveal });
    }
    challenger = undefined;
    reveal = undefined;
  }
  return resolved;
}

/** 玩家换角色后仍是同一位玩家，对手只记住自己亲身参与的公开质疑。 */
export function encountersFrom(game: Pick<GameState,'players'|'log'>): Rivalries {
  const result: Rivalries = {};
  for (const { challenger,player,loser } of clashes(game.log)) {
    if (challenger !== 0 && player !== 0) continue;
    const name = game.players[challenger === 0 ? player : challenger]?.name;
    const id = CHARACTERS.find(hero=>hero.name === name)?.id;
    if (!id) continue;
    const row = result[id] ??= newEncounter();
    if (challenger === 0) row[loser === 0 ? 'misread' : 'exposed']++;
    else row[loser === 0 ? 'caught' : 'trusted']++;
  }
  return result;
}

/** 被当场抓到的次数越多越容易被质疑，反复冤枉真人则让对手更慎重。 */
export function doubtAdjustment(row?: Encounter): number {
  if (!row) return 0;
  return .1 * (row.caught - row.trusted) / (2 + row.caught + row.trusted);
}

/** 只从本人的已过关序号、公开声明张数及翻牌中选出两类高光。 */
export function highlights(log: readonly LogEntry[], accepted: readonly number[], seat: number) {
  const passed = new Set(accepted);
  let bluff: { round:number; count:number; final:boolean } | undefined;
  for (const [i,e] of log.entries()) {
    if (e.kind !== 'play' || e.seat !== seat || !passed.has(e.seq)) continue;
    const count = Number(/打出\s*(\d+)\s*张/.exec(e.text)?.[1] ?? 0);
    if (!count) continue;
    const final = log[i+1]?.kind === 'end' && log[i+1]?.seat === seat;
    // 优先保留用最后一手过关的惊险瞬间，其次比较声明张数。
    if (!bluff || (final && !bluff.final) || (final === bluff.final && count > bluff.count)) bluff={round:e.round,count,final};
  }
  let call: { round:number; count:number; player:number } | undefined;
  for (const {challenger,player,loser,reveal} of clashes(log)) {
    if (challenger !== seat || player !== loser) continue;
    const count = reveal.cards?.length ?? 0;
    if (count && (!call || count > call.count)) call={round:reveal.round,count,player};
  }
  return {bluff, call};
}
