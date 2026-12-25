import { Rng } from './rng';
import { createDeck } from './cards';
import { TABLE_RANKS, type Card, type GameState, type TableRank } from './types';

/** 奇遇参数只有明确选择特殊牌桌才会传入，旧局保持无此字段。 */
export const NIGHT_EVENTS = ['storm','bell','stranger','drink','debt','last','death','twin','greed','blood'] as const;
export type NightEvent = typeof NIGHT_EVENTS[number];
export type NightAction = 'talent'|'nervous'|'confident'|'drink'|'intel'|'swap'|'peek'|'raise'|'devil';
export type NightCommand = { t:'NIGHT'; seat:number; action:NightAction } |
  { t:'NIGHT'; seat:number; action:NightAction; cardIds:string[] };
export interface NightOptions {
  mode: 'encounters'|'underground';
  roles: readonly string[];
  perks?: readonly string[];
  curses?: readonly string[];
  chips?: number;
  stage?: number;
  /** 新路线单独标记，避免把历史快照和固定事件测试误判为剧情桌。 */
  journey?:boolean;
  /** 教学、固定挑战与可重放回归共用指定事件的入口。 */
  event?: NightEvent;
}
type Mask = 'nervous'|'confident'|null;
type Contract = 'catch'|'bluff'|'triple';
interface NightSeat {
  chips:number;
  talent:number;
  shields:number;
  freeSwaps:number;
  grudges:number[];
  contract:Contract;
  done:boolean;
  streak:number;
  raised:boolean;
  peek:Card|null;
  peekWild:boolean;
  intel:boolean|null;
  devilId:string|null;
  notice:string;
  used:NightAction[];
  rival:number;
}
export interface NightState {
  journey?:boolean;
  mode:NightOptions['mode'];
  stage:number;
  roles:string[];
  perks:string[];
  curses:string[];
  seats:NightSeat[];
  event:NightEvent;
  forced?:NightEvent;
  events:NightEvent[];
  duelStarted:boolean;
  secondRank:TableRank|null;
  turns:number;
  reserve:number;
  signal:Mask;
  mask:Mask;
  pressure:number|null;
  intimidate:boolean;
  debtPaid:boolean;
  serial:number;
  lastTalent?:{seat:number;seq:number};
}
export interface NightView extends Omit<NightSeat,'used'|'streak'> {
  journey:boolean;
  event:NightEvent;
  roles:string[];
  secondRank:TableRank|null;
  bounties:number[];
  actions:NightAction[];
  minimum:number;
  costs:Record<NightAction,number>;
  canAllIn:boolean;
  signal:Mask;
  pressured:boolean;
  ownMask:Mask;
  intimidating:boolean;
  lastTalent?:{seat:number;seq:number};
  mode:NightOptions['mode'];
  stage:number;
  perks:string[];
  curses:string[];
}
const contracts:Contract[]=['catch','bluff','triple'];
const roles=['fox','raven','boar','cat','mage','rogue'];
const originalCards=new Map(createDeck().map(c=>[c.id,c]));
const actions:NightAction[]=['talent','nervous','confident','drink','intel','swap','peek','raise','devil'];

/** 独立随机流生成事件袋和秘密契约，不改变发牌顺序。 */
export function initNight(options:NightOptions,count:number,seed:number):NightState {
  if(options.roles.length!==count || options.roles.some(role=>!roles.includes(role))) throw Error('BAD_NIGHT_ROLES');
  const rng=new Rng(seed^0x48adf37);
  const perks=options.mode==='underground'?[...(options.perks??[])]:[];
  const curses=options.mode==='underground'?[...(options.curses??[])]:[];
  const jobs=rng.shuffle(contracts);
  const seats=options.roles.map((_,seat):NightSeat=>{
    // 闯关奖励归玩家所有，其他座位保持默认开局。
    const boss=options.mode==='underground'&&seat===1&&options.stage===7?1:0;
    const elite=options.mode==='underground'&&seat===1&&options.stage===4?4:0;
    // 叠加同名奖励时，始终按当前持有张数计算。
    const bonus=(id:string)=>seat===0?perks.filter(p=>p===id).length:0;
    return {
      chips:(seat===0?options.chips??5:5)+bonus('purse')*3+elite,
      talent:1+bonus('refresh')+boss,shields:bonus('shield')+boss,freeSwaps:bonus('swap'),
      grudges:Array(count).fill(0),contract:jobs[seat]??contracts[rng.int(contracts.length)],done:false,streak:0,
      raised:false,peek:null,peekWild:false,intel:null,devilId:null,notice:'',used:[],rival:(seat+1)%count,
    };
  });
  return {
    journey:options.mode==='underground'&&options.journey===true,mode:options.mode,roles:[...options.roles],stage:options.stage??1,perks,curses,seats,
    event:'storm',...(options.event?{forced:options.event}:{}),events:[],duelStarted:false,
    turns:0,secondRank:null,reserve:0,signal:null,mask:null,pressure:null,intimidate:false,
    debtPaid:false,serial:0,
  };
}

/** 每轮只抽一次奇遇；进入双人状态时插入一次最后一杯，不消耗普通事件。 */
export function startNightRound(state:GameState){
  const n=state.night;
  if(!n)return;
  const living=state.players.filter(p=>p.alive).map(p=>p.seat);
  const rng=new Rng(state.seed^Math.imul(state.round,0x7a65b));
  if(n.forced)n.event=n.forced;
  else if(living.length===2&&!n.duelStarted){n.event='last';n.duelStarted=true}
  else {
    if(!n.events.length){
      n.events=rng.shuffle(NIGHT_EVENTS.filter(e=>e!=='last'));
      // 袋间相邻两轮不能重复。
      if(n.events.at(-1)===n.event&&state.round>1)n.events.unshift(n.events.pop()!);
    }
    n.event=n.events.pop()!;
  }
  n.secondRank=n.event==='twin'?rng.shuffle(TABLE_RANKS.filter(r=>r!==state.targetRank))[0]:null;
  n.turns=0;n.signal=null;n.mask=null;n.pressure=null;n.intimidate=false;n.reserve=state.deck.length;
  for(const [seat,p] of n.seats.entries()){
    p.raised=false;p.peek=null;p.peekWild=false;p.intel=null;p.notice='';p.used=[];p.devilId=null;
    // 只能质疑当前上家，旧债也必须落在有机会揭穿的存活上家身上。
    p.rival=living[(living.indexOf(seat)+living.length-1)%living.length];
  }
}

/** 公开的判牌口径，只有自己的附魔牌或已获授权的翻牌才能传入。 */
export function isNightTruth(state:GameState,card:Card,seat=state.turnSeat):boolean{
  const n=state.night;
  if(card.rank===state.targetRank || card.rank===n?.secondRank)return true;
  if(n?.event==='death')return false;
  return card.rank==='JOKER'||n?.seats[seat]?.devilId===card.id;
}

/** 最后一张允许单出；放过上家末牌不要求凑足两张。 */
export function nightMinimum(state:GameState,seat:number){
  return state.night?.event==='greed'&&state.roundWinnerSeat===null&&state.players[seat]?.hand.length>=2?2:1;
}

/** 午夜按真正完成的行动扣时，购买情报、暗注不会刷新或缩短剩余时间。 */
export function nightSeconds(state:GameState,seat:number,baseSeconds:number){
  const n=state.night;
  if(!n)return baseSeconds;
  const bonus=seat===0?n.perks.filter(p=>p==='clock').length*5:0;
  const loss=(n.event==='bell'?2*n.turns:0)+n.curses.filter(c=>c==='rush').length*5;
  const time=Math.max(5,baseSeconds+bonus-loss);
  return n.pressure===seat?Math.min(time,8):time;
}

/** 只有连续且成功蒙混过关才会上榜，真实牌中断连击。 */
function bounty(p:NightSeat){return Math.min(6,Math.max(0,(p.streak-1)*2))}

/** 计算座位可见报价。免费换牌次数优先于折扣，情报不能通过反复购买刷结果。 */
function prices(n:NightState,seat:number):Record<NightAction,number>{
  const plus=n.curses.filter(c=>c==='expensive').length;
  const discount=seat===0?n.perks.filter(p=>p==='discount').length:0;
  return {talent:0,nervous:0,confident:0,drink:0,raise:0,
    intel:Math.max(0,1+plus-discount),swap:n.seats[seat].freeSwaps?0:2+plus,
    peek:Math.max(1,3+plus-discount),devil:4+plus};
}

/** 只读本家手牌与公共量，绝不访问上家暗牌、牌堆或他人手牌。 */
export function nightView(state:GameState,seat:number):NightView|undefined {
  const n=state.night;
  if(!n)return;
  const p=n.seats[seat],hand=state.players[seat].hand,role=n.roles[seat];
  const active=state.phase==='turn'&&state.turnSeat===seat&&state.players[seat].alive;
  const reply=!!state.pendingPlay&&state.pendingPlay.seat!==seat;
  const play=hand.length>0&&state.roundWinnerSeat===null;
  const costs=prices(n,seat);
  const available:NightAction[]=[];
  // 服务端结算、电脑和界面共享同一份操作限制，不区分真人和电脑。
  const add=(action:NightAction,legal:boolean)=>{
    // 黑市在第二桌才营业，首桌保留换酒和角色天赋。
    if(n.journey&&n.stage<2&&['swap','peek','intel','devil'].includes(action))return;
    if(active&&legal&&costs[action]<=p.chips&&!p.used.includes(action))available.push(action);
  };
  const talent=p.talent>0&&!n.mask&&!n.intimidate;
  add('talent',talent&&(
    (role==='raven'&&reply&&!p.peek)||(role==='boar'&&play)||
    (role==='cat'&&play&&n.reserve>0)||(role==='mage'&&play&&!state.pendingPlay)
  ));
  add('nervous',role==='fox'&&talent&&play);
  add('confident',role==='fox'&&talent&&play);
  add('drink',n.event==='drink'&&play&&hand.length>=2&&n.reserve>=2);
  add('intel',n.event==='stranger'&&reply&&p.intel===null);
  add('swap',play&&n.reserve>0);
  add('peek',reply&&!p.peek);
  add('devil',play&&n.event!=='death'&&!p.devilId&&hand.some(c=>!isNightTruth(state,c,seat)));
  add('raise',n.event==='last'&&!p.raised);
  return {
    journey:!!n.journey,mode:n.mode,stage:n.stage,perks:[...n.perks],curses:[...n.curses],event:n.event,roles:[...n.roles],
    chips:p.chips,talent:p.talent,contract:p.contract,done:p.done,grudges:[...p.grudges],
    shields:p.shields,freeSwaps:p.freeSwaps,devilId:p.devilId,notice:p.notice,rival:p.rival,
    raised:p.raised,peekWild:p.peekWild,peek:p.peek?{...p.peek}:null,intel:p.intel,secondRank:n.secondRank,
    bounties:n.seats.map(bounty),minimum:nightMinimum(state,seat),actions:available,costs,
    signal:n.signal,pressured:n.pressure===seat,ownMask:active?n.mask:null,intimidating:active&&n.intimidate,canAllIn:active&&reply&&role==='rogue'&&talent,
    ...(n.lastTalent?{lastTalent:{...n.lastTalent}}:{}),
  };
}

/** 记录一次天赋动作。序号与公开牌局日志分离，动作不会触发牌桌换手。 */
function spendTalent(n:NightState,seat:number){
  n.seats[seat].talent--;
  n.lastTalent={seat,seq:++n.serial};
}

/** 仅在操作合法后交换，旧牌不得立刻换回。酒保亮出的旧牌放入弃牌堆，避免重复计牌。 */
function exchange(state:GameState,seat:number,ids:string[],drink:boolean,rng:Rng){
  const n=state.night!,p=n.seats[seat],hand=state.players[seat].hand;
  const returned:Card[]=[];
  for(const id of ids){
    const index=hand.findIndex(c=>c.id===id);
    returned.push(hand[index]);
    hand[index]=state.deck.splice(rng.int(state.deck.length),1)[0];
    if(p.devilId===id)p.devilId=null;
  }
  if(drink){
    const card=returned.splice(rng.int(returned.length),1)[0];
    state.discard.push(card);state.publicCards.push(card);
    const name=state.players[seat].name;
    state.log.push({seq:++state.seq,round:state.round,kind:'deal',seat,cards:[card],
      text:`${name} 饮下酒保赠酒，公开一张旧牌 ${card.rank}`});
  }
  state.deck.push(...returned);
  n.reserve=state.deck.length;
  p.notice=drink?'已换两张，公开一张旧牌':'已换一张牌';
}

/** 主动技能不推进回合。调用者在私有副本里执行，失败不能消耗筹码、次数或随机游标。 */
export function applyNight(state:GameState,command:NightCommand):string|undefined{
  const n=state.night;
  const {seat,action}=command;
  if(!n)return 'NIGHT_DISABLED';
  if(state.phase!=='turn')return 'BAD_PHASE';
  if(state.turnSeat!==seat)return 'NOT_YOUR_TURN';
  const view=nightView(state,seat)!;
  if(!view.actions.includes(action))return 'NIGHT_UNAVAILABLE';
  const p=n.seats[seat],role=n.roles[seat];
  const ids='cardIds' in command?command.cardIds:[];
  const swap=action==='swap'||(action==='talent'&&role==='cat');
  const count=action==='drink'?2:swap||action==='devil'?1:0;
  if(!Array.isArray(ids)||ids.length!==count)return 'BAD_CARD_COUNT';
  if(new Set(ids).size!==count)return 'DUPLICATE_CARD';
  const hand=state.players[seat].hand;
  if(ids.some(id=>!hand.some(c=>c.id===id)))return 'CARD_NOT_IN_HAND';
  if((swap||action==='drink')&&state.deck.length<count)return 'EMPTY_RESERVE';
  if(action==='devil'&&isNightTruth(state,hand.find(c=>c.id===ids[0])!,seat))return 'ALREADY_TRUE';
  const rng=new Rng(state.rng);
  // 价格、次数与随机结果在同一条命令落盘，恢复不会重抽情报。
  p.chips-=view.costs[action];
  p.used.push(action);
  if(action==='talent'||action==='nervous'||action==='confident')spendTalent(n,seat);
  if(action==='nervous'||action==='confident'){
    n.mask=action;p.notice=action==='nervous'?'下一手佯装紧张':'下一手佯装自信';
  }else if(action==='talent'&&role==='boar'){
    n.intimidate=true;p.notice='出牌后下家最多思考八秒';
  }else if(action==='talent'&&role==='mage'){
    const targets=TABLE_RANKS.filter(rank=>rank!==state.targetRank&&rank!==n.secondRank);
    const target=targets[rng.int(targets.length)];
    state.targetRank=target;
    state.tableCard={id:'TABLE_'+target,rank:target,suit:state.tableCard!.suit};
    p.notice='重抽目标点数为 '+target;
    state.log.push({seq:++state.seq,round:state.round,kind:'deal',seat,text:p.notice});
  }else if(action==='peek'||(action==='talent'&&role==='raven')){
    const pending=state.pendingPlay!;
    p.peek={...pending.cards[rng.int(pending.cards.length)]};
    p.peekWild=n.seats[pending.seat].devilId===p.peek.id;
    p.notice='窥见一张 '+p.peek.rank;
  }else if(action==='intel'){
    const pending=state.pendingPlay!;
    const truthful=pending.cards.every(c=>isNightTruth(state,c,pending.seat));
    p.intel=rng.next()<.25?!truthful:truthful;
    p.notice='赌客耳语：'+(p.intel?'像是真话':'像在撒谎');
  }else if(action==='raise'){
    p.raised=true;p.notice='已暗中加注';
  }else if(action==='devil'){
    p.devilId=ids[0];p.notice='恶魔牌已附着，本轮此牌可作万能牌';
  }else if(swap||action==='drink'){
    if(action==='swap'&&p.freeSwaps)p.freeSwaps--;
    exchange(state,seat,ids,action==='drink',rng);
  }
  state.rng=rng.state;
}

/** 同桌契约只能结算一次，奖励只向持有人展示。 */
function settleContract(p:NightSeat,kind:Contract){
  if(!p.done&&p.contract===kind){
    p.done=true;p.chips+=2;p.notice='秘密契约达成，获得 2 筹码';
  }
}

/** 放过上一手后才能计作成功诈唬；即使上手已经出空也走同一口径。 */
export function nightAccepted(state:GameState){
  const n=state.night,play=state.pendingPlay;
  if(!n||!play)return;
  const p=n.seats[play.seat];
  if(play.cards.some(c=>!isNightTruth(state,c,play.seat))){
    p.streak++;
    if(!n.journey||n.stage>=3)settleContract(p,'bluff');
    if(n.event==='blood')p.chips+=2;
  }else p.streak=0;
  if(play.cards.some(c=>c.id===p.devilId))p.devilId=null;
}

/** 只在实际出牌后转移威压及伪装，清除本次应答信息。 */
export function nightPlayed(state:GameState,seat:number,count:number){
  const n=state.night;
  if(!n)return;
  const p=n.seats[seat];
  // 换手后清除私人情报和旧的临时提示，避免玩家把上次窥牌误认为新证据。
  p.peek=null;p.peekWild=false;p.intel=null;p.notice='';
  n.turns++;n.signal=n.mask;n.mask=null;
  n.pressure=n.intimidate?state.turnSeat:null;n.intimidate=false;
  if(count===3&&(!n.journey||n.stage>=3))settleContract(p,'triple');
}

/** 判罚顺序固定为揭穿、悬赏和契约、计算双倍、消耗免罚；风险最多六发。 */
export function nightPenalty(state:GameState,challenger:number,truthful:boolean,allIn:boolean){
  const n=state.night;
  if(!n)return {bullets:state.bullets,extra:{}};
  const play=state.pendingPlay!,actor=play.seat;
  const accuser=n.seats[challenger],author=n.seats[actor];
  const devilId=play.cards.find(c=>c.id===author.devilId)?.id;
  if(devilId)author.devilId=null;
  if(allIn)spendTalent(n,challenger);
  if(!truthful){
    const prize=bounty(author);
    accuser.chips+=prize;author.grudges[challenger]++;
    if(prize)accuser.notice='领取悬赏 '+prize+' 筹码';
    if(!n.journey||n.stage>=3)settleContract(accuser,'catch');
    if(n.event==='blood')author.chips=Math.max(0,author.chips-2);
    if(n.event==='debt'&&accuser.rival===actor){
      accuser.shields++;
      if(challenger===0)n.debtPaid=true;
    }
  }
  author.streak=0;
  const doubled=allIn||(n.event==='last'&&author.raised&&accuser.raised);
  const punished=truthful?accuser:author;
  const shielded=punished.shields>0;
  if(shielded)punished.shields--;
  return {
    bullets:shielded?0:Math.min(6,state.bullets*(doubled?2:1)),
    extra:{...(doubled?{doubled:true}:{}),...(shielded?{shielded:true}:{}),...(devilId?{devilId}:{})},
  };
}

/** 增量校验已保存的特殊牌桌。旧经典局无 night 字段，按原规则继续。 */
export function validNight(state:GameState){
  const n=state.night;
  if(n===undefined)return true;
  const size=state.players.length;
  /** 无符号、有限、安全整数。 */
  const count=(x:number)=>Number.isSafeInteger(x)&&x>=0;
  /** 所有座位索引必须指向同一张桌。 */
  const seat=(x:number)=>count(x)&&x<size;
  /** 保证奖励名和事件袋只能使用引擎认识的值。 */
  const list=(v:unknown,known:readonly string[])=>Array.isArray(v)&&v.every(s=>known.includes(s));
  if(!n||!['encounters','underground'].includes(n.mode)||!list(n.roles,roles)||n.roles.length!==size||
    !list(n.events,NIGHT_EVENTS)||!NIGHT_EVENTS.includes(n.event)||(n.forced!==undefined&&!NIGHT_EVENTS.includes(n.forced))||
    !list(n.perks,['shield','swap','discount','refresh','purse','clock'])||!list(n.curses,['heavy','rush','expensive'])||
    !count(n.turns)||!count(n.serial)||!count(n.stage)||n.stage<1||n.stage>7||
    typeof n.debtPaid!=='boolean'||typeof n.duelStarted!=='boolean'||typeof n.intimidate!=='boolean'||
    ![null,'confident','nervous'].includes(n.signal)||![null,'confident','nervous'].includes(n.mask)||
    !(n.pressure===null||seat(n.pressure))||n.reserve!==state.deck.length||
    (n.event==='twin'? !n.secondRank||!TABLE_RANKS.includes(n.secondRank)||n.secondRank===state.targetRank:n.secondRank!==null)||
    (n.lastTalent!==undefined&&(!n.lastTalent||!seat(n.lastTalent.seat)||n.lastTalent.seq!==n.serial))||
    !Array.isArray(n.seats)||n.seats.length!==size)return false;
  // 暗牌、未发牌、弃牌、手牌必须构成一副完整牌；公开牌只是副本，不重复统计。
  const cards=[...state.players.flatMap(p=>p.hand),...state.deck,...state.discard,...state.pendingPlay?.cards??[]];
  if(cards.length!==originalCards.size||new Set(cards.map(c=>c?.id)).size!==originalCards.size||
    cards.some(c=>!c||originalCards.get(c.id)?.rank!==c.rank||originalCards.get(c.id)?.suit!==c.suit))return false;
  if(n.mode==='encounters'&&(n.perks.length||n.curses.length||n.stage!==1))return false;
  if(new Set(n.events).size!==n.events.length||n.events.includes('last'))return false;
  // 仅接收属于该座位持有或刚打出的附魔；已结算的牌不再具有附魔资格。
  return n.seats.every((p,i)=>p&&[p.chips,p.talent,p.shields,p.freeSwaps,p.streak].every(count)&&seat(p.rival)&&
    typeof p.raised==='boolean'&&typeof p.done==='boolean'&&typeof p.peekWild==='boolean'&&
    typeof p.notice==='string'&&contracts.includes(p.contract)&&Array.isArray(p.grudges)&&
    p.grudges.length===size&&p.grudges.every(count)&&list(p.used,actions)&&new Set(p.used).size===p.used.length&&
    (p.devilId===null||state.players[i].hand.some(c=>c.id===p.devilId)||
      (state.pendingPlay?.seat===i&&state.pendingPlay.cards.some(c=>c.id===p.devilId)))&&
    (p.intel===null||typeof p.intel==='boolean')&&
    (p.peek===null?!p.peekWild:!!p.peek&&originalCards.get(p.peek.id)?.rank===p.peek.rank&&
      originalCards.get(p.peek.id)?.suit===p.peek.suit&&
      (state.pendingPlay?.cards??state.lastReveal?.cards??[]).some(c=>c.id===p.peek?.id)));
}
