import type { PlayerView } from '@liars/engine';

export type TheaterEvent = 'blackout'|'cheer'|'guest';
export type EventBook = Record<number,TheaterEvent>;
const kinds: TheaterEvent[] = ['blackout','cheer','guest'];

/** 第二轮起每轮有四分之一几率平静，独立抽签，不消耗引擎的牌序与判罚随机流。 */
export function nextEvent(book:EventBook, round:number, roll=crypto.getRandomValues(new Uint32Array(1))[0]/2**32):EventBook {
  if(round<2 || book[round] || roll<.25) return book;
  const candidates=kinds.filter(kind=>kind!==book[round-1]);
  return {...book,[round]:candidates[Math.floor((roll-.25)*candidates.length/.75)]};
}

/** 续局只接纳已发生、属于当前桌的事件，不重新抽取空白轮次。 */
export function readEvents(raw:unknown,round:number):EventBook {
  const book:EventBook={};
  if(raw && typeof raw==='object') for(const [key,value] of Object.entries(raw)){
    const n=Number(key);
    if(Number.isInteger(n)&&n>=2&&n<=round&&kinds.includes(value)) book[n]=value;
  }
  return book;
}

/** 只有本人质疑，且公开受罚者是被质疑人，才算完成客人的挑战。 */
export function wonGuestRound(log:PlayerView['log'],round:number) {
  let mine=false, accused:number|undefined;
  for(const e of log){
    if(e.round!==round)continue;
    if(e.kind==='challenge') {mine=e.seat===0;accused=undefined}
    if(e.kind==='reveal') accused=e.seat;
    if(e.kind==='shot' && mine && accused!==undefined && accused===e.seat)return true;
  }
  return false;
}

/** 每个客人轮最多记一次，随已有对局编号统一结账。 */
export function guestWins(log:PlayerView['log'],events:EventBook) {
  return Object.keys(events).filter(key=>events[+key]==='guest' && wonGuestRound(log,+key)).length;
}
