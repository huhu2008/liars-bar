import { Rng } from '@liars/engine';

/** 路线和奖励全部来自局内快照，刷新不会产生新的三选一。 */
export const gifts = {
  shield:'免罚硬币', swap:'换牌券', discount:'黑市熟客', refresh:'天赋再临', purse:'满袋筹码', clock:'怀表',
};
export type Gift = keyof typeof gifts;
export const burdens = {rush:'急局', expensive:'物价上涨', heavy:'重弹仓'};
export type RouteRun = { stage:number; perks:Gift[]; chips?:number };
// 每桌的主题在胜负结算前固定，进入下一桌才改变。
export const roomEvents=['drink','stranger','storm','greed','debt','twin','blood'] as const;
export const roomNames=['地窖入口','走私码头','铁门后厅','精英守卫','密酒仓','断桥密室','酒馆老板'];

/** 奖励个数须与已经通过的桌数一致，拒绝损坏或越界的路线。 */
export function validRoute(run?:RouteRun):run is RouteRun {
  return !!run && Number.isInteger(run.stage) && run.stage>=1 && run.stage<=7 &&
    Array.isArray(run.perks) && run.perks.length===run.stage-1 && run.perks.every(k=>Object.hasOwn(gifts,k)) &&
    (run.chips===undefined || (Number.isSafeInteger(run.chips)&&run.chips>=0));
}

/** 每通过两桌增加一条持续规则。 */
export function cursesFor(stage:number){
  return (['rush','expensive','heavy'] as const).slice(0,Math.floor((stage-1)/2));
}

/** 单独的随机流保证看奖励不会影响下一次发牌。 */
export function offers(seed:number,stage:number){
  return new Rng((seed^Math.imul(stage,0x9e3779b1))>>>0||1).shuffle(Object.keys(gifts) as Gift[]).slice(0,3);
}

/** 仅接受本局展示的奖励；第七桌后没有下一桌。 */
export function nextRoom(run:RouteRun,seed:number,choice:Gift,chips:number):RouteRun|null {
  if(!validRoute(run)||run.stage>=7||!offers(seed,run.stage).includes(choice))return null;
  return {stage:run.stage+1,perks:[...run.perks,choice],chips};
}
