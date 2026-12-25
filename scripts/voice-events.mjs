import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
/** 检查媒体元素真的播放到末尾，防止只检查队列记录而漏掉零秒中断。 */
async function check(width){
 const p=await browser.newPage({viewport:{width,height:844}});
 try{
  await p.goto(new URL('?probe=1&speed=3.8&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
  await p.waitForFunction(()=>window.__STORE__);
  await p.evaluate(()=>{
    const play=HTMLMediaElement.prototype.play;
    window.completed=[];
    // 记录真实结束时间，排除被 stop 截断的录音。
    HTMLMediaElement.prototype.play=function(){
      if(this.src.includes('vo-qwen'))this.addEventListener('ended',()=>window.completed.push([this.src.split('/').pop(),this.currentTime]),{once:true});
      return play.call(this);
    };
    window.__STORE__.getState().chooseCharacter('fox',2,{difficulty:'standard',opponents:['mage']});
  });
  for(const type of ['play','challenge']){
    await p.waitForFunction(()=>window.__STORE__.getState().deadline!=null);
    await p.evaluate(type=>{
      const store=window.__STORE__,s=store.getState();
      if(type==='challenge'){
        const game=structuredClone(s.game);
        game.pendingPlay={seat:1,claimCount:1,cards:[{...game.players[1].hand[0],rank:game.targetRank}]};
        store.setState({game});
      }
      store.getState().timeoutAction();
    },type);
    await p.waitForFunction(type=>window.completed.some(([name,t])=>name==='narrator_timeout_'+type+'_0.mp3'&&t>.2),type,{timeout:12000});
    if(type==='play')await p.evaluate(()=>window.__STORE__.getState().restart());
  }
  await p.waitForFunction(()=>window.completed.some(([name])=>name==='narrator_truth_mage.mp3'),null,{timeout:20000});
  const played=await p.evaluate(()=>window.completed);
  assert.ok(played.length>=3);
  console.log(width,played);
 }finally{await p.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
