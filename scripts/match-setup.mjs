// 同一浏览器对照自选对手、重开与跨午夜恢复，确保名册和牌局身份始终一致。
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
const url = new URL(process.env.GAME_URL || 'http://localhost:5183/');
url.searchParams.set('probe', '1');
url.searchParams.set('turn', '650000');

/** 只采样开局必要字段，避免音频状态、表情等随机量干扰比较。 */
async function snapshot(page) {
  await page.waitForFunction(() => window.__STORE__?.getState().screen === 'table');
  return page.evaluate(() => {
    const { game, matchConfig, characters, characterId } = window.__STORE__.getState();
    return { matchConfig, characterId, seats: characters.map(c => c.id), seed: game.seed, hands: game.players.map(p => p.hand) };
  });
}

/** 在不同宽度使用真实入口，桌面测试普通桌，手机测试每日桌。 */
async function check(daily) {
  const page = await browser.newPage({ viewport: daily ? { width: 390, height: 844 } : { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // 固定本机日历日期，模拟在第二天零点之后再次打开页面。
  await page.clock.setFixedTime(new Date(2026, 11, 17, 23, 55));
  await page.goto(url.href);
  // 对照两天的挑战，并模拟旧存档、换角色和缩桌时遗留的重复座位。
  const plans = await page.evaluate(async () => {
    const { tableSetup, normalizeConfig } = await import('/src/data/matchSetup.ts');
    const day = '2026-12-17';
    const current = tableSetup('cat', 2, { daily: day, difficulty: 'hard', opponents: ['fox'], contract: 'detect' });
    const retry = tableSetup('mage', 3, { daily: day, difficulty: 'easy', opponents: [] });
    const tomorrow = tableSetup('cat', 4, { daily: '2026-12-18' });
    return {
      dailyContract: current.config.contract,
      badContract: normalizeConfig({ contract: '__proto__' }, 'fox', 4).contract,
      current: current.seed, retry: retry.seed, tomorrow: tomorrow.seed,
      seats: current.characters.map(c => c.id), retrySeats: retry.characters.map(c => c.id),
      legacy: normalizeConfig(undefined, 'fox', 4),
      fixed: normalizeConfig({ opponents: ['bad', 'fox', 'cat', 'cat', 'mage', 'boar'] }, 'fox', 3),
    };
  });
  assert.equal(plans.dailyContract, undefined);
  assert.equal(plans.badContract, undefined);
  assert.equal(plans.current, plans.retry);
  assert.notEqual(plans.current, plans.tomorrow);
  assert.deepEqual(plans.seats, plans.retrySeats);
  assert.deepEqual(plans.legacy, { difficulty: 'standard', opponents: [] });
  assert.deepEqual(plans.fixed.opponents, ['cat', 'mage']);
  // 正式入座前，从页面可访问名称查找真实控件。
  const button = name => page.getByRole('button', { name }).first();
  await button(daily ? '每日挑战' : /牌桌设置/).click();
  const modal = page.getByRole('dialog');
  if (daily) {
    await modal.getByText('开始今日挑战').click();
  } else {
    await modal.getByText('双重诈唬').click();
    await modal.getByText('高手', { exact: true }).click();
    await modal.getByText('鸦先生', { exact: true }).click();
    await modal.getByText('确定设置').click();
    await button(/入座/).click();
  }
  const before = await snapshot(page);
  assert.equal(new Set(before.seats).size, 4);
  assert.equal(before.matchConfig.difficulty, daily ? 'standard' : 'hard');
  assert.equal(before.matchConfig.contract, daily ? undefined : 'double');
  assert.equal(before.characterId, before.seats[0]);
  if (daily) assert.equal(before.matchConfig.daily, '2026-12-17');
  else assert.equal(before.seats[1], 'raven');
  await page.clock.setFixedTime(new Date(2026, 11, 18, 0, 1));
  await page.reload();
  await button(/接着打这一局/).click();
  assert.deepEqual(await snapshot(page), before);
  await page.evaluate(() => window.__STORE__.getState().restart());
  const retry = await snapshot(page);
  if (daily) assert.deepEqual(retry, before);
  else {
    assert.deepEqual(retry.matchConfig, before.matchConfig);
    assert.equal(retry.seats[1], 'raven');
    assert.equal(new Set(retry.seats).size, 4);
  }
  assert.deepEqual(errors, []);
  console.log(daily ? '手机每日桌跨日续局和重开保持阵容、种子、牌序' : '桌面高手桌自选、随机补位、续局和重开通过');
  await page.close();
}

try {
  await check(false);
  await check(true);
} finally {
  await browser.close();
}
