import { bond } from './bonds';
import { advance, journeyReward, readRoute, type Journey, type Route } from './data/journeyRules';
import type { GameState } from '@liars/engine';
import { SKINS, SKIN_IDS, newEncounter, encountersFrom, doubtAdjustment, type Rivalries, type Skin } from './progress';
import { CONTRACT_IDS, isContract, type ContractId } from './data/matchSetup';
import { CHARACTERS } from './data/characters';

/** 只接收结算统计，不保存手牌、随机种子或对手暗牌。 */
export interface CareerResult {
  classicSeats?:number;
  matchId: string;
  characterId: string;
  daily?: string;
  won: boolean;
  correctChallenges: number;
  successfulBluffs: number;
  challengeStreak: number;
  completedContract?: ContractId;
  encounters?: Rivalries;
  doubleBluff?: boolean;
  guestWins?: number;
  journey?: Journey;
}

interface HeroStats {
  matches: number;
  wins: number;
  streak: number;
  longest: number;
}

type Score = Pick<CareerResult, 'won' | 'correctChallenges' | 'characterId'>;
interface DailyStats {
  first: Score;
  best: Score;
  attempts: number;
}

export interface Career {
  route: Route;
  renown: number;
  equipped: Skin[];
  outfits: string[];
  rivals: Rivalries;
  ids: string[];
  contracts: Record<ContractId, number>;
  heroes: Record<string, HeroStats>;
  days: Record<string, DailyStats>;
  bluff: boolean;
  sharp: boolean;
}

const KEY = 'liars-bar:career:v1';
// 浏览器拒绝写入时保留当前会话的完整账本，并在战绩面板提示玩家。
let temporary: Career | null = null;

/** 新旧资料分开保存，旧版无角色标记的记录不参与角色统计。 */
function emptyCareer(): Career {
  const heroes: Career['heroes'] = {};
  for (const hero of CHARACTERS) heroes[hero.id] = { matches: 0, wins: 0, streak: 0, longest: 0 };
  return { route: readRoute(), ids: [], renown: 0, equipped: [], outfits: [], rivals: {}, contracts: { double: 0, bait: 0, detect: 0 }, heroes, days: {}, bluff: false, sharp: false };
}

/** 数量类字段必须是非负整数，损坏的数值不参与比例计算。 */
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** 逐个校验挑战分数，避免一条旧日期的坏数据影响所有角色。 */
function validScore(value: Score | null): value is Score {
  return !!value && typeof value.won === 'boolean' && count(value.correctChallenges)
    && CHARACTERS.some(hero => hero.id === value.characterId);
}

/** 读取最新结算。对已有字段做白名单筛选，缺失字段使用新账本默认值。 */
export function loadCareer(): Career {
  if (temporary) return temporary;
  const data = emptyCareer();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return data;
    const saved = JSON.parse(raw) as Partial<Career> | null;
    if (!saved) return data;
    if (Array.isArray(saved.ids)) data.ids = saved.ids.filter(id => typeof id === 'string');
    // 旧账本没有委托字段，单个损坏计数也不得抹掉其余项目。
    for (const id of CONTRACT_IDS) {
      const completed = saved.contracts?.[id];
      if (count(completed)) data.contracts[id] = completed;
    }
    data.route = readRoute(saved.route);
    data.bluff = saved.bluff === true;
    data.sharp = saved.sharp === true;
    for (const { id } of CHARACTERS) {
      const row = saved.rivals?.[id];
      if (row && count(row.exposed) && count(row.trusted) && count(row.misread) && count(row.caught)) {
        data.rivals[id] = {exposed:row.exposed,trusted:row.trusted,misread:row.misread,caught:row.caught};
      }
      // 不接受损坏存档中绕过门槛的装备标记。
      if (Array.isArray(saved.outfits) && saved.outfits.includes(id) && bond(data.rivals[id]).stage>=3) data.outfits.push(id);
      const hero = saved.heroes?.[id];
      if (hero && count(hero.matches) && count(hero.wins) && count(hero.streak) && count(hero.longest)
          && hero.streak <= hero.longest && hero.longest <= hero.wins && hero.wins <= hero.matches) {
        data.heroes[id] = hero;
      }
    }
    // 老账本只追溯已核实的胜场，不猜测缺失的精彩操作。
    data.renown = count(saved.renown) ? saved.renown : Object.values(data.heroes).reduce((sum,h)=>sum+15*h.wins,0);
    if (Array.isArray(saved.equipped)) data.equipped = SKIN_IDS.filter(id=>saved.equipped?.includes(id) && data.renown >= SKINS[id].need);
    for (const [day, result] of Object.entries(saved.days ?? {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && result && count(result.attempts) && result.attempts > 0
          && validScore(result.first) && validScore(result.best)) data.days[day] = result;
    }
  } catch {
    // 旧数据损坏时本局仍可正常开桌，在下次有效结算时重建。
  }
  return data;
}

/** 只在写入失败时提示临时存储，后续成功写入自动恢复持久化。 */
export function careerIsTemporary(): boolean {
  return temporary !== null;
}

/** 每个对局只结算一次，玩家先出局、继续观战和读档都沿用原来的对局标识。 */
export function recordCareer(input: CareerResult): void {
  const data = loadCareer();
  if (!input.matchId || data.ids.includes(input.matchId) || !validScore(input)) return;
  data.ids.push(input.matchId);
  data.renown += renownGain(input);
  if (input.journey && !input.daily) advance(data.route, input.journey, input.won);
  // 七场胜利解锁一顶王冠，四人桌连续三胜得杯；旧进度就地承接。
  if(input.classicSeats&&!input.daily&&!input.journey){
    if(input.won&&++data.route.campaign===CHARACTERS.length+1){
      data.route.campaign=0;
      data.route.crowns++;
    }
    if(input.classicSeats===4){
      data.route.tournament=input.won?data.route.tournament+1:0;
      if(data.route.tournament===3){data.route.cups++;data.route.tournament=0}
    }
  }
  // 每日桌固定策略，既不使用也不更新私人恩怨。
  if (!input.daily) for (const {id} of CHARACTERS) {
    const fresh = input.encounters?.[id];
    if (!fresh) continue;
    const row = data.rivals[id] ??= newEncounter();
    row.exposed += fresh.exposed;
    row.misread += fresh.misread;
    row.trusted += fresh.trusted;
    row.caught += fresh.caught;
  }
  const hero = data.heroes[input.characterId];
  hero.matches++;
  if (input.won) hero.wins++;
  hero.streak = input.won ? hero.streak + 1 : 0;
  hero.longest = Math.max(hero.longest, hero.streak);
  data.bluff ||= input.successfulBluffs > 0;
  data.sharp ||= input.challengeStreak >= 2;
  // 只按已结算的普通局累计，复用对局标识去重，输赢均可完成委托。
  if (!input.daily && isContract(input.completedContract)) data.contracts[input.completedContract]++;

  // 采用开局日期，避免午夜续局覆盖次日首局。同分保留最早达到的结果。
  if (input.daily && /^\d{4}-\d{2}-\d{2}$/.test(input.daily)) {
    const score = { won: input.won, correctChallenges: input.correctChallenges, characterId: input.characterId };
    const day = data.days[input.daily] ??= { first: score, best: score, attempts: 0 };
    day.attempts++;
    if ((score.won && !day.best.won)
        || (score.won === day.best.won && score.correctChallenges > day.best.correctChallenges)) day.best = score;
  }
  saveCareer(data);
}

/** 装备和结算复用相同的失败降级，不能把未持久化的成绩覆盖掉。 */
function saveCareer(data: Career) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    temporary = null;
  } catch {
    temporary = data;
  }
}

/** 胜场成就由角色累计值推导，单局成就首次达成后永久点亮。 */
export function achievements(data: Career) {
  const winners = CHARACTERS.filter(hero => data.heroes[hero.id].wins > 0).length;
  return [
    { title: '初尝胜果', hint: '赢下第一局', done: winners > 0 },
    { title: '瞒天过海', hint: '一次诈唬未被质疑', done: data.bluff },
    { title: '连续识破', hint: '单局连续两次质疑正确', done: data.sharp },
    { title: '全员登顶', hint: `每位角色各赢一局 · ${winners}/${CHARACTERS.length}`, done: winners === CHARACTERS.length },
  ];
}


/** 仅在结果落定时提取已公开交锋及玩家本人已经完成的操作。 */
export function careerExtras(game: GameState, bluffs: {accepted:number[];double?:boolean}): Partial<CareerResult> {
  return { encounters:encountersFrom(game), doubleBluff: !!bluffs.double && bluffs.accepted.length > 0 };
}

/** 仅在该对手面对玩家的声明时由调度器读取。 */
export function rivalryBias(id: string): number {
  return doubtAdjustment(loadCareer().rivals[id]);
}

/** 胜负之外，识破、成功过关与高难度操作同样有回报。 */
export function renownGain(result: Pick<CareerResult, 'won'|'correctChallenges'|'successfulBluffs'|'doubleBluff'|'guestWins'|'journey'>) {
  return journeyReward(result).total + (result.won ? 15 : 0) + result.correctChallenges * 4 + result.successfulBluffs * 3 + (result.doubleBluff ? 5 : 0) + (result.guestWins ?? 0) * 5;
}

/** 每次切换从最新账本读取，未达条件时不允许装备。 */
export function toggleSkin(id: Skin) {
  const data = loadCareer();
  if (!SKIN_IDS.includes(id) || data.renown < SKINS[id].need) return data;
  const next = {...data, equipped:data.equipped.includes(id) ? data.equipped.filter(k=>k!==id) : [...data.equipped,id]};
  saveCareer(next);
  return next;
}

/** 每个角色独立穿脱。发出刷新信号让已经挂载的选角预览同步变化。 */
export function toggleOutfit(id:string) {
  const data=loadCareer();
  if (!CHARACTERS.some(h=>h.id===id) || bond(data.rivals[id]).stage<3) return data;
  data.outfits=data.outfits.includes(id) ? data.outfits.filter(i=>i!==id) : [...data.outfits,id];
  saveCareer(data);
  window.dispatchEvent(new Event('liars:outfit'));
  return {...data};
}
