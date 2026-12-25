import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const b=await chromium.launch({channel:'chrome'});
/** 验证正式牌桌上的材质、桌面和手机视口，单独使用浏览器临时存档。 */
async function inspect(width, gold) {
  const p=await b.newPage({viewport:{width,height:width>500?820:844}});
  const errors=[];
  p.on('pageerror',error=>{errors.push(error.message);console.error(error.message.slice(0,400))});
  p.on('console',m=>{if(m.type()==='error') { errors.push(m.text());console.error(m.text().slice(0,800)) }});
  await p.routeWebSocket(/.*/,()=>{});
  if(gold)await p.addInitScript(()=>localStorage.setItem('liars-bar:vault:v1',JSON.stringify({games:[],seen:[],wear:['back','gun','cup','dice'],title:''})));
  await p.goto(new URL('?probe=1&turn=600000&speed=1',process.env.GAME_URL||'http://localhost:5183/').href);
  await p.getByRole('button',{name:/入座/}).first().click();
  await p.waitForFunction(()=>window.__STORE__?.getState().deadline!=null);
  await p.evaluate(async()=>{
    const resource=performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js'));
    const fiber=await import(resource.name);
    window.room=[...fiber._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('TableMarks'));
  });
  await p.waitForFunction(()=>window.room.scene.getObjectsByProperty('name','tankard-trial.glb').length===4);
  await p.waitForTimeout(1200);
  const result=await p.evaluate(()=>{
    const list={}, gears=new Set();
    // 读取实装的材质和几何体，不用设置按钮的文案代替渲染结果。
    window.room.scene.traverse(node=>{
      if(!node.isMesh)return;
      if(node.name==='RevolverCylinder')gears.add(node);
      for(const m of [node.material].flat()){
        const id=m.userData.vault || (m.map?.name==='vault-amber'?'back':'');
        if(id)list[id]=(list[id]||0)+1;
        if(node.geometry.parameters?.widthSegments===8 && node.geometry.type==='BoxGeometry')list.bent=true;
      }
    });
    return {width:innerWidth,list,gears:gears.size};
  });
  console.log(result);
  await p.screenshot({path:'/tmp/six-art-'+width+'.jpg',quality:90});
  // 用正式受罚演出读取弹巢角度。击发前必须转完一格，结束时不会继续空转。
  const [turn,samples]=await p.evaluate(async()=>{
    const game=structuredClone(window.__STORE__.getState().game);
    game.lastReveal={playSeat:0,challengerSeat:1,cards:[game.players[0].hand[0]],truthful:false,punishedSeat:0,died:false,chamber:0,bullets:1};
    game.phase='round_end';
    window.__STORE__.setState({game,shotSeat:0,handHidden:true});
    const drum=window.room.scene.getObjectByName('PlayerShotRig').getObjectByName('RevolverCylinder');
    const start=performance.now();
    let max=0,count=0;
    while(performance.now()-start<980){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      max=Math.max(max,drum.rotation.x);
      if(drum.rotation.x>.001 && drum.rotation.x<1.046) count++;
    }
    return [max,count];
  });
  console.log({turn,samples});
  assert(Math.abs(turn-Math.PI/3)<1e-5 && samples>0);
  assert.deepEqual(errors,[]);
  assert(result.list.bent);
  for(const id of ['back','gun','cup','dice'])assert.equal(!!result.list[id],gold,id);
  assert(result.gears>0);
  await p.close();
}
try {await inspect(1280,true);await inspect(390,false)} finally {await b.close()}
