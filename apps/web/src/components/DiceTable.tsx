import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { actDice, diceDecision, diceEnded, legalBid, rerollDice, startDice, type DiceGame } from '@liars/engine';
import { decor } from '../vault';
import { CHARACTERS } from '../data/characters';
import { clearGameTimeout, gameNow, setGameTimeout } from '../gameClock';
import { ModalDialog } from './ModalDialog';
import './DiceTable.css';

import { voice } from '../audio/voice';
import { effectContext, sfx } from '../audio/sfx';
import { useGame } from '../store';
import { useFx } from '../fx';
import { quickMode } from '../tempo';
import { ModelErrorBoundary } from '../three/PropModel';

const DiceStage=lazy(()=>import('./DiceStage'));
const key = 'liars-bar:dice:v1';
const portraits = import.meta.glob<string>('../assets/roster/*.webp', { eager:true, import:'default' });
const pips = ['','5','19','159','1379','13579','134679'];

type Score = { played:number; wins:number; last:string };
let temporary: Score | undefined;
/** 骰子战绩独立统计，不改变扑克牌存档。 */
function readScore(): Score {
  if (temporary) return temporary;
  try {
    const row=JSON.parse(localStorage.getItem(key) || 'null');
    if (row && Number.isSafeInteger(row.played) && Number.isSafeInteger(row.wins)
      && row.played>=row.wins && row.wins>=0 && typeof row.last==='string') return row;
  } catch { /* 隐私模式可在本页继续玩。 */ }
  return { played:0, wins:0, last:'' };
}
/** 只渲染可见点数，未揭晓的骰盅不会将真实点数写到 DOM。 */
function Die({face}:{face:number}) {
  return <span className="cup-die" role="img" aria-label={face ? face+' 点' : '未揭晓'}>
    {face ? [...pips[face]!].map(n=><i key={n} style={{gridArea: (Math.ceil(+n/3))+' / '+((+n-1)%3+1)}}/>) : '?'}
  </span>;
}
/** 每次接手从最低合法叫价开始，最大叫价只能质疑。 */
function BidControls({game, play}:{game:DiceGame;play:(g:DiceGame)=>void}) {
  const last=game.bid;
  const min=last ? last.count+Number(last.face===6) : 1;
  const total=game.hands.flat().length;
  const [count, setCount]=useState(min);
  const [face, setFace]=useState(last && min===last.count ? last.face+1 : 1);
  /** 降低数量时同步调整点数，避免提交低于上一口的叫价。 */
  function change(n:number) {
    sfx('card-tick',.6);
    setCount(n);
    if (last && n===last.count && face<=last.face) setFace(last.face+1);
  }
  return <div className="bid-controls">
    {min<=total && <>
      <div className="bid-amount">
        <button type="button" aria-label="减少数量" disabled={count<=min} onClick={()=>change(count-1)}>−</button>
        <b>至少 {count} 个</b>
        <button type="button" aria-label="增加数量" disabled={count>=total} onClick={()=>change(count+1)}>＋</button>
      </div>
      <div className="bid-faces">{[1,2,3,4,5,6].map(n=>
        <button type="button" aria-pressed={n===face} key={n} disabled={!legalBid({count,face:n},last,total)} onClick={()=>{setFace(n);sfx('card-tick',.75)}}><Die face={n}/></button>)}</div>
    </>}
    <div className="flex gap-2">
      {min<=total && <button type="button" className="btn-brass flex-1" onClick={()=>play(actDice(game,0,{count,face}))}>叫 {count} 个 {face} 点</button>}
      <button type="button" className="btn-ghost flex-1" disabled={!last} onClick={()=>play(actDice(game,0,'challenge'))}>质疑开盅</button>
    </div>
  </div>;
}
/** 开桌和再战生成新标识；在选角页关闭面板会保留本局。 */
function newTable() {
  return { game:startDice(Math.random()*2**32), id:Date.now()+'-'+Math.random() };
}
/** 以木盅低频共振叠加象牙骰的短瞬态，跟随系统静音与游戏音量。 */
function clack(pitch:number,weight:number){
  const ctx=effectContext(),volume=useGame.getState().volume;
  if(!ctx||!volume||document.hidden)return;
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
  const start=ctx.currentTime;
  for(const [ratio,gain,tail] of [[1,.135,.072],[2.71,.057,.034],[4.72,.021,.02]] as const){
    const note=ctx.createOscillator(),level=ctx.createGain();
    note.frequency.setValueAtTime(pitch*ratio,start);
    note.frequency.exponentialRampToValueAtTime(.82*pitch*ratio,start+tail);
    level.gain.setValueAtTime(.00001,start);
    level.gain.exponentialRampToValueAtTime(Math.max(.00002,gain*volume*weight),start+.001);
    level.gain.exponentialRampToValueAtTime(.00001,start+tail);
    note.connect(level).connect(ctx.destination);
    note.start(start);note.stop(start+tail);
  }
}

/** 独立骰子桌。规则决定点数，演出按开盅次序逐步公开，提前关闭不会重新掷骰。 */
export function DiceTable({className='btn-ghost',hero}:{className?:string;hero?:string}={}) {
  const [open,setOpen]=useState(false);
  const [{game,id},setTable]=useState(newTable);
  const [score,setScore]=useState(readScore);
  const [rolling,roll]=useState(true);
  const [peek,setPeek]=useState(false);
  const [revealed,show]=useState(0);
  const [ready,setReady]=useState(false);
  const [faces,showFaces]=useState(false);
  const [rules,explain]=useState(false);
  const start=useRef(0);
  const fx=useFx(),animated=fx===1&&!quickMode();
  const {bid,turn,reveal,hands,sizes,round}=game;
  const ended=diceEnded(game);
  const total=hands.flat().length;
  // 保留当前桌的对手身份，避免关闭骰子桌后切换首页角色导致在局记录换人。
  const [owner,setOwner]=useState(hero);
  const guests=CHARACTERS.filter(c=>c.id!==owner).slice(0,3);
  const names=['你',...guests.map(c=>c.name)];
  const order=[1,2,3,0].filter(seat=>hands[seat]!.length);
  const settled=!!reveal&&revealed>=order.length;
  const opened=reveal?order.slice(0,Math.min(revealed,order.length)):peek?[0]:[];
  const matches=opened.reduce((sum,seat)=>sum+hands[seat]!.filter(n=>n===bid?.face).length,0);
  const onReady=useCallback(()=>setReady(true),[]);
  const onFacesReady=useCallback(()=>showFaces(true),[]);
  /** 点盅或使用旁侧按钮都可窥看同一手，不能重掷或察看电脑骰子。 */
  function togglePeek(){
    if(rolling||reveal||rules)return;
    clack(peek?176:346,.83);setPeek(!peek);
  }
  /** 关闭时盖住自己的骰子并停止本桌的时钟，重新打开保留叫价与揭盅序号。 */
  function close(){setOpen(false);setPeek(false);setReady(false);showFaces(false);explain(false)}
  /** 新一轮只掷一次，不允许用盖盅重置已确定的骰子。 */
  function cast(next:ReturnType<typeof newTable>){
    if(next.id!==id)setOwner(hero);
    setTable(next);show(0);roll(true);setPeek(false);explain(false);start.current=gameNow();
  }
  /** 叫点后自动盖回本人的盅，质疑只发出一次音效。 */
  function play(next:DiceGame){
    if(next===game)return;
    setPeek(false);setTable({game:next,id});
    if(next.reveal)sfx('challenge',.72);
    else clack(next.turn===0?320:285,.85);
  }
  useEffect(()=>{
    if(!open||!rolling)return;
    const stamps=animated?[0,43,115,188,215,320,397,480,503,605,675,745,845]:[0,56,116];
    const timers=stamps.map((at,i)=>setGameTimeout(()=>clack(i===stamps.length-1?158:562+Math.sin(i*13)*215,i===stamps.length-1?1:.48),at));
    timers.push(setGameTimeout(()=>roll(false),animated?895:155));
    return ()=>timers.forEach(clearGameTimeout);
  },[open,rolling,animated]);
  useEffect(()=>{
    if(!open||rolling||rules||reveal||turn===0)return;
    const timer=setGameTimeout(()=>play(actDice(game,turn,diceDecision(hands[turn]!,total,bid))),animated?1150:610);
    return ()=>clearGameTimeout(timer);
  },[open,rolling,rules,game,id,bid,hands,turn,reveal,total,animated]);
  useEffect(()=>{
    if(!open||!reveal||settled||rules)return;
    // 先开所有在场对手的盅，最后开自己的盅。未到本座时不输出点数或实际结果。
    const timer=setGameTimeout(()=>{show(n=>n+1);clack(280+revealed*44,.9)},animated?480:150);
    return ()=>clearGameTimeout(timer);
  },[open,reveal,settled,rules,revealed,animated]);
  useEffect(()=>{
    if(!settled||!ended)return;
    const before=readScore();
    if(before.last===id)return;
    const row={played:before.played+1,wins:before.wins+Number(!!sizes[0]),last:id};
    try{localStorage.setItem(key,JSON.stringify(row));temporary=undefined}catch{temporary=row}
    setScore(row);
    sfx(sizes[0]?'win':'lose',.8);
  },[settled,ended,id,sizes]);

  /** 三维场景未就绪时保留平面盅与公开点数，读屏层只暴露当前能看的骰子。 */
  function row(seat:number){
    const known=opened.includes(seat);
    return <div className="dice-row" data-open={known} data-seat={seat}>
      {hands[seat]!.map((value,j)=><Die key={j} face={known?value:0}/>)}
    </div>;
  }
  return <>
    <button type="button" className={className} onClick={()=>{if(rolling&&round===1)setOwner(hero);voice.stop();start.current=gameNow();setOpen(true)}}>骗子骰子</button>
    {open&&<ModalDialog label="骗子骰子" className="dice-dialog flex items-center justify-center bg-black/80 p-2" onClose={close}>
      <section className="dice-room" data-amber={decor('dice')} data-ready={ready} data-round={round} data-rolling={rolling} data-revealed={revealed}>
        <header><h2>骗子骰子</h2><span>{score.played} 局 · {score.wins} 胜</span>
          <button type="button" aria-expanded={rules} onClick={()=>explain(!rules)}>规则</button>
          <button type="button" onClick={close}>关闭</button></header>
        {rules&&<aside className="dice-help">
          每人三骰，1 点只算 1。猜全桌至少有几个同点数。加数量，或数量不变时加点数。质疑后全桌开盅，实际数量达到叫价，质疑者失一骰，否则叫价者失一骰。失光出局。
          <button type="button" onClick={()=>explain(false)}>回到骰桌</button>
        </aside>}
        <div className="dice-felt">
          <div className="dice-stage" aria-hidden="true">
            <ModelErrorBoundary fallback={null}><Suspense fallback={null}>
              <DiceStage game={game} guests={guests} opened={opened} rolling={rolling} shakingAt={start.current} animated={animated}
                settled={settled} amber={decor('dice')} ready={onReady} facesReady={onFacesReady}/>
            </Suspense></ModelErrorBoundary>
          </div>
          <div className="dice-opponents">{guests.map((c,i)=>{
            const seat=i+1;
            return <div key={c.id} data-lost={settled&&reveal?.loser===seat} data-out={!hands[seat]?.length}
              className={turn===seat&&!reveal?'cup-active':''}>
              {!faces&&<img className="dice-fallback" src={portraits['../assets/roster/'+c.species+'.webp']} alt=""/>}
              <b>{c.name} · {hands[seat]!.length||'离席'}</b>
              {row(seat)}
            </div>;
          })}</div>
          <div className="dice-claim" aria-live="polite">
            <small>第 {round} 轮　·　桌上 {total} 骰</small>
            <strong>{bid?names[bid.seat]+' 叫了 '+bid.count+' 个 '+bid.face+' 点':rolling?'摇盅中…':'你先叫点'}</strong>
            <p>{reveal?settled?names[reveal.challenger]+' 开盅 · 实有 '+reveal.actual+' 个 · '+names[reveal.loser]+' 失一骰':
              names[reveal.challenger]+' 质疑 · 已开 '+revealed+' 盅，找到 '+matches+' 个':rolling?'掷定离手':turn===0?'轮到你了':names[turn]+' 斟酌中…'}</p>
          </div>
          <div className="my-dice">{row(0)}</div>
          {!reveal&&<button type="button" className="cup-peek" aria-pressed={peek} disabled={rolling||rules} onClick={togglePeek}>
            {peek?'盖盅':'偷看'}<span>我的 {hands[0]!.length} 骰</span></button>}
        </div>
        <footer inert={rules}>
          {settled&&ended?<div className="dice-end"><p>{sizes[0]?'全桌只剩你，胜利！':'你的骰子已耗尽，本桌落败。'}</p>
            <button type="button" className="btn-brass w-full" onClick={()=>cast(newTable())}>再掷一局</button></div>:
          settled?<button type="button" className="btn-brass w-full" onClick={()=>cast({game:rerollDice(game),id})}>下一轮掷骰</button>:
          reveal?<p>逐盅清点 · 金圈标记叫出的点数</p>:
          turn===0?<fieldset disabled={rolling||rules}><BidControls game={game} play={play}/></fieldset>:<p>等候酒客叫价…</p>}
        </footer>
      </section>
    </ModalDialog>}
  </>;
}
