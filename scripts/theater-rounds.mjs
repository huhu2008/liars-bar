import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
const url=new URL('?probe=1&turn=30000&speed=2',process.env.GAME_URL||'http://localhost:5183/');
/** 从真实选角入口启动，记录实际播放的两位演员与字幕时间顺序。 */
async function exercise(width) {
  const page=await browser.newPage({viewport:{width,height:844}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const press=name=>page.getByRole('button',{name,exact:typeof name==='string'}).first().click();
  try {
    await page.goto(url.href);
    await press(/牌桌设置/); await press('戏精牌桌'); await press('确定设置'); await press(/入座/);
    await page.waitForFunction(()=>window.__STORE__?.getState().deadline!=null);
    await page.evaluate(()=>{
      window.lines=[];window.voices=[];
      window.__STORE__.subscribe(s=>{if(s.theaterLine&&s.theaterLine!==window.lines.at(-1))window.lines.push(s.theaterLine)});
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){if(this.src.includes('vo-qwen'))window.voices.push(this.src);return play.call(this)};
    });
    await page.keyboard.press('1'); await press('挑衅'); await press(/^出牌/);
    await page.waitForFunction(()=>window.lines.length>=2 && window.voices.length>=2);
    const performance=await page.evaluate(()=>{
      const s=window.__STORE__.getState();
      return {lines:window.lines,voices:window.voices,names:s.characters.map(c=>c.name),act:s.act};
    });
    assert.equal(performance.act,null);
    assert.ok(performance.lines[0].startsWith(performance.names[0]));
    assert.ok(performance.lines[1].startsWith(performance.names[1]));
    assert.ok(performance.voices.length>=2);
    await page.screenshot({path:'/tmp/theater-reply-'+width+'.jpg'});
    // 只控制独立事件的抽签，仍由正式换轮逻辑发牌并保存。
    const report=await page.evaluate(async()=>{
      const st=window.__STORE__,{nextEvent}=await import('/src/data/theater.ts');
      const check=[];
      for(let i=0;i<100;i++){
        const book=nextEvent({2:'guest'},3,i/100);
        if(book[3]==='guest')throw Error('相邻重复');
      }
      // 上一段真实回应可能已经令玩家出局，事件测试必须另开新桌。
      st.getState().restart();
      const initial=structuredClone(st.getState().game);
      initial.phase='round_end';initial.pendingPlay=null;initial.lastReveal=null;
      initial.players.forEach(p=>{p.alive=true});
      const orig=crypto.getRandomValues.bind(crypto);
      for(const roll of [.04,.35,.68,.94]){
        crypto.getRandomValues=a=>{a[0]=Math.floor(roll*2**32);return a};
        st.setState({game:structuredClone(initial),theaterEvents:{}});
        st.getState().dispatch({t:'NEXT_ROUND'});
        const s=st.getState();
        check.push([s.theaterEvent,s.game.rng,s.game.players.map(p=>p.hand.map(c=>c.id))]);
      }
      crypto.getRandomValues=orig;
      // 起哄只强化第一手挑衅，存档恢复后也不能重复触发。
      const guestSave=localStorage.getItem('liars-bar:save');
      const second=structuredClone(st.getState().game);
      second.turnSeat=0;
      st.setState({game:second,theaterEvents:{2:'cheer'},theaterEvent:'cheer',cheerUsed:false});
      const play=()=>st.getState().dispatch({t:'PLAY',seat:0,act:'taunt',cardIds:[st.getState().game.players[0].hand[0].id]});
      play();
      if(!st.getState().game.pendingPlay.cheer)throw Error('首次挑衅没有起哄');
      st.getState().resumeSaved();
      if(!st.getState().cheerUsed)throw Error('续局丢失起哄状态');
      for(const seat of [1,2,3])st.getState().dispatch({t:'PLAY',seat,cardIds:[st.getState().game.players[seat].hand[0].id]});
      play();
      if(st.getState().game.pendingPlay.cheer)throw Error('同轮重复起哄');
      localStorage.setItem('liars-bar:save',guestSave);
      return check;
    });
    assert.deepEqual(report.map(r=>r[0]),[null,'blackout','cheer','guest']);
    for(const row of report)assert.deepEqual(row.slice(1),report[0].slice(1));
    await page.reload();await press(/接着打这一局/);
    await page.waitForFunction(()=>window.__STORE__.getState().theaterEvent==='guest');
    // 固定第二轮最后两位，真人揭穿电脑获胜。仅此轮有一次挑战奖励。
    const earned=await page.evaluate(()=>{
      const st=window.__STORE__,game=structuredClone(st.getState().game);
      game.players.forEach(p=>{p.alive=p.seat<2});
      game.turnSeat=0;game.bullets=6;game.correctChallenges[0]=0;
      game.pendingPlay={seat:1,cards:[{...game.players[1].hand[0],rank:game.targetRank==='Q'?'K':'Q'}],claimCount:1};
      st.setState({game,bluffs:{accepted:[],complete:true}});
      st.getState().dispatch({t:'CHALLENGE',seat:0});
      return JSON.parse(localStorage.getItem('liars-bar:career:v1')).renown;
    });
    assert.equal(earned,24);
    await page.getByText(/本局复盘/).click();
    await page.getByText('神秘客人的挑战 × 1 · 声望 +5',{exact:true}).waitFor();
    await page.screenshot({path:'/tmp/theater-guest-'+width+'.jpg'});
    // 用同一局已结算的公开日志模拟玩家先出局后恢复，持久层应按同一标识去重。
    const count=await page.evaluate(()=>{
      const st=window.__STORE__,s=st.getState();
      const game=structuredClone(s.game);
      game.phase='round_end';
      game.players[0].alive=false;
      localStorage.setItem('liars-bar:save',JSON.stringify({game,at:Date.now(),matchId:s.matchId,characterId:s.characterId,
        matchConfig:s.matchConfig,playerCount:4,theaterEvents:s.theaterEvents}));
      if(!s.resumeSaved())throw Error('重复读取失败');
      return JSON.parse(localStorage.getItem('liars-bar:career:v1')).renown;
    });
    assert.equal(count,24);
    assert.deepEqual(errors,[]);
    console.log(width,performance.lines.slice(0,2),'事件抽签、牌序隔离、续局、声望及复盘通过');
  }finally{await page.close()}
}
try{await Promise.all([exercise(390),exercise(1280)])}finally{await browser.close()}
