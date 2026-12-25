import { guestWins } from '../data/theater';
import type {PlayerView} from '@liars/engine';
import { renownGain } from '../career';
import { highlights } from '../progress';
import { useGame } from '../store';

/** 在结算已公开后展示本局高光，不从其他玩家手牌推测真伪。 */
export function Highlights({view,correct}:{view:PlayerView;correct:number}) {
  const {accepted,double}=useGame(s=>s.bluffs);
  const {bluff,call}=highlights(view.log,accepted,view.seat);
  const final=view.phase==='game_end'||!view.me.alive;
  const events=useGame(s=>s.theaterEvents);
  const guests=guestWins(view.log,events);
  const journey=useGame(s=>s.matchConfig.journey);
  const earned=renownGain({journey,guestWins:guests,won:view.winnerSeat===view.seat,correctChallenges:correct,successfulBluffs:accepted.length,doubleBluff:double});
  if(!bluff && !call && !(final && earned)) return null;
  return <section aria-label="精彩时刻" className="mx-3 mb-3 rounded-md border-l-2 border-brass-500 bg-black/30 px-2.5 py-2 text-xs leading-relaxed">
    <div className="flex justify-between text-brass-300"><b>精彩时刻</b>{final && <strong>本局声望 +{earned}</strong>}</div>
    {guests>0 && <p>神秘客人的挑战 × {guests} · 声望 +{guests*5}</p>}
    {bluff && <p>第 {bluff.round} 轮 · {bluff.final?'最后一手骗过全桌':'蒙混过关'}，一次打出 {bluff.count} 张。</p>}
    {call && <p>第 {call.round} 轮 · 识破{view.seats.find(s=>s.seat===call.player)?.name}的 {call.count} 张声明。</p>}
    {!bluff && !call && final && view.winnerSeat===view.seat && <p>留到最后，赢下整桌。</p>}
  </section>;
}
