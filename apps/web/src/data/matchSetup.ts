import { validRoute,type RouteRun } from './underground';
import { circuit, drawJourney, validJourney, type Journey } from './journeyRules';
import { nextStage } from '../journey';
import { MODES, ladderLevel, specialMode, specialRecord, localWeek, type TableMode } from './modes';
import { Rng, type AiOptions } from '@liars/engine';
import { CHARACTERS, findCharacter } from './characters';

export const CONTRACTS = { double: '双重诈唬', bait: '请君入套', detect: '火眼金睛' } as const;
export type ContractId = keyof typeof CONTRACTS;
export const CONTRACT_IDS = Object.keys(CONTRACTS) as ContractId[];
export const CONTRACT_HINTS: Record<ContractId, string> = {
  double: '同一手打出至少两张假牌，且未被质疑。王牌算真牌。',
  bait: '只出真牌，引来对手质疑。',
  detect: '本局亲自识破两次诈唬，无须连续。',
};

/** 只接受当前开放的委托，旧存档中的未知编号不参与结算。 */
export function isContract(value: unknown): value is ContractId {
  return typeof value === 'string' && Object.hasOwn(CONTRACTS, value);
}

export interface MatchConfig {
  mode?: TableMode;
  runs?: number;
  seconds?:10|20|30;
  highRisk?:boolean;
  run?: RouteRun;
  week?: number;
  journey?: Journey;
  contract?: ContractId;
  difficulty: NonNullable<AiOptions['difficulty']>;
  opponents: string[];
  /** 本地日期标识随对局保存，不在续局时重新计算。 */
  daily?: string;
}

export const STANDARD_MATCH: MatchConfig = { difficulty: 'standard', opponents: [] };
export const LEVELS = { easy: '休闲', standard: '标准', hard: '高手' } as const;

/** 用本地日历而非 UTC 日期切换挑战。 */
export function localDay(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

/** 仅以日期驱动阵容与发牌种子，和声音、表情及普通对局的随机流隔离。 */
export function dailyTable(day: string) {
  const rng = new Rng(Number(day.replaceAll('-', '')));
  const characters = rng.shuffle(CHARACTERS).slice(0, 4);
  const config: MatchConfig = { daily: day, difficulty: 'standard', opponents: characters.slice(1).map(c => c.id) };
  return { config, characters, seed: rng.int(0x100000000) || 1 };
}

/** 换角色、缩桌、读取旧存档时统一剔除重复、无效或越界座位。 */
export function normalizeConfig(input: Partial<MatchConfig> | undefined, human: string, count: number): MatchConfig {
  const day = input?.daily;
  if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && localDay(new Date(day + 'T12:00:00')) === day) {
    return dailyTable(day).config;
  }
  const difficulty = input?.difficulty === 'easy' || input?.difficulty === 'hard' ? input.difficulty : 'standard';
  const mode = input?.mode && Object.hasOwn(MODES, input.mode) && input.mode !== 'classic' ? input.mode : undefined;
  if (mode === 'duel' || mode === 'duelSeries') count = 2;
  const ids = Array.isArray(input?.opponents) ? [...new Set(input.opponents)] : [];
  const opponents = ids.filter(id => id !== human && CHARACTERS.some(c => c.id === id)).slice(0, count - 1);
  const config: MatchConfig = { difficulty, opponents };
  if (mode) config.mode = mode;
  // 普通桌直接保存独立选项，旧版极速和极限桌仍由原模式编号恢复。
  if(!mode){
    if(input?.seconds===10||input?.seconds===20)config.seconds=input.seconds;
    if(input?.highRisk===true)config.highRisk=true;
  }
  if(mode==='underground')config.run=validRoute(input?.run)?input.run:{stage:1,perks:[]};
  if (mode === 'weekly' && Number.isSafeInteger(input?.week) && input!.week! >= 0) config.week = input!.week;
  if (mode === 'endless' && Number.isSafeInteger(input?.runs) && input!.runs! >= 0) config.runs = input!.runs;
  if (circuit(mode) && validJourney(input?.journey,mode)) config.journey = input.journey;
  if (isContract(input?.contract)) config.contract = input.contract;
  return config;
}

// 预览和新开桌共用，恢复存档时绝不重新抽取规则。
export function specialSetup(human: string, config: MatchConfig) {
  const mode = config.mode;
  if (!specialMode(mode)) return config;
  const { played, wins } = specialRecord(mode);
  if (mode === 'duelSeries') {
    const pool = CHARACTERS.filter(c=>c.id !== human);
    return { ...config, opponents:[pool[played % pool.length]!.id] };
  }
  if (mode === 'weekly') return { ...config, week:localWeek() };
  const difficulty: MatchConfig['difficulty'] = wins === 0 ? 'easy' : wins === 1 ? 'standard' : 'hard';
  return { ...config, runs:wins, difficulty };
}

/** 普通局按点选顺序保留指定座位，只从剩余角色中随机补位。 */
export function tableSetup(human: string, count: number, input?: MatchConfig) {
  const config = specialSetup(human, normalizeConfig(input, human, count));
  if (config.daily) return dailyTable(config.daily);
  // 头号对手坐在正对面以外的固定首席，精英和老板由规则层赋予不同能力。
  if(config.mode==='underground'&&config.run){
    count=4;
    const stage=config.run.stage;
    config.difficulty=stage<3?'easy':stage<4?'standard':'hard';
    const rival=stage===7?'mage':stage===4?'boar':undefined;
    config.opponents=rival?[human===rival?'raven':rival]:[];
  }
  if (config.mode === 'duel' || config.mode === 'duelSeries') count = 2;
  if (config.mode === 'ladder') config.difficulty = ladderLevel();
  // 只有开新桌才抽签；撞角时自动改用下一位，不跳过本关。
  if (circuit(config.mode)) {
    const info = nextStage(config.mode);
    count = info.count;
    if (info.target?.id === human) human = CHARACTERS[(info.stage + 1) % CHARACTERS.length].id;
    config.opponents = info.target ? [info.target.id] : [];
    config.difficulty = info.difficulty;
    config.journey = drawJourney(config.mode, info.stage);
  }
  const fixed = [findCharacter(human), ...config.opponents.map(id => findCharacter(id))];
  const pool = CHARACTERS.filter(c => !fixed.includes(c));
  const seed = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1;
  // 角色随机与发牌种子独立，避免普通桌的阵容泄露初始牌序。
  const randomSeats = new Rng(Math.floor(Math.random() * 0x100000000)).shuffle(pool);
  return { config, characters: [...fixed, ...randomSeats].slice(0, count), seed };
}
