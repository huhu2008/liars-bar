import { CHARACTERS } from '../data/characters';
import { unlockedPairs } from '../pairs';
import { usePreview } from './usePreview';

/** 双人故事按已解锁数量排列，收起时停止试听。 */
export function PairBook(){
  const {playing,play,stop,muted,notice}=usePreview(true);
  const entries=unlockedPairs().sort((a,b)=>b.chapters.length-a.chapters.length);
  const count=entries.reduce((sum,pair)=>sum+pair.chapters.length,0);
  return <details data-pair-book="" className="my-3 rounded-lg border border-brass-500/30 bg-black/20 p-3 text-xs"
    onToggle={event=>{if(!event.currentTarget.open) stop()}}>
    <summary className="cursor-pointer text-sm text-brass-300">双人往事 · {count} / 45</summary>
    <p className="my-2 leading-relaxed text-amber-100/70">两名牌客互相质疑时揭开一章，依次听到初遇、旧事和揭晓。每日挑战除外。</p>
    {notice && <p role="status">{notice}</p>}
    {entries.map(pair=><div key={pair.id} className="border-t border-brass-500/20 py-2">
      <div className="flex flex-wrap justify-between gap-1 text-brass-300">
        <span>{CHARACTERS.find(c=>c.id===pair.a)!.name} × {CHARACTERS.find(c=>c.id===pair.b)!.name}</span>
        <span>{pair.chapters.length>0 && pair.title} {pair.chapters.length}/3</span>
      </div>
      {pair.chapters.map(chapter=><div className="my-1 rounded bg-black/20 p-2" key={chapter.name}>
        <b>{chapter.name}</b>
        {chapter.lines.map(line=><button key={line.key} type="button" disabled={muted}
          className="block w-full py-2 text-left text-amber-100/85 disabled:opacity-60"
          aria-pressed={playing===line.key} data-pair-voice={line.key} onClick={()=>play(line)}>
          {playing===line.key?'■':'▶'} {line.name} · {line.text}
        </button>)}
      </div>)}
    </div>)}
  </details>;
}
