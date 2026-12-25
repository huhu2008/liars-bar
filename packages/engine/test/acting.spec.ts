import {expect,it} from 'vitest';
import {applyCommand,chooseAction,createGame,planTurn,Rng,temper,type PublicResponse} from '../src';

/** 固定种子只替换自己的手牌，比较同一批随机数下的真牌与假牌。 */
function table(seed:number) {
  return createGame({names:['甲','乙','丙','丁'],seed});
}

it('六种性格真假都能示弱，真牌设套更频繁，普通桌不改决策',()=>{
  for(const actorId of ['fox','boar','mage','cat','raven','rogue']){
    const totals=[0,0];
    for(let seed=1;seed<=300;seed++){
      const g=table(seed), seat=g.turnSeat;
      expect(planTurn(g,seat,{random:()=>.5}).command).toEqual(chooseAction(g,seat,{random:()=>.5}));
      for(const honest of [0,1]){
        for(const c of g.players[seat]!.hand) c.rank=honest?'JOKER':'2';
        const r=new Rng(seed);
        const {command}=planTurn(g,seat,{actorId,random:()=>r.next()});
        if(command.t==='PLAY' && command.act==='plead') totals[honest]!++;
      }
    }
    expect(totals[0]).toBeGreaterThan(0);
    expect(totals[1]).toBeGreaterThan(totals[0]!);
  }
});

it('两次公开失利才记仇，情绪针对当事人，放过的暗牌不算',()=>{
  const loss:PublicResponse={playSeat:1,responderSeat:2,count:1,outcome:'truth'};
  expect(temper([loss,{...loss,outcome:'accepted'}],2,1)).toBe(0);
  expect(temper([loss,loss],2,1)).toBeGreaterThan(0);
  expect(temper([loss,loss],2,3)).toBe(0);
});

it('不读待翻牌，试探后既会出牌也会质疑，怒气提高实际质疑率',()=>{
  const outcomes=new Set<string>();
  let angry=0,normal=0;
  for(let seed=1;seed<=400;seed++){
    const g=table(seed), from=g.turnSeat;
    const s=applyCommand(g,{t:'PLAY',seat:from,cardIds:[g.players[from]!.hand[0]!.id]}).state;
    Object.defineProperty(s.pendingPlay!,'cards',{get(){throw Error('偷看暗牌')}});
    const seat=s.turnSeat;
    const loss:PublicResponse={playSeat:from,responderSeat:seat,count:1,outcome:'truth'};
    s.responseHistory=[loss,loss];
    const r=new Rng(seed), copy=new Rng(seed);
    const plan=planTurn(s,seat,{actorId:'rogue',random:()=>r.next()});
    if(plan.feint) outcomes.add(plan.command.t);
    if(plan.command.t==='CHALLENGE') angry++;
    if(chooseAction(s,seat,{actorId:'rogue',random:()=>copy.next()}).t==='CHALLENGE') normal++;
  }
  expect(outcomes).toEqual(new Set(['PLAY','CHALLENGE']));
  expect(angry).toBeGreaterThan(normal);
});
