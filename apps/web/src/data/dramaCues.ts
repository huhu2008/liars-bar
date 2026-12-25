import type { PlayerView } from '@liars/engine';

/** 只看公开余牌，翻牌和举枪阶段让出镜头和音乐。 */
export function lastCard(view: PlayerView) {
  return view.phase === 'turn' && view.seats.some(s => s.alive && s.cardCount === 1);
}

/** 弹仓只读公开投影，枪击结算阶段不提前表现下一轮的危险度。 */
export function dangerTurn(view: PlayerView) {
  return view.phase === 'turn' && view.bullets >= 5;
}
