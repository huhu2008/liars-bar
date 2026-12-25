import type { NightAction, NightView } from './night';
import type { Card, Command } from './types';
import { clamp01, claimTruthProbability } from './knowledge';

/** 特殊桌只传自己的牌、本人购买的情报与公开指标，不给策略层传整桌状态。 */
export interface NightDecision {
  seat: number;
  night: NightView;
  good: Card[];
  bad: Card[];
  aggression: number;
  difficulty: 'easy' | 'standard' | 'hard';
  bullets: number;
  urgency: number;
  random: () => number;
}

/** 上手观察。反应记录只计公开翻牌，停电时不用出牌历史或剩余手牌数。 */
export interface NightClaim {
  opponent: number;
  count: number;
  final: boolean;
  knownFalse: boolean;
  remaining: number;
  unseen: number;
  truths: number;
  bluffs: number;
}

/** 用合法行动清单判断是否能买、能换、能使用天赋，费用和次数由归约层统一核销。 */
function special(seat: number, action: NightAction, cards?: Card[]): Command {
  return cards
    ? { t: 'NIGHT', seat, action, cardIds: cards.map(card => card.id) }
    : { t: 'NIGHT', seat, action };
}

/** 先获取适量信息，再决定质疑。确定看见假牌时直接质疑，商人的口供仅作软判断。 */
export function respondToNight(turn: NightDecision, claim: NightClaim): Command | undefined {
  const { seat, night, random, aggression, difficulty, bullets } = turn;
  const { opponent, count, final, remaining, unseen, bluffs, truths } = claim;
  const { actions, peek, intel, canAllIn } = night;
  // 最多允许一张暗中附魔的牌，不能查对手道具栏来缩小这个上界。
  const possible = remaining + Number(night.event !== 'death');
  const caught = claim.knownFalse || count > possible;
  const exposedTruth = !!peek && count === 1 && !caught;
  const revenge = Math.min(.17, .065 * (night.grudges[opponent] ?? 0));
  const bounty = Math.min(.19, .08 * (night.bounties[opponent] ?? 0));
  const debt = night.event === 'debt' && night.rival === opponent;
  const contract = night.contract === 'catch' && (!night.journey||night.stage>=3)&&!night.done;
  const valuable = final || debt || bounty > 0 || count >= 2 || contract;
  // 仅查看一张真牌就能为单张声明洗清嫌疑，多张声明仍有其余未验的牌。
  if (exposedTruth) return;
  if (!caught && !peek && intel === null) {
    if (night.roles[seat] === 'raven' && actions.includes('talent') && (valuable || random() < .45)) {
      return special(seat, 'talent');
    }
    if (actions.includes('intel') && (valuable || random() < .37)) return special(seat, 'intel');
    if (actions.includes('peek') && valuable && (bullets >= 3 || final || random() < .38)) {
      return special(seat, 'peek');
    }
  }
  // 上家的虚张声势不等于真实牌面。高手更看重公开翻牌，受威压时则更依赖第一印象。
  const prior = claimTruthProbability({
    claimCount: count - Number(!!peek),
    remainingRank: Math.max(0, remaining - Number(!!peek && !night.peekWild)),
    unseenTotal: Math.max(1, unseen - Number(!!peek)),
    history: Math.max(0, bluffs - truths),
  });
  const signal = night.signal === 'nervous' ? .15 : night.signal === 'confident' ? -.12 : 0;
  const signalWeight = night.pressured ? 1.35 : difficulty === 'hard' ? .52 : 1;
  const dubious = intel === null ? 0 : intel ? -.26 : .33;
  // 倒计时越紧越容易按直觉开牌，高手较善于抵抗威压。
  const pressure = turn.urgency * (difficulty === 'hard' ? .065 : .15);
  const odds = .055 + pressure + (1 - prior) * (.16 + .41 * aggression)
    + revenge + bounty + (debt ? .21 : 0) + (contract ? .14 : 0)
    + (final ? .27 : 0) + (night.shields ? .11 : 0) + dubious + signal * signalWeight
    + .14 * (bluffs - truths) / (bluffs + truths + 1);
  const willing = caught || random() < Math.min(.96, clamp01(odds));
  if (!willing) return;
  // 明确抓到假牌或有护盾时可以加大赌注，单条假情报不会自动触发孤注一掷。
  if (actions.includes('raise') && (caught || night.shields > 0)) return special(seat, 'raise');
  if (canAllIn && (caught || (odds >= .6 && (bullets <= 2 || night.shields > 0) && random() < .72))) {
    return { t: 'CHALLENGE', seat, allIn: true };
  }
  return { t: 'CHALLENGE', seat };
}

/** 在拟出牌前评估是否值得改变手牌。先用免费机会，再考虑消耗黑市筹码。 */
export function prepareNightPlay(turn: NightDecision): Command | undefined {
  const { seat, night, good, bad, bullets, aggression, random } = turn;
  const { actions, minimum } = night;
  const role = night.roles[seat];
  const size = good.length + bad.length;
  const finishing = size <= 3 && !bad.length;
  const scarce = good.length < minimum;
  const triple = night.contract === 'triple' && (!night.journey||night.stage>=3)&&!night.done && size >= 3;
  // 最后一杯只按自己手牌和风险决定下注，不打听对手选择。
  if (actions.includes('raise') && (finishing || night.shields > 0 ||
      (good.length >= 2 && bullets <= 3 && random() < aggression))) {
    return special(seat, 'raise');
  }
  if (bad.length) {
    if (role === 'mage' && actions.includes('talent') && scarce) return special(seat, 'talent');
    if (role === 'cat' && actions.includes('talent') && (scarce || size <= 3 || triple)) {
      return special(seat, 'talent', bad.slice(0, 1));
    }
    if (actions.includes('drink') && bad.length >= 2) return special(seat, 'drink', bad.slice(0, 2));
    // 能直接清手、兑现三张契约或避免被迫诈唬时，才把假牌变为万能牌。
    if (actions.includes('devil') && night.event !== 'death' &&
        ((bad.length === 1 && size <= 3) || (triple && good.length === 2) || scarce)) {
      return special(seat, 'devil', bad.slice(0, 1));
    }
    if (actions.includes('swap') && (scarce || (size <= 3 && bullets >= 3))) {
      return special(seat, 'swap', bad.slice(0, 1));
    }
  }
  if (role === 'boar' && actions.includes('talent') && (size <= 3 || scarce || random() < .35)) {
    return special(seat, 'talent');
  }
}

/** 根据契约、悬赏和风格形成出牌意图。最后一步再校验最低张数，避免贪婪之夜单张卡局。 */
export function chooseNightPlay(turn: NightDecision, defaultSize: number, bluff: boolean): Command {
  const { seat, night, good, bad, random, aggression } = turn;
  const handSize = good.length + bad.length;
  const finishing = !bad.length && handSize <= 3;
  let count = defaultSize;
  let fake = bluff;
  if (!finishing && (!night.journey||night.stage>=3)&&!night.done && night.contract === 'triple' && handSize >= 3 &&
      (good.length >= 3 || (good.length >= 2 && random() < aggression))) {
    count = 3;
    fake = false;
  }
  if (bad.length && (!night.journey||night.stage>=3)&&!night.done && night.contract === 'bluff' && random() < .57) {
    count = 1;
    fake = true;
  }
  // 悬赏在身时优先真牌引对手误判；血色赌局未被悬赏时更愿意小注诈唬。
  if (night.bounties[seat] > 0 && good.length >= night.minimum) {
    count = Math.min(count, good.length);
    fake = false;
  } else if (night.event === 'blood' && bad.length && random() < .23) {
    fake = true;
  }
  // 狐狸开始表演后保留对应的出牌意图，避免辅助命令重入打断先前策略。
  if (night.ownMask === 'nervous' && good.length >= night.minimum) {
    fake = false;
    count = Math.min(count, good.length);
  }
  if (night.ownMask === 'confident' && bad.length) fake = true;
  count = Math.min(handSize, 3, Math.max(night.minimum, finishing ? handSize : count));
  // 狐狸用真牌示弱、假牌装镇定；动作可用才发动，不能读到对手的私有情报。
  const mask = fake || count > good.length ? 'confident' : 'nervous';
  if (night.roles[seat] === 'fox' && night.actions.includes(mask) &&
      (fake || count > 1 || handSize <= 3 || random() < .32)) return special(seat, mask);
  const cards = (fake ? [...bad, ...good] : [...good, ...bad]).slice(0, count);
  return { t: 'PLAY', seat, cardIds: cards.map(card => card.id) };
}
