import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [], bad = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 120)));
p.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().split('/').slice(-2).join('/')}`); });
await p.goto('https://huhu2008.github.io/liars-bar/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(4000);
const info = await p.evaluate(() => ({
  title: document.title,
  chars: ['狐','鸦','猪','猫','法','浪'].filter(g => document.body.innerText.includes(g)),
  canvas: !!document.querySelector('canvas'),
  root: document.getElementById('root')?.innerHTML.length,
}));
await p.screenshot({ path: '/tmp/pages-live.png' });
console.log('标题:', info.title);
console.log('角色:', info.chars.join(' ') || '无');
console.log('canvas:', info.canvas, '| root:', info.root);
console.log('错误:', errs.length ? errs.slice(0,2) : '无');
console.log('4xx:', bad.length ? bad.slice(0,3) : '无');
await b.close();
