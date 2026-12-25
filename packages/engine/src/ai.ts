import { JOKER_COPIES } from './cards';
import { isNightTruth, nightSeconds, nightView } from './night';
import { chooseNightPlay, prepareNightPlay, respondToNight, type NightDecision } from './nightStrategy';
import { actedSuspicion } from './theater';
import {
  claimTruthProbability,
  rankRemainingFor,
  unseenTotalFor,
} from './knowledge';
import { MAX_PLAY, nextAliveSeat } from './reducer';
import { JOKER_RANK, type Card, type Command, type GameState, type Rank } from './types';

/**
 * 机器人：只用「公开信息 + 自己的手牌」做决策，不偷看别人的牌。
 * 真实联机时这段跑在服务端，输入与 project() 等价。
 */
export interface AiOptions {
  /** 当前应答者的角色标识，只有上一手主动演戏时使用。 */
  actorId?: string;
  /** 角色牌风与戏精桌的演法分离，普通桌也可使用。 */
  persona?: string;
  /** 难度只控制公开应答的权重，不改变发牌和角色性格。 */
  difficulty?: 'easy' | 'standard' | 'hard';
  random?: () => number;
  /** 特定局面的选择倾向；省略时沿用基础性格。 */
  tactic?: 'reserveTruth' | 'doubtTriple';
  /** 0 = 从不质疑，1 = 见牌就质疑（「多疑」） */
  aggression?: number;
  /** 0 = 有真牌必出真牌，1 = 有真牌也倾向撒谎（「狡诈」） */
  lieBias?: number;
}

/* ------------------------------------------------------------------ */
/* 质疑：概率推理                                                      */
/* ------------------------------------------------------------------ */

export interface ChallengeInput {
  /** 该点数还没被定位的张数（自己手上 + 已公开之外的部分） */
  remainingRank: number;
  /** 全场未知牌总数 */
  unseenTotal: number;
  /** 对手声明的张数 */
  claimCount: number;
  /** 对手前科（被抓到撒谎的次数） */
  history: number;
  /** 0..1，越大越敢抓 */
  aggression: number;
  /** 对手刚刚打空了手牌：这是抓他的最后机会，阈值要放低 */
  lastChance: boolean;
  random: () => number;
}

/**
 * 该不该抓这一手。返回 true 表示质疑。
 *
 * 三层判断，从硬到软：
 *   1. 数学上不可能（声明张数 > 该点数剩余张数）→ 无条件抓，不看随机数；
 *   2. 几何先验 + 前科修正 → 得到「他说真话的概率」；
 *   3. 敢不敢抓由 aggression（多疑/胆量）与最后机会加成决定。
 */
export function shouldChallenge(input: ChallengeInput): boolean {
  if (input.claimCount <= 0) return false;
  // 硬规则：就算全场所有剩余该点数都塞给他，也凑不出声明张数
  if (input.claimCount > input.remainingRank) return true;

  const truth = claimTruthProbability({
    claimCount: input.claimCount,
    remainingRank: input.remainingRank,
    unseenTotal: input.unseenTotal,
    history: input.history,
  });
  let chance = (1 - truth) * 0.55 * Math.max(0, input.aggression);
  chance *= 1 + Math.min(Math.max(0, input.history), 3) * 0.25;
  if (input.lastChance) chance *= 1.4;
  return input.random() < Math.min(0.95, chance);
}

/* ------------------------------------------------------------------ */
/* 出牌：张数策略                                                      */
/* ------------------------------------------------------------------ */

export interface PlayCountInput {
  handSize: number;
  /** 手上能当真的张数（目标点数 + 赖子） */
  truthful: number;
  /** 0..1：胆量/狡诈，越高越敢一次出多张、越敢一把清空 */
  aggression: number;
  random: () => number;
}

/**
 * 出几张（1..min(MAX_PLAY, handSize)，手牌为空时返回 0）。
 *
 * 博弈逻辑：
 *   1. 整手都能当真牌打 → 一把出满。出完手牌立刻进入「赢这一轮」的状态，
 *      下家只有「抓」和「放」两条路，而抓是必输的 —— 这是稳赢线。
 *   2. 只剩 ≤3 张且手里有真牌 → 高概率赌一把清空（把「赢这一轮」摆到台面上）。
 *   3. 手里还多牌：真牌 ≥2 时出 2 张施压（加速出完，也让对手更难算牌）。
 *   4. 只能撒谎 → 默认 1 张（多张撒谎被抓的代价太高），偶尔虚张声势。
 */
export function choosePlayCount(input: PlayCountInput): number {
  const handSize = Math.max(0, Math.floor(input.handSize));
  if (handSize === 0) return 0;
  const cap = Math.min(MAX_PLAY, handSize);
  const truthful = Math.max(0, Math.min(handSize, Math.floor(input.truthful)));
  const aggression = Math.max(0, Math.min(1, input.aggression));

  // 1) 全真：一把清空，没有比这更稳的赢面
  if (truthful >= handSize) return cap;

  // 2) 快出完了：清空手牌的收益（直接进入赢这一轮）值得冒一次险
  if (handSize <= cap) {
    const bold = 0.25 + 0.5 * aggression;
    if (input.random() < bold) return cap;
    return Math.max(1, Math.min(truthful, cap));
  }

  // 3) 真牌够多 → 两张一起出，施压并压缩对手的算牌空间
  if (truthful >= 2 && input.random() < 0.3 + 0.35 * aggression) return 2;

  // 4) 偶尔用多张虚张声势（手牌多的时候才有本钱）
  if (truthful === 0 && handSize >= 4 && input.random() < 0.1) return 2;

  return 1;
}

/* ------------------------------------------------------------------ */
/* 选牌：先花真牌，赖子留后手                                          */
/* ------------------------------------------------------------------ */

const RANK_ORDER = 'A2345678910JQK';

/** 等价牌之间保持稳定顺序：只为了让 AI 的行为可复现（同一 seed 同一决策） */
function byRank(a: Card, b: Card): number {
  return RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank) || (a.id < b.id ? -1 : 1);
}

/**
 * 挑 count 张牌。
 * truthfulFirst = 走真牌路线：真目标点数优先，赖子垫后（它是「随便当什么点数都算真」
 * 的保险，留着它后面几手都还有一条退路）。
 * truthfulFirst = false 走诈牌路线：先丢假牌，假牌不够才动用真牌/赖子。
 */
export function pickCards(hand: Card[], target: Rank, count: number, truthfulFirst: boolean): Card[] {
  const real = hand.filter((c) => c.rank === target);
  const jokers = hand.filter((c) => c.rank === JOKER_RANK);
  const lies = [...hand.filter((c) => c.rank !== target && c.rank !== JOKER_RANK)].sort(byRank);
  const pick: Card[] = [];
  const primary = truthfulFirst ? [...real, ...jokers] : lies;
  for (const c of primary) {
    if (pick.length >= count) break;
    pick.push(c);
  }
  if (pick.length < count) {
    // 真牌不够时才撒谎；诈牌路线则是假牌不够才动真牌
    const secondary = truthfulFirst ? lies : [...real, ...jokers];
    for (const c of secondary) {
      if (pick.length >= count) break;
      if (!pick.includes(c)) pick.push(c);
    }
  }
  return pick;
}

/** 按本次上家的张数看真假，按下家的张数看质疑习惯。只用已结算的公开应答。 */
function readResponses(state: GameState, seat: number, difficulty: AiOptions['difficulty']) {
  const previous = state.pendingPlay;
  const next = nextAliveSeat(state, seat);
  const calls = Array.from({ length: MAX_PLAY + 1 }, () => ({ challenge: 0, accept: 0 }));
  let credibility = 0, repetitions = 0;
  let truths = 0, bluffs = 0, streak = 0, actTruths = 0, actBluffs = 0;
  // 休闲桌按当下牌面判断；高手桌更快利用公开的重复行为，不增加信息权限。
  if (difficulty === 'easy') return { credibility, repetitions, calls, truths, bluffs, streak, actTruths, actBluffs };
  const weight = difficulty === 'hard' ? 2 : 1;
  // 旧档已有累计抓对次数，缺失的早期记录仅在未发生新胜负时提供初始信心。
  let hadDuel = false;
  const history = Array.isArray(state.responseHistory) ? state.responseHistory : [];
  for (const response of history) {
    if (!response || !Number.isInteger(response.count) || response.count < 1 || response.count > MAX_PLAY) continue;
    const { playSeat, responderSeat, count, outcome } = response;
    if (outcome !== 'accepted' && outcome !== 'bluff' && outcome !== 'truth') continue;
    // 乌鸦能记住没被揭开的叫牌张数，狐狸只有当众验真才积累信誉。
    if (playSeat === previous?.seat && count === previous.claimCount) repetitions++;
    if (playSeat === seat && outcome !== 'accepted') credibility = outcome === 'truth' ? credibility+1 : 0;
    if (responderSeat === next) {
      if (outcome === 'accepted') calls[count].accept += weight;
      else calls[count].challenge += weight;
    }
    // 未被质疑的牌只说明下家放过，不能拿来证明出牌者诚实。
    if (outcome === 'accepted') continue;
    // 张数和演法是两种独立线索，换张数也能记住同一位对手的套路。
    if (previous?.seat === playSeat && previous.act && previous.act === response.act) {
      if (outcome === 'truth') actTruths += weight;
      else actBluffs += weight;
    }
    if (previous?.seat === playSeat && previous.claimCount === count) {
      if (outcome === 'truth') truths += weight;
      else bluffs += weight;
    }
    if (seat === playSeat || seat === responderSeat) {
      // 识破诈牌和用真牌赢下质疑都算赢一次，自己失手就结束连胜。
      hadDuel = true;
      const winner = outcome === 'truth' ? playSeat : responderSeat;
      streak = winner === seat ? streak + 1 : 0;
    }
  }
  if (!hadDuel) streak = state.correctChallenges[seat] ?? 0;
  return { credibility, repetitions, calls, truths, bluffs, streak, actTruths, actBluffs };
}

/** 从下家最鲜明的应答习惯中挑一个可行的反制，样本稀少时仍以角色性格为主。 */
function counterPlay(
  calls: ReturnType<typeof readResponses>['calls'],
  handSize: number,
  truthful: number,
  aggression: number,
  lieBias: number,
  random: () => number,
) {
  // 全真且能一手打完时保留稳赢线，完全没有真牌时也不能做真牌诱饵。
  if (truthful === 0 || (truthful === handSize && handSize <= MAX_PLAY)) return;
  let best: { count: number; bait: boolean; chance: number } | undefined;
  for (let count = 1; count <= Math.min(handSize, MAX_PLAY); count++) {
    const { challenge, accept } = calls[count];
    // 等价于先放入一票质疑和一票放过，避免一次样本就锁定对手。
    const tendency = (challenge - accept) / (challenge + accept + 2);
    const bait = tendency > 0;
    if (bait ? truthful < count : truthful === handSize) continue;
    // 常质疑该张数时亮真牌引他犯错，常放过时才值得额外冒险。
    const chance = Math.abs(tendency) * (bait ? .65 + .25 * aggression : Math.min(.85, 1.7 * lieBias));
    if (chance > (best?.chance ?? 0)) best = { count, bait, chance };
  }
  if (best && random() < best.chance) return best;
}

/* ------------------------------------------------------------------ */
/* 主入口                                                              */
/* ------------------------------------------------------------------ */

// 只根据公开应答和自己可见的剩余牌数调整质疑胆量，数学必假的底线仍由 shouldChallenge 处理。
function personaSuspicion(persona: string | undefined, base: number, memory: ReturnType<typeof readResponses>,
  count: number, remaining: number, unknown: number, lastChance: boolean) {
  if (persona === 'raven') {
    // 同样的张数反复出现才加重审视；验真记录足够时反而更容易放过。
    const direction = memory.truths > memory.bluffs ? -1 : 1;
    return Math.max(.04,Math.min(1,base + direction*Math.min(.34,memory.repetitions*.09)));
  }
  if (persona === 'mage') {
    // 当可用真牌稀少时果断开牌，真牌充裕时更愿意等下轮。
    const probability = claimTruthProbability({claimCount:count, remainingRank:remaining, unseenTotal:unknown, history:0});
    return Math.max(.04,Math.min(1,base*.4 + .74 - probability*1.3));
  }
  if (persona === 'rogue') {
    // 保留质疑到对手将要清手，或已翻出多次同类诈唬时。
    return lastChance || memory.bluffs>memory.truths ? Math.min(1,base+.32) : base*.48;
  }
  return base;
}

/** 在当前轮到自己的座位上，先决定是否质疑，再考虑下家对各种张数的反应。 */
export function chooseAction(state: GameState, seat: number, options: AiOptions = {}): Command {
  const random = options.random ?? Math.random;
  const baseAggression = options.aggression ?? 0.5;
  const baseLieBias = options.lieBias ?? 0.12;

  const me = state.players[seat];
  const target = state.targetRank;

  if (!me || !me.alive || !target || state.turnSeat !== seat) {
    return { t: 'PLAY', seat, cardIds: [] }; // 不该发生；调用方应校验 legalActions
  }

  const pending = state.pendingPlay;
  const canChallenge = !!pending && pending.seat !== seat;

  // 手里没牌：只剩「抓」和「过」两条法律通路，别出空牌把自己卡死
  if (me.hand.length === 0) {
    return canChallenge ? { t: 'CHALLENGE', seat } : { t: 'PASS', seat };
  }

  // 停电时不从响应历史还原被隐藏的张数；经典桌不创建额外视图或消耗随机数。
  const night = state.night ? nightView(state, seat) : undefined;
  const memory = readResponses(state, seat, night?.event === 'storm' ? 'easy' : options.difficulty);
  // 被抓后降低主动诈牌意愿，连胜只增加有限信心，保留各角色差异。
  const shrink = Math.max(.35, 1 - (state.liesBySeat[seat] ?? 0) * .22);
  const confidence = 1 + Math.min(memory.streak, 3) * .15;
  const aggression = Math.min(.95, baseAggression * confidence);
  // 先用真牌赢得信任，随后才提高主动诈唬概率。曾被抓的惩罚仍生效。
  const foxFactor = options.persona === 'fox' && options.difficulty !== 'easy'
    ? (memory.credibility ? 1.65 : .48) : 1;
  const lieBias = Math.min(.9,baseLieBias * shrink * foxFactor);

  // 特殊桌的真假判定与归约器共用。真牌优先花普通点数，留万能牌应对下一手。
  const decision: NightDecision | undefined = night && {
    seat, night, aggression, bullets: state.bullets, random, difficulty: options.difficulty ?? 'standard',
    // 与界面使用同一个时限规则。钟声或威压把时间压到二十秒内时逐步减少试探。
    urgency: Math.max(0, (20 - nightSeconds(state, seat, 30)) / 15),
    good: me.hand.filter(card => isNightTruth(state, card))
      .sort((a,b) => Number(a.rank === JOKER_RANK) - Number(b.rank === JOKER_RANK)),
    bad: me.hand.filter(card => !isNightTruth(state, card)).sort(byRank),
  };
  // 已经发动伪装或威压后履行出牌意图，不能重掷随机数改成质疑。
  if (pending && canChallenge && !night?.ownMask && !night?.intimidating) {
    // 对手刚打空手牌：这是最后一次抓他的机会（他不被抓住就赢下这一轮）
    const lastChance = night?.event !== 'storm' && state.roundWinnerSeat === pending.seat;
    // 同张数的真牌记录抵消诈牌记录，可信度最多把质疑意愿压低四成。
    const trust = 1 - .4 * Math.max(0, memory.truths - memory.bluffs) / (memory.truths + memory.bluffs + 2);
    // 新角色推理把未见的王牌也算入目标牌，避免把合法声明误作必假。
    const unknown = unseenTotalFor(state, me.hand);
    const wild = (night ? night.event !== 'death' : options.persona)
      ? Math.max(0,JOKER_COPIES - [...me.hand,...state.publicCards ?? []].filter(c=>c.rank===JOKER_RANK).length) : 0;
    const second = night?.secondRank ? rankRemainingFor(state, night.secondRank, me.hand) : 0;
    const remaining = rankRemainingFor(state, target, me.hand) + wild + second;
    const instinct = options.tactic === 'doubtTriple' && pending.claimCount === 3
      ? Math.min(1, aggression + .32) : aggression;
    const suspicion = personaSuspicion(options.persona,instinct,memory,pending.claimCount,remaining,unknown,lastChance);
    if (decision) {
      const response = respondToNight({ ...decision, aggression: suspicion * trust }, {
        opponent: pending.seat, count: pending.claimCount, final: lastChance,
        knownFalse: !!decision.night.peek && !decision.night.peekWild && !isNightTruth(state, decision.night.peek),
        remaining, unseen: unknown, bluffs: memory.bluffs, truths: memory.truths,
      });
      if (response) return response;
      // 末牌验真后只能选择放过，不能继续为已结束的轮次购买道具。
      if (lastChance) return { t: 'PLAY', seat, cardIds: [me.hand[0].id] };
    } else if (
      shouldChallenge({
        remainingRank: remaining,
        unseenTotal: unknown,
        claimCount: pending.claimCount,
        history: Math.max(0, memory.bluffs - memory.truths),
        aggression: actedSuspicion(suspicion * trust, pending, options.actorId, memory.actTruths, memory.actBluffs),
        lastChance,
        random,
      })
    ) {
      return { t: 'CHALLENGE', seat };
    }
  }

  // 同一回合的辅助命令由调度器重入，下一次只能根据核销后的权限重新决策。
  if (decision && !night?.ownMask && !night?.intimidating) {
    const setup = prepareNightPlay(decision);
    if (setup) return setup;
  }
  const truthful = decision?.good ?? me.hand.filter((c) => c.rank === target || c.rank === JOKER_RANK);
  const counter = counterPlay(memory.calls, me.hand.length, truthful.length, aggression, lieBias, random);
  if (counter) {
    if (decision) return chooseNightPlay(decision, counter.count, !counter.bait);
    const cards = pickCards(me.hand, target, counter.count, counter.bait);
    return { t: 'PLAY', seat, cardIds: cards.map(card => card.id) };
  }
  // 狐狸的一真一假残局：想诈时只丢假牌，把真牌（含赖子）留到下一手。
  const reserveTruth = options.tactic === 'reserveTruth' && me.hand.length === 2 && truthful.length === 1;
  // 全真时不能走诈牌张数分支，否则会把可以直接打完的两张拆开。
  const bluffOnly = truthful.length === 0 || (truthful.length < me.hand.length
    && random() < (reserveTruth ? Math.min(0.9, lieBias * 1.45) : lieBias));
  const handSize = me.hand.length;
  const count = reserveTruth && bluffOnly ? 1 : choosePlayCount({
    handSize,
    truthful: bluffOnly ? 0 : truthful.length,
    aggression: bluffOnly ? aggression * 0.6 : aggression,
    random,
  });
  // 保留能一次出完的全真牌。野猪用多张施压，小猫常单出真牌装弱引人质疑。
  let size = count;
  let honest = !bluffOnly;
  if (handSize > MAX_PLAY || truthful.length !== handSize) {
    if (options.persona === 'boar' && handSize >= 2 && random()<.72) {
      size = Math.min(handSize,MAX_PLAY,random()<.42 ? 3 : 2);
    }
    if (options.persona === 'cat' && handSize > 2 && random()<.72) {
      size = 1;
      if (truthful.length && random()<.75) honest = true;
    }
  }
  if (decision) return chooseNightPlay(decision, size, !honest);
  const picked = pickCards(me.hand, target, Math.max(1, Math.min(size, handSize)), honest);
  if (picked.length > 0) return { t: 'PLAY', seat, cardIds: picked.map((c) => c.id) };

  const fallback = me.hand[0];
  return fallback ? { t: 'PLAY', seat, cardIds: [fallback.id] } : { t: 'PASS', seat };
}
