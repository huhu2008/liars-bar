import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
/** 固定单挑手牌，实际执行两次出牌及一次质疑，经正式结算读取复盘与持久层。 */
async function verify(width) {
  const page = await browser.newPage({viewport:{width,height:820}});
  try {
    await page.goto(new URL('?probe=1&speed=3.8&turn=60000', process.env.BASE || 'http://localhost:5183/').href);
    if (width === 390) {
      await page.getByRole('button',{name:'每日挑战',exact:true}).click();
      await page.getByText('开始今日挑战').click();
    } else await page.getByRole('button',{name:/入座/}).first().click();
    await page.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
    await page.evaluate(()=>{
      const store=window.__STORE__;
      if(store.getState().voiceOn) store.getState().toggleVoice();
      const game=structuredClone(store.getState().game);
      game.turnSeat=0;
      game.bullets=6;
      game.players.forEach((p,i)=>{p.alive=i<2; p.hand[0].rank=game.targetRank==='Q'?'K':'Q'});
      store.setState({game});
      for(const seat of [0,1]) store.getState().dispatch({t:'PLAY',seat,cardIds:[game.players[seat].hand[0].id]});
    });
    // 在出牌与翻牌间刷新，确认无人质疑的那次诈唬不会丢失。
    if (width === 390) {
      await page.reload();
      await page.getByRole('button',{name:/接着打这一局/}).first().click();
      await page.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
    }
    await page.evaluate(()=>window.__STORE__.getState().dispatch({t:'CHALLENGE',seat:0}));
    const summary=page.getByText(/本局复盘/);
    await summary.click({timeout:25000});
    assert.equal(await page.getByText('100% · 1/1',{exact:true}).count(),2);
    await page.getByText('诈唬成功',{exact:true}).waitFor();
    const stats=await page.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')));
    assert.equal(stats.ids.length,1);
    assert.equal(stats.bluff,true);
    await page.screenshot({path:'/tmp/review-'+width+'.png'});
    await page.getByRole('button',{name:'再来一局'}).click();
    assert.deepEqual(await page.evaluate(()=>window.__STORE__.getState().bluffs.accepted),[]);
    if(width===390) {
      const day=await page.evaluate(()=>window.__STORE__.getState().matchConfig.daily);
      assert.equal(stats.days[day].first.correctChallenges,1);
      assert.equal(stats.days[day].first.won,true);
      // 第二局出局后重新载入结算，不重复计入次数或覆盖首次成绩。
      await page.evaluate(()=>{
        const store=window.__STORE__;
        const game=structuredClone(store.getState().game);
        game.turnSeat=0;
        game.bullets=6;
        game.pendingPlay={seat:1,claimCount:1,cards:[{...game.players[1].hand[0],rank:game.targetRank}]};
        store.setState({game});
        store.getState().dispatch({t:'CHALLENGE',seat:0});
      });
      await page.reload();
      await page.getByRole('button',{name:/接着打这一局/}).first().click();
      await page.getByRole('button',{name:'继续观战'}).waitFor();
      const updated=await page.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')));
      assert.equal(updated.days[day].attempts,2);
      assert.deepEqual(updated.days[day].best,stats.days[day].first);
      assert.deepEqual(updated.days[day].first,stats.days[day].first);
      console.log('每日挑战刷新、重试、首局、最佳、淘汰续局去重通过');
    }
    console.log(width,'成功诈唬、识破、复盘、成就和重开清零通过');
  } finally { await page.close() }
}
try { await verify(390); await verify(1280) } finally { await browser.close() }
