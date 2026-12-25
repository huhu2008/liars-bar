import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
// 在独立浏览器标签页加载本地 GLB，不读取编辑器画面或工程。
async function exportPlay(ctx){
 const root=fileURLToPath(new URL('../../',import.meta.url));
 const page=await ctx.newPage(),base=root+'apps/web/node_modules/three/';
 try{
 await page.route('http://preview.local/**',async r=>{
 const path=new URL(r.request().url()).pathname;
 const assets={'/portrait.js':'scripts/character-art/portrait.mjs','/braid.glb':'release/Sheila-Braid-337.glb','/seat.js':'scripts/character-art/seated.mjs','/lower.glb':'release/Sheila-Boots-325.glb','/hand.glb':'apps/web/public/assets/models/hands/rogue-grip-v13-packed.glb','/card.jpg':'apps/web/public/assets/cards/back.jpg','/stage.js':'scripts/character-art/grip-stage.mjs'};
 if(assets[path])return r.fulfill({contentType:path.endsWith('jpg')?'image/jpeg':path.endsWith('js')?'text/javascript':'model/gltf-binary',body:await readFile(root+assets[path])});
 if(path==='/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/build/three.module.js","three/":"/"}}</script>'});
 await r.fulfill({contentType:path.endsWith('.glb')?'model/gltf-binary':'text/javascript',body:await readFile(path.endsWith('.glb')?root+'release/Sheila-Coat-Rig-335.glb':base+path)})
 });
 await page.goto('http://preview.local/');
 // 由浏览器解码 WebP 和 Meshopt，打包为不依赖外部资源的单个文件。
 const output=await page.evaluate(async ([seated,full,table])=>{
 const T=await import('three'),{GLTFLoader}=await import('/examples/jsm/loaders/GLTFLoader.js');
 const {scene,animations}=await new GLTFLoader().loadAsync('/hair.glb');
 const {MeshoptDecoder}=await import('/examples/jsm/libs/meshopt_decoder.module.js'),{mountHands}=await import('/stage.js');
 const hand=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/hand.glb');
 const tex=await new T.TextureLoader().loadAsync('/card.jpg');tex.colorSpace=T.SRGBColorSpace;
 let pose;
 const mix=new T.AnimationMixer(scene);
 mix.clipAction(animations[1]).play();pose=mountHands(scene,hand.scene,tex,mix);
 const {GLTFExporter}=await import('/examples/jsm/exporters/GLTFExporter.js');
 const {bakeGrip}=await import('/stage.js');
 const clip=bakeGrip(scene,mix,animations[1],pose);
 const idle=bakeGrip(scene,mix,animations[0],pose);
 // 坐姿保留独立根节点，将离手后的牌底落在桌布平面。
 const out=new T.Scene();
 if(seated){
  const {seatOutfit}=await import('/seat.js');
  const lower=(await new GLTFLoader().loadAsync('/lower.glb')).scene;
  seatOutfit(scene,lower);
  const track=clip.tracks.find(t=>t.name==='ReleasedCard.position');
  for(let i=0;i<track.times.length;i++){
   const progress=T.MathUtils.smoothstep(track.times[i],.93,1.26);
   track.values[3*i+1]-=(1.04+scene.position.y-.73015)*progress;
   track.values[3*i+2]+=.125*progress
  }
  // 头部与辫子整体跟随胸腔，局部再叠加目光和编发动作。
  if(full){
   const {portrait}=await import('/portrait.js');
   const hair=await new GLTFLoader().loadAsync('/braid.glb');
   portrait(hair.scene,clip,idle);hair.scene.position.set(0,.522,.012);
   scene.getObjectByName('CoatChest').add(hair.scene);
   // 待机先观察再回正，避免出牌的低头动作反复播放。
   for(const src of clip.tracks.filter(t=>t.name.startsWith('Lid'))){
    idle.tracks.push(new T.NumberKeyframeTrack(src.name,[0,1.63,1.7,1.74,1.86,4],[0,0,1,.87,0,0]))
   }
   for(const src of hair.animations[0].tracks)idle.tracks.push(src.clone().scale(4/hair.animations[0].duration));
   const headKeys=[];
   for(const [pitch,yaw,roll] of [[0,0,0],[-.016,.032,.014],[-.024,.095,.023],[-.017,.097,.02],[.012,.02,-.009],[0,0,0]]){
    headKeys.push(...new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll)))
   }
   idle.tracks.push(new T.QuaternionKeyframeTrack('HeadMotion.quaternion',[0,.96,1.51,2.23,3.22,4],headKeys));
   for(const motion of [hair.animations[0],hair.animations[3]])for(const src of motion.tracks){
    const track=src.clone();track.scale(2/motion.duration);
    // 保留躯干前倾，减少二次点头，避免低头时下巴钻入衣领。
    if(motion.name==='LookDown'){
     if(track.name.endsWith('.quaternion')){
      for(let i=0;i<track.values.length;i+=4)new T.Quaternion().slerp(new T.Quaternion().fromArray(track.values,i),.55).toArray(track.values,i)
     }else for(let i=0;i<track.values.length;i++)track.values[i]*=.55
    }
    clip.tracks.push(track)
   }
  }
  if(table){
   // 使用游戏椅面作为缩放轴，保证臀部高度不随角色比例变化。
   const seat=.005+.433*1.15,scale=1.18,fit=new T.Group();
   fit.name='TableFit';fit.scale.setScalar(scale);fit.position.y=seat*(1-scale);
   const anchor=new T.Group();anchor.name='SeatContact';anchor.position.y=seat;fit.add(anchor);
   // 离手前牌随手掌，离手后平滑消去缩放产生的高度差。
   for(let i=0;i<track.times.length;i++){
    const progress=T.MathUtils.smoothstep(track.times[i],.93,1.26);
    track.values[3*i+1]-=(.73015-seat)*(1-1/scale)*progress
   }
   scene.traverse(m=>{
    if(!m.isMesh)return;
    m.material=m.material.clone();
    m.material.color.multiplyScalar(['SheilaFace','Neck'].includes(m.name)?.55:.76)
   });
   fit.add(scene);out.add(fit)
  }else out.add(scene)
 }
 const bin=await new GLTFExporter().parseAsync(seated?out:scene,{binary:true,animations:[clip,idle]});
 const bytes=new Uint8Array(bin),parts=[];
 for(let i=0;i<bytes.length;i+=24000)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24000))));
 return parts.join('')
 },[process.argv.includes('--seated'),process.argv.includes('--full'),process.argv.includes('--table')]);
 const {writeFile}=await import('node:fs/promises');await writeFile(process.argv[2],Buffer.from(output,'base64'));console.log(output.length)
 }finally{await page.close()}
}
// 独立进程只提供本地素材，完成后释放浏览器。
const browser=await chromium.launch({channel:'chrome',headless:true});
try{await exportPlay(await browser.newContext())}finally{await browser.close()}
