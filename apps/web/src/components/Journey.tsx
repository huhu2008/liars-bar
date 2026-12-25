import { useState } from 'react';
import { reviewStats, type PlayerView } from '@liars/engine';
import { useGame } from '../store';
import { MODES } from '../data/modes';
import { encounters, identities, journeyReward, stageInfo } from '../data/journeyRules';
import { nextStage } from '../journey';
import { ModalDialog } from './ModalDialog';

/** 密令只在本人界面显示，不进入公共事件或回放。 */
export function Journey({view, receipt = false}: {view: PlayerView; receipt?: boolean}) {
  const [open, setOpen] = useState(false);
  const j = useGame(s => s.matchConfig.journey);
  const human = useGame(s => s.characterId);
  const accepted = useGame(s => s.bluffs.accepted);
  if (!j) return null;
  const { label } = stageInfo(j.mode, j.stage);
  const final = view.phase === 'game_end' || !view.me.alive;
  if (!receipt && !open) return <button type="button" className="whitespace-nowrap text-[11px] text-brass-300 underline underline-offset-4" onClick={() => setOpen(true)}>本桌密令</button>;
  const {correct, successfulBluffs} = reviewStats(view.log,accepted);
  const prize = journeyReward({journey:j,won:view.winnerSeat===view.seat,correctChallenges:correct,successfulBluffs});
  const next = final ? nextStage(j.mode) : null;
  const body = <section className="mb-2 rounded-lg border border-brass-500/40 bg-[#20150e] p-3 text-xs leading-6 text-amber-100">
    <strong className="text-brass-300">{MODES[j.mode]} · {label}</strong>
    <p>秘密身份 · {identities[j.identity]} {final ? ' +' + prize.identity : '（+8 声望）'}</p>
    <p>奇遇 · {encounters[j.encounter]} {final && (j.encounter === 1 ? (j.heads ? '正面' : '反面') : '') + ' +' + prize.event}</p>
    {prize.title && <b className="text-brass-300">荣获「{prize.title}」 · +{prize.bonus} 声望</b>}
    {next && <p>下桌 · {next.label}{next.target?.id === human && '（将自动换角）'}</p>}
    {!receipt && <button type="button" className="btn-brass mt-3 w-full" onClick={()=>setOpen(false)}>收起密令</button>}
  </section>;
  if (receipt) return body;
  return <><button type="button" className="text-[11px] text-brass-300" onClick={()=>setOpen(true)}>本桌密令</button>
    <ModalDialog label="本桌密令" onClose={()=>setOpen(false)} className="flex items-center justify-center bg-black/70 p-3">{body}</ModalDialog></>;
}
