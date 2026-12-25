// 用周期性菱格和四瓣花构建可平铺的织锦，在本地生成纹理。
import * as T from '../../apps/web/node_modules/three/build/three.module.js';
import {execFileSync} from 'node:child_process';
// 为 Node 中的 GLTFExporter 提供原始 RGBA 数据和 PNG 编码。
globalThis.ImageData=class{
 // 接收导出器整理好的像素。
 constructor(data){this.data=data}
};
globalThis.OffscreenCanvas=class{
 // 只支持 DataTexture 使用的像素写入。
 getContext(){return this}
 // 暂存当前画布的像素。
 putImageData(image){this.pixels=image.data}
 // 将无损贴图嵌入 GLB，不产生外部路径依赖。
 async convertToBlob(){
  const png=execFileSync('ffmpeg',['-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',this.width+'x'+this.height,'-i','pipe:0','-frames:v','1','-c:v','png','-f','image2pipe','pipe:1'],{input:this.pixels,maxBuffer:4<<20});
  return new Blob([png],{type:'image/png'})
 }
};
// 交错经纬线与织花使用相同的周期，保证跨裁片平铺。
export function brocade(){
 const n=512,rgba=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x%128-64)/64,v=(y%128-64)/64,d=Math.abs(u)+Math.abs(v);
  const petal=Math.hypot(u,v)-.26-.13*Math.cos(4*Math.atan2(v,u));
  const thread=4*Math.sin(Math.PI*(x+y)/2)+3*Math.cos(Math.PI*(x-y)/4);
  const motif=Math.exp(-(((d-1)/.036)**2))+.52*Math.exp(-((petal/.055)**2))+.7*Math.exp(-((d/.13)**2));
  rgba.set([122+thread+40*motif,25+thread+38*motif,32+thread+14*motif,255],(y*n+x)*4)
 }
 const map=new T.DataTexture(rgba,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 return map
}
