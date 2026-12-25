import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
/** 模拟前家电脑已表演，定向触发后家试探。真正的质疑必须等收手以后才入日志。 */
async function check(width){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'no-preference'});
  try{
    await p.goto(new URL('?probe=1&speed=2&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
    await p.waitForFunction(()=>!!window.__STORE__);
    await p.evaluate(()=>{
      const store=window.__STORE__;
      store.getState().chooseCharacter('fox',4,{mode:'theater',difficulty:'standard',opponents:['cat','rogue','mage']});
      const game=structuredClone(store.getState().game);
      game.turnSeat=1;
      store.setState({game});
      window.steps=[];
      const old=Math.random;
      // 定向命中质疑和试探分支。引擎的牌序、判罚仍使用本局随机流。
      Math.random=()=>.001;
      store.subscribe(s=>{
        if(s.feintSeat===2) Math.random=old;
        window.steps.push({seq:s.game.seq,feint:s.feintSeat,who:s.game.turnSeat,line:s.theaterLine});
      });
      store.getState().dispatch({t:'PLAY',seat:1,cardIds:[game.players[1].hand[0].id],act:'taunt'});
    });
    await p.waitForFunction(()=>window.steps.some(s=>s.line?.includes(' → ')),null,{timeout:16000});
    const steps=await p.evaluate(()=>window.steps);
    const index=steps.findIndex(s=>s.feint===2);
    assert.ok(index>=0);
    assert.equal(steps[index].seq,steps.find(s=>s.who===2).seq);
    assert.equal(steps[index].who,2);
    const response=steps.find(s=>s.line?.includes(' → '));
    assert.ok(response.seq>steps[index].seq);
    assert.equal(response.feint,null);
    console.log(width,response.line,'试探未改牌局，收手后质疑通过');
  }finally{await p.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
