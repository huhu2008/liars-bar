import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({channel:'chrome'});
/** 用正式设置、出牌、质疑、续局和再战路径核对委托显示及持久化。 */
async function run(width, name, id) {
  const page = await browser.newPage({viewport:{width,height:820}});
  try {
    await page.goto(new URL('?probe=1&speed=3.8&turn=60000',process.env.BASE || 'http://localhost:5183/').href);
    await page.getByRole('button',{name:/牌桌设置/}).click();
    await page.getByRole('dialog').getByText(name,{exact:true}).click();
    await page.getByText('确定设置').click();
    await page.getByRole('button',{name:/入座/}).first().click();
    await page.waitForFunction(()=>window.__STORE__?.getState().screen==='table');
    const pending=page.getByText(name+' 0/1',{exact:true});
    await pending.waitFor();
    assert.ok(await pending.evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
    await page.evaluate(id=>{
      const st=window.__STORE__;
      if(st.getState().voiceOn) st.getState().toggleVoice();
      const game=structuredClone(st.getState().game);
      game.turnSeat=0;
      game.bullets=6;
      game.players.forEach((p,i)=>{p.alive=i<2});
      const cards=game.players[0].hand.slice(0,2);
      const fake=game.targetRank==='Q'?'K':'Q';
      for(const card of cards) card.rank=id==='double'?fake:game.targetRank;
      game.players[1].hand[0].rank=fake;
      st.setState({game});
      st.getState().dispatch({t:'PLAY',seat:0,cardIds:cards.map(c=>c.id)});
      if(id==='double') st.getState().dispatch({t:'PLAY',seat:1,cardIds:[game.players[1].hand[0].id]});
    },id);
    if(id==='double') {
      await page.reload();
      await page.getByRole('button',{name:/接着打这一局/}).first().click();
      await page.getByText('✓ '+name+' 1/1',{exact:true}).waitFor();
    }
    await page.evaluate(id=>window.__STORE__.getState().dispatch({t:'CHALLENGE',seat:id==='double'?0:1}),id);
    if(id==='bait') assert.ok(await pending.isVisible());
    await page.getByText('已完成',{exact:true}).waitFor();
    assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('liars-bar:career:v1')).contracts[id],id),1);
    await page.waitForTimeout(550);
    await page.screenshot({path:'/tmp/contract-result-'+width+'.png'});
    await page.getByRole('button',{name:'原班再战',exact:true}).click();
    await pending.waitFor();
    console.log(width,name,'进度、完成印章、记账、再战重置通过');
  } finally { await page.close() }
}
/** 三人桌连续两轮质疑，进度只能在公开结果后从 0 到 1 再到 2。 */
async function detect() {
  const page=await browser.newPage({viewport:{width:320,height:568}});
  try {
    await page.goto(new URL('?probe=1&speed=3.8&turn=60000',process.env.BASE || 'http://localhost:5183/').href);
    await page.getByRole('button',{name:/牌桌设置/}).click();
    await page.getByRole('dialog').getByText('火眼金睛',{exact:true}).click();
    await page.getByText('确定设置').click();
    await page.getByRole('button',{name:/入座/}).first().click();
    await page.getByText('火眼金睛 0/2',{exact:true}).waitFor();
    for(const seat of [2,1]) {
      await page.evaluate(seat=>{
        const st=window.__STORE__;
        if(st.getState().voiceOn) st.getState().toggleVoice();
        const game=structuredClone(st.getState().game);
        game.players[3].alive=false;
        game.turnSeat=seat;
        game.bullets=6;
        const card=game.players[seat].hand[0];
        card.rank=game.targetRank==='Q'?'K':'Q';
        st.setState({game});
        st.getState().dispatch({t:'PLAY',seat,cardIds:[card.id]});
        st.getState().dispatch({t:'CHALLENGE',seat:0});
      },seat);
      if(seat===2) {
        await page.getByText('火眼金睛 1/2',{exact:true}).waitFor();
        await page.waitForFunction(()=>window.__STORE__.getState().game.round===2);
      }
    }
    await page.getByText('已完成',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')).contracts.detect),1);
    console.log('320 火眼金睛跨轮进度及结算通过');
  } finally { await page.close() }
}
try { await Promise.all([detect(),run(390,'双重诈唬','double'),run(1280,'请君入套','bait')]) }
finally { await browser.close() }
