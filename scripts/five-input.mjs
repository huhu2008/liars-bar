import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome'});
/** 真触摸协议从第一张滑到第三张，原路退回，检查预选不提交。 */
async function run(width){
 const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width,height:844}});
 const client=await p.context().newCDPSession(p);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 try{
  await p.addInitScript(()=>localStorage.setItem('liars-bar:quality','low'));
  await p.goto((process.env.GAME_URL||'http://localhost:5183/')+'?probe=1&turn=650000');
  await p.getByRole('button',{name:/入座/}).first().click();
  await p.waitForFunction(()=>window.__STORE__.getState().deadline!=null,null,{timeout:10000}).catch(async e=>{console.log(errors,await p.evaluate(()=>window.__STORE__.getState().screen));throw e});
  await p.waitForFunction(()=>document.querySelector("[data-card]")?.style.getPropertyValue("--hand-pose"));await p.waitForTimeout(1300);
  const points=await p.evaluate(()=>[...document.querySelectorAll('[data-card]')].slice(0,3).map(el=>{
    const rect=el.getBoundingClientRect(),hits=[];
    for(let y=rect.y;y<rect.bottom;y+=3)for(let x=rect.left;x<rect.right;x+=3)
      if(document.elementFromPoint(x,y)===el)hits.push({x,y});
    // 取可见区域中线的中心，避免滚动动画中选中只露出一像素的边缘。
    const mid=hits[Math.floor(hits.length/2)];
    const row=hits.filter(hit=>hit.y===mid?.y);
    return row[Math.floor(row.length/2)];
  }));
  assert.ok(points.every(Boolean),JSON.stringify(points));
  /** CDP 一次手势经过三张真实牌的可见区域。 */
  const touch=(type,i)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:i===undefined?[]:[points[i]]});
  const selected=()=>p.evaluate(()=>window.__STORE__.getState().selected.length);
  await touch('touchStart',0);await touch('touchMove',1);await touch('touchMove',2);
  await p.waitForTimeout(90);
  assert.equal(await selected(),3);
  await touch('touchMove',1);await touch('touchEnd');
  await p.waitForTimeout(160);
  assert.equal(await selected(),2);
  // 使用真实出牌归约器检查草选交接，不经由机器人随机决定是否质疑。
  const result=await p.evaluate(()=>{
    const store=window.__STORE__,s=store.getState;
    const game=structuredClone(s().game);
    game.turnSeat=game.players.length-1;
    store.setState({game,thinkingSeat:game.turnSeat,selected:[],deadline:null});
    const id=game.players[0].hand[0].id;
    s().toggleCard(id);s().playSelected();
    const held=s().game===game&&s().selected[0]===id;
    s().dispatch({t:'PLAY',seat:game.turnSeat,cardIds:[game.players[game.turnSeat].hand[0].id]});
    const kept=s().game.turnSeat===0&&s().selected[0]===id;
    s().restart();
    return [held,kept,s().selected.length,performance.getEntriesByType('resource').filter(r=>r.name.includes('-lite.glb')).length];
  });
  assert.deepEqual(result.slice(0,3),[true,true,0]);assert.ok(result[3]>=3);
  assert.deepEqual(errors,[]);
  await p.waitForTimeout(1500);
  await p.screenshot({path:'/tmp/five-input-'+width+'.jpg'});
  console.log(width,result,'滑选、反选、预选交接、重开与轻量模型通过');
 }finally{await p.close()}
}
try{for(const w of [390,1280])await run(w)}finally{await b.close()}
