import { loadSave, useGame } from './store';
import { valid, validClip } from './replay';
import { CHARACTERS } from './data/characters';
import { pairBook } from './pairs';
import { nights, items, rewards } from './vault';
import { SKINS } from './progress';

export const maxBackupBytes=8*1024*1024;
const prefix='liars-bar:';
const names=['save','records','career:v1','replays:v1','clips:v1','ladder:v1','dice:v1','deduction:v1',
  'pairs:v1','vault:v1','duels:v1','weekly:v1','endless:v1','quality','tempo','quick','voice-enabled','volume','fx'];
const keys=names.map(name=>prefix+name);
type Data=Record<string,string>;
type Row=Record<string,unknown>;
const format='liars-bar-backup';
const day=/^\d{4}-\d{2}-\d{2}$/;

/** 读写都只在选角界面进行，防止活动牌局回写旧状态。 */
function atMenu(){
  if(useGame.getState().screen!=='select') throw Error('请先离开牌桌，再操作存档。');
}
/** 排除数组、原型键和无效数值。 */
function row(v:unknown):v is Row{
  return !!v && typeof v==='object' && !Array.isArray(v) && !Object.keys(v).some(k=>['__proto__','constructor','prototype'].includes(k));
}
/** 次数和轮次只能用非负整数。 */
function count(v:unknown):v is number{return typeof v==='number' && Number.isSafeInteger(v) && v>=0}
/** 多个统计字段共用合法性校验。 */
function counts(v:Row,fields:string[]){return fields.every(k=>count(v[k]))}
/** 角色必须在当前名册内。 */
function hero(id:unknown){return CHARACTERS.some(c=>c.id===id)}
/** 每日挑战的首局和最佳成绩结构一致。 */
function score(v:unknown){return row(v) && typeof v.won==='boolean' && count(v.correctChallenges) && hero(v.characterId)}
/** 旧版本可缺少后加的账本字段，已有字段逐项检查。 */
function career(v:unknown){
  if(!row(v) || !Object.keys(v).length) return false;
  return Object.entries(v).every(([key,value])=>{
    switch(key){
      case 'ids':return Array.isArray(value)&&value.every(id=>typeof id==='string');
      case 'renown':return count(value);
      case 'sharp':case 'bluff':return typeof value==='boolean';
      case 'equipped':return Array.isArray(value)&&value.every(id=>typeof id==='string' && Object.hasOwn(SKINS,id));
      case 'outfits':return Array.isArray(value)&&value.every(hero);
      case 'route':case 'contracts':return row(value)&&Object.values(value).every(count);
      case 'rivals':return row(value)&&Object.entries(value).every(([id,r])=>hero(id)&&row(r)&&counts(r,['caught','misread','trusted','exposed']));
      case 'heroes':return row(value)&&Object.entries(value).every(([id,r])=>hero(id)&&row(r)&&
        count(r.matches)&&count(r.wins)&&count(r.streak)&&count(r.longest)&&r.streak<=r.longest&&r.longest<=r.wins&&r.wins<=r.matches);
      case 'days':return row(value)&&Object.entries(value).every(([date,r])=>day.test(date)&&row(r)&&count(r.attempts)&&r.attempts>0&&score(r.first)&&score(r.best));
      default:return false;
    }
  });
}
/** 校验全部酒窖记录，不能靠重复奇遇或未获得的称号解锁物品。 */
function vault(v:unknown){
  if(!row(v)||!Array.isArray(v.games)||!Array.isArray(v.seen)||!Array.isArray(v.wear)||typeof v.title!=='string')return false;
  if(!v.games.every(g=>row(g)&&typeof g.id==='string'&&typeof g.day==='string'&&day.test(g.day)&&
    typeof g.won==='boolean'&&typeof g.debt==='boolean'&&counts(g,['correct','bluffs'])))return false;
  if(new Set(v.games.map(g=>g.id)).size!==v.games.length || new Set(v.seen).size!==v.seen.length ||
    !v.seen.every(n=>typeof n==='string'&&Object.hasOwn(nights,n)))return false;
  const earned=rewards(v as Parameters<typeof rewards>[0]).honors.filter(h=>h.done);
  return (!v.title || earned.some(h=>h.name===v.title)) && v.wear.every(id=>typeof id==='string'&&Object.hasOwn(items,id)&&earned.some(h=>h.item===id));
}
/** 白名单键对应各自的存储结构，公开回放与续局沿用原有校验器。 */
function validEntry(key:string,raw:string){
  const name=key.slice(prefix.length);
  switch(name){
    case 'quality':return ['auto','low','balanced','high'].includes(raw);
    case 'tempo':return ['standard','immersive','quick'].includes(raw);
    case 'quick':return raw==='1'||raw==='0';
    case 'voice-enabled':return raw==='true'||raw==='false';
    case 'volume':return /^(0(\.\d+)?|1(\.0+)?)$/.test(raw);
    case 'fx':return ['0','0.5','1'].includes(raw);
    case 'save':return !!loadSave(raw);
  }
  const v:unknown=JSON.parse(raw);
  switch(name){
    case 'career:v1':return career(v);
    case 'vault:v1':return vault(v);
    case 'pairs:v1':return row(v)&&Object.entries(v).every(([id,rs])=>pairBook.some(pair=>pair.id===id)&&
      Array.isArray(rs)&&rs.length<=3&&new Set(rs).size===rs.length&&rs.every(s=>typeof s==='string'&&/^.{1,128}:[1-9]\d*$/.test(s)));
    case 'records':return Array.isArray(v)&&v.length<=50&&v.every(r=>row(r)&&typeof r.won==='boolean'&&
      counts(r,['rounds','correctChallenges','timesCaught','cardsPlayed'])&&row(r.liedRanks)&&Object.values(r.liedRanks).every(count));
    case 'replays:v1':return Array.isArray(v)&&v.length<=10&&v.every(valid);
    case 'clips:v1':return Array.isArray(v)&&v.every(validClip);
    case 'deduction:v1':return Array.isArray(v)&&v.every(x=>x===null||typeof x==='boolean');
    case 'dice:v1':case 'ladder:v1':case 'weekly:v1':case 'duels:v1':case 'endless:v1':
      if(!row(v)||typeof v.last!=='string'||!count(v.wins))return false;
      if(name==='dice:v1')return count(v.played)&&v.played>=v.wins;
      return count(v.best)&&v.best>=v.wins&&(name==='ladder:v1'||(count(v.played)&&v.played>=v.best))&&(name!=='weekly:v1'||count(v.week));
    default:return false;
  }
}
/** 快照只读取游戏的明确键，不包含同源其他项目。 */
function snapshot(){
  atMenu();
  const data:Data={};
  for(const key of keys){
    const raw=localStorage.getItem(key);
    if(raw!==null)data[key]=raw;
  }
  return data;
}
/** 校验文件传输时的意外损坏，安全边界仍由独立的键与值校验承担。 */
function checksum(data:Data){
  const raw=JSON.stringify(data);
  let n=2166136261;
  for(let i=0;i<raw.length;i++)n=Math.imul(n^raw.charCodeAt(i),16777619);
  return (n>>>0).toString(16);
}
/** 已过续局期限的快照不影响长期战绩迁移。 */
function expired(raw:string){
  const saved=JSON.parse(raw);
  return count(saved?.at) && Date.now()-saved.at>12*3600000;
}
/** 生成文件前先执行一次与导入相同的校验，避免交付无法恢复的文件。 */
export function exportBackup(){
  const data=snapshot();
  const save=prefix+'save';
  if(data[save]&&expired(data[save]))delete data[save];
  const text=JSON.stringify({format,version:1,created:Date.now(),data,checksum:checksum(data)});
  previewBackup(text);
  return text;
}
/** 预览使用独立内存副本，不向本机存储写入任何数据。 */
export function previewBackup(text:string){
  atMenu();
  if(new Blob([text]).size>maxBackupBytes)throw Error('备份超过 8 MB。');
  const file:unknown=JSON.parse(text);
  if(!row(file)||file.format!==format||file.version!==1||!count(file.created)||file.created>8640000000000000||!row(file.data))
    throw Error('文件格式不正确或版本不兼容。');
  const data:Data={};
  let skipped=false;
  for(const [key,raw] of Object.entries(file.data)){
    if(!keys.includes(key)||typeof raw!=='string')throw Error('备份含未知存储项。');
    if(key===prefix+'save'&&expired(raw)){skipped=true;continue}
    if(!validEntry(key,raw))throw Error('无法识别存档项目 '+key.slice(prefix.length));
    data[key]=raw;
  }
  if(file.checksum!==checksum(file.data as Data))throw Error('文件校验失败。');
  if(!Object.keys(data).length)throw Error('没有可恢复的游戏记录。');
  return {data,created:file.created,skipped,records:JSON.parse(data[prefix+'records']??'[]').length,
    replays:JSON.parse(data[prefix+'replays:v1']??'[]').length,clips:JSON.parse(data[prefix+'clips:v1']??'[]').length,
    resume:!!data[prefix+'save']};
}
/** 提交前重新校验；先释放缩小项，写入失败逆序恢复，避免伤及无关数据。 */
export function restoreBackup(text:string){
  const {data}=previewBackup(text),before=snapshot();
  const changed=keys.filter(key=>before[key]!==data[key]);
  // 小项优先，为后续大项预留空间。
  const growth=(key:string)=>(data[key]?.length??0)-(before[key]?.length??0);
  const written:string[]=[];
  try{
    for(const key of changed.sort((a,b)=>growth(a)-growth(b))){
      if(data[key]===undefined)localStorage.removeItem(key);else localStorage.setItem(key,data[key]);
      written.push(key);
    }
  }catch{
    let failed=false;
    for(const key of written.reverse()){
      try{if(before[key]===undefined)localStorage.removeItem(key);else localStorage.setItem(key,before[key])}
      catch{failed=true}
    }
    throw Error(failed?'存储受限，部分数据未能恢复。请保留原备份。':'写入失败，原存档已恢复。');
  }
}
