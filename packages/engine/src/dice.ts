import { Rng } from './rng';

export type DiceBid = { count: number; face: number };
export type DiceGame = {
  seed: number; round: number; turn: number; hands: number[][]; sizes: number[];
  bid?: DiceBid & { seat: number };
  reveal?: { actual: number; loser: number; challenger: number };
};
/** 每轮独立重掷，保留种子便于复现争议。 */
function roll(seed: number, round: number, turn: number, sizes: number[]): DiceGame {
  const rng = new Rng(seed);
  const hands = sizes.map(n => Array.from({ length:n }, () => 1+rng.int(6)));
  return { hands, seed:rng.state, round, turn, sizes };
}
/** 一人对三位酒客，每位三骰。 */
export function startDice(seed: number) {
  return roll(seed, 1, 0, [3,3,3,3]);
}
/** 点数不作万能牌，数量优先、同数量必须提高点数。 */
export function legalBid(bid: DiceBid, last: DiceBid | undefined, total: number) {
  return Number.isInteger(bid.face) && bid.face >= 1 && bid.face <= 6 &&
    Number.isInteger(bid.count) && bid.count >= 1 && bid.count <= total &&
    (!last || bid.count > last.count || (bid.count === last.count && bid.face > last.face));
}
/** 跳过已出局的座位。 */
function nextSeat(sizes: number[], turn: number) {
  do { turn = (turn + 1) % sizes.length; } while (!sizes[turn]);
  return turn;
}
/** 只在质疑后展示全部骰子；失骰者下轮先叫。 */
export function actDice(game: DiceGame, seat: number, action: DiceBid | 'challenge'): DiceGame {
  if (seat !== game.turn || game.reveal) return game;
  const { sizes, bid } = game;
  if (action !== 'challenge') {
    if (!legalBid(action,bid,sizes.reduce((a,b)=>a+b,0))) return game;
    return { ...game, turn:nextSeat(sizes,seat), bid:{...action,seat} };
  }
  if (!bid) return game;
  const actual = game.hands.flat().filter(n=>n===bid.face).length;
  const loser = actual >= bid.count ? seat : bid.seat;
  return { ...game, sizes:sizes.map((n,i)=>i===loser ? n-1 : n), reveal:{ actual, loser, challenger:seat } };
}
/** 单人桌在玩家出局或其余三位出局时结束。 */
export function diceEnded(game: DiceGame) {
  return !game.sizes[0] || game.sizes.filter(Boolean).length === 1;
}
/** 停留在揭晓画面，直到玩家主动继续。 */
export function rerollDice(game: DiceGame) {
  if (!game.reveal || diceEnded(game)) return game;
  const loser = game.reveal.loser;
  return roll(game.seed, game.round+1, game.sizes[loser] ? loser : nextSeat(game.sizes,loser), game.sizes);
}
/** 电脑只收到自己的骰子、总数和上一口叫价。按手中同点数和未知骰子的期望判断。 */
export function diceDecision(hand: number[], total: number, last?: DiceBid): DiceBid | 'challenge' {
  const estimate = (face: number) => hand.filter(n=>n===face).length + (total-hand.length)/6;
  const doubt = last && last.count > estimate(last.face)+0.65;
  if (doubt) return 'challenge';
  let best: DiceBid | undefined;
  let score = -Infinity;
  for (let face=1; face<=6; face++) {
    const count = last ? last.count+Number(face<=last.face) : Math.max(1,Math.floor(estimate(face)));
    const value = estimate(face)-count;
    if (value > score && legalBid({face,count},last,total)) { best={face,count}; score=value; }
  }
  return best && score >= -1 ? best : 'challenge';
}
