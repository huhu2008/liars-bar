import { describe, expect, it } from 'vitest';
import { applyCommand, chooseAction, createGame, planTurn, Rng, type Card, type GameState } from '../src';
import { NIGHT_EVENTS, nightView, type NightEvent } from '../src/night';

const heroes = ['fox', 'raven', 'boar', 'cat', 'mage', 'rogue'];

/** 固定自己的手牌与座位。策略单测直接构造已公开的信息，守恒和命令合法性由下方整局测试覆盖。 */
function table(role: string, event: NightEvent, ranks: Card['rank'][], pending = 0) {
  const game = createGame({
    names: ['甲','乙'], seed: 53, night: { mode: 'encounters', roles: [role, 'fox'], event },
  });
  game.targetRank = 'Q';
  game.players[0].hand = ranks.map((rank, i) => ({rank, id: String(i), suit: 'H'}));
  game.pendingPlay = pending ? { seat: 1, claimCount: pending, cards: game.players[1].hand.slice(0, pending) } : null;
  const own = game.night!.seats[0];
  own.chips = 0;
  own.done = true;
  return game;
}

/** 固定随机数在同一临界值，避免把掷骰差异误认为有策略区别。 */
function choose(state: GameState, roll = .5) {
  return chooseAction(state, 0, {
    persona: state.night!.roles[0], random: () => roll, aggression: .5, lieBias: .12,
  });
}

describe('六种天赋的可观测决策', () => {
  it('狐狸在真牌示弱，假牌装镇定', () => {
    expect(choose(table('fox', 'bell', ['Q', 'Q']))).toMatchObject({action: 'nervous'});
    expect(choose(table('fox', 'bell', ['A', 'K']))).toMatchObject({action: 'confident'});
  });
  it('乌鸦优先使用免费洞察，确认单张真牌后不凭空质疑', () => {
    const state = table('raven', 'bell', ['Q', 'Q'], 1);
    expect(choose(state, .1)).toMatchObject({action:'talent'});
    state.night!.seats[0].peek = {id:'p',rank:'Q',suit:'D'};
    expect(choose(state, 0)).toMatchObject({t:'PLAY'});
  });
  it('野猪临近清手时施压，小猫换假牌，法师缺牌时重掷', () => {
    expect(choose(table('boar', 'bell', ['Q','K']))).toMatchObject({action:'talent'});
    expect(choose(table('cat', 'bell', ['Q','K']))).toMatchObject({action:'talent',cardIds:['1']});
    expect(choose(table('mage', 'bell', ['K','A']))).toMatchObject({action:'talent'});
    expect(choose(table('mage', 'bell', ['Q','Q']))).toMatchObject({t:'PLAY'});
  });
  it('浪人看到确切的假牌会孤注一掷，不能靠读取别人附魔状态推导结果', () => {
    const state = table('rogue','bell',['K','Q'], 2);
    state.night!.seats[0].peek = {id:'lie',rank:'A',suit:'D'};
    expect(choose(state, .99)).toEqual({t:'CHALLENGE', seat:0, allIn:true});
  });
});

describe('特殊规则改变同一副已知手牌的决策', () => {
  it('贪婪守住最低张数，死神不把王当真牌，真假难辨使用第二点数', () => {
    expect(choose(table('rogue','greed',['Q','K','K','A']),.98)).toMatchObject({cardIds:['0','3']});
    expect(choose(table('rogue','death',['JOKER','Q','K','A']),.98)).toMatchObject({cardIds:['1']});
    const twin=table('rogue','twin',['Q','K','K']);
    twin.night!.secondRank='K';
    expect(choose(twin,.98)).toMatchObject({cardIds:['0','1','2']});
  });
  it('未完成的三张和诈唬契约改变选牌，完成后恢复正常', () => {
    const state=table('rogue','bell',['Q','Q','Q','A']);
    const own=state.night!.seats[0];
    expect(choose(state)).toMatchObject({cardIds:['0']});
    own.done=false;
    own.contract='triple';
    expect(choose(state)).toMatchObject({cardIds:['0','1','2']});
    own.contract='bluff';
    expect(choose(state)).toMatchObject({cardIds:['3']});
  });
  it('见悬赏、私人旧怨或指定债主时更敢质疑，已经看过的真牌高于这些冲动', () => {
    const state=table('cat','bell',['Q','Q','Q','A'],1);
    const n=state.night!;
    n.seats[0].talent=0;
    expect(choose(state,.42).t).toBe('PLAY');
    n.seats[1].streak=3;
    expect(choose(state,.42).t).toBe('CHALLENGE');
    n.seats[1].streak=0;
    n.seats[0].grudges[1]=3;
    expect(choose(state,.42).t).toBe('CHALLENGE');
    n.seats[0].grudges[1]=0;
    n.event='debt';
    expect(choose(state,.42).t).toBe('CHALLENGE');
    n.seats[0].peek={id:'p',rank:'Q',suit:'C'};
    expect(choose(state,0).t).toBe('PLAY');
  });
  it('酒保换两张假牌，最后一杯有把握才加注，神秘商人情报不会成为绝对判断', () => {
    expect(choose(table('rogue','drink',['K','A','Q']))).toMatchObject({action:'drink',cardIds:['1','0']});
    expect(choose(table('rogue','last',['Q','JOKER']))).toMatchObject({action:'raise'});
    const state=table('rogue','stranger',['Q','A','A'],2);
    const own=state.night!.seats[0];
    own.chips=1;
    expect(choose(state)).toMatchObject({action:'intel'});
    own.chips=0;
    own.intel=false;
    expect(choose(state,.44).t).toBe('CHALLENGE');
    expect(choose(state,.99).t).toBe('PLAY');
    own.intel=true;
    expect(choose(state,.44).t).toBe('PLAY');
  });
  it('钟声与野猪威压令同一手牌更容易遭到质疑，伪装也能改变判断', () => {
    const state=table('rogue','bell',['Q','Q','Q','A'],1);
    const n=state.night!;
    expect(choose(state,.33).t).toBe('PLAY');
    n.turns=12;
    expect(choose(state,.33).t).toBe('CHALLENGE');
    n.turns=0;
    n.pressure=0;
    expect(choose(state,.33).t).toBe('CHALLENGE');
    n.pressure=null;
    n.signal='nervous';
    expect(choose(state,.33).t).toBe('CHALLENGE');
    n.signal='confident';
    expect(choose(state,.33).t).toBe('PLAY');
  });
  it('狐狸和野猪确认发动天赋后继续出牌，不因重入再次决定质疑', () => {
    for(const role of ['fox','boar']){
      const game=table(role,'bell',['Q','Q'],1);
      const first=choose(game,.99);
      expect(first.t).toBe('NIGHT');
      const played=applyCommand(game,first);
      expect(played.error).toBeUndefined();
      expect(choose(played.state,0)).toMatchObject({t:'PLAY',cardIds:['0','1']});
    }
  });
  it('已窥见附魔牌时避免误判，放过最后一手不浪费筹码', () => {
    const state=table('rogue','last',['Q','Q'],1);
    const own=state.night!.seats[0];
    state.roundWinnerSeat=1;
    own.peek={id:'p',rank:'K',suit:'S'};
    own.peekWild=true;
    expect(choose(state,0)).toMatchObject({t:'PLAY'});
  });
  it('死神之夜用剩余张数识破不可能的声明，普通夜晚给暗中附魔预留一个名额', () => {
    const state=table('cat','death',['Q','Q','Q','Q'],3);
    state.night!.seats[0].chips=5;
    expect(choose(state,.99)).toMatchObject({t:'CHALLENGE'});
    state.night!.event='bell';
    state.players[0].hand.push({rank:'JOKER',id:'wild',suit:'S'});
    state.publicCards.push({rank:'JOKER',id:'shown',suit:'D'});
    expect(choose(state,.99)).toMatchObject({t:'PLAY'});
  });
  it('在真实报价范围内使用黑市，不能透支或向死神购买附魔', () => {
    const state=table('rogue','bell',['K','A','A']);
    state.night!.seats[0].chips=2;
    expect(choose(state)).toMatchObject({action:'swap'});
    state.night!.seats[0].chips=5;
    expect(choose(state)).toMatchObject({action:'devil'});
    state.night!.event='death';
    expect(choose(state)).toMatchObject({action:'swap'});
    state.pendingPlay={seat:1,claimCount:2,cards:[]};
    state.bullets=3;
    expect(choose(state)).toMatchObject({action:'peek'});
  });
});

it('隐藏牌、秘密契约和其他座位的暗注禁止读取，停电不参考出牌记录', () => {
  /** 读取禁止字段时立即抛错，覆盖判断条件、排序及随机分支。 */
  function hidden(): never { throw Error('策略访问私有数据'); }
  for (const role of heroes) {
    const game=table(role,'storm',['A','Q','K'],2);
    game.night!.seats[0].chips=5;
    const before=choose(game);
    for(const key of ['deck','discard','rng','seed','responseHistory']) Object.defineProperty(game,key,{get:hidden});
    Object.defineProperty(game.players[1],'hand',{get:hidden});
    Object.defineProperty(game.pendingPlay!,'cards',{get:hidden});
    for(const key of ['contract','raised','chips','devilId','peek','intel','grudges']) {
      Object.defineProperty(game.night!.seats[1],key,{get:hidden});
    }
    expect(choose(game)).toEqual(before);
  }
});

it('十种奇遇、两至四座、三种难度的完整对局均可结束，辅助动作不会无限重入', () => {
  const seen=new Set<string>();
  const difficulty=['easy','standard','hard'] as const;
  for(const [i,event] of NIGHT_EVENTS.entries()) {
    for(let n=0;n<12;n++) {
      const count=event==='last'?2:2+n%3;
      const roles=Array.from({length:count},(_,k)=>heroes[(n+k)%heroes.length]);
      const seed=448+i*31+n;
      const rng=new Rng(seed);
      let game=createGame({names:roles,seed,night:{mode:n%2?'underground':'encounters',roles,event,
        perks:['shield','discount','swap'],curses:n%2?['rush','expensive']:[]}});
      let auxiliary=0;
      for(let step=0;step<700 && game.phase!=='game_end';step++){
        const seat=game.turnSeat;
        const command=game.phase==='round_end'?{t:'NEXT_ROUND' as const}:planTurn(game,seat,{
          persona:roles[seat],difficulty:difficulty[Math.floor(n/3)%3],random:()=>rng.next(),
        }).command;
        if(command.t==='NIGHT') {
          expect(nightView(game,seat)?.actions).toContain(command.action);
          seen.add(command.action);
          expect(++auxiliary).toBeLessThanOrEqual(9);
        } else auxiliary=0;
        const result=applyCommand(game,command);
        if(result.error) throw Error(JSON.stringify({seed,event,step,seat,command,error:result.error}));
        game=result.state;
      }
      expect(game.phase, '未能结束 seed='+seed).toBe('game_end');
    }
  }
  expect([...seen].sort()).toEqual(['confident','devil','drink','intel','nervous','peek','raise','swap','talent']);
},20000);
