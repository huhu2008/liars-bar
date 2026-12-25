import { nightOf } from '../data/night';
import { dangerTurn, lastCard } from '../data/dramaCues';
import type { PlayerView } from '@liars/engine';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store';
import { useFx } from '../fx';
import { createDrama } from '../audio/drama';
import { onGameVisibility } from '../gameClock';
import './tableDrama.css';

/** 比较相邻公开状态而非读取后台结算。初次加载和读档不补播已结束的剧情。 */
export function TableDrama({view}:{view:PlayerView}) {
  const level=useFx();
  const match=useGame(s=>s.matchId);
  const raising=useGame(s=>s.shotSeat!==null&&!!s.challengeReveal);
  const volume=useGame(s=>s.volume);
  const stage=useGame(s=>s.challengeReveal);
  const accepted=useGame(s=>s.bluffs.accepted.length);
  const active=level>0;
  const danger=dangerTurn(view) && !stage && view.me.alive;
  const last=lastCard(view) && !stage;
  const duel=view.seats.filter(s=>s.alive).length===2;
  const [bluff,setBluff]=useState(0);
  const [paused,setPaused]=useState(false);
  const audio=useRef<ReturnType<typeof createDrama>>(null);
  const previous=useRef({accepted,stage,reveal:view.lastReveal});
  useEffect(()=>onGameVisibility(setPaused),[]);
  // 关闭或离开牌桌时彻底停掉雨声与配乐。
  useEffect(()=>{
    if(!active) return;
    const sound=createDrama();
    audio.current=sound;
    return ()=>{sound?.dispose();audio.current=null};
  },[active,match]);
  useEffect(()=>{audio.current?.update(volume*level,duel,last,danger,nightOf(match),raising)},[volume,level,duel,last,danger,match,raising]);
  useEffect(()=>{
    const old=previous.current;
    const reveal=view.lastReveal;
    previous.current={accepted,stage,reveal};
    if(!level) return;
    const sound=audio.current;
    if(accepted>old.accepted) {setBluff(accepted);sound?.cue('bluff')}
    if(stage && !old.stage) sound?.cue('heart');
    if(stage?.startedAt!=null && old.stage?.startedAt==null) sound?.cue('heart');
    if(stage && reveal && !old.reveal) sound?.cue(reveal.truthful?'truth':'lie');
    if(!stage && old.stage && reveal) {
      if(!reveal.shielded)sound?.cue(reveal.died?'bang':'empty');
      if(view.phase==='game_end') sound?.ending(view.winnerSeat===view.seat,match.charCodeAt(0));
    }
  },[accepted,stage,view.lastReveal,view.phase,level]);
  if(!active) return null;
  return <div aria-hidden="true" className={'table-drama pointer-events-none absolute inset-0 overflow-hidden '+(paused?'fx-paused':'')} style={{opacity:level}}>
    {stage && !view.lastReveal && <div className={'drama-focus absolute inset-0 '+(level===1 && stage.startedAt!=null?'focus-deep':'')} />}
    {bluff>0 && <div key={bluff} className="bluff-glint" onAnimationEnd={()=>setBluff(0)} />}
  </div>;
}

/** 金币从结算面板两侧散落，避免覆盖赢家姓名和操作按钮。 */
export function VictoryCoins() {
  const level=useFx();
  if(!level) return null;
  return <div aria-hidden="true" className="victory-coins pointer-events-none absolute inset-0 overflow-hidden">
    {Array.from({length:level===1?18:4},(_,i)=><i key={i} style={{
      left:(i%2 ? 98 : 2)+(i%2?-1:1)*((i*7)%19)+'%',animationDelay:(i%7)*.09+'s',
      animationDuration:(1.2+i%5*.17)+'s',opacity:level*.8,
    }}/>)}
  </div>;
}
