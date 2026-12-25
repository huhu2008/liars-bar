import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({channel:'chrome'});
const url = new URL('?probe=1&speed=3.8&turn=650000',process.env.GAME_URL || 'http://localhost:5183/');

/** 两种视口均从正式入口选择模式，刷新后再连续跑完各关。 */
async function check(mode,width) {
  const p = await browser.newPage({viewport:{width,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  /** 兼容手机与桌面分别显示的按钮。 */
  const button = name => p.getByRole('button',{name,exact:typeof name==='string'}).first();
  try {
    await p.goto(url.href);
    await button(/牌桌设置/).click();
    await button(mode).click();
    await button('确定设置').click();
    if(mode==='酒馆生涯') {
      assert.ok(await button(/请换角色/).isDisabled());
      await button(/鸦先生/).click();
    }
    await button(/入座/).click();
    await button('本桌密令').click();
    const first = await p.getByRole('dialog',{name:'本桌密令'}).innerText();
    assert.match(first,/秘密身份.*\n+奇遇/);
    await button('收起密令').click();
    await p.reload();
    await button(/接着打这一局/).click();
    await button('本桌密令').click();
    assert.equal(await p.getByRole('dialog',{name:'本桌密令'}).innerText(),first);
    await button('收起密令').click();
    const result=await p.evaluate(async campaign=>{
      const store=window.__STORE__;
      /** 导入与游戏同一份模块，避免热更新查询参数产生两个账本。 */
      const live=path=>import(performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname===path).name);
      const {storyFor,hiddenLine}=await live('/src/journey.ts');
      const {journeyReward}=await live('/src/data/journeyRules.ts');
      const {recordCareer,loadCareer}=await live('/src/career.ts');
      const ids=['fox','raven','boar','cat','mage','rogue'];
      const lines=[];
      // 单独构造交锋账本验证每一档，确保六人的内容互相独立。
      for (const id of ids) {
        for (let n=0;n<=3;n++) {
          const story=storyFor(id,{rivals:{[id]:{caught:n,exposed:0,trusted:0,misread:0}}});
          if(story.chapters.length!==Math.min(n,2) || !!story.line!==(n===3) || !!story.next!==(n<3)) throw Error(id+' 解锁错误');
          if(n===3) lines.push(...story.chapters,story.line);
        }
      }
      if(new Set(lines).size!==18) throw Error('剧情重复');
      // 逐次提交真实账本，确认开场接口既不提前揭示，也不会串到其他角色。
      for(const id of ids) {
        for(let n=1;n<=3;n++) {
          recordCareer({matchId:'story-'+id+n,characterId:id==='fox'?'cat':'fox',won:false,
            correctChallenges:0,successfulBluffs:0,challengeStreak:0,
            encounters:{[id]:{caught:1,exposed:0,trusted:0,misread:0}}});
          if (!!hiddenLine(id)!==(n===3)) throw Error(id+' 隐藏台词未按进度解锁');
        }
      }
      const before=loadCareer().renown;
      for(let i=0;i<3;i++) {
        const input={matchId:'event-'+i,characterId:'fox',won:true,correctChallenges:1,successfulBluffs:1,challengeStreak:1,
          journey:{mode:'campaign',stage:i,identity:i,encounter:i,heads:true}};
        const prize=journeyReward(input);
        if(prize.identity!==8||prize.event!==[6,8,10][i]) throw Error('奖励错误');
        if(i===1 && journeyReward({...input,journey:{...input.journey,heads:false}}).event!==0) throw Error('硬币反面错误');
      }
      const stages=[];
      // 用真实 reducer 的必败质疑结束各桌，确保结算、去重与换角沿用实际流程。
      for(const won of campaign ? [false,true,true,true,true,true,true,true] : [true,false,true,true,true]) {
        const st=store.getState(), game=structuredClone(st.game), j=st.matchConfig.journey;
        stages.push(j.stage);
        if(campaign && j.stage<6 && (st.characters[1].id!==ids[j.stage] || st.playerCount!==2)) throw Error('守关者错误');
        if(new Set(st.characters.map(c=>c.id)).size!==st.playerCount) throw Error('重复座位');
        const player=won?0:1;
        game.players.forEach(x=>{x.alive=x.seat<2});
        game.bullets=6;game.turnSeat=1-player;
        game.pendingPlay={seat:player,cards:[{...game.players[player].hand[0],rank:game.targetRank}],claimCount:1};
        store.setState({game});
        store.getState().dispatch({t:'CHALLENGE',seat:game.turnSeat});
        const old=loadCareer();
        recordCareer({matchId:st.matchId,characterId:st.characterId,won,correctChallenges:1,successfulBluffs:1,challengeStreak:1,journey:j});
        if(JSON.stringify(loadCareer())!==JSON.stringify(old)) throw Error('重复结算');
        store.getState().restart();
      }
      const data=loadCareer();
      return {stages,route:data.route,gain:data.renown-before,locked:hiddenLine('unknown')};
    },mode==='酒馆生涯');
    assert.deepEqual(result.stages,mode==='酒馆生涯'?[0,0,1,2,3,4,5,6]:[0,1,0,1,2]);
    assert.equal(result.route[mode==='酒馆生涯'?'crowns':'cups'],1);
    assert.equal(result.locked,null);
    assert.ok(result.gain>=30);
    await p.evaluate(()=>window.__STORE__.getState().backToSelect());
    await button('我的战绩').click();
    await button('宿敌').click();
    const ledger=await p.getByRole('dialog',{name:'我的战绩'}).innerText();
    assert.equal((ledger.match(/下篇 ·/g)??[]).length,6);
    assert.equal((ledger.match(/^「/gm)??[]).length,6);
    assert.deepEqual(errors,[]);
    console.log(width,mode,result);
  } catch(e) {console.error(errors,(await p.locator('body').innerText()).slice(0,300)); throw e}
  finally {await p.close()}
}
try {for(const width of [1280,390]) for(const mode of ['酒馆生涯','锦标赛']) await check(mode,width)}
finally {await browser.close()}
