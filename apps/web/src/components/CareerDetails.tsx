import { bond,heirlooms } from '../bonds';
import { usePreview } from './usePreview';
import { extraVoices } from '../data/extraVoice';
import { asset } from '../data/assetPath';
import { StorySeal } from './StorySeal';
import { storyFor } from '../journey';
import { CHARACTERS } from '../data/characters';
import { type Career, toggleSkin, toggleOutfit } from '../career';
import { doubtAdjustment, newEncounter, SKINS, SKIN_IDS, TITLES } from '../progress';

const portraits = import.meta.glob('../assets/roster/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

/** 标出当前称号和下一级所需声望，最高等级保留完整进度。 */
export function TitleStrip({points}:{points:number}) {
  const next = TITLES.find(([threshold])=>threshold>points);
  const [start,title] = [...TITLES].reverse().find(([threshold])=>threshold<=points)!;
  return <div className="mx-3 rounded-lg border border-brass-500/20 bg-black/25 px-3 py-2 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <b className="text-brass-300">{title} · {points} 声望</b>
      <span className="text-amber-100/60">{next ? '距「'+next[1]+'」还差 '+(next[0]-points) : '最高称号'}</span>
    </div>
    <div className="mt-1.5 h-1 overflow-hidden rounded bg-amber-950"><div className="h-full bg-brass-400" style={{width:next ? (points-start)/(next[0]-start)*100+'%' : '100%'}} /></div>
  </div>;
}

/** 将可用的物品、等级要求及当前外观放在同一行，原装可随时恢复。 */
export function Collection({data,update}:{data:Career;update:(next:Career)=>void}) {
  return <>
    <p className="mb-2 leading-relaxed text-amber-100/70">获胜 +15 · 识破一次 +4 · 诈唬成功一次 +3 · 同一手至少两张假牌过关，单局额外 +5。</p>
    {SKIN_IDS.map(id=>{
      const skin=SKINS[id], wearing=data.equipped.includes(id), locked=data.renown<skin.need;
      return <div key={id} className="flex items-center gap-2 border-b border-brass-500/20 py-2.5">
        <span aria-hidden className="grid h-10 w-9 shrink-0 place-items-center rounded border border-brass-400/60 font-display text-lg text-amber-50 shadow-inner" style={{background:'linear-gradient(145deg,'+skin.color+',#120a08)'}}>
          {{back:'诈',dice:'⚄',cup:'♜',cloth:'❖'}[id]}
        </span>
        <div className="mr-auto"><strong className="text-sm text-brass-300">{skin.name}</strong>
          <p className="mt-1 text-amber-100/65">{skin.category} · {wearing?'已装备':skin.need+' 声望'}</p>
        </div>
        <button type="button" className="btn-ghost min-h-10 shrink-0 !px-2 !text-xs" disabled={locked} aria-pressed={wearing}
          aria-label={skin.name+(wearing?'恢复原装':'装备')} onClick={()=>update(toggleSkin(id))}>
          {locked?'差 '+(skin.need-data.renown):wearing?'恢复原装':'装备'}
        </button>
      </div>;
    })}
    <h3 className="mt-4 text-sm text-brass-300">牌客信物 · 与本人交锋 4 次解锁</h3>
    {CHARACTERS.map(hero=>{
      const {total}=bond(data.rivals[hero.id]);
      const equipped=data.outfits.includes(hero.id);
      const name=heirlooms[hero.id];
      return <div key={hero.id} className="flex items-center gap-2 border-b border-brass-500/20 py-2">
        <img src={portraits['../assets/roster/'+hero.species+'.webp']} alt="" className="h-12 w-10 rounded object-cover object-top"/>
        <div className="mr-auto"><strong className="text-sm text-brass-300">{name}</strong>
          <p className="text-amber-100/65">{hero.name} · {Math.min(total,4)}/4</p></div>
        <button type="button" className="btn-ghost min-h-10 shrink-0 !px-2 !text-xs"
          data-outfit={hero.id} aria-label={name+(equipped?'卸下':'装备')} disabled={total<4} aria-pressed={equipped}
          onClick={()=>update(toggleOutfit(hero.id))}>{total<4?'未解锁':equipped?'卸下':'装备'}</button>
      </div>;
    })}
    <p className="mt-3 text-amber-100/60">选择后下次入座生效。外观不改变牌值或胜负。</p>
  </>;
}

/** 玩家点下碰杯后，杯口相碰一次。减少动态效果时只显示碰杯后的静态图案。 */
function Cheers(){
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return <svg width="48" height="30" viewBox="0 0 48 30" className="inline-block align-middle" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    {[1,-1].map(side=><g key={side} transform={side===1?'':'translate(48 0) scale(-1 1)'}>
      <g transform="rotate(22 13 24)">
        {!still && <animateTransform attributeName="transform" type="rotate" dur=".72s" fill="freeze"
          keyTimes="0;.41;.56;1" values="-10 13 24;22 13 24;22 13 24;4 13 24"/>}
        <path d="M7 7h12v17H7zM7 11H4q-3 0-3 3v3q0 3 3 3h3M8 10h10M8 21h10"/>
        <path d="M10 13v5m5-5v5" opacity=".6"/>
      </g>
    </g>)}
    <path d="M24 1v4m-6-2 2 3m10-3-2 3">
      {!still && <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.4;.55;1" dur=".72s" fill="freeze"/>}
    </path>
  </svg>;
}

/** 按交锋次数排序，只显示两人直接参与的公开结果。 */
export function Rivals({data}:{data:Career}) {
  const {playing, play, notice, muted} = usePreview(true);

  /** 只有已解锁的原文会请求试听按钮。上、下篇由旁白讲述，隐藏句由角色本人说。 */
  function listen(hero:string, name:string, kind:string, label:string) {
    const track = extraVoices.find(row => row.hero===hero && row.kind===kind);
    if (!track) return null;
    const active = track.id===playing;
    return <button type="button" disabled={muted} aria-pressed={active}
      aria-label={(active?'停止':'播放')+name+label} data-story-audio={track.id}
      className="mr-1 inline-flex min-h-8 items-center gap-1 rounded border border-brass-400/30 px-2 text-brass-300 hover:bg-brass-500/15 disabled:opacity-50"
      onClick={()=>play({key:track.id,src:asset('vo-qwen/'+track.id+'.mp3')})}>
      <span aria-hidden>{active?'■':'▶'}</span>{active?'停止':label}
    </button>;
  }

  const rivals=CHARACTERS.map(hero=>{
    const row=data.rivals[hero.id] ?? newEncounter();
    return {hero,row,total:row.exposed+row.caught+row.misread+row.trusted};
  }).sort((a,b)=>b.total-a.total);
  return <>
    <p className="mb-1 leading-relaxed text-amber-100/70">亲自参与质疑，交锋 1、2、3 次依次解锁上篇、下篇、专属台词。第 4 次解锁收藏外观，第 7 次解锁尾声和碰杯。对方会根据抓到你或误判的经历，调整对你的信任。每日挑战独立。</p>
    {notice && <p role="status" className="text-brass-300">{notice}</p>}
    {rivals.map(({hero,row,total})=>{
      const relation=bond(row);
      const ending=relation.stage===4 ? extraVoices.find(v=>v.hero===hero.id && v.kind==='epilogue') : null;
      const toast=relation.stage===4 ? extraVoices.find(v=>v.hero===hero.id && v.kind==='toast') : null;
      const {chapters,line,next}=storyFor(hero.id,data);
      const bias=doubtAdjustment(row);
      return <article key={hero.id} className="flex items-center gap-2 border-b border-brass-500/20 py-2">
        <img src={portraits['../assets/roster/'+hero.species+'.webp']} alt="" className="h-12 w-10 rounded object-cover object-top"/>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap justify-between gap-1 text-brass-300"><b>{hero.name}</b>
            <span data-bond={hero.id}>{relation.label} · {total} 次交锋</span></div>
          {relation.next && <p className="text-amber-100/65">再交锋 {relation.remaining} 次成为{relation.next}</p>}
          <StorySeal id={hero.id} total={total}/>
          {chapters.map((chapter,num)=><p key={num} className="mt-1 text-amber-100/75">{listen(hero.id,hero.name,num?'story2':'story1',num?'下篇':'上篇')}{chapter}</p>)}
          <p className="text-brass-300">{line ? <>{listen(hero.id,hero.name,'hidden','专属台词')}「{line}」</> : next}</p>
          {ending && toast && <div className="mt-1 rounded border border-brass-500/30 bg-amber-800/10 p-2 text-amber-100/90">
            <p>{listen(hero.id,hero.name,'epilogue','尾声')}{ending.text}</p>
            <p className="mt-1 text-brass-300">{listen(hero.id,hero.name,'toast','碰个杯')}{playing===toast.id?<><Cheers/>「{toast.text}」</>:'举杯，听听老朋友的祝酒词。'}</p>
          </div>}
          {total>0 && <div className="mt-1 leading-relaxed text-amber-100/75">
            <p>你识破 {row.exposed} 次 · 你误判 {row.misread} 次</p>
            <p>对方识破 {row.caught} 次 · 误判 {row.trusted} 次</p>
            <p className="text-amber-200">{bias>0?'对你更加警惕':bias<0?'更愿意相信你':'保持原有判断'}</p>
          </div>}
        </div>
      </article>;
    })}
  </>;
}
