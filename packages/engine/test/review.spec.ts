import { expect, test } from 'vitest';
import { applyCommand, contractProgress, doubleBluff, createGame, rememberBluff, reviewStats, type Command } from '../src';

/** 只保留最后一张牌，走实际的清手、质疑和放过分支。 */
function lastPlay(truthful: boolean) {
  const game = createGame({names:['你','对手'],botSeats:[1],seed:2});
  const card = game.players[0].hand[0];
  game.players[0].hand = [card];
  game.turnSeat = 0;
  card.rank = truthful ? 'JOKER' : game.targetRank === 'Q' ? 'K' : 'Q';
  return applyCommand(game, {t:'PLAY', seat:0, cardIds:[card.id]}).state;
}

test('打空后放过只记本人的假牌，王牌算真牌', () => {
  const accept: Command = {t:'PLAY',seat:1,cardIds:[]};
  const before = lastPlay(false);
  const result = applyCommand(before,accept);
  expect(result.state.phase).toBe('round_end');
  expect(rememberBluff(before,accept,[])).toEqual([before.log.find(e=>e.kind==='play')!.seq]);
  expect(rememberBluff(lastPlay(true),accept,[])).toEqual([]);
  expect(rememberBluff(before,accept,[],1)).toEqual([]);
});

test('本人被揭穿不算质疑失败，空记录保留零分母', () => {
  const game = lastPlay(false);
  const command: Command = {t:'CHALLENGE',seat:1};
  expect(rememberBluff(game,command,[])).toEqual([]);
  expect(reviewStats(game.log,[])).toMatchObject({attempts:0, caught:0});
  const after = applyCommand(game,command).state;
  expect(reviewStats(after.log,[])).toMatchObject({attempts:0, caught:1, successfulBluffs:0});
  expect(reviewStats(after.log,[],1)).toMatchObject({attempts:1, correct:1, caught:0});
});

test('连续识破以本人质疑为准，判断失误中断连续次数', () => {
  const logs = [false,false,true,false].flatMap(truth =>
    applyCommand(lastPlay(truth),{t:'CHALLENGE',seat:1}).state.log);
  expect(reviewStats(logs,[],1)).toMatchObject({attempts:4,correct:3,challengeStreak:2});
});

test('两张普通假牌要在同一手，王牌和真牌不凑数', () => {
  const game = lastPlay(false);
  const cards = game.pendingPlay!.cards;
  cards.push({...cards[0], rank:'JOKER'});
  expect(doubleBluff(game)).toBe(false);
  cards.push({...cards[0], rank:game.targetRank!});
  expect(doubleBluff(game)).toBe(false);
  cards.push({...cards[0]});
  expect(doubleBluff(game)).toBe(true);
  expect(doubleBluff(game,1)).toBe(false);
  expect(contractProgress('double',game.log,true)).toEqual({count:1,target:1,done:true});
});

test('请君入套等到公开受罚才完成，识破两次允许中间失误', () => {
  const truth = applyCommand(lastPlay(true),{t:'CHALLENGE',seat:1}).state.log;
  const lie = applyCommand(lastPlay(false),{t:'CHALLENGE',seat:1}).state.log;
  expect(contractProgress('bait',truth.slice(0,truth.findIndex(e=>e.kind==='shot')),false).done).toBe(false);
  expect(contractProgress('bait',truth,false).done).toBe(true);
  expect(contractProgress('bait',lie,false).done).toBe(false);
  expect(contractProgress('detect',lie,false,1).count).toBe(1);
  expect(contractProgress('detect',[...lie,...truth,...lie],false,1).done).toBe(true);
  expect(contractProgress('detect',[...lie,...lie],false,0).count).toBe(0);
});
