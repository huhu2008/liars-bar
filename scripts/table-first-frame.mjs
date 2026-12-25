// 在开发服务器阻塞三维模块，检查首帧、输入锁和弹窗暂停的交接。
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.routeWebSocket(/.*/, () => {});
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/three/TableCanvas.tsx*', async route => {
    await gate;
    await route.continue();
  });
  await page.goto(new URL('?probe=1&turn=90000', process.env.BASE || 'http://localhost:5183/').href);
  await page.getByRole('button', { name: /入座/ }).first().click();
  await page.waitForSelector('[data-table-loading]');
  // 采用页面实际加载的模块地址，避免热更新参数不同导致读到另一份时钟。
  await page.evaluate(async () => {
    const entry = performance.getEntriesByType('resource').find(r => r.name.includes('/src/gameClock.ts'));
    window.auditClock = await import(entry.name);
  });
  /** 读取同一时刻的游戏时间、倒计时与选牌状态。 */
  const snapshot = () => page.evaluate(() => {
    const state = window.__STORE__.getState();
    return [window.auditClock.gameNow(), state.deadline, state.selected.length];
  });
  const before = await snapshot();
  await page.keyboard.press('1');
  await page.waitForTimeout(3300);
  assert.deepEqual(await snapshot(), before);
  // 首帧完成只能释放自身的暂停，不得解除设置或后台暂停。
  await page.evaluate(() => window.auditClock.setTableSettingsOpen(true));
  release();
  await page.waitForSelector('[data-table-loading]', { state: 'detached' });
  assert.deepEqual(await snapshot(), before);
  await page.evaluate(() => window.auditClock.setTableSettingsOpen(false));
  await page.waitForFunction(() => window.__STORE__.getState().deadline !== null);
  const [now, deadline] = await snapshot();
  assert(now > before[0] && deadline > now);
  assert.deepEqual(errors, []);
  console.log('慢加载、快捷键锁定、设置暂停和计时恢复通过');
} finally {
  await browser.close();
}
