import { loadCareer, type Career } from './career';
import { stageInfo, type Circuit } from './data/journeyRules';

const stories: Record<string, [string, string, string]> = {
  fox: ['维克斯当掉过三次怀表。赎回来时，表链上总会多一枚别人的筹码。','只有最短的那一节从没被拿去换酒。那是父亲教他认时间那晚留下的。','别看表，看我。你慢了一拍。'],
  raven: ['鸦先生替酒馆写过讣告。最后一份空着名字，却提前写好了日期。','每当有人平安推门离开，他就把日期往后挪一天。','我给你留了一行，别急着填。'],
  boar: ['大壮的围裙里缝着一张小票。那是他用第一笔奖金替整条街付的晚餐。','后来街坊凑钱为他添了把新刀。他没舍得用，留它切每年的生日蛋糕。','这桌我请，输赢另算。'],
  cat: ['米拉在柜台下捡过一副缺角的牌。她闭着眼也能摸出哪张是王。','后来她把那副牌送给了码头的盲琴师。每个周末，两人隔着帘子玩一手。','嘘，你的牌角在说话。'],
  mage: ['奥登把预言写在杯底。酒喝干了，他却总说看不清。','最后一滴酒滑下去，杯底只有一句话：今晚别让老朋友独自回家。','这回的结局，留给你改。'],
  rogue: ['希拉从不坐背对门的位置。只有那年雪夜，她把能看见来路的椅子让给了一个逃兵。','许多年后，她身后的门又开了。一枚磨平的军徽被轻轻放在桌边。','门我替你盯着。你只管出牌。'],
};

/** 复用已结算的公开交锋次数，旧玩家也能解锁。 */
export function storyFor(id: string, data: Career) {
  const row = data.rivals[id];
  const count = row ? row.exposed + row.trusted + row.misread + row.caught : 0;
  return { chapters: stories[id]?.slice(0, Math.min(count, 2)) ?? [],
    line: count >= 3 ? stories[id]?.[2] : null,
    next: ['首次交锋解锁上篇','再交锋一次解锁下篇','再交锋一次解锁隐藏台词'][count] };
}

/** 提供已解锁的开场字幕；不访问本局未公开信息。 */
export function hiddenLine(id: string): string | null {
  return storyFor(id, loadCareer()).line ?? null;
}

/** 选择和重开都从已提交的最新关卡重新构建阵容。 */
export function nextStage(mode: Circuit) {
  const stage = loadCareer().route[mode];
  return { stage, ...stageInfo(mode, stage) };
}
