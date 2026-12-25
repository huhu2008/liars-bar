import {useState} from 'react';
import {CHARACTERS} from '../data/characters';
import {dailyTable,LEVELS,localDay,normalizeConfig,type MatchConfig} from '../data/matchSetup';
import {emptyIncrement,localWeek,specialRecord,turnLimit} from '../data/modes';
import {useGame} from '../store';
import {ModalDialog} from './ModalDialog';
import {CONTRACT_IDS,CONTRACTS,CONTRACT_HINTS} from '../data/matchSetup';

type Props={daily:boolean;underground?:boolean;human:string;count:number;config:MatchConfig;
  onApply:(count:number,config:MatchConfig)=>void;onClose:()=>void};

/** 所有选项共用按下状态和焦点反馈。 */
function choice(active:boolean){
 return 'rounded-lg border px-2 py-2.5 text-sm transition-colors disabled:opacity-40 '+(active?'border-brass-400 bg-brass-500/20 text-brass-300':'border-amber-800/50 bg-black/25 text-amber-100/80 hover:border-amber-400/70');
}

/** 三个入口各自只呈现本桌需要的设置，关闭不会覆盖草稿之外的存档。 */
export function MatchSetup({daily,underground,human,count,config,onApply,onClose}:Props){
 const [total,setTotal]=useState(count);
 const [level,setLevel]=useState(config.mode==='underground'?'standard':config.difficulty);
 const [ids,setIds]=useState(config.mode==='underground'?[]:config.opponents);
 const [seconds,setSeconds]=useState<10|20|30>(config.seconds??30);
 const [risk,setRisk]=useState(!!config.highRisk);
 const [day,setDay]=useState(localDay);
 const [contract,setContract]=useState(config.contract);
 const [week,setWeek]=useState(localWeek);
 const weekly:MatchConfig={mode:'weekly',difficulty:'standard',opponents:[],week};
 const label=daily?'酒馆悬赏':underground?'地下酒馆':'牌桌设置';
 const challenge=dailyTable(day);
 const choose=useGame(s=>s.chooseCharacter);
 /** 跨日时先更新预览，下一次点击才进入新的挑战。 */
 function today(){
  if(day!==localDay()){setDay(localDay());return}
  choose(challenge.characters[0]!.id,4,challenge.config);
 }
 /** 周规则在入桌时锁定，跨周续局也不会改变。 */
 function thisWeek(){
  if(week!==localWeek()){setWeek(localWeek());return}
  choose(human,4,{...weekly,opponents:[]});
 }
 /** 仅启动常规桌，不沿用之前地下桌的技能或奖励。 */
 function apply(){
  onApply(total,normalizeConfig({difficulty:level,opponents:ids,seconds,highRisk:risk,contract},human,total));
 }
 return <ModalDialog label={label} onClose={onClose} className="flex items-center justify-center bg-black/75 p-3">
  <section className="max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-xl border border-brass-500/50 bg-[#20160f] p-4 text-amber-100 shadow-2xl sm:p-6">
   <header className="mb-4 flex items-center justify-between">
    <h2 className="font-display text-xl tracking-widest text-brass-300">{label}</h2>
    <button type="button" className="px-2 py-1 text-sm text-amber-100/70" onClick={onClose}>关闭</button>
   </header>
   {daily?<div className="space-y-5 text-sm">
    <section><b className="text-brass-300">今日挑战 · {day}</b>
     <p className="my-2 leading-6">以{challenge.characters[0]!.name}入座，对阵{challenge.characters.slice(1).map(c=>c.name).join('、')}。今日牌序固定，记录首局和最佳成绩。</p>
     <button className="btn-brass w-full" onClick={today}>开始今日挑战</button></section>
    <section className="border-t border-brass-500/25 pt-4"><b className="text-brass-300">本周悬赏 · 最佳 {specialRecord('weekly').best} 连胜</b>
     <p className="my-2">四人桌 · 限时 {turnLimit(weekly,30000)/1000} 秒 · 空枪加 {emptyIncrement(weekly)} 发</p>
     <button className="btn-ghost w-full" onClick={thisWeek}>挑战本周牌桌</button></section>
    <section className="border-t border-brass-500/25 pt-4"><b className="text-brass-300">随桌委托 · 可选一项</b>
     <div className="my-2 grid grid-cols-2 gap-2">{CONTRACT_IDS.map(id=><button key={id} className={choice(contract===id)} aria-pressed={contract===id} onClick={()=>setContract(id)}>{CONTRACTS[id]}</button>)}
      <button className={choice(!contract)} onClick={()=>setContract(undefined)}>不接委托</button></div>
     <p className="mb-3 text-xs text-amber-100/70">{contract?CONTRACT_HINTS[contract]:'委托随下一局骗子牌桌结算。'}</p>
     <button className="btn-ghost w-full" onClick={apply}>回到骗子牌桌</button></section>
   </div>:underground?<div className="text-sm leading-7">
    <p>带着五枚筹码闯过七桌。赢一桌，挑一件奖励。输一桌，从头再来。</p>
    <ol className="my-4 space-y-3 border-l border-brass-500/40 pl-4">
     <li><b className="text-brass-300">Ⅰ　地窖入口</b><br/>用酒换掉两张牌，其中一张会公开。</li>
     <li><b className="text-brass-300">Ⅱ　黑市开张</b><br/>交易情报，当心赌客说谎。</li>
     <li><b className="text-brass-300">Ⅲ　秘密契约</b><br/>完成密约，赢取筹码。每两桌增加一条限制。</li>
     <li><b className="text-brass-300">Ⅳ　精英守卫　·　Ⅶ　酒馆老板</b></li>
    </ol>
    <button className="btn-brass w-full" onClick={()=>choose(human,4,{mode:'underground',difficulty:'easy',opponents:[]})}>进入地窖 · 第一桌</button>
   </div>:<div className="space-y-4 text-sm">
    <fieldset><legend className="mb-2">桌上人数</legend><div className="grid grid-cols-3 gap-2">
     {[2,3,4].map(n=><button key={n} className={choice(total===n)} aria-pressed={total===n} onClick={()=>{setTotal(n);setIds(ids.slice(0,n-1))}}>{n} 人</button>)}</div></fieldset>
    <fieldset><legend className="mb-2">难度</legend><div className="grid grid-cols-3 gap-2">
     {(Object.keys(LEVELS) as MatchConfig['difficulty'][]).map(k=><button key={k} className={choice(level===k)} aria-pressed={level===k} onClick={()=>setLevel(k)}>{LEVELS[k]}</button>)}</div></fieldset>
    <fieldset><legend className="mb-2">每次行动</legend><div className="grid grid-cols-3 gap-2">
     {([10,20,30] as const).map(t=><button key={t} className={choice(seconds===t)} aria-pressed={seconds===t} onClick={()=>setSeconds(t)}>{t} 秒</button>)}</div></fieldset>
    <label className="flex items-center gap-2"><input type="checkbox" checked={risk} onChange={e=>setRisk(e.target.checked)}/>高风险 · 空枪后加两发</label>
    <details><summary className="cursor-pointer text-brass-300">自选对手 · {ids.length?ids.length+' 人已选':'随机入座'}</summary>
     <div className="mt-2 grid grid-cols-2 gap-2">{CHARACTERS.filter(c=>c.id!==human).map(c=>{
      const picked=ids.includes(c.id);
      return <button key={c.id} className={choice(picked)} aria-pressed={picked} disabled={!picked&&ids.length>=total-1} onClick={()=>setIds(picked?ids.filter(i=>i!==c.id):[...ids,c.id])}>{c.name}</button>;
     })}<button className={choice(!ids.length)} onClick={()=>setIds([])}>全部随机</button></div></details>
    <button className="btn-brass w-full" onClick={apply}>确定设置</button>
   </div>}
  </section>
 </ModalDialog>;
}
