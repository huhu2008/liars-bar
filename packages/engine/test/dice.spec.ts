import { expect, it } from 'vitest';
import { actDice,diceDecision,diceEnded,legalBid,rerollDice,startDice } from '../src/dice';

it('叫价按数量、点数递增，拒绝越权、非整数和超出桌面骰数',()=>{
  const game=startDice(11);
  expect(actDice(game,1,{count:1,face:1})).toBe(game);
  expect(actDice(game,0,'challenge')).toBe(game);
  const last={count:3,face:5};
  for (const [count,face] of [[13,1],[3,5],[2,6],[4,7],[4,0],[1.5,6]] as const)
    expect(legalBid({count,face},last,12)).toBe(false);
  expect(legalBid({count:3,face:6},last,12)).toBe(true);
  expect(legalBid({count:4,face:1},last,12)).toBe(true);
});
it('恰好叫中时质疑者失骰，错误时喊价者失骰，揭晓后锁定',()=>{
  const game=startDice(11);
  const exact=game.hands.flat().filter(n=>n===1).length;
  for (const count of [exact,exact+1]) {
    const result=actDice(actDice(game,0,{face:1,count}),1,'challenge');
    expect(result.reveal?.loser).toBe(count===exact ? 1 : 0);
    expect(actDice(result,1,'challenge')).toBe(result);
    expect(rerollDice(result).turn).toBe(result.reveal?.loser);
  }
});
it('一百局独立模拟能结束，轮转不包含出局座位，骰数守恒',()=>{
  for(let seed=0;seed<100;seed++) {
    let game=startDice(seed);
    for(let i=0;i<800 && !diceEnded(game);i++) {
      const before=game;
      if(game.reveal) game=rerollDice(game);
      else {
        const total=game.hands.flat().length;
        expect(total).toBe(13-game.round);
        expect(game.sizes[game.turn]).toBeGreaterThan(0);
        game=actDice(game,game.turn,diceDecision(game.hands[game.turn]!,total,game.bid));
      }
      expect(game).not.toBe(before);
    }
    expect(diceEnded(game)).toBe(true);
    expect(rerollDice(game)).toBe(game);
  }
});
