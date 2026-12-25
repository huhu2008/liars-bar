import { setReviewOpen } from '../gameClock';
import { useLayoutEffect } from 'react';
import { Highlights } from './Highlights';
import { reviewStats, type PlayerView } from '@liars/engine';
import { useGame } from '../store';

/** 分母为零时没有可比较的结果，保留次数便于玩家核对。 */
function ratio(hits: number, total: number) {
  return total ? Math.round(100 * hits / total) + '% · ' + hits + '/' + total : '暂无';
}

/** 仅在结算演出结束后挂载。复盘以公开日志为准，只额外标注本人蒙混过关的出牌。 */
export function MatchReview({ view }: { view: PlayerView }) {
  useLayoutEffect(() => () => setReviewOpen(false), []);
  const { accepted, complete } = useGame(s => s.bluffs);
  const daily = useGame(s => s.matchConfig.daily);
  const { correct, attempts, caught } = reviewStats(view.log, accepted);
  const passed = new Set(accepted);
  const rounds = new Map<number, PlayerView['log']>();
  for (const event of view.log) {
    if (event.kind === 'deal' || event.kind === 'pass') continue;
    const group = rounds.get(event.round) ?? [];
    group.push(event);
    rounds.set(event.round, group);
  }
  return (
    <details onToggle={event => {
      // 展开单轮明细时也会派发 toggle，不能让子节点提前恢复计时。
      if (event.target === event.currentTarget) setReviewOpen(event.currentTarget.open);
    }} className="group/review mb-3 rounded-lg border border-brass-500/30 bg-black/30 text-xs text-amber-100/80">
      <summary className="cursor-pointer px-3 py-2.5 text-brass-400">
        本局复盘 · {view.round} 轮{daily && ' · 每日挑战 ' + daily}
        {view.phase === 'round_end' && view.me.alive && <span className="ml-2 hidden text-amber-200/75 group-open/review:inline">计时已暂停</span>}
      </summary>
      <div className="grid grid-cols-2 gap-2 px-3 pb-3">
        <div>诈唬成功率<strong className="block text-sm text-amber-100">
          {complete ? ratio(accepted.length, accepted.length + caught) : '旧档记录不全'}
        </strong></div>
        <div>质疑准确率<strong className="block text-sm text-amber-100">{ratio(correct, attempts)}</strong></div>
      </div>
      <Highlights view={view} correct={correct} />
      <div className="max-h-[32dvh] overflow-y-auto overscroll-contain border-t border-brass-500/20 px-3 py-2">
        {[...rounds].reverse().map(([round, events]) => (
          <details key={round} open={round === view.round} className="mb-1">
            <summary className="cursor-pointer py-1 text-brass-400">第 {round} 轮</summary>
            <ol className="space-y-1 pb-2 leading-relaxed">
              {events.map(e => <li key={e.seq} className={e.seat === view.seat ? 'text-amber-100' : ''}>
                {e.act && <b className="mr-1 text-brass-400">{({taunt:'挑衅',plead:'示弱',calm:'故作镇定',silent:'沉默'})[e.act]}{e.cheer?' · 起哄':''}</b>}
                {e.text}{e.kind === 'reveal' && e.cards && (
                  <span className="ml-2 text-brass-400">{e.cards.map(c => c.rank === 'JOKER' ? '王' : c.rank).join(' ')}</span>
                )}
                {passed.has(e.seq) && <b className="ml-2 text-emerald-300">诈唬成功</b>}
              </li>)}
            </ol>
          </details>
        ))}
      </div>
    </details>
  );
}
