import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

// 独立浏览器上下文，绝不操作用户战绩。
const browser = await chromium.launch({ channel:'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL || 'http://localhost:5183/');
  const result = await page.evaluate(async () => {
    const { archiveReplay, loadReplays, replayFrames } = await import('/src/replay.ts');
    const { useGame, buildMatch } = await import('/src/store.ts');
    const { game, characters } = buildMatch('fox',4);
    const heroes = characters.map(hero => hero.id);
    // 私密实例编号刻意设置为哨兵，连亮牌时也必须只留点数。
    const card = { id:'private-secret', rank:game.targetRank, suit:'H' };
    const log = [...game.log,
      { round:1, kind:'play', seat:0, text:'狡狐 打出 2 张，声明全是 '+game.targetRank, cards:[card] },
      { round:1, kind:'play', seat:1, text:'对手 打出 1 张，声明全是 '+game.targetRank },
    ];
    for (let i=0;i<12;i++) archiveReplay(String(i), heroes,log);
    // 真实结算驱动归档，随后模拟较短续局写入。
    game.log=log;
    game.bullets=6;
    game.turnSeat=2;
    game.pendingPlay={seat:1,claimCount:1,cards:[card]};
    game.players.forEach(p=>{p.alive=p.seat===1 || p.seat===2;});
    useGame.setState({game,characters,matchId:'real'});
    useGame.getState().dispatch({t:'CHALLENGE',seat:2});
    const saved = loadReplays();
    if(saved[0].id!=='real') throw Error('结算没有生成录像');
    archiveReplay('real',heroes,log);
    const list=loadReplays();
    const frames=replayFrames(list[0]);
    return {ids:list.map(row=>row.id), hidden:!JSON.stringify(list).includes('private-secret'),
      first:frames[1].cards, next:frames[2].cards, flip:frames[4].reversal, end:frames.at(-1).kind};
  });
  assert.deepEqual(result,{ids:['real','11','10','9','8','7','6','5','4','3'],hidden:true,first:['',''],next:[''],flip:true,end:'end'});
  await page.reload();
  /** 读取正式存档与生涯，播放完必须逐字节相同。 */
  const snapshot=()=>page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('liars-bar:')).sort());
  const before=await snapshot();
  for (const [width,height] of [[1280,800],[390,844],[320,568],[844,390]]) {
    await page.setViewportSize({width,height});
    const button = name=>page.getByRole('button',{name,exact:true});
    await button('我的战绩').click();
    await button('回放').click();
    const area=page.locator('.table-film');
    // 首次点开回放会按需加载播放器。
    await area.waitFor();
    assert.equal(await area.locator('option').count(),15);
    await button('下一手').click();
    assert.equal(await area.getByLabel('牌背').count(),2);
    await button('下次质疑').click();
    assert.equal(await area.getByLabel('牌背').count(),1);
    await button('下次质疑翻盘').click();
    assert.equal(await area.getByLabel('牌背').count(),0);
    assert.match(await area.locator('p').textContent(),/质疑翻盘/);
    assert.ok(await area.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.screenshot({path:'/tmp/replay-'+width+'.jpg'});
    await button('上一手').click();
    assert.equal(await area.getByLabel('牌背').count(),1);
    await area.getByLabel('回放速度').selectOption('4');
    await button('播放').click();
    await page.waitForFunction(()=>Number(document.querySelector('.table-film input').value)>2);
    await button('暂停').click();
    const slider=area.getByLabel('回放进度');
    const at=await slider.inputValue();
    await page.waitForTimeout(500);
    assert.equal(await slider.inputValue(),at);
    await area.getByLabel('回放场次').selectOption('1');
    assert.equal(await slider.inputValue(),'0');
    await page.keyboard.press('Escape');
    console.log(width,height,'回放、跳转、暂停和切局通过');
  }
  assert.deepEqual(await snapshot(),before);
  // 从 UI 收藏一轮，再写入十二场不同录像，验证原局淘汰之后仍能从独立数据播放。
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('我的战绩');
  await click('回放');
  await click('收藏本轮');
  await page.getByRole('button',{name:'本轮已收藏'}).waitFor();
  await page.keyboard.press('Escape');
  const proof=await page.evaluate(async()=>{
    const {loadReplays,archiveReplay,loadClips,saveRound,validClip,replayFrames}=await import('/src/replay.ts');
    const [clip]=loadClips();
    const events=[{round:1,kind:'eliminate',seat:2,text:'退场'},{round:2,kind:'round',text:'第 2 轮开始 · 目标点数 Q'},
      {round:2,kind:'play',seat:0,text:'打出 1 张',cards:[{id:'private-secret',rank:'K'}]}];
    for(let i=0;i<12;i++){
      archiveReplay('new'+i,clip.heroes,events);
      saveRound(loadReplays()[0],2);
    }
    const records=loadClips();
    return [records.length,loadReplays().some(r=>r.id==='real'),JSON.stringify(records).includes('private-secret'),
      replayFrames(records[0])[0].counts[2],validClip({...clip,seed:1}),validClip({...clip,steps:[...clip.steps,{round:1,kind:'play',text:'',faces:['K']}]})];
  });
  assert.deepEqual(proof,[13,false,false,-1,false,false]);
  await page.reload();
  await click('我的战绩');
  await click('回放');
  await click('收藏片段（13）');
  await page.getByLabel('回放场次').selectOption('12');
  await click('下次质疑翻盘');
  assert.match(await page.locator('.table-film p').innerText(),/质疑翻盘/);
  await click('删除片段');
  await click('确认删除');
  await page.getByRole('button',{name:'收藏片段（12）'}).waitFor();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:clips:v1')).length),12);
  console.log('13 段收藏、原局淘汰、重新加载、独立播放、删除和保密校验通过');
  assert.deepEqual(errors,[]);
  console.log('十局上限、结算、去重、隐藏信息和战绩隔离通过');
} finally { await browser.close(); }
