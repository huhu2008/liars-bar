import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

/** 只读取正式局的数据，确认推理练习从未触碰正式成绩和存档。 */
async function snapshot(page) {
  return page.evaluate(() => ['save', 'records', 'career:v1'].map(k => localStorage.getItem('liars-bar:' + k)));
}

/** 用真实插图重新清点已知牌，校验按钮判断、重试、刷新及十八道题的可达性。 */
async function verify(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.BASE || 'http://localhost:5183/');
  const before = await snapshot(page);
  const dialog = page.getByRole('dialog', { name: '两分钟练习桌' });
  /** 通过选角页进入题目，避免测试直接修改组件状态。 */
  async function enter() {
    await page.getByRole('button', { name:'两分钟练习桌' }).click();
    await dialog.getByRole('button', { name:'残局推理' }).click();
  }
  await enter();
  const expected = [false,true,false,true,true,false,true,false,false,true,true,false,false,true,true,false,true,false];
  for (const [i, impossible] of expected.entries()) {
    assert.equal(await dialog.getByText(/最多能凑/).count(), 0);
    const text = await dialog.innerText();
    const [, claim, target] = text.match(/说是\s*(\d) 张 ([QKA])/);
    const known = await dialog.locator('img').evaluateAll(imgs => imgs.map(img => img.alt === '赖子' ? '王' : img.alt.slice(-1)));
    for (const rank of ['A','K','Q','王']) assert.ok(known.filter(r => r === rank).length <= (rank === '王' ? 2 : 6));
    const available = 8 - known.filter(r => r === target || r === '王').length;
    assert.equal(available < Number(claim), impossible);
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const choice = impossible ? '必假' : '仍有可能为真';
    if (i === 0) {
      await dialog.getByRole('button', { name:'必假' }).click();
      await dialog.getByText(/再想一想/).waitFor();
      await dialog.getByRole('button', { name:'重试本题' }).click();
    }
    await dialog.getByRole('button', { name:choice }).click();
    await dialog.getByText(/答对了/).waitFor();
    assert.match(await dialog.innerText(),new RegExp('= ' + available + ' 张。'));
    if (i === 2 && !process.env.CI) await page.screenshot({ path:'/tmp/deduction-' + width + '.png' });
    await dialog.getByRole('button', { name:i === expected.length-1 ? '从头复习' : '下一题' }).click();
    if (i === 2) {
      await page.reload();
      await enter();
      await dialog.getByText('第 4 / 18 题').waitFor();
    }
  }
  await page.reload();
  await enter();
  await dialog.getByText('首次答对 17 · 已答 18 / 18').waitFor();
  assert.deepEqual(await snapshot(page), before);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width + '×' + height + ' 十八题牌数、判断、重试、刷新、成绩和正式数据隔离通过');
}

const browser = await chromium.launch({ channel:'chrome' });
try {
  for (const [width, height] of [[1280,800],[390,844],[320,568],[844,390]]) await verify(browser,width,height);
} finally { await browser.close(); }
