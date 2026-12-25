/** 普通牌桌的可选玩法。每日桌不会带入任何变体。 */
export const MODES = { classic: '经典局', theater: '戏精牌桌', blitz: '极速局', duel: '双人决斗', extreme: '极限诈唬', ladder: '连胜挑战', campaign: '酒馆生涯', tournament: '锦标赛', duelSeries: '双人巡回赛', endless: '无尽酒馆', weekly: '每周变局', encounters: '奇遇之夜', underground:'地下酒馆' } as const;
export type TableMode = keyof typeof MODES;
export const MODE_HINTS = {
  encounters:'每轮抽取特殊规则，使用角色天赋、交易情报、完成秘密契约。四人桌每人四张，留牌可换。',
  underground:'连闯七桌，每次过关三选一。每两桌叠加一条负面规则，第四桌迎战精英，第七桌挑战老板。出局即结束本次挑战。',
  duelSeries: '两人单挑，每桌轮换一位对手。打完五人再循环，失败中断连胜。',
  endless: '赢一桌就缩短时限，逐步升到高手，第六桌起空枪加两发。最快 8 秒，落败回到起点。',
  weekly: '本地每周一换规则。续局沿用原规则，战绩按周独立计算。',
  campaign: '依次单挑六位常客，再赢下四人王座局。失败留在当前关，换角色保留进度。',
  tournament: '预赛、半决赛、冠军桌，四人桌三连胜夺冠。输掉任一桌回到预赛。',
  theater: '选牌后可挑衅、示弱、故作镇定或沉默。对手会记住翻开的结果，第二轮起可能有酒馆事件。',
  classic: '经典规则，每次行动 30 秒。',
  blitz: '每次行动只有 10 秒，超时自动托管。',
  duel: '只留两把椅子，直接与一位对手交锋。',
  extreme: '每次空枪增加 2 发，最多 6 发。其余规则不变。',
  ladder: '休闲起步，每赢一局升一档，高手封顶。输一局从休闲重新开始。',
};
const key = 'liars-bar:ladder:v1';
type Ladder = { wins: number; best: number; last: string };
let temporary: Ladder | null = null;
/** 只存连续挑战的胜场和最近结算标识。 */
export function readLadder(): Ladder {
  if (temporary) return temporary;
  try {
    const entry = JSON.parse(localStorage.getItem(key) || 'null');
    if (Number.isSafeInteger(entry?.wins) && entry.wins >= 0 && Number.isSafeInteger(entry.best)
      && entry.best >= entry.wins && typeof entry.last === 'string') return entry;
  } catch { /* 旧数据不影响普通局 */ }
  return { wins: 0, best: 0, last: '' };
}
/** 正式结算时调用，继续观战及重复恢复不重复加分。 */
export function finishLadder(last: string, won: boolean) {
  const old = readLadder();
  if (old.last === last) return;
  const wins = won ? old.wins + 1 : 0;
  const next = { wins, best: Math.max(old.best, wins), last };
  try { localStorage.setItem(key, JSON.stringify(next)); temporary = null }
  catch { temporary = next }
}
/** 只在开新桌时重新计算，读档保持当时难度。 */
export function ladderLevel(): 'easy' | 'standard' | 'hard' {
  const { wins } = readLadder();
  return wins === 0 ? 'easy' : wins === 1 ? 'standard' : 'hard';
}

type SpecialConfig = Pick<import('./matchSetup').MatchConfig, 'mode' | 'runs' | 'week' | 'seconds' | 'highRisk'>;
const specialKeys = { duelSeries: 'duels', endless: 'endless', weekly: 'weekly' };
type Special = keyof typeof specialKeys;
/** 锁定本地周一，使用日历日计算以免夏令时造成偏差。 */
export function localWeek(now = new Date()) {
  return Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(1970,0,5)) / 604800000);
}
/** 周规则随存档冻结，重开新桌再切换。 */
function weeklyRule(config: SpecialConfig) {
  return (config.week ?? localWeek()) % 3;
}
/** 倒计时与界面进度环使用同一上限。 */
export function turnLimit(config: SpecialConfig, fallback: number) {
  if(!config.mode&&config.seconds)return config.seconds*1000;
  if (config.mode === 'blitz') return 10000;
  if (config.mode === 'endless') return Math.max(8000, 30000 - 2000 * (config.runs ?? 0));
  if (config.mode === 'weekly') return [15000, 30000, 12000][weeklyRule(config)] ?? fallback;
  return fallback;
}
/** 还原旧桌和新开桌使用相同的空枪规则。 */
export function emptyIncrement(config: SpecialConfig): 1 | 2 {
  return (!config.mode&&!!config.highRisk)||config.mode === 'extreme' || (config.mode === 'endless' && (config.runs ?? 0) >= 5)
    || (config.mode === 'weekly' && weeklyRule(config) !== 0) ? 2 : 1;
}
/** 将专属战绩与普通桌、每日桌隔离。 */
export function specialMode(mode?: TableMode): mode is Special {
  return !!mode && Object.hasOwn(specialKeys, mode);
}
type RecordRow = Ladder & { played: number; week?: number };
const fallbackRows = new Map<Special, RecordRow>();
/** 按玩法取最近一条战绩。 */
export function specialRecord(mode: Special, week = localWeek()): RecordRow {
  try {
    const row = fallbackRows.get(mode) ?? JSON.parse(localStorage.getItem('liars-bar:'+specialKeys[mode]+':v1') || 'null');
    if (row && (mode !== 'weekly' || row.week === week) && typeof row.last === 'string'
      && [row.wins,row.best,row.played].every(n => Number.isSafeInteger(n) && n >= 0)
      && row.played >= row.best && row.best >= row.wins) return row;
  } catch { /* 禁用存储时仍能开局。 */ }
  return { wins:0, best:0, last:'', played:0, week:mode === 'weekly' ? week : undefined };
}
/** 每桌只推进一次巡回对手或连胜，过期周赛不冲掉本周成绩。 */
export function finishSpecial(config: SpecialConfig, last: string, won: boolean) {
  const mode = config.mode;
  if (!specialMode(mode) || (mode === 'weekly' && config.week !== localWeek())) return;
  const old = specialRecord(mode);
  if (last === old.last) return;
  const wins = won ? old.wins+1 : 0;
  const row = { ...old, last, wins, best:Math.max(old.best,wins), played:old.played+1 };
  try { localStorage.setItem('liars-bar:'+specialKeys[mode]+':v1', JSON.stringify(row)); fallbackRows.delete(mode); }
  catch { fallbackRows.set(mode,row); }
}
