import { chooseAction, type AiOptions } from './ai';
import type { Act, GameState, PublicResponse } from './types';

// 各角色的习惯演法、主动表演概率和试探倾向。
const styles: Record<string,[Act,number,number]> = {
  fox:['calm',.71,.27], raven:['silent',.58,.21], boar:['taunt',.66,.12],
  cat:['plead',.76,.24], mage:['calm',.54,.15], rogue:['taunt',.63,.31],
};

/** 只记最近公开的败仗。放过的牌不推断真假。 */
export function temper(history: PublicResponse[], seat: number, opponent: number) {
  const losses = history.slice(-12).filter(r =>
    (r.responderSeat===seat && r.playSeat===opponent && r.outcome==='truth') ||
    (r.playSeat===seat && r.responderSeat===opponent && r.outcome==='bluff'));
  return losses.length < 2 ? 0 : Math.min(.24, .08 * losses.length);
}

/** 先决定合法动作，再从自己的出牌中构造诱骗。试探动作也可能接正常出牌。 */
export function planTurn(game: GameState, seat: number, options: AiOptions) {
  const style = options.actorId && styles[options.actorId];
  if (!style) return { command:chooseAction(game,seat,options), feint:false };
  const [favorite, frequency, hesitation] = style;
  const history = game.responseHistory ?? [];
  const angry = game.pendingPlay ? temper(history,seat,game.pendingPlay.seat) : 0;
  const command = chooseAction(game,seat,{...options,aggression:(options.aggression ?? .5)+angry});
  const random = options.random ?? Math.random;
  const feint = !!game.pendingPlay && command.t!=='PASS' && random() < hesitation*(command.t==='CHALLENGE'?1:.42);
  if (command.t==='PLAY' && command.cardIds.length && random()<frequency) {
    const honest = command.cardIds.every(id=>game.players[seat]!.hand.some(c=>c.id===id && (c.rank===game.targetRank || c.rank==='JOKER')));
    const last = [...history].reverse().find(r=>r.playSeat===seat)?.act;
    // 真牌更常示弱设套，假牌也能做同样的动作，避免暴露底牌。
    const acts:Act[] = ['calm','plead','taunt','silent'];
    const roll = random();
    const preferred = roll < (honest?.32:.17) ? 'plead' : roll < .73 ? favorite : acts[Math.floor(random()*4)]!;
    const other = acts.filter(a=>a!==last);
    command.act = preferred===last ? other[Math.floor(random()*other.length)]! : preferred;
  }
  return { command, feint };
}
