import { useLayoutEffect, useState } from 'react';
import type { Act, PlayerView } from '@liars/engine';
import { createPortal } from 'react-dom';
import { wonGuestRound } from '../data/theater';
import { useGame } from '../store';
import './theater.css';

const choices: readonly { id: Act | null; name: string; hint: string }[] = [
  { id: null, name: '照常', hint: '按平常方式出牌' },
  { id: 'taunt', name: '挑衅', hint: '激对手来翻牌' },
  { id: 'plead', name: '示弱', hint: '装作没底气，请对手放过' },
  { id: 'calm', name: '故作镇定', hint: '摆出胸有成竹的架势' },
  { id: 'silent', name: '沉默', hint: '不说出牌台词，给对手压力' },
];

/** 完成状态只看已公开的判罚，不从后台正在翻开的牌面推断结果。 */
function RoundEvent({ view }: { view: PlayerView }) {
  const kind = useGame(s => s.theaterEvent);
  const used = useGame(s => s.cheerUsed);
  if (!kind || !view.me.alive || view.phase === 'game_end') return null;
  const won = kind === 'guest' && wonGuestRound(view.log, view.round);
  const title = kind === 'blackout' ? '停电' : kind === 'cheer' ? '醉汉起哄' : '神秘客人';
  const note = kind === 'blackout' ? '今夜只借窗外的光'
    : kind === 'cheer' ? used ? '起哄已散' : '本轮首次挑衅更易被质疑'
    : won ? '已识破 · 声望 +5' : '本轮识破一次诈唬 · 声望 +5';
  return <div className="theater-event" data-theater-event={kind} role="status">
    <b>{title}</b><span>{note}</span>
  </div>;
}

/** 演法与出牌分开。先选好牌再调整，一次点选不提交牌也不重置倒计时。 */
export function Theater({ view }: { view: PlayerView }) {
  const [stage, setStage] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setStage(document.querySelector<HTMLElement>('[data-table-stage]')), []);
  const act = useGame(s => s.act);
  const setAct = useGame(s => s.setAct);
  const selected = useGame(s => s.selected.length);
  const locked = useGame(s => s.inputLocked);
  const line = useGame(s => s.theaterLine);
  const theater = useGame(s => s.matchConfig.mode === "theater");
  const canAct = theater && selected > 0 && !locked && view.phase === 'turn' && view.turnSeat === view.seat && view.me.alive;
  return <>
    {canAct && <div className="theater-choice" role="group" aria-label="演法">
      {choices.map(({ id, name, hint }) => <button key={id ?? 'normal'} type="button"
        data-act={id ?? 'normal'} title={hint} aria-pressed={act === id}
        onClick={() => setAct(id === act ? null : id)}>{name}</button>)}
    </div>}
    {/* 操作栏带模糊背景。事件和字幕独立定位，不能被该层裁剪或吞掉牌桌触摸。 */}
    {stage && createPortal(<div className="theater-story">
      <RoundEvent view={view} />
      {line && <div data-theater-line="" className="theater-line" role="status">{line}</div>}
    </div>, stage)}
  </>;
}
