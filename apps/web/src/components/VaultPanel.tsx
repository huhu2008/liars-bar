import {useState} from 'react';
import {items,ledger,rewards,equipReward,nights,type Night} from '../vault';
import {encounterCue} from '../data/narrator';
import {BackupPanel} from './BackupPanel';

/** 战绩与外观取同一份账本。只展示已经遇见的奇遇名称和旁白。 */
export function VaultPanel(){
 const [data,set]=useState(ledger);
 const {today,weekly,honors,wins}=rewards(data);
 const recent=data.games.slice(-20);
 const [track,play]=useState('');
 const current=encounterCue(track);
 /** 重新读取已通过资格校验的穿戴结果。 */
 function wear(value:string,title=false){equipReward(value,title);set(ledger())}
 return <section className="space-y-3 text-sm text-amber-100/85">
  <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-amber-300">{data.title||'酒馆常客'} · {wins} 胜 / {data.games.length} 局</b><BackupPanel/></div>
  <p>今日识破 {Math.min(today,1)}/1　·　本周获胜 {Math.min(weekly,3)}/3</p>
  <div className="rounded-lg bg-black/30 p-3">近期胜负 · 从左到右
   <div className="mt-2 flex h-9 items-end gap-1">{recent.length===0?'打完第一桌后记录战绩':recent.map(g=><span key={g.id} title={g.day+' · 识破 '+g.correct+' · 骗过 '+g.bluffs} className={'flex-1 rounded-sm text-center text-[10px] '+(g.won?'h-8 bg-amber-600/60':'h-4 bg-stone-600')}>{g.won?'胜':'负'}</span>)}</div>
  </div>
  <div className="grid gap-2 sm:grid-cols-2">{honors.map(h=><div className="rounded-lg border border-amber-800/50 p-2" key={h.name}>
   <div className="flex flex-wrap justify-between gap-1"><button className="btn-ghost" disabled={!h.done} onClick={()=>wear(h.name,true)}>{h.done?(data.title===h.name?'卸下 · ':'佩戴 · ')+h.name:h.item?'尚未解锁':'隐藏荣誉'}</button>
   {h.item&&<button className="btn-ghost" disabled={!h.done} onClick={()=>wear(h.item!)}>{data.wear.includes(h.item)?'卸下 · ':''}{items[h.item]}</button>}</div>
   <small>{h.hint}</small>
  </div>)}</div>
  <p>奇遇收藏 · {data.seen.length}/{Object.keys(nights).length}</p>
  <div className="grid grid-cols-3 gap-1">{(Object.keys(nights) as Night[]).map(n=><button className="btn-ghost" key={n} disabled={!data.seen.includes(n)} onClick={()=>play(n)}>{data.seen.includes(n)?nights[n]:'未遇见'}</button>)}</div>
  {current&&<p role="status" className="text-xs text-amber-200/80">{current.text}</p>}
  {current?.audio&&<audio key={track} aria-label="奇遇回听" className="w-full" controls autoPlay src={current.audio}/>}
 </section>
}
