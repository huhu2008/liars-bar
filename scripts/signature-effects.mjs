import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1140), height: Number(process.env.HEIGHT || 760) } });
// 同步收集浏览器端抛出的错误。
page.on('pageerror', error => failures.push(error.message));

/** 将指定角色放入三个座位，核对他们各自的质疑反应和庆祝。 */
async function setSeats(trio) {
  const { CHARACTERS } = await import('/src/data/characters.ts');
  const characters = [CHARACTERS.find(c => !trio.includes(c.species)), ...trio.map(id => CHARACTERS.find(c => c.species === id))];
  const players = window.auditGame.players.map((p,i) => ({ ...p, name: characters[i].name }));
  window.snap = { ...window.auditGame, players, turnSeat: 0, pendingPlay: null, lastReveal: null };
  window.__STORE__.setState({ characters, game: window.snap, awaitingCardFlip: false, thinkingSeat: null, speakingSeat: null, tenseSeat: null, shotSeat: null, inputLocked: false });
}

const failures = [];
page.on('console',msg=>{ if(msg.type()==='error') failures.push(msg.text().slice(0,250)) });
/** 仅用可公开的牌桌事件驱动角色，不注入任何姿势。 */
async function stage({seat,win}) {
  const game=structuredClone(window.snap);
  const other=seat===1?2:1;
  game.phase=win?'game_end':'round_end';
  game.winnerSeat=win?seat:null;
  game.lastReveal={challengerSeat:seat,playSeat:other,cards:[game.players[other].hand[0]],truthful:!win,punishedSeat:win?other:seat,died:win,bullets:1,chamber:2};
  window.__STORE__.setState({game,awaitingCardFlip:!win,shotSeat:null,challengeReveal:null,revealAt:null});
}
try {
  const base = process.env.GAME_URL || 'http://localhost:5183/';
  await page.goto(base + '?probe=1&turn=650000');
  await page.getByRole('button', { name: /入座/ }).first().click();
  await page.waitForFunction(() => window.__SEL__?.myTurn);
  // 定位当前页面实际使用的 R3F 根节点，不依赖历史构建的哈希。
  await page.evaluate(async () => {
    const deadline = performance.now() + 15000;
    while (performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 80));
      const resource = performance.getEntriesByType('resource').find(r => r.name.includes('/@react-three_fiber.js'));
      if (!resource) continue;
      const fiber = await import(resource.name);
      window.auditScene = [...fiber._roots.values()].map(r => r.store.getState()).find(r => r.scene.getObjectByName('OpponentStack-1'));
      if (!window.auditScene) continue;
      window.auditGame = structuredClone(window.__STORE__.getState().game);
      return;
    }
    throw Error("牌桌场景未就绪");
  });
  for(const trio of [['fox','cat','mage'],['boar','raven','rogue']]){
    await page.evaluate(setSeats,trio);
    await page.waitForTimeout(370);
    await page.waitForFunction(()=>[1,2,3].every(i=>window.auditScene.scene.getObjectByName('OpponentStack-'+i)?.parent.children[0].getObjectByName('EyeSocketLeft')));
    for(const seat of [1,2,3]){
      const id=trio[seat-1];
      await page.evaluate(stage,{seat,win:false});
      await page.waitForTimeout(346);
      const dust=await page.evaluate(id=>window.auditScene.scene.getObjectByName('SignatureDust-'+id)?.children.filter(s=>s.visible).length,id);
      if(['mage','boar','raven'].includes(id)) assert.ok(dust>0,id+' 粒子未触发');
      await page.screenshot({path:'/tmp/signature-'+id+'.jpg'});
      await page.evaluate(stage,{seat,win:true});
      await page.waitForTimeout(1200);
      const raised=await page.evaluate(()=>{
        const actor=window.auditScene.scene.getObjectByName('VictoryTankard');
        return {visible:actor?.visible, y:actor?.getWorldPosition(actor.position.clone()).y};
      });
      console.log(id,dust,raised);
      assert.ok(raised.visible && raised.y>.86);
      await page.screenshot({path:'/tmp/toast-'+id+'.jpg'});
      await page.evaluate(setSeats,trio);
      await page.waitForTimeout(130);
    }
  }
  // 减弱档须减半黑羽实例，并且不能继续重播上一轮已停止的特效。
  await page.evaluate(async()=>{(await import('/src/fx.ts')).setFx(.5)});
  await page.evaluate(stage,{seat:2,win:false});
  await page.waitForTimeout(390);
  assert.equal(await page.evaluate(()=>window.auditScene.scene.getObjectByName('SignatureDust-raven')?.children.length),1);
  await page.evaluate(setSeats,['boar','raven','rogue']);
  await page.waitForTimeout(200);
  await page.evaluate(async()=>{(await import('/src/fx.ts')).setFx(1)});
  await page.evaluate(stage,{seat:0,win:true});
  await page.waitForTimeout(1250);
  assert.ok(await page.evaluate(()=>window.auditScene.scene.getObjectByName('PlayerToast')?.visible));
  assert.ok(await page.evaluate(()=>!window.auditScene.scene.getObjectByName('PlayerCardGrip')));
  await page.screenshot({path:'/tmp/toast-player.jpg'});
  await page.evaluate(async()=>{(await import('/src/fx.ts')).setFx(0)});
  await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>!window.auditScene.scene.getObjectByName('PlayerToast')));
  assert.deepEqual(failures,[]);
  console.log('六人特效、胜者举杯、第一人称举杯与关闭档通过');
} finally {
  console.log(failures.slice(0,3));
  await browser.close();
}
