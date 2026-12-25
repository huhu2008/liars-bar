import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// 真正触摸窄屏入口并进入同一局，使用正式的选牌和计时流程。
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = new URL(process.env.GAME_URL ?? 'http://localhost:5183/');
  url.searchParams.set('probe', '1');
  url.searchParams.set('turn', '45000');
  url.searchParams.set('speed', '2');
  await page.goto(url.href);
  await page.getByRole('button', { name: /入座/ }).first().tap();
  const notice = page.getByTestId('table-notice');
  await page.waitForFunction(() => window.__STORE__?.getState().deadline != null, null, { timeout: 60000 });
  assert.match(await notice.innerText(), /轮到你了/);
  await page.keyboard.press('1');
  const selected = await page.evaluate(() => window.__STORE__.getState().selected);
  assert.equal(selected.length, 1);

  /** 验证从移动菜单打开的确实是原生模态层。 */
  async function openHistory() {
    await page.getByRole('button', { name: '更多操作' }).tap();
    await page.getByRole('menuitem', { name: '牌桌记录' }).tap();
    const dialog = page.getByRole('dialog', { name: '牌桌记录' });
    await dialog.waitFor();
    return dialog;
  }

  const dialog = await openHistory();
  const counter = dialog.getByTestId('card-counter-row');
  assert.equal(await counter.count(), 4);
  const counts = await counter.evaluateAll(rows => rows.map(row => Number(row.dataset.mine)));
  assert.equal(counts.reduce((a, b) => a + b, 0), 5);
  const history = await dialog.innerText();
  const entries = await page.evaluate(() => window.__STORE__.getState().game.log.map(entry => entry.text));
  for (const entry of entries) assert.ok(history.includes(entry), entry);
  const timer = page.locator('[data-mhud=actions] span.font-display');
  const seconds = Number(await timer.innerText());
  await page.keyboard.press('2');
  await page.waitForTimeout(1550);
  assert.equal(Number(await timer.innerText()), seconds);
  if (process.env.RECORDS_SHOT) await page.screenshot({ path: process.env.RECORDS_SHOT });
  // 查阅途中横过手机，仍须保持暂停；返回桌面布局时只挂载一份计数器。
  await page.setViewportSize({ width: 1024, height: 720 });
  assert.equal(await page.getByTestId('card-counter').count(), 1);
  await page.getByRole('button', { name: '继续对局' }).tap();
  await page.waitForTimeout(1250);
  assert.ok(Number(await timer.innerText()) < seconds);
  assert.deepEqual(await page.evaluate(() => window.__STORE__.getState().selected), selected);
  await page.getByRole('button', { name: /^记牌/ }).tap();
  assert.equal(await page.getByTestId('card-counter-row').count(), 4);
  await page.getByRole('button', { name: /^记录/ }).tap();
  await page.locator(".panel").getByText(entries[0]).first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  console.log('手机记牌四行、全部公开记录、选牌保持、计时暂停恢复通过');

  // 通过正式引擎出最后一手，在按键解锁后确认提示；随后检查玩家被质疑的演出前段。
  await page.evaluate(() => {
    const store = window.__STORE__;
    const game = structuredClone(store.getState().game);
    const last = game.players.at(-1);
    last.hand = last.hand.slice(0, 1);
    game.turnSeat = last.seat;
    game.pendingPlay = null;
    game.roundWinnerSeat = null;
    store.setState({ game });
    store.getState().dispatch({ t: 'PLAY', seat: last.seat, cardIds: [last.hand[0].id] });
  });
  await page.waitForFunction(() => document.querySelector('[data-testid=table-notice]')?.textContent.includes('最后一次质疑机会'));
  await page.evaluate(() => {
    const store = window.__STORE__;
    const game = structuredClone(store.getState().game);
    game.turnSeat = 1;
    game.pendingPlay = { seat: 0, cards: [game.players[0].hand.pop()], claimCount: 1 };
    game.roundWinnerSeat = null;
    store.setState({ game });
    store.getState().dispatch({ t: 'CHALLENGE', seat: 1 });
  });
  await page.waitForFunction(() => document.querySelector('[data-testid=table-notice]')?.textContent.includes('被质疑'));
  const pending = await openHistory();
  assert.equal(await page.evaluate(() => window.__STORE__.getState().challengeReveal?.turned), 0);
  const result = await page.evaluate(() => window.__STORE__.getState().game.log.findLast(entry => entry.kind === 'reveal').text);
  assert.equal((await pending.innerText()).includes(result), false);
  await page.keyboard.press('Escape');
  await pending.waitFor({ state: 'detached' });
  assert.deepEqual(errors, []);
  console.log('轮到自己、最后一手、被质疑、翻牌前信息隔离通过');
} finally {
  await browser.close();
}
