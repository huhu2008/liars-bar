import type { LogEntry } from '@liars/engine';
import { CHARACTERS } from './data/characters';

const key = 'liars-bar:replays:v1';
const kinds = ['round','deal','play','challenge','reveal','shot','eliminate','pass','end'];
type Step = Pick<LogEntry, 'round'|'kind'|'text'|'seat'|'act'> & { faces?: string[] };
export type Replay = { id: string; time: number; heroes: string[]; steps: Step[]; out?: number[] };
let session: Replay[] | undefined;

/** 严格投影公开日志。只有翻牌能携带牌面，牌实例编号、种子和整局状态均不进入录像。 */
function publicStep(event: LogEntry): Step {
  const { kind, round, text, seat, act } = event;
  return { kind, round, text, seat, act, faces: kind === 'reveal' ? event.cards?.map(card => card.rank) : undefined };
}

/** 损坏的单场录像单独略过，旧存档没有录像时不逆推暗牌。 */
export function valid(value: unknown): value is Replay {
  const item=value as Replay;
  // 只允许公开投影中的字段，禁止通过导入夹带手牌、种子或私有事件。
  if (!item || typeof item!=='object' || Object.keys(item).some(k=>!['id','time','heroes','steps','out'].includes(k))) return false;
  return !!item && typeof item.id === 'string' && Number.isFinite(item.time)
    && Array.isArray(item.heroes) && item.heroes.length >= 2 && item.heroes.length <= 4
    && item.heroes.every(id => CHARACTERS.some(hero => hero.id === id))
    && (item.out===undefined || (Array.isArray(item.out) && item.out.every(i=>Number.isInteger(i) && i>=0 && i<item.heroes.length)))
    && Array.isArray(item.steps) && item.steps.length > 0 && item.steps.every(step =>
      step && Object.keys(step).every(k=>['kind','round','text','seat','act','faces'].includes(k)) && kinds.includes(step.kind) && Number.isInteger(step.round) && typeof step.text === 'string'
      && (step.seat === undefined || (Number.isInteger(step.seat) && step.seat >= 0 && step.seat < item.heroes.length))
      && (step.act === undefined || ['taunt','silent','calm','plead'].includes(step.act))
      && (step.faces === undefined || (step.kind === 'reveal' && Array.isArray(step.faces)
        && step.faces.length<=3 && step.faces.every(face => ['Q','K','A','JOKER'].includes(face)))));
}

/** 存储被禁用时仍可在本次会话回放。 */
export function loadReplays(): Replay[] {
  if (session) return session;
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(data) ? data.filter(valid).slice(0,10) : [];
  } catch { return []; }
}

/** 出局和观战终局共用局号，续局重放同一段或较短的一段不能覆盖完整录像。 */
export function archiveReplay(id: string, heroes: string[], log: LogEntry[]) {
  const list = loadReplays();
  const old = list.find(row => row.id === id);
  if (old && old.steps.length >= log.length) return;
  const row = { id, heroes, time: old?.time ?? Date.now(), steps: log.map(publicStep) };
  if (!valid(row)) return;
  const next = [row, ...list.filter(item => item.id !== id)].slice(0,10);
  try {
    localStorage.setItem(key, JSON.stringify(next));
    session = undefined;
  } catch { session = next; }
}

/** 按时间向前重放，拖动回翻牌前会自然恢复牌背。事件只投影为桌面，不运行引擎或计分。 */
export function replayFrames({ heroes, steps, out=[] }: Replay) {
  const counts = heroes.map((_,i):number => out.includes(i) ? -1 : 5);
  let target = '', dealt = 5, cards: string[] = [];
  return steps.map(step => {
    const { kind, text, seat } = step;
    if (kind === 'deal') dealt = Number(text.match(/只发 (\d+)/)?.[1] ?? 5);
    if (kind === 'round') {
      target = text.match(/目标点数 ([QKA])/)?.[1] ?? '';
      cards = [];
      counts.forEach((count,i) => { if (count >= 0) counts[i] = dealt; });
      dealt = 5;
    }
    if (kind === 'play' && seat !== undefined) {
      const n = Number(text.match(/打出 ([123]) 张/)?.[1] ?? 0);
      counts[seat] = Math.max(0, counts[seat] - n);
      cards = Array(n).fill('');
    }
    if (kind === 'reveal') cards = step.faces ?? [];
    if (kind === 'eliminate' && seat !== undefined) counts[seat] = -1;
    // 质疑者反被罚时，亮出的整手必须都能充当目标牌。锚点落在揭晓帧。
    const reversal = kind === 'reveal' && cards.length > 0 && cards.every(face => face === target || face === 'JOKER');
    return { ...step, counts: counts.slice(), target, cards, reversal };
  });
}

const clipsKey='liars-bar:clips:v1';

/** 独立片段只能有一轮，必须包含该轮开始事件。 */
export function validClip(value:unknown):value is Replay {
  return valid(value) && value.steps.some(s=>s.kind==='round') &&
    value.steps.every(s=>s.round===value.steps[0].round);
}

/** 收藏不受最近十局滚动淘汰的影响。 */
export function loadClips():Replay[] {
  try {
    const rows=JSON.parse(localStorage.getItem(clipsKey)??'[]');
    return Array.isArray(rows)?rows.filter(validClip):[];
  } catch { return []; }
}

/** 写入成功才更新界面，不在空间不足时悄悄淘汰旧片段。 */
function saveClips(next:Replay[]) {
  try {
    localStorage.setItem(clipsKey,JSON.stringify(next));
    return next;
  } catch { return null; }
}

/** 仅复制本轮公开事件，并从之前的淘汰日志还原开局仍在桌上的座位。 */
export function saveRound(row:Replay,round:number) {
  const out=row.steps.flatMap(step=>step.round<round && step.kind==='eliminate' && step.seat!==undefined ? [step.seat] : []);
  const clip={id:row.id+'#'+round,time:row.time,heroes:row.heroes,out,steps:row.steps.filter(step=>step.round===round)};
  if (!validClip(clip)) return null;
  return saveClips([clip,...loadClips().filter(item=>item.id!==clip.id)]);
}

/** 删除只作用于收藏区，不修改原局和战绩。 */
export function removeClip(id:string) {
  return saveClips(loadClips().filter(row=>row.id!==id));
}
