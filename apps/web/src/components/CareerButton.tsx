import {useGame} from '../store';
import {readLadder,specialRecord} from '../data/modes';
import { TitleStrip, Collection, Rivals } from './CareerDetails';
import { lazy, Suspense, useState } from 'react';
import { achievements, careerIsTemporary, loadCareer } from '../career';
import { CHARACTERS, findCharacter } from '../data/characters';
import { CONTRACTS, CONTRACT_HINTS, CONTRACT_IDS } from '../data/matchSetup';
import { ModalDialog } from './ModalDialog';

// 重放、酒窖和双人往事只在打开对应战绩页时加载。
const ReplayPanel=lazy(async()=>({default:(await import('./ReplayPanel')).ReplayPanel}));
const VaultPanel=lazy(async()=>({default:(await import('./VaultPanel')).VaultPanel}));
const PairBook=lazy(async()=>({default:(await import('./PairBook')).PairBook}));

const portraits = import.meta.glob('../assets/roster/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const pages = ['角色战绩', '每日挑战', '委托', '成就', '宿敌', '收藏', '回放', '酒窖'] as const;
type Page = typeof pages[number];

/** 进入面板才读取本机记录，避免选角时反复解析长期账本。 */
export function CareerButton() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="btn-ghost whitespace-nowrap" onClick={() => setOpen(true)}>角色档案</button>
    {open && <CareerPanel close={() => setOpen(false)} />}
  </>;
}

/** 复用酒馆原生模态框，窄屏只滚动内容，始终保留关闭入口。 */
function CareerPanel({ close }: { close: () => void }) {
  const [page, setPage] = useState<Page>('角色战绩');
  const [data,setData] = useState(loadCareer);
  const records=useGame(s=>s.records);
  const ladder=readLadder(),duel=specialRecord('duelSeries'),endless=specialRecord('endless');
  // 旧记录没有成功诈唬或质疑分母，只统计能还原出完整数据的对局。
  const totals=records.reduce((t,r)=>{
    if(Number.isSafeInteger(r.attempts)&&r.attempts!>=r.correctChallenges){
      t.correct+=r.correctChallenges;t.attempts+=r.attempts!;
    }
    if(Number.isSafeInteger(r.passed)&&r.passed!>=0){
      t.passed+=r.passed!;t.bluffs+=r.passed!+r.timesCaught;
    }
    return t;
  },{attempts:0,correct:0,passed:0,bluffs:0});
  /** 样本不足时显示空位，不把从未尝试当作零成功率。 */
  const rate=(wins:number,attempts:number)=>attempts?Math.round(100*wins/attempts)+'%':'—';
  const badges = achievements(data);
  const days = Object.keys(data.days).sort().reverse();
  const matches = Object.values(data.heroes).reduce((sum, hero) => sum + hero.matches, 0);
  const wins = Object.values(data.heroes).reduce((sum, hero) => sum + hero.wins, 0);
  return (
    <ModalDialog label="角色档案" className="fixed inset-0 grid place-items-center bg-black/75 p-3" onClose={close}>
      <section className="panel flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-brass-500/45 text-amber-100 shadow-2xl">
        <header className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
          <h2 className="font-display text-lg text-brass-300">角色档案</h2>
          <span className="text-xs text-amber-100/75">{matches} 局 · {wins} 胜</span>
          <button type="button" className="btn-ghost px-3 text-xs" onClick={close}>关闭</button>
        </header>
        <TitleStrip points={data.renown} />
        <nav aria-label="战绩分类" className="mx-3 grid grid-cols-4 sm:grid-cols-8 border-b border-brass-500/30 text-xs sm:text-sm">
          {pages.map(label => (
            <button key={label} type="button" aria-pressed={label === page} onClick={() => setPage(label)}
              className={`border-b-2 py-2 ${label === page ? 'border-brass-400 text-brass-300' : 'border-transparent text-amber-100/65 hover:text-amber-100'}`}>
              {label}{label === '成就' && ` ${badges.filter(b => b.done).length}/${badges.length}`}
            </button>
          ))}
        </nav>
        <div key={page} className="min-h-0 overflow-y-auto overscroll-contain p-3 text-xs tabular-nums">
          <Suspense fallback={<p role="status">正在翻阅记录…</p>}>
            {page === '回放' && <ReplayPanel />}
            {page === '酒窖' && <VaultPanel />}
            {page === '宿敌' && <PairBook />}
          </Suspense>
          {page === '宿敌' && <Rivals data={data} />}
          {page === '收藏' && <Collection data={data} update={setData} />}
          {page === '角色战绩' && <>
            <section className="mb-3 space-y-2 rounded-lg border border-brass-500/25 bg-black/25 p-3 leading-5">
              <h3 className="text-sm text-brass-300">个人战绩 · 总胜率 {rate(wins,matches)}</h3>
              <p>近 50 局有效记录　诈唬成功 {rate(totals.passed,totals.bluffs)}　识破率 {rate(totals.correct,totals.attempts)}</p>
              <h3 className="border-t border-brass-500/20 pt-2 text-sm text-brass-300">牌桌挑战</h3>
              <p>生涯胜场 {data.route.campaign}/7 · 王冠 × {data.route.crowns}　四人连胜 {data.route.tournament}/3 · 奖杯 × {data.route.cups}</p>
              <p>当前 {ladder.wins} 连胜 · 最佳 {ladder.best}　双人最佳 {duel.best} 连胜</p>
              {endless.played>0&&<p>无尽酒馆旧纪录 · {endless.played} 桌，最佳 {endless.best} 连胜</p>}
            </section>
            <table className="w-full text-right">
              <thead className="text-amber-200/65">
                <tr><th className="text-left">角色</th><th>胜/局</th><th>胜率</th><th>连胜</th><th>最长</th></tr>
              </thead>
              <tbody>
                {CHARACTERS.map(hero => {
                  const row = data.heroes[hero.id];
                  return (
                    <tr className="border-b border-brass-500/15" key={hero.id}>
                      <th scope="row" className="flex items-center gap-2 py-2 text-left font-normal">
                        <img src={portraits[`../assets/roster/${hero.species}.webp`]} alt="" className="h-8 w-7 rounded object-cover object-top sm:h-10 sm:w-9" />
                        {hero.name}
                      </th>
                      <td>{row.wins}/{row.matches}</td>
                      <td className="text-brass-300">{row.matches ? Math.round(row.wins / row.matches * 100) + '%' : '—'}</td>
                      <td>{row.streak}</td><td>{row.longest}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-3 text-amber-100/65">按角色分别累计，旧版未标记角色的战绩不计入。</p>
          </>}
          {page === '每日挑战' && <>
            {days.length === 0 && <p className="py-8 text-center">完成每日挑战后，这里会记下首局和最佳成绩。</p>}
            {days.map(day => {
              const result = data.days[day];
              return (
                <article key={day} className="mb-2 rounded-lg border border-brass-500/20 bg-black/25 p-3">
                  <h3 className="mb-2 flex justify-between text-brass-300"><time>{day}</time><span>{result.attempts} 局</span></h3>
                  {(['first', 'best'] as const).map(key => {
                    const score = result[key];
                    return <p key={key} className="flex flex-wrap justify-between gap-1 py-1">
                      <span>{key === 'first' ? '首局' : '最佳'} · {findCharacter(score.characterId).name}</span>
                      <span>{score.won ? '胜' : '负'} · 识破 {score.correctChallenges} 次</span>
                    </p>;
                  })}
                </article>
              );
            })}
            <p className="text-amber-100/65">胜局优先，胜负相同时比较正确质疑次数。</p>
          </>}
          {page === '委托' && <>
            {CONTRACT_IDS.map(id => (
              <article key={id} className="border-b border-brass-500/15 px-2 py-3">
                <h3 className="flex items-center justify-between text-sm text-brass-300">
                  <span>{CONTRACTS[id]}</span><strong>完成 {data.contracts[id]} 次</strong>
                </h3>
                <p className="mt-1 leading-relaxed text-amber-100/70">{CONTRACT_HINTS[id]}</p>
              </article>
            ))}
            <p className="mt-3 text-amber-100/65">在「牌桌设置」接取委托。普通局结算时记录，胜负不限。</p>
          </>}
          {page === '成就' && badges.map(badge => (
            <article key={badge.title} className="flex items-center gap-3 border-b border-brass-500/15 px-2 py-3">
              <span aria-hidden="true" className={`text-2xl ${badge.done ? 'text-brass-400' : 'text-amber-100/35'}`}>{badge.done ? '◆' : '◇'}</span>
              <div><h3 className="text-sm text-brass-300">{badge.title}</h3><p className="mt-1 text-amber-100/70">{badge.hint}</p></div>
              <span className="ml-auto shrink-0">{badge.done ? '已解锁' : '未解锁'}</span>
            </article>
          ))}
        </div>
        {careerIsTemporary() && <p role="status" className="px-4 pb-3 text-xs text-amber-200">浏览器未能保存，新战绩暂时只在当前页面可用。</p>}
      </section>
    </ModalDialog>
  );
}
