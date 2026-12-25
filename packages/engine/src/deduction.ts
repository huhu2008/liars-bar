import { createDeck } from './cards';
import { HAND_SIZE, MAX_PLAY, MIN_PLAY } from './reducer';
import { JOKER_RANK, type Card, type TableRank } from './types';

type KnownRank = TableRank | typeof JOKER_RANK;

/** 明牌练习只给出玩家手牌和预先移出的公开牌，绝不需要构造或检查对手暗牌。 */
export function solveClaim(target: TableRank, claim: number, mine: KnownRank[], exposed: KnownRank[]) {
  if (!Number.isInteger(claim) || claim < MIN_PLAY || claim > MAX_PLAY || mine.length > HAND_SIZE) {
    throw new Error('手牌或声明数量不合法');
  }
  const deck = createDeck();
  /** 同一张实体牌只能在题面出现一次。 */
  function take(rank: KnownRank): Card {
    const index = deck.findIndex(card => card.rank === rank);
    if (index < 0) throw new Error('已知牌超出牌堆数量');
    return deck.splice(index, 1)[0]!;
  }
  const hand = mine.map(take);
  const visible = exposed.map(take);
  if (deck.length < claim) throw new Error('余牌不足以出牌');
  const left = deck.filter(card => card.rank === target).length;
  const wild = deck.filter(card => card.rank === JOKER_RANK).length;
  // 数量足够只能说明存在一种可能，不能推断对手实际拿到了这些牌。
  return { target, claim, hand, visible, left, wild, impossible: left + wild < claim };
}
