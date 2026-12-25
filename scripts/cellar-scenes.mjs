import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const output=process.env.CELLAR_OUTPUT||'/tmp/cellar-scenes';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
const events=['drink','stranger','storm','greed','debt','twin','blood'];

/** 不改引擎现场，只选择各关合法进度，验收分桌规则、开场和精简入口。 */
async function visit(width,height,quiet){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:quiet?'reduce':'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
 await p.routeWebSocket(/.*/,()=>{});
 await p.addInitScript(quiet=>{
  localStorage.setItem('liars-bar:quality','low');
  localStorage.setItem('liars-bar:tempo',quiet?'quick':'standard');
  localStorage.setItem('liars-bar:voice-enabled',String(!quiet));
 },quiet);
 await p.goto(new URL('?probe=1&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
 await p.waitForFunction(()=>!!window.__STORE__);
 await p.mouse.click(4,4);
 /** 只保留截图，不向仓库生成说明文件。 */
 const shot=name=>p.screenshot({path:output+'/'+width+'-'+name+'.jpg',quality:93});
 try{
  for(const [i,event] of events.entries()){
   const stage=i+1;
   // 第七桌只解锁奥登上篇，不得把下篇或隐藏台词提前带入手册。
   if(stage===7)await p.evaluate(()=>localStorage.setItem('liars-bar:career:v1',JSON.stringify({rivals:{mage:{exposed:1,trusted:0,misread:0,caught:0}}})));
   const night=await p.evaluate(stage=>{
    const api=window.__STORE__;
    api.getState().chooseCharacter('fox',4,{mode:'underground',opponents:[],difficulty:'easy',run:{stage,perks:Array(stage-1).fill('shield')}});
    return api.getState().view().night;
   },stage);
   assert.equal(night.journey,true);
   assert.equal(night.stage,stage);
   assert.equal(night.event,event);
   const dock=p.locator('.night-dock[data-night="'+event+'"]');
   await dock.waitFor();
   const tabs=await dock.locator('button').evaluateAll(nodes=>nodes.map(el=>el.dataset.nightTab));
   assert.deepEqual(tabs,['rule','market','contract'].slice(0,stage));
   const gate=p.locator('[data-guardian]');
   if(stage===4||stage===7){
    await gate.waitFor({timeout:3000});
    assert.equal(await gate.getAttribute('data-guardian'),stage===4?'elite':'boss');
    assert.equal(await gate.getAttribute('data-motion'),quiet?'still':'full');
    assert.equal(night.roles[1],stage===4?'boar':'mage');
    if(!quiet)await p.waitForFunction(async role=>{
     const f=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname==='/src/audio/voice.ts');
     const {voice}=await import(f.name);
     return window.__STORE__.getState().speakingSeat===1&&voice.audio?.currentSrc.includes(role+'_opening_0.mp3')&&voice.audio.currentTime>0;
    },night.roles[1],{timeout:5000});
    await p.waitForTimeout(quiet?120:470);
    await shot('host-'+stage);
    await gate.waitFor({state:'detached',timeout:7500});
   }else assert.equal(await gate.count(),0);
   // 进入手册不能购买锁定物品，关闭后不能补播守关出场。
   await dock.locator('[data-night-tab="rule"]').click();
   await p.locator('.cellar-memory').waitFor();
   assert.equal(await p.locator('.night-book nav button').count(),stage===1?0:Math.min(stage,3));
   assert.equal(await p.locator('.cellar-memory small').textContent(),stage===7?'旧事':'初遇');
   if(stage===7){
    const story=await p.locator('.cellar-memory p').textContent();
    assert(story.includes('预言写在杯底')&&!story.includes('最后一滴酒')&&!story.includes('留给你改'));
    await shot('history');
   }
   if(stage===1||stage===4)await shot('rule-'+stage);
   if(stage===2){
    await p.getByRole('button',{name:'前往黑市'}).click();
    await p.locator('[data-night-action="intel"]').waitFor();
   }
   if(stage===3){
    await p.getByRole('button',{name:'秘密契约'}).click();
    await p.getByText('酒馆悬赏',{exact:true}).waitFor();
   }
   assert.equal(await p.locator('.night-book').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight+1),true);
   await p.keyboard.press('Escape');
   await p.locator('.night-book').waitFor({state:'detached'});
   assert.equal(await gate.count(),0);
   await p.waitForFunction(()=>!!document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
   if([1,2,6].includes(stage))await shot('table-'+stage);
   if(height<460){
    const overlap=await dock.evaluate(el=>{
     const mark=document.querySelector('.cellar-place').parentElement.parentElement.parentElement.getBoundingClientRect();
     const bounds=el.querySelector('.night-handles').getBoundingClientRect();
     return mark.right>bounds.left&&mark.bottom>bounds.top;
    });
    assert(!overlap,'顶栏重叠 '+width+' / '+stage);
   }
   if(stage===7&&width===390){
    await p.reload();
    await p.waitForFunction(()=>!!window.__STORE__);
    assert(await p.evaluate(()=>window.__STORE__.getState().resumeSaved()));
    await dock.waitFor();
    await p.waitForTimeout(360);
    assert.equal(await gate.count(),0,'续局重复触发老板出场');
   }
   console.log(width,stage,event,tabs.join('/'),quiet?'减少动态效果':'标准演出');
  }
  if(width===390){
   // 旧版第一桌可能抽到请酒，缺少章节标志和固定事件时，须保留原有三项操作。
   await p.evaluate(()=>{
    window.__STORE__.getState().chooseCharacter('fox',4,{mode:'underground',opponents:[],difficulty:'easy'});
    const save=JSON.parse(localStorage.getItem('liars-bar:save'));
    delete save.game.night.journey;
    delete save.game.night.forced;
    localStorage.setItem('liars-bar:save',JSON.stringify(save));
   });
   await p.reload();
   await p.waitForFunction(()=>!!window.__STORE__);
   assert(await p.evaluate(()=>window.__STORE__.getState().resumeSaved()));
   await p.locator('[data-night-tab="contract"]').waitFor({timeout:4000});
   assert.equal(await p.locator('.night-handles button').count(),3);
   console.log('旧档第一桌保留全部入口');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close()}
}
try{
 const selected=process.argv.slice(2).map(Number);
 for(const dimensions of [[390,844,false],[1280,820,true],[740,360,true],[568,320,true]]){
  if(!selected.length||selected.includes(dimensions[0]))await visit(...dimensions);
 }
}finally{await browser.close()}
