import stories from './data/pairLines.json';
import { CHARACTERS } from './data/characters';
import { asset } from './data/assetPath';

const key='liars-bar:pairs:v1';
type Progress=Record<string,string[]>;
let fallback:Progress | undefined;
const phases=['初遇','旧事','揭晓'];

/** 同一对牌客无论谁质疑谁，都按剧本顺序接话。 */
export const pairBook=(stories as [string,string,string,[string,string][]][]).map(([a,b,title,dialogues])=>{
  const id=a+'_'+b;
  const chapters=dialogues.map((dialogue,i)=>({
    name:phases[i]!,
    lines:dialogue.map((text,index)=>{
      const actor=index===0 ? a : b;
      const voiceId=actor+'_pair_'+id+'_'+(i+1);
      return {actor,name:CHARACTERS.find(c=>c.id===actor)!.name,text,key:voiceId,src:asset('vo-qwen/'+voiceId+'.mp3')};
    }),
  }));
  return {id,a,b,title,chapters};
});

/** 每章只存一次公开质疑的对局与轮次，丢弃非法或重复数据。 */
export function pairProgress():Progress{
  if(fallback) return fallback;
  let raw:unknown;
  try {raw=JSON.parse(localStorage.getItem(key)??'{}')} catch {return {}}
  if(!raw || typeof raw!=='object') return {};
  const result:Progress={};
  for(const pair of pairBook){
    const tokens=(raw as Record<string,unknown>)[pair.id];
    if(Array.isArray(tokens)) result[pair.id]=[...new Set(tokens.filter((token):token is string=>
      typeof token==='string' && /^.{1,128}:[1-9]\d*$/.test(token)))].slice(0,pair.chapters.length);
  }
  return result;
}

/** 每次公开交锋推进一章，续局重放同一轮不会重复记账。 */
export function unlockPair(matchId:string,round:number,a:string,b:string){
  const pair=pairBook.find(p=>(p.a===a&&p.b===b)||(p.a===b&&p.b===a));
  if(!pair || !matchId || !Number.isSafeInteger(round) || round<1) return;
  const data=pairProgress(), known=data[pair.id]??[];
  const token=matchId+':'+round;
  const chapter=pair.chapters[known.length];
  if(!chapter || known.includes(token)) return;
  data[pair.id]=[...known,token];
  try {localStorage.setItem(key,JSON.stringify(data)); fallback=undefined}
  catch {fallback=data; window.dispatchEvent(new Event('liars-storage-error'))}
  return chapter;
}

/** 原声集和战绩只接收已揭开的对白。 */
export function unlockedPairs(){
  const data=pairProgress();
  return pairBook.map(pair=>({...pair,chapters:pair.chapters.slice(0,data[pair.id]?.length??0)}));
}
