import './DeductionQuiz.css';
import { useState } from 'react';
import { COPIES_PER_RANK, JOKER_COPIES, type Card } from '@liars/engine';
import { rounds } from '../data/deductionRounds';
import { CardFace } from './Cards';

const storageKey = 'liars-bar:deduction:v1';
type Scores = (boolean | null)[];
let temporary: Scores | null = null;

/** 按题保存第一次判断，错误答案也必须保留。禁用存储时退回本次页面的记录。 */
function readScores(): Scores {
  if (temporary) return temporary;
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(data)) return rounds.map((_, i) => typeof data[i] === 'boolean' ? data[i] : null);
  } catch { /* 无可恢复的成绩时从空表开始。 */ }
  return rounds.map(() => null);
}

/** 数字和实牌插画并列，窄屏也能准确区分王牌与目标牌。 */
function KnownCards({ label, cards }: { label: string; cards: Card[] }) {
  return <div className="flex items-center justify-between gap-1 py-1">
    <span className="w-12 shrink-0 text-xs text-amber-100/70">{label}</span>
    <div className="flex min-w-0 gap-1">
      {cards.map(card => <CardFace card={card} key={card.id} className="!h-auto !w-[min(10.8vw,52px)] !rounded !aspect-[62/86]" />)}
    </div>
  </div>;
}

/** 独立练习，不调用正式牌局的发牌、计时、战绩或续局逻辑。 */
export function DeductionQuiz() {
  const [scores, setScores] = useState(readScores);
  const [index, setIndex] = useState(() => Math.max(0, scores.indexOf(null)));
  const [correct, setCorrect] = useState<boolean | null>(null);
  const round = rounds[index]!;
  const { target, claim, left, wild, impossible } = round;
  const total = left + wild;

  /** 只写首次判断；复习和重试提供即时反馈，不覆盖原成绩。 */
  function answer(guess: boolean) {
    const hit = guess === impossible;
    setCorrect(hit);
    const latest = readScores();
    if (latest[index] === null) {
      latest[index] = hit;
      try { localStorage.setItem(storageKey, JSON.stringify(latest)); temporary = null; }
      catch { temporary = latest; }
    }
    setScores([...latest]);
  }

  /** 切换题目时重新隐藏上次的算式和结论。 */
  function go(next: number) {
    setCorrect(null);
    setIndex(next);
  }

  return <div className="deduction-quiz text-sm leading-relaxed">
    <div>
    <div className="flex justify-between text-xs text-brass-300">
      <span>第 {index + 1} / {rounds.length} 题</span>
      <span>首次答对 {scores.filter(Boolean).length} · 已答 {scores.filter(s => s !== null).length} / {rounds.length}</span>
    </div>
    <p className="my-2 text-xs leading-relaxed text-amber-100/65">
      每题独立，明牌已从牌堆移出。每种点数有 {COPIES_PER_RANK} 张，另有 {JOKER_COPIES} 张王牌可替代任意点数。
    </p>
    <div className="rounded-lg border border-brass-500/25 bg-emerald-950/50 p-2">
      <KnownCards label="你手里" cards={round.hand} />
      <KnownCards label="已移出" cards={round.visible} />
    </div>
    </div>
    <div>
    <p className="my-3 text-center">{round.speaker}扣下 {claim} 张牌，说是 <b className="text-lg text-brass-300">{claim} 张 {target}</b>。</p>
    <div aria-live="polite">
      {correct === null ? (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost min-h-11 !px-2" type="button" onClick={() => answer(true)}>必假</button>
          <button className="btn-ghost min-h-11 !px-2" type="button" onClick={() => answer(false)}>仍有可能为真</button>
        </div>
      ) : <>
        <div className="mb-3 rounded-lg bg-black/30 p-3 text-xs leading-relaxed">
          <b className={correct ? 'text-emerald-300' : 'text-amber-300'}>{correct ? '答对了' : '再想一想'} · {impossible ? '必假' : '仍有可能为真'}</b>
          <p>{target} 剩 {COPIES_PER_RANK} − {COPIES_PER_RANK - left} = {left} 张，王牌剩 {JOKER_COPIES} − {JOKER_COPIES - wild} = {wild} 张。</p>
          <p>最多能凑 {left} + {wild} = {total} 张。{impossible
            ? '至少有 ' + (claim - total) + ' 张不合点数。'
            : (left < claim ? '至少要用 ' + (claim-left) + ' 张王牌补齐。' : '单靠目标牌就能凑齐。') + '但无法确定对手真的拿到了。'}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost min-h-11 !px-2" type="button" onClick={() => go(index)}>重试本题</button>
          <button className="btn-brass min-h-11 !px-2" type="button" onClick={() => go((index + 1) % rounds.length)}>
            {index + 1 === rounds.length ? '从头复习' : '下一题'}
          </button>
        </div>
      </>}
    </div>
    <p className="mt-2 text-center text-[11px] text-amber-100/55">{temporary ? '成绩仅保留到刷新前' : '重试不改首次成绩'} · 不计入正式战绩</p>
    </div>
  </div>;
}
