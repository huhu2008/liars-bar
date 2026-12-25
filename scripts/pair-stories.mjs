import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
const base=process.env.GAME_URL||'http://localhost:5183/';
/** 用隔离页面验证解锁边界、同一质疑重放、原声集和演出顺序。 */
async function check(width){
  const p=await browser.newPage({viewport:{width,height:844}});
  p.setDefaultTimeout(16000);
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  try{
    await p.routeWebSocket(/.*/,()=>{});
    await p.goto(new URL('?probe=1&turn=650000&speed=3.8',base).href);
    await p.waitForFunction(()=>window.__STORE__);
    const button=name=>p.getByRole('button',{name,exact:true}).first();
    await button('我的战绩').click(); await button('宿敌').click();
    await p.locator('[data-pair-book] summary').click();
    assert.equal(await p.locator('[data-pair-voice]').count(),0);
    const checks=await p.evaluate(async()=>{
      const {pairBook,unlockPair,unlockedPairs}=await import('./src/pairs.ts');
      const {roundCue,encounterCue}=await import('./src/data/narrator.ts');
      const {extraVoices}=await import('./src/data/extraVoice.ts');
      const ids=new Set();
      for(const pair of pairBook){
        for(let n=1;n<=3;n++){
          const chapter=unlockPair('one',n,pair.b,pair.a);
          if(!chapter || unlockPair('one',n,pair.a,pair.b))throw Error('反向质疑重复记账');
          for(const line of chapter.lines){
            if(!extraVoices.some(v=>v.actor===line.actor && v.id===line.key && v.text===line.text))throw Error(line.key);
            ids.add(line.key);
          }
        }
        if(unlockPair('two',1,pair.a,pair.b))throw Error('章节溢出');
      }
      if(encounterCue('constructor') || !roundCue(40).audio.endsWith('round_40.mp3') || !roundCue(400).audio.endsWith('round_next.mp3'))throw Error('旁白边界');
      localStorage.setItem('liars-bar:vault:v1', JSON.stringify({seen:['storm','debt'],games:[],wear:[]}));
      return [pairBook.length,unlockedPairs().reduce((n,pair)=>n+pair.chapters.length,0),ids.size];
    });
    assert.deepEqual(checks,[15,45,90]);
    await p.reload(); await p.waitForFunction(()=>window.__STORE__);
    await button('我的战绩').click(); await button('宿敌').click();
    await p.locator('[data-pair-book] summary').click();
    assert.equal(await p.locator('[data-pair-voice]').count(),90);
    await p.locator('[data-pair-voice]').first().click();
    await p.waitForSelector('[data-pair-voice][aria-pressed=true]');
    await p.screenshot({path:'/tmp/six-pair-book-'+width+'.jpg'});
    await button('关闭').click();
    await p.getByRole('button',{name:/原声集/}).first().click();
    await p.getByRole('button',{name:/DISC 4/}).click();
    assert.equal(await p.locator('[data-track*="_pair_"]').count(),90);
    await p.getByRole('button',{name:/DISC 3/}).click();
    assert.equal(await p.locator('[data-track^="narrator_encounter_"]').count(),2);
    assert.equal(await p.locator('[data-track^="narrator_round_"]').count(),41);
    await p.evaluate(()=>localStorage.clear());
    await p.reload(); await p.waitForFunction(()=>window.__STORE__);
    // 触发实际引擎质疑事件，记录播放完成和同帧对视状态。
    await p.evaluate(()=>{
      const play=HTMLMediaElement.prototype.play;
      window.finished=[];
      HTMLMediaElement.prototype.play=function(){
        if(this.src.includes('_pair_'))this.addEventListener('ended',()=>{
          const {pairSeats,challengeReveal,theaterLine}=window.__STORE__.getState();
          window.finished.push([this.src.split('/').pop(),pairSeats,challengeReveal?.turned,theaterLine]);
        },{once:true});
        return play.call(this);
      };
      window.__STORE__.getState().chooseCharacter('fox',2,{difficulty:'standard',opponents:['mage']});
    });
    await p.waitForFunction(()=>window.__STORE__.getState().deadline!=null,null,{timeout:45000});
    await p.evaluate(()=>{
      const store=window.__STORE__,game=structuredClone(store.getState().game);
      game.pendingPlay={seat:1,claimCount:1,cards:[{...game.players[1].hand[0],rank:game.targetRank}]};
      store.setState({game});store.getState().challenge();
    });
    await p.waitForFunction(()=>window.__STORE__.getState().pairSeats);
    await p.screenshot({path:'/tmp/six-pair-live-'+width+'.jpg'});
    await p.waitForFunction(()=>window.finished.length>=2 && !window.__STORE__.getState().pairSeats);
    const result=await p.evaluate(()=>window.finished);
    assert.deepEqual(result.map(r=>r[0]),['fox_pair_fox_mage_1.mp3','mage_pair_fox_mage_1.mp3']);
    assert.ok(result.every(r=>r[1]?.join(',')==='0,1' && r[2]===0 && r[3]));
    assert.deepEqual(errors,[]);
    console.log(width,checks,result);
  }finally{await p.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
