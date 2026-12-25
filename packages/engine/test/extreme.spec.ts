import { expect, test } from 'vitest';
import { applyCommand, createGame } from '../src';

/** 在相同随机数下比较极限和普通规则，检查空枪、命中以及上限。 */
test('极限局只改变空枪后的弹数，不改变当次判定', () => {
  for (const bullets of [1, 3, 5, 6]) {
    let empty = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const game = createGame({names:['甲','乙'],botSeats:[1],seed});
      game.bullets = bullets;
      game.turnSeat = 0;
      game.pendingPlay = {seat:1, cards:[game.players[1].hand.pop()!], claimCount:1};
      const command = {t:'CHALLENGE',seat:0} as const;
      const base = applyCommand(game, command).state;
      const variant = applyCommand({...game, emptyIncrement:2}, command).state;
      expect(variant.lastReveal).toEqual(base.lastReveal);
      const hit = variant.lastReveal!.died;
      if (!hit) empty++;
      expect(base.bullets).toBe(hit ? bullets : Math.min(6,bullets+1));
      expect(variant.bullets).toBe(hit ? bullets : Math.min(6,bullets+2));
    }
    expect(empty > 0).toBe(bullets < 6);
  }
});
