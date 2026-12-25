/** 以局号确定夜景。续局保持天气，不消费牌序、判罚和电脑决策的随机数。 */
export function nightOf(match:string) {
  let hash=0;
  for(const c of match) hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  return (['rain','storm','fog'] as const)[hash%3];
}
