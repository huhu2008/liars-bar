import { it, expect } from 'vitest';
import { createGame, planTurn, Rng, type GameState } from '../src';

const roster=['fox','raven','boar','cat','mage','rogue'];
/** 每位酒客面对同样的两真两假，其他人的手牌永不参与策略样本。 */
function fixture() {
  const game=createGame({names:['甲','乙','丙','丁'],seed:73});
  game.targetRank='Q';
  game.players[0]!.hand=(['Q','JOKER','A','K'] as const).map((rank,i)=>({id:String(i),rank,suit:'S'}));
  return game;
}
/** 固定相同随机序列，分别统计质疑、多张、单张诱饵、诈牌。 */
function stats(game:GameState, persona:string) {
  let doubts=0, pressure=0, bait=0, bluffs=0;
  for(let i=0;i<400;i++) {
    const rng=new Rng(i);
    const {command}=planTurn(game,0,{persona,random:()=>rng.next(),lieBias:.35,aggression:.55});
    if(command.t==='CHALLENGE') doubts++;
    if(command.t==='PLAY') {
      if(command.cardIds.length>1) pressure++;
      const fake=command.cardIds.some(id=>Number(id)>1);
      if(fake) bluffs++;
      else if(command.cardIds.length===1) bait++;
    }
  }
  return {doubts,pressure,bait,bluffs};
}
it('狐狸验真再诈，野猪多张施压，小猫用单张真牌示弱',()=>{
  const g=fixture();
  const fox=stats(g,'fox');
  expect(stats(g,'boar').pressure).toBeGreaterThan(stats(g,'cat').pressure+140);
  expect(stats(g,'cat').bait).toBeGreaterThan(stats(g,'boar').bait+100);
  g.responseHistory=[{playSeat:0,responderSeat:2,outcome:'truth',count:1}];
  expect(stats(g,'fox').bluffs).toBeGreaterThan(fox.bluffs+80);
});
it('乌鸦观察重复张数，浪人留到最后一手，法师数剩余真牌',()=>{
  const g=fixture();
  g.pendingPlay={seat:3,cards:[],claimCount:1};
  const raven=stats(g,'raven'),rogue=stats(g,'rogue'),mage=stats(g,'mage');
  g.responseHistory=Array.from({length:5},()=>({playSeat:3,responderSeat:0,outcome:'accepted',count:1}));
  expect(stats(g,'raven').doubts).toBeGreaterThan(raven.doubts+25);
  g.roundWinnerSeat=3;
  expect(stats(g,'rogue').doubts).toBeGreaterThan(rogue.doubts+70);
  g.roundWinnerSeat=null;
  g.publicCards=Array.from({length:5},(_,i)=>({id:'q'+i,rank:'Q',suit:'H'}));
  expect(stats(g,'mage').doubts).toBeGreaterThan(mage.doubts+60);
});
it('同样的公开信息和随机序列下，六人决策不访问暗牌或未揭晓的弃牌',()=>{
  const g=fixture();
  g.pendingPlay={seat:3,cards:g.players[3]!.hand.slice(0,2),claimCount:2};
  const before=roster.map(id=>stats(g,id));
  /** 一旦越权查询就失败，比仅比较结果更严格。 */
  function hidden():never {throw Error('访问暗牌');}
  for(const player of g.players.slice(1)) Object.defineProperty(player,'hand',{get:hidden});
  Object.defineProperty(g.pendingPlay,'cards',{get:hidden});
  for(const key of ['deck','discard','rng','seed']) Object.defineProperty(g,key,{get:hidden});
  expect(roster.map(id=>stats(g,id))).toEqual(before);
});
