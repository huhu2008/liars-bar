// 固定受罚座位，检查四种视角的实际骨架、枪管投影、火焰和烟雾。
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const ids = ['rogue', 'mage', 'fox', 'cat', 'raven', 'boar'];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1140), height: Number(process.env.HEIGHT || 760) } });
const failures = [], records = [];
// 同步收集浏览器端抛出的错误。
page.on('pageerror', error => failures.push(error.message));

/** 把本人和三个对手分别轮换六种模型，保留实际牌局和坐姿。 */
async function setSeats(trio) {
  const { CHARACTERS } = await import('/src/data/characters.ts');
  const characters = trio.map(id => CHARACTERS.find(c => c.species === id));
  const players = window.auditGame.players.map((p,i) => ({ ...p, name: characters[i].name }));
  window.snap = { ...window.auditGame, players, turnSeat: 0, pendingPlay: null, lastReveal: null };
  window.__STORE__.setState({ characters, game: window.snap, awaitingCardFlip: false, thinkingSeat: null, speakingSeat: null, tenseSeat: null, shotSeat: null, inputLocked: false });
}
try {


  const base = process.env.GAME_URL || 'http://localhost:5183/';
  await page.goto(base + '?probe=1&turn=650000&speed=1.35');
  await page.getByRole('button', { name: /入座/ }).first().click();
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
  for (let i = 0; i < ids.length; i++) {
    const trio = [0, 1, 2, 3].map(k => ids[(i + k) % ids.length]);

    await page.evaluate(setSeats, trio);
    await page.waitForTimeout(300);
    // 等待所有模型完成异步挂载，避免测到预加载替身。
    await page.waitForFunction(() => [1, 2, 3].every(seat => window.auditScene.scene.getObjectByName('OpponentStack-' + seat)?.parent.children[0].getObjectByName('GripFrame')));
    await page.waitForTimeout(400);
    // 米拉发牌时两腕仍在原夹点，持枪只能出现一副爪骨。两次测试共用实际场景。
    if(trio[0]==='cat'){
      const deal=await page.evaluate(async()=>{
        const store=window.__STORE__,scene=window.auditScene.scene;
        const previous=store.getState().dealSignal;
        store.setState({dealSignal:Math.max(1,previous+1),handHidden:false});
        let visible=0,shift=0,travel=0,initial=null;
        const start=performance.now();
        while(performance.now()-start<1100){
          await new Promise(resolve=>requestAnimationFrame(resolve));
          const grip=scene.getObjectByName('PlayerCardGrip');
          if(!grip?.visible||store.getState().dealSignal===previous)continue;
          const left=grip.getObjectByName('MilaWrist-left'),right=grip.getObjectByName('MilaWrist-right');
          if(!left||!right)continue;
          if(!initial)initial=grip.position.clone();
          travel=Math.max(travel,initial.distanceTo(grip.position));
          shift=Math.max(shift,left.position.length(),right.position.length());
          visible++;
        }
        return {visible,travel,shift};
      });
      console.log('米拉发牌',deal);
      assert.ok(deal.visible>4&&deal.travel>.01&&deal.shift<.0001);
    }
    for (const seat of [0,1,2,3]) {
      const died = (i + seat) % 2 === 0;
      const level = i === 4 ? 0 : i === 3 ? .5 : 1;
      // 逐帧读取场景图，不依赖固定截图延时，低帧率下也能捕获枪口焰。
      const result = await page.evaluate(async ({seat,died,level})=>{
        const T=await import('/node_modules/.vite/deps/three.js');
        const {setFx}=await import('/src/fx.ts');
        setFx(level);
        const game=structuredClone(window.snap);
        game.lastReveal={playSeat:seat,challengerSeat:(seat+1)%4,cards:[game.players[seat].hand[0]],truthful:false,punishedSeat:seat,died,chamber:0,bullets:1};
        game.phase='round_end';
        window.__STORE__.setState({game,shotSeat:seat,handHidden:true});
        const {scene,camera}=window.auditScene;
        const actor=seat?scene.getObjectByName('OpponentStack-'+seat).parent:scene;
        const rig=actor.getObjectByName(seat?'OpponentShotRig':'PlayerShotRig');
        const muzzle=rig.getObjectByName('GunMuzzle');
        const palm=seat?actor.getObjectByName('GripFrame').parent:null;
        const pos=o=>o.getWorldPosition(new T.Vector3());
        const species=window.__STORE__.getState().characters[seat].species;
        let error=0, angle=0, flash=false, smoke=false, shake=false, lit=false, seen=false, hand=false;
        // 前后两段允许抬枪与后坐，瞄准段逐帧检查最大偏角；另外统计整条轨迹的连续性。
        const frames=[0,0,0,0];
        let prev=null, largestStep=0, visibleAim=0;
        const since=performance.now();
        while(performance.now()-since<1650) {
          await new Promise(resolve=>requestAnimationFrame(resolve));
          if (!rig.visible || !rig.parent.visible) continue;
          const time=rig.userData.shotTime;
          if(time===undefined) continue;
          const phase = time < .56 ? 0 : time < .75 ? 1 : time < (died ? .87 : 1.23) ? 2 : 3;
          frames[phase]++;
          const origin=pos(muzzle);
          if(prev) largestStep=Math.max(largestStep,origin.distanceTo(prev));
          prev=origin;
          const pt=pos(muzzle).project(camera);
          if(palm) error=Math.max(error,pos(palm).distanceTo(pos(rig)));
          const aim=seat?pos(actor.getObjectByName('EyeSocketLeft')).lerp(pos(actor.getObjectByName('EyeSocketRight')),.5)
            .add(new T.Vector3(species==='fox'?.045:-.045,.008,-.055).applyQuaternion(actor.children[0].quaternion))
            :camera.localToWorld(new T.Vector3(.106,.062,0).multiplyScalar(rig.scale.x));
          const axis=new T.Vector3(1,0,0).transformDirection(muzzle.matrixWorld);
          if(phase===1) {
            angle=Math.max(angle,axis.angleTo(aim.sub(origin))*180/Math.PI);
            if(Math.abs(pt.x)<1 && Math.abs(pt.y)<1 && pt.z<1) visibleAim++;
            seen=true;
          }
          if(!seat) rig.traverseVisible(o=>{if(o.isSkinnedMesh)hand=true});
          flash ||= muzzle.children[0].visible;
          smoke ||= rig.getObjectByName('GunSmoke').visible;
          lit ||= scene.getObjectByName('ShotLight').intensity>0;
          shake ||= !!camera.userData.shotImpulse;
        }
        // 第一人称的枪和手属于同一刚性父组。测量实际蒙皮后木柄两侧的指腹采样，而不只检查手模是否存在。
        let pads=[0,0];
        if(!seat) {
          if(species==='cat'){
            const grip=rig.getObjectByName('TriggerGrip');
            let roots=0;
            // 按骨架根计数，避免把同一只爪的毛发与皮肤算成两只手。
            grip.traverse(o=>{if(o.name==='PawRoot')roots++});
            if(roots!==1||grip.getObjectByName('MilaWrist-left')||grip.getObjectByName('MilaWrist-right'))throw Error('米拉持枪混入双爪牌姿 '+roots);
          }
          const inverse=rig.matrixWorld.clone().invert();
          rig.getObjectByName('TriggerGrip').traverse(o=>{
            if(!o.isSkinnedMesh) return;
            o.skeleton.update();
            const mat=inverse.clone().multiply(o.matrixWorld);
            const point=new T.Vector3();
            for(let j=0;j<o.geometry.attributes.position.count;j++){
              o.getVertexPosition(j,point).applyMatrix4(mat);
              // 木柄 y=-35…22 毫米的横截面宽度约 40～53 毫米，中心线随高度前倾。
              if(point.y<-.035 || point.y>.022) continue;
              const x=point.x+.014-point.y*.38;
              if(Math.abs(x)>.028) continue;
              const shell=(.021-point.y*.15)*Math.sqrt(Math.max(0,1-(x/.029)**2));
              if(Math.abs(Math.abs(point.z)-shell)<.004) pads[Number(point.z>0)]++;
            }
          });
        }
        window.__STORE__.setState({shotSeat:null});
        return {species,seat,died,level,error,frames,pads,visibleAim,largestStep:+largestStep.toFixed(3),angle:+angle.toFixed(3),seen,flash,smoke,lit,shake,hand};
      },{seat,died,level});
      const live = died && level>0;
      if (!result.seen || result.frames.some(n=>n<1) || result.visibleAim===0 || result.largestStep>.32 || (!seat&&result.pads.some(n=>!n)) || result.angle>.5 || result.error>.001 || result.flash!==live || result.lit!==live || result.smoke!==live || result.shake!==(level===1) || (!seat&&!result.hand)) failures.push(result);
      records.push(result);
      console.log(JSON.stringify(result));
      await page.waitForTimeout(85);
    }
  }
  assert.equal(records.length,24);
  assert.deepEqual(failures,[]);
  console.log('六人第一人称和三座瞄准、握点、烟焰、镜头与三档强度通过');
} finally { await browser.close() }
