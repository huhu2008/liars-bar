// 六枚黄铜印记沿用故事里的私人物件。三枚菱形依次表示上下篇与隐藏台词。
const seals:Record<string,[string,string]>={
  fox:['停了一拍的怀表','M12 6a8 8 0 1 0 .01 0M10 2h4m-2 0v4m0 3v5l4 2'],
  raven:['空名讣告','M5 3h14v18H5zM8 7h8M8 10h6M8 17h8M10 13h4'],
  boar:['围裙里的小票','M5 3l2 2 3-2 2 2 2-2 3 2 2-2v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 9h8M8 12h5M13 16h3'],
  cat:['缺角王牌','M5 3h10v4h4v14H5zM12 8l3 5-3 4-3-4z'],
  mage:['杯底的预言','M5 4h14c0 12-14 12-14 0zM12 13v7m-5 0h10M6 8h12'],
  rogue:['雪夜军徽','M4 4l8-2 8 2v8q0 5-8 10-8-5-8-10zM12 6l1.5 4 4 .3-3 2.5.9 4-3.4-2-3.4 2 .9-4-3-2.5 4-.3z'],
};

/** 交锋前只显示轮廓，首次交锋揭开物件名，最后一次点亮整枚印记。 */
export function StorySeal({id,total}:{id:string;total:number}){
  const [name,path]=seals[id]!;
  return <div data-story-seal={id} className="mt-1 flex items-center gap-1.5 text-brass-300">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" opacity={total>=3?1:total?.72:.35} aria-hidden>
      <path d={path}/>
    </svg>
    <span>{total?name:'未署名的信物'}</span>
    <span aria-label={Math.min(total,3)+' / 3'} className="ml-auto flex gap-1">
      {[1,2,3].map(n=><span key={n} className={'h-1.5 w-1.5 rotate-45 border border-current '+(total>=n?'bg-current':'opacity-40')}/>)}
    </span>
  </div>;
}
