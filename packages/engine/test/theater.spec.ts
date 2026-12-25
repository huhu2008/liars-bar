import { describe, expect, it } from 'vitest';
import { applyCommand, chooseAction, createGame, project, type Act, type AiOptions, type GameState, type PublicResponse } from '../src';

/** 固定公开声明与下家手牌，演法之外保持同一局面。 */
function play(act?: Act, cheer?: boolean) {
  const game = createGame({ names: ['玩家', '电脑', '旁观者'], seed: 42 });
  game.turnSeat = 0;
  const cardIds = game.players[0].hand.slice(0, 2).map(c => c.id);
  return applyCommand(game, { t: 'PLAY', seat: 0, cardIds, act, cheer });
}

/** 均匀采样质疑随机数，避免靠随机胜负猜测行为变化。 */
function count(game: GameState, actorId: string, aggression = .5, difficulty: AiOptions['difficulty'] = 'standard') {
  let total = 0;
  for (let i = 0; i < 512; i++) {
    const decision = chooseAction(game, 1, { actorId, aggression, difficulty, random: () => (i + .5) / 512 });
    if (decision.t === 'CHALLENGE') total++;
  }
  return total;
}

/** 用不同声明张数和不在这次质疑中的座位，隔离演法、张数和连胜三个影响。 */
function memory(outcome: PublicResponse['outcome'], act: Act, playSeat = 0): PublicResponse[] {
  return Array.from({ length: 4 }, () => ({ playSeat, responderSeat: 2, count: 1, act, outcome }));
}

describe('戏精牌桌的公开演法', () => {
  it('只公布演法和张数，放过不记真假，下一手不会自动继承演法', () => {
    const { state, events } = play('taunt', true);
    expect(events[0]).toMatchObject({ t: 'PLAYED', act: 'taunt', cheer: true });
    const view = project(state, 1);
    expect(view.pendingPlay).toEqual({ seat: 0, count: 2, act: 'taunt', cheer: true });
    expect(view.log.at(-1)).toMatchObject({ kind: 'play', act: 'taunt', cheer: true });
    expect(view.log.at(-1)).not.toHaveProperty('cards');
    expect(state.responseHistory).toEqual([]);
    const response = applyCommand(state, { t: 'PLAY', seat: 1, cardIds: [state.players[1].hand[0].id] }).state;
    expect(response.responseHistory).toEqual([
      { playSeat: 0, responderSeat: 1, count: 2, outcome: 'accepted', act: 'taunt', cheer: true },
    ]);
    expect(project(response, 0).pendingPlay).toEqual({ seat: 1, count: 1 });
    expect(project(response, 0)).not.toHaveProperty('responseHistory');
    const challenge = applyCommand(state,{t:'CHALLENGE',seat:1}).state;
    expect(challenge.responseHistory?.[0]).toMatchObject({
      act: 'taunt', cheer: true, outcome: challenge.lastReveal?.truthful ? 'truth' : 'bluff',
    });
  });

  it('四种演法随存档恢复，经典桌、非法演法和无挑衅的起哄不产生额外字段', () => {
    for (const act of ['taunt','plead','calm','silent'] as const) {
      const result = play(act, true);
      expect(result.state.pendingPlay?.act).toBe(act);
      expect(result.state.pendingPlay?.cheer).toBe(act === 'taunt' ? true : undefined);
      const saved: GameState = JSON.parse(JSON.stringify(result.state));
      expect(count(saved,'fox')).toBe(count(result.state,'fox'));
      expect(saved.rng).toBe(play().state.rng);
    }
    expect(play('invalid' as Act, true)).toEqual(play());
    expect(play(undefined,true)).toEqual(play());
    expect(count(play().state,'boar')).toBe(count(play().state,'raven'));
  });

  it('六名角色对四种演法的反应有差异，起哄只增强挑衅', () => {
    const signatures = new Set<string>();
    for (const actor of ['fox','raven','boar','cat','mage','rogue']) {
      const counts = (['taunt','plead','calm','silent'] as const).map(act=>count(play(act).state,actor));
      signatures.add(counts.join(','));
      expect(count(play('taunt',true).state,actor)).toBeGreaterThan(counts[0]);
      expect(count(play('plead',true).state,actor)).toBe(counts[1]);
      expect(new Set(counts).size).toBe(4);
    }
    expect(signatures.size).toBe(6);
    expect(count(play('plead').state,'boar',.24)).toBeGreaterThan(count(play('plead').state,'raven',.48));
  });

  it('同一演法跨张数学习，放过、其他演法、其他座位都不作真假依据', () => {
    const game = play('plead').state;
    const baseline = count(game,'raven');
    for (const previous of [memory('accepted','plead'), memory('truth','silent'), memory('bluff','plead',2)]) {
      game.responseHistory = previous;
      expect(count(game,'raven')).toBe(baseline);
    }
    game.responseHistory = memory('truth','plead');
    expect(count(game,'raven')).toBeLessThan(baseline);
    game.responseHistory = memory('bluff','plead');
    const suspicious = count(game,'raven');
    expect(suspicious).toBeGreaterThan(baseline);
    expect(count(game,'raven',.5,'hard')).toBeGreaterThan(suspicious);
    expect(count(game,'raven',.5,'easy')).toBe(baseline);
  });

  it('换掉暗牌不改变判断，即使禁止读取暗牌、弃牌及游标也能正常决策', () => {
    const game = play('taunt',true).state;
    game.responseHistory = memory('truth','taunt');
    const before = count(game,'boar',.24);
    game.pendingPlay!.cards.forEach(card=>{card.rank='JOKER'});
    expect(count(game,'boar',.24)).toBe(before);
    /** 任何越权访问立即中止，避免只比结果掩盖隐含读取。 */
    function forbid(): never { throw new Error('读取了非公开信息'); }
    Object.defineProperty(game.pendingPlay!, 'cards', { get: forbid });
    for (const player of game.players.filter(p=>p.seat!==1)) Object.defineProperty(player,'hand',{get:forbid});
    for (const key of ['deck','discard','seed','rng']) Object.defineProperty(game,key,{get:forbid});
    expect(count(game,'boar',.24)).toBe(before);
  });
});
