import {nightSeconds,nightMinimum,validNight} from '@liars/engine';
import {roomEvents,nextRoom,cursesFor,type Gift} from './data/underground';
import {addResult,paidDebt,encounter} from './vault';
import {encounterCue} from './data/narrator';
import { bondGreeting } from './bonds';
import { extraVoices } from './data/extraVoice';
import { asset } from './data/assetPath';
import durations from './audio/durations.json';
import { archiveReplay } from "./replay";
import { guestWins, nextEvent, readEvents, type EventBook, type TheaterEvent } from './data/theater';
import { actCue, replyCue } from './data/actLines';
import type { Act } from '@liars/engine';
import { unlockPair } from "./pairs";
import { immersive, quickMode, skipRepeat, clearLines } from './tempo';
import { turnLimit, emptyIncrement, finishSpecial, specialMode, finishLadder } from './data/modes';
import { getFx } from './fx';
import { restoreSeries, seriesAfter } from './data/series';
import { hiddenLine } from './journey';
import { tableTalk } from './data/tableTalk';
import { loadCareer, careerExtras, rivalryBias, recordCareer } from './career';
import { contractProgress, doubleBluff, rememberBluff, reviewStats } from '@liars/engine';
import { clearGameTimeout, gameNow, setGameTimeout, type GameTimer } from './gameClock';
import {
  applyCommand,
  planTurn, temper,
  createGame,
  buildMatchRecord,
  project,
  type Card,
  type Command,
  type GameEvent,
  type GameState,
  type MatchRecord,
  type PlayerView,
} from '@liars/engine';
import { create } from 'zustand';
import { normalizeConfig, tableSetup, type MatchConfig } from './data/matchSetup';
import { CHARACTERS, findAudioFor, pickLine, pickLineCue, type Character } from './data/characters';
import { NARRATOR_CUES, REVEAL_CUES, rankCue, roundCue, winnerCue } from './data/narrator';
import { NARRATOR, setVoiceMasterVolume, voice, type Speaker } from './audio/voice';
import { setMasterVolume, sfx, startAmbience, stopAmbience } from './audio/sfx';

import { firstMismatch, FLIP_DURATION_MS, FLIP_INTERVAL_MS, type ChallengeReveal } from './data/challengeReveal';

export const HUMAN_SEAT = 0;

/** 回合计时：人类玩家 30 秒不出手就自动托管。?turn=4000 可缩短，便于验证超时链路。 */
function readTurnMs(): number {
  if (typeof window === 'undefined') return 30_000;
  const raw = Number(new URLSearchParams(window.location.search).get('turn'));
  // 下限放宽到 600ms：调试和自动化需要短回合，别静默忽略参数
  return Number.isFinite(raw) && raw >= 600 ? raw : 30_000;
}

export const TURN_MS = readTurnMs();

/** 计时环与实际托管共用一个限时，保留测试和经典桌的毫秒精度。 */
export function tableTime(game:GameState,config:MatchConfig){
  const ms=turnLimit(config,TURN_MS);
  return game.night?nightSeconds(game,0,ms/1000)*1000:ms;
}

/** 地下桌赢下后必须等到选完奖励才能关闭当前快照。 */
function awaitingGift(game:GameState){
  return game.phase==='game_end'&&game.winnerSeat===0&&game.night?.mode==='underground'&&game.night.stage<7;
}

function speakerOf(character: Character): Speaker {
  return { name: character.name, pitch: character.voice.pitch, rate: character.voice.rate };
}

const RECORDS_KEY = 'liars-bar:records';
const MAX_RECORDS = 50;
type SavedRecord = MatchRecord & { matchId?:string; attempts?:number; passed?:number };

/** 新桌使用独立标识；刷新后沿用存档中的标识来避免重复记账。 */
function newMatchId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `table-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** 本轮真人刚出局且仍有机器人在场，暂停自动续轮，让玩家选择去留。 */
export function awaitingSpectatorChoice(game: Pick<GameState, 'phase' | 'lastReveal'>): boolean {
  return game.phase === 'round_end' && game.lastReveal?.punishedSeat === HUMAN_SEAT && game.lastReveal.died;
}

/** 从 localStorage 读历史战绩（坏数据一律当空） */
function loadRecords(): SavedRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECORDS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(-MAX_RECORDS) : [];
  } catch {
    return [];
  }
}

/** 将最近五十场个人战绩一次性保存。 */
function saveRecords(list: SavedRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECORDS_KEY, JSON.stringify(list.slice(-MAX_RECORDS)));
  } catch {
    /* 隐私模式下写不了，忽略 */
  }
}

/** 玩家结果落定就记账；重复续局和其余电脑之后的终局共用同一条记录。 */
function recordPlayerResult(game: GameState, matchId: string, current: SavedRecord[], context: Pick<Store, "characterId" | "matchConfig" | "bluffs" | "theaterEvents">): SavedRecord[] {
  if (game.phase !== 'game_end' && game.players[HUMAN_SEAT]?.alive) return current;
  if (current.some(record => record.matchId === matchId)) return current;
  const persisted = loadRecords();
  if (persisted.some(record => record.matchId === matchId)) return persisted;
  const recent = persisted.length ? persisted : current;
  const result = buildMatchRecord(game, HUMAN_SEAT);
  const review = reviewStats(game.log, context.bluffs.accepted);
  const contract = context.matchConfig.contract;
  const completedContract = contract && contractProgress(contract, game.log, !!context.bluffs.double).done ? contract : undefined;
  // 新牌桌的挑战随正常对局推进，旧模式继续按原账本独立结算。
  const classic=!context.matchConfig.mode&&!context.matchConfig.daily;
  if(classic&&game.players.length===2)finishSpecial({mode:'duelSeries'},matchId,result.won);
  if (classic||context.matchConfig.mode === 'ladder') finishLadder(matchId, result.won);
  finishSpecial(context.matchConfig, matchId, result.won);
  addResult({id:matchId,won:result.won,correct:result.correctChallenges,bluffs:review.successfulBluffs,debt:game.night?.debtPaid??(context.matchConfig.mode==="encounters" && paidDebt(game,matchId))});
  recordCareer({ classicSeats:classic?game.players.length:undefined,journey: context.matchConfig.journey, guestWins: guestWins(game.log, context.theaterEvents), ...careerExtras(game, context.bluffs), completedContract, matchId, characterId: context.characterId, daily: context.matchConfig.daily,
    won: result.won, correctChallenges: result.correctChallenges,
    successfulBluffs: review.successfulBluffs, challengeStreak: review.challengeStreak });
  const records = [...recent, { ...result, matchId, attempts:review.attempts,passed:context.bluffs.complete?review.successfulBluffs:undefined }].slice(-MAX_RECORDS);
  saveRecords(records);
  return records;
}

/** 正式开始演出时才记入当前牌局快照，刷新、换模型或暂停都不会重复播放同一段。 */
export function consumeTableReaction(seq: number): boolean {
  const state = useGame.getState();
  if (state.screen !== 'table' || seq <= state.lastReactionSeq) return false;
  useGame.setState({ lastReactionSeq: seq });
  saveGame();
  return true;
}

let pendingRemaining:number|null=null;
const SAVE_KEY = 'liars-bar:save';
let lastSnapshot:{id:string;raw:string}|undefined;

/** 存档：只存纯数据（GameState 完全可序列化），刷新后能接着打 */
export function saveGame(): void {
  if (typeof window === 'undefined') return;
  try {
    const st = useGame.getState();
    if (st.screen !== 'table' || !st.game || (st.game.phase==='game_end'&&!awaitingGift(st.game))) return;
    // 页面离开和定期保存都不能覆盖已由另一页替换的快照，包括无局号的旧版存档。
    if(lastSnapshot?.id===st.matchId && localStorage.getItem(SAVE_KEY)!==lastSnapshot.raw){
      window.dispatchEvent(new Event('liars-storage-error'));
      return;
    }
    const payload = {
      remainingMs: st.deadline===null ? pendingRemaining : Math.max(0,Math.ceil(st.deadline-gameNow())),
      selected:st.selected, act:st.act,
      game: st.game,
      seriesWins: st.seriesWins,
      bluffs: st.bluffs,
      matchId: st.matchId,
      lastReactionSeq: st.lastReactionSeq,
      characterId: st.characterId,
      playerCount: st.playerCount,
      matchConfig: st.matchConfig,
      theaterEvents: st.theaterEvents,
      at: Date.now(),
      // 结算中被打断时，把面板出现的时刻也存下来
      pendingReveal: st.game.phase === 'round_end',
    };
    const raw=JSON.stringify(payload);
    window.localStorage.setItem(SAVE_KEY,raw);
    lastSnapshot={id:st.matchId,raw};
  } catch {
    window.dispatchEvent(new Event('liars-storage-error'))
  }
}

/** 校验牌组中的每张牌，避免残缺数据在发牌、翻牌时才导致白屏。 */
function validCards(cards: unknown): cards is Card[] {
  return Array.isArray(cards) && cards.every(card => card && typeof card.id === 'string'
    && typeof card.rank === 'string' && typeof card.suit === 'string');
}

/** 名册和续局入口共用同一份校验；旧存档缺少公开牌记录时按空记录读取。 */
export function loadSave(rawOverride?:string): { remainingMs:number|null;selected:string[];act:Act|null; theaterEvents: EventBook; seriesWins: number[]; bluffs: BluffHistory; matchConfig: MatchConfig; matchId: string; lastReactionSeq: number; game: GameState; characterId: string; playerCount: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = rawOverride ?? window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!Number.isFinite(saved?.at) || (rawOverride===undefined && Date.now() - saved.at > 12 * 3600_000)) return null;
    if (!CHARACTERS.some(c => c.id === saved.characterId)) return null;
    const g: GameState = saved.game;
    if (!g || (g.phase !== 'turn' && g.phase !== 'round_end'&&!awaitingGift(g)) || !Array.isArray(g.players)) return null;
    const count = g.players.length;
    if (count < MIN_PLAYERS || count > MAX_PLAYERS || !Number.isInteger(g.round) || g.round < 1) return null;
    // 座位同时用于引擎数组索引和角色绑定；缺失或乱序的座位不能安全恢复。
    const validSeat = (seat: number) => Number.isInteger(seat) && seat >= 0 && seat < count;
    if (!validSeat(g.turnSeat) || !g.players.every((v, i) => v && v.seat === i && typeof v.name === 'string'
      && typeof v.alive === 'boolean' && typeof v.isBot === 'boolean' && validCards(v.hand))) return null;
    if (!validCards(g.deck) || !validCards(g.discard) || !validCards(g.publicCards ?? [])) return null;
    if (!Array.isArray(g.log) || !g.log.every(e => e && typeof e.text === 'string')
      || !Array.isArray(g.liesBySeat) || !Array.isArray(g.correctChallenges)) return null;
    if (g.pendingPlay && (!validSeat(g.pendingPlay.seat) || !validCards(g.pendingPlay.cards)
      || g.pendingPlay.claimCount !== g.pendingPlay.cards.length)) return null;
    if (g.lastReveal && (!validCards(g.lastReveal.cards) || !validSeat(g.lastReveal.playSeat)
      || !validSeat(g.lastReveal.challengerSeat) || !validSeat(g.lastReveal.punishedSeat))) return null;
    // 旧快照用已有稳定字段生成标识，同一份旧档多次恢复也只记录一次。
    const matchId = typeof saved.matchId === 'string' && saved.matchId
      ? saved.matchId : `legacy-${saved.at}-${g.seed}`;
    // 旧档没有展示游标，从尚未处理的公开事件继续；异常游标不会屏蔽未来反应。
    const lastReactionSeq = Number.isInteger(saved.lastReactionSeq) && saved.lastReactionSeq >= 0
      && saved.lastReactionSeq <= g.seq ? saved.lastReactionSeq : -1;
    const matchConfig = normalizeConfig(saved.matchConfig, saved.characterId, count);
    // 旧奇遇快照保留旧玩法，不补抽技能、手牌或奖励。
    if(g.night&&(!validNight(g)||g.night.mode!==matchConfig.mode||
       g.night.roles.some((role,i)=>role!==charactersFromGame(g)[i]?.id)||
       JSON.stringify(g.night.curses)!==JSON.stringify(cursesFor(g.night.stage))))return null;
    // 新剧情桌只恢复本桌的固定主题，旧版未标记的存档沿用随机事件。
    if(g.night?.journey&&(g.night.mode!=='underground'||g.night.forced!==roomEvents[g.night.stage-1]||g.night.event!==g.night.forced))return null;
    if(matchConfig.mode==='underground'&&(!g.night||!matchConfig.run||g.night.stage!==matchConfig.run.stage||
      JSON.stringify(g.night.perks)!==JSON.stringify(matchConfig.run.perks)))return null;
    // 旧档中放过的暗牌不可追溯，不把缺失记录当作零次。
    const known = new Set(g.log.filter(e => e.kind === 'play' && e.seat === HUMAN_SEAT).map(e => e.seq));
    const accepted = Array.isArray(saved.bluffs?.accepted)
      ? [...new Set<number>(saved.bluffs.accepted.filter((seq: number) => known.has(seq)))] : [];
    const bluffs = { accepted, double: accepted.length > 0 && saved.bluffs?.double === true, complete: saved.bluffs?.complete === true };
    const theaterEvents = matchConfig.mode === 'theater' ? readEvents(saved.theaterEvents, g.round) : {};
    // 只还原仍属于本人的牌，旧档没有倒计时则沿用该玩法的上限。
    const owned=new Set(g.players[0]!.hand.map(c=>c.id));
    const selected=g.phase==='turn' && Array.isArray(saved.selected) ? [...new Set<string>(saved.selected.filter((id:string)=>owned.has(id)))].slice(0,3) : [];
    const act=selected.length && matchConfig.mode==='theater' && ['silent','calm','plead','taunt'].includes(saved.act) ? saved.act : null;
    const remainingMs=g.phase==='turn' && g.turnSeat===0 && Number.isFinite(saved.remainingMs) ? Math.max(0,saved.remainingMs) : null;
    return { selected,act,remainingMs,theaterEvents, seriesWins: restoreSeries(saved.seriesWins, count, matchConfig.daily), bluffs, matchConfig, matchId, lastReactionSeq, game: { ...g, emptyIncrement: emptyIncrement(matchConfig), publicCards: g.publicCards ?? [] }, characterId: saved.characterId, playerCount: count };
  } catch {
    return null;
  }
}

/** 放弃对局时清除本地快照。 */
export function clearSave(id?:string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw=localStorage.getItem(SAVE_KEY);
    if(id && (JSON.parse(raw??'null')?.matchId!==id || (lastSnapshot?.id===id&&raw!==lastSnapshot.raw)))return;
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

const VOICE_ENABLED_KEY = 'liars-bar:voice-enabled';

/** 在开场音频入队前读取语音偏好，首次使用及无法读取时默认开启。 */
function loadVoiceEnabled(): boolean {
  try {
    return typeof window === 'undefined' || window.localStorage.getItem(VOICE_ENABLED_KEY) !== 'false';
  } catch {
    return true;
  }
}

/** 从本地设置读取主音量。 */
function loadVolume(): number {
  if (typeof window === 'undefined') return 0.8;
  try {
    const raw = window.localStorage.getItem('liars-bar:volume');
    const v = raw === null ? 0.8 : Number(raw);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8;
  } catch {
    return 0.8;
  }
}

export const MIN_PLAYERS = 2;
// 官方牌堆 20 张（Q6 K6 A6 + 赖子2）：4 人 × 5 张正好发完，5 人以上发不出
export const MAX_PLAYERS = 4;

/**
 * 从存档里的玩家名反推角色数组（按 seat 顺序）。
 *
 * 存档只存了 game（含玩家名），没有存 characters。之前恢复时调用 buildMatch
 * 重新随机抽了一套角色 —— 玩家名是旧的、角色是新的，座位上就出现了
 * 「屠夫的名字坐着浪人」这种错位。
 */
function charactersFromGame(game: GameState): Character[] {
  return game.players.map((p) => CHARACTERS.find((c) => c.name === p.name) ?? CHARACTERS[0]!);
}

/** 同一入口创建普通、自选和每日桌，保证重开与首次入座的规则一致。 */
export function buildMatch(characterId: string, playerCount = 4, config?: MatchConfig) {
  const total = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.round(playerCount)));
  const { characters, seed, config: matchConfig } = tableSetup(characterId, total, config);
  const game = createGame({
    names: characters.map(c => c.name),
    night:matchConfig.mode==='underground'||matchConfig.mode==='encounters'?{
      mode:matchConfig.mode,journey:!!matchConfig.run,event:matchConfig.run?roomEvents[matchConfig.run.stage-1]:undefined,roles:characters.map(c=>c.id),stage:matchConfig.run?.stage,
      perks:matchConfig.run?.perks,chips:matchConfig.run?.chips,curses:cursesFor(matchConfig.run?.stage??1),
    }:undefined,
    seed,
    botSeats: characters.slice(1).map((_, i) => i + 1),
  });
  game.emptyIncrement = emptyIncrement(matchConfig);
  return { game, characters, matchConfig };
}

/** 事件 → 语音节点 */
/** 兜底用的估算时长：真实环境靠 onended 回调，估算只在回调没来时接手 */
let skippable:(()=>void)|null=null;
/** 只略过正在播放的闲聊，保留质疑、翻牌、枪声和判罚。 */
export function skipChatter(){
  if(!skippable)return;
  const finish=skippable;
  voice.stop();
  finish();
}

function speechMs(text: string): number {
  return Math.min(5200, 900 + text.length * 240);
}

/**
 * 播放一句并等它**真正念完**。
 * 主路径是音频的 onended 回调；回调因静音/浏览器策略没触发时，用估算时长兜底。
 */
function speakAndWait(text: string, speaker: Speaker, src: string | null, seat?: number, casual=false): Promise<void> {
  if (!text || skipRepeat(seat, text, casual)) return Promise.resolve();
  const gen = generation;
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled || gen !== generation) return;
      settled = true;
      if(skippable===finish) skippable=null;
      clearGameTimeout(guard);
      pendingTimers.delete(guard);
      later(resolve, 0);
    };
    // 兜底：音频没播（被拦截/静音）就不要死等，1.2 倍语气估算就放行
    // 长句按实际录音时长保底，避免沙哑慢速的角色还没说完就开始翻牌。
    const key=src?.split('/').pop()?.replace(/\.mp3$/, '') ?? '';
    const seconds=(durations.voice as Record<string,number>)[key] ?? 0;
    const guard = setGameTimeout(() => {
      pendingTimers.delete(guard);
      finish();
    }, Math.max(speechMs(text) * 1.15 + 500,seconds*1000+1200));
    pendingTimers.add(guard);
    // 排队期间不抢占上一位角色的表情，超时兜底仅推进流程，不能截断仍在播的口型。
    let started = false;
    void voice.speakAudio(text, speaker, src, {
      seat,
      /** 座位跟随真实播放事件，旁白不触发角色动画。 */
      onStart() {
        if (gen !== generation || seat === undefined) return;
        started = true;
        if(casual) skippable=finish;
        useGame.setState({ speakingSeat: seat });
      },
      /** 停止或取消时，未开始的排队台词不能清空别人的高亮。 */
      onEnd() {
        if (started && gen === generation && useGame.getState().speakingSeat === seat) {
          useGame.setState({ speakingSeat: null });
        }
        finish();
      },
    });
  });
}

/**
 * 一批事件按节拍串行播放。
 * 同一批里常见的组合是 CHALLENGED → REVEALED → SHOT → ROUND_END，
 * 它们必须依次发生：先拍桌、再翻牌、最后才举枪。全部同时触发就会「乱」。
 */
function speakEvents(events: GameEvent[], characters: Character[], reply?: Act, timeout?: keyof typeof NARRATOR_CUES): void {
  // 先为每个事件定好「要说哪句」，排期才知道每句多长
  // 公开质疑一经提交就记账，刷新或跳过演出也能在战绩中回听。
  const {matchId,game,matchConfig}=useGame.getState();
  const planned = events.map((event) => ({
    event, cue: cueOf(event, characters),
    chapter:event.t==='CHALLENGED' && !matchConfig.daily
      ? unlockPair(matchId,game.round,characters[event.seat]!.id,characters[event.targetSeat]!.id) : undefined,
  }));

  // 串行演出：一句说完再做下一件，靠音频 onended 回调推进
  // 先兜一层 catch：任何一轮演出抛异常都不能把整条链掐断，
  // 否则后续事件（包括终局结算和胜负音）全都不会执行
  const gen = generation;
  eventChain = eventChain.catch(() => {}).then(async () => {
    // 有效托管命令清理旧队列后，先完整报出原因，再演出同批事件。
    if (timeout && gen===generation) {
      const line=NARRATOR_CUES[timeout];
      await speakAndWait(line.text,NARRATOR,line.audio);
    }
    for (const { event, cue, chapter } of planned) {
      // 重开/换角色后这条链已经过期，立刻退出，别再动新局
      if (gen !== generation) return;
      // 下家放过末牌直接结束本轮，没有 PLAYED 事件，仍需给出回应。
      if(reply && event.t==='ROUND_END' && !events.some(e=>e.t==='PLAYED'||e.t==='CHALLENGED')) {
        const seat=useGame.getState().game.turnSeat;
        if (seat!==HUMAN_SEAT) await performLine(characters[seat],seat,reply,false);
      }
      if (gen !== generation) return;
      await playOne(event, characters, gen, cue, reply, chapter);
      if (gen !== generation) return;
    }
    if (gen !== generation) return;
    // 这一批（质疑→翻牌→开枪→结算）全部演完，才开始给面板计时
    const st = useGame.getState();
    if ((st.game.phase === 'round_end' || st.game.phase === 'game_end') && st.revealAt === null) {
      // 没有开枪的结算（比如手牌出完）：直接给 900ms
      useGame.setState({ revealAt: gameNow() + 900 });
    }
  });
}

/** 这个事件要说的话（排期和播放共用，避免两次随机到不同台词） */
function cueOf(event: GameEvent, characters: Character[]): string {
  switch (event.t) {
    case 'ROUND_START':
      return `第 ${event.round} 轮。点数 ${event.targetRank}。`;
    case 'PLAYED': {
      const c = characters[event.seat];
      if (!c) return '';
      const g = useGame.getState().game;

      // ── 特定时刻优先 ──
      // 1) 手上只剩最后一张：这时候说什么都比"我出 X"有戏
      const remaining = g?.players?.[event.seat]?.hand.length ?? 99;
      if (g?.night?.event!=='storm' && remaining === 1 && Math.random() > 0.35) {
        return pickLine(c, 'lastCard');
      }
      // 2) 被抓过不止一次：开始在话里带刺
      const caught = g?.liesBySeat?.[event.seat] ?? 0;
      if (caught >= 2 && Math.random() > 0.55) {
        return pickLine(c, 'grudge');
      }
      // 3) 平常：偶尔沉默更像真人
      if (Math.random() < 0.28) return '';
      return pickLine(c, 'play', event.claim, event.count);
    }
    case 'CHALLENGED': {
      const c = characters[event.seat];
      return c ? pickLine(c, 'challenge') : '';
    }
    case 'REVEALED': {
      const c = characters[event.playSeat];
      // 结论用「谁撒谎了」，别用「他」——玩家未必记得上一手是谁出的牌
      const verdict = c ? REVEAL_CUES[c.id]?.[event.truthful ? 'truth' : 'lie'] : null;
      return (verdict?.text ?? (event.truthful ? '是真的。' : '他撒谎了。'));
    }
    case 'SHOT': {
      const c = characters[event.seat];
      const who = c ? pickLine(c, event.died ? 'bang' : 'empty') : '';
      return (event.died ? '砰！' : '空枪。') + who;
    }
    case 'GAME_END': {
      const c = characters[event.winnerSeat];
      return c ? pickLine(c, 'win') : '';
    }
    default:
      return '';
  }
}

/** 上一批事件里「台词」占用的总时长（仅用于结算停留的兜底） */
/** 演出串行链：保证上一批没演完，下一批不插队 */
let eventChain: Promise<void> = Promise.resolve();

/** 按角色和完整原文匹配录音，字幕与座位口型同时跟随本句。 */
async function caption(c:Character, text:string, skippableLine=false) {
  const gen=generation;
  useGame.setState({theaterLine:c.name+' · '+text});
  const seat=useGame.getState().characters.findIndex(hero=>hero.id===c.id);
  const clip=extraVoices.find(line=>line.actor===c.id && line.text===text);
  await Promise.all([
    speakAndWait(text,speakerOf(c),clip ? asset('vo-qwen/'+clip.id+'.mp3') : null,seat,skippableLine),
    new Promise<void>(resolve=>later(resolve,(quickMode()?750:1750)/SPEED)),
  ]);
  if(gen===generation) useGame.setState({theaterLine:null});
}

/** 按本轮开局时的人数选择奇遇旁白，快速模式仅显示提示。 */
async function announceNight(){
  const {game,matchConfig,matchId}=useGame.getState();
  if((!game.night&&matchConfig.mode!=='encounters')||quickMode())return;
  const cue=encounterCue(game.night?.event??encounter(matchId,game.round,game.players.filter(p=>p.alive).length));
  if(cue)await speakAndWait(cue.text,NARRATOR,cue.audio);
}

/** 奇遇开场单独占用旁白队列。 */
function greetTable(welcome=false) {
  const st=useGame.getState();
  const night=st.game.night;
  // 守卫和老板本人开场，其他桌交给旁白。
  if(night?.journey&&(night.stage===4||night.stage===7)&&!quickMode()){
    const host=st.characters[1]!,cue=pickLineCue(host,'opening');
    void speakAndWait(cue.text,speakerOf(host),cue.audio,1);
    return;
  }
  if(night||st.matchConfig.mode==='encounters'){void announceNight();return}
  const rivals=loadCareer().rivals;
  const guests=st.characters.slice(1).map((c,i)=>{
    const row=rivals[c.id];
    const entry=row && row.exposed+row.trusted>=2 ? tableTalk(c.id,'entry') : null;
    const story=hiddenLine(c.id);
    const prior=story && (!entry || Math.random()<.6) ? story : entry;
    return {c,seat:i+1,text:st.matchConfig.daily ? null : bondGreeting(c.id,row,prior,Math.random())};
  });
  const featured=guests.filter(g=>g.text);
  const pool=featured.length?featured:guests;
  const guest=pool[Math.floor(Math.random()*pool.length)];
  if(!guest) return;
  // 专属问候直接替代普通入座旁白，避免与第一手出牌争抢队列。
  if(guest.text) { void caption(guest.c,guest.text); return; }
  if(welcome && !quickMode()) void voice.speakAudio(NARRATOR_CUES.seat.text,NARRATOR,NARRATOR_CUES.seat.audio);
  const gen=generation;
  later(()=>{
    if(gen!==generation || quickMode()) return;
    const op=pickLineCue(guest.c,'opening');
    if(op.text) void speakAndWait(op.text,speakerOf(guest.c),op.audio,guest.seat,true);
  },3400/SPEED);
}

// 每桌单独记录上次应答。重复遇到相同演法时，从同类原声里换一句。
const lastActLine = new Map<number,string>();

/** 同步角色原声、出牌字幕和应答。沉默不占用语音队列。 */
async function performLine(character:Character, seat:number, act:Act, challenge?:boolean) {
  let cue=challenge===undefined ? actCue(character.id,act) : replyCue(character.id,act,challenge);
  if (!cue.text) return;
  if(challenge!==undefined && cue.text===lastActLine.get(seat)) {
    const styles:Act[]=['calm','taunt','silent','plead'];
    const choices=styles.map(style=>replyCue(character.id,style,challenge)).filter(line=>line.text!==cue.text);
    if(choices.length) cue=choices[Math.floor(Math.random()*choices.length)]!;
  }
  lastActLine.set(seat,cue.text);
  const gen=generation;
  const st=useGame.getState();
  const history=st.game.responseHistory;
  const target=history?.[history.length-1]?.playSeat;
  // 两位电脑之间互相点名，字幕里的箭头标识谈话对象，不改录音原句。
  const to=challenge!==undefined && target!==undefined && target!==seat && target!==HUMAN_SEAT
    ? ' → '+st.characters[target]!.name : '';
  const line=character.name+to+' · '+cue.text;
  useGame.setState({theaterLine:line});
  // 静音或快速略过语音时也要给字幕留出阅读时间。
  const minimum = (quickMode()?680:1150) / SPEED;
  await Promise.all([speakAndWait(cue.text,speakerOf(character),cue.audio,seat,challenge!==true),
    new Promise<void>(resolve=>later(resolve,minimum))]);
  if (gen===generation && useGame.getState().theaterLine===line) useGame.setState({theaterLine:null});
}

/** 按公开事件驱动动作，演法台词替换普通台词，避免重复播放。 */
async function playOne(event: GameEvent, characters: Character[], gen: number, plannedCue?: string, reply?: Act, chapter?: ReturnType<typeof unlockPair>): Promise<void> {
  {
    switch (event.t) {
      case 'ROUND_START': {
        if (gen === generation) { useGame.setState({ shotSeat: null, revealAt: null }); }
        {
          const r = roundCue(event.round);
          await speakAndWait(r.text, NARRATOR, r.audio);
          const k = rankCue(event.targetRank);
          await speakAndWait(k.text, NARRATOR, k.audio);
          if(gen===generation)await announceNight();

          // 开局第一句：只在第一轮，随机挑一个对手说（都说会太拖）
          if (event.round === 1) {
            const g = useGame.getState().game;
            const alive = characters
              .map((c, i) => ({ c, seat: i }))
              .filter(({ seat }) => g?.players?.[seat]?.alive);
            if (alive.length > 0) {
              const pickOne = alive[Math.floor(Math.random() * alive.length)]!;
              const op = pickLineCue(pickOne.c, 'opening');
              if (op.text) {
                await new Promise<void>((res) => later(res, 420 / SPEED));
                await speakAndWait(op.text, speakerOf(pickOne.c), op.audio, pickOne.seat,true);
              }
            }
          }
        }
        break;
      }
      case 'PLAYED': {
        sfx('card-play',1,event.seat);
        if (reply || event.act) {
          if (reply) await performLine(characters[event.seat],event.seat,reply,false);
          if (gen===generation && event.act) await performLine(characters[event.seat],event.seat,event.act);
          break;
        }
        // 有人出完这手只剩一张牌 → 桌上其他人会有反应（低概率，别每次都触发）
        {
          const g0 = useGame.getState().game;
          if (g0?.players?.[event.seat]?.hand.length === 1 && Math.random() < 0.45) {
            const alive = characters
              .map((x, i) => ({ c: x, seat: i }))
              .filter(({ seat }) => seat !== event.seat && g0?.players?.[seat]?.alive);
            if (alive.length > 0) {
              const other = alive[Math.floor(Math.random() * alive.length)]!;
              const ten = pickLineCue(other.c, 'tension');
              if (ten.text) {
                await new Promise<void>((res) => later(res, 340 / SPEED));
                await speakAndWait(ten.text, speakerOf(other.c), ten.audio, other.seat,true);
              }
            }
          }
        }
        const c = characters[event.seat];
        // plannedCue === '' 表示这一手刻意沉默
        if (c && plannedCue !== '') {
          const cue = plannedCue
            ? { text: plannedCue, audio: findAudioFor(c, plannedCue, event.claim) }
            : pickLineCue(c, 'play', event.claim, event.count);
          // 标准档让下家思考与闲聊尾音重叠。关键播报仍等待实际结束。
          const voiceDone=speakAndWait(cue.text, speakerOf(c), cue.audio, event.seat,true);
          if(immersive()) await voiceDone;
          else await Promise.race([voiceDone,new Promise<void>(resolve=>later(resolve,(quickMode()?320:950)/SPEED))]);
        }
        break;
      }
      case 'CHALLENGED': {
        sfx('challenge',1,event.seat);
        // 质疑声和转头同时开始；静音或短台词也给玩家留出看清反应的时间。
        const reactionStart = gameNow();
        const c = characters[event.seat];
        const st=useGame.getState();
        // 排除刚写入、尚未翻开的这一手。
        const past=st.game.responseHistory?.slice(0,-1) ?? [];
        if(c && event.seat!==HUMAN_SEAT && st.matchConfig.mode==='theater' && temper(past,event.seat,event.targetSeat)) {
          await caption(c,characters[event.targetSeat]!.name+'，'+tableTalk(c.id,'grudge'));
          if(gen!==generation) return;
        }
        if (c && reply) await performLine(c,event.seat,reply,true);
        else if (c) {
          const cue = plannedCue ? { text: plannedCue, audio: findAudioFor(c,plannedCue) } : pickLineCue(c, 'challenge');
          await speakAndWait(cue.text, speakerOf(c), cue.audio, event.seat);
        }
        if (gen !== generation) return;
        // 两人依剧本交替发言，快速模式不延长翻牌等待。
        const other=characters[event.targetSeat];
        if(c && other && chapter && !quickMode()){
          useGame.setState({pairSeats:[event.seat,event.targetSeat]});
          for(const line of chapter.lines){
            await caption(line.actor===c.id ? c : other,line.text,true);
            if(gen!==generation) return;
          }
          useGame.setState({pairSeats:null});
        }
        const remaining = 680 / SPEED - (gameNow() - reactionStart);
        if (remaining > 0) await new Promise<void>(resolve => later(resolve, remaining));
        if (gen !== generation) return;
        break;
      }
      case 'REVEALED': {
        // 与翻牌声同步揭开桌上暗牌，质疑台词期间保留牌背。
        const stage = useGame.getState().challengeReveal;
        if (stage) {
          useGame.setState({ awaitingCardFlip: false, challengeReveal: { ...stage, startedAt: gameNow() } });
        }
        sfx('card-flip');
        // 正常等渲染器确认决定性牌面已经可见再说出台词；无三维画面时让二维记录接手。
        const mismatch = firstMismatch(event.cards, useGame.getState().game.targetRank,useGame.getState().game);
        const needed = mismatch < 0 ? event.cards.length : mismatch + 1;
        if (stage) await waitForVisibleCards(needed, event.cards.length, gen);
        if (gen !== generation) return;
        const c = characters[event.playSeat];
        if (c) {
          const cue = pickLineCue(c, event.truthful ? 'truth' : 'lie');
          await speakAndWait(cue.text, speakerOf(c), cue.audio, event.playSeat);
        }
        {
          const pc = characters[event.playSeat];
          const named = pc ? REVEAL_CUES[pc.id]?.[event.truthful ? 'truth' : 'lie'] : null;
          const c = named ?? (event.truthful ? NARRATOR_CUES.truth : NARRATOR_CUES.lie);
          await speakAndWait(c.text, NARRATOR, c.audio);
        }
        break;
      }
      case 'SHOT': {
        // 免罚只显示抵扣结果，避免播出不存在的枪声和空枪对白。
        if(useGame.getState().game.lastReveal?.shielded){
          if(gen===generation)useGame.setState({challengeReveal:null,shotSeat:null,revealAt:gameNow()+450});
          break;
        }
        if (gen === generation) { useGame.setState({ shotSeat: event.seat }); }
        // 举枪动画在 0.75s 才走到开火帧、枪声也是那时响的。
        // 旁白必须等这一下，否则「空枪」会比枪声早 0.75 秒报出来。
        await new Promise<void>((resolve) => later(resolve, 840 / SPEED));
        if (gen !== generation) return;
        // 枪声已出现，才同步座位生死、剩余弹仓和开枪记录。
        useGame.setState({ challengeReveal: null });
        {
          const c = event.died ? NARRATOR_CUES.bang : NARRATOR_CUES.empty;
          await speakAndWait(c.text, NARRATOR, c.audio);
        }
        const c = characters[event.seat];
        if (c) {
          if (gen!==generation) return;
          const cue = pickLineCue(c, event.died ? 'bang' : 'empty');
          await speakAndWait(cue.text, speakerOf(c), cue.audio, event.seat);
          const farewell=event.died && tableTalk(c.id,'exit');
          if(gen!==generation) return;
          if(farewell) await caption(c,farewell);
          if(gen!==generation) return;
        }

        // 有人真的死了：剩下的人会有反应
        // 只剩两个人时改说「最后的对峙」，比旁观台词更有分量
        if (event.died) {
          const g = useGame.getState().game;
          const survivors = characters
            .map((x, i) => ({ c: x, seat: i }))
            .filter(({ seat }) => seat !== event.seat && (g?.players?.[seat]?.alive ?? false));
          // 剩最后两个人（第 3 个人刚倒下）：由其中一个开口，气氛拉满
          if (survivors.length === 2) {
            const speaker = survivors[Math.floor(Math.random() * survivors.length)]!;
            const duel = pickLineCue(speaker.c, 'duel');
            if (duel.text) {
              await new Promise<void>((r) => later(r, 520 / SPEED));
              await speakAndWait(duel.text, speakerOf(speaker.c), duel.audio, speaker.seat);
            }
          } else if (survivors.length > 2) {
            const pickOne = survivors[Math.floor(Math.random() * survivors.length)]!;
            const wit = pickLineCue(pickOne.c, 'witness');
            if (wit.text) {
              await new Promise<void>((r) => later(r, 260 / SPEED));
              await speakAndWait(wit.text, speakerOf(pickOne.c), wit.audio, pickOne.seat);
            }
          }
        }

        // 枪演完（抬枪 0.55s + 扣扳机 + 放下）再给面板留 1.1s 缓冲
        if (gen === generation) { useGame.setState({ revealAt: gameNow() + 1100 }); }
        break;
      }
      case 'ROUND_END': {
        // 结算落定：此刻枪已经放回，面板可以出来了
        break;
      }
      case 'GAME_END': {
        // 你活到最后 = 胜利音；否则是旁人赢了
        if (gen === generation) { sfx(event.winnerSeat === 0 ? 'win' : 'lose'); }
        const c = characters[event.winnerSeat];
        {
          const w = winnerCue(c?.id ?? null, c?.name ?? '有人');
          await speakAndWait(w.text, NARRATOR, w.audio);
        }
        if (c) {
          const cue = pickLineCue(c, 'win');
          await speakAndWait(cue.text, speakerOf(c), cue.audio,event.winnerSeat);
        }
        // 终局要弹结算，但如果 SHOT 已经排过面板时间点就别覆盖（会重排计时）
        if (useGame.getState().revealAt === null) {
          useGame.setState({ revealAt: gameNow() + 900 });
        }
        break;
      }
      default:
        break;
    }
  }
  return Promise.resolve();
}

type BluffHistory = {accepted:number[];complete:boolean;double?:boolean};
interface Store {
  matchConfig: MatchConfig;
  bluffs: BluffHistory;
  seriesWins: number[];
  rematch: () => void;
  feintSeat: number | null;
  act: Act | null;
  setAct: (act: Act | null) => void;
  theaterLine: string | null;
  theaterEvents: EventBook;
  toastNight:boolean;
  theaterEvent: TheaterEvent | null;
  cheerUsed: boolean;
  screen: 'select' | 'table';
  matchId: string;
  lastReactionSeq: number;
  characterId: string;
  playerCount: number;
  characters: Character[];
  game: GameState;
  selected: string[];
  error: string | null;
  thinkingSeat: number | null;
  /** 只剩一两张牌、正在思考的座位。紧张程度只反映公开手牌数。 */
  tenseSeat: number | null;
  /** 跨局战绩（localStorage 累积） */
  records: SavedRecord[];
  /** 应用内音量 0–1 */
  volume: number;
  setVolume: (v: number) => void;
  /** 正在说话的人（用于高亮）；null = 旁白或没人 */
  pairSeats: [number,number] | null;
  speakingSeat: number | null;
  /** 正在举枪的人（由 SHOT 事件驱动，不是结算一开始就举） */
  shotSeat: number | null;
  /** 规则已结算，但演出仍停留在质疑台词阶段。 */
  awaitingCardFlip: boolean;
  /** 质疑时的公开快照与已翻张数，仅存在于本次演出，不写进存档。 */
  challengeReveal: ChallengeReveal | null;
  /** 发牌信号：旁白念完才递增，手牌动画据此启动 */
  dealSignal: number;
  /** 收牌后到发牌前，手牌不渲染。收进 store 是为了让各入口能原子重置，
   *  之前它是组件内 useState，重开时没人清就会整轮看不到牌。 */
  handHidden: boolean;
  /** 这一轮的全部演出（含开枪）播完了，结算面板可以出现 */
  /** 结算面板最早出现的时刻（演出全部播完 + 余量）；null = 还没排 */
  revealAt: number | null;
  /** 收手牌信号：一轮结束后，手里的牌先飞走，再进下一轮 */
  collectHand: number;
  /** 人类回合的截止时间戳（ms）；null 表示当前不需要计时 */
  deadline: number | null;
  /** lead 期间锁住操作：动画没播完不该能点 */
  inputLocked: boolean;
  voiceOn: boolean;

  view: () => PlayerView;
  dispatch: (cmd: Command, timedOut?: boolean) => void;
  toggleCard: (id: string) => void;
  playSelected: () => void;
  challenge: () => void;
  passTurn: () => void;
  nextRound: () => void;
  timeoutAction: () => void;
  restart: () => void;
  takeGift:(gift:Gift)=>void;
  resumeSaved: () => boolean;
  chooseCharacter: (id: string, playerCount?: number, config?:MatchConfig) => void;
  setPlayerCount: (n: number) => void;
  backToSelect: () => void;
  toggleVoice: () => void;
}

/**
 * 世代号：每次 clearTimers（重开/换角色/回选角）自增。
 * 旧局的事件链每 await 一步就比对一次，过期立即退出 ——
 * 否则旧链会往新局里 setState / clearSave / 写战绩。
 */
let generation = 0;

let botTimer: GameTimer | null = null;
let turnTimer: GameTimer | null = null;

/** 所有一次性定时器都登记在这里，重开/退出时一起清掉，避免残留污染新局 */
const pendingTimers = new Set<GameTimer>();
function later(fn: () => void, ms: number): void {
  const id = setGameTimeout(() => {
    pendingTimers.delete(id);
    fn();
  }, ms);
  pendingTimers.add(id);
}

/** 订阅真实翻面进度；无 WebGL 或渲染长时间未就绪时，由二维入口按同一顺序揭晓。 */
function waitForVisibleCards(needed: number, total: number, gen: number): Promise<void> {
  return new Promise(resolve => {
    const fallback = setGameTimeout(() => {
      const stage = useGame.getState().challengeReveal;
      if (stage && gen === generation) useGame.setState({ challengeReveal: { ...stage, turned: total } });
    }, (FLIP_DURATION_MS + (total - 1) * FLIP_INTERVAL_MS) / SPEED + 1200);
    const unsubscribe = useGame.subscribe(({ challengeReveal }) => {
      if (gen === generation && challengeReveal && challengeReveal.turned < needed) return;
      unsubscribe();
      clearGameTimeout(fallback);
      resolve();
    });
  });
}

/** 只清回合调度用的计时器（schedule 每次重排都会调，不能误伤别的一次性定时器） */
function clearRoundTimers(): void {
  if (botTimer) clearGameTimeout(botTimer);
  if (turnTimer) clearGameTimeout(turnTimer);
  botTimer = null;
  turnTimer = null;
}

/** 全局清理：重开 / 换角色 / 退出时用，连同排期中的一次性定时器和音频 */
/** 一局/一个界面之间会被复用的 UI 状态；
 *  任何一个入口忘了清，就会出现「手牌不渲染 / 举枪姿势残留 / 面板不出」这类怪状。
 *  统一走这里，别再各写各的。 */
const theaterDefaults = {
  pairSeats:null as [number,number] | null,
  feintSeat:null as number|null,
  act: null as Act | null, theaterLine: null as string | null, theaterEvents: {} as EventBook,
  toastNight:false, theaterEvent: null as TheaterEvent | null, cheerUsed: false,
};
const IDLE_UI = {
  ...theaterDefaults,
  lastReactionSeq: -1,
  selected: [] as string[],
  error: null as string | null,
  deadline: null as number | null,
  thinkingSeat: null as number | null,
  tenseSeat: null as number | null,
  speakingSeat: null as number | null,
  shotSeat: null as number | null,
  awaitingCardFlip: false,
  challengeReveal: null as ChallengeReveal | null,
  revealAt: null as number | null,
  collectHand: 0,
  inputLocked: false,
  handHidden: false,
};

function clearTimers(newTable=true): void {
  pendingRemaining=null;
  if(newTable) { clearLines(); lastActLine.clear(); }
  skippable=null;
  generation += 1;
  eventChain = Promise.resolve();
  clearRoundTimers();
  for (const id of pendingTimers) clearGameTimeout(id);
  pendingTimers.clear();
  // 定时器没了，高亮和紧张姿态也不能继续挂着
  useGame.setState({ speakingSeat: null, tenseSeat: null, pairSeats:null });
  voice.stop();
}

/** 重开时重读关卡，原班再战才沿用对手和比分。 */
function startFreshTable(rematch: boolean): void {
  const st=useGame.getState();
  if(rematch && (st.matchConfig.run || specialMode(st.matchConfig.mode) || st.matchConfig.journey || st.screen!=='table' || st.matchConfig.daily ||
    (st.game.phase!=='game_end' && st.game.players[HUMAN_SEAT].alive))) return;
  clearTimers();
  lastRound=-1;
  const config=rematch ? {...st.matchConfig,opponents:st.characters.slice(1).map(c=>c.id)} : st.matchConfig.run?{...st.matchConfig,run:undefined}:st.matchConfig;
  const match=buildMatch(st.characterId,st.playerCount,config);
  useGame.setState({...IDLE_UI,dealSignal:st.dealSignal+1,characterId:match.characters[0]!.id,
    playerCount:match.characters.length,matchConfig:rematch?{...st.matchConfig,difficulty:match.matchConfig.difficulty}:match.matchConfig,
    seriesWins:rematch?seriesAfter(st.seriesWins,st.characters.length,st.game):[],
    game:match.game,matchId:newMatchId(),bluffs:{accepted:[],complete:true},characters:match.characters,screen:'table'});
  saveGame();
  greetTable();
  schedule();
}

const initial = buildMatch(CHARACTERS[0]!.id, 4);

// 音量要在 store 建起来的那一刻就同步给音频层：
// 只恢复 UI 数值的话，滑块显示 30% 但声音仍是满的（刷新后必现）。
const INITIAL_VOLUME = loadVolume();
const INITIAL_VOICE_ENABLED = loadVoiceEnabled();
voice.setEnabled(INITIAL_VOICE_ENABLED);
setMasterVolume(INITIAL_VOLUME);
setVoiceMasterVolume(INITIAL_VOLUME);

export const useGame = create<Store>((set, get) => ({
  screen: 'select',
  matchId: newMatchId(),
  lastReactionSeq: -1,
  characterId: CHARACTERS[0]!.id,
  playerCount: 4,
  characters: initial.characters,
  game: initial.game, matchConfig:initial.matchConfig, seriesWins:[], bluffs:{accepted:[],complete:true},
  selected: [],
  error: null,
  thinkingSeat: null,
  tenseSeat: null,
  records: loadRecords(),
  volume: INITIAL_VOLUME,
  speakingSeat: null,
  shotSeat: null,
  awaitingCardFlip: false,
  challengeReveal: null,
  dealSignal: -1,
  handHidden: false,
  revealAt: null,
  collectHand: 0,
  deadline: null,
  inputLocked: false,
  voiceOn: INITIAL_VOICE_ENABLED,

  ...theaterDefaults,
  /** 选择演法不消耗行动，只有本人选好牌时可调整。 */
  setAct: act => {
    const st=get();
    if (st.matchConfig.mode==='theater' && st.selected.length && !st.inputLocked && st.game.phase==='turn' && st.game.turnSeat===HUMAN_SEAT) set({act});
  },
  view: () => project(get().game, HUMAN_SEAT),

  dispatch: (cmd,timedOut=false) => {
    const before=get();
    // 辅助操作和加注遵守同一回合锁，避免发牌中或翻牌时重复使用。
    if((cmd.t==='NIGHT'||(cmd.t==='CHALLENGE'&&cmd.allIn))&&before.inputLocked)return;
    // 双方都能表演，起哄保留给玩家。托管、普通局及每日桌不继承。
    if (cmd.t==='PLAY') {
      const {seat,cardIds}=cmd;
      const act=before.matchConfig.mode==='theater' ? cmd.act : undefined;
      const cheer=seat===HUMAN_SEAT && act==='taunt' && before.theaterEvent==='cheer' && !before.cheerUsed;
      cmd=act ? {t:'PLAY',seat,cardIds,act,cheer} : {t:'PLAY',seat,cardIds};
    }
    const result = applyCommand(before.game, cmd);
    if (result.error) {
      // 非法命令不该打断正在播的演出：只报错，不动定时器和事件链
      set({ error: result.error });
      return;
    }
    if(cmd.t==='NIGHT'&&cmd.seat===HUMAN_SEAT){
      // 保留原定时器，不能靠反复打开黑市或换牌重置限时。
      set({game:result.state,selected:before.selected.filter(id=>result.state.players[0]!.hand.some(c=>c.id===id)),error:null});
      saveGame();
      return;
    }
    clearTimers(false);
    // 出牌/质疑发生在这一瞬间，思考状态立刻结束（后面是演出时间）
    // 关键：如果新状态正好轮到人类，立刻先锁上。
    // 否则从这次 dispatch 到 schedule() 执行之间（旁白要念 1 秒多），
    // 会出现「是我的回合、能点、却没有倒计时」的空窗。
    const previous=get();
    // 淘汰先归档，观战至终局按同一局号补全。
    if(result.state.phase==='game_end'||(before.game.players[0]?.alive&&!result.state.players[0]?.alive))
      archiveReplay(previous.matchId,previous.characters.map(hero=>hero.id),result.state.log);
    // 结果已归档，终局语音期间刷新也不能回到最后一次质疑前。
    if(result.state.phase==='game_end'&&!awaitingGift(result.state))clearSave(previous.matchId);
    const changedRound=result.state.round!==before.game.round;
    const theaterEvents=changedRound && before.matchConfig.mode==='theater'
      ? nextEvent(before.theaterEvents,result.state.round) : before.theaterEvents;
    const acted=result.events.find(e=>e.t==='PLAYED');
    const reply=before.game.turnSeat!==HUMAN_SEAT && before.matchConfig.mode==='theater'
      ? before.game.pendingPlay?.act : undefined;
    const accepted=rememberBluff(previous.game,cmd,previous.bluffs.accepted);
    const double=previous.bluffs.double || (accepted.length>previous.bluffs.accepted.length && doubleBluff(previous.game));
    const bluffs={...previous.bluffs,accepted,double};
    const nextMine = result.state.phase === 'turn' && result.state.turnSeat === HUMAN_SEAT;
    set({
      game: result.state,
      theaterEvents, theaterEvent: !changedRound && (before.game.night||before.matchConfig.mode==='encounters')
        ? before.theaterEvent : theaterEvents[result.state.round] ?? null,
      bluffs, feintSeat:null, act:null, theaterLine:null, cheerUsed:changedRound ? false : before.cheerUsed || !!acted?.cheer,
      awaitingCardFlip: cmd.t === 'CHALLENGE',
      challengeReveal: cmd.t === 'CHALLENGE' ? {
        before: project(get().game, HUMAN_SEAT), startedAt: null, turned: 0,
        flipMs:getFx()===1&&!quickMode()?(immersive()?720:620):FLIP_DURATION_MS,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      } : null,
      records: recordPlayerResult(result.state,previous.matchId,previous.records,{...previous,bluffs}),
      // 仅在同轮对手接牌时延续有效草选。挑战、换轮与本人提交都会清空。
      selected: !changedRound && before.game.turnSeat!==HUMAN_SEAT && result.state.phase==='turn' && result.state.players[0]!.alive
        ? previous.selected.filter(id=>result.state.players[0]!.hand.some(card=>card.id===id)) : [],
      error: null,
      thinkingSeat: null,
      deadline: null,
      inputLocked: nextMine,
    });
    // 给自动化留一个状态探针（只读，不影响逻辑）
    (window as unknown as { __GAME__?: unknown }).__GAME__ = result.state;
    {
      const w = window as unknown as { __EVENTS__?: unknown[] };
      w.__EVENTS__ = [
        ...(w.__EVENTS__ ?? []).slice(-200),
        ...result.events.map((e) => ({ at: Date.now(), ...e })),
      ];
    }
    // 每次有效操作同步写入小型快照，立即刷新也保留最后一步。
    saveGame();
    const timeout=timedOut ? (cmd.t==='CHALLENGE'?'timeoutChallenge':cmd.t==='PASS'?'timeoutSkip':'timeoutPlay') : undefined;
    speakEvents(result.events, get().characters, reply,timeout);
    // 演出全部结束后状态机才推进
    const gen = generation;
    void eventChain.then(() => { if (generation === gen) schedule(); });
  },

  toggleCard: (id) => {
    const st = get();
    // 对手思考时只能改草选，实际提交仍由 playSelected 守门。
    if (st.inputLocked || st.game.phase!=='turn' || st.handHidden || st.challengeReveal ||
        (st.game.turnSeat!==HUMAN_SEAT && st.thinkingSeat!==st.game.turnSeat) ||
        !st.game.players[0]?.alive || !st.game.players[0].hand.some(c=>c.id===id)) return;
    const { selected } = st;
    if (selected.includes(id)) {
      sfx('card-untick');
      set({ selected: selected.filter((x) => x !== id), act: selected.length===1 ? null : st.act, error: null });
      return;
    }
    if (selected.length >= 3) {
      set({ error: '一手最多 3 张' });
      return;
    }
    sfx('card-tick');
    set({ selected: [...selected, id], error: null });
  },

  playSelected: () => {
    const st = get();
    // 防连点：演出期间（inputLocked）或不是自己的回合，点击一律忽略。
    // 之前没有这层判断，连点会把整手牌一口气全打出去。
    if (st.inputLocked || st.game.phase !== 'turn' || st.game.turnSeat !== HUMAN_SEAT) return;
    if (st.selected.length < nightMinimum(st.game,0)) {
      set({ error: '先选 '+nightMinimum(st.game,0)+'–3 张牌' });
      return;
    }
    // 以扇形中的左右顺序交牌，翻开与结算时每张牌仍在原来的桌面位置。
    const cardIds = st.game.players[HUMAN_SEAT]!.hand.filter(card => st.selected.includes(card.id)).map(card => card.id);
    get().dispatch({ t: 'PLAY', seat: HUMAN_SEAT, cardIds, act: st.act ?? undefined });
  },

  challenge: () => {
    const st = get();
    if (st.inputLocked || st.game.phase !== 'turn' || st.game.turnSeat !== HUMAN_SEAT) return;
    get().dispatch({ t: 'CHALLENGE', seat: HUMAN_SEAT });
  },

  passTurn: () => {
    const st = get();
    if (st.inputLocked || st.game.phase !== 'turn' || st.game.turnSeat !== HUMAN_SEAT) return;
    get().dispatch({ t: 'PASS', seat: HUMAN_SEAT });
  },

  nextRound: () => {
    const st = get();
    if (st.game.phase !== 'round_end') return;
    // 收牌声 + 发牌动画要跟着「进入下一轮」这个动作走，
    // 不管是玩家点按钮还是计时器自动推进，路径都一样。
    set({ collectHand: st.collectHand + 1 });
    get().dispatch({ t: 'NEXT_ROUND' });
    later(() => {
      useGame.setState((prev) => ({ dealSignal: prev.dealSignal + 1 }));
    }, quickMode()?400/SPEED:ROUND_CALL);
  },

  /** 超时托管：有牌在桌上就抓，否则出一张 */
  timeoutAction: () => {
    const st = get();
    const { game } = st;
    if (st.inputLocked || game.phase !== 'turn' || game.turnSeat !== HUMAN_SEAT) return;
    if (game.pendingPlay) {
      get().dispatch({ t: 'CHALLENGE', seat: HUMAN_SEAT },true);
      return;
    }
    const me = game.players[HUMAN_SEAT];
    if (!me) return;
    // 前面已经处理了「桌上有牌可质疑」的情况，走到这里说明没得抓
    if (me.hand.length === 0) {
      get().dispatch({ t: 'PASS', seat: HUMAN_SEAT },true);
      return;
    }
    const card = me.hand[0];
    if (!card) return;
    get().dispatch({ t: 'PLAY', seat: HUMAN_SEAT, cardIds: me.hand.slice(0,nightMinimum(game,0)).map(c=>c.id) },true);
  },

  /** 只有本桌胜者能兑换一次，写入下一桌完整快照后才显示新牌。 */
  takeGift:gift=>{
    const st=get(),run=st.matchConfig.run;
    if(!run||!st.game.night||!awaitingGift(st.game)||st.screen!=='table')return;
    const next=nextRoom(run,st.game.seed,gift,st.game.night.seats[0]!.chips);
    if(!next)return;
    if(lastSnapshot?.id===st.matchId&&localStorage.getItem(SAVE_KEY)!==lastSnapshot.raw){
      set({error:'存档已更新，请刷新后继续'});return;
    }
    st.chooseCharacter(st.characterId,4,{...st.matchConfig,run:next});
  },
  restart: () => startFreshTable(false),
  rematch: () => startFreshTable(true),

  setPlayerCount: (n) => {
    const total = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.round(n)));
    set({ playerCount: total });
  },

  /** 从存档接着打（刷新页面后点「继续上一局」） */
  resumeSaved: () => {
    const saved = loadSave();
    if (!saved) return false;
    clearTimers();
    pendingRemaining=saved.remainingMs;
    // 角色必须从存档的玩家名还原，不能重新随机 —— 否则名字和模型对不上
    set({
      ...IDLE_UI,
      dealSignal: get().dealSignal + 1,
      selected:saved.selected, act:saved.act,
      characterId: saved.characterId,
      playerCount: saved.playerCount,
      game: saved.game,
      matchConfig:saved.matchConfig,seriesWins:saved.seriesWins,bluffs:saved.bluffs,
      theaterEvents:saved.theaterEvents,theaterEvent:saved.theaterEvents[saved.game.round]??null,
      cheerUsed:saved.game.log.some(e=>e.round===saved.game.round && e.cheer===true),
      matchId: saved.matchId,
      lastReactionSeq: saved.lastReactionSeq,
      records: recordPlayerResult(saved.game, saved.matchId, get().records,saved),
      characters: charactersFromGame(saved.game),
      screen: 'table',
    });
    startAmbience();
    // 结算中被打断：演出早已结束，直接把面板叫出来，别让玩家干等 25 秒
    const g = saved.game;
    saveGame();
    if (g.phase === 'round_end' || g.phase === 'game_end') {
      useGame.setState({ revealAt: gameNow() + 300 });
      schedule();
    } else {
      schedule();
    }
    return true;
  },

  chooseCharacter: (id, playerCount, config) => {
    clearTimers();
    const total = playerCount ?? get().playerCount;
    const match = buildMatch(id, total, config);
    set({
      ...IDLE_UI,
      // 注意：这里不加 dealSignal —— 下面 later(2200ms) 会触发一次，
      // 两处都加会导致开局发牌动画播两遍。
      characterId: match.characters[0]!.id,
      playerCount: match.characters.length,
      matchConfig: match.matchConfig,
      game: match.game,
      matchId: newMatchId(),
      bluffs: { accepted: [], complete: true },
      characters: match.characters,
      screen: 'table',
    });
    // 在开场演出之前保存初始牌局，保证第一次操作前就可以续局。
    saveGame();
    startAmbience();
    // 开局没有 ROUND_START 事件（初始状态由 createGame 生成），这里手动排一次发牌
    later(() => {
      useGame.setState((st) => ({ dealSignal: st.dealSignal + 1 }));
    }, (quickMode() ? 300 : 2200) / SPEED);

    greetTable(true);
    schedule();
  },

  backToSelect: () => {
    clearTimers();
    lastRound = -1;
    stopAmbience();
    // revealAt 残留 = 新局 inReveal 恒真 = 手牌整层不渲染（审计发现的两个入口之一）
    set({
      screen: 'select',
      seriesWins: [],
      challengeReveal: null,
      deadline: null,
      thinkingSeat: null,
      tenseSeat: null,
      inputLocked: false,
      revealAt: null,
          shotSeat: null,
      collectHand: 0,
    });
    clearSave(get().matchId);
  },

  setVolume: (v) => {
    const clamped = Math.min(1, Math.max(0, v));
    setMasterVolume(clamped);
    setVoiceMasterVolume(clamped);
    set({ volume: clamped });
  },

  toggleVoice: () => {
    const on = !get().voiceOn;
    voice.setEnabled(on);
    // 语音开关只影响角色和旁白，牌桌音效、环境声由主音量控制。
    try {
      window.localStorage.setItem(VOICE_ENABLED_KEY, String(on));
    } catch {
      /* 隐私模式下仍将设置应用于本次会话。 */
    }
    set({ voiceOn: on });
    if (on) voice.speakAudio(NARRATOR_CUES.voiceOn.text, NARRATOR, NARRATOR_CUES.voiceOn.audio);
  },
}));

/** 上一轮看到第几轮，用来判断「是不是刚发完牌」 */
let lastRound = -1;

/**
 * 统一驱动：机器人思考、结算停留、人类回合计时。
 *
 * 关键：每一步都留出动画缓冲，状态机不抢在动画前面跑。
 *   新一轮 → 等发牌飞完（DEAL_LEAD）
 *   出牌后 → 等牌落到桌上（PLAY_LEAD）
 *   结算   → 等举枪演完再进下一轮（REVEAL_HOLD）
 */
/** 全局节奏倍率：?speed=1.5 整体加速 50%，?speed=0.8 放慢。默认 1 */
export const SPEED = (() => {
  if (typeof window === 'undefined') return 1;
  const v = Number(new URLSearchParams(window.location.search).get('speed'));
  return Number.isFinite(v) && v > 0.2 && v < 4 ? v : 1;
})();

/** 旁白「第 X 轮。点数 Y。」的时长——发牌要等这句话念完 */
const ROUND_CALL = 2700 / SPEED;
voice.setSpeed(SPEED);

const DEAL_LEAD = 820 / SPEED;   // 发牌动画 0.74s + 余量
const PLAY_LEAD = 320 / SPEED;   // 出牌落桌
const BOT_THINK = 720 / SPEED;   // 机器人「思考」固定时长，节奏才匀
const REVEAL_HOLD = 4400 / SPEED;

function schedule(): void {
  clearRoundTimers();
  const state = useGame.getState();
  const { game } = state;

  if (game.phase === 'game_end') {
    useGame.setState({ thinkingSeat: null, deadline: null, inputLocked: false });
    return;
  }

  if (game.phase === 'round_end') {
    // 结算期间没有输入可做，顺手解锁，免得残留 true 卡住下一轮
    useGame.setState({ thinkingSeat: null, deadline: null, inputLocked: false });

    /**
     * 关键：等这一轮的演出（质疑 → 翻牌 → 举枪 → 开枪）**真正播完**再进下一轮。
     * 判据是 revealAt —— 它在事件链跑完时由 SHOT / ROUND_END / GAME_END 排定。
     * 以前这里直接按固定 4.4s 计时，事件链还在播下一轮就开始了，开枪会跨轮。
     */
    // 真人刚出局时由结算面板明确选择继续观战或重开。
    if (awaitingSpectatorChoice(game)) return;
    let waited = 0;
    const waitShowDone = () => {
      const st = useGame.getState();
      const cur = st.game;
      if (cur.phase !== 'round_end') return;      // 已经推进了

      if (st.revealAt === null) {
        waited += 250;
        // 兜底：等太久（事件链异常）就强制推进，别让整局停死
        if (waited > 30000) {
          useGame.getState().nextRound();
          return;
        }
        botTimer = setGameTimeout(waitShowDone, 250);
        return;
      }

      // 演出播完 → 面板出现（revealAt）→ 再留 2.2s 给人看结果
      const remain = Math.max(800, st.revealAt + 2200 - gameNow());
      botTimer = setGameTimeout(() => {
        const now = useGame.getState();
        if (now.game.phase !== 'round_end') return;
        now.nextRound();
      }, remain);
    };
    waitShowDone();
    return;
  }

  // 事件队列本身是串行 await 的（eventChain），走到 schedule 时已经播完，
  // 这里只需要一个很短的动作余量，让"出牌动画"落定后状态再推进。
  let lead = PLAY_LEAD;
  if (game.round !== lastRound) {
    lastRound = game.round;
    lead = Math.max(lead, (quickMode() ? 400 / SPEED : ROUND_CALL) + DEAL_LEAD);
  }

  const seat = game.turnSeat;
  if (game.players[seat]?.isBot) {
    useGame.setState({ thinkingSeat: seat, deadline: null, inputLocked: false });

    // 思考时长按性格来：胆大/急躁的人拍板快，多疑的人磨蹭
    const who = useGame.getState().characters[seat];
    const aggression = who?.personality.aggression ?? 0.5;
    const patience = 1.4 - aggression;              // 0.78 ~ 1.16
    const jitter = 0.92 + Math.random() * 0.16;      // 手动随机抖动，别像机器
    // 决策仍由规则引擎处理；思考姿势和时长只由公开局势与性格决定。
    const currentGame = useGame.getState().game;
    // 宿敌只对本人当前声明调整判断，每日桌保持独立。
    const bias = !state.matchConfig.daily && who && currentGame.pendingPlay?.seat === HUMAN_SEAT
      ? rivalryBias(who.id) : 0;
    const { command:decision, feint } = planTurn(currentGame, seat, { ...who?.personality,
      // 牌风作用于所有玩法，主动表演仍限定在戏精桌。
      persona: who?.id,
      actorId: state.matchConfig.mode==='theater' ? who?.id : undefined,
      aggression: Math.max(0, Math.min(1, aggression + bias)), difficulty: state.matchConfig.difficulty });
    const think = BOT_THINK * (0.75 + patience * 0.55) * jitter;
    const count = currentGame.players[seat]!.hand.length;
    useGame.setState({ tenseSeat: currentGame.night?.event!=='storm' && count > 0 && count <= 2 ? seat : null });

    botTimer = setGameTimeout(() => {
      const current = useGame.getState().game;
      if (current!==currentGame || current.phase!=='turn' || current.turnSeat!==seat) return;
      // 假动作不触碰手牌。重开、续局或抢先提交都会取消延迟命令。
      if (feint && !quickMode() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        useGame.setState({feintSeat:seat});
        botTimer=setGameTimeout(()=>{
          if (useGame.getState().game===currentGame) useGame.getState().dispatch(decision);
        },900/SPEED);
      } else useGame.getState().dispatch(decision);
    }, lead + think * (quickMode() ? .55 : 1));
    return;
  }

  // 人类回合：按玩法倒计时，超时自动托管
  // 发牌/出牌动画期间不显示计时环，动画结束才开始倒计时
  // 演出还没播完：先锁住操作，避免「按钮能点、却没有倒计时」的混乱
  useGame.setState({ thinkingSeat: null, deadline: null, inputLocked: true });
  turnTimer = setGameTimeout(() => {
    const current = useGame.getState();
    if (current.game.phase !== 'turn' || current.game.turnSeat !== HUMAN_SEAT) return;
    // 动画放完，正式起表并解锁
    const limit = tableTime(current.game,current.matchConfig);
    const duration=Math.min(pendingRemaining??limit,limit);
    pendingRemaining=null;
    useGame.setState({ deadline: gameNow() + duration, inputLocked: false });
    turnTimer = setGameTimeout(() => {
      const now = useGame.getState();
      if (now.game.phase === 'turn' && now.game.turnSeat === HUMAN_SEAT) now.timeoutAction();
    }, duration);
  }, lead);
}

// 自动化探针
if (typeof window !== 'undefined') {
  (window as unknown as { __STORE__?: unknown }).__STORE__ = useGame;
}

// 用户操作立即落盘，长时间思考每秒更新一次，离页时补齐最后的零头。
if(typeof window!=='undefined'){
  const off=useGame.subscribe((s,p)=>{
    if(s.screen==='table'&&s.game===p.game&&(s.selected!==p.selected||s.act!==p.act||s.deadline!==p.deadline))saveGame();
  });
  const timer=window.setInterval(()=>{if(!document.hidden&&useGame.getState().deadline!==null)saveGame()},1000);
  window.addEventListener('pagehide',saveGame);
  document.addEventListener('visibilitychange',saveGame);
  import.meta.hot?.dispose(()=>{
    off();clearInterval(timer);window.removeEventListener('pagehide',saveGame);document.removeEventListener('visibilitychange',saveGame);
  });
}
