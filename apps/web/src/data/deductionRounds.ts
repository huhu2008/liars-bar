import { solveClaim } from '@liars/engine';

/** 每题使用独立的一副牌。标题和人物仅供叙事，答案由牌堆数量推导。 */
export const rounds = [
  { speaker: '狡狐', ...solveClaim('Q', 3, ['Q','A','Q','K','Q'], ['Q','K']) },
  { speaker: '鸦先生', ...solveClaim('K', 2, ['K','K','JOKER','K'], ['K','JOKER','K']) },
  { speaker: '小猫', ...solveClaim('A', 2, ['A','A','A','A','A'], ['K','A','K']) },
  { speaker: '屠夫', ...solveClaim('Q', 1, ['Q','Q','Q','JOKER','Q'], ['Q','Q','JOKER']) },
  { speaker: '老法师', ...solveClaim('K', 3, ['K','JOKER','K','A','K'], ['K','A','K']) },
  { speaker: '浪人', ...solveClaim('A', 2, ['A','Q','A','Q','A'], ['A','JOKER','A']) },
  // 第二组考查王牌消耗量，以及恰好能够凑齐的边界。
  { speaker:'屠夫', ...solveClaim('K', 3, ['K','JOKER','K','A'], ['K','K','JOKER']) },
  { speaker:'浪人', ...solveClaim('A', 1, ['A','A','A','JOKER'], ['A','A','A']) },
  { speaker:'鸦先生', ...solveClaim('Q', 2, ['Q','Q','Q','K','Q'], ['Q','JOKER']) },
  { speaker:'老法师', ...solveClaim('Q', 3, ['JOKER','Q','A','Q','Q'], ['Q','Q','K']) },
  { speaker:'狡狐', ...solveClaim('A', 2, ['A','JOKER','A','JOKER'], ['A','A','A']) },
  { speaker:'小猫', ...solveClaim('K', 3, ['K','K','JOKER'], ['JOKER','K','A']) },
  // 第三组增加明牌干扰，不能把无关点数也扣掉。
  { speaker:'浪人', ...solveClaim('K', 2, ['A','Q','K'], ['K','Q','A','K']) },
  { speaker:'小猫', ...solveClaim('A', 1, ['A','A','A','A'], ['JOKER','A','JOKER','A']) },
  { speaker:'狡狐', ...solveClaim('Q', 3, ['Q','Q','K','JOKER'], ['Q','Q','A','JOKER']) },
  { speaker:'屠夫', ...solveClaim('A', 3, ['A','A','Q','A'], ['K','A','Q','A']) },
  { speaker:'老法师', ...solveClaim('K', 2, ['K','K','JOKER','K','A'], ['K','Q','K','K']) },
  { speaker:'鸦先生', ...solveClaim('Q', 1, ['JOKER','Q','Q','Q'], ['K','Q','JOKER','Q']) },
];
