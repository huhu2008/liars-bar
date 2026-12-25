import {useEffect,useState} from 'react';
import {burdens,cursesFor,gifts,offers,roomNames,type Gift} from '../data/underground';
import {asset} from '../data/assetPath';
import {loadCareer} from '../career';
import {storyFor} from '../journey';
import {clearGameTimeout,setGameTimeout,onGameVisibility} from '../gameClock';
import {useGame} from '../store';
import {useFx} from '../fx';
import {quickMode} from '../tempo';
import './underground.css';

const details:Record<Gift,string>={
 shield:'每桌多一次免罚',swap:'每桌多一次免费换牌',discount:'情报与窥牌便宜 1 枚',
 refresh:'每桌多一次天赋',purse:'每桌开局多 3 枚筹码',clock:'每回合多 5 秒',
};
// 每桌线索围绕一件有用的道具或一条新规则，具体效果始终由引擎判定。
const beats=[
 '酒保推来一杯酒。杯底压着一张通往码头的船票。',
 '船票背面有个暗号。说给码头的船夫听，他就肯做你的生意。',
 '灯灭了。一封写着你名字的密约，从铁门下滑了进来。',
 '守卫伸出两根手指。桌边的铁门重重落锁。',
 '酒桶背后藏着一本赊账簿。翻到最后一页，欠条上的墨迹还没干。',
 '断桥尽头挂着两把钥匙。今晚，两种点数都能打开密室。',
 '老板把酒馆的钥匙搁在筹码上。最后一桌，赌的是这家店。',
];

/** 章回只从已提交的个人进度取内容，不提前展示未解锁的身世或隐藏台词。 */
function TableMemory({stage}:{stage:number}){
 const cast=useGame(s=>s.characters);
 const [career]=useState(loadCareer);
 // 守关桌保留首席视角，其余桌轮换在席的牌客。
 const focus=stage===4||stage===7?1:1+(stage-1)%Math.max(1,cast.length-1);
 const actor=cast[focus];
 if(!actor)return null;
 const story=storyFor(actor.id,career);
 const excerpt=story.chapters.at(-1);
 return <section className="cellar-memory">
  <img src={asset('chars/'+actor.id+'-bust.webp')} alt=""/>
  <div><h3>{actor.name}<small>{excerpt?'旧事':'初遇'}</small></h3>
   <p>{excerpt??'和这位牌客交锋一次，结算后便能听到过去的故事。'}</p>
  </div>
 </section>;
}

/** 地下桌手册里的线索、限制与旧事，先让玩家看清规则和可用操作。 */
export function UndergroundNotes({stage}:{stage:number}){
 const run=useGame(s=>s.matchConfig.run);
 if(!run)return null;
 return <>
  <section className="cellar-note">
   <h3>第 {stage} 桌 · {roomNames[stage-1]}</h3>
   <p>{beats[stage-1]}</p>
   {stage===1&&<p>第二桌可逛黑市，第三桌可接密约。</p>}
   {stage===2&&<p>黑市已开。下桌有人会给你递密约。</p>}
   {stage===3&&<p>秘密契约已送达，只有你能看见。</p>}
   {stage===4&&<p>守卫比其他对手多带了 4 枚筹码。</p>}
   {stage===7&&<p>老板额外拥有一次天赋和一次免罚。</p>}
   {run.perks.length>0&&<p>随身奖励 · {run.perks.map(k=>gifts[k]).join('、')}</p>}
   {stage>=3&&<p>本桌限制 · {cursesFor(stage).map(k=>burdens[k]).join('、')}</p>}
  </section>
  <TableMemory stage={stage}/>
 </>;
}

/** 首席登场。入场时不接管视角、不暂停对局，已有出牌的续局和普通轮次都不重播。 */
export function GateEntrance({stage}:{stage:number}){
 const guest=useGame(s=>s.characters[1]);
 const table=useGame(s=>s.matchId);
 const fx=useFx();
 const [paused,setPaused]=useState(false);
 const [show,setShow]=useState(()=>{
  // 只保存最近一次开场座次，刷新同局且尚未出牌时不能再次登场。
  try{if(sessionStorage.getItem('liars-bar:gate')===table)return false}catch{/* 隐私模式仍可正常对战。 */}
  const {game}=useGame.getState();
  return (stage===4||stage===7)&&game.round===1&&game.phase==='turn'&&!game.pendingPlay&&
   game.night?.turns===0&&!game.night.serial&&!game.night.seats[0]!.used.length;
 });
 useEffect(()=>{
  if(!show)return;
  try{sessionStorage.setItem('liars-bar:gate',table)}catch{/* 不允许存储时沿用当前组件状态。 */}
  const stop=onGameVisibility(setPaused);
  const timer=setGameTimeout(()=>setShow(false),quickMode()?1350:3000);
  return ()=>{stop();clearGameTimeout(timer)};
 },[show,table]);
 if(!show||!guest)return null;
 const boss=stage===7;
 return <div className="cellar-gate" data-guardian={boss?'boss':'elite'} role="status"
  data-motion={fx===1?'full':'still'} data-paused={paused}>
  <div aria-hidden="true" className="cellar-strike"><i/><i/></div>
  <img alt="" src={asset('chars/'+guest.id+'-bust.webp')}/>
  <div className="cellar-sign">
   <small>{boss?'终局 · 酒馆老板':'第四桌 · 铁门守卫'}</small>
   <strong>{guest.name}</strong>
   <span>{boss?'多一次天赋和一次免罚':'额外携带 4 枚筹码'}</span>
  </div>
 </div>;
}

/** 牌桌左上角显示当前进度，详情留给现有规则面板。旧版自由抽取的对局保留原进度入口。 */
export function UndergroundStatus(){
 const run=useGame(s=>s.matchConfig.run);
 const campaign=useGame(s=>!!s.game.night?.journey);
 if(!run)return null;
 if(campaign)return <span className="cellar-place" title={roomNames[run.stage-1]}>{run.stage}/7<span> · {roomNames[run.stage-1]}</span></span>;
 return <details className="relative text-[11px] text-brass-300">
  <summary className="cursor-pointer whitespace-nowrap">地下 {run.stage}/7 · {roomNames[run.stage-1]}</summary>
  <div className="absolute left-0 top-full z-30 mt-2 w-52 rounded-lg border border-brass-500/40 bg-[#170e09] p-3 leading-relaxed shadow-xl">
   <b>{run.stage===4?'首席精英多 4 枚筹码':run.stage===7?'首席老板多一次天赋与免罚':'赢下这桌，挑选一件奖励'}</b>
   <p>持有 · {run.perks.map(k=>gifts[k]).join('、')||'空手入场'}</p>
   <p className="text-orange-300">限制 · {cursesFor(run.stage).map(k=>burdens[k]).join('、')||'暂无'}</p>
  </div>
 </details>;
}

/** 奖励与晋级合并为一次操作，禁止多次领取。 */
export function UndergroundResult(){
 const run=useGame(s=>s.matchConfig.run);
 const game=useGame(s=>s.game);
 const take=useGame(s=>s.takeGift);
 const restart=useGame(s=>s.restart);
 const leave=useGame(s=>s.backToSelect);
 if(!run)return null;
 const won=game.winnerSeat===0;
 if(!won||run.stage===7)return <div className="space-y-2 text-center">
  <b className="text-brass-300">{won?'七桌通关 · 酒馆易主':'止步第 '+run.stage+' 桌 · 本次赌局结束'}</b>
  {won&&<p className="text-xs text-amber-100/75">老板把钥匙推到你面前，替自己倒了最后一杯。</p>}
  <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" onClick={leave}>离开地窖</button><button className="btn-brass" onClick={restart}>重新闯关</button></div>
 </div>;
 const next=run.stage+1;
 return <section aria-label="地下赌局奖励" className="rounded-lg border border-brass-500/30 bg-black/30 p-3 text-center">
  <h3 className="font-bold text-brass-300">带走一件奖励 · 前往第 {next} 桌</h3>
  <p className="my-2 text-xs text-amber-100/75">{roomNames[next-1]} · 保留 {game.night?.seats[0]?.chips} 枚筹码</p>
  {game.night?.journey&&<p className="cellar-forecast">{beats[next-1]}</p>}
  {next%2===1&&<p className="mb-2 text-xs text-orange-300">新增限制 · {next===3?'行动时间缩短 5 秒':next===5?'黑市涨价 1 枚':'空枪额外加 1 发'}</p>}
  <div className="grid grid-cols-3 gap-1.5">{offers(game.seed,run.stage).map(k=>
   <button key={k} className="rounded-lg border border-brass-400/50 bg-brass-500/10 px-1 py-3 text-xs hover:bg-brass-500/25" onClick={()=>take(k)}>
    <strong className="text-brass-300">{gifts[k]}</strong><span className="mt-1 block text-amber-100/70">{details[k]}</span>
   </button>)}</div>
 </section>;
}
