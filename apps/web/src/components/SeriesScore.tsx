import type { PlayerView } from '@liars/engine';
import { seriesAfter } from '../data/series';
import { useGame } from '../store';

/** 记录页仅展示已打完的上一局比分，当前胜者要等结算面板公开。 */
export function SeriesScore({ view, settlement = false }: { view: PlayerView; settlement?: boolean }) {
  const wins = useGame(s => s.seriesWins);
  const daily = useGame(s => s.matchConfig.daily);
  if (daily || (!settlement && !wins.length)) return null;
  const scores = settlement ? seriesAfter(wins, view.seats.length, view) : wins;
  return (
    <section aria-label="系列胜场" className="mb-2.5 rounded-lg border border-brass-500/25 bg-black/35 px-2.5 py-2 text-xs">
      <h3 className="mb-1 text-brass-400">系列胜场</h3>
      <div className="grid gap-x-4 gap-y-1" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 8rem), 1fr))' }}>
        {view.seats.map(s => (
          <div key={s.seat} className="flex items-baseline justify-between gap-1 text-amber-100/80">
            <span>{s.seat === view.seat ? '你' : s.name}</span>
            <strong className="shrink-0 tabular-nums text-brass-400">{scores[s.seat]} 胜</strong>
          </div>
        ))}
      </div>
      {settlement && view.phase !== 'game_end' && <p className="mt-1.5 text-[11px] text-amber-100/65">胜负未定，现在再战不计本局系列胜场。</p>}
    </section>
  );
}
