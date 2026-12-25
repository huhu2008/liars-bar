import { expect, test } from 'vitest';
import { solveClaim } from '../src/deduction';

test('全靠两张王牌刚好能凑齐，三张则必假', () => {
  for (const claim of [2, 3]) {
    expect(solveClaim('Q', claim, ['Q','Q','Q','Q','Q'], ['Q'])).toMatchObject({
      left: 0, wild: 2, impossible: claim === 3,
    });
  }
});

test('手里和明牌各有一王，剩余有效牌只计目标牌', () => {
  expect(solveClaim('K', 2, ['JOKER','K','K','K'], ['K','K','JOKER'])).toMatchObject({
    left: 1, wild: 0, impossible: true,
  });
});

test('拒绝超量牌、非法出牌数量和过长手牌', () => {
  expect(() => solveClaim('A', 1, ['JOKER'], ['JOKER','JOKER'])).toThrow();
  expect(() => solveClaim('K', 2, ['K','K','K','K'], ['K','K','K'])).toThrow();
  expect(() => solveClaim('Q', 1, ['Q','Q','Q','K','A','A'], [])).toThrow();
  for (const n of [0, 1.5, 4]) expect(() => solveClaim('K', n, [], [])).toThrow();
});
