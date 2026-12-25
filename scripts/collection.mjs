import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
const base = new URL('?probe=1&turn=60000&speed=3.8',process.env.GAME_URL || 'http://localhost:5183/').href;

/** 用公开记录验证交锋、账号去重和旧版声望迁移，读取暗牌会直接抛错。 */
async function history() {
  const page=await browser.newPage();
  try {
    await page.goto(base);
    const data=await page.evaluate(async()=>{
      const {loadCareer,careerExtras,recordCareer,rivalryBias,toggleSkin}=await import('/src/career.ts');
      const {highlights}=await import('/src/progress.ts');
      const key='liars-bar:career:v1';
      localStorage.setItem(key,JSON.stringify({heroes:{fox:{matches:3,wins:1,longest:1,streak:0}},equipped:['cup','back','bad']}));
      const old=loadCareer();
      const locked=toggleSkin('cup');
      const players=['狡狐·维克斯','鸦先生','小猫·米拉'].map(name=>({name,get hand(){throw Error('读取暗牌')}}));
      // 第一个质疑来自对手，第二个来自玩家，第三个来自两名电脑，最后一手尚未公开。
      const log=[{seq:1,round:1,kind:'play',text:'你 打出 2 张',seat:0}];
      for (const [challenger,player,loser] of [[1,0,0],[0,1,1],[2,1,1],[0,2,null]]) {
        log.push({kind:'challenge',seat:challenger},{kind:'reveal',seat:player,round:2,cards:[{},{}]});
        if(loser!==null) log.push({kind:'shot',seat:loser});
      }
      const extras=careerExtras({log,players},{accepted:[1],double:true});
      const result={matchId:'a',characterId:'fox',won:true,successfulBluffs:1,correctChallenges:1,challengeStreak:1,...extras};
      recordCareer(result);recordCareer(result);
      const after=loadCareer();
      recordCareer({...result,matchId:'b',daily:'2026-10-02'});
      const afterDaily=loadCareer();
      const marks=highlights(log,[1],0);
      const bias=rivalryBias('raven');
      const inverse=careerExtras({players,log:[{kind:'challenge',seat:1},{kind:'reveal',seat:0},{kind:'shot',seat:1}]},{accepted:[]});
      recordCareer({...result,...inverse,matchId:'c'});recordCareer({...result,...inverse,matchId:'d'});
      return {old,locked,after,afterDaily,marks,bias,lower:rivalryBias('raven')};
    });
    assert.equal(data.old.renown,15);
    assert.deepEqual(data.locked.equipped,['back']);
    assert.equal(data.after.renown,42);
    assert.deepEqual(data.after.rivals,{raven:{exposed:1,misread:0,caught:1,trusted:0}});
    assert.deepEqual(data.afterDaily.rivals,data.after.rivals);
    assert.equal(data.marks.bluff.count,2);assert.equal(data.marks.call.count,2);
    assert.ok(data.bias>0 && data.bias<=.1 && data.lower<0 && data.lower>=-.1);
    console.log('旧版声望、解锁门槛、交锋去重、未公开隔离、宿敌双向变化及高光通过');
  } finally {await page.close()}
}

/** 从真实入口逐件装备，检查渲染后的网格、着色器和公开翻牌后的精彩时刻。 */
async function check(width,height) {
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<600});
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('console',m=>{if(m.type()==='error') failures.push(m.text().slice(0,240))});
  try {
    await p.goto(base);
    await p.evaluate(async()=>{
      const {recordCareer}=await import('/src/career.ts');
      for(let i=0;i<4;i++) recordCareer({matchId:'unlock'+i,characterId:'fox',won:true,correctChallenges:1,successfulBluffs:1,challengeStreak:1,
        encounters:{raven:{exposed:0,caught:1,trusted:0,misread:0}}});
    });
    const button=name=>p.getByRole('button',{name,exact:true}).first();
    await button('我的战绩').click();
    await button('宿敌').click();
    await p.getByText('宿敌 · 4 次交锋').waitFor();
    await button('收藏').click();
    for(const name of ['夜金密印','翠玉金点','月银酒杯','波尔多红']) {
      await button(name+'装备').click();
      assert.equal(await button(name+'恢复原装').getAttribute('aria-pressed'),'true');
    }
    await button('翠玉金点恢复原装').click();
    await button('翠玉金点装备').click();
    const modal=p.getByRole('dialog',{name:'我的战绩'});
    assert.ok(await modal.evaluate(el=>[...el.querySelectorAll('section, nav, section > div')].every(node=>node.scrollWidth<=node.clientWidth+1)));
    await p.screenshot({path:'/tmp/collection-panel-'+width+'.jpg'});
    await p.reload();
    await p.getByRole('button',{name:/入座/}).first().click();
    await p.waitForFunction(()=>window.__SEL__?.myTurn);
    const skins=await p.evaluate(async()=>{
      for(let n=0;n<160;n++) {
        await new Promise(r=>setTimeout(r,100));
        const src=performance.getEntriesByType('resource').find(e=>e.name.includes('/@react-three_fiber.js'));
        if(!src)continue;
        const fiber=await import(src.name);
        const root=[...fiber._roots.values()].map(r=>r.store.getState()).find(r=>r.scene.getObjectByName('PublicSpot'));
        if(!root)continue;
        window.collectionScene=root.scene;
        const found=new Set();
        root.scene.traverseVisible(o=>{
          if(!o.isMesh) return;
          for(const m of [o.material].flat()){
            if(m.map?.name==='seal-back') found.add('back');
            if(m.userData.collection)found.add(m.userData.collection);
          }
        });
        if(found.size===4 && root.gl.info.programs.every(prog=>!prog.diagnostics||prog.diagnostics.runnable)) return [...found].sort();
      }
      throw Error('未渲染四件装备');
    });
    assert.deepEqual(skins,['back','cloth','cup','dice']);
    if(width===390){
      await p.evaluate(async()=>{ (await import('/src/fx.ts')).setFx(0) });
      await p.waitForTimeout(200);
      assert.deepEqual(await p.evaluate(()=>{
        const found=new Set();
        window.collectionScene.traverseVisible(o=>{
          if(!o.isMesh)return;
          for(const m of [o.material].flat()) if(m.userData.collection)found.add(m.userData.collection);
        });
        return [...found].sort();
      }),['cloth','cup','dice']);
    }
    await p.waitForTimeout(600);
    await p.screenshot({path:'/tmp/collection-table-'+width+'.jpg'});
    await p.evaluate(()=>{
      const st=window.__STORE__;
      if(st.getState().voiceOn) st.getState().toggleVoice();
      const game=structuredClone(st.getState().game);
      game.turnSeat=0;
      game.bullets=6;
      game.players.forEach((player,i)=>{player.alive=i<2;player.hand[0].rank=game.targetRank==='K'?'Q':'K'});
      // 测试控制下家应答的时机，先让玩家打出的牌完整落到桌上。
      game.players[1].isBot=false;
      st.setState({game});
      st.getState().dispatch({t:'PLAY',seat:0,cardIds:[game.players[0].hand[0].id]});
    });
    await p.waitForFunction(()=>{
      const group=window.collectionScene.getObjectByName('SelfPlayedCard');
      return group && Math.abs(group.quaternion.x)>.999;
    });
    assert.ok(await p.evaluate(()=>{
      const card=window.collectionScene.getObjectByName('SelfPlayedCard');
      let found=false;
      card.traverseVisible(o=>{
        if(o.isMesh && o.material[3]?.map?.name==='seal-back')found=true;
      });
      return found;
    }));
    await p.screenshot({path:'/tmp/collection-back-'+width+'.jpg'});
    await p.evaluate(()=>{
      const st=window.__STORE__;
      st.getState().dispatch({t:'PLAY',seat:1,cardIds:[st.getState().game.players[1].hand[0].id]});
      st.getState().dispatch({t:'CHALLENGE',seat:0});
    });
    await p.getByText(/本局复盘/).click();
    const reel=p.getByRole('region',{name:'精彩时刻'});
    assert.ok((await reel.innerText()).includes('本局声望 +22'));
    assert.ok((await reel.innerText()).includes('蒙混过关'));
    assert.ok((await reel.innerText()).includes('识破'));
    await p.screenshot({path:'/tmp/collection-review-'+width+'.jpg'});
    const career=await p.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')));
    assert.equal(career.renown,110);
    assert.equal(Object.values(career.rivals).reduce((n,r)=>n+r.exposed,0),1);
    assert.deepEqual(failures,[]);
    console.log(width,'四类收藏实际装备渲染、双高光、对局声望与宿敌写入通过');
  } finally {if(failures.length)console.log(failures.slice(0,2));await p.close()}
}
try {await history(); await check(1280,800); await check(390,844)}
finally {await browser.close()}
