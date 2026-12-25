import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser=await chromium.launch({channel:'chrome'});
const ids=['fox','raven','boar','cat','mage','rogue'];
const base=process.env.GAME_URL || 'http://localhost:5183/';
/** 使用旧战绩验证真实弹窗、切换装备和实际录音播放，不触碰用户的浏览器数据。 */
async function check(width){
 const p=await browser.newPage({viewport:{width,height:844}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,280))});
 p.setDefaultTimeout(12000);
 try{
  await p.goto(new URL('?probe=1&turn=650000',base).href);
  await p.waitForFunction(()=>!!window.__STORE__);
  const checks=await p.evaluate(async ids=>{
    const {loadCareer,toggleOutfit,recordCareer}=await import('./src/career.ts');
    const {bond,bondGreeting,unlockedBond}=await import('./src/bonds.ts');
    const {extraVoices}=await import('./src/data/extraVoice.ts');
    const key='liars-bar:career:v1';
    const row={caught:0,trusted:0,exposed:0,misread:0};
    const stage=[0,1,2,3,4,6,7,11].map(n=>bond({...row,caught:n}).stage);
    localStorage.setItem(key,JSON.stringify({renown:75,equipped:['cup'],rivals:{fox:{...row,caught:3}},outfits:['fox','unknown']}));
    const locked=toggleOutfit('fox').outfits;
    const result={characterId:'raven',won:true,correctChallenges:1,successfulBluffs:0,challengeStreak:1,encounters:{fox:{...row,caught:1}}};
    recordCareer({...result,matchId:'daily',daily:'2026-12-17'});
    const daily=loadCareer().rivals.fox.caught;
    recordCareer({...result,matchId:'normal'});recordCareer({...result,matchId:'normal'});
    const saved=loadCareer();
    const valid=ids.every(id=>{
      const rows=extraVoices.filter(t=>t.hero===id && t.id.includes('_bond_'));
      return rows.length===7 && rows.every(v=>unlockedBond(v.kind,{...row,caught:5,exposed:2})&&!unlockedBond(v.kind,row)) &&
      ['regular','bluff','doubt','rival','friend'].every((type,i)=>{
        const n=[1,2,2,4,7][i];
        const history=type==='doubt'?{...row,misread:n}:{...row,caught:n};
        return bondGreeting(id,history,null,.3)===rows.find(v=>v.kind===type).text;
      });
    });
    const rivals=Object.fromEntries(ids.map(id=>[id,{...row,caught:4,misread:3}]));
    localStorage.setItem(key,JSON.stringify({...saved,rivals}));
    return {stage,locked,daily,normal:saved.rivals.fox.caught,skin:saved.equipped,valid};
  },ids);
  assert.deepEqual(checks,{stage:[0,1,2,2,3,3,4,4],locked:[],daily:3,normal:4,skin:['cup'],valid:true});
  const button=name=>p.getByRole('button',{name,exact:true}).first();
  await button('我的战绩').click();
  await button('宿敌').click();
  assert.equal(await p.locator('[data-bond]').count(),6);
  assert.equal(await p.locator('[data-story-audio$="_toast"]').count(),6);
  await p.locator('[data-story-audio$="_toast"]').first().click();
  await p.waitForFunction(()=>document.querySelector('[data-story-audio$="_toast"][aria-pressed="true"]'));
  await p.screenshot({path:'/tmp/bond-story-'+width+'.jpg'});
  await button('收藏').click();
  for(const id of ids){
    const item=p.locator('[data-outfit="'+id+'"]');
    await item.click();
    assert.equal(await item.getAttribute('aria-pressed'),'true');
  }
  await p.screenshot({path:'/tmp/bond-items-'+width+'.jpg'});
  await p.reload();
  await p.waitForFunction(()=>!!window.__STORE__);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')).outfits),ids);
  await button('我的战绩').click();await button('收藏').click();
  for(const id of ids)await p.locator('[data-outfit="'+id+'"]').click();
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('liars-bar:career:v1')).outfits),[]);
  assert.deepEqual(errors,[]);
  console.log(width,'交锋五阶段、旧档、每日隔离、结算去重、六件穿脱和尾声通过');
 }finally{await p.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
