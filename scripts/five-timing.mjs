import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({viewport:{width:1280,height:820}});
try{
 await p.goto('http://localhost:5183/?probe=1&turn=650000');
 await p.waitForFunction(()=>!!window.__STORE__);
 // 用沉浸档的长句测试跳过。监听媒体事件，区分自然播完与主动暂停。
 await p.evaluate(()=>{
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
     if(this.src.includes('vo-qwen'))window.track=this;
     return play.call(this);
   };
   window.__STORE__.getState().chooseCharacter('fox',4,{mode:'theater',difficulty:'standard',opponents:['cat','boar','mage']});
 });
 await p.waitForFunction(()=>window.__STORE__.getState().deadline!=null);
 await p.evaluate(()=>{
  const s=window.__STORE__.getState();
  s.dispatch({t:'PLAY',seat:0,cardIds:[s.game.players[0].hand[0].id],act:'taunt'});
 });
 await p.waitForFunction(()=>window.track?.src.includes('fox_play')&&window.track.currentTime>.05);
 await p.evaluate(()=>{window.clip=window.track});
 await p.mouse.click(700,300);
 await p.waitForFunction(()=>window.clip.paused,null,{timeout:1500});
 assert.ok(await p.evaluate(()=>!window.clip.ended));
 // 保留真实质疑链，只控制前家打出的牌面，检查翻牌先后与慢放。
 for(const lie of [false,true]){
  await p.evaluate(lie=>{
    const st=window.__STORE__,game=structuredClone(st.getState().game);
    game.phase='turn';game.turnSeat=0;
    game.pendingPlay={seat:1,claimCount:1,cards:[{...game.players[1].hand[0],rank:lie?'2':game.targetRank}]};
    st.setState({game});
    st.getState().dispatch({t:'CHALLENGE',seat:0});
    window.done=null;
    const unsub=st.subscribe(s=>{
      if(s.challengeReveal?.turned){
        window.done=s.challengeReveal;
        unsub();
      }
    });
  },lie);
  await p.waitForFunction(()=>window.track?.src.includes('fox_challenge')&&window.track.currentTime>.05);
  await p.evaluate(()=>{window.clip=window.track});
  await p.mouse.click(700,300);
  await p.waitForFunction(()=>window.done!==null);
  const stamp=await p.evaluate(async()=>{
   const url=performance.getEntriesByType('resource').find(e=>e.name.includes('/src/gameClock.ts')).name;
   return {elapsed:(await import(url)).gameNow()-window.done.startedAt,ended:window.clip.ended};
  });
  console.log({lie,...stamp});
  assert.ok(stamp.ended&&stamp.elapsed>=(lie?760:610));
 }
}finally{await b.close()}
