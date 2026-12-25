import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const output=process.env.DICE_OUTPUT||'/tmp/dice-stage';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});

/** 确认盅具可直接点击，监测已安排的声响和逐盅公开的 DOM 点数。 */
async function inspect(){
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,260))});
  await p.routeWebSocket(/.*/,()=>{});
  await p.addInitScript(()=>{
    // 保存浏览器实际启动的声音节点，不替换音频输出。
    window.hits=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      window.hits.push({time:this.context.currentTime,state:this.context.state});
      return start.apply(this,args);
    };
  });
  await p.goto(process.env.BASE||'http://localhost:5183/');
  await p.getByRole('button',{name:'骗子骰子'}).click();
  const room=p.locator('.dice-room');
  await p.locator('.dice-room[data-ready=true][data-rolling=false]').waitFor();
  await p.locator('.dice-fallback').first().waitFor({state:'detached'});
  // 保留真实纵横比，验证最小窗口、竖屏和桌面；检查可见操作区和悬浮窗。
  for(const [width,height] of [[320,568],[390,844],[1280,830],[740,360],[568,320]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(520);
    const metrics=await room.evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]);
    assert.equal(metrics[0],metrics[1]);
    assert.equal(metrics[2],metrics[3]);
    await p.screenshot({path:output+'/'+width+'.jpg',quality:94});
    console.log(width,metrics);
  }
  await p.setViewportSize({width:390,height:844});
  const felt=p.locator('.dice-felt');
  await p.waitForTimeout(440);
  const box=await felt.boundingBox();
  const cup=()=>p.mouse.click(box.x+box.width*.5,box.y+box.height*.85);
  await cup();
  await room.getByRole('button',{name:/盖盅/}).waitFor();
  await p.waitForTimeout(360);
  await p.screenshot({path:output+'/peek.jpg'});
  await cup();
  await room.getByRole('button',{name:/偷看/}).waitFor();
  // 从公开 DOM 记录每一盅的次序，在全桌揭完以前不能给出实际总数。
  await room.evaluate(el=>{
    window.sequence=[];
    new MutationObserver(()=>{
      window.sequence.push([Number(el.dataset.revealed),el.querySelectorAll('[aria-label="未揭晓"]').length,
        el.innerText.includes('实有')]);
    }).observe(el,{attributes:true,attributeFilter:['data-revealed']});
  });
  await room.getByRole('button',{name:'减少数量'}).waitFor();
  const plus=room.getByRole('button',{name:'增加数量'});
  while(await plus.isEnabled())await plus.click();
  await room.getByRole('button',{name:/^叫 /}).click();
  await room.getByText(/开盅 · 实有/).waitFor();
  const counters=await p.evaluate(()=>({sequence:window.sequence,hits:window.hits.filter(h=>h.state==='running').length}));
  console.log(counters);
  assert.deepEqual(counters.sequence,[[1,9,false],[2,6,false],[3,3,false],[4,0,true]]);
  assert(counters.hits>10);
  await p.waitForTimeout(380);
  await p.screenshot({path:output+'/opened.jpg'});
  await room.getByRole('button',{name:'下一轮掷骰'}).click();
  await p.waitForTimeout(335);
  await p.screenshot({path:output+'/shake.jpg'});
  await room.getByRole('button',{name:'关闭'}).click();
  assert.deepEqual(errors,[]);
  await p.close();
}
try{await inspect()}finally{await browser.close()}
