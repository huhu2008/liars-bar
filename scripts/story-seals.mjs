import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
const ids=['fox','raven','boar','cat','mage','rogue'];
/** 隔离浏览器种入各阶段的公开战绩，确认六枚信物、故事开场与退场顺序。 */
async function check(width){
  const page=await browser.newPage({viewport:{width,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  try {
    await page.goto(new URL('?probe=1&speed=2&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
    await page.waitForFunction(()=>!!window.__STORE__);
    await page.evaluate(ids=>{
      const rivals=Object.fromEntries(ids.map((id,i)=>[id,{misread:i%4,exposed:0,caught:0,trusted:0}]));
      localStorage.setItem('liars-bar:career:v1',JSON.stringify({rivals}));
    },ids);
    await page.getByRole('button',{name:'我的战绩'}).first().click();
    await page.getByRole('button',{name:'宿敌',exact:true}).click();
    await page.locator('[data-story-seal]').first().waitFor();
    assert.equal(await page.locator('[data-story-seal]').count(),6);
    for(const [n,id] of ids.entries()) assert.equal(await page.locator('[data-story-seal="'+id+'"] .bg-current').count(),n%4);
    await page.screenshot({path:'/tmp/story-'+width+'.jpg'});
    await page.keyboard.press('Escape');
    const lines=await page.evaluate(async ids=>{
      const store=window.__STORE__;
      const {hiddenLine}=await import('/src/journey.ts');
      const rivals=Object.fromEntries(ids.map(id=>[id,{misread:3,exposed:0,caught:0,trusted:0}]));
      localStorage.setItem('liars-bar:career:v1',JSON.stringify({rivals}));
      return ids.map((id,i)=>{
        store.getState().chooseCharacter(ids[(i+1)%ids.length],2,{opponents:[id],difficulty:'standard'});
        const s=store.getState();
        return s.theaterLine===s.characters[1].name+' · '+hiddenLine(id);
      });
    },ids);
    assert.ok(lines.every(Boolean));
    await page.locator('[data-theater-line]').waitFor();
    await page.evaluate(()=>{
      const store=window.__STORE__,game=structuredClone(store.getState().game);
      window.farewells=[];
      store.subscribe(s=>{if(s.theaterLine) window.farewells.push([s.theaterLine,s.challengeReveal===null,s.shotSeat]);});
      game.turnSeat=1;game.bullets=6;
      game.pendingPlay={seat:0,claimCount:1,cards:[{...game.players[0].hand[0],rank:game.targetRank}]};
      store.setState({game});
      store.getState().dispatch({t:'CHALLENGE',seat:1});
    });
    await page.waitForFunction(()=>window.farewells.some(([text,shown,seat])=>text.includes('刀归鞘')&&shown&&seat===1));
    assert.deepEqual(errors,[]);
    console.log(width,'六枚信物、六人开场、翻牌开枪后遗言通过');
  }finally{await page.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
