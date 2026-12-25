import { describe, expect, it } from 'vitest';
import {
  applyCommand, chooseAction, createGame, project, Rng,
  type AiOptions, type Card, type GameState, type PublicResponse,
} from '../src';

/** 固定一副两真两假的牌，让所有角色在相同起点作选择。 */
function table(): GameState {
  const game = createGame({ names: ['甲', '乙', '丙', '丁'], seed: 73 });
  game.targetRank = 'Q';
  game.players[0].hand = (['Q', 'JOKER', 'A', 'K'] as const).map((rank, i) => ({
    rank, id: String(i), suit: 'S',
  }));
  return game;
}

/** 生成已经结束的公开应答，允许独立改变出牌者、应答者及张数。 */
function history(outcome: PublicResponse['outcome'], count = 2, playSeat = 2, responderSeat = 1): PublicResponse[] {
  return Array.from({ length: 6 }, () => ({ playSeat, responderSeat, count, outcome }));
}

/** 每次决策重新创建种子，使两套历史在相同的随机输入上逐次对照。 */
function sample(game: GameState, options: AiOptions = {}) {
  return Array.from({ length: 512 }, (_, seed) => {
    const rng = new Rng(seed);
    const cmd = chooseAction(game, 0, { aggression: .54, lieBias: .34, ...options, random: () => rng.next() });
    return cmd.t === 'PLAY' ? cmd.cardIds.join('') : cmd.t;
  });
}

/** 控制本座在牌桌上面对的上家与声明数量。 */
function faceClaim(): GameState {
  const game = table();
  game.pendingPlay = { seat: 3, claimCount: 2, cards: game.players[3].hand.slice(0, 2) };
  return game;
}

/** 只统计质疑次数，避免把“跟牌后出几张”混进判断真假的能力。 */
function challenges(game: GameState) {
  return sample(game).filter(value => value === 'CHALLENGE').length;
}

describe('只从公开应答学习', () => {
  it('未结算与非法操作不记入，覆盖后只记录放过，翻牌时才有真假', () => {
    const game = table();
    const first = applyCommand(game, { t: 'PLAY', seat: 0, cardIds: ['2', '3'] }).state;
    expect(first.responseHistory).toEqual([]);
    const invalid = applyCommand(first, { t: 'PLAY', seat: 1, cardIds: ['不存在'] });
    expect(invalid.error).toBe('CARD_NOT_IN_HAND');
    expect(invalid.state.responseHistory).toEqual([]);
    const card = first.players[1].hand[0];
    const next = applyCommand(first, { t: 'PLAY', seat: 1, cardIds: [card.id] }).state;
    expect(next.responseHistory).toEqual([{ playSeat: 0, responderSeat: 1, count: 2, outcome: 'accepted' }]);
    const reveal = applyCommand(next, { t: 'CHALLENGE', seat: 2 }).state;
    expect(reveal.responseHistory).toEqual([
      ...next.responseHistory!,
      { playSeat: 1, responderSeat: 2, count: 1, outcome: card.rank === 'Q' || card.rank === 'JOKER' ? 'truth' : 'bluff' },
    ]);
    expect(project(reveal, 0)).not.toHaveProperty('responseHistory');
    expect(first.responseHistory).toEqual([]);
  });

  it('末牌无人质疑不会猜测真假，新轮保留记忆，重新开桌清空', () => {
    const game = table();
    game.players[0].hand = game.players[0].hand.slice(2);
    const empty = applyCommand(game, { t: 'PLAY', seat: 0, cardIds: ['2', '3'] }).state;
    const won = applyCommand(empty, { t: 'PLAY', seat: 1, cardIds: [] }).state;
    expect(won.roundWinnerSeat).toBe(0);
    expect(won.responseHistory).toEqual([{ playSeat: 0, responderSeat: 1, count: 2, outcome: 'accepted' }]);
    const next = applyCommand(won, { t: 'NEXT_ROUND' }).state;
    expect(next.round).toBe(won.round + 1);
    expect(next.responseHistory).toEqual(won.responseHistory);
    expect(table().responseHistory).toEqual([]);
  });

  it('决策不读取暗牌、牌堆、弃牌和随机游标，也不改写历史', () => {
    const game = faceClaim();
    game.responseHistory = history('bluff', 2, 3, 1);
    const before = sample(game);
    const snapshot = JSON.stringify(game.responseHistory);
    // 主动令越权读取抛错，防止偶然选牌相同掩盖偷看行为。
    function forbid(): never { throw Error('读取暗牌或内部随机状态'); }
    for (const player of game.players.slice(1)) Object.defineProperty(player, 'hand', { get: forbid });
    Object.defineProperty(game.pendingPlay!, 'cards', { get: forbid });
    for (const key of ['deck', 'discard', 'rng', 'seed']) Object.defineProperty(game, key, { get: forbid });
    expect(sample(game)).toEqual(before);
    expect(JSON.stringify(game.responseHistory)).toBe(snapshot);
  });

  it('存档恢复后逐次决策不变，旧存档首次应答再建立历史', () => {
    const game = faceClaim();
    game.responseHistory = history('truth', 2, 3, 1);
    const saved: GameState = JSON.parse(JSON.stringify(game));
    expect(sample(saved)).toEqual(sample(game));
    delete saved.responseHistory;
    expect(sample(saved)).toEqual(sample(faceClaim()));
    const played = applyCommand(saved, { t: 'PLAY', seat: 0, cardIds: ['0'] });
    expect(played.error).toBeUndefined();
    expect(played.state.responseHistory).toEqual([{ playSeat: 3, responderSeat: 0, count: 2, outcome: 'accepted' }]);
  });
});

describe('固定随机种子下的反制差异', () => {
  it('只因相同上家、相同张数的揭晓改变质疑，放过不能当真话', () => {
    const game = faceClaim();
    const normal = challenges(game);
    game.responseHistory = history('accepted', 2, 3, 2);
    expect(challenges(game)).toBe(normal);
    game.responseHistory = history('bluff', 1, 3, 2);
    expect(challenges(game)).toBe(normal);
    game.responseHistory = history('bluff', 2, 1, 2);
    expect(challenges(game)).toBe(normal);
    game.responseHistory = history('truth', 2, 3, 2);
    const trusted = challenges(game);
    game.responseHistory = history('bluff', 2, 3, 2);
    const doubted = challenges(game);
    expect(trusted).toBeLessThan(normal - 20);
    expect(doubted).toBeGreaterThan(normal + 50);
  });

  it('下家常放两张就多诈两张，多疑就用真牌和王牌引诱；跳过已淘汰座位', () => {
    const game = table();
    const neutral = sample(game);
    game.responseHistory = history('accepted');
    const passive = sample(game);
    game.responseHistory = history('bluff');
    const suspicious = sample(game);
    // 两张假牌按 A/K 的顺序打出，真牌优先用 Q 再补王牌。
    expect(passive.filter(value => value === '23').length).toBeGreaterThan(neutral.filter(value => value === '23').length + 100);
    expect(suspicious.filter(value => value === '01').length).toBeGreaterThan(neutral.filter(value => value === '01').length + 100);
    game.players[1].alive = false;
    expect(sample(game)).toEqual(neutral);
    game.responseHistory = history('truth', 2, 3, 2);
    expect(sample(game)).toEqual(suspicious);
  });

  it('连续赢下质疑增强信心，输掉一次后重置，被抓后减少主动诈牌', () => {
    const game = faceClaim();
    const normal = challenges(game);
    game.responseHistory = history('bluff', 1, 2, 0);
    game.correctChallenges[0] = 6;
    expect(challenges(game)).toBeGreaterThan(normal + 25);
    game.responseHistory.push({ playSeat: 2, responderSeat: 0, count: 1, outcome: 'truth' });
    expect(challenges(game)).toBe(normal);
    const bluff = table();
    bluff.responseHistory = history('accepted');
    const fresh = sample(bluff).filter(ids => /[23]/.test(ids)).length;
    bluff.liesBySeat[0] = 3;
    expect(sample(bluff).filter(ids => /[23]/.test(ids)).length).toBeLessThan(fresh - 100);
  });

  it('没有可用真牌时不凭空生成诱饵，全真能清空时不拆手', () => {
    const game = table();
    game.responseHistory = history('truth');
    const base: Card[] = game.players[0].hand;
    game.players[0].hand = base.slice(2);
    expect(sample(game).every(ids => /^[23]+$/.test(ids))).toBe(true);
    game.players[0].hand = base.slice(0, 2);
    expect(sample(game).every(ids => ids === '01')).toBe(true);
  });
});

describe('难度只影响对公开记录的利用', () => {
  it('标准档逐次保持旧决策；休闲档不记对手，高手档更早抓住重复诈唬', () => {
    const game = faceClaim();
    const baseline = sample(game);
    game.responseHistory = history('bluff', 2, 3, 1).slice(0, 2);
    const standard = sample(game);
    expect(sample(game, { difficulty: 'standard' })).toEqual(standard);
    expect(sample(game, { difficulty: 'easy' })).toEqual(baseline);
    // 用配对种子比较质疑次数，避免不同随机序列造成虚假差异。
    const count = (moves: string[]) => moves.filter(m => m === 'CHALLENGE').length;
    expect(count(standard)).toBeGreaterThan(count(baseline));
    expect(count(sample(game, { difficulty: 'hard' }))).toBeGreaterThan(count(standard));
  });

  it('高手也不能识别尚未翻开的牌，或读取其他玩家的手牌', () => {
    const game = faceClaim();
    game.responseHistory = history('truth', 2, 3, 1);
    const expected = sample(game, { difficulty: 'hard' });
    /** 越权读取时直接让测试失败。 */
    function forbid(): never { throw new Error('越权读取暗牌'); }
    for (const player of game.players.slice(1)) Object.defineProperty(player, 'hand', { get: forbid });
    Object.defineProperty(game.pendingPlay!, 'cards', { get: forbid });
    expect(sample(game, { difficulty: 'hard' })).toEqual(expected);
  });
});
