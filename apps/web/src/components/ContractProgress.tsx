import { useFx } from '../fx';
import { contractProgress, type PlayerView } from '@liars/engine';
import { CONTRACT_HINTS, CONTRACTS } from '../data/matchSetup';
import { useGame } from '../store';

/** 牌桌和结算共享演出层的可见日志，结算时再展示完整目标与印章。 */
export function ContractProgress({ view, receipt = false }: { view: PlayerView; receipt?: boolean }) {
  const fx = useFx();
  const id = useGame(s => s.matchConfig.contract);
  const double = useGame(s => !!s.bluffs.double);
  if (!id) return null;
  const { count, target, done } = contractProgress(id, view.log, double);
  const text = CONTRACTS[id] + ' ' + count + '/' + target;
  if (!receipt) return (
    <span title={CONTRACT_HINTS[id]} className={'whitespace-nowrap border-l border-amber-200/30 pl-1.5 text-[10px] ' +
      (done ? 'text-emerald-300' : 'text-amber-200')}>{done && '✓ '}{text}</span>
  );
  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-brass-500/30 bg-black/50 px-3 py-2 text-xs">
      <div><b className="text-brass-400">委托 · {text}</b>
        <p className="mt-1 text-amber-100/75">{CONTRACT_HINTS[id]}</p>
      </div>
      {done && <strong className={'-rotate-6 whitespace-nowrap rounded border-2 border-red-400/80 px-2 py-1 tracking-widest text-red-300 ' + (fx === 1 ? 'contract-stamp' : '')}>已完成</strong>}
    </div>
  );
}
