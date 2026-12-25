// 在浏览器中复用真实的转向函数，检查短暂停顿和跨座换人。
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage();
  await page.goto(process.env.GAME_URL||'http://localhost:5183/');
  const rows=await page.evaluate(async()=>{
    const {makeListeningFocus}=await import('/src/three/listeningFocus.ts');
    const rows=[];
    for(const fps of [30,60,120]){
      for(const delay of [0,.08,.04,.075,.1,.03]){
        const focus=makeListeningFocus(),dt=1/fps;
        for(let i=0;i<fps;i++)focus(dt,0,false,.8,.62,delay,.62);
        const hold={...focus(.1,undefined,true,-1,.62,delay,.62)};
        const frozen={...focus(0,undefined,true,-1,.62,delay,.62)};
        let eyes=0,head=0;
        // 从玩家座位转向另一侧，记录眼、头各自首次离开原方向的时刻。
        for(let i=1;i<=fps;i++){
          const p=focus(dt,3,false,-.8,.62,delay,.62);
          if(!eyes&&p.eye<.78)eyes=i/fps;
          if(!head&&p.head<.60)head=i/fps;
        }
        // 同一人停顿较长后重新开口，颈部从当前角度重新出发。
        for(let i=0;i<Math.round(.30*fps);i++)focus(dt,undefined,true,0,-.3,delay,.62);
        const resumed=focus(dt,3,false,-.8,-.3,delay,.62).head;
        const interrupted=focus(dt,undefined,false,0,0,delay,.62).weight;
        rows.push({hold,frozen,eyes,head,resumed,interrupted});
      }
    }
    return rows;
  });
  for(const r of rows){
    assert.deepEqual(r.frozen,r.hold);
    assert.equal(r.hold.weight,1);
    assert.equal(r.hold.eye,.8);
    assert.ok(r.eyes>0&&r.head>r.eyes);
    assert.equal(r.resumed,-.3);
    assert.equal(r.interrupted,0);
  }
  console.log(rows.length,'组，眼睛提前秒数',Math.min(...rows.map(r=>r.head-r.eyes)),Math.max(...rows.map(r=>r.head-r.eyes)));
}finally{await browser.close()}
