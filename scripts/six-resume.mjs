import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser=await chromium.launch({channel:'chrome'});
const url=new URL('?probe=1&speed=3.8',process.env.GAME_URL || 'http://localhost:5183/');

/** 读取实际手牌投影中可点中的位置，避开邻牌与演法按钮。 */
async function hitPoints(page) {
  return page.evaluate(()=>[...document.querySelectorAll('[data-card]')].slice(0,2).map(card=>{
    const matrix=new DOMMatrix(card.style.getPropertyValue('--hand-pose'));
    for(const y of [40,22,60,10,78]) for(const x of [14,24,8,31,5,44,50]) {
      const pt=matrix.transformPoint(new DOMPoint(x,y));
      const xy={x:pt.x/pt.w,y:pt.y/pt.w};
      if(document.elementFromPoint(xy.x,xy.y)===card) return xy;
    }
    throw Error('找不到可触摸的牌面 '+card.dataset.card);
  }));
}

/** 同时校验当前游戏状态和真实持久化内容，不以画面切换代替续局验证。 */
async function snapshot(page) {
  return page.evaluate(()=>{
    const {selected,act,matchId}=window.__STORE__.getState();
    const saved=JSON.parse(localStorage.getItem('liars-bar:save'));
    return {selected,act,matchId,storedIds:saved.selected,storedAct:saved.act,remaining:saved.remainingMs};
  });
}

/** 每次滑动都先清空两张已选牌，确认演法随之清空，再用真实中断恢复。 */
async function slide(page,client,kind,width,height) {
  const before=await snapshot(page);
  const [start,end]=await hitPoints(page);
  const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  await touch('touchStart',start);
  await touch('touchMove',end);
  await page.waitForFunction(()=>!window.__STORE__.getState().selected.length,null,{timeout:2500});
  assert.equal((await snapshot(page)).act,null);
  if(kind==='cancel') await touch('touchCancel');
  else {
    await page.setViewportSize({width:width+18,height:height-10});
    await page.waitForFunction(()=>window.__STORE__.getState().selected.length===2);
    await touch('touchEnd');
  }
  await page.waitForFunction(()=>window.__STORE__.getState().act==='plead');
  const after=await snapshot(page);
  assert.deepEqual(after.selected,before.selected);
  assert.equal(after.act,before.act);
  assert.deepEqual(after.storedIds,before.selected);
  assert.equal(after.storedAct,before.act);
  console.log(width,kind,'手势撤回后选牌、演法与存档一致');
}

/** 只让保存当前对局的写操作失败，确认提示出现、旧数据未变，恢复后可继续写入。 */
async function quota(page) {
  const old=await page.evaluate(()=>{
    const raw=localStorage.getItem('liars-bar:save');
    const original=Storage.prototype.setItem;
    window.restoreWrites=()=>{Storage.prototype.setItem=original};
    Storage.prototype.setItem=function(key,value) {
      if(key==='liars-bar:save') throw new DOMException('存储测试','QuotaExceededError');
      return original.call(this,key,value);
    };
    return raw;
  });
  await page.keyboard.press('3');
  const warning=page.getByRole('alert').filter({hasText:/保存失败/});
  await warning.waitFor();
  assert.equal((await snapshot(page)).selected.length,3);
  assert.equal(await page.evaluate(()=>localStorage.getItem('liars-bar:save')),old);
  await page.evaluate(()=>window.restoreWrites());
  await warning.click();
  await warning.waitFor({state:'detached'});
  await page.locator('[data-act=calm]').click();
  const updated=await snapshot(page);
  assert.equal(updated.storedAct,'calm');
  assert.deepEqual(updated.storedIds,updated.selected);
}

/** 使用正式剧场桌的 UI 选牌、指定演法、刷新并从名册继续。 */
async function verify(width,height) {
  const page=await browser.newPage({viewport:{width,height},isMobile:width<768,hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.routeWebSocket(/.*/,()=>{});
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'}).first();
  try {
    await page.goto(url.href);
    // 旧版戏精桌保留存档续玩，首页不再提供独立模式按钮。
    await page.waitForFunction(()=>!!window.__STORE__);
    await page.evaluate(()=>window.__STORE__.getState().chooseCharacter('fox',4,{mode:'theater',difficulty:'standard',opponents:[]}));
    await page.waitForFunction(()=>window.__STORE__?.getState().deadline!=null);
    await page.keyboard.press('1');
    await page.keyboard.press('2');
    await page.locator('[data-act=plead]').click();
    const first=await snapshot(page);
    assert.equal(first.selected.length,2);
    assert.equal(first.act,'plead');
    assert.deepEqual(first.storedIds,first.selected);
    // 确保至少消耗两秒时间，能区分真实恢复与重新给满时间。
    await page.waitForFunction(start=>JSON.parse(localStorage.getItem('liars-bar:save')).remainingMs<start-2000,first.remaining);
    const before=await snapshot(page);
    await page.reload();
    await button(/接着打这一局/).waitFor();
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:save')));
    assert.ok(saved.remainingMs<=before.remaining && saved.remainingMs>0);
    await button(/接着打这一局/).click();
    await page.waitForFunction(()=>window.__STORE__.getState().deadline!=null);
    const after=await snapshot(page);
    assert.equal(after.matchId,first.matchId);
    assert.equal(after.act,'plead');
    assert.deepEqual(after.selected,first.selected);
    assert.ok(Math.abs(saved.remainingMs-after.remaining)<1300,JSON.stringify({saved:saved.remainingMs,after}));
    assert.equal(await page.locator('[data-act=plead]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-card][aria-pressed=true]').count(),2);
    console.log(width,'刷新前后剩余毫秒',saved.remainingMs,after.remaining,'选牌与演法恢复');
    await page.waitForFunction(()=>document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
    await page.waitForTimeout(550);
    const client=await page.context().newCDPSession(page);
    await slide(page,client,'cancel',width,height);
    await page.waitForTimeout(450);
    await slide(page,client,'resize',width,height);
    await quota(page);
    assert.deepEqual(errors,[]);
    console.log(width,'配额异常保留旧快照、警告和恢复写入通过');
  } finally { await page.close(); }
}

try {
  for(const [w,h] of [[390,844],[1280,800]]) await verify(w,h);
} finally { await browser.close(); }
