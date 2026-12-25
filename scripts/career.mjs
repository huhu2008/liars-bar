// 独立浏览器上下文验证真实存储和选角面板，绝不读写玩家的浏览器配置。
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.goto(process.env.GAME_URL || 'http://localhost:5183/');
  const result = await page.evaluate(async () => {
    const { loadCareer, recordCareer, achievements, careerIsTemporary } = await import('/src/career.ts');
    // 旧战绩与坏数据混合，不能推断无角色标记的胜场。
    localStorage.setItem('liars-bar:records', JSON.stringify([{ won: true }]));
    localStorage.setItem('liars-bar:career:v1', JSON.stringify({ heroes: { fox: { wins: 80 } }, days: { '2026-01-01': null } }));
    const before = loadCareer();
    const daily = '2026-12-16';
    const base = { matchId: 'a', characterId: 'fox', won: false, correctChallenges: 4, successfulBluffs: 0, challengeStreak: 1 };
    recordCareer({ ...base, daily, completedContract: 'detect' });
    recordCareer({ ...base, daily, won: true });
    const afterLoss = achievements(loadCareer()).map(item => item.done);
    recordCareer({ ...base, daily, matchId: 'b', won: true, correctChallenges: 1 });
    recordCareer({ ...base, daily, matchId: 'c', won: true, correctChallenges: 3, successfulBluffs: 1, challengeStreak: 2 });
    recordCareer({ ...base, daily, matchId: 'd', won: true, correctChallenges: 2 });
    recordCareer({ ...base, daily: '2026-12-17', matchId: 'e' });
    // 其他角色胜场不能改变狐狸的连胜，跨过旧记录 50 局的裁剪边界。
    for (const id of ['mage', 'cat', 'raven', 'boar', 'rogue']) {
      const completedContract = id === 'cat' ? 'double' : id === 'mage' ? 'bait' : 'detect';
      recordCareer({ ...base, matchId: id, characterId: id, won: true, completedContract });
      recordCareer({ ...base, matchId: id, characterId: id, won: true, completedContract });
    }
    for (let i = 0; i < 52; i++) recordCareer({ ...base, matchId: String(i), characterId: 'mage' });
    recordCareer({ ...base, daily, completedContract: 'detect' });
    const data = loadCareer();
    // 模拟浏览器暂时拒绝写入，再恢复正常。
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError'); };
    recordCareer({ ...base, matchId: 'temp', characterId: 'cat' });
    const temporary = careerIsTemporary() && loadCareer().heroes.cat.matches === 2;
    Storage.prototype.setItem = write;
    recordCareer({ ...base, matchId: 'persist', characterId: 'cat' });
    return { before, afterLoss, data, badges: achievements(data).map(item => item.done), temporary,
      persisted: !careerIsTemporary() && loadCareer().heroes.cat.matches === 3 };
  });
  assert.equal(result.before.heroes.fox.matches, 0);
  assert.deepEqual(result.before.days, {});
  assert.deepEqual(result.before.contracts, { double: 0, bait: 0, detect: 0 });
  assert.deepEqual(result.data.contracts, { double: 1, bait: 1, detect: 3 });
  assert.deepEqual(result.afterLoss, [false, false, false, false]);
  assert.deepEqual(result.data.heroes.fox, { matches: 5, wins: 3, streak: 0, longest: 3 });
  assert.deepEqual(result.data.days['2026-12-16'], {
    first: { won: false, correctChallenges: 4, characterId: 'fox' },
    best: { won: true, correctChallenges: 3, characterId: 'fox' },
    attempts: 4,
  });
  assert.equal(result.data.days['2026-12-17'].attempts, 1);
  assert.deepEqual(result.badges, [true, true, true, true]);
  assert.ok(result.temporary && result.persisted);
  console.log('战绩去重、每日首局与最佳、四项成就、旧数据隔离和存储降级通过');

  // 刷新后检查真实入口、各分页和原生模态框焦点恢复。
  await page.reload();
  for (const [width, height] of [[1280, 800], [390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const trigger = page.getByRole('button', { name: '我的战绩' });
    await trigger.click({ timeout: 10000 });
    const panel = page.getByRole('dialog', { name: '我的战绩' });
    assert.equal(await panel.getByRole('row').count(), 7);
    assert.ok(await panel.getByText('60%').isVisible());
    for (const name of ['角色战绩', '每日挑战', '委托', '成就']) {
      await panel.getByRole('button', { name, exact: false }).click();
      assert.ok(await panel.evaluate(el => [...el.querySelectorAll('section, nav, section > div')].every(box => box.scrollWidth <= box.clientWidth + 1)));
      if (name === '委托') {
        assert.equal(await panel.getByText('完成 1 次').count(), 2);
        assert.ok(await panel.getByText('完成 3 次').isVisible());
        if (process.env.CONTRACT_SHOTS) await page.screenshot({path: '/tmp/contract-career-' + width + '.png'});
      }
      if (name === '每日挑战') assert.ok(await panel.getByText('胜 · 识破 3 次', { exact: true }).isVisible());
      if (name === '成就') assert.equal(await panel.getByText('已解锁').count(), 4);
    }
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    // 确认委托选择和撤销的草稿语义，确保小屏可滚动到确定按钮。
    const settings = page.getByRole('button', { name: /牌桌设置/ });
    await settings.click();
    const setup = page.getByRole('dialog', { name: '牌桌设置' });
    for (const label of ['双重诈唬', '请君入套', '火眼金睛', '不接委托']) {
      await setup.getByRole('button', { name: label }).click();
      assert.equal(await setup.getByRole('button', { name: label }).getAttribute('aria-pressed'), 'true');
    }
    await setup.getByText('请君入套').click();
    await setup.getByText('确定设置').click();
    await settings.click();
    assert.equal(await setup.getByText('请君入套').getAttribute('aria-pressed'), 'true');
    assert.ok(await setup.locator('section').evaluate(box => box.scrollWidth <= box.clientWidth + 1));
    await setup.getByText('确定设置').scrollIntoViewIfNeeded();
    if (process.env.CONTRACT_SHOTS) await page.screenshot({path: '/tmp/contract-setup-' + width + '.png'});
    await setup.getByText('不接委托').click();
    await page.keyboard.press('Escape');
    await settings.click();
    assert.equal(await setup.getByText('请君入套').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    console.log(`${width}×${height} 战绩面板和委托设置通过`);
  }
} finally {
  await browser.close();
}
