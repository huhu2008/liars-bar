import type { GameState } from '@liars/engine';

/** 胜场只属于同一批座位。旧存档、损坏的数组或每日挑战不继承系列。 */
export function restoreSeries(value: unknown, seats: number, daily?: string): number[] {
  if (daily || !Array.isArray(value) || value.length !== seats) return [];
  return value.every(n => Number.isSafeInteger(n) && n >= 0) ? value : [];
}

/** 存档只保留开局前的胜场。结算展示和再战用同一函数投影本局，反复查看不会叠加。 */
export function seriesAfter(wins: readonly number[], seats: number, game: Pick<GameState, 'phase' | 'winnerSeat'>): number[] {
  const winner = game.phase === 'game_end' ? game.winnerSeat : null;
  return Array.from({ length: seats }, (_, seat) => (wins[seat] ?? 0) + (seat === winner ? 1 : 0));
}
