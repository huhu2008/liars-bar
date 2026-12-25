import type { GameState } from '@liars/engine';

export const nights={storm:'暴雨停电',bell:'午夜钟声',stranger:'神秘赌客',drink:'酒保送酒',debt:'旧债上门',last:'最后一杯',death:'死神降临',twin:'真假难辨',greed:'贪婪之夜',blood:'血色赌局'};
export type Night=keyof typeof nights;
export const items={back:'琥珀牌背',dice:'蜜金骰子',cup:'鎏金酒杯',gun:'黄铜左轮'};
type Item=keyof typeof items;
type Result={id:string;day:string;won:boolean;correct:number;bluffs:number;debt:boolean};
type Ledger={games:Result[];seen:string[];wear:string[];title:string};
const key='liars-bar:vault:v1';
let cached:Ledger|undefined;
/** 缓存收藏状态，渲染循环中不反复解析本地数据。 */
export function ledger():Ledger{
  if(cached)return cached;
  try{
    const raw=JSON.parse(localStorage.getItem(key)??'null');
    if(raw && Array.isArray(raw.games)&&Array.isArray(raw.seen)&&Array.isArray(raw.wear))return cached=raw;
  }catch{/* 本地存储不可用时仍可完成本桌。 */}
  return cached={games:[],seen:[],wear:[],title:''};
}
/** 只更改本功能的账本，写入失败通知游戏顶层。 */
function write(next:Ledger){
  cached=next;
  try{localStorage.setItem(key,JSON.stringify(next))}
  catch{window.dispatchEvent(new Event('liars-storage-error'))}
}
/** 装备只改变外观。 */
export function decor(kind:Item){return ledger().wear.includes(kind)}
/** 只有见过的事件才开放原声。 */
export function seenEncounter(id:string){return ledger().seen.includes(id)}
/** 按局号生成每五轮不重复的遭遇，最终对决单独触发。 */
export function encounter(id:string,round:number,alive:number):Night{
  if(alive===2)return 'last';
  let seed=0;
  for(const c of id)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const events:Night[]=['stranger','storm','drink','bell','debt'];
  return events[(seed%5+(round-1)*(1+((seed>>>8)%4)))%5]!;
}
/** 首次呈现才解锁，重复读档不增加进度。 */
export function discover(n:Night){
  const data=ledger();
  if(!data.seen.includes(n))write({...data,seen:[...data.seen,n]});
}
/** 以本地日历日期分界，周一开新周。 */
export function calendar(date=new Date()){
  const monday=new Date(date);
  monday.setDate(date.getDate()-(date.getDay()+6)%7);
  const stamp=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  return {day:stamp(date),week:stamp(monday)};
}
/** 以公开翻牌和惩罚记录核实是否由玩家识破指定债主。 */
export function paidDebt(game:GameState,id:string){
  let alive=game.players.length;
  const out=new Set<number>();
  let challenger=-1;
  for(const e of game.log){
    if(e.kind==='challenge')challenger=e.seat??-1;
    if(e.kind==='shot'&&challenger===0&&e.seat===game.players.find(p=>p.seat!==0&&!out.has(p.seat))?.seat&&encounter(id,e.round,alive)==='debt')return true;
    if(e.kind==='eliminate'&&e.seat!==undefined){alive--;out.add(e.seat)}
  }
  return false;
}
/** 完成局只结算一次。每日与每周都从同一份记录独立计算。 */
export function addResult(result:Omit<Result,'day'>){
  const data=ledger();
  if(data.games.some(r=>r.id===result.id))return;
  write({...data,games:[...data.games,{...result,day:calendar().day}]});
}
/** 历史达成仍保留称号和外观，不因跨日清空。 */
export function rewards(data:Ledger,date=new Date()){
  const {day,week}=calendar(date);
  const days=new Map<string,number>(),weeks=new Map<string,number>();
  let debt=false;
  for(const g of data.games){
    const monday=calendar(new Date(g.day+'T12:00:00')).week;
    days.set(g.day,(days.get(g.day)??0)+g.correct);
    weeks.set(monday,(weeks.get(monday)??0)+Number(g.won));
    debt ||= g.debt;
  }
  const today=days.get(day)??0,weekly=weeks.get(week)??0;
  const wins=data.games.filter(g=>g.won).length;
  const honors=[
    {name:'识谎人',done:[...days.values()].some(n=>n>=1),item:'back',hint:'一天内识破一次'},
    {name:'三杯不倒',done:[...weeks.values()].some(n=>n>=3),item:'dice',hint:'一周内赢三局'},
    {name:'夜游者',done:data.seen.length>=3,item:'cup',hint:'遇见三种奇遇'},
    {name:'枪口余生',done:wins>=5,item:'gun',hint:'累计获胜五局'},
    {name:'一笔勾销',done:debt,item:null,hint:'在旧债上门时识破指定对手'},
    {name:'千面客',done:data.games.some(g=>g.bluffs>=3&&g.won),item:null,hint:'单局三次诈唬过关并获胜'},
  ] as const;
  return {today,weekly,honors,wins};
}
/** 只能穿戴实际获得的藏品。 */
export function equipReward(value:string,title=false){
  const data=ledger();
  if(!rewards(data).honors.some(h=>h.done&&(title?h.name:h.item)===value))return;
  if(title)write({...data,title:data.title===value?'':value});
  else write({...data,wear:data.wear.includes(value)?data.wear.filter(v=>v!==value):[...data.wear,value]});
}
