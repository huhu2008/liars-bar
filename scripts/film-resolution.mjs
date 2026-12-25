import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome'});
const errors=[];
/** 记录真正提交牌桌绘制的帧缓冲，区分单采样离屏合成与直接绘制。 */
async function inspect(page,width,height,mode){
  await page.setViewportSize({width,height});
  await page.evaluate(async mode=>{
    const module=performance.getEntriesByType('resource').find(r=>r.name.includes('/src/quality.ts'));
    (await import(module.name)).setQuality(mode);
  },mode);
  await page.waitForTimeout(650);
  const frame=await page.evaluate(async()=>{
    const {gl,scene}=window.stage,ctx=gl.getContext(),render=gl.render;
    let samples,frames=0,complete=true;
    // 仅检查真实场景，不把后续全屏合成或光照贴图当成游戏画面。
    gl.render=function(s,c){
      if(s===scene){
        frames++;
        samples=gl.getRenderTarget()?.samples??-1;
        if(frames===1)complete=ctx.checkFramebufferStatus(ctx.FRAMEBUFFER)===ctx.FRAMEBUFFER_COMPLETE;
      }
      return render.call(gl,s,c);
    };
    try{await new Promise(resolve=>setTimeout(resolve,800))}
    finally{gl.render=render}
    // 读取当前设备的交集，低端设备不可假定一定支持四倍多采样。
    const formats=[ctx.RGBA16F,ctx.DEPTH_COMPONENT24].map(f=>Array.from(ctx.getInternalformatParameter(ctx.RENDERBUFFER,f,ctx.SAMPLES)??[]));
    // 桌面与附属模型在同一画布切档，低档也要保留花色，但不创建细绒纹理。
    const table=scene.getObjectByName('table-trial.glb')?.getObjectByName('geometry_0');
    const cloth=table&&gl.properties.get(table.material).uniforms;
    const ink=cloth?.feltInk?.value?.image?.width;
    const nap=!!cloth?.feltNap?.value;
    return {ink,nap,samples,frames,complete,formats,w:ctx.drawingBufferWidth,h:ctx.drawingBufferHeight,
      hdr:gl.extensions.has('EXT_color_buffer_float')||gl.extensions.has('EXT_color_buffer_half_float'),error:ctx.getError()};
  });
  console.log(mode,width,height,JSON.stringify(frame));
  assert.equal(frame.ink,1024);
  assert.equal(frame.nap,mode!=='low');
  assert.ok(frame.frames>1&&frame.complete&&frame.error===0);
  return frame;
}

/** 同一局跨越分辨率边界后再切换画质，检查释放、恢复和触屏回退。 */
async function play(hasTouch){
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2,hasTouch});
  try{
    await page.routeWebSocket(/.*/,()=>{});
    await page.addInitScript(()=>localStorage.setItem('liars-bar:quality','high'));
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
    await page.goto(new URL('?probe=1&turn=650000',process.env.GAME_URL||'http://localhost:5183/').href);
    await page.waitForFunction(()=>window.__STORE__);
    await page.evaluate(()=>window.__STORE__.getState().chooseCharacter('fox',4,{opponents:['rogue','mage','cat'],difficulty:'standard'}));
    await page.waitForFunction(()=>window.__STORE__.getState().deadline!==null&&document.querySelector('[data-card]')?.style.getPropertyValue('--hand-pose'));
    await page.waitForFunction(async()=>{
      const mod=performance.getEntriesByType('resource').find(r=>r.name.includes('/@react-three_fiber.js'));
      if(!mod)return false;
      const {_roots}=await import(mod.name);
      window.stage=[..._roots.values()].map(r=>r.store.getState()).find(s=>s.scene.getObjectByName('OpponentStack-1'));
      return window.stage?.scene.getObjectsByProperty('name','EyeSocketLeft').length>=3;
    });
    for(const [w,h,max] of hasTouch?[[390,844,-1]]:[[960,540,4],[1280,720,2],[1920,1080,0],[1960,1100,-1],[1280,720,2]]){
      const frame=await inspect(page,w,h,'high');
      if(!hasTouch)assert.deepEqual([frame.w,frame.h],[2*w,2*h]);
      const expected=max<0||!frame.hdr?-1:[4,2].find(n=>n<=max&&frame.formats.every(list=>list.includes(n)))??0;
      assert.equal(frame.samples,expected);
      if(process.env.FILM_OUT)await page.screenshot({path:process.env.FILM_OUT+'/'+w+'.jpg',quality:94});
    }
    if(!hasTouch){
      for(const q of ['low','balanced'])assert.equal((await inspect(page,1280,720,q)).samples,-1);
      const restored=await inspect(page,1280,720,'high');
      if(restored.hdr)assert.ok(restored.samples>=0);
    }
  }finally{await page.close()}
}
try{await play(false);await play(true);assert.deepEqual(errors,[])}
finally{await browser.close()}
