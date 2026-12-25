import type { Act, PublicAct } from './types';

/** 逐项提取公开信号，不把整条命令或 pendingPlay 中的牌传到历史、日志或投影。 */
export function publicAct({ act, cheer }: PublicAct): PublicAct {
  if (act === 'taunt') return cheer === true ? { act, cheer } : { act };
  if (act === 'plead' || act === 'calm' || act === 'silent') return { act };
  return {};
}

// 只调整本次质疑意愿。野猪好胜、容易追着弱势打，乌鸦和法师更警惕故作镇定。
const instincts: Record<string, Record<Act, number>> = {
  fox:   { taunt: -.09, plead: .11, calm: -.05, silent: .16 },
  raven: { taunt: -.12, plead: -.07, calm: .18, silent: .05 },
  boar:  { taunt: .35, plead: .29, calm: -.11, silent: -.06 },
  cat:   { taunt: .08, plead: -.19, calm: .04, silent: .22 },
  mage:  { taunt: -.06, plead: .06, calm: .14, silent: -.13 },
  rogue: { taunt: .23, plead: .16, calm: -.14, silent: .07 },
};

/** 已揭晓的同人同演法逐步取代第一印象。起哄只影响当前挑衅，不改变之后的牌型策略。 */
export function actedSuspicion(
  base: number, signal: PublicAct, actorId: string | undefined, truths: number, bluffs: number,
): number {
  const { act, cheer } = publicAct(signal);
  if (!act || !actorId || !Object.hasOwn(instincts,actorId)) return base;
  const first = instincts[actorId][act];
  // 两份先验抵消偶然单次输赢。长期反复用真牌设套后，对手会更倾向放过。
  const shift = (2 * first + .48 * (bluffs - truths)) / (2 + truths + bluffs);
  const suspicion = Math.max(.04, Math.min(.98, base + shift));
  return cheer ? suspicion + .32 * (1 - suspicion) : suspicion;
}
