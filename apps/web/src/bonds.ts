import type { Encounter } from './progress';
import { extraVoices } from './data/extraVoice';

// 与故事原来的 1、2、3 次门槛并存，关系等级完全从旧战绩推导。
const thresholds = [0,1,2,4,7] as const;
const labels = ['陌生人','熟客','对手','宿敌','老朋友'] as const;
export const heirlooms:Record<string,string>={
  fox:'金色怀表', raven:'黑羽礼帽', boar:'屠夫围裙',
  cat:'孔雀蓝披风', mage:'星火符文', rogue:'旧军徽与刀鞘',
};
export const bondTitles:Record<string,string>={
  regular:'熟客玩笑',bluff:'记住诈唬',doubt:'记住质疑',rival:'宿敌邀战',
  friend:'老友问候',epilogue:'故事尾声',toast:'碰杯',
};

/** 分别累计玩家主动翻牌与被抓的公开结果，绝不读取本局手牌。 */
export function bond(row?:Encounter) {
  const doubts=row ? row.exposed+row.misread : 0;
  const total=doubts+(row ? row.caught+row.trusted : 0);
  const stage=thresholds.filter(value=>total>=value).length-1;
  const remaining=(thresholds[stage+1] ?? total)-total;
  const habit=(row?.caught ?? 0)>doubts?'bluff':doubts?'doubt':null;
  return {total,stage,label:labels[stage],remaining,next:labels[stage+1],habit};
}

/** 原声集和角色页严格使用同一解锁条件。 */
export function unlockedBond(kind:string,row?:Encounter) {
  const {stage}=bond(row);
  switch(kind){
    case 'regular': return stage>=1;
    case 'bluff': return stage>=2 && !!row?.caught;
    case 'doubt': return stage>=2 && !!row && row.exposed+row.misread>0;
    case 'rival': return stage>=3;
    case 'friend': case 'epilogue': case 'toast': return stage>=4;
    default:return false;
  }
}

/** 新关系第一次见面使用对应的问候；随后保留原来的宿敌和信物对白。 */
export function bondGreeting(id:string,row:Encounter|undefined,previous:string|null,roll:number) {
  const {total,stage,habit}=bond(row);
  if (!stage || total===3) return previous;
  const theme=stage===4?'friend':stage===3?'rival':stage===2&&habit?habit:'regular';
  const kind=total===thresholds[stage] || roll<.55 ? theme : habit && roll<.82 ? habit : null;
  return extraVoices.find(v=>v.hero===id && v.kind===kind)?.text ?? previous;
}
