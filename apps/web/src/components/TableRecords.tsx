import { SeriesScore } from './SeriesScore';
import type { PlayerView } from '@liars/engine';
import { useEffect, useLayoutEffect, useState } from 'react';
import { setGameTimeout, clearGameTimeout, setTableRecordsOpen } from '../gameClock';
import { CardCounter } from './CardCounter';
import { ModalDialog } from './ModalDialog';

/** 手机弹窗直接展示完整公开历史，桌面可收起。 */
export function LogPanel({ view, inline = false }: { view: PlayerView; inline?: boolean }) {
  // 默认收起：安静的时候不该占掉半张桌子的角落，想看历史再点标题
  const [expanded, setExpanded] = useState(false);
  // 桌面与移动记录共用按实际演出进度投影的公开日志。
  const entries = inline || expanded ? view.log.slice().reverse() : [];
  const tone: Record<string, string> = {
    round: 'text-brass-400',
    play: 'text-amber-100/70',
    challenge: 'text-orange-300',
    reveal: 'text-amber-200',
    shot: 'text-red-300',
    eliminate: 'text-red-400',
    end: 'text-emerald-300',
  };
  return (
    <div
      className={`panel flex flex-col overflow-hidden bg-black/45 transition-[max-height] duration-300 ${
        inline ? 'w-full' : expanded ? 'w-44 max-h-[min(300px,65dvh)]' : 'w-[clamp(104px,15vw,176px)] max-h-[28px]'
      }`}
    >
      {inline ? (
        <h3 className="px-3 py-2 text-xs tracking-widest text-brass-400">对局记录 · 最新在前</h3>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center justify-between px-2.5 py-1.5 text-[10px] uppercase tracking-[0.28em] text-amber-200/75 transition-colors hover:text-amber-200/70"
        >
          <span>记录</span>
          <span className="tracking-normal opacity-70">{expanded ? '收起' : `${view.log.length} 条 ›`}</span>
        </button>
      )}
      {(inline || expanded) && (
        <div className={`space-y-1 border-t border-amber-900/30 px-2.5 py-2 leading-relaxed ${inline ? 'text-[13px]' : 'flex-1 overflow-y-auto text-[11px]'}`}>
          <SeriesScore view={view} />
          {entries.map((e) => (
            <div key={e.seq} className={tone[e.kind] ?? 'text-amber-100/60'}>
              <span className="mr-1 text-[10px] text-amber-200/60">#{e.round}</span>
              {e.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 窄屏专用：一行最近事件，让静音/外放不便的手机玩家也能看到对手说了什么 */
function MobileLogLine({ view }: { view: PlayerView }) {
  const last = view.log[view.log.length - 1];
  // 操作区已经持续展示这次出牌，手机上省去重复的声明。
  if (!last || (view.phase === 'turn' && view.pendingPlay && last.kind === 'play')) return null;
  return (
    <div
      className="pointer-events-none absolute inset-x-3 top-16 z-10 sm:hidden landscape:inset-x-[26%] landscape:top-3"
      aria-live="polite"
    >
      <div className="truncate rounded-md border border-amber-900/40 bg-black/55 px-2.5 py-1.5 text-[11px] leading-tight text-amber-100/60">
        {last.text}
      </div>
    </div>
  );
}

/** 玩家查阅时冻结单人牌桌。原生模态框拦截触摸和键盘，避免误改选牌。 */
export function TableRecords({ view, onClose }: { view: PlayerView; onClose: () => void }) {
  useLayoutEffect(() => {
    setTableRecordsOpen(true);
    return () => setTableRecordsOpen(false);
  }, []);

  return (
    <ModalDialog label="牌桌记录" onClose={onClose}
      className="fixed inset-0 grid place-items-center bg-black/65 p-3 backdrop-blur-sm">
      <section className="velvet flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-brass-500/50 shadow-2xl">
        <header className="flex items-center justify-between border-b border-brass-500/20 px-4 py-2">
          <div>
            <h2 className="font-display text-lg tracking-widest text-brass-400">牌桌记录</h2>
            <p className="text-xs text-amber-100/65">第 {view.round} 轮 · 已暂停</p>
          </div>
          <button type="button" className="btn-ghost min-h-11 px-3 text-sm focus:outline-brass-400" onClick={onClose}>继续对局</button>
        </header>
        <div className="space-y-3 overflow-y-auto overscroll-contain p-3">
          <CardCounter view={view} defaultOpen />
          <LogPanel view={view} inline />
        </div>
      </section>
    </ModalDialog>
  );
}

/** 只使用演出已公开的信息。最后一手和操作机会同时发生时合并提示，避免互相遮挡。 */
function noticeText(view: PlayerView, ready: boolean, challenged: boolean): string {
  if (!view.me.alive) return '';
  if (challenged && view.log.at(-1)?.kind === 'challenge') return '你的出牌被质疑了';
  if (view.phase !== 'turn') return '';
  const player = view.seats.find(seat => seat.seat === view.pendingPlay?.seat);
  if (player && player.seat !== view.seat && player.cardCount === 0) {
    return ready ? '轮到你了 · 最后一次质疑机会' : `${player.name} 打出了最后一手`;
  }
  if (!ready) return '';
  return view.me.hand.length === 1 ? '轮到你了 · 只剩最后一张' : '轮到你了';
}

/** 在同一个位置轮流显示事件与提示；按对局时钟消失，选中或撤回不重复播报。 */
export function TableNotice({ view, ready, challenged }: {
  view: PlayerView;
  ready: boolean;
  challenged: boolean;
}) {
  const message = noticeText(view, ready, challenged);
  const key = message ? `${view.round}-${view.log.at(-1)?.seq}-${message}` : '';
  const [dismissed, setDismissed] = useState('');
  useEffect(() => {
    if (!key) {
      setDismissed('');
      return;
    }
    const timer = setGameTimeout(() => setDismissed(key), 1900);
    return () => clearGameTimeout(timer);
  }, [key]);

  if (!key || dismissed === key) return <MobileLogLine view={view} />;
  return (
    <div role="status" data-testid="table-notice"
      className="pointer-events-none absolute inset-x-2 top-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))] z-10 flex justify-center sm:top-[72px] lg:top-5">
      <span className="rounded-full border border-brass-500/45 bg-black/75 px-4 py-1.5 text-xs tracking-wider text-amber-100 shadow-lg">
        {message}
      </span>
    </div>
  );
}
