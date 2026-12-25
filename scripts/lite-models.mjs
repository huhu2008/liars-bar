// 生成低显存版本。仅重编码内嵌大贴图，保留骨骼、顶点序号、Draco、Meshopt 与所有动画。
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const root='apps/web/public/assets/models/';
// 每个二进制区段对齐到四字节，保持 GLB 规范。
function align(buf,value=0){return Buffer.concat([buf,Buffer.alloc((4-buf.length%4)%4,value)])}
// 读出 WebP 画幅，不拉伸非正方形的图集。
function resize(buf){
 const type=buf.toString('ascii',12,16);
 const w=type==='VP8X'?buf.readUIntLE(24,3)+1:type==='VP8L'?(buf.readUInt32LE(21)&16383)+1:buf.readUInt16LE(26)&16383;
 const h=type==='VP8X'?buf.readUIntLE(27,3)+1:type==='VP8L'?((buf.readUInt32LE(21)>>14)&16383)+1:buf.readUInt16LE(28)&16383;
 if(Math.max(w,h)<=768)return buf;
 const result=execFileSync('cwebp',['-quiet','-q','82','-resize',w>=h?'768':'0',w>=h?'0':'768','-o','-','--','-'],{input:buf,maxBuffer:8e6});
 return result.length<buf.length?result:buf;
}
// 替换各图块，同时重定位真实缓冲区中的视图和压缩流，不改变虚拟解压缓冲区。
function pack(path){
 const b=readFileSync(path), end=b.readUInt32LE(12)+20;
 const j=JSON.parse(b.toString('utf8',20,end)),bin=b.subarray(end+8);
 const edits=(j.images??[]).filter(i=>i.mimeType==='image/webp').map(i=>j.bufferViews[i.bufferView]).sort((a,b)=>a.byteOffset-b.byteOffset);
 const out=[],moves=[];
 let pos=0;
 for(const v of edits){
  const start=v.byteOffset??0,stop=start+v.byteLength;
  const old=bin.subarray(start,stop),data=resize(old);
  if(old===data)continue;
  out.push(bin.subarray(pos,start),align(data));
  pos=Math.ceil(stop/4)*4;
  moves.push([pos,align(data).length-(pos-start)]);
  v.byteLength=data.length;
 }
 out.push(bin.subarray(pos));
 for(const view of j.bufferViews)for(const v of [view,view.extensions?.EXT_meshopt_compression]){
  if(!v||v.buffer!==0||!v.byteOffset)continue;
  const original=v.byteOffset;
  for(const [after,delta] of moves)if(original>=after)v.byteOffset+=delta;
 }
 const body=Buffer.concat(out);
 j.buffers[0].byteLength=body.length;
 const meta=align(Buffer.from(JSON.stringify(j)),32),head=Buffer.from(b.subarray(0,20)),chunk=Buffer.from(b.subarray(end,end+8));
 head.writeUInt32LE(28+body.length+meta.length,8);head.writeUInt32LE(meta.length,12);chunk.writeUInt32LE(body.length,0);
 writeFileSync(path.replace('.glb','-lite.glb'),Buffer.concat([head,meta,chunk,body]));
 console.log(path,b.length,head.readUInt32LE(8));
}
for(const folder of ['characters/preview','characters/seated','hands']){
 for(const f of readdirSync(root+folder))if(/-packed\.glb$|^(fox|cat|raven)-art-v2\.glb$/.test(f))pack(root+folder+'/'+f);
}
