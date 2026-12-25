import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
const url=new URL('?probe=1&speed=3.8',process.env.BASE || 'http://localhost:5183/');

/** 屏蔽开发服务器热更新，确保一轮浏览器验收始终使用同一版代码。 */
async function pageFor(width) {
  const page=await browser.newPage({viewport:{width,height:780}});
  page.setDefaultTimeout(8000);
  await page.routeWebSocket(/.*/,()=>{});
  await page.goto(url.href);
  return page;
}
/** 从选角进入独立骰子桌，反复抬到全桌最大叫价，验证开盅和出局。 */
async function dice(width) {
  const p=await pageFor(width);
  const open=p.getByRole('button',{name:'骗子骰子'});
  await open.click();
  const dialog=p.getByRole('dialog',{name:'骗子骰子'});
  const button=name=>dialog.getByRole('button',{name});
  // 初次摇盅时包括玩家自己的三骰也必须隐藏，只能通过偷看来确认。
  assert.equal(await dialog.getByRole('img',{name:'未揭晓'}).count(),12);
  await button(/偷看/).click();
  assert.equal(await dialog.getByRole('img',{name:'未揭晓'}).count(),9);
  const own=dialog.locator('.my-dice [role=img]');
  const points=await own.evaluateAll(items=>items.map(el=>el.getAttribute('aria-label')));
  assert.equal(points.length,3);
  assert(points.every(text=>/^[1-6] 点$/.test(text)));
  await button(/盖盅/).click();
  assert.equal(await dialog.getByRole('img',{name:'未揭晓'}).count(),12);
  await button(/偷看/).click();
  assert.deepEqual(await own.evaluateAll(items=>items.map(el=>el.getAttribute('aria-label'))),points);
  await button(/盖盅/).click();
  assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  assert.equal(await button('质疑开盅').isDisabled(),true);
  await p.screenshot({path:'/tmp/six-dice-'+width+'.jpg'});
  for(let round=1;round<=3;round++) {
    // 以全桌骰数叫六点，对手必然质疑。
    await button('增加数量').evaluate(el=>{for (let i=0;i<12;i++) if(!el.disabled) el.click()});
    await dialog.locator('.dice-room[data-rolling=false]').waitFor();
    while(await button('增加数量').isEnabled()) await button('增加数量').click();
    await button('6 点').click();
    await button(/^叫 /).click();
    if(round===1) {
      await button('关闭').click();
      await open.click();
    }
    await dialog.getByText(/开盅 · 实有/).waitFor();
    assert.equal(await dialog.getByRole('img',{name:'未揭晓'}).count(),0);
    if(round<3) await button('下一轮掷骰').click();
  }
  await button('再掷一局').click();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:dice:v1')).played),1);
  assert.equal(await p.evaluate(()=>localStorage.getItem('liars-bar:save')),null);
  await p.close();
  console.log(width,'骰子桌通过');
}
/** 从真实牌桌设置开局，构造只差一次质疑的终盘，验证结算与继续。 */
async function run(mode,width) {
  const p=await pageFor(width);
  await p.getByRole('button',{name:/牌桌设置/}).click();
  await p.getByRole('dialog').getByText(mode,{exact:true}).click();
  await p.getByRole('button',{name:'确定设置'}).click();
  await p.getByRole('button',{name:/入座/}).first().click();
  await p.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
  // 等待真实计时起表，验证画面、计时器与冻结规则一致。
  await p.waitForFunction(()=>window.__STORE__.getState().deadline!==null);
  const timing=await p.evaluate(async()=>{
    const {turnLimit}=await import('/src/data/modes.ts');
    const {gameNow}=await import('/src/gameClock.ts');
    const s=window.__STORE__.getState();
    return [s.deadline-gameNow(),turnLimit(s.matchConfig,30000)];
  });
  assert.ok(Math.abs(timing[0]-timing[1])<1800,JSON.stringify(timing));
  const rows=await p.evaluate(async()=>{
    const store=window.__STORE__;
    const modes=await import('/src/data/modes.ts');
    const out=[];
    for (let i=0;i<7;i++) {
      const s=store.getState(),g=structuredClone(s.game),config=s.matchConfig;
      out.push({players:g.players.length,enemy:s.characters[1].id,level:config.difficulty,time:modes.turnLimit(config,30000),increment:g.emptyIncrement,...modes.specialRecord(config.mode)});
      if(i===6)break;
      const winner=i===5 ? 1 : 0;
      g.players.forEach(x=>{x.alive=x.seat<2});
      g.bullets=6;g.turnSeat=1-winner;
      g.pendingPlay={seat:winner,cards:[{...g.players[winner].hand[0],rank:g.targetRank}],claimCount:1};
      store.setState({game:g});
      store.getState().dispatch({t:'CHALLENGE',seat:g.turnSeat});
      store.getState().restart();
    }
    return out;
  });
  assert.equal(rows[6].wins,0);
  assert.equal(rows[6].best,5);
  if(mode==='双人巡回赛') {
    assert.ok(rows.every(row=>row.players===2));
    assert.equal(new Set(rows.slice(0,5).map(row=>row.enemy)).size,5);
    assert.equal(rows[5].enemy,rows[0].enemy);
  }
  if(mode==='无尽酒馆') {
    assert.deepEqual(rows.map(row=>row.time),[30,28,26,24,22,20,30].map(n=>n*1000));
    assert.equal(rows[5].increment,2);
    assert.equal(rows[6].increment,1);
    assert.deepEqual(rows.slice(0,3).map(row=>row.level),['easy','standard','hard']);
  }
  if(mode==='每周变局') {
    const weeks=await p.evaluate(async()=>{
      const {localWeek,turnLimit,emptyIncrement}=await import('/src/data/modes.ts');
      return [1,8,15,22].map(day=>{
        const config={mode:'weekly',week:localWeek(new Date(2026,5,day))};
        return [turnLimit(config,30000),emptyIncrement(config)].join('/');
      });
    });
    assert.equal(new Set(weeks).size,3);
    assert.equal(weeks[0],weeks[3]);
  }
  await p.close();
  console.log(width,mode,'通过');
}
try {
  for(const width of [390,1280]) {
    if(!process.env.CARDS_ONLY) await dice(width);
    if(!process.env.DICE_ONLY) for(const mode of ['双人巡回赛','无尽酒馆','每周变局']) await run(mode,width);
  }
} finally {await browser.close()}
