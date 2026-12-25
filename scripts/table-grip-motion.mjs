// 用真实动画检查三座出牌。可通过命令行参数限制角色，TABLE_COUNT=3 时检查三张牌。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ids = ['rogue', 'mage', 'fox', 'cat', 'raven', 'boar'];
// 腕骨名由导出模型决定，换座时旧角色也有 GripFrame，必须校验整组身份。
const wrists = { rogue:'RogueWristGrip', mage:'MageFingerWrist', fox:'FoxPadWrist', cat:'CatPawWrist', raven:'RavenTalonWrist', boar:'BoarHoofWrist' };
const roles = process.argv.length > 2 ? process.argv.slice(2) : ids;
// 模型挂载后立即出牌，复现尚未举稳就收臂的切换。
const interrupt = process.env.TABLE_INTERRUPT === '1';
const folder = process.env.GRIP_OUTPUT || '/tmp/table-grip-motion';
const count = Number(process.env.TABLE_COUNT || 1);
assert.ok([1, 2, 3].includes(count));
assert.ok(roles.every(id => ids.includes(id)));
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: Number(process.env.WIDTH || 1140), height: Number(process.env.HEIGHT || 760) } });
const failures = [], records = [];
// 同步收集浏览器端抛出的错误。
page.on('pageerror', error => failures.push(error.message));

/** 轮换三座，每次只让一个角色出牌，保证能确认当前飞牌的所有者。 */
async function setSeats(trio) {
  const { CHARACTERS } = await import('/src/data/characters.ts');
  const characters = [CHARACTERS.find(c => !trio.includes(c.species)), ...trio.map(id => CHARACTERS.find(c => c.species === id))];
  const players = window.auditGame.players.map((p,i) => ({ ...p, name: characters[i].name }));
  window.snap = { ...window.auditGame, players, turnSeat: 0, pendingPlay: null, lastReveal: null };
  window.__STORE__.setState({ characters, game: window.snap, awaitingCardFlip: false, thinkingSeat: null, speakingSeat: null, tenseSeat: null, shotSeat: null, inputLocked: false });
}

/** 以腕骨后代的非零蒙皮权重定位手部，保留跨越手腕边界的所有三角面。 */
async function capture({ seat, n, early }) {
  const T = await import('/node_modules/.vite/deps/three.js');
  const { CARD_SURFACE_Y, TABLE_TOP, CARD_W, CARD_D, tableCardSlot } = await import('/src/three/constants.ts');
  const { scene, gl } = window.auditScene;
  const game = window.snap;
  const actor = scene.getObjectByName('OpponentStack-' + seat).parent.children[0];
  const grip = actor.getObjectByName('GripFrame');
  const wrist = grip.parent.parent;
  // 沿握点父链识别承重骨，不能把各模型的腕部辅助骨误当成肘关节。
  let forearm = grip.parent;
  while (forearm && !/forearm/i.test(forearm.name)) forearm = forearm.parent;
  if (!forearm?.parent) throw Error('握牌侧缺少前臂骨骼 ' + wrist.name);
  const minimum = TABLE_TOP + Math.hypot(CARD_W, CARD_D) / 2 + .032;
  // 按各套骨架取双肩连线，统一到座位坐标，消除三把椅子的朝向差异。
  const left = actor.getObjectByName('upper_arm_L') ?? actor.getObjectByName('arm_L') ?? actor.getObjectByName('mixamorigLeftArm');
  const right = actor.getObjectByName('upper_arm_R') ?? actor.getObjectByName('arm_R') ?? actor.getObjectByName('mixamorigRightArm');
  const axis = new T.Vector3(), origin = new T.Vector3();
  const hand = new Set(), meshes = [], bones = [];
  wrist.traverse(node => {
    hand.add(node);
    if (node.isBone && node !== wrist) bones.push({ node, rest: node.quaternion.clone(), position: node.position.clone(), scale: node.scale.clone() });
  });
  actor.traverseVisible(node => {
    if (!node.isSkinnedMesh) return;
    const { skinIndex, skinWeight } = node.geometry.attributes;
    const idx = node.geometry.index?.array;
    const flags = node.skeleton.bones.map(b => hand.has(b));
    const marked = new Uint8Array(skinIndex.count);
    for (let i = 0; i < marked.length; i++) {
      for (let j = 0; j < 4; j++) {
        if (flags[skinIndex.getComponent(i, j)] && skinWeight.getComponent(i, j) > 0) marked[i] = 1;
      }
    }
    // 压缩成局部索引，避免逐帧重复计算整身数十万顶点。
    const vertices = new Map(), faces = [];
    for (let i = 0; i < (idx?.length ?? marked.length); i += 3) {
      const a = idx?.[i] ?? i, b = idx?.[i+1] ?? i+1, c = idx?.[i+2] ?? i+2;
      if (!marked[a] && !marked[b] && !marked[c]) continue;
      for (const key of [a,b,c]) {
        if (!vertices.has(key)) vertices.set(key, vertices.size);
        faces.push(vertices.get(key));
      }
    }
    if (vertices.size) meshes.push({ node, keys: [...vertices.keys()], faces, world: Array.from(vertices, () => new T.Vector3()), local: Array.from(vertices, () => new T.Vector3()) });
  });
  if (!meshes.length) throw Error('未定位到手指蒙皮 ' + wrist.name);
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
  /** 对仍在手里与已经离手的牌均测试，不忽略飞牌最初几帧。 */
  function inspect(card) {
    let box;
    card.traverseVisible(node => { if (node.geometry?.type === 'BoxGeometry') box = node; });
    if (!box) throw Error('无可见牌面');
    const { width, depth } = box.geometry.parameters;
    const inverse = box.matrixWorld.clone().invert();
    let cuts = 0, gap = Infinity;
    for (const { faces, world, local } of meshes) {
      for (let i = 0; i < local.length; i++) {
        const p = local[i].copy(world[i]).applyMatrix4(inverse);
        if (Math.abs(p.x) < width / 2 && Math.abs(p.z) < depth / 2) gap = Math.min(gap, Math.abs(p.y) * 63 / width);
      }
      for (let i = 0; i < faces.length; i += 3) {
        const a = local[faces[i]], b = local[faces[i + 1]], c = local[faces[i + 2]];
        if ((a.y > 0) === (b.y > 0) && (a.y > 0) === (c.y > 0)) continue;
        if (cutsPaper(a, b, c, width, depth)) cuts++;
      }
    }
    return { cuts, gap };
  }
  /** 在送牌之前采样一次。量到有限牌面的距离，并要求对向指节确实覆盖牌角。 */
  function checkFoxGrip(){
    let held,nearest=Infinity;
    grip.getWorldPosition(cursor);
    scene.traverseVisible(node=>{
      if(node.name!=='OpponentHeldCard')return;
      const distance=node.getWorldPosition(axis).distanceTo(cursor);
      if(distance<nearest){nearest=distance;held=node}
    });
    if(!held||nearest>.12)throw Error('狐狸未持牌');
    for(const {node,world,keys} of meshes){
      for(let i=0;i<keys.length;i++)node.getVertexPosition(keys[i],world[i]).applyMatrix4(node.matrixWorld);
    }
    const {cuts}=inspect(held);
    const sides=[Infinity,Infinity];
    let overlap=0;
    // 单张牌宽按 63 毫米换算，记录爪垫在纸牌两侧的最近距离。
    for(const {local} of meshes)for(const p of local){
      const dx=CARD_W/2-Math.abs(p.x),dz=CARD_D/2-Math.abs(p.z);
      const distance=Math.hypot(Math.min(dx,0),Math.min(dz,0),p.y)*63/CARD_W;
      // 牌角下的掌垫可落在边缘，正面的爪垫必须越过短边和长边。
      if(p.y>0&&p.y<CARD_W*8/63)overlap=Math.max(overlap,Math.min(dx,dz)*63/CARD_W);
      const side=p.y>0?1:0;
      sides[side]=Math.min(sides[side],distance);
    }
    if(cuts||overlap<2||Math.max(...sides)>2)throw Error('狐狸夹牌异常 '+[seat,cuts,overlap,...sides].join(' '));
    return {sides,overlap};
  }
  const cursor = new T.Vector3();
  const padGap=wrist.name==='FoxPadWrist'&&!early ? checkFoxGrip() : undefined;
  // 三张牌覆盖从低头读牌到起手的连续过程，单张保留原地直接出牌的场景。
  if(padGap && n===3){
    window.__STORE__.setState({game:{...game,turnSeat:seat},speakingSeat:null});
    const start=performance.now();
    padGap.sampled=0;
    while(performance.now()-start<1600){
      await new Promise(requestAnimationFrame);
      const current=checkFoxGrip();
      padGap.sampled++;
      padGap.overlap=Math.min(padGap.overlap,current.overlap);
      padGap.sides=current.sides.map((v,i)=>Math.max(v,padGap.sides[i]));
    }
    if(padGap.sampled<12)throw Error('狐狸读牌采样不足');
  }
  const pendingPlay = { seat, cards: game.players[seat].hand.slice(0, n), claimCount: n, claimedRank: game.targetRank };
  const players = game.players.map((p,i) => i === seat ? { ...p, hand: p.hand.slice(n) } : p);
  const render = gl.render, frames = [], images = [];
  const target = new T.Vector3(...tableCardSlot(0, n));
  let start, landing;
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('桌边飞牌超时 ' + seat + ' ' + JSON.stringify(frames.at(-1)))), 8000);
      // 只在画面最终合成后取样，装饰与后处理通道不重复计数。
      gl.render = function (...args) {
        render.apply(this, args);
        if (gl.getRenderTarget()) return;
        try {
          // 热更新可能卸载正在采样的骨架。旧骨架已失去世界变换，不可与新场景比对。
          if (scene.getObjectByName('OpponentStack-' + seat)?.parent.children[0]?.getObjectByName('GripFrame') !== grip) {
            throw Error('采样中的角色已被替换，需重跑当前版本');
          }
          const cards = [];
          scene.traverseVisible(node => { if (node.name === 'OpponentPlayedCard') cards.push(node); });
          if (cards.length !== n) return;
          // 使用驱动骨架的场景时钟，避免前一帧截图耗时被当作关节速度变化。
          const now = window.auditScene.clock.elapsedTime * 1000;
          start ??= now;
          const t = now - start;
          const frame = { t, moved: 0, angle: 0, stretch: 0, cuts: 0, gapMm: Infinity, low: Infinity, distance: Infinity };
          // 同一批牌取中心，排除多张牌扇开对飞行速度的影响。
          frame.center = cards.reduce((sum,card)=>sum.add(card.position),new T.Vector3()).divideScalar(n).toArray();
          grip.getWorldPosition(cursor);
          for (const { node, rest, position, scale } of bones) {
            const angle = node.quaternion.angleTo(rest);
            if (angle > .0001) frame.moved++;
            frame.angle = Math.max(frame.angle, angle);
            frame.stretch = Math.max(frame.stretch, node.position.distanceTo(position), node.scale.distanceTo(scale));
          }
          for (const { node, world, keys } of meshes) {
            for (let i = 0; i < keys.length; i++) node.getVertexPosition(keys[i], world[i]).applyMatrix4(node.matrixWorld);
          }
          for (const card of cards) {
            const { cuts, gap } = inspect(card);
            frame.cuts += cuts;
            frame.gapMm = Math.min(frame.gapMm, gap);
            frame.distance = Math.min(frame.distance, cursor.distanceTo(card.position));
            frame.low = Math.min(frame.low, new T.Box3().setFromObject(card, true).min.y);
          }
          if (left && right) {
            actor.worldToLocal(right.getWorldPosition(axis));
            actor.worldToLocal(left.getWorldPosition(origin));
            axis.sub(origin).normalize();
            frame.shoulderLead = axis.z;
          }
          // 局部转角排除镜头和座位影响。记录净空余量，便于逐帧定位避让开始和结束的位置。
          frame.joints = [forearm.parent, forearm, wrist].map(bone => bone.quaternion.toArray());
          frame.clearanceMm = (cursor.y - minimum) * 1000;
          frames.push(frame);
          if (cards.some(card => card.position.distanceTo(target) < .0001) && Math.abs(frame.low - CARD_SURFACE_Y) < .0002) landing ??= now;
          // 记录夹持、离手、收腕，发生穿模时加存首个问题帧。
          if (images.length === 0 || (frame.cuts && !images.some(im => im.phase === 'cut')) ||
            (frame.distance > .12 && !images.some(im => im.phase === 'release')) || (landing && now - landing > 100)) {
            const phase = !images.length ? 'hold' : frame.cuts ? 'cut' : landing ? 'return' : 'release';
            images.push({ phase, data: gl.domElement.toDataURL('image/jpeg', .92).split(',')[1] });
          }
          if (landing && now - landing > 100) {
            clearTimeout(timer);
            resolve({ frames, images, padGap, wrist: wrist.name, boneCount: bones.length, faceCount: meshes.reduce((sum, m) => sum + m.faces.length / 3, 0), floor: CARD_SURFACE_Y });
          }
        } catch (error) { clearTimeout(timer); reject(error); }
      };
      window.__STORE__.setState({ game: { ...game, players, pendingPlay, turnSeat: (seat + 1) % 4 } });
    });
  } finally {
    gl.render = render;
    window.__STORE__.setState({ game });
  }
}
try {
  const base = process.env.GAME_URL || 'http://localhost:5183/';
  // 隔离开发服务器热更新，避免长时间录制中触发刷新。游戏内的模型替换仍由逐帧断言拦截。
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(base + (interrupt ? '?speed=0.3&' : '?') + 'probe=1&turn=650000');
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
      // 切换场景后重新取当前挂载的画布，避免持有已卸载的根节点。
      window.currentTable = () => [...fiber._roots.values()].map(r => r.store.getState()).find(r => r.gl.domElement.isConnected && r.scene.getObjectByName('OpponentStack-1'));
      window.auditScene = window.currentTable();
      if (!window.auditScene) continue;
      window.auditGame = structuredClone(window.__STORE__.getState().game);
      return;
    }
    throw Error("牌桌场景未就绪");
  });
  for (let i = 0; i < ids.length; i++) {
    const trio = [0, 1, 2].map(k => ids[(i + k) % ids.length]);
    if (!trio.some(id => roles.includes(id))) continue;
    await page.evaluate(setSeats, trio);
    await page.waitForTimeout(interrupt ? 25 : 300);
    // 三个座位都已切换到本轮目标骨架，才能开始计时。
    await page.waitForFunction(expected => {
      const table = window.currentTable();
      if (!table) return false;
      window.auditScene = table;
      return expected.every((name, index) => {
        const actor = table.scene.getObjectByName('OpponentStack-' + (index + 1))?.parent?.children[0];
        return actor?.getObjectByName('GripFrame')?.parent?.parent?.name === name;
      });
    }, trio.map(id => wrists[id]));
    await page.waitForTimeout(interrupt ? 30 : 760);
    for (let seat = 1; seat <= 3; seat++) {
      const id = trio[seat-1];
      if (!roles.includes(id)) continue;
      const label = id + '-' + seat + '-' + count;
      const { frames, images, padGap, wrist, boneCount, faceCount, floor } = await page.evaluate(capture, { seat, n: count, early: interrupt });
      assert.equal(wrist, wrists[id], label + ' 实际腕骨与预期不符');
      for (const { phase, data } of images) fs.writeFileSync(path.join(folder, label + '-' + phase + '.jpg'), Buffer.from(data, 'base64'));
      // 同时记录穿模时间段，区分夹牌时的穿模与飞离时的穿模。
      const max = key => Math.max(...frames.map(frame => frame[key]));
      const stats = { label, padGap, wrist, boneCount, faceCount, frames: frames.length, moved: max('moved'), stretch: max('stretch'), angle: max('angle'), cuts: max('cuts'), cutTimes: frames.filter(f => f.cuts).map(f => Math.round(f.t)), low: Math.min(...frames.map(f => f.low)), sampledFps: Math.round((frames.length - 1) * 1000 / frames.at(-1).t) };
      // 持牌时牌心与爪尖最多相距数厘米，越过 12 厘米再采样，避免把举牌误判成离手。
      const side = id === 'fox' ? -1 : 1;
      stats.lead = side * frames.find(frame => frame.distance > .12)?.shoulderLead;
      stats.minClearanceMm = Math.min(...frames.map(frame => frame.clearanceMm));
      stats.returnLead = side * frames.at(-1).shoulderLead;
      // 以实际落桌帧为准，检查接触前约一百毫秒是否仍在朝牌位推进。
      const [x,,z]=frames.at(-1).center;
      const distance=f=>Math.hypot(f.center[0]-x,f.center[2]-z);
      const touchdown=frames.find(f=>distance(f)<.00001 && Math.abs(f.low-floor)<.0002);
      assert.ok(touchdown,label+' 未实际落桌');
      // 提前出牌用 0.3 倍慢放，采样窗口按动画时间计算。
      const speed=interrupt ? .3 : 1;
      const approach=frames.findLast(f=>(touchdown.t-f.t)*speed>=90);
      assert.ok(approach && (touchdown.t-approach.t)*speed<180,label+' 缺少落桌前采样');
      stats.approach=distance(approach);
      if(stats.approach<.075)failures.push(stats);
      if (!(stats.lead > .045 && stats.lead < .2 && Math.abs(stats.returnLead) < .065)) failures.push(stats);
      console.log(JSON.stringify(stats));
      if (stats.minClearanceMm < -.01 || stats.cuts || stats.stretch > .00001 || !stats.moved || stats.low < floor - .0002 || frames.length < 10) failures.push(stats);
      records.push({ stats, frames });
      fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify({ records, failures }));
      await page.waitForTimeout(250);
    }
  }
  assert.equal(records.length, roles.length * 3);
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
