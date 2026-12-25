// 用真实牌桌复测逐帧松手。可指定角色，例如 node scripts/grip-motion.mjs rogue。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ids = process.argv.length > 2 ? process.argv.slice(2) : ['rogue','mage','fox','raven','cat','boar'];
const folder = process.env.GRIP_OUTPUT || '/tmp/grip-motion';
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1140), height: Number(process.env.HEIGHT || 760) } });
const failures = [], records = [];
// 捕获浏览器异步异常，防止渲染失败时误报通过。
page.on('pageerror', error => failures.push(error.message));
/** 在真实牌局切换第一人称角色，并按用例指定的张数保留手牌。 */
async function setCase({ id, count }) {
  const { CHARACTERS } = await import('/src/data/characters.ts');
  const state = window.__STORE__;
  state.getState().backToSelect();
  const actor = CHARACTERS.find(c => c.id === id);
  const players = window.auditGame.players.map(player => ({
    ...player, name: actor.name, hand: player.hand.slice(0, count),
  }));
  state.setState({
    handHidden: false, dealSignal: Math.max(1, state.getState().dealSignal + 1),
    characterId: id, screen: 'table', awaitingCardFlip: false, revealAt: null, challengeReveal: null,
    characters: [actor, ...CHARACTERS.filter(c => c !== actor).slice(0, 3)],
    game: { ...window.auditGame, turnSeat: 0, players, pendingPlay: null, lastReveal: null },
    selected: [], thinkingSeat: null, inputLocked: false,
  });
}

/** 帧末读取已经用于渲染的骨骼与牌面，避免将前一帧的骨架和当前帧的牌混在一起。 */
async function recordPlay() {
  const T = await import('/node_modules/.vite/deps/three.js');
  const { tableCardSlot, CARD_W, CARD_D } = await import('/src/three/constants.ts');
  const { gl, scene } = window.auditScene;
  const state = window.__STORE__.getState();
  const grip = scene.getObjectByName('PlayerCardGrip');
  const bones = [], meshes = [], frames = [], images = [];
  const canvas = document.createElement('canvas');
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  // 每个顶点每帧只做一次蒙皮，复用缓冲区，避免逐张牌反复计算骨骼。
  grip.traverseVisible(node => {
    if (node.isBone) bones.push({ node, position: node.position.clone(), scale: node.scale.clone(), q: node.quaternion.clone(), prev: node.quaternion.clone() });
    if (node.isMesh) {
      const n = node.geometry.attributes.position.count;
      meshes.push({ node, world: Array.from({ length: n }, () => new T.Vector3()), local: Array.from({ length: n }, () => new T.Vector3()) });
    }
  });
  if (!meshes.length || !state.selected.length) throw Error('未取得手部或选牌');
  // 留出牌边千分之一宽度，仅忽略贴边和浮点误差。
  function cutsPaper(a, b, c, w, d) {
    const points = [];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      if ((p.y > 0) !== (q.y > 0)) points.push(p.clone().lerp(q, p.y / (p.y - q.y)));
    }
    if (points.length !== 2) return false;
    let start = 0, end = 1;
    for (const [axis, half] of [['x', w / 2], ['z', d / 2]]) {
      const limit = half - w * .001;
      const origin = points[0][axis], step = points[1][axis] - origin;
      if (Math.abs(step) < 1e-10) {
        if (Math.abs(origin) > limit) return false;
      } else {
        const i = (-limit - origin) / step, j = (limit - origin) / step;
        start = Math.max(start, Math.min(i, j));
        end = Math.min(end, Math.max(i, j));
      }
    }
    return end >= start;
  }
  // 在相邻飞牌的局部坐标中检查两个三角形，检测半空翻面时的相互切穿。
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>new T.Vector3(x*CARD_W/2,0,z*CARD_D/2));
  const relative=new T.Matrix4();
  /** 比较两张实际渲染的牌，略过同时贴桌的共面情况。 */
  function crosses(a,b){
    relative.copy(b.matrixWorld).invert().multiply(a.matrixWorld);
    const [p,q,r,s]=corners.map(point=>point.clone().applyMatrix4(relative));
    if(Math.max(p.y,q.y,r.y,s.y)<1e-6 || Math.min(p.y,q.y,r.y,s.y)>-1e-6)return false;
    return cutsPaper(p,q,r,CARD_W,CARD_D)||cutsPaper(p,r,s,CARD_W,CARD_D);
  }
  /** 排除与纸面同侧的面片，只精测横跨纸面的三角形。 */
  function inspectCard(card, frame) {
    let box;
    card.traverseVisible(node => { if (node.geometry?.type === 'BoxGeometry') box = node; });
    if (!box) throw Error('缺失可见牌面 ' + card.name);
    const inverse = box.matrixWorld.clone().invert();
    const { width, depth } = box.geometry.parameters;
    let cuts = 0;
    for (const { node, world, local } of meshes) {
      if (!node.visible) continue;
      for (let i = 0; i < local.length; i++) {
        const v = local[i].copy(world[i]).applyMatrix4(inverse);
        // 仅在剩余手牌范围内估计指腹到纸面的最近距离，单位依照宽 63 毫米的实体牌。
        if (frame && Math.abs(v.x) <= width / 2 && Math.abs(v.z) <= depth / 2) {
          frame.gapMm = Math.min(frame.gapMm, Math.max(0, Math.abs(v.y) * 63 / width - .15));
        }
      }
      const idx = node.geometry.index?.array;
      for (let i = 0; i < (idx?.length ?? local.length); i += 3) {
        const a = local[idx?.[i] ?? i], b = local[idx?.[i+1] ?? i+1], c = local[idx?.[i+2] ?? i+2];
        if ((a.y > 0) === (b.y > 0) && (a.y > 0) === (c.y > 0)) continue;
        if (cutsPaper(a, b, c, width, depth)) cuts++;
      }
    }
    return cuts;
  }
  const render = gl.render;
  let start;
  return new Promise((resolve, reject) => {
    /** 无论失败还是完成，都解除渲染钩子。 */
    function finish(error) {
      gl.render = render;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve({ frames, images, boneCount: bones.length, tableY: tableCardSlot(0, 1)[1] });
    }
    const timer = setTimeout(() => finish(Error('出牌超时')), 8000);
    // 每次画面合成后采样，跳过离屏通道。
    gl.render = function (...args) {
      render.apply(this, args);
      if (gl.getRenderTarget() !== null) return;
      try {
        const flying = [], held = [];
        scene.traverseVisible(node => {
          if (node.name === 'SelfPlayedCard' && state.selected.includes(node.userData.cardId)) flying.push(node);
          if (node.name.startsWith('HandCard-')) held.push(node);
        });
        if (!flying.length) return;
        const now = performance.now();
        start ??= now;
        const t = now - start;
        const frame = { t, visible: grip.visible, held: held.length, flying: flying.map(card => card.position.toArray()), moved: 0, stretch: 0, angle: 0, step: 0, gapMm: Infinity, open: 0, heldCuts: 0, flightCuts: 0 };
        // 记录两侧趾根相对转角，避免只检测到整体抬爪却漏掉分趾动作。
        const outside=state.characterId==='raven'?'PawFront20':state.characterId==='boar'?'PawFront10':null;
        if(outside&&grip.visible){
          const innerToe=grip.getObjectByName('PawFront00'),outerToe=grip.getObjectByName(outside);
          if(!innerToe||!outerToe)throw Error('前趾骨骼缺失');
          frame.toeFan=innerToe.rotation.y-outerToe.rotation.y;
          // 首趾还会执行捻牌，外趾不参与，可单独判断保留余牌时是否误松开。
          frame.outerFan=Math.abs(outerToe.rotation.y);
        }
        // 米拉两侧父组互为镜像，用局部外移量核对末牌松腕时序。
        if(state.characterId==='cat'&&grip.visible){
          const left=grip.getObjectByName('MilaWrist-left'),right=grip.getObjectByName('MilaWrist-right');
          if(!left||!right)throw Error('缺少双爪腕部');
          frame.supportOut=-left.position.x;
          frame.leadOut=-right.position.x;
        }
        frame.crossings=0;
        for(let i=1;i<flying.length;i++)for(let j=0;j<i;j++){
          if(crosses(flying[i],flying[j]))frame.crossings++;
        }
        if (grip.visible) {
          for (const { node, position, scale, q, prev } of bones) {
            const angle = node.quaternion.angleTo(q);
            if (angle > .0001) frame.moved++;
            frame.angle = Math.max(frame.angle, angle);
            frame.step = Math.max(frame.step, node.quaternion.angleTo(prev));
            prev.copy(node.quaternion);
            frame.stretch = Math.max(frame.stretch, node.position.distanceTo(position), node.scale.distanceTo(scale));
          }
          for (const { node, world } of meshes) {
            const index = node.morphTargetDictionary?.CardReleaseOpen;
            if (index !== undefined) frame.open = Math.max(frame.open, node.morphTargetInfluences[index]);
            for (let i = 0; i < world.length; i++) node.getVertexPosition(i, world[i]).applyMatrix4(node.matrixWorld);
          }
          for (const card of held) frame.heldCuts += inspectCard(card, frame);
          for (const card of flying) frame.flightCuts += inspectCard(card);
        }
        if (!grip.visible || !held.length) frame.gapMm = 0;
        frame.checkMs = performance.now() - now;
        frames.push(frame);
        // 记录离手、指节放松、收腕与最终落牌。
        if (t >= [45, 130, 205, 750][images.length]) {
          canvas.getContext('2d').drawImage(gl.domElement, 0, 0, innerWidth, innerHeight);
          images.push(canvas.toDataURL('image/jpeg', .92).split(',')[1]);
        }
        if (t >= 900 && images.length === 4) finish();
      } catch (err) { finish(err); }
    };
    state.playSelected();
  });
}
try {
  const base = process.env.GAME_URL || 'http://localhost:5183/';
  await page.goto(base + '?probe=1&turn=650000');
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
  for (const id of ids) {
    // 补测中间抽牌、非连续选牌以及二张、三张同时出完的情况。
    const cases=process.env.GRIP_SIDE==='mixed' ? [[5,1],[5,2],[5,3],[2,2],[3,3]] : [[5,1],[5,2],[5,3],[1,1]];
    for (const [count, n] of cases) {
      const label = id + '-' + count + '-' + n;
      await page.evaluate(setCase, { id, count });
      await page.waitForTimeout(1100);
      // 手模、牌扇和选牌动画完成后才开始录制。
      await page.waitForFunction(() => {
        let ready = false;
        const { scene } = window.auditScene;
        scene.getObjectByName('PlayerCardGrip')?.traverseVisible(node => { if (node.isMesh) ready = true; });
        return ready && window.__STORE__.getState().game.players[0].hand.every(c => scene.getObjectByName('HandCard-' + c.id)?.userData.hasHandPose);
      });
      // 分别抽取牌扇两端，验证首层和末层被移走时的夹持深度。
      await page.evaluate(({ number, side }) => {
        const state = window.__STORE__.getState();
        const hand = state.game.players[0].hand;
        const mixed=number===1 ? [hand[2]] : number===2 ? [hand[0],hand[4]] : [hand[0],hand[2],hand[4]];
        const selected = side==='mixed' && hand.length===5 ? mixed : side==='right' ? hand.slice(-number) : hand.slice(0,number);
        for (const card of selected) state.toggleCard(card.id);
      }, { number: n, side: process.env.GRIP_SIDE });
      await page.waitForTimeout(350);
      const { images, frames, boneCount, tableY } = await page.evaluate(recordPlay);
      images.forEach((image, i) => fs.writeFileSync(path.join(folder, label + '-' + i + '.jpg'), Buffer.from(image, 'base64')));
      // 只把实际出现在画面上的几何穿透记作失败。
      const max = key => Math.max(...frames.map(frame => frame[key]));
      const last = frames.at(-1);
      const stats = { label, boneCount, frames: frames.length, moved: max('moved'), stretch: max('stretch'), angle: max('angle'), step: max('step'), gapMm: max('gapMm'), open: max('open'), heldCuts: max('heldCuts'), flightCuts: max('flightCuts'), crossings:max('crossings'), sampledFps: Math.round(1000 * (frames.length - 1) / last.t) };
      // 余牌必须保持贴合，末牌离手则需看见两趾分开。
      if(id==='raven'||id==='boar'){
        stats.toeFan=Math.max(...frames.map(frame=>frame.toeFan??0));
        stats.outerFan=Math.max(...frames.map(frame=>frame.outerFan??0));
        if(count===n ? stats.toeFan<(id==='raven' ? .10 : .05) : stats.outerFan>.001)failures.push(stats);
      }
      // 全部离手时两侧均应松开，右爪领先。剩牌时外移会破坏夹点。
      if(id==='cat'){
        stats.wristSpread=Math.max(...frames.map(f=>(f.supportOut??0)+(f.leadOut??0)));
        stats.wristLead=Math.max(...frames.map(f=>(f.leadOut??0)/.060-(f.supportOut??0)/.036));
        if(count===n ? (stats.wristSpread<.09||stats.wristLead<.15) : stats.wristSpread>.001)failures.push(stats);
      }
      console.log(JSON.stringify(stats));
      // 人手打出末张牌时，末节应分帧放松，避免一次跳完整个弯曲动作。
      const maxStep = count === n && (id === 'rogue' || id === 'mage') ? .19 : .55;
      if (stats.step > maxStep || stats.gapMm > 3 || stats.stretch > .00001 || stats.heldCuts || stats.flightCuts || stats.crossings || (boneCount ? !stats.moved : stats.open < .01) ||
        frames.length < 8 || last.held !== count - n || last.flying.length !== n ||
        last.flying.some(pos => Math.abs(pos[1] - tableY) > .001) || (count === n && last.visible)) failures.push(stats);
      records.push({ stats, frames });
      fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify({ records, failures }));
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
