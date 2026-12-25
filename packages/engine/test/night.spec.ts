import { describe, expect, it } from 'vitest';
import {
  applyCommand, chooseAction, Rng, createDeck, createGame, isNightTruth, nightMinimum, nightSeconds,
  nightView, project, validNight, buildMatchRecord, rememberBluff, NIGHT_EVENTS,
  type GameState, type Command, type NightAction, type NightEvent, type NightOptions,
} from '../src';

/** 固定随机种子，仅替换首位和次位角色，便于对比同手牌不同规则。 */
function table(event:NightEvent,roles=['fox','raven','mage','cat'],extra:Partial<NightOptions>={}){
  return createGame({names:roles,seed:317,night:{mode:'encounters',roles,event,...extra}});
}
/** 每一步都要求原始牌组守恒，免得物品或奖励生成了额外手牌。 */
function move(s:GameState,cmd:Command){
  const result=applyCommand(s,cmd);
  expect(result.error).toBeUndefined();
  const t=result.state;
  const cards=[...t.deck,...t.discard,...t.players.flatMap(p=>p.hand),...t.pendingPlay?.cards??[]];
  expect(cards.map(c=>c.id).sort()).toEqual(createDeck().map(c=>c.id).sort());
  expect(validNight(t)).toBe(true);
  return t;
}
/** 除显式传牌外默认取手牌起始若干张。 */
function play(s:GameState,count=1){
  return move(s,{t:'PLAY',seat:s.turnSeat,cardIds:s.players[s.turnSeat].hand.slice(0,count).map(c=>c.id)});
}
/** 在当前合法座位执行额外操作，供重放测试。 */
function use(s:GameState,action:NightAction,count=0){
  return move(s,{t:'NIGHT',seat:s.turnSeat,action,cardIds:s.players[s.turnSeat].hand.slice(0,count).map(c=>c.id)});
}
/** 将指定牌交换到当前手牌首张，仅用于构造真假翻牌，不复制牌。 */
function first(s:GameState,rank:string){
  const hand=s.players[s.turnSeat].hand;
  const group=[...s.players.map(p=>p.hand),s.deck].find(h=>h.some(c=>c.rank===rank))!;
  const i=group.findIndex(c=>c.rank===rank);
  [group[i],hand[0]]=[hand[0],group[i]];
  return s;
}
/** 构造稳定的非目标点数。 */
function lie(s:GameState){return first(s,s.targetRank==='Q'?'K':'Q')}
/** 被拒的操作必须连随机游标和对象引用都不改变。 */
function reject(s:GameState,cmd:Command){
  const before=structuredClone(s),r=applyCommand(s,cmd);
  expect(r.error).toBeTruthy();expect(r.state).toBe(s);
  expect(s).toEqual(before);expect(r.events).toHaveLength(0);
}

describe('夜桌引擎与十种奇遇',()=>{
  it('经典桌手牌、赖子和命令隔离，旧局不写特殊字段',()=>{
    const s=createGame({names:['a','b','c','d'],seed:317});
    expect(s.players.map(p=>p.hand.length)).toEqual([5,5,5,5]);
    expect(s).not.toHaveProperty('night');expect(project(s,0)).not.toHaveProperty('night');
    reject(s,{t:'NIGHT',seat:0,action:'talent'});
    const pending=play(first(s,'JOKER'));
    reject(pending,{t:'CHALLENGE',seat:1,allIn:true});
    expect(move(pending,{t:'CHALLENGE',seat:1}).lastReveal?.truthful).toBe(true);
  });
  it('暴雨只隐藏他人数量和出牌历史，当前声明仍可质疑',()=>{
    const s=play(table('storm'),2),v=project(s,1);
    expect(v.seats.map(p=>p.cardCount)).toEqual([-1,4,-1,-1]);
    expect(v.log.some(e=>e.kind==='play')).toBe(false);
    expect(v.pendingPlay?.count).toBe(2);
    expect(s.log.some(e=>e.kind==='play')).toBe(true);
    expect(project(move(s,{t:'CHALLENGE',seat:1}),1).log.some(e=>e.kind==='play')).toBe(true);
  });
  it('钟声按真实出牌扣时，不因交易变化，最低五秒',()=>{
    const s=table('bell');
    expect(nightSeconds(use(s,'swap',1),0,10)).toBe(10);
    expect(nightSeconds(play(s),1,10)).toBe(8);
    expect(nightSeconds(play(play(play(s))),3,10)).toBe(5);
  });
  it('神秘赌客同存档给同一情报，可能说谎，不能重复购买',()=>{
    const outcomes=new Set();
    for(let seed=0;seed<40;seed++){
      const s=play(first(createGame({names:['a','b'],seed,night:{mode:'encounters',roles:['fox','raven'],event:'stranger'}}),'JOKER'));
      const result=use(s,'intel');
      outcomes.add(project(result,1).night!.intel);
      expect(project(result,0).night!.intel).toBe(null);
      expect(use(JSON.parse(JSON.stringify(s)),'intel')).toEqual(result);
      reject(result,{t:'NIGHT',seat:1,action:'intel'});
    }
    expect(outcomes).toEqual(new Set([true,false]));
  });
  it('酒保恰好换两张，亮出的牌不回流，空牌库及重复选牌都不扣费',()=>{
    const s=table('drink'),old=s.players[0].hand.map(c=>c.id);
    reject(s,{t:'NIGHT',seat:1,action:'drink',cardIds:old.slice(0,2)});
    reject(s,{t:'NIGHT',seat:0,action:'drink',cardIds:[old[0],old[0]]});
    const r=use(s,'drink',2);
    expect(r.players[0].hand.slice(0,2).every(c=>!old.includes(c.id))).toBe(true);
    expect(r.publicCards.length).toBe(1);expect(r.discard).toEqual(r.publicCards);
    expect(r.log.at(-1)?.cards).toEqual(r.publicCards);
    r.deck=[];r.night!.reserve=0;
    reject(r,{t:'NIGHT',seat:0,action:'swap',cardIds:[old[3]]});
  });
  it('旧债指定能质疑的上家，识破后得盾，后续一次消耗免罚',()=>{
    const s=table('debt');
    expect(nightView(s,1)?.rival).toBe(0);
    const a=move(play(lie(s)),{t:'CHALLENGE',seat:1});
    expect(a.night!.seats[1].shields).toBe(1);
    expect(a.night!.seats[0].grudges[1]).toBe(1);
    const b=move(a,{t:'NEXT_ROUND'});
    b.turnSeat=1;b.bullets=6;
    const r=move(play(lie(b)),{t:'CHALLENGE',seat:2});
    expect(r.lastReveal).toMatchObject({shielded:true,died:false,bullets:0});
    expect(r.night!.seats[1].shields).toBe(0);expect(r.bullets).toBe(6);
  });
  it('最后一杯暗注只对自己可见，单方加注无效，浪人和暗注不叠四倍',()=>{
    const s=table('last',['fox','rogue']);
    const a=play(use(s,'raise'));
    expect(nightView(a,1)?.raised).toBe(false);
    expect(move(a,{t:'CHALLENGE',seat:1}).lastReveal?.bullets).toBe(1);
    const b=use(a,'raise');
    expect(move(b,{t:'CHALLENGE',seat:1}).lastReveal?.bullets).toBe(2);
    const r=move(b,{t:'CHALLENGE',seat:1,allIn:true});
    expect(r.lastReveal?.bullets).toBe(2);expect(r.night!.seats[1].talent).toBe(0);
    b.bullets=5;
    expect(move(b,{t:'CHALLENGE',seat:1,allIn:true}).lastReveal?.bullets).toBe(6);
  });
  it('死神禁用赖子与附魔，双目标可过关，复盘遵守当时判词',()=>{
    const a=first(table('death'),'JOKER');
    expect(nightView(a,0)?.actions).not.toContain('devil');
    const r=move(play(a),{t:'CHALLENGE',seat:1});
    expect(r.lastReveal?.truthful).toBe(false);
    expect(buildMatchRecord(r,1).liedRanks[r.targetRank!]).toBe(1);
    const b=table('twin'),other=b.night!.secondRank!;
    expect(other).not.toBe(b.targetRank);
    const p=play(first(b,other));
    expect(rememberBluff(p,{t:'PLAY',seat:1,cardIds:[]},[])).toEqual([]);
    const truth=move(p,{t:'CHALLENGE',seat:1});
    expect(truth.lastReveal?.truthful).toBe(true);
    expect(buildMatchRecord(truth,1).liedRanks).toEqual({});
  });
  it('贪婪之夜检查最少张数，手中只剩一张时放行',()=>{
    const s=table('greed');
    expect(nightMinimum(s,0)).toBe(2);
    reject(s,{t:'PLAY',seat:0,cardIds:[s.players[0].hand[0].id]});
    const r=play(play(play(play(s,3),2),2),2);
    expect(nightMinimum(r,0)).toBe(1);
    expect(play(r).roundWinnerSeat).toBe(0);
  });
  it('血色赌局过关收益、契约一次性奖励、失败扣款和悬赏结算',()=>{
    const a=lie(table('blood'));a.night!.seats[0].contract='bluff';
    const b=play(play(a));
    expect(b.night!.seats[0].chips).toBe(9);
    expect(b.night!.seats[0].done).toBe(true);
    const c=play(lie(play(play(b))));c.night!.seats[0].streak=3;
    c.night!.seats[1].contract='catch';
    const credits=c.night!.seats[1].chips;
    expect(nightView(c,1)?.bounties[0]).toBe(4);
    const d=move(c,{t:'CHALLENGE',seat:1});
    expect(d.night!.seats[0].chips).toBe(7);
    expect(d.night!.seats[1].chips).toBe(credits+6);
    expect(nightView(d,1)?.bounties[0]).toBe(0);
  });
});

describe('天赋、交易与闯关兼容',()=>{
  it('狐狸只能选择一种伪装且生效一手，野猪只压制下一位',()=>{
    const a=use(table('bell',['fox','boar','mage']),'nervous');
    reject(a,{t:'NIGHT',seat:0,action:'confident'});
    const b=play(a);expect(nightView(b,1)?.signal).toBe('nervous');
    const c=play(use(b,'talent'));
    expect(nightView(c,2)?.signal).toBe(null);
    expect(nightSeconds(c,2,30)).toBe(8);
    expect(nightSeconds(play(c),0,30)).toBe(24);
    expect(nightView(c,0)?.lastTalent).toEqual({seat:1,seq:2});
  });
  it('乌鸦的查看结果私有，购买附魔不改牌张身份，翻牌按万能结算',()=>{
    const s=lie(table('stranger')),id=s.players[0].hand[0].id;
    const a=use(s,'devil',1);
    expect(a.night!.seats[0].chips).toBe(1);
    expect(isNightTruth(a,a.players[0].hand[0])).toBe(true);
    reject(a,{t:'NIGHT',seat:0,action:'swap',cardIds:[id]});
    const b=use(play(a),'talent');
    const visible=nightView(b,1)!;
    expect(visible.peek?.id).toBe(id);expect(visible.peekWild).toBe(true);
    expect(nightView(b,2)?.peek).toBe(null);
    expect(nightView(b,2)?.devilId).toBe(null);
    expect(visible.actions).not.toContain('peek');
    expect(move(b,{t:'CHALLENGE',seat:1}).lastReveal).toMatchObject({truthful:true,devilId:id});
  });
  it('猫换牌免费，法师重抽不会改写上手真假，商店窥牌扣费且不能连买',()=>{
    const s=table('twin',['cat','mage','rogue']);
    const a=use(s,'talent',1);
    expect(a.players[0].hand[0]).not.toEqual(s.players[0].hand[0]);
    expect(nightView(a,0)?.chips).toBe(5);
    const b=play(a);reject(b,{t:'NIGHT',seat:1,action:'talent'});
    const c=use(b,'peek');
    expect(nightView(c,1)?.chips).toBe(2);
    reject(c,{t:'NIGHT',seat:1,action:'peek'});
    const d=table('twin',['mage','boar']);
    const changed=use(d,'talent');
    expect(changed.targetRank).not.toBe(d.targetRank);
    expect(changed.targetRank).not.toBe(d.night!.secondRank);
    expect(changed.tableCard?.rank).toBe(changed.targetRank);
  });
  it('增益与诅咒只影响指定对象，精英和终局首位电脑独有加成',()=>{
    const s=table('stranger',undefined,{mode:'underground',stage:4,perks:['shield','swap','discount','refresh','purse','clock'],curses:['rush','expensive','heavy']});
    expect(nightView(s,0)).toMatchObject({chips:8,shields:1,talent:2,freeSwaps:1,costs:{peek:3,swap:0}});
    expect(nightView(s,1)).toMatchObject({chips:9,talent:1,freeSwaps:0,costs:{peek:4,swap:3}});
    expect(nightSeconds(s,0,30)).toBe(30);expect(nightSeconds(s,1,30)).toBe(25);
    expect(nightView(use(s,'swap',1),0)?.freeSwaps).toBe(0);
    const final=table('bell',undefined,{mode:'underground',stage:7});
    expect(nightView(final,1)).toMatchObject({shields:1,talent:2});
    expect(nightView(final,2)).toMatchObject({shields:0,talent:1});
  });
  it('所有事件在 JSON 往返后投影一致，拒绝损坏座次、负数、陌生事件和伪造奖励',()=>{
    for(const event of NIGHT_EVENTS){
      const s=table(event),copy=JSON.parse(JSON.stringify(s));
      expect(validNight(copy)).toBe(true);
      expect(project(copy,0)).toEqual(project(s,0));
      for(const patch of [{roles:[]},{serial:-1},{event:'fake'},{perks:['cheat']},{reserve:999}]){
        expect(validNight({...copy,night:{...copy.night,...patch}})).toBe(false);
      }
    }
  });
});

it('单桌轮换与地下七桌的每个命令后均能续局，真实序列化保留奖励、附魔和情报',()=>{
  const roles=['raven','cat','fox','rogue','mage','boar'];
  const encountered=new Set<string>();
  for(let seed=0;seed<28;seed++){
    const stage=1+seed%7;
    const names=Array.from({length:4},(_,i)=>roles[(seed+i)%6]);
    const rng=new Rng(seed);
    let game=createGame({names,seed,night:{mode:'underground',stage,roles:names,
      perks:['shield','swap','refresh','purse','discount','clock'].slice(0,stage-1),
      curses:['rush','expensive','heavy'].slice(0,Math.floor((stage-1)/2))}});
    for(let i=0;i<600&&game.phase!=='game_end';i++){
      encountered.add(game.night!.event);
      const cmd=game.phase==='round_end'?{t:'NEXT_ROUND' as const}:
        chooseAction(game,game.turnSeat,{persona:names[game.turnSeat],random:()=>rng.next()});
      const result=applyCommand(game,cmd);
      if(result.error)throw Error('非法命令 '+JSON.stringify(cmd));
      const snapshot=JSON.parse(JSON.stringify(result.state));
      if(!validNight(snapshot))throw Error('快照损坏 '+JSON.stringify({seed,i,cmd,night:snapshot.night}));
      expect(project(snapshot,0).night).toEqual(project(result.state,0).night);
      game=snapshot;
    }
    expect(game.phase).toBe('game_end');
  }
  expect([...encountered].sort()).toEqual([...NIGHT_EVENTS].sort());
});

describe('地下酒馆逐桌解锁',()=>{
  it('第一桌人机均禁止黑市交易，角色本人的能力和换酒保留',()=>{
    const game=table('drink',undefined,{mode:'underground',journey:true,stage:1});
    for(const seat of [0,1,2,3]){
      game.turnSeat=seat;
      const shown=nightView(game,seat)!;
      expect(shown.journey).toBe(true);
      expect(shown.actions).toContain('drink');
      expect(shown.actions).not.toContain('swap');
      const attempt=applyCommand(game,{t:'NIGHT',seat,action:'swap',cardIds:[game.players[seat]!.hand[0]!.id]});
      expect(attempt.error).toBeTruthy();
      expect(attempt.state).toBe(game);
    }
  });
  it('第二桌开放交易，第三桌才结算密约，历史牌桌继续按原约定结算',()=>{
    for(const [stage,journey] of [[1,true],[2,true],[3,true],[1,false]] as const){
      const game=table('drink',undefined,{mode:'underground',stage,journey});
      const seat=game.turnSeat;
      const row=game.night!.seats[seat]!;
      row.contract='triple';
      const cardIds=game.players[seat]!.hand.slice(0,3).map(c=>c.id);
      expect(nightView(game,seat)!.actions.includes('swap')).toBe(!journey||stage>=2);
      const next=applyCommand(game,{t:'PLAY',seat,cardIds});
      expect(next.error).toBeUndefined();
      expect(next.state.night!.seats[seat]!.done).toBe(!journey||stage>=3);
    }
  });
});
