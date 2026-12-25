import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
const url=new URL('?probe=1&turn=650000&speed=2',process.env.GAME_URL || 'http://localhost:5183/');

/** 在可交互的正式牌桌上验证演法选择、出牌、字幕和手牌的点击范围。 */
async function verify(width,height) {
  const phone=width<1024;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const press=locator=>phone?locator.tap():locator.click();
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'}).first();
  try {
    await page.goto(url.href);
    await press(button(/牌桌设置/));
    await press(button('戏精牌桌'));
    await press(button('确定设置'));
    await press(button(/入座/));
    await page.waitForFunction(()=>window.__STORE__?.getState().deadline!=null);
    await page.waitForFunction(()=>document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
    await page.keyboard.press('1');
    const row=page.getByRole('group',{name:'演法'});
    await row.waitFor();
    const deadline=await page.evaluate(()=>window.__STORE__.getState().deadline);
    for (const id of ['taunt','plead','calm','silent','normal']) {
      const action=row.locator('[data-act='+id+']');
      await press(action);
      assert.equal(await action.getAttribute('aria-pressed'),'true');
    }
    assert.equal(await page.evaluate(()=>window.__STORE__.getState().deadline),deadline);
    await press(button('挑衅'));
    await page.evaluate(()=>window.__STORE__.setState({theaterEvent:'cheer',cheerUsed:false}));
    await page.getByText('醉汉起哄').waitFor();
    await page.waitForTimeout(450);
    await page.screenshot({path:'/tmp/theater-actions-'+width+'.jpg'});
    // 每个角色的手牌有重叠，逐牌检测可见点击区域，不以矩形是否相交为准。
    const bounds=await page.evaluate(()=>{
      const row=document.querySelector('.theater-choice').getBoundingClientRect();
      const cards=[...document.querySelectorAll('[data-card]')].map(card=>{
        const r=card.getBoundingClientRect();
        let hit=0,blocked=0;
        for(let x=r.left;x<r.right;x+=4)for(let y=r.top;y<r.bottom;y+=4) {
          const stack=document.elementsFromPoint(x,y);
          if(stack.find(el=>el.matches('[data-card]'))!==card) continue;
          if(stack[0]===card)hit++;
          if(stack[0]?.closest('.theater-choice'))blocked++;
        }
        return {hit,blocked};
      });
      return {left:row.left,right:row.right,top:row.top,cards};
    });
    console.log(width,JSON.stringify(bounds));
    assert.ok(bounds.left>=0 && bounds.right<=width+1 && bounds.top>=0 && bounds.cards.every(c=>c.hit>0 && c.blocked===0));
    await page.evaluate(()=>window.__STORE__.setState({theaterLine:'鸦先生 · 前一手你可不是这么说的。'}));
    await page.getByText(/前一手你可不是/).waitFor();
    await page.screenshot({path:'/tmp/theater-line-'+width+'.jpg'});
    await page.evaluate(()=>window.__STORE__.setState({theaterEvent:'guest',theaterLine:null}));
    await page.getByText('神秘客人').waitFor();
    await page.evaluate(async()=>{
      // 只读取当前渲染灯光和灯焰的真实参数，不篡改动画或计时。
      const source=performance.getEntriesByType('resource').find(e=>e.name.includes('/@react-three_fiber.js'));
      const fiber=await import(source.name);
      window.lighting=[...fiber._roots.values()].map(r=>r.store.getState().scene).find(s=>s.getObjectByName('LanternLight'));
      window.measure=()=>[window.lighting.getObjectByName('LanternLight').intensity,window.lighting.getObjectByName('Flame_emissive_test').scale.y];
    });
    const lit=await page.evaluate(()=>window.measure());
    await page.evaluate(()=>window.__STORE__.setState({theaterEvent:'blackout'}));
    await page.getByText('停电',{exact:true}).waitFor();
    await page.waitForTimeout(1050);
    const dim=await page.evaluate(()=>window.measure());
    await page.screenshot({path:'/tmp/theater-dark-'+width+'.jpg'});
    assert.ok(dim[0]<lit[0]*.3 && dim[1]<lit[1]*.3);
    await page.evaluate(()=>window.__STORE__.setState({theaterEvent:null}));
    await page.waitForTimeout(900);
    const restored=await page.evaluate(()=>window.measure());
    assert.ok(restored[0]>lit[0]*.8 && restored[1]>lit[1]*.65);
    await press(button(/^出牌/));
    await row.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>window.__STORE__.getState().act),null);
    assert.deepEqual(errors,[]);
    console.log(width,'演法、字幕、三事件、手牌点击和出牌复位通过', {lit,dim,restored});
  } finally {await page.close()}
}
try {
  for(const [w,h] of [[1280,820],[390,844],[320,568],[844,390],[640,360]])await verify(w,h);
} finally {await browser.close()}
