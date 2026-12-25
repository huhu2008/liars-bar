import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,rmSync,mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [url='http://localhost:5183/',folder='/tmp/tavern-cinema/live',hero='rogue']=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const frames=mkdtempSync(folder+'/frames-');
const b=await chromium.launch({channel:'chrome'});
/** 只通过实际选牌、出牌和质疑操作推进，保留电脑自由决策与真实随机判罚。 */
async function play(){
 const p=await b.newPage({viewport:{width:1280,height:820}});
 const failures=[];
 p.on('pageerror',e=>failures.push(e.message));
 p.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,250))});
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(()=>localStorage.setItem('liars-bar:quality','high'));
 await p.goto(url+'?probe=1&turn=60000');
 await p.waitForFunction(()=>window.__STORE__);
 await p.mouse.click(3,3);
 const c=await p.context().newCDPSession(p);
 const timestamps=[];
 // 记录真实帧时间，以免帧率波动改变出牌和瞄准的长短。
 // 只在录制期间写帧。停止后可能仍有浏览器已排队的绘制消息。
 function saveFrame({data,metadata,sessionId}){
  const frame=timestamps.length;
  timestamps.push(metadata.timestamp);
  writeFileSync(frames+'/'+frame+'.jpg',Buffer.from(data,'base64'));
  void c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
 }
 c.on('Page.screencastFrame',saveFrame);
 await c.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:2});
 await p.evaluate(id=>window.__STORE__.getState().chooseCharacter(id,4,{difficulty:'standard',opponents:id==='rogue'?['raven','fox','mage']:['boar','rogue','cat']}),hero);
 const start=Date.now();
 let last='',held=0,stop=0;
 while(Date.now()-start<75000){
  const state=await p.evaluate(()=>{
   const s=window.__STORE__.getState(),g=s.game;
   return {round:g.round,turn:g.turnSeat,seq:g.seq,input:!s.inputLocked&&s.deadline!==null,shot:s.shotSeat,phase:g.phase,ready:s.revealAt!==null,hand:g.players[0].hand.length,pending:!!g.pendingPlay,selected:s.selected.length};
  });
  const key=[state.seq,state.input,state.selected,state.shot,state.ready].join('-');
  if(last!==key){console.log(Date.now()-start,key,state.phase);last=key;held=Date.now()}
  if(state.ready&&state.phase!=='turn'&&Date.now()-held>1800){stop++;break}
  if(state.input&&state.turn===0&&Date.now()-held>900){
   if(state.pending)await p.evaluate(()=>window.__STORE__.getState().challenge());
   else if(state.selected)await p.evaluate(()=>window.__STORE__.getState().playSelected());
   else if(state.hand)await p.locator('[data-card]').last().press('Enter');
   else await p.evaluate(()=>window.__STORE__.getState().passTurn());
  }
  await p.waitForTimeout(100);
 }
 await c.send('Page.stopScreencast');
 c.off('Page.screencastFrame',saveFrame);
 const log=await p.evaluate(()=>window.__STORE__.getState().game.log.map(e=>[e.round,e.seat,e.kind,e.text]));
 console.log(JSON.stringify(log),timestamps.length);
 assert.deepEqual(failures,[]);
 assert.ok(stop&&log.some(r=>r[2]==='play')&&log.some(r=>r[2]==='shot'));
 const file=frames+'/frames.txt';
 writeFileSync(file,timestamps.map((t,i)=>"file '"+i+".jpg'\nduration "+Math.max(.001,(timestamps[i+1]??(t+.04))-t)).join('\n'));
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',file,'-r','30','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',folder+'/'+hero+'.mp4']);
 rmSync(frames,{recursive:true});
}
try{await play()}finally{await b.close()}
