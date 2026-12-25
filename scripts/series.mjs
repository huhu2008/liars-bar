import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
const base = new URL('?probe=1&speed=3.8&turn=650000',process.env.GAME_URL || 'http://localhost:5183/');

/** 使用真实质疑指令结束本局，指定仍在场的座位，避免随机空枪。 */
async function finish(page, live, winner, challenger) {
  await page.evaluate(({ live, winner, challenger }) => {
    const store = window.__STORE__;
    const game = structuredClone(store.getState().game);
    game.turnSeat = challenger;
    game.bullets = 6;
    game.players.forEach(p => { p.alive = live.includes(p.seat) });
    const card = game.players[winner].hand[0];
    game.pendingPlay = { seat: winner, claimCount: 1, cards: [{ ...card, rank: game.targetRank }] };
    store.setState({game});
    store.getState().dispatch({t:'CHALLENGE',seat:challenger});
  }, {live, winner, challenger});
  await page.getByRole('dialog',{name:'本轮结算'}).waitFor();
}

/** 比较随机补位后实际出场的人、难度、存档比分和重新洗牌结果。 */
async function state(page) {
  await page.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
  return page.evaluate(()=>{
    const { game, characters, matchConfig, seriesWins, bluffs, records }=window.__STORE__.getState();
    return { seats: characters.map(c=>c.id), names: game.players.map(p=>p.name),
      seed: game.seed, matchConfig, seriesWins, bluffs:{double:false,...bluffs}, won: records.map(r=>r.won) };
  });
}

/** 在再战过程中验证胜负记分、保存与重开，窗口宽度决定使用手机或桌面记录入口。 */
async function run(width) {
  const page = await browser.newPage({viewport:{width,height:844},hasTouch:width<600});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const button = name => page.getByRole('button',{name,exact:typeof name==='string'}).first();
  const dialog = page.getByRole('dialog',{name:'本轮结算'});
  const replay = dialog.getByRole('button',{name:'原班再战'});
  try {
    await page.goto(base.href);
    // 单独验证缺失、损坏或跨桌比分不可导入，并覆盖单挑时无胜者的中途结算。
    const check = await page.evaluate(async () => {
      const { restoreSeries, seriesAfter } = await import('/src/data/series.ts');
      return [restoreSeries(undefined,2),restoreSeries([1,-1],2),restoreSeries([1,2],3),
        restoreSeries([1,2],2,'2026-12-17'),seriesAfter([2,1],2,{phase:'round_end',winnerSeat:null}),
        seriesAfter([2,1],2,{phase:'game_end',winnerSeat:1})];
    });
    assert.deepEqual(check,[[],[],[],[],[2,1],[2,2]]);
    await button('骗子牌桌').click();
    await page.getByText(/自选对手/).first().click();
    await page.getByText('高手',{exact:true}).click();
    await page.getByRole('dialog').getByText('鸦先生',{exact:true}).click();
    await button('确定设置').click();
    await button('酒馆悬赏').click();
    await button('请君入套').click();
    await button('回到骗子牌桌').click();
    await button(/入座/).click();
    const first=await state(page);
    assert.equal(first.matchConfig.difficulty,'hard');
    assert.equal(first.matchConfig.contract,'bait');
    assert.deepEqual(first.matchConfig.opponents,['raven']);
    await page.evaluate(()=>{
      const st=window.__STORE__.getState();
      if(st.voiceOn) st.toggleVoice();
      st.rematch();
    });
    assert.deepEqual(await state(page),first);
    await finish(page,[0,1],0,1);
    await replay.scrollIntoViewIfNeeded();
    await page.screenshot({path:'/tmp/series-'+width+'.png'});
    assert.equal(await dialog.getByLabel('系列胜场').getByText('1 胜',{exact:true}).count(),1);
    await replay.click();
    await dialog.waitFor({state:'hidden'});
    const second=await state(page);
    assert.deepEqual(second.seriesWins,[1,0,0,0]);
    assert.deepEqual(second.seats,first.seats);
    assert.deepEqual(second.names,first.names);
    assert.deepEqual(second.matchConfig,first.matchConfig);
    assert.notEqual(second.seed,first.seed);
    assert.deepEqual(second.bluffs.accepted,[]);
    await page.reload();
    await button(/接着打这一局/).click();
    assert.deepEqual(await state(page),second);
    if(width<600) {
      await button('更多操作').click();
      await page.getByRole('menuitem',{name:'牌桌记录'}).click();
    } else await button(/记录/).click();
    await page.getByLabel('系列胜场').getByText('1 胜',{exact:true}).waitFor();
    if(width<600) await button('继续对局').click();
    // 真人先出局但胜者还未诞生，直接再战时本局只计个人负场。
    await finish(page,[0,1,2,3],1,0);
    await dialog.getByText(/胜负未定/).waitFor();
    await replay.click();
    await dialog.waitFor({state:'hidden'});
    const third=await state(page);
    assert.deepEqual(third.seriesWins,second.seriesWins);
    assert.deepEqual(third.won,[true,false]);
    await finish(page,[0,2],2,0);
    await replay.click();
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual((await state(page)).seriesWins,[1,0,1,0]);
    await page.evaluate(()=>window.__STORE__.getState().restart());
    assert.deepEqual((await state(page)).seriesWins,[]);
    await page.evaluate(()=>window.__STORE__.getState().backToSelect());
    await button('酒馆悬赏').click();
    await button('开始今日挑战').click();
    await state(page);
    await finish(page,[0,1],1,0);
    assert.equal(await replay.count(),0);
    assert.equal(await dialog.getByLabel('系列胜场').count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,'再战座次、洗牌、个人与电脑胜场、出局未决、续局、重开和每日隔离通过');
  } finally { await page.close() }
}
try { await Promise.all([run(390),run(1280)]); } finally { await browser.close() }
