import { seenEncounter, nights } from '../vault';
import { unlockedPairs } from '../pairs';
import { encounterCue, MAX_ROUND } from '../data/narrator';
import { unlockedBond, bondTitles } from '../bonds';
import { ModalDialog } from './ModalDialog';
import { useMemo, useState } from 'react';
import { asset } from '../data/assetPath';
import { CHARACTERS, type LineNode } from '../data/characters';
import { NARRATOR_CUES, REVEAL_CUES, rankCue, roundCue, winnerCue, type Cue } from '../data/narrator';
import { extraVoices } from '../data/extraVoice';
import { actCue, replyCue } from '../data/actLines';
import { loadCareer } from '../career';
import { storyFor } from '../journey';
import { usePreview } from './usePreview';
import { AMBIENCE, SFX, VOICE_IDS, VOICE_NODES, voicePath } from '../audio';
import durations from '../audio/durations.json';

/**
 * 原声集：按 OST 的样子摊开整个音频包。
 *
 * 分类做成「Disc」的概念（一张碟一组），每条带编号、时长；
 * 底部固定播放条，显示当前播放和进度。
 */

type Disc = 'sfx' | 'voice' | 'narrator' | 'story';

const DUR: Record<string, number> = durations.sfx as Record<string, number>;
const VO_DUR: Record<string, number> = durations.voice as Record<string, number>;

const DISC_META: Record<Disc, { no: string; title: string; sub: string }> = {
  sfx: { no: 'DISC 1', title: '牌桌与枪', sub: '动作音效与环境' },
  voice: { no: 'DISC 2', title: '六位牌客', sub: '角色台词' },
  narrator: { no: 'DISC 3', title: '旁观者', sub: '旁白与播报' },
  story: { no: 'DISC 4', title: '宿敌往事', sub: '已解锁的故事' },
};

const NODE_LABEL: Record<string, string> = {
  signature: '招牌动作', round: '轮次开始', play: '出牌声明', challenge: '质疑', truth: '被质疑（真话）',
  lie: '被质疑（撒谎）', empty: '空枪', bang: '中弹', win: '赢下整局',
  lastCard: '只剩一张', cornered: '被逼墙角', grudge: '记仇',
  witness: '目睹死亡', opening: '开局第一句', tension: '有人快走完', duel: '两人对峙',
};

const SFX_LABEL: Record<string, string> = {
  'card-deal': '发牌', 'card-play': '出牌', 'card-flip': '翻牌',
  'card-tick': '选中', 'card-untick': '取消选中', challenge: '质疑',
  'gun-shot': '开枪 · 实弹', 'gun-empty': '开枪 · 空枪',
  tick: '倒计时', win: '胜利', lose: '失败',
};

interface Track {
  key: string;
  title: string;
  sub: string;
  src: string;
  dur: number;
}

const ranks = ['Q','K','A','2','3','4','5','6','7','8','9','10','J'];

/** 旁白与演法表已处理子目录前缀。直接取最终地址，并用文件名查询时长。 */
function cueTrack(cue: Cue, sub: string): Track[] {
  if (!cue.audio) return [];
  const key = cue.audio.split('/').pop()!.replace(/\.mp3$/, '');
  return [{key, title: cue.text, sub, src: cue.audio, dur: VO_DUR[key] ?? 0}];
}

/** 战绩与原声集共用交锋门槛。未解锁内容不渲染、不预加载。 */
function unlockedStories(): Track[] {
  const data = loadCareer();
  const solo=CHARACTERS.flatMap(hero => {
    const { chapters, line } = storyFor(hero.id,data);
    return extraVoices.filter(v=>v.hero===hero.id && (
      (v.kind==='story1' && chapters.length>=1) || (v.kind==='story2' && chapters.length>=2) ||
      (v.kind==='hidden' && line) || unlockedBond(v.kind,data.rivals[hero.id])
    )).map(v=>({
      key:v.id, title:v.text, src:asset('vo-qwen/'+v.id+'.mp3'), dur:VO_DUR[v.id]??0,
      sub:hero.name+' · '+(bondTitles[v.kind] ?? (v.kind==='hidden'?'专属台词':v.kind==='story1'?'上篇 · 酒馆旁白':'下篇 · 酒馆旁白')),
    }));
  });
  const pairs=unlockedPairs().flatMap(pair=>pair.chapters.flatMap(chapter=>chapter.lines.map(line=>({
    key:line.key,title:line.text,src:line.src,dur:VO_DUR[line.key]??0,sub:[pair.title,chapter.name,line.name].join(' · '),
  }))));
  return [...solo,...pairs];
}

/** 曲目时长。 */
function fmt(sec: number): string {
  // 一秒以内显示毫秒：音效最短只有 50ms，按「0:00」显示会像没数据
  if (sec < 1) return `${Math.round(sec * 1000)}ms`;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** 以四张碟浏览原声，切换分类时停止上一条。 */
export function AudioLibrary({ onClose }: { onClose: () => void }) {
  const [disc, setDisc] = useState<Disc>('sfx');
  const [character, setCharacter] = useState<string>(VOICE_IDS[0] ?? 'fox');
  const {playing, progress, stop, play, muted, notice} = usePreview(disc!=='sfx');
  const stories = useMemo(unlockedStories, []);

  const tracks = useMemo<Track[]>(() => {
    if (disc === 'sfx') {
      return [
        ...Object.entries(SFX).map(([k, p]) => ({
          key: k,
          title: SFX_LABEL[k] ?? k,
          sub: '音效',
          src: asset(p),
          dur: DUR[k] ?? 0,
        })),
        ...Object.entries(AMBIENCE).map(([k, p]) => ({
          key: `amb-${k}`,
          title: '酒馆底噪',
          sub: '环境 · 循环',
          src: asset(p),
          dur: DUR.ambience ?? 24,
        })),
      ];
    }

    if (disc === 'story') return stories;

    if (disc === 'narrator') {
      // 沿用牌桌实际播报，防止试听文本和游戏中的人名不一致。
      return [
        ...Object.values(NARRATOR_CUES).flatMap(c => cueTrack(c,'牌桌旁白')),
        ...CHARACTERS.flatMap(c=>[
          ...cueTrack(REVEAL_CUES[c.id]!.lie,'揭穿诈唬'),
          ...cueTrack(REVEAL_CUES[c.id]!.truth,'真牌'),
          ...cueTrack(winnerCue(c.id,c.name),'胜者'),
        ]),
        ...cueTrack(winnerCue(null,'有人'),'胜者'),
        ...Array.from({ length:MAX_ROUND+1 },(_,i)=>roundCue(i+1)).flatMap(c=>cueTrack(c,'轮次')),
        ...Object.keys(nights).filter(seenEncounter).flatMap(id=>cueTrack(encounterCue(id)!,'酒馆奇遇')),
        ...ranks.flatMap(rank=>cueTrack(rankCue(rank),'点数')),
      ];
    }

    const ch = CHARACTERS.find((c) => c.id === character) ?? CHARACTERS[0]!;
    const out: Track[] = [];
    // 角色原声包含宿敌开场、指名记仇与退场。隐藏台词仅在第四张碟解锁。
    const labels:Record<string,string> = {entry:'宿敌开场',grudge:'点名记仇',exit:'退场遗言'};
    for (const v of extraVoices) {
      if (v.actor===ch.id && labels[v.kind]) out.push({
        key:v.id, title:v.text, src:asset('vo-qwen/'+v.id+'.mp3'), dur:VO_DUR[v.id]??0, sub:labels[v.kind]!,
      });
    }
    // 演法还会复用原声，仅单列独立录制或剪辑的短句。
    for (const act of ['calm','taunt','plead','silent'] as const) {
      for (const cue of [actCue(ch.id,act),replyCue(ch.id,act,true),replyCue(ch.id,act,false)]) {
        const [track] = cueTrack(cue,'戏精牌桌');
        if (track?.key.startsWith(ch.id+'_act_') && !out.some(t=>t.key===track.key)) out.push(track);
      }
    }
    for (const node of VOICE_NODES) {
      const pool = ch.lines[node as LineNode] ?? [];
      pool.forEach((raw, i) => {
        if (raw.includes('{rank}')) {
          for (const rank of ranks) {
            const stem = `${ch.id}_${node}_${i}_${rank}`;
            out.push({
              key: stem,
              title: raw.replace(/\{rank\}/g, rank),
              sub: `${NODE_LABEL[node] ?? node} · ${rank}`,
              src: asset(voicePath(ch.id, node, i, rank)),
              dur: VO_DUR[stem] ?? 0,
            });
          }
        } else {
          const stem = `${ch.id}_${node}_${i}`;
          out.push({
            key: stem,
            title: raw,
            sub: NODE_LABEL[node] ?? node,
            src: asset(voicePath(ch.id, node, i)),
            dur: VO_DUR[stem] ?? 0,
          });
        }
      });
    }
    return out;
  }, [disc, character, stories]);

  const total = useMemo(() => tracks.reduce((n, t) => n + t.dur, 0), [tracks]);

  const current = tracks.find((t) => t.key === playing);

  return (
    <ModalDialog label="原声集 曲目列表" className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-3 backdrop-blur-sm" onClose={onClose}>
      <div
        className="flex h-[min(84vh,700px)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-brass-500/25 bg-[#120a06]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 封面区 */}
        <div className="relative shrink-0 overflow-hidden border-b border-brass-500/20 px-5 py-5 [@media(max-height:450px)]:py-1.5">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: `url(${asset('assets/scene/roster.jpg')})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 30%',
              filter: 'saturate(0.7)',
            }}
          />
          <div className="relative flex items-end justify-between gap-4">
            <div>
              <div className="mb-1 font-display text-xl tracking-wide text-brass-400">骗子酒馆 原声集</div>
              <div className="text-[11px] uppercase tracking-[0.32em] [@media(max-height:450px)]:hidden text-amber-200/40">
                Liar&apos;s Bar · Original Soundtrack
              </div>
              <div className="mt-2 text-[10px] text-amber-200/55 [@media(max-height:450px)]:hidden">
                4 张碟 · {Object.keys(SFX).length + Object.keys(AMBIENCE).length} 段音效 ·
                {Object.keys(VO_DUR).length} 条语音 · 往事 {stories.length}/{CHARACTERS.length * 3}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-md border border-amber-900/50 px-2.5 py-1 text-[11px] text-amber-200/50 transition-colors hover:border-brass-500/50 hover:text-brass-300"
            >
              关闭
            </button>
          </div>
        </div>

        {/* 碟选择 */}
        <div className="flex shrink-0 gap-1 border-b border-brass-500/15 px-3 py-2">
          {(Object.keys(DISC_META) as Disc[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => { stop(); setDisc(d); }}
              className={`min-w-0 flex-1 rounded-lg border px-1.5 sm:px-3 py-1.5 text-left transition-colors ${
                disc === d
                  ? 'border-brass-500/40 bg-brass-500/10'
                  : 'border-transparent hover:border-amber-900/40 hover:bg-white/[0.03]'
              }`}
            >
              <div className={`text-[9px] tracking-[0.24em] ${disc === d ? 'text-brass-400/80' : 'text-amber-200/30'}`}>
                {DISC_META[d].no}
              </div>
              <div className={`truncate text-[12px] ${disc === d ? 'text-amber-100/85' : 'text-amber-200/50'}`}>
                {DISC_META[d].title}
              </div>
              <div className="truncate text-[9px] text-amber-200/50 [@media(max-height:450px)]:hidden">{DISC_META[d].sub}</div>
            </button>
          ))}
        </div>

        {/* 角色切换（第二张碟） */}
        {disc === 'voice' && (
          <div className="grid grid-cols-3 shrink-0 gap-1 border-b border-brass-500/10 px-3 py-2 sm:grid-cols-6">
            {CHARACTERS.filter((c) => VOICE_IDS.includes(c.id as never)).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { stop(); setCharacter(c.id); }}
                className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                  character === c.id ? 'bg-brass-500/20 text-brass-300' : 'text-amber-200/50 hover:text-amber-200/80'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* 曲目表 */}
        <div key={disc+character} className="min-h-0 flex-1 overflow-y-auto">
          {tracks.length === 0 && (
            <div className="p-8 text-center text-[11px] text-amber-200/30">{disc==='story'?'与牌客直接交锋，依次解锁故事上篇、下篇和专属台词。':'这一碟还没有录音'}</div>
          )}
          {tracks.map((t, i) => {
            const active = playing === t.key;
            return (
              <button
                key={t.key}
                type="button"
                data-track={t.key} disabled={muted} aria-pressed={active} onClick={() => play(t)}
                className={`group flex w-full items-center gap-3 border-b border-white/[0.03] px-4 py-2 text-left transition-colors ${
                  active ? 'bg-brass-500/[0.12]' : 'hover:bg-white/[0.035]'
                }`}
              >
                <span
                  className={`w-7 shrink-0 text-right font-mono text-[10px] tabular-nums ${
                    active ? 'text-brass-400' : 'text-amber-200/25'
                  }`}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[8px] ${
                    active ? 'border-brass-500/60 text-brass-300' : 'border-amber-900/40 text-amber-200/40'
                  }`}
                >
                  {active ? '❚❚' : '▶'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[12px] ${active ? 'text-amber-50' : 'text-amber-100/75'}`}>
                    {t.title}
                  </span>
                  <span className="block truncate text-[10px] text-amber-200/55">{t.sub}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-amber-200/55">
                  {t.dur > 0 ? fmt(t.dur) : '--:--'}
                </span>
              </button>
            );
          })}
        </div>

        {/* 播放条 */}
        <div className="shrink-0 border-t border-brass-500/20 bg-black/40 px-4 py-2.5">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[11px] text-amber-100/70">
              {notice || current?.title || '未在播放'}
            </span>
            <span className="shrink-0 text-[10px] text-amber-200/30">
              {tracks.length} 轨 · 共 {fmt(total)}
            </span>
          </div>
          <div className="h-0.5 overflow-hidden rounded-full bg-amber-200/10">
            <div
              className="h-full rounded-full bg-brass-400 transition-[width] duration-100"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
