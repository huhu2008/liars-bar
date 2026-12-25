import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome'});
const base=process.env.GAME_URL||'http://localhost:5183/';
/** 使用隔离浏览器真实开局，并覆盖白名单内的每个键。 */
async function check(width){
  const p=await browser.newPage({viewport:{width,height:844}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.routeWebSocket(/.*/,()=>{});
    await p.goto(new URL('?probe=1&turn=650000',base).href);
    await p.waitForFunction(()=>window.__STORE__);
    const checks=await p.evaluate(async()=>{
      const {exportBackup,previewBackup,restoreBackup}=await import('./src/backup.ts');
      const {loadCareer}=await import('./src/career.ts');
      const game=window.__STORE__;
      game.getState().chooseCharacter('fox',2,{difficulty:'standard',opponents:['mage']});
      let guarded=false;
      try{exportBackup()}catch{guarded=true}
      const save=JSON.parse(localStorage.getItem('liars-bar:save'));
      game.getState().backToSelect();
      const row={played:1,wins:1,best:1,last:'one'};
      const replay={time:Date.now(),id:'one',heroes:['fox','cat'],steps:[{round:1,kind:'round',text:'开局'}]};
      const items={quality:'balanced',tempo:'standard',quick:'0',fx:'0.5',volume:'0.5','voice-enabled':'true',
        save,records:[{won:true,rounds:1,correctChallenges:1,timesCaught:0,cardsPlayed:2,liedRanks:{A:1}}],
        'career:v1':loadCareer(),'replays:v1':[replay],'clips:v1':[replay],'vault:v1':{games:[],seen:['storm'],title:'',wear:[]},
        'weekly:v1':{...row,week:100},'ladder:v1':row,'duels:v1':row,'endless:v1':row,'dice:v1':row,
        'deduction:v1':[true,null,false],'pairs:v1':{fox_mage:['one:1']}};
      for(const [name,value] of Object.entries(items))localStorage.setItem('liars-bar:'+name,typeof value==='string'?value:JSON.stringify(value));
      localStorage.setItem('other-project','keep');
      localStorage.setItem('liars-bar:unknown','keep');
      const text=exportBackup(),preview=previewBackup(text);
      if(text.includes('keep'))throw Error('导出了无关数据');
      const now=Date.now;
      Date.now=()=>now()+13*3600000;
      const expired=previewBackup(text);
      Date.now=now;
      const before=JSON.stringify(localStorage);
      let invalid=0;
      for(const bad of ['{','{}',text.replace('"version":1','"version":2'),text.replace('balanced','high'),text.replace('liars-bar:tempo','other-project'),text.replace('balanced','bad')]){
        try{restoreBackup(bad)}catch{invalid++}
      }
      if(before!==JSON.stringify(localStorage))throw Error('异常导入写入本机');
      // 第三项写入时模拟存储配额不足，验证前两项恢复原值。
      for(const key of ['volume','tempo','quality'])localStorage.setItem('liars-bar:'+key,'0');
      const original=Storage.prototype.setItem;
      let calls=0,rollback='';
      Storage.prototype.setItem=function(...args){if(++calls===3)throw new DOMException('quota','QuotaExceededError');return original.apply(this,args)};
      try{restoreBackup(text)}catch(e){rollback=e.message}finally{Storage.prototype.setItem=original}
      for(const key of ['volume','tempo','quality'])if(localStorage.getItem('liars-bar:'+key)!=='0')throw Error('回滚失败 '+key);
      restoreBackup(text);
      return [guarded,Object.keys(preview.data).length,preview.resume,expired.skipped,expired.resume,invalid,rollback,localStorage.getItem('other-project')];
    });
    console.log(width,checks);
    assert.deepEqual(checks,[true,19,true,true,false,6,'写入失败，原存档已恢复。','keep']);
    const button=name=>p.getByRole('button',{name,exact:true}).first();
    await button('我的战绩').click(); await button('酒窖').click();
    await button('存档备份').click();
    const download=p.waitForEvent('download');
    await button('导出本机存档').click();
    const bytes=await readFile(await (await download).path());
    const file=p.locator('input[type=file]');
    await p.evaluate(()=>localStorage.setItem('liars-bar:quality','low'));
    await file.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await p.getByText(/文件格式不正确/).waitFor();
    await file.setInputFiles({name:'good.json',mimeType:'application/json',buffer:bytes});
    const apply=button('确认替换并刷新');
    await apply.waitFor();
    assert.ok(await apply.isDisabled());
    assert.equal(await p.evaluate(()=>localStorage.getItem('liars-bar:quality')),'low');
    await p.getByRole('checkbox',{name:/我确认替换/}).check();
    await p.screenshot({path:'/tmp/six-backup-'+width+'.jpg'});
    await Promise.all([p.waitForEvent('load'),apply.click()]);
    await p.waitForFunction(()=>window.__STORE__);
    assert.deepEqual(await p.evaluate(()=>['liars-bar:quality','other-project','liars-bar:unknown'].map(k=>localStorage.getItem(k))),['balanced','keep','keep']);
    assert.deepEqual(errors,[]);
    console.log(width,'真实下载、预览、确认替换并刷新通过');
  }finally{await p.close()}
}
try{for(const width of [390,1280])await check(width)}finally{await browser.close()}
