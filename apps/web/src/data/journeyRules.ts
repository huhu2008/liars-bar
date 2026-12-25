import { CHARACTERS } from './characters';

export type Circuit = 'campaign' | 'tournament';
export type Route = Record<Circuit | 'crowns' | 'cups', number>;
export const identities = ['密探 · 识破一次', '千面客 · 诈唬过关一次', '守擂人 · 赢下整桌'];
export const encounters = ['神秘商人 · 诈唬过关换 6 声望', '幸运硬币 · 正面送 8 声望', '老板赌约 · 获胜送 10 声望'];
export type Journey = { mode: Circuit; stage: number; identity: number; encounter: number; heads: boolean };
type Outcome = { won: boolean; correctChallenges: number; successfulBluffs: number; journey?: Journey };

/** 只有这两种玩法使用旅程账本。 */
export function circuit(mode: unknown): mode is Circuit {
  return mode === 'campaign' || mode === 'tournament';
}

/** 通关后回到起点，累计奖杯另存。 */
export function stages(mode: Circuit) {
  return mode === 'campaign' ? CHARACTERS.length + 1 : 3;
}

/** 检查来自本地存储的非负整数。 */
function index(n: unknown, max: number) {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < max;
}

/** 旧战绩或个别损坏字段分别降级，避免整个账本被清空。 */
export function readRoute(raw?: Partial<Route>): Route {
  const route = { campaign: 0, tournament: 0, crowns: 0, cups: 0 };
  for (const key of Object.keys(route) as (keyof Route)[]) {
    if (index(raw?.[key], circuit(key) ? stages(key) : Number.MAX_SAFE_INTEGER)) route[key] = raw![key]!;
  }
  return route;
}

/** 续局只还原开局的抽签结果，损坏数据不重新开奖。 */
export function validJourney(j: Journey | undefined, mode: Circuit): j is Journey {
  return !!j && j.mode === mode && index(j.stage, stages(mode)) && index(j.identity, identities.length)
    && index(j.encounter, encounters.length) && typeof j.heads === 'boolean';
}

/** 六场单挑后以四人桌争冠，锦标赛固定四人桌。 */
export function stageInfo(mode: Circuit, stage: number) {
  const target = mode === 'campaign' ? CHARACTERS[stage] : undefined;
  const label = mode === 'tournament' ? ['预赛','半决赛','冠军桌'][stage] :
    target ? '第 ' + (stage + 1) + ' 关 · ' + target.name : '王座局';
  const tier = mode === 'campaign' ? Math.floor(stage / 2) : stage;
  const difficulty = tier === 0 ? 'easy' : tier === 1 ? 'standard' : 'hard';
  return { target, label, difficulty, count: target ? 2 : 4 } as const;
}

/** 使用独立的浏览器随机源，奖励签和硬币均不消耗发牌随机流。 */
export function drawJourney(mode: Circuit, stage: number): Journey {
  const [role, event, coin] = crypto.getRandomValues(new Uint32Array(3));
  return { mode, stage, identity: role % identities.length, encounter: event % encounters.length, heads: coin % 2 === 0 };
}

/** 结算画面与账本共用同一计算，所有奖励只增加声望。 */
export function journeyReward({ journey:j, won, correctChallenges, successfulBluffs }: Outcome) {
  const identity = j && [correctChallenges > 0, successfulBluffs > 0, won][j.identity] ? 8 : 0;
  const event = j ? [successfulBluffs > 0 ? 6 : 0, j.heads ? 8 : 0, won ? 10 : 0][j.encounter] : 0;
  const title = j && won && j.stage + 1 === stages(j.mode) ? (j.mode === 'campaign' ? '酒馆之王' : '锦标赛冠军') : '';
  const bonus = title ? 30 : 0;
  return { identity, event, title, bonus, total: identity + event + bonus };
}

/** 在战绩去重之后，和声望一起提交，避免读档或观战时重复晋级。 */
export function advance(route: Route, j: Journey, won: boolean) {
  if (route[j.mode] !== j.stage) return;
  if (!won) {
    if (j.mode === 'tournament') route.tournament = 0;
    return;
  }
  route[j.mode]++;
  if (route[j.mode] === stages(j.mode)) {
    route[j.mode] = 0;
    route[j.mode === 'campaign' ? 'crowns' : 'cups']++;
  }
}
