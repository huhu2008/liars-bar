import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1.5 });
// 同步收集浏览器端抛出的错误。
page.on('pageerror', error => failures.push(error.message));

/** 将指定角色放入三个座位，核对他们各自的质疑反应和庆祝。 */
async function setSeats(trio) {
  const { CHARACTERS } = await import('/src/data/characters.ts');
  const characters = [CHARACTERS.find(c => !trio.includes(c.species)), ...trio.map(id => CHARACTERS.find(c => c.species === id))];
  const players = window.auditGame.players.map((p,i) => ({ ...p, name: characters[i].name }));
  window.snap = { ...window.auditGame, players, turnSeat: 0, pendingPlay: null, lastReveal: null };
  window.__STORE__.setState({ characters, game: window.snap, awaitingCardFlip: false, thinkingSeat: null, speakingSeat: null, tenseSeat: null, shotSeat: null, inputLocked: false });
}

const failures = [];
page.on('console',msg=>{ if(msg.type()==='error') failures.push(msg.text().slice(0,250)) });

// 不改音频内容，只记录媒体源实际连接到的左右声像节点。
await page.addInitScript(()=>{
  const connect=MediaElementAudioSourceNode.prototype.connect;
  window.routing=[];
  MediaElementAudioSourceNode.prototype.connect=function(...args){
    if(args[0] instanceof StereoPannerNode) window.routing.push({src:this.mediaElement.src,bus:args[0]});
    return connect.apply(this,args);
  };
});
try {
  const base = process.env.GAME_URL || 'http://localhost:5183/';
  await page.goto(base + '?probe=1&turn=650000');
  // 固定四人阵容，避免快速入座随机分配的首轮发言人令镜头偏离中线。
  await page.waitForFunction(()=>window.__STORE__);
  await page.evaluate(()=>window.__STORE__.getState().chooseCharacter('mage',4,{opponents:['cat','fox','boar'],difficulty:'standard'}));
  await page.waitForFunction(() => window.__SEL__?.myTurn);
  // 定位当前页面实际使用的 R3F 根节点，不依赖历史构建的哈希。
  await page.evaluate(async () => {
    const deadline = performance.now() + 15000;
    while (performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 80));
      const resource = performance.getEntriesByType('resource').find(r => r.name.includes('/@react-three_fiber.js'));
      if (!resource) continue;
      const fiber = await import(resource.name);
      window.auditScene = [...fiber._roots.values()].map(r => r.store.getState()).find(r => r.scene.getObjectByName('OpponentStack-1'));
      if (!window.auditScene) continue;
      window.auditGame = structuredClone(window.__STORE__.getState().game);
      return;
    }
    throw Error("牌桌场景未就绪");
  });
  await page.evaluate(setSeats,['cat','fox','boar']);
  await page.waitForFunction(()=>window.auditScene.scene.getObjectByName('IdleTankard')?.visible,null,{timeout:25000});
  await page.waitForTimeout(680);
  await page.screenshot({path:'/tmp/living-sip.jpg'});
  await page.waitForTimeout(1750);
  await page.screenshot({path:'/tmp/living-chin.jpg'});
  await page.waitForTimeout(1500);
  await page.screenshot({path:'/tmp/living-tap.jpg'});
  // 使用三座真实媒体节点，记录相机旋转前后的声像。
  const audio=await page.evaluate(async()=>{
    // 与游戏共用实际加载的模块，否则 Vite 热更新参数会创建第二套音频上下文。
    const moduleUrl=path=>performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname===path).name;
    const {sfx,effectContext}=await import(moduleUrl('/src/audio/sfx.ts'));
    const {voice}=await import(moduleUrl('/src/audio/voice.ts'));
    const {pickLineCue}=await import('/src/data/characters.ts');
    const character=window.__STORE__.getState().characters[1];
    const cue=pickLineCue(character,'challenge');
    // 显式等待浏览器音频上下文就绪，避免媒体源走原生回退。
    voice.stop();
    voice.setEnabled(true);
    await effectContext()?.resume();
    // 清空开场的自动注视，在镜头回正后比较左右声道。
    window.__STORE__.setState({speakingSeat:null,thinkingSeat:null,tenseSeat:null});
    await new Promise(r=>setTimeout(r,1000));
    window.routing=[];
    sfx('card-play',.3,1);sfx('challenge',.3,3);
    void voice.speakAudio(cue.text,{name:character.name,pitch:1,rate:1},cue.audio,{seat:1});
    // 等待真实媒体源接入，超时输出实际路由，保留后续同座校验。
    const until=performance.now()+4000;
    while(window.routing.length<3 && performance.now()<until)await new Promise(r=>setTimeout(r,40));
    if(window.routing.length<3)throw Error(JSON.stringify(window.routing.map(item=>item.src)));
    if (window.routing[0].bus !== window.routing[2].bus) throw Error("同座语音和音效未共用声像");
    return window.routing.map(item=>[item.src.split('/').at(-1),item.bus.pan.value]);
  });
  console.log('媒体空间声',audio);
  assert.ok(audio.length>=3 && audio[0][1]>.3 && audio[1][1]<-.3 && audio[2][1]>.3);
  const report=await page.evaluate(async()=>{
    const {camera,gl}=window.auditScene;
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const st=window.__STORE__;
    const current=()=>Math.hypot(camera.position.x,camera.position.z);
    const rest=current();
    // 特效关闭和系统减弱档均不得改变眼位。
    const {setFx}=await import('/src/fx.ts');
    setFx(0);
    st.setState({awaitingCardFlip:true});
    await wait(550);
    const disabled=current();
    setFx(.5);
    await wait(550);
    const reduced=current();
    setFx(1);
    await wait(900);
    const challenge=current();
    st.setState({awaitingCardFlip:false});
    const game=structuredClone(window.snap);
    game.players[2].alive=game.players[3].alive=false;
    st.setState({game});
    await wait(800);
    const duel=current();
    /** 让手动视角接管，检查是否停止自动推近，以及在播的方位是否更新。 */
    const send=(type,x)=>gl.domElement.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:160,pointerId:1,isPrimary:true,bubbles:true}));
    send('pointerdown',100); send('pointermove',360);send('pointerup',360);
    await wait(700);
    const manual=current(), pan=window.routing[0].bus.pan.value;
    // 使用画布已订阅的模块实例，避免 Vite 热更新后写到另一个偏好存储。
    const qualityUrl=performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname==='/src/quality.ts').name;
    const {makeDprGovernor,setQuality}=await import(qualityUrl);
    // 固定刷新间隔时，降档没有收益。随后模拟负载突增和恢复。
    const capped=makeDprGovernor(1.8);
    let stable,overloaded,recovered;
    for(let i=0;i<360;i++)stable=capped((i%2 ? 33.1 : 33.56)/1000);
    for(let i=0;i<150;i++)overloaded=capped(.04);
    for(let i=0;i<1800;i++)recovered=capped(.016);
    if(stable!==1.8||overloaded>=1.5||recovered!==1.8)throw Error(JSON.stringify({stable,overloaded,recovered}));
    const measure=makeDprGovernor(1.8);
    let low,high;
    for(let i=0;i<150;i++)low=measure(.04);
    for(let i=0;i<1800;i++)high=measure(.016);
    setQuality('low');await wait(300);
    const fixedLow=gl.getPixelRatio();
    setQuality('high');await wait(300);
    const fixedHigh=gl.getPixelRatio();
    const {readComposure}=await import('/src/three/tableEmotion.ts');
    const log=[1,2].flatMap(round=>['challenge','reveal','shot'].map((kind,i)=>({kind,round,seat:[1,2,1][i]})));
    const mood=round=>readComposure({seats:[1,2,3],round,log});
    return {rest,disabled,reduced,challenge,duel,manual,pan,stable,overloaded,recovered,low,high,fixedLow,fixedHigh,mood:mood(3),later:mood(4),end:mood(6)};
  });
  console.log('镜头、手动接管、分辨率和跨轮情绪',report);
  assert.ok(Math.abs(report.disabled-report.rest)<.01 && Math.abs(report.reduced-report.rest)<.01);
  assert.ok(report.challenge<report.rest-.085 && report.duel<report.rest-.05);
  assert.ok(Math.abs(report.manual-report.rest)<.012 && report.pan<.12);
  assert.ok(report.low<1.5 && report.high===1.8 && report.fixedLow===1 && report.fixedHigh===1.5);
  assert.ok(report.mood[1]<report.later[1] && report.mood[2]>report.later[2] && report.end[1]===0);
  assert.deepEqual(failures,[]);
} finally {
  console.log(failures.slice(0,2));
  await browser.close();
}
