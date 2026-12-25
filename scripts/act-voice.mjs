// 六位角色的四种演法和两种应答全部走真实浏览器解码与口型检查。
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile,readdir} from 'node:fs/promises';

const root='apps/web/public/vo-qwen';
const files=(await readdir(root)).filter(name=>name.endsWith('.mp3'));
const {fps,tracks}=JSON.parse(await readFile('apps/web/src/audio/speechFrames.json','utf8'));
const browser=await chromium.launch({channel:'chrome'});
try {
  const p=await browser.newPage();
  await p.goto(process.env.GAME_URL || 'http://localhost:5183/');
  const result=await p.evaluate(async()=>{
    const {actCue,replyCue}=await import('/src/data/actLines.ts');
    const {VOICE_IDS,VOICE_FILE_COUNT}=await import('/src/audio/manifest.ts');
    const context=new OfflineAudioContext(1,24000,24000);
    const cues=[];
    const lengths={};
    // 同一原句可在几种情境复用，媒体只需解码一次。
    for(const id of VOICE_IDS) for(const act of ['taunt','plead','calm','silent']){
      const lines=[actCue(id,act),replyCue(id,act,true),replyCue(id,act,false)];
      for(const [index,cue] of lines.entries()){
        const {text,audio}=cue;
        cues.push({id,act,index,text,audio});
        if(!audio||lengths[audio])continue;
        const response=await fetch(audio);
        if(!response.ok)throw new Error(audio);
        const clip=await context.decodeAudioData(await response.arrayBuffer());
        if(!clip.getChannelData(0).some(v=>Math.abs(v)>.02))throw new Error('无声 '+audio);
        lengths[audio]=clip.duration;
      }
    }
    return {cues,lengths,total:VOICE_FILE_COUNT};
  });
  assert.equal(result.total,files.length);
  assert.equal(result.cues.length,72);
  for(const {id,act,index,text,audio} of result.cues){
    if(!index&&act==='silent'){
      assert.equal(text,'');
      assert.equal(audio,null);
      continue;
    }
    assert.ok(text&& !/[{}（）]/.test(text),text);
    const file=audio.split('/').pop();
    assert.ok(file.startsWith(id+'_'),file);
    const frames=Buffer.from(tracks[file.slice(0,-4)],'base64');
    assert.ok(frames.some(value=>value>>4),file);
    assert.ok(Math.abs(frames.length/fps-result.lengths[audio])<.05,file);
  }
  const names=Object.keys(result.lengths);
  assert.equal(names.filter(n=>n.includes('_act_')).length,files.filter(n=>n.includes('_act_')).length);
  console.log('六人主动沉默 6 组、角色台词及回应 66 组通过。独立录音',names.length,'短句',names.filter(n=>n.includes('_act_')).length);
}finally{
  await browser.close();
}
