import {useEffect,useRef,useState} from 'react';
import {burdens,gifts,type Gift,roomNames} from '../data/underground';
import {voice} from '../audio/voice';
import {pickLineCue,type Species} from '../data/characters';
import {asset,cardFaceAsset} from '../data/assetPath';
import {gameNow,type GameTimer} from '../gameClock';
import {ModalDialog} from './ModalDialog';
import './encounter.css';
import {GateEntrance,UndergroundNotes} from './Underground';
import type {PlayerView} from '@liars/engine';
import {discover,encounter,nights} from '../vault';
import {useGame} from '../store';
import {effectContext} from '../audio/sfx';
import {setGameTimeout,clearGameTimeout} from '../gameClock';
import {useFx} from '../fx';

/** 钟声按游戏时钟逐次敲响，切后台和离桌时不堆积。 */
function chime(){
 const ctx=effectContext();
 if(!ctx)return;
 const t=ctx.currentTime;
 for(const hz of [294,588,882]){
  const tone=ctx.createOscillator(),gain=ctx.createGain();
  tone.frequency.value=hz;
  gain.gain.setValueAtTime(.033*useGame.getState().volume*294/hz,t);
  gain.gain.exponentialRampToValueAtTime(.00001,t+.9);
  tone.connect(gain).connect(ctx.destination);tone.start();tone.stop(t+.95);
 }
}
/** 以本轮开始前已公开的退场记录确定名单，翻牌过程中不切换遭遇。 */
function LegacyEncounter({view}:{view:PlayerView}){
 const id=useGame(s=>s.matchId);
 const out=new Set(view.log.filter(e=>e.kind==='eliminate'&&e.round<view.round).map(e=>e.seat));
 const live=view.seats.filter(s=>!out.has(s.seat));
 const guests=live.filter(s=>s.seat!==0);
 const event=encounter(id,view.round,live.length);
 const [guess,pick]=useState('');
 const [count,tick]=useState(0);
 const fx=useFx();
 const guest=guests[(view.round+id.length)%guests.length];
 useEffect(()=>{
  discover(event);
  // 同一画布直接再战时，上桌的灯光和举杯信号也要同时清掉。
  useGame.setState({theaterEvent:event==='storm'?'blackout':null,toastNight:event==='drink'||event==='last'});
  const timers=event==='bell'?Array.from({length:12},(_,i)=>setGameTimeout(()=>{tick(i+1);if(fx)chime()},i*550)):[];
  return ()=>{
   timers.forEach(clearGameTimeout);
   const s=useGame.getState();
   if(s.matchId===id&&s.matchConfig.mode==='encounters')useGame.setState({toastNight:false,theaterEvent:null});
  };
 },[event,id,fx]);
 if(view.phase!=='turn')return null;
 return <div className="theater-story">
  <div className="theater-event" data-night={event}><b>{nights[event]}</b>
   {event==='storm'&&'只剩窗外微光'}
   {event==='drink'&&'这一杯，酒保请客'}
   {event==='last'&&'敬最后的两位牌客'}
   {event==='bell'&&'午夜 · '+count+' / 12'}
   {event==='debt'&&'识破 '+guests[0]?.name+' 的诈唬'}
   {event==='stranger'&&guest&&(guess?<span>{guess===guest.name?'猜中了':'赌客是'} · {guest.name}</span>:<details className="pointer-events-auto"><summary className="cursor-pointer">线索 · 名中有「{guest.name.slice(-1)}」</summary>
   {guests.map(g=><button className="block p-2" key={g.seat} onClick={()=>pick(g.name)}>{g.name}</button>)}</details>)}
  </div>
 </div>
}

type Night=NonNullable<PlayerView['night']>;
type Action=Night['actions'][number];
type Page='rule'|'market'|'contract';
type Choice=Action|'allIn';

const talents:Record<Species,[string,string]>={
 fox:['狡诈伪装','选一种神态迷惑下家，下一手出牌时生效。'],
 raven:['洞察之眼','偷看上一手随机一张暗牌，只有你能看见。'],
 boar:['强势威压','将下一位牌客的思考时间压至最多 8 秒。'],
 cat:['偷天换日','选一张手牌，与牌堆中的一张牌暗中交换。'],
 mage:['命运扭转','重抽本轮目标点数，全桌都按新点数出牌。'],
 rogue:['孤注一掷','立即质疑上一手。无论谁输，本次实弹数翻倍，最多 6 发。'],
};
const names:Record<Choice,string>={
 nervous:'假装紧张',confident:'故作自信',talent:'使用天赋',allIn:'加倍质疑',
 drink:'喝酒换两张',intel:'买情报',swap:'暗换一张',peek:'偷看一张',raise:'秘密加注',devil:'恶魔牌',
};
const contracts={catch:'成功识破一次诈唬',bluff:'成功骗过下家一次',triple:'一次打出三张牌'};

/** 所有情报取自当前座位视图，暴雨中不从列表反推出他人剩余手牌。 */
function eventText(view:PlayerView,n:Night){
 switch(n.event){
  case 'death':return '大小王不再万能，打出即算假牌。';
  case 'twin':return `${view.targetRank} 和 ${n.secondRank} 都算真牌。`;
  case 'greed':return '每手至少出两张，只剩一张时除外。';
  case 'blood':return '骗过下家赚 2 筹码，被揭穿扣 2 筹码。';
  case 'storm':return '对手手牌数和出牌记录隐藏，靠记忆判断。';
  case 'debt':return `识破${view.seats[n.rival]?.name??'宿敌'}，赢取一次免罚。`;
  case 'stranger':return '向神秘赌客打听上手真假，四次里约有一次是假消息。';
  case 'last':return n.raised?'你已暗注。双方都加注时本轮实弹数翻倍，最多 6 发。':'双方都暗注才会加倍。直接出牌或质疑即不加注。';
  case 'bell':return '每次行动缩短 2 秒思考时间，最低 5 秒。';
  case 'drink':return '选两张手牌换新，酒保会公开一张交出的牌。';
 }
}

/** 区分大小王和同点数的不同花色。 */
function cardName(c:PlayerView['me']['hand'][number]){
 return c.rank==='JOKER'?(c.id==='JOKER_2'?'小王':'大王'):({S:'♠',H:'♥',D:'♦',C:'♣'}[c.suit]+c.rank);
}

/** 只在处理牌局操作时显示倒计时，不以打开抽屉的时刻重置时限。 */
function TimeLeft(){
 const until=useGame(s=>s.deadline);
 const [now,read]=useState(gameNow);
 useEffect(()=>{
  if(!until)return;
  let timer:GameTimer;
  /** 使用对局时间轴，切后台后同步冻结。 */
  function tick(){
   const at=gameNow();
   read(at);
   if(until&&at<until)timer=setGameTimeout(tick,250);
  }
  tick();
  return ()=>{if(timer)clearGameTimeout(timer)};
 },[until]);
 const seconds=until?Math.max(0,Math.ceil((until-now)/1000)):null;
 return seconds===null?null:<span className="night-clock" data-urgent={seconds<=5}>还剩 {seconds} 秒</span>;
}

/** 监听已提交的公开天赋。续局初始快照不补播，已有的质疑台词和出局演出优先。 */
function TalentBeat({match}:{match:string}){
 const [beat,show]=useState<{seat:number;seq:number;role:Species;name:string}|null>(null);
 const fx=useFx();
 useEffect(()=>{
  let seq=useGame.getState().view().night?.lastTalent?.seq;
  let timer:GameTimer|undefined;
  const off=useGame.subscribe((s,prev)=>{
   if(s.matchId!==match||s.game===prev.game||s.screen!=='table')return;
   const next=s.view().night?.lastTalent;
   if(!next||next.seq===seq)return;
   seq=next.seq;
   const actor=s.characters[next.seat];
   if(!actor)return;
   show({...next,role:actor.species,name:actor.name});
   if(timer)clearGameTimeout(timer);
   timer=setGameTimeout(()=>show(null),1700);
   if(!s.voiceOn||voice.occupied||s.speakingSeat!==null||s.shotSeat!==null)return;
   const cue=pickLineCue(actor,'signature');
   let started=false;
   void voice.speakAudio(cue.text,{name:actor.name,...actor.voice},cue.audio,{
    seat:next.seat,
    /** 与媒体播放同步，避免在音频仍在加载时张嘴。 */
    onStart(){
     const current=useGame.getState();
     if(current.matchId!==match||current.screen!=='table'||current.speakingSeat!==null)return;
     started=true;
     useGame.setState({speakingSeat:next.seat});
    },
    /** 切换对局后不清除新一桌的说话人。 */
    onEnd(){
     const current=useGame.getState();
     if(started&&current.matchId===match&&current.speakingSeat===next.seat)useGame.setState({speakingSeat:null});
    },
   });
  });
  return ()=>{off();if(timer)clearGameTimeout(timer)};
 },[match]);
 if(!beat)return null;
 return <div className="night-cue" data-talent={beat.role} data-motion={fx} key={beat.seq} role="status">
  <img alt="" src={asset('chars/'+beat.role+'-bust.webp')}/>
  <span>{beat.name}<strong>{talents[beat.role][0]}</strong></span>
 </div>;
}

/** 同一手的暗牌只传达购买者已获准看见的部分。 */
function Insight({n}:{n:Night}){
 if(!n.peek&&n.intel===null)return null;
 return <div className="night-secret" role="status">
  {n.peek&&<span>看见一张 <b>{cardName(n.peek)}{n.peekWild?' · 恶魔万能':''}</b></span>}
  {n.intel!==null&&<span>赌客说「{n.intel?'全是真牌':'里面有假'}」· 可信度 75%</span>}
 </div>;
}

/** 特殊操作只选择副本中的牌，提交前不改变原手牌的选中状态。 */
function NightDesk({view,n}:{view:PlayerView;n:Night}){
 const id=useGame(s=>s.matchId);
 const locked=useGame(s=>s.inputLocked||!!s.challengeReveal);
 const role=useGame(s=>s.characters[view.seat]!.species);
 const [page,setPage]=useState<Page|null>(null);
 const [choice,choose]=useState<Action|null>(null);
 const [cards,select]=useState<string[]>([]);
 const [error,warn]=useState('');
 const [title,detail]=talents[role];
 const mine=view.me.alive&&view.phase==='turn'&&view.turnSeat===view.seat&&!locked;
 const event=n.event;
 // 新剧情桌逐步开放，老档不重排事件，不中途收回原本已具备的交易能力。
 const chapters:Page[]=!n.journey||n.stage>=3?['rule','market','contract']:n.stage===2?['rule','market']:['rule'];
 const previous=useRef(view.turnSeat);
 const fx=useFx();
 // 入口、计时与高亮都跟随规则事件，旧档仍走旧组件。
 useEffect(()=>{
  discover(event);
  useGame.setState({theaterEvent:event==='storm'?'blackout':null,toastNight:event==='drink'||event==='last'});
  return ()=>{
   if(useGame.getState().matchId===id)useGame.setState({toastNight:false,theaterEvent:null});
  };
 },[event,id]);
 useEffect(()=>{
  if(view.turnSeat!==previous.current){
   if(event==='bell'&&fx&&view.phase==='turn')chime();
   // 回合到期后不保留已失效的换牌意图。
   if(previous.current===view.seat){setPage(null);choose(null);select([]);warn('')}
   previous.current=view.turnSeat;
  }
 },[event,fx,view.seat,view.turnSeat,view.phase]);
 /** 进入面板新页时撤销尚未付款的选择。 */
 function open(target:Page|null){setPage(target);choose(null);select([]);warn('')}
 /** 根据投影里返回的合法操作判断，不在界面上自行扣费或判断真假。 */
 function allowed(key:Choice){return mine&&(key==='allIn'?n.canAllIn:n.actions.includes(key))}
 /** 同步读取提交后的状态。时限恰好耗尽或牌已经变化时拒绝提交旧选择。 */
 function submit(key:Choice,ids?:string[]){
  const s=useGame.getState();
  if(!allowed(key)||s.matchId!==id||s.inputLocked||s.game.round!==view.round||s.game.turnSeat!==view.seat)return;
  if(key==='allIn')s.dispatch({t:'CHALLENGE',seat:view.seat,allIn:true});
  else s.dispatch({t:'NIGHT',seat:view.seat,action:key,...(ids?{cardIds:ids}:{})});
  const after=useGame.getState();
  if(after.game===s.game){warn(after.error||'操作已失效，请重新选择。');return}
  open(null);
 }
 /** 需要卡牌的操作先进入选牌，确认时才向引擎发命令。 */
 function start(key:Choice){
  if(key==='swap'||key==='drink'||key==='devil'||(key==='talent'&&role==='cat')){
   choose(key);select([]);warn('');
  }else submit(key);
 }
 /** 统一价格文案。免费换牌由引擎决定，天赋和暗注不展示虚拟价格。 */
 function cost(key:Choice){return key==='allIn'||!n.costs[key]?'':` · ${n.costs[key]} 筹码`}
 /** 每个动作同时显示条件，不能触发时仍可阅读原因。 */
 function action(key:Choice,label=names[key]){
  return <button type="button" className="night-buy" data-night-action={key} disabled={!allowed(key)}
   onClick={()=>start(key)}>{label}{cost(key)}</button>;
 }
 const required=choice==='drink'?2:1;
 /** 显示无法交易的直接原因，优先说明不依赖本人筹码的规则限制。 */
 function reason(key:Action){
  if(allowed(key)||!mine)return '';
  if((key==='peek'||key==='intel')&&!view.pendingPlay)return '须有上家暗牌';
  if(key==='peek'&&n.peek||key==='intel'&&n.intel!==null||key==='devil'&&n.devilId)return '本轮已使用';
  if(key==='devil'&&event==='death')return '本轮禁用';
  if(key==='devil'&&view.me.hand.every(c=>c.rank===view.targetRank||c.rank===n.secondRank||c.rank==='JOKER'))return '没有假牌';
  if(n.costs[key]>n.chips)return '筹码不足';
  if(key==='swap'&&!view.deckCount)return '牌堆已空';
  return '本轮不可再用';
 }
 /** 选满后替换最早的选择，点击已选牌即可撤回。 */
 function toggle(card:string){
  select(old=>old.includes(card)?old.filter(c=>c!==card):[...old,card].slice(-required));
 }
 const talentReady=role==='rogue'?allowed('allIn'):role==='fox'?allowed('nervous')||allowed('confident'):allowed('talent');
 const actionEvent=event==='drink'?'drink':event==='last'?'raise':event==='stranger'&&!n.journey?'intel':null;
 const devil=view.me.hand.find(c=>c.id===n.devilId);
 const tag=n.ownMask?(n.ownMask==='nervous'?'已佯装紧张':'已佯装自信'):n.intimidating?'已发动威压':n.pressured?'受威压':n.signal==='nervous'?'上家紧张':n.signal==='confident'?'上家自信':null;
 const market:[Action,string][]=[
  ['peek','亲眼看上一手的一张牌。'],
  ['swap',n.freeSwaps?`剩余 ${n.freeSwaps} 次免费换牌。`:'将一张手牌与牌堆暗换。'],
  ['devil',event==='death'?'死神降临，本轮不能使用。':'将指定手牌变为本轮万能牌。'],
  ...(event==='stranger'?[['intel','上手是否全真？赌客有 25% 的概率说谎。'] as [Action,string]]:[]),
 ];
 return <>
  <TalentBeat match={id}/>
  {n.journey&&view.round===1&&view.phase==='turn'&&<GateEntrance stage={n.stage}/>}
  {view.phase==='turn'&&view.me.alive&&<aside className="night-dock" data-night={event} aria-label="奇遇与天赋">
   <div className="night-handles" data-depth={n.journey?chapters.length:undefined}>
    <button type="button" data-night-tab="rule" onClick={()=>open('rule')} aria-haspopup="dialog">
     <b>{nights[event]}</b><span>{tag||title} · {n.talent}</span>
    </button>
    {chapters.includes('market')&&<button type="button" data-night-tab="market" onClick={()=>open('market')} aria-haspopup="dialog">
     <b>黑市</b><span>{n.chips} 筹码</span>
    </button>}
    {chapters.includes('contract')&&<button type="button" data-night-tab="contract" onClick={()=>open('contract')} aria-haspopup="dialog">
     <b>契约</b><span>{n.done?'已完成':n.shields?`免罚 ×${n.shields}`:'赏金榜'}</span>
    </button>}
   </div>
   <div className="night-tip" role="status">
    {n.notice||eventText(view,n)}{devil&&` · ${cardName(devil)} 万能`}
   </div>
   <Insight n={n}/>
  </aside>}
  {page&&view.phase==='turn'&&view.me.alive&&<ModalDialog label="奇遇手册" className="night-overlay" onClose={()=>open(null)}>
   <section className="night-book">
    <header>
     <b>{n.chips} 筹码</b><TimeLeft/>
     <button type="button" aria-label="关闭奇遇手册" onClick={()=>open(null)}>×</button>
    </header>
    {!choice&&chapters.length>1&&<nav aria-label="奇遇手册分类" data-depth={chapters.length}>
     {chapters.map(key=><button type="button" key={key} aria-pressed={key===page}
       onClick={()=>open(key)}>{{rule:'奇遇与天赋',market:'黑市',contract:'秘密契约'}[key]}</button>)}
    </nav>}
    <div className="night-leaf" key={choice||page}>
     {choice?<section className="night-pick">
      <h3>{choice==='talent'?title:names[choice]}</h3>
      <p>{choice==='drink'?'交出两张牌，其中一张会公开。':choice==='devil'?'选择一张假牌，打出时视为万能牌。':'选一张牌与牌堆暗换。'}</p>
      <div className="night-cards">
       {view.me.hand.map((c,i)=><button type="button" aria-pressed={cards.includes(c.id)} key={c.id}
        disabled={choice==='devil'&&(c.rank==='JOKER'||c.rank===view.targetRank||c.rank===n.secondRank)}
        aria-label={`第${i+1}张 ${cardName(c)}`} onClick={()=>toggle(c.id)}>
        <img src={cardFaceAsset(c.rank,c.suit,c.id)} alt=""/><span>{cardName(c)}{n.devilId===c.id?' ★':''}</span>
       </button>)}
      </div>
      <div className="night-pair"><button type="button" onClick={()=>open(page)}>返回</button>
       <button type="button" className="night-buy" data-night-confirm={choice}
        disabled={!allowed(choice)||cards.length!==required} onClick={()=>submit(choice,cards)}>
        确认 {cards.length}/{required}{cost(choice)}</button></div>
     </section>:page==='rule'?<>
      <section><h3>{nights[event]}</h3><p>{eventText(view,n)}</p>
       {n.notice&&<p>{n.notice}</p>}
       {n.journey&&event==='stranger'&&<button type="button" className="night-buy" onClick={()=>open('market')}>前往黑市</button>}
       {actionEvent&&action(actionEvent,actionEvent==='raise'&&n.raised?'已加注':names[actionEvent])}
      </section>
      <section><h3>{title}<small>剩余 {n.talent} 次</small></h3><p>{detail}</p>
       {role==='fox'?<div className="night-pair">{action('nervous')}{action('confident')}</div>
        :role==='rogue'?action('allIn'):action('talent',title)}
       {!talentReady&&mine&&n.talent>0&&<p>{role==='raven'||role==='rogue'?'有上手暗牌才能使用。':role==='mage'?'只能在没有待质疑暗牌时重抽。':'本回合暂不可用。'}</p>}
      </section>
      {n.journey&&<UndergroundNotes stage={n.stage}/>}
     </>:page==='market'?<>
      {market.map(([key,text])=><section key={key} className="night-row">
       <p>{text}{reason(key)&&<small className="block">{reason(key)}</small>}</p>{action(key)}
      </section>)}
      {devil&&<p>本轮恶魔牌 · {cardName(devil)}</p>}
     </>:<>
      <section><h3>{contracts[n.contract]}<small>{n.done?'已完成':'奖励 2 筹码'}</small></h3>
       <p>只有你知道任务内容。{n.done?'奖励已经到账。':'本桌只结算一次。'}</p>
       <p>免罚机会 · {n.shields} 次</p>
      </section>
      {n.mode==='underground'&&!n.journey&&<section><h3>第 {n.stage} 桌 · {roomNames[n.stage-1]}</h3>
       <p>随身奖励 · {n.perks.map(k=>gifts[k as Gift]).join('、')||'尚未获得'}</p>
       <p>本桌限制 · {n.curses.map(k=>burdens[k as keyof typeof burdens]).join('、')||'无'}</p>
      </section>}
      <section><h3>酒馆悬赏</h3><p>连续诈唬成功两次即被悬赏。识破有赏金的牌客即可收取筹码。</p>
       {view.seats.map(s=><div key={s.seat} className="night-bounty">
        <span>{s.name}{!s.alive?' · 已出局':s.seat===view.seat?' · 你':''}</span>
        <small>{n.grudges[s.seat]?`识破过你 ${n.grudges[s.seat]} 次`:''}</small><strong>{n.bounties[s.seat]||0} 筹码</strong>
       </div>)}
      </section>
     </>}
     <Insight n={n}/>
     {error&&<p role="alert">{error}</p>}
    </div>
    <footer>{mine?'操作期间计时继续。':'轮到你时可操作。'}<button type="button" onClick={()=>open(null)}>回到牌桌</button></footer>
   </section>
  </ModalDialog>}
 </>;
}

/** 老存档沿用旧规则，只有引擎明确标记的新桌才允许消费筹码。 */
export function Encounter({view}:{view:PlayerView}){
 const match=useGame(s=>s.matchId);
 return view.night?<NightDesk view={view} n={view.night} key={match}/>:<LegacyEncounter view={view}/>;
}
