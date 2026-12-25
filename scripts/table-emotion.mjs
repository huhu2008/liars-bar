// 以浏览器实际使用的投影和表情函数检查真假隔离及动画衰减。
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.goto(process.env.GAME_URL || 'http://localhost:5183/');
  const report = await page.evaluate(async () => {
    const { readFeelings, makeExpression } = await import('/src/three/tableEmotion.ts');
    const { presentedTable } = await import('/src/data/challengeReveal.ts');
    const seats = [0, 1, 2, 3].map(seat => ({ seat, alive: true, cardCount: 3 }));
    const before = { phase: 'turn', round: 1, seats, targetRank: 'K', turnSeat: 2, bullets: 1,
      log: [{ seq: 1, kind: 'play', round: 1, seat: 1 }], publicCards: [], rankRemaining: 5,
      lastReveal: null, pendingPlay: { seat: 1, count: 2 } };
    // 第一张均为真，第二张才有差异。翻到第一张时两组应完全相同。
    function cues(turned, truthful) {
      const cards = [{ rank: 'K' }, { rank: truthful ? 'K' : 'Q' }];
      const view = { ...before, phase: 'round_end', pendingPlay: null,
        log: [...before.log, { seq: 2, round: 1, kind: 'challenge', seat: 2 },
          { seq: 3, round: 1, kind: 'reveal', seat: 1, cards }],
        lastReveal: { playSeat: 1, challengerSeat: 2, punishedSeat: truthful ? 2 : 1, cards, truthful } };
      return readFeelings(presentedTable(view, { before, turned }));
    }
    // 固定采样源以复现收敛和变体，同一事件不能循环重播。
    function sample(role, seed) {
      const update = makeExpression(role, () => seed);
      let peak = 0;
      const cue = cues(2, false)[1];
      for (let i = 0; i < 180; i++) peak = Math.min(peak, update(cue, 1 / 60, true).value);
      const end = update(cue, 1 / 60, true);
      return [peak, end.value, end.variant];
    }
    return { stages: [0,1,2].map(n => [cues(n,true), cues(n,false)]),
      samples: ['rogue','mage','fox','cat','boar','raven'].map(role => [sample(role,.42),sample(role,.8)]) };
  });
  for (const [truth, bluff] of report.stages.slice(0, 2)) assert.deepEqual(truth, bluff);
  const [truth, bluff] = report.stages[2];
  assert.ok(truth[1].intensity > 0 && truth[2].intensity < 0 && bluff[1].intensity < 0 && bluff[2].intensity > 0);
  for (const pair of report.samples) {
    assert.notEqual(pair[0][2], pair[1][2]);
    for (const [peak, end] of pair) assert.ok(peak < -.7 && Math.abs(end) < .001);
  }
  console.log('翻牌前后信息隔离、六人双变体与归位通过');
} finally {
  await browser.close();
}
