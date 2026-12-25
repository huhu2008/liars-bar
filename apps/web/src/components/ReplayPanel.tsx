import { useEffect, useMemo, useState } from 'react';
import { findCharacter } from '../data/characters';
import { loadClips, saveRound, removeClip, loadReplays, replayFrames, type Replay } from '../replay';
import './ReplayPanel.css';

const portraits = import.meta.glob('../assets/roster/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const acts = { taunt:'挑衅', silent:'沉默', calm:'镇定', plead:'示弱' };

/** 切换场次卸载旧播放器，连同正在运行的计时器一起清理。 */
export function ReplayPanel() {
  const [recent] = useState(loadReplays);
  const [clips,setClips] = useState(loadClips);
  const [favorites,setFavorites] = useState(!recent.length);
  const [error,setError]=useState('');
  const list=favorites?clips:recent;
  const [selected,setSelected] = useState(0);
  if (!recent.length && !clips.length) return <p className="p-4 text-center">暂无录像。完成对局后，这里会保留最近 10 局的公开事件。</p>;
  /** 切换资料源时重置播放游标，避免沿用另一组录像的序号。 */
  function switchList(next:boolean) {
    setSelected(0);
    setFavorites(next);
    setError('');
  }
  /** 保存失败时保留正在观看的片段。 */
  function change(round:number) {
    const row=list[selected];
    const next=favorites?removeClip(row.id):saveRound(row,round);
    if(!next) { setError('无法保存更改，请检查浏览器存储空间。'); return; }
    setError('');
    setClips(next);
    if(favorites) {
      setSelected(0);
      if(!next.length) setFavorites(false);
    }
  }
  return <div className="table-film">
    <div className="mb-2 grid grid-cols-2 gap-1">
      <button aria-pressed={!favorites} disabled={!recent.length} onClick={()=>switchList(false)}>最近对局</button>
      <button aria-pressed={favorites} disabled={!clips.length} onClick={()=>switchList(true)}>收藏片段（{clips.length}）</button>
    </div>
    <label className="flex items-center gap-2">{favorites?"收藏片段":"最近 10 局"}
      <select aria-label="回放场次" value={selected} onChange={e => setSelected(Number(e.target.value))} className="min-w-0 flex-1">
        {list.map((row,i) => <option key={row.id} value={i}>
          {i+1} · {new Date(row.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · {findCharacter(row.heroes[0]).name} · {favorites?'第 ':''}{row.steps.at(-1)?.round} 轮
        </option>)}
      </select>
    </label>
    <Player key={String(favorites)+list[selected].id} replay={list[selected]} clips={clips} favorites={favorites} change={change} />
    {error && <div role="alert">{error}</div>}
  </div>;
}

/** 独立播放时钟。逐手只定位出牌，不跳过自动播放中的质疑、翻牌和退场。 */
function Player({ replay, clips, favorites, change }: { replay: Replay; clips: Replay[]; favorites:boolean; change:(round:number)=>void }) {
  const frames = useMemo(() => replayFrames(replay), [replay]);
  const [index, setIndex] = useState(0);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const frame = frames[index], last = frames.length - 1;
  useEffect(() => {
    if (!playing) return;
    if (index === last) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setIndex(index+1), 1500/speed);
    return () => window.clearTimeout(timer);
  }, [index,playing,speed,last]);

  /** 手动定位后锁定当前帧，避免用户还没看清就自动前进。 */
  function seek(i: number) { setPlaying(false); setIndex(i); }
  /** 片尾继续播放时从头开始。 */
  function toggle() { if (index === last) setIndex(0); setPlaying(!playing); }
  const saved=clips.find(item=>item.id===replay.id+'#'+frame.round);
  const complete=saved && saved.steps.length>=frames.filter(item=>item.round===frame.round).length;
  const prev = frames.slice(0,index).map(item => item.kind).lastIndexOf('play');
  const next = frames.findIndex((item,i) => i > index && item.kind === 'play');
  const challenge = frames.findIndex((item,i) => i > index && item.kind === 'challenge');
  const reversal = frames.findIndex((item,i) => i > index && item.reversal);
  // 两人相对，三人左右，四人围桌。本人始终在下方。
  const positions = replay.heroes.length === 2 ? ['south','north'] : ['south','west',replay.heroes.length === 3 ? 'east' : 'north','east'];
  return <>
    <div className="mt-1 flex justify-end gap-1">
      {favorites ? <>
        {confirmDelete && <button onClick={()=>setConfirmDelete(false)}>取消</button>}
        <button onClick={()=>{setPlaying(false);if(confirmDelete) change(frame.round);else setConfirmDelete(true);}}>{confirmDelete?'确认删除':'删除片段'}</button>
      </> : <button disabled={!!complete} onClick={()=>change(frame.round)}>{complete?'本轮已收藏':saved?'更新本轮':'收藏本轮'}</button>}
    </div>
    <div className="film-felt">
      {replay.heroes.map((id,i) => {
        const hero = findCharacter(id);
        return <div key={i} className={'film-seat '+positions[i]} data-active={frame.seat===i} data-out={frame.counts[i]<0}>
          <img alt={hero.name} src={portraits['../assets/roster/'+hero.species+'.webp']} />
          <span>{i===0 ? '我' : hero.glyph} · {frame.counts[i]<0 ? '出局' : frame.counts[i]+' 张'}</span>
        </div>;
      })}
      <div className="text-center text-amber-200">
        第 {frame.round} 轮 · {frame.target}
        <div className="mt-1 flex h-9 justify-center gap-1">
          {frame.cards.map((face,i) => <b key={i} aria-label={face || '牌背'}>{face==='JOKER' ? '王' : face}</b>)}
        </div>
      </div>
    </div>
    <p className="min-h-9 text-center leading-5">{frame.act && '【'+acts[frame.act]+'】'}{frame.text}{frame.reversal && ' · 质疑翻盘'}</p>
    <label className="flex items-center gap-3"><input type="range" className="h-7 min-w-0 flex-1 accent-amber-500" aria-label="回放进度" min={0} max={last} value={index} onChange={e => seek(Number(e.target.value))} />{index+1} / {frames.length}</label>
    <div className="grid grid-cols-4 gap-1">
      <button disabled={prev<0} onClick={() => seek(prev)}>上一手</button>
      <button className="text-amber-300" onClick={toggle}>{playing ? '暂停' : index===last ? '重播' : '播放'}</button>
      <button disabled={next<0} onClick={() => seek(next)}>下一手</button>
      <select aria-label="回放速度" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {[0.5,1,1.5,2,4].map(n => <option key={n} value={n}>{n}×</option>)}
      </select>
    </div>
    <div className="mt-1 grid grid-cols-2 gap-1">
      <button disabled={challenge<0} onClick={() => seek(challenge)}>下次质疑</button>
      <button disabled={reversal<0} onClick={() => seek(reversal)}>下次质疑翻盘</button>
    </div>
  </>;
}
