import { useSyncExternalStore } from 'react';
export type Tempo='standard'|'immersive'|'quick';
const key='liars-bar:tempo';
/** 沿用旧版快速开关，新存档支持三档。 */
function load():Tempo {
  try {
    const saved=localStorage.getItem(key);
    if(saved==='quick'||saved==='immersive'||saved==='standard') return saved;
    if(localStorage.getItem('liars-bar:quick')==='1') return 'quick';
  } catch { /* 存储不可用时保留会话设置。 */ }
  return 'standard';
}
let tempo=load();
const listeners=new Set<()=>void>();
const heard=new Set<string>();
let previous=new Set<string>();
/** 订阅同一个节奏源。 */
function subscribe(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener)}}
/** 快速模式不影响真人时间限制。 */
export function quickMode(){return tempo==='quick'}
/** 沉浸档保留完整对白。 */
export function immersive(){return tempo==='immersive'}
/** 切换后令设置与场景同步。 */
export function setTempo(next:Tempo){
  tempo=next;
  try {localStorage.setItem(key,next);localStorage.setItem('liars-bar:quick',quickMode()?'1':'0')} catch { /* 会话内有效 */ }
  listeners.forEach(fn=>fn());
}
/** 读取当前档位。 */
export function useTempo(){return useSyncExternalStore(subscribe,()=>tempo)}
/** 旧开关的兼容入口。 */
export function setQuick(value:boolean){setTempo(value?'quick':'standard')}
/** 旧组件仍能订阅快速档。 */
export function useQuick(){return useTempo()==='quick'}
/** 只缩减闲聊。必须播报的质疑、翻牌与判罚由调用者排除。 */
export function skipRepeat(seat:number|undefined,text:string,casual=true){
  if(seat===undefined || !casual)return false;
  const line=seat+':'+text;
  const repeated=heard.has(line);
  heard.add(line);
  return quickMode()?repeated||previous.has(line):!immersive()&&previous.has(line)&&repeated;
}
/** 仅保留紧邻两桌的记录，不把上一桌手牌或结算带入本局。 */
export function clearLines(){
  if(heard.size) previous=new Set(heard);
  heard.clear();
}
