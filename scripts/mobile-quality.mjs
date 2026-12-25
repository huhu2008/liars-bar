import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // 限制浏览器可用的帧率，应用本身仍然从真实经过的时间计算负载。
  await page.addInitScript(()=>{
    window.slow=false;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>raf(time=>{
      if(window.slow) setTimeout(()=>callback(performance.now()),43);
      else callback(time);
    });
  });
  const base=process.env.GAME_URL||'http://localhost:5183/';
  await page.goto(base+'?probe=1&turn=650000');
  const button=name=>page.getByRole('button',{name,exact:true}).first();
  await button('设置').click();
  for(const choice of ['省电','均衡','高画质','自动']) {
    await button(choice).click();
    assert.equal(await button(choice).getAttribute('aria-pressed'),'true');
  }
  await button('关闭设置').click();
  await page.getByRole('button',{name:/入座/}).first().click();
  await page.waitForFunction(()=>window.__SEL__?.myTurn);
  await page.waitForFunction(()=>document.querySelector("[data-card]")?.style.getPropertyValue("--hand-pose"));
  await page.waitForTimeout(1500);
  const sizes=await page.evaluate(async()=>{
    const {setQuality}=await import(performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/quality.ts').name);
    const dpr=()=>document.querySelector('canvas').width/innerWidth;
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    /** 轮询实际画布，限时内没有切档说明自动判断或 R3F 更新失败。 */
    async function until(test,ms){
      const end=performance.now()+ms;
      while(performance.now()<end && !test()) await wait(60);
      return dpr();
    }
    const start=dpr();
    window.slow=true;
    const low=await until(()=>dpr()<start-.1,5000);
    window.slow=false;
    const recovered=await until(()=>dpr()>=low+.1,14000);
    setQuality('low');await wait(400);
    const lockedLow=dpr();
    setQuality('high');window.slow=true;await wait(3100);
    const lockedHigh=dpr();
    window.slow=false;
    return {start,low,recovered,lockedLow,lockedHigh};
  });
  console.log('移动端实际画布像素比',sizes);
  assert.ok(sizes.low<sizes.start && sizes.recovered>sizes.low);
  assert.ok(Math.abs(sizes.lockedLow-1)<.01 && Math.abs(sizes.lockedHigh-1.8)<.01);
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
