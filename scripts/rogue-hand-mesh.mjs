// 直接检查发布模型。UV 接缝可以复制顶点，但同一位置必须使用相同蒙皮，弯指时才不会裂开。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** 读取浪人与法师手部未量化的独立数据视图，校验标准版和轻量版的手型。 */
function verifyHand(suffix,resting,firstPerson=false,species='rogue') {
  const stem=firstPerson?'hands/'+species+'-grip-v13':species==='mage'?'characters/seated/mage-table-v7':'characters/seated/rogue-table-v15';
  const file = new URL('../apps/web/public/assets/models/'+stem+'-packed'+suffix+'.glb',import.meta.url);
  const glb = readFileSync(file);
  const size = glb.readUInt32LE(12);
  const model = JSON.parse(glb.toString('utf8',20,20+size));
  const hand = model.meshes.flatMap(mesh=>mesh.primitives).find(p=>model.materials[p.material].name===(species==='mage'?'Mage aged hand':resting?'Rogue resting palm':'Rogue skin and nails'));
  /** 当前版本手模每项属性独占一个连续视图。 */
  function read(id,Type) {
    const attr=model.accessors[id], view=model.bufferViews[attr.bufferView];
    assert.equal(view.buffer,0);
    return new Type(glb.buffer,glb.byteOffset+28+size+view.byteOffset,view.byteLength/Type.BYTES_PER_ELEMENT);
  }
  const pos=read(hand.attributes.POSITION,Float32Array);
  // 法师桌边模型与第一人称共用浮点权重格式。
  const floating=firstPerson||species==='mage';
  const joints=read(hand.attributes.JOINTS_0,floating?Uint16Array:Uint8Array);
  const weights=read(hand.attributes.WEIGHTS_0,floating?Float32Array:Uint8Array);
  const index=read(hand.indices,Uint16Array);
  // 贴图接缝两侧也须共享同一组变形目标，避免张牌时指根再次分开。
  const morphs=(hand.targets??[]).map(target=>read(target.POSITION,Float32Array));
  if(firstPerson) assert.equal(morphs.length,2);
  const ids=new Map(), vertices=[];
  for(let i=0;i<pos.length/3;i++){
    const key=pos.subarray(i*3,i*3+3).join(',');
    const influence=weights.subarray(i*4,i*4+4);
    assert.ok(Math.abs(influence.reduce((a,b)=>a+b,0)-(floating?1:255))<.00001);
    const skin=joints.subarray(i*4,i*4+4).join(',')+'/'+influence.join(',')+'/'+morphs.map(m=>m.subarray(i*3,i*3+3).join(',')).join('/');
    if(!ids.has(key)) ids.set(key,{id:ids.size,skin});
    assert.equal(ids.get(key).skin,skin);
    vertices.push(ids.get(key).id);
  }
  // 每条边恰有两个面，遍历邻接表排除彼此分离的掌、指壳。
  const neighbors=Array.from(ids,()=>new Set()),edges=new Map();
  for(let i=0;i<index.length;i++){
    const a=vertices[index[i]],b=vertices[index[i%3===2?i-2:i+1]];
    assert.notEqual(a,b);
    const key=Math.min(a,b)*ids.size+Math.max(a,b);
    edges.set(key,(edges.get(key)??0)+1);
    neighbors[a].add(b);neighbors[b].add(a);
  }
  for(const count of edges.values()) assert.equal(count,2);
  // 左掌另有四片甲面和一只中空护腕。检查指骨对掌面和甲面的实际影响。
  if(resting) {
    const skin=model.skins[0];
    for(const name of ['RestIndexBase','RestIndexBend','RestMiddleBase','RestMiddleBend']){
      const id=skin.joints.findIndex(i=>model.nodes[i].name===name);
      assert.ok(id>=0 && joints.some((joint,i)=>joint===id && weights[i]>0),name);
    }
    const visited=new Set();
    const sizes=[];
    for(let i=0;i<ids.size;i++){
      if(visited.has(i)) continue;
      const group=new Set([i]);
      for(const node of group){
        visited.add(node);
        for(const next of neighbors[node]) group.add(next);
      }
      sizes.push(group.size);
    }
    assert.equal(sizes.length,6);
    assert.equal(sizes.filter(size=>size>4000).length,1);
    console.log('左手网格',sizes);
    return;
  }
  const seen=new Set([0]);
  for(const i of seen) for(const j of neighbors[i]) seen.add(j);
  assert.equal(seen.size,ids.size);
  assert.equal(ids.size-edges.size+index.length/3,2);
  console.log(file.pathname,ids.size,index.length/3);
}
for(const suffix of ['','-lite']) {
  verifyHand(suffix,false);
  verifyHand(suffix,true);
  verifyHand(suffix,false,true);
  verifyHand(suffix,false,true,'mage');
  verifyHand(suffix,false,false,'mage');
}
