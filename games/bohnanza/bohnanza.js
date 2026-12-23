import {attachCardUiPreset,paintCardUiPortrait} from '../../sdk/src/card-ui-presets.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import * as N from './bohnanza-network.js';
export function createBohnanzaRules(){
'use strict';
const BEANS=Object.freeze(Object.fromEntries([
 ['blue','파란콩',20,[4,6,8,10]],['chili','고추콩',18,[3,6,8,9]],['stink','악취콩',16,[3,5,7,8]],['green','초록콩',14,[3,5,6,7]],['soy','대두',12,[2,4,6,7]],['black','검은눈콩',10,[2,4,5,6]],['red','빨간콩',8,[2,3,4,5]],['garden','정원콩',6,[null,2,3,null]]
].map(([id,name,count,thresholds])=>[id,Object.freeze({id,name,count,thresholds:Object.freeze(thresholds)})])));
const CARDS=Object.freeze(Object.fromEntries(Object.values(BEANS).flatMap(b=>Array.from({length:b.count},(_,i)=>[`${b.id}-${i+1}`,b.id]))));
const clone=x=>JSON.parse(JSON.stringify(x));const must=(condition,msg)=>{if(!condition)throw Error(msg);};
function random(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function value(type,count){must(BEANS[type]&&Number.isInteger(count)&&count>=0,'잘못된 콩 수확량');return BEANS[type].thresholds.reduce((v,t,i)=>t!==null&&count>=t?i+1:v,0);}
function player(s,p){must(Number.isInteger(p)&&s.players[p],'잘못된 플레이어');return s.players[p];}
function log(s,message){s.log.push({turn:s.turn,message});}
function start({count=4,seed=Date.now(),starter=0,names=[]}={}){must([3,4,5].includes(count),'3~5인 기본판만 지원');must(Number.isInteger(starter)&&starter>=0&&starter<count,'잘못된 시작 플레이어');const s={version:1,rng:(Number(seed)>>>0)||1,starter,active:starter,turn:1,phase:'plant',planted:0,exhaustions:0,finalPending:false,deck:[],discard:[],market:[],offer:null,players:Array.from({length:count},(_,i)=>({name:String(names[i]||`P${i+1}`),hand:[],fields:Array.from({length:count===3?3:2},()=>[]),pending:[],coins:[]})),log:[],ranking:null};s.deck=shuffle(s,Object.keys(CARDS));for(let i=0;i<5;i++)for(let j=0;j<count;j++)s.players[(starter+j)%count].hand.push(s.deck.pop());log(s,'게임 시작');assertState(s);return s;}
function canHarvest(s,p,i){const f=s.players[p]?.fields;if(!f||!f[i]?.length||s.phase==='ended')return false;return f[i].length>1||!f.some(a=>a.length>1);}
function harvest(s,p,i,force=false){const pl=player(s,p);must(Number.isInteger(i)&&pl.fields[i]?.length,'빈 밭 또는 잘못된 밭');must(force||canHarvest(s,p,i),'한 장짜리 밭 보호 규칙');const cards=pl.fields[i],type=CARDS[cards[0]],v=value(type,cards.length);pl.coins.push(...cards.slice(0,v));s.discard.push(...cards.slice(v));pl.fields[i]=[];log(s,`${pl.name}: ${BEANS[type].name} ${cards.length}장 수확, +${v}골드`);}
function refill(s){if(!s.deck.length&&s.exhaustions<3&&s.discard.length){s.deck=shuffle(s,s.discard.splice(0));log(s,'버린 카드 재셔플');}}
function draw(s){refill(s);if(!s.deck.length||s.exhaustions>=3)return null;const card=s.deck.pop();if(!s.deck.length){s.exhaustions++;log(s,`덱 소진 ${s.exhaustions}/3`);if(s.exhaustions<3)refill(s);else s.finalPending=true;}return card;}
function beginTrade(s){s.phase='trade';for(let i=0;i<2;i++){const c=draw(s);if(c===null)break;s.market.push(c);}log(s,`공개 ${s.market.length}장, 거래 시작`);}
function nextTurn(s){s.active=(s.active+1)%s.players.length;s.turn++;s.phase='plant';s.planted=0;log(s,`${s.players[s.active].name} 턴`);if(!s.players[s.active].hand.length)beginTrade(s);}
function finish(s){for(let p=0;p<s.players.length;p++)for(let i=0;i<s.players[p].fields.length;i++)if(s.players[p].fields[i].length)harvest(s,p,i,true);s.phase='ended';s.offer=null;s.finalPending=false;s.ranking=s.players.map((p,i)=>({player:i,coins:p.coins.length,distance:(i-s.starter+s.players.length)%s.players.length})).sort((a,b)=>b.coins-a.coins||b.distance-a.distance);log(s,`${s.players[s.ranking[0].player].name} 승리`);}
function place(s,p,card,field){const f=player(s,p).fields;must(Number.isInteger(field)&&Array.isArray(f[field]),'잘못된 밭');must(!f[field].length||CARDS[f[field][0]]===CARDS[card],'다른 종류의 콩이 심겨 있음');f[field].push(card);log(s,`${s.players[p].name}: ${BEANS[CARDS[card]].name} → 밭 ${field+1}`);}
function tradable(s,p){return [...player(s,p).hand,...(p===s.active?s.market:[])];}
function checkOffer(s,o){must(o.from!==o.to&&(o.from===s.active||o.to===s.active),'현재 턴 플레이어만 거래 가능');must(Array.isArray(o.give)&&Array.isArray(o.want)&&o.give.length+o.want.length>0,'빈 거래 금지');for(const [p,cards] of [[o.from,o.give],[o.to,o.want]]){must(new Set(cards).size===cards.length,'중복 카드');must(cards.every(c=>tradable(s,p).includes(c)),'거래 불가능한 카드');}}
function removeTrade(s,p,card){const h=player(s,p).hand,i=h.indexOf(card);if(i>=0){h.splice(i,1);return;}must(p===s.active&&s.market.includes(card),'거래 카드 없음');s.market.splice(s.market.indexOf(card),1);}
function settlePlant(s){if(s.players.every(p=>!p.pending.length)){if(s.finalPending)finish(s);else s.phase='draw';}}
function apply(state,a){const s=clone(state);must(s.phase!=='ended','게임 종료');must(a&&typeof a==='object','행동 필요');const p=a.player,pl=player(s,p);switch(a.type){
 case 'harvest':harvest(s,p,a.field);break;
 case 'plantHand':must(s.phase==='plant'&&p===s.active&&s.planted<2&&pl.hand.length,'손패 재배 불가');must(a.card===pl.hand[0],'맨 앞 카드만 재배 가능');place(s,p,a.card,a.field);pl.hand.shift();s.planted++;if(s.planted===2||!pl.hand.length)beginTrade(s);break;
 case 'endPlant':must(s.phase==='plant'&&p===s.active&&(s.planted>=1||!pl.hand.length),'첫 카드 의무 재배');beginTrade(s);break;
 case 'propose':must(s.phase==='trade'&&!s.offer,'거래 제안 불가');{const o={from:p,to:a.to,give:a.give,want:a.want};checkOffer(s,o);s.offer=clone(o);log(s,`${pl.name} → ${player(s,a.to).name}: 거래 제안`);}break;
 case 'accept':must(s.phase==='trade'&&s.offer?.to===p,'받는 사람만 수락 가능');{const o=s.offer;checkOffer(s,o);o.give.forEach(c=>removeTrade(s,o.from,c));o.want.forEach(c=>removeTrade(s,o.to,c));s.players[o.to].pending.push(...o.give);s.players[o.from].pending.push(...o.want);s.offer=null;log(s,'거래 성립');}break;
 case 'reject':must(s.phase==='trade'&&s.offer?.to===p,'받는 사람만 거절 가능');s.offer=null;log(s,'거래 거절');break;
 case 'cancel':must(s.phase==='trade'&&s.offer?.from===p,'제안자만 취소 가능');s.offer=null;log(s,'거래 취소');break;
 case 'endTrade':must(s.phase==='trade'&&p===s.active&&!s.offer,'현재 거래를 먼저 해결');pl.pending.push(...s.market.splice(0));s.phase='pending';settlePlant(s);break;
 case 'plantPending':must(s.phase==='pending'&&pl.pending.includes(a.card),'재배 대기 카드 없음');place(s,p,a.card,a.field);pl.pending.splice(pl.pending.indexOf(a.card),1);settlePlant(s);break;
 case 'draw':must(s.phase==='draw'&&p===s.active,'보충 단계 아님');for(let i=0;i<3;i++){const c=draw(s);if(c===null)break;pl.hand.push(c);if(s.finalPending)break;}if(s.finalPending)finish(s);else nextTurn(s);break;
 default:throw Error('지원하지 않는 행동');}
 assertState(s);return s;}
function legalFields(s,p,card){if(!CARDS[card])return [];return player(s,p).fields.flatMap((f,i)=>!f.length||CARDS[f[0]]===CARDS[card]?[i]:[]);}
function assertState(s){must([3,4,5].includes(s.players.length),'인원 오류');must(['plant','trade','pending','draw','ended'].includes(s.phase),'단계 오류');const all=[...s.deck,...s.discard,...s.market];for(const p of s.players){must(p.fields.length===(s.players.length===3?3:2),'밭 수 오류');all.push(...p.hand,...p.pending,...p.coins);for(const f of p.fields){must(f.every(c=>CARDS[c]===CARDS[f[0]]),'혼합 밭');all.push(...f);}}must(all.length===104&&new Set(all).size===104&&all.every(c=>Object.hasOwn(CARDS,c)),'카드 보존 오류');must(s.exhaustions>=0&&s.exhaustions<=3,'덱 소진 오류');must(s.market.length<=2&&(s.phase==='trade'||!s.market.length),'공개 카드 오류');must(!s.offer||s.phase==='trade','거래 상태 오류');if(s.offer)checkOffer(s,s.offer);if(['plant','draw','ended'].includes(s.phase))must(s.players.every(p=>!p.pending.length),'대기 카드 미처리');if(s.phase==='ended')must(s.exhaustions===3&&s.ranking&&s.players.every(p=>p.fields.every(f=>!f.length)),'종료 오류');return true;}
function view(s,p){player(s,p);const v=clone(s);delete v.rng;delete v.deck;delete v.discard;v.deckCount=s.deck.length;v.discardCount=s.discard.length;v.players.forEach((pl,i)=>{pl.handCount=pl.hand.length;pl.coinCount=pl.coins.length;delete pl.coins;if(i!==p)delete pl.hand;});if(v.offer&&![v.offer.from,v.offer.to].includes(p))v.offer={from:v.offer.from,to:v.offer.to,give:v.offer.give.map(c=>CARDS[c]),want:v.offer.want.map(c=>CARDS[c])};return v;}
return Object.freeze({BEANS,CARDS,start,apply,value,canHarvest,legalFields,tradable,assertState,view});
}
export function createBohnanzaRuntime(runtime={}){
/* Bohnanza base game, 3–5 players. Pure state transition; no AI/UI dependencies. */
const Bohnanza=runtime.Bohnanza=createBohnanzaRules();
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine'));
  else root.BeanNegotiator = factory(root.Bohnanza);
})(runtime, function (B) {
  'use strict';
  const types = Object.keys(B.BEANS);
  const kind = card => B.CARDS[card];
  const beans = cards => cards.map(kind);
  const count = (items, k) => items.filter(x => x === k).length;
  const field = (k, n) => ({ k, n });
  const plots = player => player.fields.map(f => field(kind(f[0]), f.length));
  const cash = (k, n) => n ? B.value(k, n) : 0;
  const progress = (v) => v.finalPending ? 1 : v.exhaustions === 2 ? Math.max(0.55, 1 - v.deckCount / 100) : v.exhaustions * 0.22;
  function terms(v, p) {
    const visible = new Set([...v.market, ...v.players[p].hand]);
    for (const pl of v.players) for (const c of [...pl.pending, ...pl.fields.flat()]) visible.add(c);
    const left = Object.fromEntries(types.map(k => [k, B.BEANS[k].count]));
    for (const c of visible) left[kind(c)]--;
    const bank = {}, discard = {};
    const byName = Object.fromEntries(types.map(k=>[B.BEANS[k].name,k]));
    for (const entry of v.log) {
      if (entry.message === '버린 카드 재셔플') { for (const k of types) discard[k]=0; continue; }
      const m = entry.message.match(/: (\S+) (\d+)장 수확, \+(\d+)골드$/);
      if (!m || !byName[m[1]]) continue;
      const k=byName[m[1]];
      bank[k]=(bank[k]||0)+Number(m[3]);
      discard[k]=(discard[k]||0)+Number(m[2])-Number(m[3]);
    }
    for(const k of types) left[k]=Math.max(0,left[k]-(bank[k]||0)-(discard[k]||0));
    const late = progress(v), n = v.players.length;
    const worth = {};
    for (const k of types) {
      const steps = B.BEANS[k].thresholds;
      worth[k] = Array.from({length: B.BEANS[k].count + 1}, (_, size) => {
        if (!size) return 0;
        const now = cash(k, size), i = steps.findIndex(x => x !== null && x > size);
        if (i < 0) return now;
        const gap = steps[i] - size;
        const chance = Math.min(1, (left[k] + 1) / (gap * n));
        return now + (i + 1 - now) * (1 - late) * (0.35 + 0.52 * chance) / gap;
      });
    }
    return {left, unknown:Object.values(left).reduce((a,b)=>a+b,0), late, n, worth};
  }
  function place(board, k, ctx, future) {
    let i = board.findIndex(f => f.k === k);
    if (i < 0) i = board.findIndex(f => !f.n);
    let cost = 0, harvest = null;
    if (i < 0) {
      let best = Infinity;
      const protectedSingles = board.some(f => f.n > 1);
      board.forEach((f, j) => {
        if (protectedSingles && f.n === 1) return;
        const loss = ctx.worth[f.k][f.n] - cash(f.k, f.n)
          + (future.includes(f.k) ? 0.48 * (1 - ctx.late) : 0);
        if (loss < best) { best = loss; i = j; }
      });
      const f = board[i];
      cost = ctx.worth[f.k][f.n] - cash(f.k, f.n);
      harvest = i;
    }
    const old = board[i].k === k ? board[i].n : 0;
    const gain = ctx.worth[k][old + 1] - ctx.worth[k][old] - cost;
    board[i] = field(k, old + 1);
    return {field:i, harvest, gain};
  }
  // Cash changes and field potential are measured on the same scale.
  function project(board, obligations, hand, ctx) {
    const sim = board.slice(), todo = obligations.slice();
    let value = 0;
    while (todo.length) {
      let i = todo.findIndex(k => sim.some(f => f.k === k));
      if (i < 0) {
        let best = -Infinity;
        todo.forEach((k,j) => {
          const strength = count(todo,k) + (hand[0] === k ? 0.7 : 0);
          if (strength > best) {best = strength; i = j;}
        });
      }
      const k = todo.splice(i,1)[0];
      value += place(sim,k,ctx,todo.concat(hand.slice(0,3))).gain;
    }
    const weights = [0.84,0.54,0.31];
    for (let i=0; i<Math.min(weights.length,hand.length); i++) {
      value += (1-ctx.late) * weights[i] * place(sim,hand[i],ctx,hand.slice(i+1,i+4)).gain;
    }
    return value;
  }
  function valuation(v,p,ctx,privateHand) {
    const player = v.players[p], board = plots(player);
    const pending = beans(player.pending);
    const market = v.active === p ? v.market : [];
    const hand = privateHand ? player.hand : [];
    const base = project(board,pending.concat(beans(market)),beans(hand),ctx);
    return function(give, receive) {
      const outgoing = new Set(give);
      const obligations = pending.concat(beans(market.filter(c=>!outgoing.has(c))), receive);
      const rest = beans(hand.filter(c=>!outgoing.has(c)));
      let delta = project(board,obligations,rest,ctx) - base;
      for (const c of give) {
        if (market.includes(c)) continue;
        const k = kind(c) || c;
        const fits = board.some(f=>f.k===k);
        // Held cards retain bargaining value even beyond the three-card forecast.
        delta -= (1-ctx.late) * ((fits ? 0.22 : 0.07) + 0.12 / (1+ctx.left[k]/ctx.n));
      }
      return delta;
    };
  }
  function standing(pl) {
    return pl.coinCount + pl.fields.reduce((sum,f)=>sum+(f.length?cash(kind(f[0]),f.length):0),0);
  }
  function pressure(v,p,q,ctx) {
    const scores=v.players.map(standing);
    const isLeader=scores[q] >= Math.max(...scores) && scores[q] > scores[p];
    return 0.10 + 0.035*(ctx.n-3) + (isLeader ? 0.60 * ctx.late : 0);
  }
  function competingBuyers(v,p,q) {
    const premiums={};
    // Only the active farmer can take the same cards to a third player.
    for(const k of types){
      const buyers=p!==v.active ? 0 : v.players.filter((pl,i)=>i!==p && i!==q && pl.fields.some(f=>{
        if(!f.length || kind(f[0])!==k)return false;
        return cash(k,f.length+1)>cash(k,f.length);
      })).length;
      premiums[k]=0.12*Math.min(2,buyers);
    }
    return cards=>cards.reduce((cost,c)=>cost+premiums[kind(c)],0);
  }
  function judge(v,p) {
    const o=v.offer, q=o.from, ctx=terms(v,p);
    const own=valuation(v,p,ctx,true)(o.want,beans(o.give));
    const theirs=valuation(v,q,ctx,false)(o.give,beans(o.want));
    const net=own-pressure(v,p,q,ctx)*Math.max(0,theirs)-competingBuyers(v,p,q)(o.want);
    return {accept:net>0.015,own,theirs,net};
  }
  function pairs(items) {
    return items.flatMap((a,i)=>items.slice(i+1).map(b=>[a,b]));
  }
  const sameBag=(a,b)=>a.length===b.length && [...a].sort().join('|')===[...b].sort().join('|');
  function chances(request, market, revealed, ctx, handCount) {
    const known=beans([...new Set([...market,...revealed])]);
    const hiddenKnown = revealed.filter(c=>!market.includes(c));
    const used = {};
    for(const c of hiddenKnown) used[kind(c)] = (used[kind(c)]||0)+1;
    let chance=1, unknown=ctx.unknown-hiddenKnown.length, tries=handCount-hiddenKnown.length;
    for (const k of request) {
      const i=known.indexOf(k);
      if(i>=0){known.splice(i,1);continue;}
      const available=ctx.left[k]-(used[k]||0);
      if(tries<=0 || available<=0 || unknown<=0) return 0;
      let miss=1;
      for(let j=0;j<Math.min(tries,unknown);j++) miss*=Math.max(0,1-available/(unknown-j));
      chance*=1-miss; tries--; unknown--; used[k]=(used[k]||0)+1;
    }
    return chance;
  }
  function candidate(v,p,q,prior=null) {
    const ctx=terms(v,p), me=v.players[p], other=v.players[q];
    const own=valuation(v,p,ctx,true), theirs=valuation(v,q,ctx,false);
    const myMarket=p===v.active?v.market:[], theirMarket=q===v.active?v.market:[];
    const known=prior ? prior.give : [];
    const available=[...myMarket,...me.hand];
    // Equivalent copies in the same zone keep the earliest position for queue relief.
    const groups=new Map();
    for(const card of available){
      const key=(myMarket.includes(card)?'m':'h')+kind(card);
      if(!groups.has(key)) groups.set(key,[]);
      if(groups.get(key).length<2) groups.get(key).push(card);
    }
    const unique=[...groups.values()].map(g=>g[0]);
    const giveSets=[[],...unique.map(c=>[c]),...pairs(unique),
      ...[...groups.values()].filter(g=>g.length===2)];
    const targetTypes=[...new Set([...beans(me.fields.flat()),...beans(me.pending),...beans(me.hand.slice(0,3)),...beans(theirMarket),...beans(known)])];
    if(!targetTypes.length) return null;
    const asks=[[],...targetTypes.map(k=>[k]),...targetTypes.map(k=>[k,k]),...pairs(targetTypes)];
    const asksMeta=asks.map(ask=>{
      const matched=[], pool=[...new Set([...theirMarket,...known])];
      for(const k of ask){
        const i=pool.findIndex(c=>kind(c)===k);
        matched.push(i<0?k:pool.splice(i,1)[0]);
      }
      return {ask,matched,prob:chances(ask,theirMarket,known,ctx,other.handCount)};
    });
    const risk=pressure(v,p,q,ctx), outside=competingBuyers(v,p,q);
    let best=null;
    for(const give of giveSets) {
      const gifts=beans(give), alternative=outside(give);
      for(const {ask,matched,prob} of asksMeta) {
        if(!prob || (!give.length && (!prior || !ask.length)) || ask.some(k=>gifts.includes(k)))continue;
        if(prior) {
          if(sameBag(gifts,beans(prior.want)) && sameBag(ask,beans(prior.give)))continue;
          if(!ask.some(k=>beans(prior.give).includes(k)) && !gifts.some(k=>beans(prior.want).includes(k)))continue;
        }
        const self=own(give,ask);
        if(self<=0.03)continue;
        const ally=theirs(matched,gifts), net=self-risk*Math.max(0,ally)-alternative;
        if(net<=0.025 || ally < -0.35) continue;
        const likelihood=Math.max(0.08,Math.min(1,0.42+0.56*ally));
        const friction=(0.022+0.012*(ctx.n-3))*(give.length+ask.length);
        const score=prob*likelihood*(net+0.14*Math.min(self,ally))-friction;
        if(score>0 && (!best || score>best.score))best={from:p,to:q,give,request:ask,score};
      }
    }
    return best;
  }
  function action(v,p,card,type) {
    const pl=v.players[p],ctx=terms(v,p),hand=type==='plantHand'?pl.hand.slice(1):pl.hand;
    const plan=place(plots(pl),kind(card),ctx,beans([...pl.pending.filter(c=>c!==card),...hand.slice(0,3)]));
    if(plan.harvest!==null)return {type:'harvest',player:p,field:plan.harvest};
    return {type,player:p,field:plan.field,card};
  }
  function plantAction(v,p) {
    const hand=v.players[p].hand,card=hand[0];
    if(!card)return {type:'endPlant',player:p};
    if(v.planted){
      const board=plots(v.players[p]),ctx=terms(v,p);
      const waiting=project(board,[],beans(hand),ctx);
      const now=project(board,[kind(card)],beans(hand.slice(1)),ctx);
      if(now<=waiting+0.055)return {type:'endPlant',player:p};
    }
    return action(v,p,card,'plantHand');
  }
  function pendingAction(v,p){
    const pl=v.players[p], ks=beans(pl.pending);
    const priority=c=>(pl.fields.some(f=>kind(f[0])===kind(c))?100:0)+count(ks,kind(c))+(kind(pl.hand[0])===kind(c)?0.7:0);
    const card=pl.pending.reduce((a,b)=>priority(b)>priority(a)?b:a);
    return action(v,p,card,'plantPending');
  }
  // The broker alone resolves an asked-for type. Prefer a public card to a hidden copy.
  function resolve(s,intent,preferred=[]) {
    const pool=[...new Set([...preferred,...(intent.to===s.active?s.market:[]),...s.players[intent.to].hand])];
    const want=[];
    for(const k of intent.request){
      const i=pool.findIndex(c=>kind(c)===k);
      if(i<0)return null;
      want.push(pool.splice(i,1)[0]);
    }
    return {type:'propose',player:intent.from,to:intent.to,give:intent.give,want};
  }
  return {candidate,judge,resolve,plantAction,pendingAction};
});

;const BeanNegotiator=runtime.BeanNegotiator;
runtime.BeanRoster = [{"id":"rapi","name":"라피","traits":{"skill":8,"aggression":4,"risk":2,"patience":9,"bluff":2,"targetMode":"none"},"relations":[],"color":"#c0392b","initial":"라","win":["임무 완료입니다. 수고하셨습니다.","결과는 제가 앞섰습니다."],"lose":["...졌습니다. 다음엔 더 정확하게 하겠습니다.","패배를 인정합니다. 재정비하죠."]},{"id":"edel","name":"에델가르트","traits":{"skill":9,"aggression":8,"risk":6,"patience":5,"bluff":7,"targetMode":"leader"},"relations":[{"id":"yuno","type":"rival"}],"color":"#6c3fb0","initial":"에","win":["당연한 결과입니다. 하지만 좋은 승부였어요.","이번 판은 제 승리군요."],"lose":["인정하겠습니다. 단, 재대결은 제가 신청하죠.","오늘은 졌지만, 다음은 다를 겁니다."]},{"id":"yuno","name":"가사이 유노","traits":{"skill":6,"aggression":9,"risk":9,"patience":3,"bluff":5,"targetMode":"human"},"relations":[{"id":"edel","type":"rival"},{"id":"yukiteru","type":"ally","strength":3}],"color":"#e84a8a","initial":"유","win":["이겼다! 역시 우리는 운명이야♡","내가 이길 줄 알았지?"],"lose":["...한 판 더. 이번엔 진짜로.","졌어... 한 번만 더 해줘."]},{"id":"yukiteru","name":"아마노 유키테루","traits":{"skill":4,"aggression":2,"risk":3,"patience":5,"bluff":2,"targetMode":"none"},"relations":[{"id":"yuno","type":"friend"}],"color":"#4c78b0","initial":"키","win":["이, 이겼어? 내가? ...믿기지가 않네.","다행이다... 나도 가끔은 해내는구나."],"lose":["역시 졌네... 괜찮아, 익숙하니까.","으... 다음엔 좀 더 잘해 볼게."]},{"id":"scarlet","name":"홍련","traits":{"skill":7,"aggression":5,"risk":7,"patience":6,"bluff":5,"targetMode":"none"},"relations":[],"color":"#8e1b2a","initial":"홍","win":["승전을 축하하며 한 잔 하겠소.","이 검에 걸맞은 승리였소."],"lose":["졌구려. 술맛이 쓰오.","한 수 배웠소. 다음엔 다를 것이오."]},{"id":"frieren","name":"프리렌","traits":{"skill":9,"aggression":3,"risk":4,"patience":10,"bluff":4,"targetMode":"none"},"relations":[{"id":"fern","type":"ally","strength":1},{"id":"stark","type":"ally","strength":1}],"color":"#9bcfc0","initial":"프","win":["이겼네. 힘멜이 봤으면 뭐라고 했을까.","음, 기분 나쁘지 않네."],"lose":["졌네. ...기억해 둘게.","분한 건 아니야. 아마도."]},{"id":"fern","name":"페른","traits":{"skill":8,"aggression":4,"risk":3,"patience":7,"bluff":3,"targetMode":"none"},"relations":[{"id":"frieren","type":"ally","strength":1},{"id":"stark","type":"ally","strength":1}],"color":"#7a5cae","initial":"페","win":["이겼습니다. 당연한 결과입니다.","수고하셨습니다."],"lose":["졌습니다. ...조금 분하네요.","다음엔 더 빠르게 하겠습니다."]},{"id":"stark","name":"슈타르크","traits":{"skill":4,"aggression":3,"risk":5,"patience":4,"bluff":1,"targetMode":"none"},"relations":[{"id":"frieren","type":"ally","strength":1},{"id":"fern","type":"ally","strength":1}],"color":"#c2562b","initial":"슈","win":["이, 이겼어?! 스승님이 보면 뭐라고 하실까.","해냈다! 햄버그 스테이크로 기념해야지!"],"lose":["졌다... 그래도 끝까지 했으니까 됐지?","으으, 다음엔 도망 안 칠게."]},{"id":"levi","name":"리바이 아커만","traits":{"skill":10,"aggression":7,"risk":4,"patience":6,"bluff":3,"targetMode":"none"},"relations":[{"id":"erwin","type":"ally","strength":2},{"id":"eren","type":"ally","strength":1},{"id":"mikasa","type":"friend"}],"color":"#7c8f99","initial":"리","win":["당연한 결과다. 정리는 끝났다.","이겼군. 이제 차나 마시고 싶다."],"lose":["쳇... 분하지만 인정하지.","다음엔 깨끗하게 이겨 주지."]},{"id":"eren","name":"에렌 예거","traits":{"skill":5,"aggression":8,"risk":9,"patience":2,"bluff":2,"targetMode":"none"},"relations":[{"id":"mikasa","type":"friend"},{"id":"levi","type":"friend"}],"color":"#2e8b6e","initial":"렌","win":["이겼다! 이게 자유야!","해냈어! 전부 내 힘으로!"],"lose":["젠장... 다음엔 반드시 이긴다.","분하다... 한 번만 더!"]},{"id":"mikasa","name":"미카사 아커만","traits":{"skill":8,"aggression":5,"risk":3,"patience":7,"bluff":3,"targetMode":"none"},"relations":[{"id":"eren","type":"ally","strength":3},{"id":"levi","type":"friend"}],"color":"#3d4252","initial":"미","win":["이겼어요. ...다행이에요.","이 정도는 해야죠."],"lose":["졌어요. 다음엔 지지 않아요.","...분하네요."]},{"id":"erwin","name":"엘빈 스미스","traits":{"skill":10,"aggression":4,"risk":9,"patience":6,"bluff":8,"targetMode":"none"},"relations":[{"id":"levi","type":"ally","strength":1}],"color":"#d8a31a","initial":"엘","win":["승리다. 모두 수고했네.","도박은 이긴 쪽의 것이지."],"lose":["졌군. 이 패배에서 배울 것이 있다.","다음엔 더 크게 걸겠네."]},{"id":"shinchan","name":"짱구","traits":{"skill":2,"aggression":6,"risk":9,"patience":1,"bluff":4,"targetMode":"none"},"relations":[],"color":"#e0462f","initial":"짱","win":["이겼다! 엉덩이 춤 출 시간~","액션가면처럼 멋지게 승리!"],"lose":["졌지만 괜찮아~ 초코비 먹으면 돼.","엄마한테는 비밀이야..."]},{"id":"chiikawa","name":"치이카와","traits":{"skill":2,"aggression":1,"risk":2,"patience":6,"bluff":0,"targetMode":"none"},"relations":[{"id":"hachiware","type":"ally","strength":1},{"id":"usagi","type":"friend"}],"color":"#f3b8c6","initial":"치","win":["와아아...! 이겼다...!","(기뻐서 폴짝폴짝)"],"lose":["으아아앙...","...(눈물 그렁그렁)"]},{"id":"hachiware","name":"하치와레","traits":{"skill":3,"aggression":3,"risk":6,"patience":4,"bluff":2,"targetMode":"none"},"relations":[{"id":"chiikawa","type":"ally","strength":1},{"id":"usagi","type":"friend"}],"color":"#7fa4d6","initial":"하","win":["이겼다~! 오늘은 맛있는 거 먹자!","다들 수고했어! 진짜 재밌었다~"],"lose":["졌지만 재밌었으니까 됐어!","다음엔 더 잘할 수 있을 거야~"]},{"id":"usagi","name":"우사기","traits":{"skill":3,"aggression":8,"risk":10,"patience":0,"bluff":5,"targetMode":"random"},"relations":[{"id":"chiikawa","type":"friend"},{"id":"hachiware","type":"friend"}],"color":"#f2d36b","initial":"우","win":["야하~~~!!","(신나서 빙글빙글) 우라!"],"lose":["하아...?","뿌르르... (털썩)"]},{"id":"yunseo","name":"윤서","traits":{"skill":1,"aggression":5,"risk":5,"patience":5,"bluff":0,"targetMode":"none","random":true},"relations":[],"color":"#f59ac1","initial":"윤","win":["내가 이겼지? 내가 일등!","야호! 나 최고!"],"lose":["나 그만할래...","이건 연습이었어! 다시 해!"]},{"id":"hitori","name":"고토 히토리","traits":{"skill":6,"aggression":1,"risk":2,"patience":8,"bluff":1,"targetMode":"none"},"relations":[{"id":"ryo","type":"friend"},{"id":"kita","type":"friend"}],"color":"#e88eaf","initial":"봇","win":["제가요...? 정말요?","으으, 기쁜데 뭐라고 해야 할지..."],"lose":["역시... 그래도 끝까지 했으니까요.","다음에는 혼자 좀 더 연습해 올게요."]},{"id":"ryo","name":"야마다 료","traits":{"skill":7,"aggression":5,"risk":6,"patience":7,"bluff":7,"targetMode":"none"},"relations":[{"id":"hitori","type":"friend"},{"id":"kita","type":"friend"}],"color":"#416dba","initial":"료","win":["이겼네. 상품으로 베이스는 안 줘?","나쁘지 않은 연주였어."],"lose":["졌네. 그래도 지루하진 않았어.","실험은 실패. 다음 판에서 다시."]},{"id":"kita","name":"키타 이쿠요","traits":{"skill":5,"aggression":4,"risk":5,"patience":5,"bluff":3,"targetMode":"none"},"relations":[{"id":"hitori","type":"friend"},{"id":"ryo","type":"ally","strength":1}],"color":"#e45c53","initial":"키","win":["해냈어요! 다들 정말 수고 많았어요!","와아, 제가 이겼어요! 정말 재밌었어요!"],"lose":["아쉽지만 즐거웠어요! 또 해요!","다음에는 더 잘할 수 있게 연습할게요!"]}];
if(typeof module!=='undefined')module.exports=BeanRoster;

;const BeanRoster=runtime.BeanRoster;
'use strict';
// Existing host may supply parsed character cards and seated bots. Permanent IDs are the join key.
function archiveSeats(context,defaults){
 const supplied=new Map((context?.characters||[]).map(c=>[c.id,c]));
 return defaults.map(base=>{
  const card=supplied.get(base.id);if(!card)return base;
  const source={...card.traits,...card.gameTweaks?.bohnanza?.traits},traits={...base.traits};
  for(const k of ['skill','aggression','risk','patience','bluff']){
    if(Number.isFinite(source[k]))traits[k]=Math.max(0,Math.min(10,source[k]));
  }
  if(['none','random','leader','human'].includes(source.targetMode))traits.targetMode=source.targetMode;
  if(typeof source.random==='boolean')traits.random=source.random;
  return {...base,traits,relations:Array.isArray(card.relations)?card.relations:base.relations};
 });
}
runtime.boardsBohnanzaCast=archiveSeats;
if(typeof module!=='undefined'&&module.exports)module.exports=archiveSeats;

;const boardsBohnanzaCast=runtime.boardsBohnanzaCast;
(function(){
'use strict';
const key=a=>a.slice().sort().join(','), counts=a=>a.reduce((r,k)=>(r[k]=(r[k]||0)+1,r),{});
const repeats=(asked,missing)=>Object.entries(missing).every(([k,n])=>(asked[k]||0)>=n);
class Memory {
  constructor(seats){
    this.people=Array.from({length:seats},()=>({known:new Set(),missing:[],wants:{},sells:{},doubt:{},prices:{},deals:0,no:0}));
    this.closed=new Set();this.history=[];this.turn=0;
  }
  begin(turn){
    if(turn===this.turn)return;
    this.turn=turn;this.closed.clear();
    for(const p of this.people)for(const bag of [p.wants,p.sells,p.doubt])for(const k in bag)bag[k]*=0.78;
  }
  signature(q,g,a){return q+'/'+key(g)+'>'+key(a);}
  blocked(q,g,a){return this.closed.has(this.signature(q,g,a))||this.impossible(q,a);}
  impossible(q,a){const bag=counts(a);return this.people[q].missing.some(m=>repeats(bag,m));}
  note(e,seat,B){
    this.history.push(e);if(this.history.length>120)this.history.shift();
    const kinds=cs=>cs.map(c=>B.CARDS[c]);
    if(e.type==='miss'){
      const peer=this.people[e.to],bag=counts(e.ask);
      peer.missing.push(bag);
      if(Object.keys(bag).length===1)peer.doubt[e.ask[0]]=1/e.ask.length;
      return;
    }
    if(e.type==='market'){
      const more=e.market.map(c=>B.CARDS[c]);
      this.people[e.p].missing=this.people[e.p].missing.filter(m=>!more.some(k=>m[k]));return;
    }
    if(e.type==='draw'){
      this.people[e.p].missing=[];for(const k in this.people[e.p].doubt)this.people[e.p].doubt[k]*=.45;return;
    }
    if(e.type==='change'){
      for(const p of this.people)p.known.delete(e.card);
      const peer=this.people[e.p],k=B.CARDS[e.card];peer.sells[k]=(peer.sells[k]||0)*.45;
      return;
    }
    if(e.type==='propose'||e.type==='bid'){
      const who=this.people[e.from];
      for(const c of e.handGive){who.known.add(c);who.doubt[B.CARDS[c]]=0;}
      for(const k of kinds(e.give))who.sells[k]=Math.min(3,(who.sells[k]||0)+0.55);
      for(const k of e.ask)who.wants[k]=Math.min(3,(who.wants[k]||0)+0.7);
      return;
    }
    if(e.type==='reject'||e.type==='accept'){
      const mine=seat===e.from,q=mine?e.to:e.from;
      if(seat===e.from||seat===e.to){
        const who=this.people[q];who[e.type==='accept'?'deals':'no']++;
        if(e.type==='accept'){
          const supply=mine?kinds(e.give):e.ask, demand=mine?e.ask:kinds(e.give);
          if(supply.length&&demand.length)who.prices[[...new Set(supply)].sort()+'/'+[...new Set(demand)].sort()]={rate:demand.length/supply.length,turn:e.turn};
        }
        this.closed.add(this.signature(q,mine?kinds(e.give):e.ask,mine?e.ask:kinds(e.give)));
      }
    }
  }
  changedContext(){this.closed.clear();}
}
runtime.BeanMemory=Memory;if(typeof module!=='undefined')module.exports=Memory;
})();

;const BeanMemory=runtime.BeanMemory;
(function(){
'use strict';
const neutral={id:'neutral',name:'협상가',traits:{aggression:5,risk:5,patience:5,bluff:4,skill:7,targetMode:'none'},relations:[]};
function style(card=neutral,other=neutral,memory,n,remaining,depth){
  const t=card.traits,r=card.relations?.find(x=>x.id===other.id);
  const trust=Math.tanh((memory.deals-.32*memory.no)/4);
  const affinity=r?.type==='ally'?.06*(r.strength||1):r?.type==='friend'?.05:r?.type==='rival'?-.1:0;
  const rapport=affinity+trust*(n===3?.16:.06)*(11-t.bluff)/10;
  return {t,rapport,leader:(t.targetMode==='leader'?.28:0)+(n===5?.14:0),
    floor:.02+.017*t.aggression-.014*t.risk-rapport-(remaining<=1?.08:0)-depth*.035,
    supplier:.009*(11-t.aggression)+rapport, horizon:t.skill>=7?5:t.skill>=4?3:2,
    counterLimit:Math.min(n===3?4:3,1+Math.floor((t.patience+t.aggression+(n===3?3:0))/6)),
    urgency:remaining<=1,depth, n};
}
runtime.BeanPersonality={style,neutral};if(typeof module!=='undefined')module.exports=BeanPersonality;
})();

;const BeanPersonality=runtime.BeanPersonality;
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine'));
  else root.BeanStrategy = factory(root.Bohnanza);
})(runtime, function (B) {
  'use strict';
  const types = Object.keys(B.BEANS);
  const kind = card => B.CARDS[card];
  const beans = cards => cards.map(kind);
  const count = (items, k) => items.filter(x => x === k).length;
  const field = (k, n) => ({ k, n });
  const plots = player => player.fields.map(f => field(kind(f[0]), f.length));
  const cash = (k, n) => n ? B.value(k, n) : 0;
  const progress = (v) => v.finalPending ? 1 : v.exhaustions === 2 ? Math.max(0.55, 1 - v.deckCount / 100) : v.exhaustions * 0.22;
  function terms(v, p) {
    if(v.analysis)return v.analysis;
    const visible = new Set([...v.market, ...v.players[p].hand]);
    for (const pl of v.players) for (const c of [...pl.pending, ...pl.fields.flat()]) visible.add(c);
    const left = Object.fromEntries(types.map(k => [k, B.BEANS[k].count]));
    for (const c of visible) left[kind(c)]--;
    const bank = {}, discard = {};
    const byName = Object.fromEntries(types.map(k=>[B.BEANS[k].name,k]));
    for (const entry of v.log) {
      if (entry.message === '버린 카드 재셔플') { for (const k of types) discard[k]=0; continue; }
      const m = entry.message.match(/: (\S+) (\d+)장 수확, \+(\d+)골드$/);
      if (!m || !byName[m[1]]) continue;
      const k=byName[m[1]];
      bank[k]=(bank[k]||0)+Number(m[3]);
      discard[k]=(discard[k]||0)+Number(m[2])-Number(m[3]);
    }
    for(const k of types) left[k]=Math.max(0,left[k]-(bank[k]||0)-(discard[k]||0));
    const late = progress(v), n = v.players.length;
    const worth = {};
    for (const k of types) {
      const steps = B.BEANS[k].thresholds;
      worth[k] = Array.from({length: B.BEANS[k].count + 1}, (_, size) => {
        if (!size) return 0;
        const now = cash(k, size), i = steps.findIndex(x => x !== null && x > size);
        if (i < 0) return now;
        const gap = steps[i] - size;
        const chance = Math.min(1, (left[k] + 1) / (gap * n));
        return now + (i + 1 - now) * (1 - late) * (0.35 + 0.52 * chance) / gap;
      });
    }
    return v.analysis={left, unknown:Object.values(left).reduce((a,b)=>a+b,0), late, n, worth};
  }
  function place(board, k, ctx, future) {
    let i = board.findIndex(f => f.k === k);
    if (i < 0) i = board.findIndex(f => !f.n);
    let cost = 0, harvest = null;
    if (i < 0) {
      let best = Infinity;
      const protectedSingles = board.some(f => f.n > 1);
      board.forEach((f, j) => {
        if (protectedSingles && f.n === 1) return;
        const loss = ctx.worth[f.k][f.n] - cash(f.k, f.n) + (!cash(f.k,f.n)?0.25+0.09*f.n:0)
          + (future.includes(f.k) ? 0.48 * (1 - ctx.late) : 0);
        if (loss < best) { best = loss; i = j; }
      });
      const f = board[i];
      cost = ctx.worth[f.k][f.n] - cash(f.k, f.n) + (!cash(f.k,f.n) ? 0.25 + 0.09*f.n : 0);
      harvest = i;
    }
    const old = board[i].k === k ? board[i].n : 0;
    const gain = ctx.worth[k][old + 1] - ctx.worth[k][old] - cost;
    board[i] = field(k, old + 1);
    return {field:i, harvest, gain};
  }
  // Cash changes and field potential are measured on the same scale.
  function project(board, obligations, hand, ctx) {
    const sim = board.slice(), todo = obligations.slice();
    let value = 0;
    while (todo.length) {
      let i = todo.findIndex(k => sim.some(f => f.k === k));
      if (i < 0) {
        let best = -Infinity;
        todo.forEach((k,j) => {
          const strength = count(todo,k) + (hand[0] === k ? 0.7 : 0);
          if (strength > best) {best = strength; i = j;}
        });
      }
      const k = todo.splice(i,1)[0];
      value += place(sim,k,ctx,todo.concat(hand.slice(0,3))).gain;
    }
    const weights = [0.84,0.54,0.31,0.18,0.10].slice(0,ctx.horizon||3);
    for (let i=0; i<Math.min(weights.length,hand.length); i++) {
      value += (1-ctx.late) * weights[i] * place(sim,hand[i],ctx,hand.slice(i+1,i+4)).gain;
    }
    return value;
  }
  function valuation(v,p,ctx,privateHand) {
    const player = v.players[p], board = plots(player);
    const pending = beans(player.pending);
    const market = v.active === p ? v.market : [];
    const hand = privateHand ? player.hand : [];
    const base = project(board,pending.concat(beans(market)),beans(hand),ctx);
    const memo=new Map();
    return function(give, receive) {
      const key=give.join()+"/"+receive.join();if(memo.has(key))return memo.get(key);
      const outgoing = new Set(give);
      const obligations = pending.concat(beans(market.filter(c=>!outgoing.has(c))), receive);
      const rest = beans(hand.filter(c=>!outgoing.has(c)));
      let delta = project(board,obligations,rest,ctx) - base;
      for (const c of give) {
        if (market.includes(c)) continue;
        const k = kind(c) || c;
        const fits = board.some(f=>f.k===k);
        // Held cards retain bargaining value even beyond the three-card forecast.
        delta -= (1-ctx.late) * ((fits ? 0.22 : 0.07) + 0.12 / (1+ctx.left[k]/ctx.n));
      }
      memo.set(key,delta);return delta;
    };
  }
  function standing(pl) {
    return pl.coinCount + pl.fields.reduce((sum,f)=>sum+(f.length?cash(kind(f[0]),f.length):0),0);
  }
  function pressure(v,p,q,ctx) {
    const scores=v.players.map(standing);
    const isLeader=scores[q] >= Math.max(...scores) && scores[q] > scores[p];
    return 0.10 + 0.035*(ctx.n-3) + (isLeader ? 0.60 * ctx.late : 0);
  }
  function competingBuyers(v,p,q) {
    const premiums={};
    // Only the active farmer can take the same cards to a third player.
    for(const k of types){
      const buyers=p!==v.active ? 0 : v.players.filter((pl,i)=>i!==p && i!==q && pl.fields.some(f=>{
        if(!f.length || kind(f[0])!==k)return false;
        return cash(k,f.length+1)>cash(k,f.length);
      })).length;
      premiums[k]=0.12*Math.min(2,buyers);
    }
    return cards=>cards.reduce((cost,c)=>cost+premiums[kind(c)],0);
  }
  function judge(v,p,options) {
    const o=v.offer, q=o.from, ctx=terms(v,p);
    ctx.horizon=options.horizon;
    const own=valuation(v,p,ctx,true)(o.want,beans(o.give));
    const theirs=valuation(v,q,ctx,false)(o.give,beans(o.want));
    const net=own-pressure(v,p,q,ctx)*Math.max(0,theirs)-competingBuyers(v,p,q)(o.want);
    const top=standing(v.players[q])>standing(v.players[p]) && standing(v.players[q])===Math.max(...v.players.map(standing));
    const margin=net-(top?options.leader*ctx.late*Math.max(0,theirs):0);
    return {accept:margin>=options.floor,own,theirs,net:margin,top};
  }
  function pairs(items) {
    return items.flatMap((a,i)=>items.slice(i+1).map(b=>[a,b]));
  }
  const sameBag=(a,b)=>a.length===b.length && [...a].sort().join('|')===[...b].sort().join('|');
  function chances(request, market, revealed, ctx, handCount) {
    const known=beans([...new Set([...market,...revealed])]);
    const hiddenKnown = revealed.filter(c=>!market.includes(c));
    const used = {};
    for(const c of hiddenKnown) used[kind(c)] = (used[kind(c)]||0)+1;
    let chance=1, unknown=ctx.unknown-hiddenKnown.length, tries=handCount-hiddenKnown.length;
    for (const k of request) {
      const i=known.indexOf(k);
      if(i>=0){known.splice(i,1);continue;}
      const available=ctx.left[k]-(used[k]||0);
      if(tries<=0 || available<=0 || unknown<=0) return 0;
      let miss=1;
      for(let j=0;j<Math.min(tries,unknown);j++) miss*=Math.max(0,1-available/(unknown-j));
      chance*=1-miss; tries--; unknown--; used[k]=(used[k]||0)+1;
    }
    return chance;
  }
  function candidate(v,p,q,prior,style,mem) {
    const ctx=terms(v,p), me=v.players[p], other=v.players[q];
    ctx.horizon=style.horizon;
    const own=valuation(v,p,ctx,true), theirs=valuation(v,q,ctx,false);
    const myMarket=p===v.active?v.market:[], theirMarket=q===v.active?v.market:[];
    const partner=mem.people[q];
    const known=[...new Set([...(prior?.give||[]),...partner.known])];
    const available=[...myMarket,...me.hand];
    // Equivalent copies in the same zone keep the earliest position for queue relief.
    const groups=new Map();
    for(const card of available){
      const key=(myMarket.includes(card)?'m':'h')+kind(card);
      if(!groups.has(key)) groups.set(key,[]);
      if(groups.get(key).length<2) groups.get(key).push(card);
    }
    const unique=[...groups.values()].map(g=>g[0]);
    const giveSets=[[],...unique.map(c=>[c]),...pairs(unique),
      ...[...groups.values()].filter(g=>g.length===2)];
    const targetTypes=[...new Set([...beans(me.fields.flat()),...beans(me.pending),...beans(me.hand.slice(0,3)),...beans(theirMarket),...beans(known)])];
    if(!targetTypes.length) return null;
    const asks=[[],...targetTypes.map(k=>[k]),...targetTypes.map(k=>[k,k]),...pairs(targetTypes)];
    const asksMeta=asks.map(ask=>{
      const matched=[], pool=[...new Set([...theirMarket,...known])];
      for(const k of ask){
        const i=pool.findIndex(c=>kind(c)===k);
        matched.push(i<0?k:pool.splice(i,1)[0]);
      }
      const chance=chances(ask,theirMarket,known,ctx,other.handCount);
      const confidence=ask.reduce((r,k)=>r*(1-.5*(partner.doubt[k]||0)),1);
      return {ask,matched,prob:mem.impossible(q,ask)?0:chance*confidence};
    });
    const risk=pressure(v,p,q,ctx), outside=competingBuyers(v,p,q);
    let best=null,near=null;
    for(const give of giveSets) {
      const gifts=beans(give), alternative=outside(give);
      for(const {ask,matched,prob} of asksMeta) {
        if(!prob || (!give.length && (!prior || !ask.length)) || ask.some(k=>gifts.includes(k)))continue;
        if(mem.closed.has(mem.signature(q,gifts,ask)))continue;
        if(prior) {
          // Asking for a gift in place of a priced offer needs a visible reason the owner wants disposal.
          if(!give.length && prior.want.length){
            const marketKinds=beans(theirMarket);
            if(!other.fields.every(f=>f.length) || ask.some(k=>
              count(ask,k)>count(marketKinds,k) || other.fields.some(f=>kind(f[0])===k)))continue;
          }
          if(sameBag(gifts,beans(prior.want)) && sameBag(ask,beans(prior.give)))continue;
          if(!ask.some(k=>beans(prior.give).includes(k)) && !gifts.some(k=>beans(prior.want).includes(k)))continue;
        }
        const self=own(give,ask);
        if(self<Math.max(-0.12,style.floor))continue;
        const ally=theirs(matched,gifts), net=self-risk*Math.max(0,ally)-alternative;
        if(net<style.floor || ally < -0.4) continue;
        const disposing=ask.reduce((sum,k)=>sum+Math.min(1,partner.sells[k]||0),0);
        const previousDemand=gifts.reduce((sum,k)=>sum+Math.min(1,partner.wants[k]||0),0);
        const relief=myMarket.some(c=>give.includes(c)) && me.fields.every(f=>f.length && !gifts.includes(kind(f[0])));
        const closeGift=style.urgency&&!ask.length&&relief?0.27:0;
        const likelihood=Math.max(0.08,Math.min(1,0.42+0.56*ally));
        const friction=(0.022+0.012*(ctx.n-3))*(give.length+ask.length);
        const lastPrice=partner.prices[[...new Set(gifts)].sort()+'/'+[...new Set(ask)].sort()];
        const familiar=lastPrice && mem.turn-lastPrice.turn<5 && ask.length/give.length<=lastPrice.rate ? 0.08:0;
        const score=prob*likelihood*(net+style.supplier*Math.max(0,ally)+0.11*previousDemand
          +0.06*disposing+familiar+closeGift+0.025*style.t.aggression*Math.min(1,Math.max(0,self-ally)))-friction;
        
        if(score>(11-style.t.aggression)*0.005){
          const bid={from:p,to:q,give,request:ask,score};
          if(!best||score>best.score){near=best;best=bid;}
          else if(!near||score>near.score)near=bid;
        }
      }
    }
    // Archive random trait explores two credible bargains, never an illegal or dominated move.
    if(style.t.random && near && near.score>=best.score*.65 && (v.turn+p+q+v.market.length)%2)return near;
    return best;
  }
  function improve(v,p,q,offer,style){
    const ctx=terms(v,p);ctx.horizon=style.horizon;
    const own=valuation(v,p,ctx,true), other=valuation(v,q,ctx,false);
    const market=q===v.active?v.market:[];
    function price(ask){
      const pool=market.slice();
      return ask.map(k=>{const j=pool.findIndex(c=>kind(c)===k);return j<0?k:pool.splice(j,1)[0];});
    }
    const value=(give,ask)=>other(price(ask),beans(give));
    const original=value(offer.give,offer.request);
    const options=offer.request.map((_,i)=>({give:offer.give,request:offer.request.filter((_,j)=>i!==j)}));
    if(offer.give.length<2)for(const c of v.players[p].hand){
      if(!offer.give.includes(c)&&!offer.request.includes(kind(c)))options.push({give:[...offer.give,c],request:offer.request});
    }
    let best=null;
    for(const obj of options){
      if(!obj.give.length&&!obj.request.length)continue;
      const self=own(obj.give,obj.request),better=value(obj.give,obj.request)-original;
      if(self<Math.max(.02,style.floor)||better<.08)continue;
      const score=self+(.25+style.t.aggression*.04)*better;
      if(!best||score>best.score)best={...obj,score,from:p,to:q};
    }
    return best;
  }
  function action(v,p,card,type) {
    const pl=v.players[p],ctx=terms(v,p),hand=type==='plantHand'?pl.hand.slice(1):pl.hand;
    const plan=place(plots(pl),kind(card),ctx,beans([...pl.pending.filter(c=>c!==card),...hand.slice(0,3)]));
    if(plan.harvest!==null)return {type:'harvest',player:p,field:plan.harvest};
    return {type,player:p,field:plan.field,card};
  }
  function plantAction(v,p,skill=6) {
    terms(v,p).horizon=skill>=7?5:skill>=4?3:2;
    const hand=v.players[p].hand,card=hand[0];
    if(!card)return {type:'endPlant',player:p};
    if(v.planted){
      const board=plots(v.players[p]),ctx=terms(v,p);
      const waiting=project(board,[],beans(hand),ctx);
      const now=project(board,[kind(card)],beans(hand.slice(1)),ctx);
      if(now<=waiting+0.055)return {type:'endPlant',player:p};
    }
    return action(v,p,card,'plantHand');
  }
  function pendingAction(v,p,skill=6){
    terms(v,p).horizon=skill>=7?5:skill>=4?3:2;
    const pl=v.players[p], ks=beans(pl.pending);
    const priority=c=>(pl.fields.some(f=>kind(f[0])===kind(c))?100:0)+count(ks,kind(c))+(kind(pl.hand[0])===kind(c)?0.7:0);
    const card=pl.pending.reduce((a,b)=>priority(b)>priority(a)?b:a);
    return action(v,p,card,'plantPending');
  }
  // The broker alone resolves an asked-for type. Prefer a public card to a hidden copy.
  function resolve(s,intent,preferred=[]) {
    const pool=[...new Set([...preferred,...(intent.to===s.active?s.market:[]),...s.players[intent.to].hand])];
    const want=[];
    for(const k of intent.request){
      const i=pool.findIndex(c=>kind(c)===k);
      if(i<0)return null;
      want.push(pool.splice(i,1)[0]);
    }
    return {type:'propose',player:intent.from,to:intent.to,give:intent.give,want};
  }
  function harvestAhead(v,p,skill){
    const pl=v.players[p];
    if(skill<4||pl.fields.some(f=>!f.length))return null;
    const incoming=[...pl.pending,...(p===v.active?v.market:[]),...pl.hand.slice(0,1)];
    if(!incoming.some(c=>pl.fields.every(f=>kind(f[0])!==kind(c))))return null;
    const i=pl.fields.findIndex(f=>f.length>1 && f.length>=Math.max(...B.BEANS[kind(f[0])].thresholds.filter(Boolean))
      && !incoming.some(c=>kind(c)===kind(f[0])));
    return i<0?null:{type:'harvest',player:p,field:i};
  }
  return {candidate,judge,improve,resolve,plantAction,pendingAction,harvestAhead};
});

;const BeanStrategy=runtime.BeanStrategy;
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./engine'),require('./strategy'),require('./negotiator'),require('./memory'),require('./personality'));
  else root.BeanExchange=factory(root.Bohnanza,root.BeanStrategy,root.BeanNegotiator,root.BeanMemory,root.BeanPersonality);
})(runtime,function(B,N,Old,Memory,P){
'use strict';
const kinds=cards=>cards.map(c=>B.CARDS[c]);
class Exchange{
  constructor(state,seats,{human=-1,humanSeats=null,onEvent=()=>{},onDecision=()=>{}}={}){
    this.s=state;this.seats=seats;this.human=human;this.humanSeats=humanSeats;this.onEvent=onEvent;this.onDecision=onDecision;this.onProbe=()=>{};
    this.mem=seats.map(()=>new Memory(seats.length));
    this.tick=0;this.boardTurn=-1;this.bids=[];this.previous=null;this.depth=0;this.limit=0;this.serial=0;
  }
  isHuman(p){return this.humanSeats?this.humanSeats.includes(p):p===this.human;}
  knownSeat(p){return this.seats[p].card||P.neutral;}
  style(p,q){
    const style=P.style(this.knownSeat(p),this.knownSeat(q),this.mem[p].people[q],this.seats.length,this.limit-this.tick,this.depth);
    if(this.isHuman(q) && style.t.targetMode==='human')style.floor+=.06;
    return style;
  }
  emit(type,data,privateTo=null){
    const e={type,turn:this.s.turn,id:++this.serial,...data,privateTo};
    for(let i=0;i<this.mem.length;i++)if(!privateTo||privateTo.includes(i))this.mem[i].note(e,i,B);
    this.onEvent(e);return e;
  }
  change(p,c){
    this.emit('change',{p,card:c});
  }
  opened(){
    if(this.boardTurn===this.s.turn)return;
    this.boardTurn=this.s.turn;this.tick=0;this.depth=0;this.previous=null;this.bids=[];this.picked=false;this.repriced=false;this.backup=[];this.earlyChoice=null;
    const a=this.s.active,n=this.seats.length, t=this.knownSeat(a).traits;
    const others=Array.from({length:n-1},(_,i)=>(a+i+1)%n);
    this.limit=2*(n-1)+Math.ceil(t.patience/3)+(this.s.market.length===2?2:0);
    this.jobs=[];
    // In a small group start with a trusted partner. Larger tables solicit comparable bids first.
    if(n===3)others.sort((x,y)=>this.mem[a].people[y].deals-this.mem[a].people[x].deals);
    for(const q of others)if(!this.isHuman(q))this.jobs.push({p:q,q:a,bid:true});
    this.jobs.push({compare:true});
    if(!this.isHuman(a))for(const q of others)this.jobs.push({p:a,q});
    if(n===3){for(const q of others)if(!this.isHuman(q))this.jobs.push({p:q,q:a});}
    else if(!this.isHuman(a)){
      // Revisit the best public crop match first when the remaining market changes.
      this.jobs.push({revisit:true});
    }
    for(const m of this.mem)m.begin(this.s.turn);
    this.emit('market',{p:a,market:[...this.s.market]});
  }
  act(a){
    const before=this.s,pl=before.players[a.player],o=before.offer;
    this.s=B.apply(before,a);
    if(a.type==='harvest'){
      const f=pl.fields[a.field],k=B.CARDS[f[0]],gold=B.value(k,f.length);
      this.emit('harvest',{p:a.player,k,count:f.length,gold,forced:!!a.forced});
    }
    if(a.type==='plantHand')this.change(a.player,a.card);
    if(a.type==='draw' && this.s.players[a.player].hand.length>pl.hand.length)this.emit('draw',{p:a.player});
    if(a.type==='accept'||a.type==='reject'){
      this.emit(a.type,{from:o.from,to:o.to,give:o.give,ask:kinds(o.want),want:o.want,depth:this.depth,reason:this.reason,competed:!!this.competing},a.type==='reject'?[o.from,o.to]:null);
      if(a.type==='accept'){
        for(const c of o.give)this.change(o.from,c);
        for(const c of o.want)this.change(o.to,c);
        
        // Record projected gains only after actual harvest. Coins decide a real lead change.
        this.tradePlants??=new Set();for(const c of [...o.give,...o.want])this.tradePlants.add(c);
      }
    }
    if(['plantHand','plantPending','harvest','accept','draw'].includes(a.type)){
      const touched=a.type==='accept'?[o.from,o.to]:[a.player];
      for(let i=0;i<this.mem.length;i++){
        const m=this.mem[i];if(touched.includes(i))m.changedContext();
        else for(const sig of m.closed)if(touched.includes(Number(sig.split('/')[0])))m.closed.delete(sig);
      }
    }
    if(a.type==='harvest' && pl.fields[a.field].some(c=>this.tradePlants?.has(c))){
      const was=before.players.map(x=>x.coins.length),now=this.s.players.map(x=>x.coins.length);
      if(was[a.player]<Math.max(...was)&&now[a.player]>Math.max(...now.filter((_,i)=>i!==a.player))){
        this.emit('lead',{p:a.player});
      }
    }
    if(a.type==='harvest')for(const c of pl.fields[a.field])this.tradePlants?.delete(c);
    if(this.s.phase==='ended'&&before.phase!=='ended')for(const r of this.s.ranking)this.emit(r===this.s.ranking[0]?'win':'lose',{p:r.player,coins:r.coins});
    return this.s;
  }
  think(p,fn){const t=performance.now(),out=fn();this.onDecision(p,performance.now()-t);return out;}
  make(p,q,prior=null){
    const v=B.view(this.s,p);
    return this.think(p,()=>this.seats[p].old?Old.candidate(v,p,q,prior):N.candidate(v,p,q,prior,this.style(p,q),this.mem[p]));
  }
  judge(p,v){
    return this.think(p,()=>this.seats[p].old?Old.judge(v,p):N.judge(v,p,this.style(p,v.offer.from)));
  }
  prepare(i,preferred=[]){
    if(!i)return null;
    const s=this.s,mem=this.mem[i.from];
     if(i.from===i.to||!(i.from===s.active||i.to===s.active)||new Set(i.give).size!==i.give.length||!i.give.every(c=>B.tradable(s,i.from).includes(c))||(!i.give.length&&!i.request.length))return null;
    if(!this.seats[i.from].old && !this.isHuman(i.from) && mem.blocked(i.to,kinds(i.give),i.request))return null;
    const a=N.resolve(s,i,preferred.filter(c=>B.tradable(s,i.to).includes(c)));
    if(i.request.length)this.onProbe(i,Boolean(a));
    if(!a){
      this.emit('miss',{from:i.from,to:i.to,ask:i.request,give:i.give},[i.from,i.to]);
      return null;
    }
    return a;
  }
  publish(a,bid=false){
    const type=bid?'bid':'propose';
    this.emit(type,{from:a.player,to:a.to,give:a.give,ask:kinds(a.want),handGive:a.give.filter(c=>!this.s.market.includes(c)),depth:this.depth,previous:this.previous},bid?null:[a.player,a.to]);
  }
  postBid(intent){
    if(!intent)return;
    const a={player:intent.from,to:intent.to,give:[...intent.give],request:[...intent.request]};
    this.emit('bid',{from:a.player,to:a.to,give:a.give,ask:a.request,handGive:a.give.filter(c=>!this.s.market.includes(c)),depth:0});
    this.bids.push(a);
  }
  send(a,bid=false){
    if(!a)return false;
    this.publish(a,bid);
    if(bid)this.bids.push(a);else this.act(a);
    return true;
  }
  evaluateBid(a){
    const v=B.view(this.s,a.to);
    v.offer={from:a.player,to:a.to,give:a.give,want:a.want};
    return this.judge(a.to,v);
  }
  choose(index){
    const offer=this.bids[index];
    if(!offer)throw Error('선택할 제안이 없어.');
    const a=offer.bound||this.prepare({from:offer.player,to:offer.to,give:offer.give,request:offer.request});
    if(!a){
      this.bids.splice(index,1);if(!this.bids.length){this.picked=true;}
      return false;
    }
    const rival=this.bids.length>1;this.remaining=this.bids.filter((_,i)=>i!==index).map(({bound,...publicBid})=>publicBid);
    this.competing=rival;this.depth=0;this.previous=null;this.bids=[];this.picked=true;
    this.backup=this.remaining||[];this.remaining=null;
    if(rival)this.emit('chosen',{p:a.player,to:a.to,give:a.give,ask:kinds(a.want)});
    this.act(a);return true;
  }
  allowedCounter(p){
    return this.tick<this.limit && this.depth<(this.seats[p].old?1:this.style(p,this.s.offer.from).counterLimit);
  }
  answer(action,counter=null,reason=''){
    const o=this.s.offer;this.reason=reason;
    if(action==='counter'){
      if(!counter||!this.allowedCounter(o.to))return false;
      this.previous={from:o.from,to:o.to,give:kinds(o.give),ask:kinds(o.want)};
      this.reason='조건 조정';this.act({type:'reject',player:o.to});this.depth++;this.tick++;this.send(counter);
      return true;
    }
    this.act({type:action,player:o.to});
    if(action==='accept'&&this.competing&&this.improvedSeats?.has(o.to===this.s.active?o.from:o.to)){
      const winner=o.to===this.s.active?o.from:o.to;this.emit('intercept',{p:winner,to:this.s.active,give:o.give,ask:kinds(o.want)});
    }
    if(action==='reject'&&this.backup?.length&&this.tick<this.limit){
      this.tick++;this.bids=this.backup;this.jobs.unshift({compare:true});this.picked=false;
    }
    this.backup=[];this.depth=0;this.previous=null;this.competing=false;
    return true;
  }
  botReply(){
    const o=this.s.offer,p=o.to;
    const d=this.judge(p,B.view(this.s,p)),style=this.style(p,o.from);
    // Negotiate a thin margin only if there is time and a concrete improvement.
    const bargain=d.accept&&!this.seats[p].old&&style.t.aggression>=7&&d.net<0.14&&!style.urgency&&this.depth===0;
    if((!d.accept||bargain)&&this.allowedCounter(p)){
      const next=this.prepare(this.make(p,o.from,o),o.give);
      if(next){
        const ownView=B.view(this.s,p);ownView.offer={from:o.from,to:p,give:next.want,want:next.give};
        const better=this.judge(p,ownView);
        if(better.net>d.net+0.025 && (!bargain||better.net>d.net+.15)){
          return this.answer('counter',next,'조건 조정');
        }
      }
    }
    return this.answer(d.accept?'accept':'reject',null,d.accept?(d.own<0?'손실 감수':'조건 합의'):(d.top&&d.own>0?'선두 견제':d.own<-.4?'과한 요구':'조건 불일치'));
  }
  step(){
    this.opened();
    if(this.s.offer){if(this.isHuman(this.s.offer.to))return 'human';this.botReply();return 'step';}
    if(this.picked==='waiting')return 'bids';
    if(this.tick>=this.limit||!this.jobs.length)return 'done';
    const job=this.jobs.shift(),a=this.s.active;
    if(job.compare){
      if(!this.bids.length)return 'step';
      if(this.bids.length>1&&!this.repriced){
        this.repriced=true;
        // Only a publicly announced opening bid is used in the spectator commentary.
        this.firstPublicBid=null;this.improvedSeats=new Set();
        this.earlyChoice=null;
        this.emit('competition',{p:a,seats:this.bids.map(x=>x.player)});
        const eligible=this.bids.filter(b=>!this.seats[b.player].old && !this.isHuman(b.player));
        // A five-seat market prioritizes a quick close. Four seats allow a second bidder to improve.
        const attempts=eligible.slice(0,this.seats.length===4?2:1);
        for(const prior of attempts){
          if(this.tick>=this.limit-1)break;
          const p=prior.player,style=this.style(p,a);
          if(style.t.aggression<4 && style.rapport<=0)continue;
          const ask=prior.request,v=B.view(this.s,p);
          const i=this.think(p,()=>N.improve(v,p,a,{give:prior.give,request:ask},style));
          if(!i)continue;
          if(this.mem[p].blocked(a,kinds(i.give),i.request))continue;
          this.tick++;this.improvedSeats.add(p);this.bids.splice(this.bids.indexOf(prior),1);this.postBid(i);
          this.emit('improved',{p,to:a,before:{give:kinds(prior.give),ask},give:i.give,ask:i.request});
        }
        this.jobs.unshift(job);return 'step';
      }
      if(this.isHuman(a)){this.picked='waiting';return 'bids';}
      let index=0,best=-Infinity;
      this.bids=this.bids.filter(b=>{
        b.bound=this.prepare({from:b.player,to:b.to,give:b.give,request:b.request});
        return Boolean(b.bound);
      });
      if(!this.bids.length)return 'step';
      this.bids.forEach((b,i)=>{const score=this.evaluateBid(b.bound).net;if(score>best){best=score;index=i;}});
      this.choose(index);return 'step';
    }
    if(job.revisit){
      const order=this.seats.map((_,q)=>q).filter(q=>q!==a);
      const demand=q=>this.s.market.filter(c=>this.s.players[q].fields.some(f=>B.CARDS[f[0]]===B.CARDS[c])).length;
      order.sort((i,j)=>demand(j)-demand(i));
      this.jobs.unshift(...order.map(q=>({p:a,q})));return 'step';
    }
    if(this.humanSeats&&this.isHuman(job.p))return 'step';
    this.tick++;this.previous=null;this.depth=0;this.competing=false;this.backup=[];
    const intent=this.make(job.p,job.q);
    if(job.bid)this.postBid(intent);else this.send(this.prepare(intent));
    return 'step';
  }
  otherAction(p){
    const v=B.view(this.s,p),old=this.seats[p].old,ai=old?Old:N;
    return this.think(p,()=>{
      const auto=!old&&N.harvestAhead(v,p,this.knownSeat(p).traits.skill);
      if(auto)return auto;
      const skill=this.knownSeat(p).traits.skill;const a=this.s.phase==='plant'?ai.plantAction(v,p,skill):ai.pendingAction(v,p,skill);
      if(a.type==='harvest')a.forced=true;
      return a;
    });
  }
}
return Exchange;
});

;const BeanExchange=runtime.BeanExchange;
return {Bohnanza,BeanNegotiator,BeanRoster,boardsBohnanzaCast,BeanMemory,BeanPersonality,BeanStrategy,BeanExchange};
}
export const meta={id:'bohnanza',name:'보난자',version:'0.6.1',players:{min:3,max:5},minutes:45,autosave:{schema:1},net:{guests:1,multiGuests:3}};
export function mount(container,ctx=null,previewArt=null){
const runtime={},host=document.createElement('section');host.style.cssText='width:100%;min-width:0;height:100%;';container.append(host);const shadow=host.attachShadow({mode:'open'});
const hostPlayers=ctx?[...ctx.players].sort((a,b)=>ctx.net?a.seat-b.seat:Number(b.human)-Number(a.human)||a.seat-b.seat):[];if(ctx&&(hostPlayers.length<3||hostPlayers.length>5||hostPlayers.filter(p=>p.human).length!==1||!ctx.net&&hostPlayers.some(p=>p.remote))){host.textContent='3~5인, 로컬 플레이어 1명과 AI만 지원합니다.';shadow.innerHTML='<p>3~5인, 로컬 플레이어 1명과 AI만 지원합니다.</p>';return {destroy(){host.remove()}};}
shadow.innerHTML="<style>\n:host{font:15px/1.5 system-ui,sans-serif;color:#2b362b;background:#eeeadd}*{box-sizing:border-box}main{width:min(1600px,100%);margin:auto;padding:clamp(10px,1.8vw,30px)}h1,h2,h3,p{margin:0 0 .45rem}h1{font-family:Georgia,serif;font-size:clamp(26px,3.3vw,48px);letter-spacing:-.055em}h2{font-size:18px}h3{font-size:15px}header,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:10px}small,.muted{color:#5f675c}button,select,input{color:inherit;font:inherit;border:1px solid #b4bcab;border-radius:7px;background:#fffef8;padding:7px 10px;min-height:39px;max-width:100%}button{cursor:pointer}button:disabled{opacity:.45;cursor:default}.primary{background:#34553c;border-color:#34553c;color:white}.on{outline:3px solid #37754e;outline-offset:-3px}.panel,details{background:#fffdf4;border:1px solid #c9cabb;border-radius:12px;padding:clamp(10px,1.2vw,20px);margin-bottom:10px;min-width:0}summary{cursor:pointer;font-weight:650}.grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,.85fr);gap:12px}.players,.fields,.compare{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}.players{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}.field,.bid{background:#f0f1e5;border-radius:8px;padding:9px}.active{border-color:#43734b}.hand{display:flex;gap:5px;overflow-x:auto;min-width:0;padding:4px 2px 7px}.bean{border:1px solid var(--c);border-top:6px solid var(--c);border-radius:7px;flex:0 0 clamp(62px,5vw,84px);min-height:88px;font-size:13px;display:grid;place-items:center;text-align:center;background:#fffef8;padding:4px;line-height:1.2}.bean b{color:var(--c);font-size:20px}.bean small{font-size:10px}.badge{display:inline-grid;place-content:center;background:var(--c);color:white;border-radius:50%;width:28px;height:28px;font-weight:700;margin-right:5px}.feed{max-height:340px;overflow:auto}.entry{padding:7px 2px;border-bottom:1px solid #deded0;overflow-wrap:anywhere}.voice{color:#435b42;font-weight:600}#status{background:#354b39;color:white}#status small{color:#e0e6d6}#msg{color:#794522}.btns{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.picked{background:#e1edde}label{display:inline-flex;align-items:center;gap:4px}input[type=number]{width:100px}#settings select{max-width:170px}.ribbon{border-left:4px solid #c28839;padding-left:8px}.fact{font-size:13px}.compare>div{min-width:0} .bid{margin:5px 0} @media(max-width:820px){.grid{grid-template-columns:1fr}.players{grid-template-columns:repeat(2,minmax(0,1fr))}.players .panel{font-size:13px;padding:8px}.players .fields{display:block}.players .field{padding:2px 5px}.feed{max-height:240px}}@media(prefers-reduced-motion:no-preference){.entry:first-child{animation:appear .14s ease-out}@keyframes appear{from{opacity:.5}to{opacity:1}}}\n\n:host{display:block;min-width:0;max-width:100%;background:#222d25;color:#f3ead6;font-family:var(--ufk,system-ui,sans-serif);overflow:auto;max-height:100%;height:100%;box-sizing:border-box}main{min-width:0;max-width:100%;padding:clamp(8px,1.2vw,20px)}header{border-bottom:1px solid #ad9059;padding:6px 0 10px}h1{font-family:var(--ufd,Georgia,serif);color:#ecd3a0;letter-spacing:.02em}h1 small{color:#b6b29b}h2{color:#f1d4a1}small,.muted{color:#b8c3b1}.panel,details{background:linear-gradient(150deg,#344538,#26392e);border:1px solid #72816a;border-radius:9px;color:#f4ecd8;box-shadow:0 3px 9px #0004}#status{border-color:#b99b61;background:#15251e}.grid{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}.grid>*{min-width:0;max-width:100%}.players{grid-template-columns:repeat(2,minmax(0,1fr))}.field,.bid{background:#182b23;border:1px solid #627661}.active{border:2px solid #e4bd71}.hand{width:100%;max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain}.bean{color:#243729;background:linear-gradient(#fff9e8,#e9debd);border-radius:8px;box-shadow:0 3px 3px #0005}.bean small{color:#4a5346}.bean.on{background:#e0eccc}.row,.btns,.compare,.fields,.players,.entry{min-width:0;max-width:100%;overflow-wrap:anywhere}button,select,input{background:#e8dec5;color:#283b2d;border-color:#b6a078;box-shadow:0 2px 2px #0003}button.primary{background:#a77a3e;border-color:#e5c784;color:#fff5dc;font-weight:700}.feed{background:#16251e;border:1px solid #687c66;padding:6px;border-radius:6px}.entry{border-color:#435b48}.voice{color:#f2d99f}.badge[data-avatar]{overflow:hidden;width:38px;height:38px;vertical-align:middle}.badge[data-avatar]>*{max-width:100%;max-height:100%}.fp-speech{font-size:12px;color:#edd4a3;margin:3px 0;overflow-wrap:anywhere}#msg{color:#ffce90}.ribbon{color:#ead6a7}@media(max-width:820px){.grid{grid-template-columns:minmax(0,1fr)}.players{grid-template-columns:repeat(2,minmax(0,1fr))}.grid>aside{display:flex;flex-direction:column}.players .panel{min-width:0}.compare{grid-template-columns:repeat(2,minmax(0,1fr))}.compare>div{min-width:0}.bean{flex-basis:64px}.fields{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:27px}}/* MOBILE UI RESET stage 1 */@media(max-width:700px) and (orientation:portrait){header > h1{display:none!important}}/* MOBILE UI RESET stage 8 */@media(max-width:700px) and (orientation:portrait){\n:host{display:block;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom))}\nmain{box-sizing:border-box;display:flex;flex-direction:column;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom));padding:4px;gap:4px}\nmain header{padding:3px 43px 3px 3px;gap:3px;margin:0;min-height:34px}\nmain .panel,main details{padding:5px!important;margin-bottom:3px;min-width:0}\nmain h2{font-size:13px;margin:0 0 4px}\nmain .grid{display:flex;flex-direction:column;gap:4px;flex:1}\nmain .grid>div,main .grid>aside{min-width:0}\nmain .grid>div{flex:1;display:flex;flex-direction:column;gap:3px}\nmain #trade,main #mine{min-width:0}\nmain #trade .hand,main #mine .hand{gap:4px;padding:3px 2px;overflow-x:auto}\nmain #mine .hand .bean,main #trade .hand .bean{flex-basis:clamp(76px,23vw,102px)}\nmain .fields{gap:3px}\nmain .players{grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}\nmain .players .panel{position:relative;overflow:visible;padding:4px!important}\nmain .players .fp-speech{position:absolute!important;inset:auto 3px calc(100% - 3px) 3px!important;margin:0!important;min-height:0!important;max-height:4.2em;overflow:hidden;z-index:25!important;pointer-events:none!important;background:#f2e3bd;color:#30281c;padding:4px!important;border-radius:6px;box-shadow:0 3px 8px #0006;animation:ba-mobile-bo-speech 4s both}\nmain .feed{max-height:90px;overflow:auto;overscroll-behavior:contain}\nmain .btns,main .row{gap:3px}\nmain button{min-height:44px;padding:4px 6px!important;font-size:12px}\nmain #msg{font-size:11px}\n@keyframes ba-mobile-bo-speech{0%,85%{opacity:1}100%{opacity:0}}\n}</style><main><header><h1>보난자 <small style=\"font:14px system-ui\">v0.6</small></h1><div class=\"row\"><button data-click=\"pauseGame()\" id=\"pause\">일시정지</button><button data-click=\"newGame()\">새 게임</button></div></header><details><summary>인원 · 캐릭터 설정</summary><div class=\"row\"><label>인원 <select id=\"n\" data-change=\"setup()\"><option>3</option><option selected>4</option><option>5</option></select></label><label>시드 <input id=\"seed\" type=\"number\" value=\"12345\"></label></div><div id=\"settings\" class=\"btns\"></div><small>새 게임을 누르면 설정이 적용돼.</small></details><section class=\"panel\" id=\"status\"></section><div class=\"grid\"><div><section id=\"trade\"></section><section id=\"mine\"></section><div id=\"msg\" role=\"status\"></div></div><aside><div id=\"bots\" class=\"players\"></div><section class=\"panel\"><h2>협상 기록</h2><div id=\"feed\" class=\"feed\"></div></section><details><summary>재배 · 진행 기록</summary><div id=\"actions\" class=\"feed\"></div></details></aside></div></main>";
const main=shadow.querySelector('main');
const cardUi=ctx?attachCardUiPreset(main,'bohnanza',{defaultPreset:1,css:BH_PARTY_CSS}):null;
const sharedStyle=document.createElement('style');sharedStyle.textContent=`
main[data-ui-theme] [data-ui-role="panel-player"]{min-width:0}
main[data-ui-theme] [data-ui-role="panel-player"].active{outline:2px solid #c2a568;outline-offset:-2px}
main[data-ui-theme] .badge[data-ui-role]{display:inline-grid;place-items:center;position:relative;width:42px;height:42px;padding:4px;border-radius:50%;vertical-align:middle;overflow:visible}
main[data-ui-theme] .badge>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;border-radius:50%;display:grid;place-items:center;background-color:var(--c);background-size:cover;background-position:center;overflow:hidden}
main[data-ui-theme] [data-ui-role="counter-score"]{display:inline-flex;align-items:center;min-height:24px;padding:2px 5px;white-space:nowrap}
main[data-ui-theme] .btns{flex-wrap:wrap;min-width:0}
main[data-ui-theme] button[data-ui-role]:not(#_):not(#_){min-height:44px;padding:5px 8px}
main[data-ui-theme] .fp-speech[data-ui-role]:not(#_):not(#_){overflow-wrap:anywhere;padding:5px 7px}
main[data-ui-theme] [data-ui-role][hidden]{display:none!important}
@media(max-width:650px){main[data-ui-theme] [data-ui-role="panel-player"]:not(#_):not(#_){padding:6px}main[data-ui-theme] .badge[data-ui-role]{width:30px;height:30px;padding:3px}}
`;sharedStyle.textContent+=`\n.badge:has(>.av:is(.ba-profile-standing,[data-ba-standing])):not(#_):not(#_):not(#_){padding:0!important;background:transparent!important;border-color:transparent!important;border-image:none!important;border-radius:0!important;box-shadow:none!important;outline:none!important}.badge:has(>.av:is(.ba-profile-standing,[data-ba-standing]))::before,.badge:has(>.av:is(.ba-profile-standing,[data-ba-standing]))::after{content:none!important;display:none!important}.badge>.av:is(.ba-profile-standing,[data-ba-standing]){width:100%!important;height:100%!important;background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;border-radius:0!important;box-shadow:none!important}.badge[data-ui-role=avatar-active]>.av:is(.ba-profile-standing,[data-ba-standing]){filter:drop-shadow(0 0 4px #ffd66f)}\n`;shadow.append(sharedStyle);
shadow.querySelector('#status')?.setAttribute('data-ui-role','panel-standard');
shadow.querySelector('#feed')?.parentElement?.setAttribute('data-ui-role','panel-log');
for(const b of shadow.querySelectorAll('header button'))b.dataset.uiRole='button-secondary';
const disposeSharedUi=ctx?.ui?.attachShadowScope?.(shadow,main)||(()=>{});
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let dead=false,sent=false,restoring=true;
// Art-only rendering. Load once per mount; missing slots keep the original graphics.
const artKeys=['frame','back','bean-blue','bean-chili','bean-stink','bean-green','bean-soy','bean-black','bean-red','bean-garden','field','gold','bg'];
const validArt=u=>typeof u==='string'&&(/^(data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$|blob:[^"\s<>]+|https?:\/\/[^"\s<>]+)$/.test(u));
const art=Object.fromEntries(artKeys.map(k=>{let u;try{const a=ctx?.artAt?.(k)||ctx?.art?.(k)||previewArt?.art?.[k];u=Array.isArray(a)?a[0]:typeof a==='string'?a:null}catch{}return [k,validArt(u)?u:null]}));
const cssArt=k=>art[k]?'url('+JSON.stringify(art[k])+')':'none';
const artCSS=document.createElement('style');
artCSS.textContent=':host{'+artKeys.map(k=>'--ba-'+k+':'+cssArt(k)).join(';')+'}'+`
main{position:relative} .art-table{background:linear-gradient(150deg,#10241b33,#101b1750),var(--ba-bg) center / cover no-repeat fixed;min-height:100%;border-radius:8px}
.art-table .panel,.art-table details{background:linear-gradient(150deg,#344538ed,#26392ef5)}
.bean.art-card{position:relative;display:block;flex:0 0 clamp(98px,8vw,132px);aspect-ratio:5/7;min-height:0;height:auto;border:0;padding:0;background:none;box-shadow:0 3px 6px #0007;border-radius:8px;overflow:hidden;isolation:isolate;text-align:center;line-height:1.08}
.bean.art-card::before{content:'';position:absolute;inset:3%;border-radius:7px;background:radial-gradient(ellipse at 50% 42%,#f8efcc 0%,#e9dcb3 55%,var(--c) 150%);z-index:-2}
.bean.art-card .bean-illustration{position:absolute;inset:22% 9% 25%;background-image:var(--bean-art);background-position:center;background-size:contain;background-repeat:no-repeat;z-index:-1}
.bean.art-card .bean-frame{position:absolute;inset:0;background:var(--ba-frame) center / 100% 100% no-repeat;pointer-events:none;z-index:0}
.bean.art-card .bean-label{position:absolute;left:9%;right:9%;top:6%;height:13%;display:flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap;color:#372c1e;z-index:1;font-size:clamp(10px,1vw,13px);font-weight:800}
.bean.art-card .bean-label b{font-size:clamp(14px,1.5vw,19px);color:var(--c);text-shadow:0 1px #fff9}
.bean.art-card .bean-thresholds{position:absolute;left:11%;right:11%;bottom:6%;height:15%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:center;z-index:1;color:#392a16;font-size:clamp(9px,.8vw,11px);font-weight:800}
.bean-thresholds span{display:flex;flex-direction:column;gap:2px;align-items:center;white-space:nowrap}.bean-thresholds small{font-size:8px;color:#79501d;line-height:1.05}.bean-thresholds i{font-style:normal;color:#855d22}
.bean.art-card.no-frame{border:2px solid var(--c);background:#f4e8c6}.bean.art-card.on{outline:3px solid #e8f79d;outline-offset:-3px;box-shadow:0 0 0 2px #567d3b,0 0 12px #cce98677}
.bean.art-card.first-in-hand{box-shadow:0 0 0 2px #d0b376,0 3px 7px #0009}
.field.has-field-art{background:linear-gradient(#251b1270,#20150ed0),var(--ba-field) center/100% 100% no-repeat;border:1px solid #b69a62;color:#fff1ce;text-shadow:0 1px 2px #000;min-height:70px}
.field.has-field-art small{color:#f5d398}.field-contents{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}.field-bean{display:block;width:34px;height:34px;flex:none;background:var(--bean-art) center/contain no-repeat}.field-name{min-width:0;overflow-wrap:anywhere}.field-contents b{color:#f2e0ba}.field-contents .yield{font-size:11px;color:#ffe2a2;white-space:nowrap}
.gold-icon::before{content:'';display:inline-block;vertical-align:-.15em;width:1.15em;height:1.15em;margin-right:.2em;background:var(--ba-gold) center/contain no-repeat}
.deck-art{display:inline-flex;gap:6px;align-items:center;vertical-align:middle}.deck-art::before{content:'';display:inline-block;width:24px;aspect-ratio:5/7;flex:none;border-radius:3px;background:var(--ba-back) center/contain no-repeat;box-shadow:2px 2px #0008}
#mine .hand,#trade .hand{padding:5px 4px 9px}.players .hand .art-card{flex-basis:76px}.players .hand .bean-label{font-size:8px}.players .hand .bean-label b{font-size:12px}.players .hand .bean-thresholds{font-size:8px}.players .hand .bean-thresholds small{font-size:7px}
@media(max-width:820px){.bean.art-card{flex-basis:100px}.players .hand .art-card{flex-basis:72px}.field.has-field-art{padding:6px;min-height:55px}.players .field-bean{width:28px;height:28px}.players .field-contents{gap:3px}.deck-art::before{width:19px}}
`;
shadow.append(artCSS);if(art.bg)shadow.querySelector('main').classList.add('art-table');
function hasBeanArt(k){return !!(art.frame||art['bean-'+k])}
function beanArtStyle(k){return '--bean-art:var(--ba-bean-'+k+')'}
function beanFront(k){const b=B.BEANS[k];return '<span class="bean-illustration" aria-hidden="true"></span><span class="bean-frame" aria-hidden="true"></span><span class="bean-label"><b>'+b.count+'</b>'+bean(k)+'</span><span class="bean-thresholds">'+b.thresholds.map((v,i)=>'<span><small>'+ (i+1)+'G</small><i>'+ (v??'–')+'</i></span>').join('')+'</span>'}
function beanDesc(k){const b=B.BEANS[k];return bean(k)+' · 전체 '+b.count+'장 · '+b.thresholds.map((v,i)=>(i+1)+'골드: '+(v==null?'불가':v+'장')).join(', ')}
function fieldContents(f,j){const k=f.length?kind(f[0]):null;return '<div class="field-contents">'+(k&&art['bean-'+k]?'<span class="field-bean" style="'+beanArtStyle(k)+'" aria-hidden="true"></span>':'')+'<div class="field-name"><b>밭 '+(j+1)+'</b> '+(k?bean(k)+' × '+f.length:'비어 있음')+(k?' <small class="yield '+(art.gold?'gold-icon':'')+'">'+B.value(k,f.length)+'골드</small>':'')+'</div></div>'}

const fxAnchor=document.createElement('div');fxAnchor.setAttribute('aria-hidden','true');container.append(fxAnchor);
const fx=ctx?.fx?.scope?.(fxAnchor);let fxEvents=[],fxPrevious=null,fxFresh=false;
function fxCall(method,...args){if(dead)return;try{const r=fx?.[method]?.(...args);if(r?.catch)r.catch(()=>{});}catch{}}
function fxScene(kind,opts){fxCall('play',kind,opts);}
function fxRect(el){try{return el&&fx?.rect?.(el)||null}catch{return null}}
function fxImage(k,w,h){if(!art[k])return null;const im=document.createElement('img');im.src=art[k];im.alt='';im.style.cssText='display:block;width:'+w+'px;height:'+h+'px;object-fit:contain;pointer-events:none';return im;}
function fxNode(k){if(!hasBeanArt(k))return '<div style="width:64px;height:88px;border:2px solid '+colors[k]+';background:#fff6dd;color:#263a2d;border-radius:7px;display:grid;place-items:center;text-align:center;font:700 13px system-ui">'+esc(bean(k))+'</div>';const n=document.createElement('div');n.style.cssText='width:80px;height:112px;position:relative;border-radius:6px;background:#f0e5c3;overflow:hidden;box-shadow:0 3px 8px #0005';const im=fxImage('bean-'+k,70,60);if(im){im.style.cssText+=';position:absolute;left:5px;top:25px';n.append(im)}const frame=fxImage('frame',80,112);if(frame){frame.style.cssText+=';position:absolute;inset:0';n.append(frame)}const title=document.createElement('div');title.textContent=B.BEANS[k].count+' '+bean(k);title.style.cssText='position:absolute;top:8px;width:100%;text-align:center;color:#423421;font:700 10px system-ui';n.append(title);return n;}
function fxBack(){return fxImage('back',64,90)||'<div style="width:64px;height:88px;border:2px solid #d4b578;background:#344c38;color:#ebd3a2;border-radius:7px;display:grid;place-items:center;font:700 14px system-ui">콩</div>'}
function fxSeat(p){return shadow.querySelector('[data-seat="'+p+'"]')}
function fxField(p,i){return fxSeat(p)?.querySelector('[data-field="'+i+'"]')}
function fxScore(p){return fxSeat(p)?.querySelector('[data-score]')}
function fxCard(c){return [...shadow.querySelectorAll('[data-bean]')].find(e=>e.dataset.bean===c)}
function fxLocal(el,type){if(ctx||!el||typeof el.animate!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const frames=type==='reject'?[{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}]:[{boxShadow:'0 0 0 0 #e7c47b99'},{boxShadow:'0 0 0 4px #e7c47b00'}];try{el.animate(frames,{duration:300})}catch{}}
function fxCue(el,sound,color,text){if(!el)return;fxCall('sfx',sound);fxCall('ring',el,{color,power:.65});if(text)fxCall('float',el,text,{color,size:17,dy:-22});fxLocal(el,sound==='res.loss'?'reject':'cue')}
function fxReset(fresh=false){fxEvents=[];fxPrevious=null;fxFresh=fresh;fxCall('skip');}
function fxCapture(){const old=fxPrevious;if(!old||restoring)return null;return {state:old,deck:fxRect(shadow.querySelector('[data-deck]')),market:fxRect(shadow.querySelector('#trade .hand')),seats:old.players.map((pl,i)=>({seat:fxRect(fxSeat(i)),fields:pl.fields.map((_,j)=>fxRect(fxField(i,j))),cards:Object.fromEntries([...pl.pending,...(i===0?pl.hand:[])].map(c=>[c,fxRect(fxCard(c))]))}))};}
function fxAfter(s,before){
 const events=fxEvents.splice(0);fxPrevious=s;
 if(restoring||dead)return;
 if(fxFresh){fxFresh=false;const els=[...$('mine').querySelectorAll('.hand [data-bean]')];if(els.length)fxScene('deal',{from:shadow.querySelector('[data-deck]'),els,node:fxBack(),flip:false,power:1});fxScene('turnStart',{el:fxSeat(s.active),mine:s.active===0,power:1});return;}
 if(!before)return;
 const old=before.state;if(old===s&&!events.length)return;
 if(s.phase==='ended'&&old.phase!=='ended'){const win=s.ranking[0].player===0;fxScene(win?'win':'lose',{el:fxSeat(0),board:shadow.querySelector('main'),text:win?'수확왕!':'게임 종료',sub:'최종 '+s.players[0].coins.length+'골드'});fxLocal(fxSeat(s.ranking[0].player),'cue');return;}
 if(old.turn!==s.turn)fxScene('turnStart',{el:fxSeat(s.active),mine:s.active===0,power:1});
 if(old.exhaustions!==s.exhaustions&&s.exhaustions<3){fxScene('shuffle',{el:shadow.querySelector('[data-deck]')});}
 if(old.phase!=='trade'&&s.phase==='trade'){const els=[...$('trade').querySelectorAll('.hand [data-bean]')].slice(0,s.market.length);if(els.length)fxScene('reveal',{els,power:1});}
 // Public field changes are visible; hidden AI hand cards never become animation sources.
 for(let i=0;i<s.players.length;i++){
  const pl=s.players[i],prior=old.players[i];
  for(let j=0;j<pl.fields.length;j++){
   const a=prior.fields[j],b=pl.fields[j],el=fxField(i,j);
   if(b.length>a.length&&b.slice(0,a.length).every((c,k)=>c===a[k])){const c=b.at(-1),source=before.seats[i].cards[c]||before.seats[i].seat;fxScene('place',{from:source,to:el,node:fxNode(kind(c)),spin:0,power:1});fxScene('cardAction',{el,kind:'grow',color:colors[kind(c)],sound:false,power:1});fxLocal(el,'cue');}
  }
  if(i===0&&old.phase==='draw'&&old.active===0&&pl.hand.length>prior.hand.length){const cards=pl.hand.filter(c=>!prior.hand.includes(c)).map(fxCard).filter(Boolean);if(cards.length)fxScene('deal',{from:before.deck||shadow.querySelector('[data-deck]'),els:cards,node:fxBack(),flip:false,power:1});}
  else if(i!==0&&old.phase==='draw'&&old.active===i&&pl.hand.length>prior.hand.length){const dest=fxSeat(i);if(dest)fxScene('deal',{from:before.deck||shadow.querySelector('[data-deck]'),els:Array.from({length:Math.min(3,pl.hand.length-prior.hand.length)},()=>dest),node:fxBack(),flip:false,power:1});}
 }
 const harvest=events.filter(e=>e.type==='harvest');for(const e of harvest){const score=fxScore(e.p),field=before.seats[e.p]?.fields.find((r,j)=>old.players[e.p].fields[j].length&&!s.players[e.p].fields[j].length);if(e.gold>0){if(field)fxScene('cardAction',{el:field,kind:'harvest',sound:false,power:1.4});const popup=ctx?.numberMotion?.popup?.(score,e.gold,{art:true,suffix:'골드',size:e.gold>=3?40:28});fxScene('gain',{el:score,from:field,amount:popup?undefined:e.gold,count:e.gold,node:fxImage('gold',24,24)||undefined,power:e.gold>=3?2:1});fxLocal(score,'cue');}else{fxCue(score,'res.loss','#e5a28c','0골드');fxCall('shake',score,3);}}
 // One short negotiation cue per render. A counter is not a second rejection sound.
 const priority={accept:8,reject:7,intercept:6,improved:5,propose:4,competition:3,bid:2,miss:1};
 const e=events.filter(x=>priority[x.type]).sort((a,b)=>priority[b.type]-priority[a.type])[0];if(!e)return;
 const panel=$('trade').querySelector('.panel')||$('feed');
 if(e.type==='accept'){
  const transfer=(from,to,cards)=>{if(!cards?.length)return;const dest=fxSeat(to)?.querySelector('.hand:last-child')||fxSeat(to);const source=before.seats[from]?.seat;if(source&&dest)cards.slice(0,4).forEach((c,i)=>fxCall('fly',{from:before.seats[from]?.cards[c]||source,to:dest,node:fxNode(kind(c)),dur:330,delay:i*65,arc:.18,spin:0,hide:false,trail:false,land:false}));};
  transfer(e.from,e.to,e.give);transfer(e.to,e.from,e.want);fxScene('cardAction',{el:panel.querySelector('h2')||panel,kind:'tradeDeal',text:e.give.length&&e.want.length?'거래 성립':'기부 성립',power:1.5});
 }else if(e.type==='reject'){fxCue(panel,'res.loss','#e5a28c','거절');fxCall('shake',panel,3);}
 else if(e.type==='intercept'||e.type==='improved'||e.depth){fxCue(panel,'ui.tap','#e6be72',e.type==='intercept'?'경쟁 거래':e.type==='improved'?'조건 개선':'역제안');}
 else if(e.type==='competition'){fxCue(panel,'ui.tap','#e6be72','경쟁 입찰');}
 else if(e.type==='miss'){fxCue(panel,'ui.tap','#c5b99d',null);}
 else{fxCue(panel,'card.slide','#d5c18d',null);}
}

function liveCard(p,cast){const base=cast.find(c=>c.id===p.characterId)||{...BeanPersonality.neutral,id:p.characterId||'neutral',color:'#78866c',initial:'AI'};const relations=[...(base.relations||[])];for(const [seats,type] of [[p.allySeats,'ally'],[p.rivalSeats,'rival']])for(const seat of seats||[]){const id=hostPlayers.find(q=>q.seat===seat)?.characterId;if(id&&!relations.some(r=>r.id===id))relations.push({id,type,strength:1});}return {...base,name:p.name||base.name,traits:{...base.traits,...p.traits},relations};}
const {Bohnanza,BeanNegotiator,BeanRoster,boardsBohnanzaCast,BeanMemory,BeanPersonality,BeanStrategy,BeanExchange}=createBohnanzaRuntime(runtime);
(function(){function linesFor(card, gameId, key) {
  const tw = card.gameTweaks && card.gameTweaks[gameId];
  const own = tw && tw.lines && tw.lines[key];
  const arr = (own && own.length ? own : card.lines[key]) || [];
  return arr;
}
// 같은 판에 특정 캐릭터가 있을 때만 하는 대사(withLines). 해당하는 상대가 없거나 대사가 없으면 빈 배열.
function pairLinesFor(card, otherIds, key) {
  const out = [];
  for (const oid of otherIds) { const a = card.withLines && card.withLines[oid] && card.withLines[oid][key]; if (a && a.length) out.push(...a); }
  return out;
}


// Dialogue v2: text selection only; never changes game state, RNG, rules or network traffic.
// Legacy ctx.say remains compatible. New games opt into ctx.dialogue.say for frequency/target controls.
const ID = /^[a-z][a-z0-9-]{1,31}$/;
const EVENT = /^[a-z][a-z0-9._-]{0,79}$/;
const PRIORITIES = new Set(['ambient','normal','high']);
const TARGETS = new Set(['none','optional','required']);
const own = (o,k) => o && Object.prototype.hasOwnProperty.call(o,k) ? o[k] : undefined;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const strings = x => Array.isArray(x) ? [...new Set(x.filter(s=>typeof s==='string'&&s.trim()))] : [];
const validLines = x => Array.isArray(x)&&x.length>0&&x.every(s=>typeof s==='string'&&s.trim()&&s.length<=80);
const bounded = (n,lo,hi,def) => typeof n==='number'&&Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):def;

// Pack format: per-event policies + character lines + explicit directed pair lines.
// Reject malformed packs as a unit; the legacy dialogue remains available.
function validateDialoguePack(pack, gameId, characterIds) {
  const errors=[], ids=new Set(characterIds);
  if(!obj(pack)||pack.schemaVersion!==1||pack.gameId!==gameId||!obj(pack.events)||!ID.test(gameId))return ['invalid dialogue pack header'];
  for(const [key,e] of Object.entries(pack.events)){
    if(!EVENT.test(key)||!obj(e)){errors.push('invalid event '+key);continue;}
    if(e.priority!==undefined&&!PRIORITIES.has(e.priority))errors.push(key+': priority');
    if(e.target!==undefined&&!TARGETS.has(e.target))errors.push(key+': target');
    for(const [k,max] of [['chance',1],['cooldownMs',60000]])if(e[k]!==undefined&&!(typeof e[k]==='number'&&Number.isFinite(e[k])&&e[k]>=0&&e[k]<=max))errors.push(key+': '+k);
    if(e.fallback!==undefined&&(!Array.isArray(e.fallback)||e.fallback.some(k=>typeof k!=='string'||!EVENT.test(k))))errors.push(key+': fallback');
    if(e.lines!==undefined&&!obj(e.lines))errors.push(key+': lines');
    else for(const [id,a] of Object.entries(e.lines||{}))if(!ids.has(id)||!validLines(a))errors.push(key+': lines '+id);
    if(e.pairs!==undefined&&!obj(e.pairs))errors.push(key+': pairs');
    else for(const [id,m] of Object.entries(e.pairs||{})){
      if(!ids.has(id)||!obj(m)){errors.push(key+': pair speaker '+id);continue;}
      for(const [target,a] of Object.entries(m))if(!ids.has(target)||id===target||!validLines(a))errors.push(key+': pair '+id+'/'+target);
    }
    if(e.target==='none'&&Object.keys(e.pairs||{}).length)errors.push(key+': pairs need target');
  }
  return errors;
}
async function loadDialoguePack(entry, characterIds, fetcher=runtime.fetch){
  if(entry?.dialoguePack!==true||!ID.test(entry.id)||typeof fetcher!=='function')return null;
  try{
    const r=await fetcher('games/bohnanza/dialogue/bohnanza.json');
    if(!r.ok)return null;
    const pack=await r.json();
    return validateDialoguePack(pack,entry.id,characterIds).length?null:pack;
  }catch{return null;}
}
function makeDialogue({gameId,players,lookup,pack=null,random=Math.random,now=Date.now}){
  const history=new Map(), spokenAt=new Map(), seen=new Set();
  let lastNormal=-Infinity;
  const player=seat=>players.find(p=>p.seat===seat);
  const isBot=p=>!!(p&&!p.human&&!p.remote&&p.characterId);
  const choose=(seat,arr)=>{
    const all=strings(arr);if(!all.length)return null;
    const recent=history.get(seat)||[];
    let pool=all.filter(s=>!recent.includes(s));
    if(!pool.length)pool=all.filter(s=>s!==recent[0]);
    if(!pool.length)pool=all;
    const idx=Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)||0));
    const text=pool[idx];
    history.set(seat,[text,...recent.filter(s=>s!==text)].slice(0,4));
    return text;
  };
  // Existing games control timing themselves. Preserve old fallback/null behavior and
  // pair probability, but avoid repeating a line when alternatives exist.
  function legacy(seat,key){
    const p=player(seat);if(!isBot(p)||typeof key!=='string')return null;
    const card=lookup(p.characterId);if(!card)return null;
    const others=players.filter(q=>q.seat!==seat&&isBot(q)).map(q=>q.characterId);
    // Old flip7 passes a namespaced target key. Reject a target not seated.
    if(key.startsWith(gameId+'.')&&key.split('.').length>=3){
      const target=key.split('.').at(-1);
      if(!others.includes(target))return null;
      return choose(seat,own(own(card.withLines,target),key));
    }
    const pair=strings(pairLinesFor(card,others,key)), regular=strings(linesFor(card,gameId,key));
    return choose(seat,pair.length&&(!regular.length||random()<.5)?pair:regular);
  }
  // Explicit public event. No implicit fallback by sentiment, no invented opponent.
  // Game supplies targetSeat, optionally eventId (unique per event, per speaker).
  function say(seat,key,options={}){
    const p=player(seat);if(!isBot(p)||typeof key!=='string'||!EVENT.test(key)||!obj(options))return null;
    const card=lookup(p.characterId);if(!card)return null;
    const e=own(pack?.events,key);
    const target=options.targetSeat===undefined?null:player(options.targetSeat);
    if(options.targetSeat!==undefined&&(!target||target.seat===seat))return null;
    if(e?.target==='required'&&!target||e?.target==='none'&&target)return null;
    const targetId=isBot(target)?target.characterId:null;
    const pair=(k)=>targetId?strings(own(own(card.withLines,targetId),gameId+'.'+k+'.'+targetId)).concat(strings(own(own(card.withLines,targetId),k))):[];
    const fallback=[...new Set([key,...(Array.isArray(e?.fallback)?e.fallback:[]),...(typeof options.fallback==='string'?[options.fallback]:[])])];
    let arr=targetId?strings(own(own(e?.pairs,p.characterId),targetId)):[];
    if(!arr.length)arr=pair(key);
    if(!arr.length)arr=strings(own(e?.lines,p.characterId));
    if(!arr.length)for(const k of fallback){
      arr=pair(k);if(!arr.length)arr=strings(linesFor(card,gameId,k));
      if(arr.length)break;
    }
    if(!arr.length)return null;
    const priority=PRIORITIES.has(e?.priority)?e.priority:'normal';
    const time=now(), last=spokenAt.get(seat)??-Infinity;
    const cooldown=bounded(e?.cooldownMs,0,60000,priority==='high'?0:priority==='ambient'?4500:2000);
    const eventId=typeof options.eventId==='string'||typeof options.eventId==='number'?seat+'|'+key+'|'+String(options.eventId):null;
    if(eventId&&seen.has(eventId))return null;
    if(time-last<cooldown||priority!=='high'&&time-lastNormal<(priority==='ambient'?1800:650))return null;
    const chance=bounded(e?.chance,0,1,priority==='ambient'?.35:1);
    if(chance<1&&random()>=chance)return null;
    const text=choose(seat,arr);if(!text)return null;
    spokenAt.set(seat,time);if(priority!=='high')lastNormal=time;
    if(eventId){seen.add(eventId);if(seen.size>512)seen.delete(seen.values().next().value);}
    return text;
  }
  return {legacy,say};
}


runtime.ArchiveDialogue={makeDialogue,validateDialoguePack};})();
;const ArchiveDialogue=runtime.ArchiveDialogue;
runtime.BeanLines={"schemaVersion":1,"gameId":"bohnanza","events":{"offer":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["교환안을 제출합니다.","이 묶음을 검토해 주십시오."],"edel":["제가 먼저 조건을 내겠어요.","먼저 제 조건을 들어 보시죠."],"yuno":["나랑 먼저 바꿔 볼래?","내가 꺼낸 묶음부터 봐 줄래?"],"yukiteru":["어… 이걸로 바꿀 수 있을까?","저기… 먼저 한번 내 봐도 돼?"],"scarlet":["그대와 콩값을 한번 맞춰 보겠소.","내 보따리를 한번 살펴보시오."],"frieren":["이거 바꿀래?","이 묶음은 어때?"],"fern":["교환 조건을 봐 주세요.","제가 내놓을 몫입니다."],"stark":["저기, 이거 바꿔 볼까?","내 것도 한번 볼래?"],"levi":["조건 봐. 바꿀 건가?","내가 내는 건 이쪽이다."],"eren":["좋아, 나랑 바꾸자!","내 조건도 들어 봐!"],"mikasa":["교환하고 싶습니다.","제가 낼 몫입니다."],"erwin":["서로 얻을 몫을 보게.","이 조합이라면 어떤가?"],"shinchan":["콩 바꾸기 가게 열었지롱!","따끈따끈 새 콩 묶음이요!"],"chiikawa":["으… (콩을 내민다)","으으… (묶음을 톡)"],"hachiware":["우리 서로 바꿔 보자!","나도 묶어서 가져왔어!"],"usagi":["야하! (콩을 쓱)","후야! (콩을 나란히)"],"yunseo":["이거 바꿀래!","내 콩도 봐!"],"hitori":["저, 저랑 바꿔 주실래요…?","제, 제가 먼저 올려 봐도 될까요?"],"ryo":["콩 교환. 가격표는 여기.","오늘의 교환 품목."],"kita":["저랑 바꿔 보실래요?","제가 묶어 봤어요. 한번 보세요!"]}},"request":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["이 품종을 요청합니다.","이 콩으로 맞춰 주실 수 있습니까?"],"edel":["이 콩을 포함해 주시겠어요?","대가는 이 품종으로 받겠어요."],"yuno":["난 이 콩이 마음에 들어.","돌려받을 건 이거야."],"yukiteru":["저 콩 말이야, 괜찮을까?","나, 받을 건 이쪽이 좋아."],"scarlet":["내 눈에 든 건 이 콩이오.","그중 내게 올 콩은 이것이오."],"frieren":["음, 이 콩이면 돼.","받을 건 이쪽이 좋아."],"fern":["이쪽 품종이 필요합니다.","대신 이 품종으로 주세요."],"stark":["나 이 콩 받아도 돼?","난 이 콩이면 돼."],"levi":["이 콩을 내놔.","받을 건 이 콩이다."],"eren":["그 콩은 내가 원해!","난 이 콩으로 받을 거야!"],"mikasa":["이 콩을 원합니다.","받고 싶은 품종은 이쪽입니다."],"erwin":["내가 청할 작물은 이거네.","받을 몫은 이쪽으로 정하지."],"shinchan":["내가 찍은 건 이 콩이야!","내가 고른 콩은 요거!"],"chiikawa":["저, 저거…!","아…! (한쪽을 가리킨다)"],"hachiware":["나는 이 콩이면 좋겠어.","돌려받을 건 이 콩이면 돼."],"usagi":["후랴! (저 콩!)","야앗! (원하는 쪽을 톡)"],"yunseo":["나 이거!","요거 받고 싶어."],"hitori":["그 콩을 부탁드려도 될까요…?","저는 이 콩이면 괜찮아요…!"],"ryo":["내 쪽은 이 품종.","정산은 이 콩으로."],"kita":["저는 이 콩이 딱 좋아요!","이 콩으로 맞춰 주실래요?"]}},"gift":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["대가 없이 넘기겠습니다.","반대급부는 필요 없습니다."],"edel":["이번 몫은 양보하겠습니다.","이 몫은 그냥 가져가세요."],"yuno":["그냥 받아. 오늘은 내가 줄게.","선물이야. 잘 키워 봐."],"yukiteru":["그냥 가져가도 돼… 진짜로.","어… 돌려주는 건 없어도 돼."],"scarlet":["빈손으로 받아 가도 좋소.","오늘은 콩값을 받지 않겠소."],"frieren":["그냥 가져가.","값은 됐어."],"fern":["그대로 받아 가세요.","돌려주실 필요는 없어요."],"stark":["받아 가. 대가는 됐어.","대신 뭘 주려고 안 해도 돼."],"levi":["가져가. 대가는 됐다.","됐다. 그냥 가져가."],"eren":["그냥 가져가!","대가는 안 받아!"],"mikasa":["그냥 받으세요.","대가는 바라지 않습니다."],"erwin":["이번 것은 대가 없이 넘기지.","청구할 것은 없네."],"shinchan":["오늘은 공짜 콩이야!","콩 선물 도착했어요!"],"chiikawa":["응…! (그냥 건넨다)","으응. (빈손을 펴 보인다)"],"hachiware":["이건 받아. 그냥 주는 거야.","값은 됐어. 네가 키워 봐!"],"usagi":["훗! (휙 건넨다)","우얏! (빈 손바닥을 편다)"],"yunseo":["이거 줄게. 그냥!","선물이야!"],"hitori":["이건… 그냥 받으셔도 돼요.","아, 답례는 괜찮아요…"],"ryo":["무료야. 오늘만.","무료 샘플. 반납도 없어."],"kita":["이건 선물이에요. 받아 주세요!","그냥 챙겨 가세요!"]}},"accept":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["조건 확인했습니다. 진행하죠.","합의했습니다. 넘기겠습니다."],"edel":["좋아요. 이 조건으로 정하죠.","여기서 확정하겠어요."],"yuno":["응, 그 조건 마음에 들어.","좋아, 약속한 대로 바꿔."],"yukiteru":["그, 그래. 지금 바꾸자.","지금 하자. 나 결정했어."],"scarlet":["좋소. 손을 맞잡읍시다.","이 정도면 장이 섰구려."],"frieren":["응. 지금 바꾸자.","그래. 더 기다릴 필요 없겠네."],"fern":["네. 이 정도면 충분합니다.","계산이 맞네요. 받겠습니다."],"stark":["좋아, 더 고민하면 늦겠어.","결정했어. 바꾸자!"],"levi":["됐다. 거래해.","말 끝났다. 바꿔."],"eren":["지금이다. 거래하자!","됐어, 지금 넘겨!"],"mikasa":["네. 그렇게 하겠습니다.","여기서 확정하죠."],"erwin":["좋네. 이 기회에 확정하지.","미룰 이유가 없군. 바꾸지."],"shinchan":["좋아! 콩 배달 출발!","도장 꾹! 바꾸기 끝!"],"chiikawa":["응! (끄덕)","응응…! (꼭 쥔다)"],"hachiware":["응, 서로 좋겠다!","좋다, 지금 바꾸자!"],"usagi":["우라! (악수)","하! (탁!)"],"yunseo":["응! 바꾸자!","응응, 지금 해!"],"hitori":["네! 마음 바뀌기 전에 할게요.","그럼 저도 마음 정했어요."],"ryo":["응. 결제 끝.","거래 완료. 영수증은 생략."],"kita":["좋아요! 바로 바꿔요.","좋아요, 그렇게 정해요!"]}},"reject":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["이번 조건은 보류합니다.","지금은 받아들이기 어렵습니다."],"edel":["다른 기회를 택하겠어요.","오늘 그 조건은 받지 않겠어요."],"yuno":["응? 그건 싫어.","이번엔 안 넘어갈래."],"yukiteru":["미안, 이건 좀 망설여져.","아, 잠깐. 그건 못 하겠어."],"scarlet":["그 값이라면 더 기다리겠소.","이 흥정엔 손을 떼겠소."],"frieren":["좀 더 기다릴래.","음, 지금은 안 할래."],"fern":["그대로는 어렵습니다.","그 조건으론 곤란해요."],"stark":["으… 그건 좀 겁나는데.","이건 못 받겠어. 미안!"],"levi":["치워. 이대로는 안 해.","그 값엔 안 움직여."],"eren":["그 조건으론 안 갈 거야.","이대로는 못 바꿔!"],"mikasa":["그 조건은 거절합니다.","지금은 어렵습니다."],"erwin":["지금은 보류하는 편이 낫겠군.","지금 그 조건을 택하진 않겠네."],"shinchan":["에이, 그건 안 바꿀래.","오늘은 외상 안 돼요!"],"chiikawa":["으으… (도리도리)","우… (뒤로 한 걸음)"],"hachiware":["이번엔 좀 어려워.","이번 조합은 넘길게."],"usagi":["하아? (고개를 젓는다)","훗… (손을 거둔다)"],"yunseo":["싫어. 이건 안 해.","이건 싫어!"],"hitori":["아… 이번엔 어려울 것 같아요.","죄송한데… 이 조건은 넘길게요."],"ryo":["비싸네. 보류.","가격표가 안 맞아."],"kita":["아쉽지만 이번엔 어려워요.","아쉽네요. 이번엔 넘길게요."]}},"counter":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["교환 수량을 수정했습니다.","바뀐 수량을 확인해 주십시오."],"edel":["이만큼이라면 이야기가 다르죠.","그대로 받기엔 아쉬워요. 이건 어떻죠?"],"yuno":["이렇게 바꾸면 다시 생각할래?","아까보다 이쪽이 더 마음에 들지 않아?"],"yukiteru":["아까 거 말고 이 조건은 어때?","미안, 이만큼으로 바꾸면 어때?"],"scarlet":["한 수 고쳐 불러 보겠소.","그 값에 맞춰 다시 꾸려 보았소."],"frieren":["그러면 이렇게는 어때?","조금 고쳤어. 봐."],"fern":["수량을 다시 맞췄습니다.","처음과 수량이 다릅니다. 살펴보세요."],"stark":["그럼 이 조건으로 다시 가 보자.","잠깐, 다른 식으로 맞춰 봤어."],"levi":["다시 봐. 수량을 바꿨다.","한 번 더 봐. 조건이 달라."],"eren":["다시 낼게. 이러면 어때?","이쪽으로 다시 맞춰 봐!"],"mikasa":["이번 조건을 봐 주세요.","다시 맞췄습니다. 확인해 주세요."],"erwin":["조건을 조정했네. 다시 보게.","서로 내는 몫을 다시 정해 보세."],"shinchan":["잠깐! 새 메뉴 나왔어.","콩 묶음 재포장했지롱!"],"chiikawa":["이, 이렇게…?","아, 앗… (묶음을 고쳐 낸다)"],"hachiware":["이렇게 바꾸면 둘 다 괜찮을까?","조금 바꿨어. 이쪽은 어때?"],"usagi":["얏하! (다른 묶음을 척)","후랴랴! (콩을 바꿔 놓는다)"],"yunseo":["이걸로 다시!","그럼 이거는?"],"hitori":["저기, 수량을 좀 바꿔 봤어요.","저… 아까보다 조금 바꿔 봤어요."],"ryo":["수정 견적. 이 정도.","재견적이야. 처음과 달라."],"kita":["그럼 이 조합은 어떠세요?","조합을 바꿨어요. 다시 봐 주실래요?"]}},"excess":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["지불할 몫이 너무 큽니다."],"edel":["그 대가까지 치르진 않겠어요."],"yuno":["거기까지 달라는 건 욕심이야."],"yukiteru":["그만큼 주면 난 어떡해…"],"scarlet":["콩값이 금값이구려."],"frieren":["그 정도 값어치는 없어."],"fern":["그렇게 많이 내드릴 이유가 없어요."],"stark":["그만큼은 못 내겠어!"],"levi":["너무 떼 가는군."],"eren":["그렇게까지 주진 않아!"],"mikasa":["내줄 몫이 너무 많습니다."],"erwin":["그 대가는 얻을 것보다 크군."],"shinchan":["그 값이면 내 가게 문 닫아!"],"chiikawa":["히익…! (콩을 감싼다)"],"hachiware":["그만큼 내면 좀 힘들어."],"usagi":["푸르르! (손사래)"],"yunseo":["너무 많아!"],"hitori":["그, 그렇게까지 내면 제 밭이…"],"ryo":["그 가격이면 콩이 사치품이야."],"kita":["앗, 그만큼은 부담스러워요."]}},"compete":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["다른 제안도 확인하겠습니다."],"edel":["누구 조건이 더 나은지 보죠."],"yuno":["다른 사람도 끼어들었네?"],"yukiteru":["다른 제안도 있구나… 잠깐만."],"scarlet":["장터에 손님이 더 왔구려."],"frieren":["다른 조건도 나왔네."],"fern":["조건을 나란히 두고 보겠습니다."],"stark":["어어, 또 한 명 왔어."],"levi":["다른 쪽 조건도 보지."],"eren":["나도 여기 있어. 조건 봐!"],"mikasa":["다른 조건을 확인하겠습니다."],"erwin":["다른 제안까지 놓고 판단하지."],"shinchan":["우와, 옆집 가게도 열렸네."],"chiikawa":["와…! (양쪽을 본다)"],"hachiware":["다른 친구 조건도 보자!"],"usagi":["호오? (양쪽을 번갈아 본다)"],"yunseo":["어? 또 있어!"],"hitori":["제안이 둘이나… 잠깐만요."],"ryo":["비교 견적도 도착했네."],"kita":["제안이 더 왔네요. 같이 봐요!"]}},"chosen":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["제 조건이 채택됐군요."],"edel":["이 거래는 제가 가져가겠어요."],"yuno":["후후, 내 쪽으로 왔네."],"yukiteru":["어, 내 걸 골랐어?"],"scarlet":["이 거래는 내게로 흘렀구려."],"frieren":["어라, 내 걸 골랐네."],"fern":["제 조건으로 정해졌네요."],"stark":["내 조건이 통했잖아!"],"levi":["이쪽으로 정해졌군."],"eren":["좋아, 이 거래 잡았어!"],"mikasa":["제 거래가 선택됐습니다."],"erwin":["비교 끝에 내 조건이 남았군."],"shinchan":["헤헤, 우리 가게가 이겼네."],"chiikawa":["앗! (두 손을 든다)"],"hachiware":["와, 내 거 골라 줬네!"],"usagi":["이얏하! (번쩍)"],"yunseo":["내 거 골랐다!"],"hitori":["에… 제 걸 고르셨어요?"],"ryo":["낙찰. 내 콩이 팔렸어."],"kita":["제 걸 골라 주셨네요!"]}},"good":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["필요한 작물을 확보했습니다."],"edel":["원하는 조건을 얻었군요."],"yuno":["이 콩, 결국 내가 받았네."],"yukiteru":["휴, 필요한 게 들어왔어."],"scarlet":["제법 맛깔나는 거래였소."],"frieren":["챙기려던 콩이야."],"fern":["필요한 만큼 챙겼습니다."],"stark":["휴, 원하던 걸 받았어."],"levi":["필요한 몫은 챙겼다."],"eren":["원하던 콩을 챙겼어!"],"mikasa":["필요한 콩을 받았습니다."],"erwin":["필요한 몫을 확보했네."],"shinchan":["요 콩이 내 손에 쏙!"],"chiikawa":["와아…! (콩을 안는다)"],"hachiware":["찾던 콩이야. 고마워!"],"usagi":["우랴! (콩을 낚아챈다)"],"yunseo":["이 콩 받았다!"],"hitori":["다행이다… 이걸 받았네요."],"ryo":["필요한 부품이 들어왔어."],"kita":["딱 찾던 콩이에요!"]}},"concede":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["손실을 감수하겠습니다."],"edel":["이번 양보는 감수하겠어요."],"yuno":["조금 아까워도 이번엔 줄게."],"yukiteru":["좀 아깝지만… 받을게."],"scarlet":["조금 내주고 가볍게 가겠소."],"frieren":["조금 덜 받아도 괜찮아."],"fern":["조금 손해여도 정리하겠습니다."],"stark":["좀 아깝다… 그래도 하자."],"levi":["좀 손해여도 지금 끝내지."],"eren":["좀 잃더라도 밀고 갈 거야."],"mikasa":["조금 잃어도 받아들이겠습니다."],"erwin":["손실을 감수할 때도 있지."],"shinchan":["조금 아깝지만 콜!"],"chiikawa":["으… 응!"],"hachiware":["조금 내줘도 괜찮아."],"usagi":["흠! (힘껏 끄덕)"],"yunseo":["그래도 해 볼래."],"hitori":["조금 아깝지만… 해 볼게요."],"ryo":["손실도 장부에 쓸게."],"kita":["조금 아쉬워도 해 볼게요!"]}},"break":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["협상을 종료합니다."],"edel":["그렇다면 여기까지군요."],"yuno":["그럼 다른 데 알아볼게."],"yukiteru":["아… 이번엔 여기까지 할래."],"scarlet":["흥정은 이쯤에서 접겠소."],"frieren":["음. 다음에 하지."],"fern":["더 청하지 않겠습니다."],"stark":["더 버티긴 어렵겠어."],"levi":["됐어. 흥정 끝이다."],"eren":["됐어. 다음 기회를 잡겠어."],"mikasa":["더 이어가지 않겠습니다."],"erwin":["협상은 여기서 접세."],"shinchan":["가게 잠깐 쉴게!"],"chiikawa":["흐으… (손을 내린다)"],"hachiware":["다음에 다시 맞춰 보자."],"usagi":["휙! (돌아선다)"],"yunseo":["이제 그만할래."],"hitori":["그럼 이쯤에서 물러날게요…"],"ryo":["오늘 영업 끝."],"kita":["다음 기회에 다시 만나요!"]}},"forced":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["밭을 먼저 비우겠습니다."],"edel":["지금 이 밭을 정리하겠어요."],"yuno":["아쉽지만 여기부터 뽑을래."],"yukiteru":["어쩔 수 없네. 이 밭부터…"],"scarlet":["밭 하나를 비울 때로구려."],"frieren":["이 밭은 여기까지야."],"fern":["자리를 비워야겠네요."],"stark":["으악, 밭부터 비워야 해."],"levi":["이 밭부터 비운다."],"eren":["비우자. 더는 못 기다려."],"mikasa":["이 밭을 비웁니다."],"erwin":["다음 재배를 위해 비우지."],"shinchan":["밭아, 자리 좀 비켜 줘!"],"chiikawa":["우… (밭을 비운다)"],"hachiware":["밭 하나 비우고 가자."],"usagi":["후랴! (밭을 비운다)"],"yunseo":["여기 비울래."],"hitori":["아, 여기부터 비워야겠네요."],"ryo":["밭 정리. 공간도 자산이야."],"kita":["다음 콩을 위해 비울게요."]}},"zero":{"priority":"high","target":"optional","cooldownMs":0,"lines":{"rapi":["이번 수확은 0골드입니다."],"edel":["빈손으로 밭을 비웠군요."],"yuno":["한 푼도 없어? 기억해 둘게."],"yukiteru":["아무것도 못 받았네…"],"scarlet":["빈 밭만 남았구려."],"frieren":["아직 일렀나 봐."],"fern":["아직 골드가 안 되는 밭이었어요."],"stark":["골드가 하나도 안 나왔어…"],"levi":["쳇. 한 푼도 안 나왔군."],"eren":["젠장, 너무 일렀어."],"mikasa":["골드는 없습니다. 계속하죠."],"erwin":["수확 없이 자리를 냈군."],"shinchan":["흙만 한 움큼이네…"],"chiikawa":["훌쩍…"],"hachiware":["빈손이네. 다음 밭이 있어."],"usagi":["푸슈…"],"yunseo":["아, 골드 없어."],"hitori":["아직 한 푼도 안 됐는데…"],"ryo":["매출 0. 땅만 남았네."],"kita":["앗, 골드 없이 끝났네요."]}},"bulk":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["수확량이 충분합니다."],"edel":["충분히 기다린 보람이 있군요."],"yuno":["이만하면 한가득이네."],"yukiteru":["와, 이게 다 내 수확이야?"],"scarlet":["오늘 곡간이 든든하겠소."],"frieren":["기다리니까 꽤 모였네."],"fern":["충분히 익었습니다."],"stark":["이 밭이 이만큼이나 줬어!"],"levi":["기다린 만큼은 나왔어."],"eren":["이만큼 모았어!"],"mikasa":["충분히 거뒀습니다."],"erwin":["기다릴 가치가 있었네."],"shinchan":["콩부자 등장!"],"chiikawa":["와아아!"],"hachiware":["와, 여태 모은 게 이만큼이야!"],"usagi":["우라라라!"],"yunseo":["와, 이렇게 많아!"],"hitori":["이만큼 모인 줄 몰랐어요…!"],"ryo":["수확 장부가 두꺼워졌어."],"kita":["와, 기다린 보람이 있어요!"]}},"leader":{"priority":"normal","target":"optional","cooldownMs":0,"lines":{"rapi":["선두와 격차가 더 벌어집니다."],"edel":["선두에게 그 몫까지 줄 순 없어요."],"yuno":["일등한테 또 보태 주기는 싫어."],"yukiteru":["선두한테 더 주면 따라잡기 힘들어."],"scarlet":["앞선 이의 주머니까지 채울 순 없소."],"frieren":["앞서 있는 사람에게는 아까워."],"fern":["지금 선두를 도울 이유는 없어요."],"stark":["선두를 더 밀어 주긴 무서워."],"levi":["앞선 놈까지 밀어 줄 이유는 없어."],"eren":["선두한테 더 줄 생각 없어."],"mikasa":["선두를 더 돕진 않겠습니다."],"erwin":["선두와의 격차를 더 벌릴 순 없네."],"shinchan":["일등한테 보너스는 없어!"],"chiikawa":["으… (선두를 보고 젓는다)"],"hachiware":["일등한테 또 주면 멀어지겠다."],"usagi":["흠! (선두 쪽에 손사래)"],"yunseo":["일등한텐 안 줄래."],"hitori":["선두에 더 드리긴 좀…"],"ryo":["선두 후원은 다음에."],"kita":["지금 선두를 밀어 드리긴 어려워요."]}},"lead":{"priority":"high","target":"optional","cooldownMs":0,"lines":{"rapi":["수확 후 선두입니다."],"edel":["이제 제가 앞섰군요."],"yuno":["이제 내가 앞이네?"],"yukiteru":["어? 나 지금 일등이야?"],"scarlet":["수확 한 번에 자리가 바뀌었구려."],"frieren":["어라. 내가 앞이네."],"fern":["정산해 보니 제가 앞섰네요."],"stark":["잠깐, 나 방금 따라잡았어!"],"levi":["따라잡았다. 다음 밭 봐."],"eren":["드디어 앞질렀어!"],"mikasa":["제가 앞섰습니다."],"erwin":["이 수확으로 순위가 바뀌었군."],"shinchan":["어라, 내가 맨 앞이잖아!"],"chiikawa":["앗…! (앞자리를 가리킨다)"],"hachiware":["우와, 이번엔 내가 앞이야!"],"usagi":["야하아! (앞으로 폴짝)"],"yunseo":["내가 앞이야!"],"hitori":["네? 제가 앞섰다고요?"],"ryo":["매출 순위가 바뀌었네."],"kita":["방금 제가 올라섰어요!"]}},"win":{"priority":"high","target":"optional","cooldownMs":0,"lines":{"rapi":["임무 완료입니다. 수고하셨습니다.","결과는 제가 앞섰습니다."],"edel":["당연한 결과입니다. 하지만 좋은 승부였어요.","이번 판은 제 승리군요."],"yuno":["이겼다! 역시 우리는 운명이야♡","내가 이길 줄 알았지?"],"yukiteru":["이, 이겼어? 내가? ...믿기지가 않네.","다행이다... 나도 가끔은 해내는구나."],"scarlet":["승전을 축하하며 한 잔 하겠소.","이 검에 걸맞은 승리였소."],"frieren":["이겼네. 힘멜이 봤으면 뭐라고 했을까.","음, 기분 나쁘지 않네."],"fern":["이겼습니다. 당연한 결과입니다.","수고하셨습니다."],"stark":["이, 이겼어?! 스승님이 보면 뭐라고 하실까.","해냈다! 햄버그 스테이크로 기념해야지!"],"levi":["당연한 결과다. 정리는 끝났다.","이겼군. 이제 차나 마시고 싶다."],"eren":["이겼다! 이게 자유야!","해냈어! 전부 내 힘으로!"],"mikasa":["이겼어요. ...다행이에요.","이 정도는 해야죠."],"erwin":["승리다. 모두 수고했네.","도박은 이긴 쪽의 것이지."],"shinchan":["이겼다! 엉덩이 춤 출 시간~","액션가면처럼 멋지게 승리!"],"chiikawa":["와아아...! 이겼다...!","(기뻐서 폴짝폴짝)"],"hachiware":["이겼다~! 오늘은 맛있는 거 먹자!","다들 수고했어! 진짜 재밌었다~"],"usagi":["야하~~~!!","(신나서 빙글빙글) 우라!"],"yunseo":["내가 이겼지? 내가 일등!","야호! 나 최고!"],"hitori":["제가요...? 정말요?","으으, 기쁜데 뭐라고 해야 할지..."],"ryo":["이겼네. 상품으로 베이스는 안 줘?","나쁘지 않은 연주였어."],"kita":["해냈어요! 다들 정말 수고 많았어요!","와아, 제가 이겼어요! 정말 재밌었어요!"]}},"lose":{"priority":"high","target":"optional","cooldownMs":0,"lines":{"rapi":["...졌습니다. 다음엔 더 정확하게 하겠습니다.","패배를 인정합니다. 재정비하죠."],"edel":["인정하겠습니다. 단, 재대결은 제가 신청하죠.","오늘은 졌지만, 다음은 다를 겁니다."],"yuno":["...한 판 더. 이번엔 진짜로.","졌어... 한 번만 더 해줘."],"yukiteru":["역시 졌네... 괜찮아, 익숙하니까.","으... 다음엔 좀 더 잘해 볼게."],"scarlet":["졌구려. 술맛이 쓰오.","한 수 배웠소. 다음엔 다를 것이오."],"frieren":["졌네. ...기억해 둘게.","분한 건 아니야. 아마도."],"fern":["졌습니다. ...조금 분하네요.","다음엔 더 빠르게 하겠습니다."],"stark":["졌다... 그래도 끝까지 했으니까 됐지?","으으, 다음엔 도망 안 칠게."],"levi":["쳇... 분하지만 인정하지.","다음엔 깨끗하게 이겨 주지."],"eren":["젠장... 다음엔 반드시 이긴다.","분하다... 한 번만 더!"],"mikasa":["졌어요. 다음엔 지지 않아요.","...분하네요."],"erwin":["졌군. 이 패배에서 배울 것이 있다.","다음엔 더 크게 걸겠네."],"shinchan":["졌지만 괜찮아~ 초코비 먹으면 돼.","엄마한테는 비밀이야..."],"chiikawa":["으아아앙...","...(눈물 그렁그렁)"],"hachiware":["졌지만 재밌었으니까 됐어!","다음엔 더 잘할 수 있을 거야~"],"usagi":["하아...?","뿌르르... (털썩)"],"yunseo":["나 그만할래...","이건 연습이었어! 다시 해!"],"hitori":["역시... 그래도 끝까지 했으니까요.","다음에는 혼자 좀 더 연습해 올게요."],"ryo":["졌네. 그래도 지루하진 않았어.","실험은 실패. 다음 판에서 다시."],"kita":["아쉽지만 즐거웠어요! 또 해요!","다음에는 더 잘할 수 있게 연습할게요!"]}},"intercept":{"priority":"high","target":"optional","lines":{"rapi":["제시한 조건으로 거래를 확보했습니다."],"edel":["마지막에 제 조건을 택하셨군요."],"yuno":["결국 나랑 바꿨네?"],"yukiteru":["어, 마지막에 나로 바뀐 거야?"],"scarlet":["마지막 손님이 내게 왔구려."],"frieren":["결국 내 쪽이네."],"fern":["조건을 고친 보람이 있네요."],"stark":["다른 데 갈 뻔했잖아! 잡았다!"],"levi":["거래는 이쪽으로 넘어왔다."],"eren":["좋아! 마지막에 내가 잡았어!"],"mikasa":["제 쪽으로 거래가 넘어왔습니다."],"erwin":["마지막 선택이 달라졌군."],"shinchan":["옆집 손님이 우리 집에 왔네!"],"chiikawa":["앗…! (콩을 받아 안는다)"],"hachiware":["와, 결국 우리끼리 바꿨어!"],"usagi":["이얏! (가슴을 톡톡)"],"yunseo":["나랑 바꿨다!"],"hitori":["마, 마지막에 저를 골라 주셨어요…!"],"ryo":["단골 이동. 오늘은 내 쪽."],"kita":["결국 저랑 바꿨네요! 고마워요!"]}}}};
;const BeanLines=runtime.BeanLines;
'use strict';
const B=Bohnanza,$=id=>shadow.getElementById(id),kind=c=>B.CARDS[c],bean=k=>B.BEANS[k].name;
const colors={blue:'#365e9d',chili:'#a75134',stink:'#796546',green:'#397845',soy:'#917124',black:'#48464e',red:'#ac4550',garden:'#698264'};
let table,chat,names=[],feed=[],timer,paused=false,mode='',done=false,partner=1,give=new Set(),ask=[],chosen=null,notice='',hadTurn=0;
const button=(text,fn,off=false,active=false)=>'<button data-ui-role="'+(fn==='respond(false)'?'button-danger':active||fn==='send()'?'button-primary':'button-secondary')+'" data-click="'+fn+'" '+(off?'disabled ':'')+'class="'+(active?'primary':'')+'">'+text+'</button>';
const facts=arr=>{const c={};for(const k of arr)c[k]=(c[k]||0)+1;return Object.entries(c).map(([k,n])=>bean(k)+' '+n+'장').join(' + ')||'없음';};
const person=p=>esc(names[p]||'나');
const tags={offer:'제안',request:'콩 요청',gift:'기부 제안',counter:'역제안',accept:'수락',good:'거래 성립',reject:'거절',excess:'과한 요구',compete:'경쟁 제안',intercept:'경쟁 거래 성사',chosen:'거래 상대 선택',concede:'양보',break:'협상 결렬',forced:'강제 수확',zero:'0골드 수확',bulk:'대량 수확',leader:'선두 견제',lead:'선두 역전',win:'승리',lose:'패배'};
function setup(){
 if(ctx){$('n').value=String(hostPlayers.length);$('n').disabled=true;return;}
 const hostBots=(window.boardArchiveContext?.players||[]).filter(p=>!p.human&&!p.remote).sort((a,b)=>a.seat-b.seat).map(p=>p.characterId);

 const saved=[...shadow.querySelectorAll('#settings select')].map(e=>e.value);
 $('settings').innerHTML=Array.from({length:+$('n').value-1},(_,i)=>'<label>상대 '+(i+1)+' <select>'+BeanRoster.map(c=>'<option value="'+c.id+'" '+((saved[i]||hostBots[i]||['rapi','ryo','kita','usagi'][i])===c.id?'selected':'')+'>'+c.name+'</option>').join('')+'</select></label>').join('');
}
function clearDraft(){mode='';give.clear();ask=[];}
function news(e){
 if(e.privateTo&&!e.privateTo.includes(0))return;
 if(!(e.type==='reject'&&e.reason==='조건 조정'))fxEvents.push(e);
 let key='',p=e.p??e.from,target,detail='';
 if(e.type==='propose'||e.type==='bid'){
   key=e.depth?'counter':!e.ask.length?'gift':e.ask.length&&e.id%2?'request':'offer';target=e.to;
   detail=person(e.to)+'에게 '+facts(e.give.map(kind))+' 제공 · '+facts(e.ask)+' 요청';
 }else if(e.type==='accept'||e.type==='reject'){
    if(e.reason==='조건 조정'&&e.type==='reject')return;
   p=e.to;target=e.from;
   key=e.type==='accept'?(e.reason==='손실 감수'?'concede':e.depth?'good':'accept'):
       e.reason==='선두 견제'?'leader':e.reason==='과한 요구'?'excess':e.depth?'break':'reject';
   detail=person(e.from)+'의 제안 · 받는 콩 '+facts(e.give.map(kind))+' / 주는 콩 '+facts(e.ask);
 }else if(e.type==='competition'){key='compete';detail=e.seats.map(person).join(' · ');}
 else if(e.type==='intercept'){key='intercept';target=e.to;detail='경쟁 중 개선한 조건으로 '+person(e.p)+'의 거래가 성사됐어.';}
 else if(e.type==='chosen'){detail=person(e.to)+'가 조건을 검토하기로 선택';target=e.to;}
 else if(e.type==='improved'){key='counter';target=e.to;detail='경쟁 중 조건 변경 · 제공 '+facts(e.before.give)+' → '+facts(e.give.map(kind))+' / 요청 '+facts(e.before.ask)+' → '+facts(e.ask);}
 else if(e.type==='harvest'){key=e.gold===0?'zero':e.gold>=3?'bulk':e.forced?'forced':'';detail=bean(e.k)+' '+e.count+'장 · '+e.gold+'골드';}
 else if(['win','lose','lead'].includes(e.type)){key=e.type;detail=e.coins===undefined?'':e.coins+'골드';}
 else if(e.type==='miss'){detail='요청 묶음을 제공할 수 없어.';p=e.from;}
 else return;
 const options={eventId:e.id};if(target!==undefined&&target!==p)options.targetSeat=target;
 const voice=key&&chat&&p!==0?chat.say(p,key,options):null;
 const message={turn:e.turn,p,tag:tags[key]||'확인',detail,voice};
 feed.unshift(message);if(feed.length>90)feed.pop();
 if(!ctx)window.dispatchEvent(new CustomEvent('boardarchive:bohnanza',{detail:{turn:e.turn,seat:p,key,tag:message.tag,text:detail,voice:voice||null}}));
}
function newGame(){
 const ids=ctx?hostPlayers.slice(1).map(p=>p.characterId):[...shadow.querySelectorAll('#settings select')].map(s=>s.value);
 if(new Set(ids).size!==ids.length){$('msg').textContent='같은 캐릭터가 두 자리에 있어. 한 명을 바꿔 줘.';return;}
 clearTimeout(timer);fxReset(!restoring);sent=false;const cast=boardsBohnanzaCast(window.boardArchiveContext,BeanRoster);
 const seats=[{card:BeanPersonality.neutral},...ids.map((id,i)=>({card:ctx?liveCard(hostPlayers[i+1],cast):cast.find(c=>c.id===id)}))];
 names=ctx?hostPlayers.map((p,i)=>p.name|| (i===0?'나':seats[i].card.name)):['나',...seats.slice(1).map(s=>s.card.name)];
 chat=ctx?.dialogue?{say:(seat,key,opt)=>ctx.dialogue.say(hostPlayers[seat].seat,key,{...opt,...(opt.targetSeat===undefined?{}:{targetSeat:hostPlayers[opt.targetSeat].seat})})}:ArchiveDialogue.makeDialogue({gameId:'bohnanza',players:seats.map((s,i)=>({seat:i,human:i===0,characterId:s.card.id})),lookup:id=>{const c=BeanRoster.find(x=>x.id===id);return c&&{...c,lines:{win:c.win,lose:c.lose}};},pack:BeanLines});
 table=new BeanExchange(B.start({count:seats.length,seed:ctx?(ctx.rng?.int?.(2147483646)??Date.now())+1:+$('seed').value,names}),seats,{human:0,onEvent:news});
 feed=[];done=false;paused=false;hadTurn=0;notice='';chosen=null;partner=1;clearDraft();render();
}
function pauseGame(){paused=!paused;render();}
function doAction(a){try{table.act({player:0,...a});chosen=null;notice='';render();}catch(e){notice=e.message;render();}}
function endTrade(){if(table.s.active!==0||table.s.offer)return;table.bids=[];clearDraft();table.act({type:'endTrade',player:table.s.active});done=false;notice='';render();}
function next(){
 if(paused||mode)return;
 const s=table.s;
 if(s.phase==='trade'){if(done&&!s.offer&&s.active!==0){table.act({type:'endTrade',player:s.active});done=false;}else{const r=table.step();done=r==='done';}}
 else if(s.phase==='draw')table.act({type:'draw',player:s.active});
 else if(s.phase==='plant')table.act(table.otherAction(s.active));
 else if(s.phase==='pending'){const p=s.players.findIndex((pl,i)=>i>0&&pl.pending.length);if(p>0)table.act(table.otherAction(p));}
 render();
}
function draft(which){
 const s=table.s,o=s.offer;
 mode=which;partner=o?.from??(s.active===0?partner:s.active);
 give=new Set(which==='counter'?o.want:[]);ask=which==='counter'?o.give.map(kind):[];notice='';render();
}
function toggle(c){give.has(c)?give.delete(c):give.add(c);render();}
function add(k){ask.push(k);render();}
function send(){
 const s=table.s,offer=s.offer;
 try{
 const i={from:0,to:s.active||partner,give:[...give],request:[...ask]};
 if(mode==='public'){if(table.bids.some(b=>b.player===0))return;table.postBid(i);clearDraft();notice='공개 제안에 참여했어.';render();return;}
 if(mode==='counter'&&i.give.map(kind).sort().join()===offer.want.map(kind).sort().join()&&[...i.request].sort().join()===offer.give.map(kind).sort().join()){notice='기존 조건에서 콩 종류나 수량을 바꿔 줘.';render();return;}
 const a=table.prepare(i,mode==='counter'?offer.give:[]);
 if(!a){notice='요청한 콩을 전부 받을 수 없어. 조건을 바꿔 봐.';render();return;}
 if(mode==='counter'){if(!table.answer('counter',a)){notice='이 협상의 역제안 횟수를 다 썼어.';render();return;}}
 else {table.previous=null;table.depth=0;table.competing=false;table.bids=[];table.picked=true;table.backup=[];table.send(a);}
 clearDraft();notice='';render();
 }catch(err){notice=err.message;render();}
}
function respond(yes){if(table.s.offer?.to!==0)return;table.answer(yes?'accept':'reject');clearDraft();notice='';render();}
function selectBid(i){if(table.s.active!==0||table.picked!=='waiting')return;const ok=table.choose(i);notice=ok?'':'요청 수량을 채울 수 없어.';render();}
function tiles(cards,fn=null,selected=()=>false){return '<div class="hand">'+cards.map((c,i)=>{const k=kind(c),tag=fn?'button':'div',arted=hasBeanArt(k);return '<'+tag+' class="bean '+(arted?'art-card '+(!art.frame?'no-frame ':''):'')+(selected(c)?'on':'')+'" data-bean="'+c+'" title="'+esc(beanDesc(k))+'" aria-label="'+esc(beanDesc(k))+'" style="--c:'+colors[k]+';'+beanArtStyle(k)+'" '+(fn?'data-click="'+fn(c,i)+'"':'')+'>'+(arted?beanFront(k):'<b>'+B.BEANS[k].count+'</b>'+bean(k)+'<small>'+B.BEANS[k].thresholds.map(x=>x??'·').join('/')+'</small>')+'</'+tag+'>';}).join('')+'</div>';}
function panel(pl,p){
 const s=table.s,mine=p===0,card=s.phase==='plant'&&s.active===0?pl.hand[0]:s.phase==='pending'?(pl.pending.includes(chosen)?chosen:pl.pending[0]):null;
 const controls=!s.offer&&mode===''&&!(s.phase==='trade'&&table.bids.length);
 const badge='<span data-ui-role="'+(s.active===p?'avatar-active':'avatar-frame')+'" data-avatar="'+p+'" class="badge" style="--c:'+table.seats[p].card.color+'">'+table.seats[p].card.initial+'</span>';
 return '<section data-ui-role="panel-player" data-seat="'+p+'" class="panel '+(s.active===p?'active':'')+'"><h2>'+badge+person(p)+' · <span data-ui-role="counter-score" data-score class="'+(art.gold?'gold-icon':'')+'">'+'<span data-ba-major="score-total" data-ba-value="'+pl.coins.length+'">'+pl.coins.length+'</span>골드</span></h2><div class="fields">'+pl.fields.map((f,j)=>'<div data-field="'+j+'" class="field '+(art.field?'has-field-art':'')+'">'+fieldContents(f,j)+(mine?'<div class="btns">'+button('심기',"plant("+j+")",!card||!B.legalFields(s,0,card).includes(j)||!controls)+button('수확',"doAction({type:\'harvest\',field:"+j+"})",!B.canHarvest(s,0,j)||!controls)+'</div>':'')+'</div>').join('')+'</div><p class="muted">손패 '+pl.hand.length+'장'+(mine?' · 왼쪽부터 심기':' · 비공개')+'</p>'+(mine?tiles(pl.hand):'')+(pl.pending.length?'<b>의무 재배</b>'+tiles(pl.pending,mine?c=>"chosen='"+c+"';render()":null,c=>mine&&c===(chosen||pl.pending[0])):'')+'</section>';
}
function plant(i){const s=table.s,c=s.phase==='plant'?s.players[0].hand[0]:chosen||s.players[0].pending[0];doAction({type:s.phase==='plant'?'plantHand':'plantPending',card:c,field:i});}
function trade(){
 const s=table.s;if(s.phase!=='trade')return '';
 let html='<section data-ui-role="panel-standard" class="panel"><h2>'+person(s.active)+'의 콩 시장</h2>'+tiles(s.market);
 if(mode){
 const editable=s.active===0&&mode!=='counter';
 html+='<h3>'+({counter:'역제안 작성',public:'공개 제안 작성',direct:'거래 제안 작성'}[mode])+'</h3>'+(editable?'<select data-change="partner=+this.value;render()">'+names.slice(1).map((n,i)=>'<option value="'+(i+1)+'" '+(partner===i+1?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':'<p>상대 · '+person(s.active||partner)+'</p>');
 html+='<b>내가 줄 콩</b>'+tiles(B.tradable(s,0),c=>"toggle('"+c+"')",c=>give.has(c))+'<b>받고 싶은 콩</b><div class="btns">'+Object.keys(B.BEANS).map(k=>button(bean(k),"add('"+k+"')",ask.length>=8)).join('')+'</div><div class="btns">'+ask.map((k,i)=>button(bean(k)+' ×','ask.splice('+i+',1);render()')).join('')+'</div>'+button('보내기','send()',!give.size&&!ask.length,true)+button('작성 취소','clearDraft();render()');
 }else if(s.offer){
 const o=s.offer;if(o.to===0){
 html+='<h3>'+person(o.from)+(table.depth?'의 '+table.depth+'차 역제안':'의 거래 제안')+'</h3><div class="compare"><div>내가 받을 콩'+tiles(o.give)+'</div><div>내가 줄 콩'+tiles(o.want)+'</div></div>';
 const prev=table.previous;if(prev)html+='<p class="ribbon">직전 조건 · 내가 받을 콩 '+facts(prev.to===0?prev.give:prev.ask)+' / 줄 콩 '+facts(prev.to===0?prev.ask:prev.give)+'</p>';
 html+='<div class="btns">'+button('수락','respond(true)',false,true)+button('거절','respond(false)')+button('역제안',"draft('counter')",!table.allowedCounter(0))+'</div>';
 }else html+='<p>'+person(o.to)+'가 조건을 검토하고 있어.</p>'+(o.from===0?button('제안 취소',"table.act({type:'cancel',player:0});table.depth=0;table.previous=null;notice='제안을 취소했어.';render()"):'');
 }else{
 if(table.bids.length){
 html+='<h3>공개 제안 비교</h3>'+table.bids.map((b,i)=>'<div class="bid">'+person(b.player)+' · 제공 '+facts(b.give.map(kind))+' / 요청 '+facts(b.request)+(s.active===0&&table.picked==='waiting'?button('이 조건 보기','selectBid('+i+')'):'')+'</div>').join('');
 }
 if(table.picked==='waiting')html+=button('모두 넘기기',"table.bids=[];table.picked=true;render()");
 html+='<div class="btns">'+button('직접 제안',"draft('direct')")+((s.active!==0&&!table.repriced&&!table.picked&&table.jobs?.some(j=>j.compare)&&!table.bids.some(b=>b.player===0))?button('공개 입찰',"draft('public')"):'')+(s.active===0?button('협상 종료','endTrade()',false,done):'')+'</div><small>'+(done?(s.active===0?'남은 제안이 없어. 직접 제안하거나 협상을 끝내.':'상대가 곧 협상을 종료해. 마지막 제안을 할 수 있어.'):paused?'협상이 일시정지됐어.':'상대들이 차례로 조건을 내고 있어.')+'</small>';
 }
 return html+'</section>';
}
function render(){
 clearTimeout(timer);const s=table.s,p=s.active,fxBefore=fxCapture();
 if(s.phase==='trade'&&hadTurn!==s.turn){table.opened();hadTurn=s.turn;done=false;}
 const ph={plant:'손패 심기',trade:'협상',pending:'의무 재배',draw:'보충',ended:'최종 순위'};
 $('status').innerHTML='<b>'+s.turn+'턴 · '+person(p)+' · '+ph[s.phase]+'</b> <small><span data-deck class="'+(art.back?'deck-art':'')+'">덱 '+s.deck.length+'장</span> · 소진 '+s.exhaustions+'/3</small> '+(s.phase==='plant'&&p===0?button('두 번째 재배 생략',"doAction({type:'endPlant'})",!s.planted):'')+(s.phase==='draw'&&p===0?button('3장 보충',"doAction({type:'draw'})"):'')+(s.ranking?s.ranking.map((r,i)=>'<div>'+(i+1)+'위 '+person(r.player)+' · '+r.coins+'골드</div>').join(''):'');
 $('trade').innerHTML=trade();$('mine').innerHTML=panel(s.players[0],0);$('bots').innerHTML=s.players.slice(1).map((pl,i)=>panel(pl,i+1)).join('');ctx?.numberMotion?.paintSlots?.($('mine'));ctx?.numberMotion?.paintSlots?.($('bots'));
 $('feed').innerHTML=feed.slice(0,28).map(e=>'<div class="entry"><small>'+e.turn+'턴 · '+person(e.p)+'</small> <b>'+e.tag+'</b><div class="fact">'+e.detail+'</div>'+(e.voice?'<div class="voice" data-ui-role="bubble-speech">“'+esc(e.voice)+'”</div>':'')+'</div>').join('');
 $('actions').textContent=s.log.slice(-30).reverse().map(e=>e.turn+'턴 · '+e.message).join(' / ');$('msg').textContent=notice;$('pause').textContent=paused?'재개':'일시정지';
 const auto=s.phase==='trade'?(s.offer?s.offer.to!==0:(done?s.active!==0:table.picked!=='waiting')):s.phase==='pending'?s.players.slice(1).some(p=>p.pending.length):s.phase!=='ended'&&p!==0;
 if(auto&&!paused&&!mode&&!dead)timer=setTimeout(next,s.phase==='trade'?(done?2200:480):320);
 if(ctx){paintAvatars();persist();if(s.phase==='ended'&&!sent)$('status').insertAdjacentHTML('beforeend',button('결과 기록','finishGame()',false,true));}
 fxAfter(s,fxBefore);
}
// The first render calls paintAvatars synchronously through newGame.
let localStandingTurn=null;
if(ctx?.net)return mountNetwork();
setup();newGame();restore();



function mountNetwork(){
 const net=ctx.net,authority=net.role==='host',guest=!authority,me=guest?net.seat:hostPlayers.find(p=>p.human)?.seat??0,offs=[],remote=i=>authority&&net.isRemote(i);
 let st=authority?N.newGame({players:hostPlayers,rng:ctx.rng}):net.view,v=null,waiting=false,lost=!!net.lost,lastRev=guest?net.rev:-1,finished=false,networkTimer=null,actions=[],draftMode='',draftGive=new Set(),draftAsk=[],draftTo=(me+1)%hostPlayers.length,draftNotice='';
 const playerName=i=>esc(hostPlayers[i]?.name||'플레이어 '+(i+1));
 shadow.querySelector('details').hidden=true;$('pause').hidden=true;for(const b of shadow.querySelectorAll('[data-click="newGame()"]'))b.hidden=true;
 const resetDraft=()=>{draftMode='';draftGive.clear();draftAsk=[];draftNotice='';};
 const sendAction=a=>{
  if(dead||waiting||lost||v.decision.seat!==me||v.decision.auto)return false;
  if(guest){waiting=net.move(a);if(waiting)resetDraft();renderNet();return waiting;}
  return apply(me,a);
 };
 function apply(seat,a,internal=false){
  if(!authority||dead||N.currentSeat(st)!==seat||(!internal&&!N.remoteMoveOK(st,seat,a)))return false;
  if(!N.applyMove(st,a,ctx.rng))return false;
  resetDraft();net.publish(st);renderNet();pumpNet();return true;
 }
 function pumpNet(){
  clearTimeout(networkTimer);if(!authority||dead||N.isOver(st))return;
  const d=N.decision(st);if(!d.auto&&(d.seat===me||remote(d.seat)))return;
  const serial=st.serial;networkTimer=setTimeout(()=>{if(dead||N.isOver(st)||st.serial!==serial)return;const now=N.decision(st);if(!now.auto&&(now.seat===me||remote(now.seat)))return;
   const p=hostPlayers[now.seat],a=N.botChoose(st,p?.traits||{},ctx.rng,{seat:now.seat}).move;
   if(!apply(now.seat,a,true)){draftNotice='AI 행동 검증 실패';renderNet();}
  },ctx.delay?.(d.auto?300:550)??(d.auto?300:550));
 }
 function action(label,fn,off=false,primary=false){const id=actions.push(fn)-1;return button(label,String(id),off,primary);}
 function tileChoice(cards,fn,selected=()=>false){return tiles(cards,(card,i)=>String(actions.push(()=>fn(card,i))-1),selected);}
 function finishNet(){
  if(finished||!v?.board.ranking)return;
  const res=guest?net.result:N.result(st);if(!res){draftNotice='방장 결과 확정 대기';renderNet();return;}
  finished=true;ctx.standingAvatars?.finish(res);ctx.finish?.(res);
 }
 let netStandingTurn=null,lastFxView=null;
 function renderNet(){
  if(dead)return;
  v=authority?N.viewFor(st,me):st;if(!v)return;const previous=lastFxView,changed=previous&&v.serial===previous.serial+1;lastFxView=v;
  const s=v.board,d=v.decision;const shown=s.phase==='ended'||d.auto?null:hostPlayers[d.seat]?.seat??null;if(shown!==netStandingTurn){if(netStandingTurn!==null)ctx.standingAvatars?.set(netStandingTurn,0);netStandingTurn=shown;if(shown!==null)ctx.standingAvatars?.set(shown,2);}const own=!lost&&!waiting&&!d.auto&&d.seat===me&&s.phase!=='ended',mine=s.players[me];
  const ph={plant:'손패 심기',trade:'협상',pending:'의무 재배',draw:'보충',ended:'최종 순위'};
  actions=[];names=hostPlayers.map(p=>p.name);
  const status=s.phase==='ended'?'게임 종료':lost?'연결 끊김':waiting?'행동 확인 중':d.auto?'협상 진행 중':playerName(d.seat)+' 결정 중';
  $('status').innerHTML='<b>'+s.turn+'턴 · '+playerName(s.active)+' · '+ph[s.phase]+'</b> <small><span data-deck class="'+(art.back?'deck-art':'')+'">덱 '+s.deckCount+'장</span> · 소진 '+s.exhaustions+'/3 · '+status+'</small>';
  function seatPanel(pl,i){
   const local=i===me,badge='<span class="badge" data-ui-role="'+(s.phase!=='ended'&&!d.auto&&d.seat===i?'avatar-active':'avatar-inactive')+'" data-avatar="'+i+'">P'+(i+1)+'</span>';
   const fields=pl.fields.map((f,j)=>{
    let ctrl='';
    if(local&&own){for(const a of v.moves.filter(a=>a.field===j)){
     const label=a.type==='harvest'?'수확':a.type==='plantHand'?'맨 앞 콩 심기':a.type==='plantPending'?bean(kind(a.card))+' 심기':'';
     if(label)ctrl+=action(label,()=>sendAction(a));
    }}
    return '<div class="field '+(art.field?'has-field-art':'')+'" data-field="'+j+'">'+fieldContents(f,j)+'<div class="btns">'+ctrl+'</div></div>';
   }).join('');
   return '<section class="panel '+(d.seat===i?'active':'')+'" data-ui-role="panel-player" data-seat="'+i+'"><h2>'+badge+playerName(i)+' · <span data-ui-role="counter-score" data-score class="'+(art.gold?'gold-icon':'')+'">'+pl.coinCount+'골드</span></h2><div class="fields">'+fields+'</div><p class="muted">손패 '+pl.handCount+'장'+(local?' · 왼쪽부터 심기':' · 비공개')+'</p>'+(local?tiles(pl.hand):'')+(pl.pending.length?'<b>의무 재배</b>'+tiles(pl.pending):'')+'</section>';
  }
  $('mine').innerHTML=seatPanel(mine,me);$('bots').innerHTML=s.players.map((p,i)=>i===me?'':seatPanel(p,i)).join('');
  for(const el of shadow.querySelectorAll('[data-avatar]')){const avatar=ctx.avatar?.(+el.dataset.avatar,ctx.ui?.theme?'css':38);if(avatar instanceof Node){el.replaceChildren(avatar);paintCardUiPortrait(el.closest('[data-ui-role="panel-player"]'),avatar);}}
  let tradeHtml='';
  if(s.phase==='trade'){
   tradeHtml='<section class="panel" data-ui-role="panel-standard"><h2>'+playerName(s.active)+'의 콩 시장</h2>'+tiles(s.market);
   if(s.offer){const o=s.offer;tradeHtml+='<p>'+playerName(o.from)+' → '+playerName(o.to)+'</p>';
    if(o.to===me||o.from===me)tradeHtml+='<div class="compare"><div>제공'+tiles(o.give)+'</div><div>요청'+tiles(o.want)+'</div></div>';
    else tradeHtml+='<p>제공 '+facts(o.give)+' / 요청 '+facts(o.want)+'</p>';
   }
   if(v.bids.length)tradeHtml+='<h3>공개 제안 비교</h3>'+v.bids.map((b,i)=>'<div class="bid">'+playerName(b.player)+' · 제공 '+facts(b.give)+' / 요청 '+facts(b.request)+(own&&d.kind==='trade'&&v.canChooseBid?action('이 조건 보기',()=>sendAction({type:'chooseBid',index:i})): '')+'</div>').join('');
   if(own&&draftMode){
    const allowedTargets=s.active===me?s.players.map((_,i)=>i).filter(i=>i!==me):[s.active];
    if(draftMode==='counter')draftTo=s.offer.from;else if(!allowedTargets.includes(draftTo))draftTo=allowedTargets[0];
    tradeHtml+='<h3>'+({counter:'역제안 작성',bid:'공개 입찰',offer:'직접 거래'}[draftMode])+'</h3>';
    if(draftMode!=='counter'&&allowedTargets.length>1)tradeHtml+='<div class="btns">'+allowedTargets.map(i=>action(playerName(i),()=>{draftTo=i;renderNet()},false,draftTo===i)).join('')+'</div>';
    tradeHtml+='<b>내가 줄 콩</b>'+tileChoice([...mine.hand,...(s.active===me?s.market:[])],card=>{draftGive.has(card)?draftGive.delete(card):draftGive.add(card);renderNet()},card=>draftGive.has(card))+'<b>받고 싶은 콩</b><div class="btns">'+Object.keys(B.BEANS).map(k=>action(bean(k),()=>{draftAsk.push(k);renderNet()},draftAsk.length>=8)).join('')+'</div><div class="btns">'+draftAsk.map((k,i)=>action(bean(k)+' ×',()=>{draftAsk.splice(i,1);renderNet()})).join('')+'</div>';
    tradeHtml+=action('보내기',()=>sendAction({type:draftMode,to:draftTo,give:[...draftGive],request:[...draftAsk]}),!draftGive.size&&!draftAsk.length,true)+action('작성 취소',()=>{resetDraft();renderNet()});
   }else if(own){
    if(d.kind==='offer'){tradeHtml+=action('수락',()=>sendAction({type:'accept'}),false,true)+action('거절',()=>sendAction({type:'reject'}));if(v.canCounter)tradeHtml+=action('역제안',()=>{draftMode='counter';draftTo=s.offer.from;draftGive=new Set(s.offer.want);draftAsk=s.offer.give.map(kind);renderNet()});}
    if(d.kind==='bid'||d.kind==='trade'){
     tradeHtml+=action(d.kind==='bid'?'공개 입찰':'직접 제안',()=>{draftMode=d.kind==='bid'?'bid':'offer';renderNet()});
     if(d.kind==='bid')tradeHtml+=action('입찰 건너뛰기',()=>sendAction({type:'passBid'}));
     else {if(v.canChooseBid)tradeHtml+=action('입찰 모두 넘기기',()=>sendAction({type:'skipBids'}));tradeHtml+=action('협상 종료',()=>sendAction({type:'endTrade'}),false,true);}
    }
   }
   tradeHtml+='</section>';
  }
  $('trade').innerHTML=tradeHtml;
  if(own&&s.phase!=='trade')for(const a of v.moves.filter(a=>a.field===undefined))$('status').insertAdjacentHTML('beforeend',action(a.type==='endPlant'?'두 번째 재배 생략':a.type==='draw'?'3장 보충':a.type,()=>sendAction(a),false,true));
  if(s.ranking){$('status').insertAdjacentHTML('beforeend',s.ranking.map((r,i)=>'<div>'+(i+1)+'위 '+playerName(r.player)+' · '+r.coins+'골드</div>').join('')+action('결과 기록',finishNet,false,true));}
  $('feed').innerHTML=v.events.slice(-28).reverse().map(e=>'<div class="entry"><small>'+e.turn+'턴 · '+playerName(e.p??e.from??s.active)+'</small> <b>'+esc(e.label)+'</b><div class="fact">'+esc(e.detail)+'</div></div>').join('');
  $('actions').textContent=s.log.slice(-30).reverse().map(e=>e.turn+'턴 · '+e.message).join(' / ');$('msg').textContent=draftNotice;
  ctx.numberMotion?.paintSlots?.($('mine'));ctx.numberMotion?.paintSlots?.($('bots'));
  if(changed){const old=previous.board,event='bn:'+v.serial;for(let i=0;i<s.players.length;i++){const p=s.players[i],o=old.players[i];for(let j=0;j<p.fields.length;j++){const el=fxField(i,j),a=o.fields[j],b=p.fields[j];if(!el||!a||!b)continue;if(b.length>a.length)fxScene('cardAction',{el,kind:'grow',sound:false,eventId:event+':plant:'+i+':'+j});else if(a.length&&!b.length)fxScene('cardAction',{el,kind:'harvest',sound:false,eventId:event+':harvest:'+i+':'+j});}const delta=p.coinCount-o.coinCount,el=fxScore(i);if(delta&&el){ctx.numberMotion?.popup?.(el,delta,{art:true,suffix:'골드',size:28});fxScene('cardAction',{el,kind:delta>0?'cashAward':'consume',eventId:event+':gold:'+i});}if(p.pending.length>o.pending.length&&s.phase==='trade'){const el=fxSeat(i)?.querySelector('.hand:last-child [data-bean]');if(el)fxScene('cardAction',{el,kind:'tradeDeal',sound:false,eventId:event+':trade:'+i});}}}
 }
 function click(e){const node=e.target.closest('[data-click]');if(!node||node.disabled||dead)return;const fn=actions[Number(node.dataset.click)];if(typeof fn==='function'){try{fxCall('sfx','ui.tap');fn()}catch(err){draftNotice=err.message;renderNet()}}}
 shadow.addEventListener('click',click);
 if(authority){
  offs.push(net.onMove((seat,a)=>remote(seat)&&apply(seat,a)),net.on('lost',()=>{N.updatePlayers(st,hostPlayers);net.refreshState(st);renderNet();pumpNet()}),net.on('restored',()=>{N.updatePlayers(st,hostPlayers);net.refreshState(st);renderNet();pumpNet()}));
  net.publish(st);
 }else{
  offs.push(net.on('view',(next,rev)=>{if(dead||rev<lastRev)return;const changed=rev>lastRev;lastRev=rev;waiting=false;lost=!!net.lost;st=next;if(changed)resetDraft();renderNet()}),net.on('reject',()=>{waiting=false;draftNotice='행동이 거절됐어. 조건을 확인해.';renderNet()}),net.on('lost',()=>{lost=true;waiting=false;resetDraft();renderNet()}),net.on('end',()=>renderNet()),net.on('takeover',()=>renderNet()),net.on('restored',()=>renderNet()));
 }
 // The same board-drag master is used for network planting; no local engine mutation.
 const drag=BoardDrag.mount(shadow,{selector:'#mine [data-bean]',keyboard:false,enabled:()=>!!v&&!waiting&&!lost&&!dead&&v.decision.seat===me&&!v.decision.auto&&['plant','pending'].includes(v.board.phase),revision:()=>v?.serial,
 source:n=>{const card=n.dataset.bean;return v.moves.some(a=>a.card===card&&Number.isInteger(a.field))?{card}:null},ghost:(t,n)=>BoardDrag.visualClone(n),
 target:p=>{const n=BoardDrag.hitDOM(shadow,p,'#mine [data-field]');return n?{field:+n.dataset.field}:null},targets:t=>v.moves.filter(a=>a.card===t.card&&Number.isInteger(a.field)).map(a=>({field:a.field})),key:a=>String(a.field),validate:(t,a)=>v.moves.some(m=>m.card===t.card&&m.field===a.field),
 commit:(t,a)=>{const m=v.moves.find(m=>m.card===t.card&&m.field===a.field);return !!m&&sendAction(m);}});
 renderNet();pumpNet();
 return {destroy(){dead=true;clearTimeout(networkTimer);drag.destroy();offs.forEach(off=>off());shadow.removeEventListener('click',click);fxReset();fxAnchor.remove();cardUi?.dispose();disposeSharedUi();host.remove();}};
}

function paintAvatars(){const turn=table.s.phase==='ended'?null:hostPlayers[table.s.active]?.seat??null;if(turn!==localStandingTurn){if(localStandingTurn!==null)ctx?.standingAvatars?.set(localStandingTurn,0);localStandingTurn=turn;if(turn!==null)ctx?.standingAvatars?.set(turn,2);}for(const el of shadow.querySelectorAll('[data-avatar]')){const p=+el.dataset.avatar,av=ctx?.avatar?.(hostPlayers[p]?.seat,ctx?.ui?.theme?'css':38);if(av instanceof Node){el.replaceChildren(av);paintCardUiPortrait(el.closest('[data-ui-role="panel-player"]'),av);}}for(const el of shadow.querySelectorAll('.players .panel')){const i=[...shadow.querySelectorAll('.players .panel')].indexOf(el)+1;const e=feed.find(x=>x.p===i&&x.voice);if(e){const bubble=document.createElement('p');bubble.className='fp-speech';bubble.dataset.uiRole='bubble-speech';bubble.textContent=e.voice;el.querySelector('h2')?.after(bubble);}}}
function persist(){if(!ctx||restoring||sent||dead)return;try{const state={};for(const [k,v] of Object.entries(table))if(!['onEvent','onDecision','onProbe','seats','mem','human','humanSeats'].includes(k))state[k]=v;const data={version:1,ids:hostPlayers.map(p=>p.characterId||'human'),state,mem:table.mem,feed,paused,done,hadTurn,partner,mode,give:[...give],ask,chosen};ctx.autosave?.(JSON.parse(JSON.stringify(data,(_,v)=>v instanceof Set?{__set:[...v]}:v)));}catch(e){console.warn('bohnanza autosave',e);}}
function restore(){const saved=ctx?.resumeState;try{if(saved?.version===1&&JSON.stringify(saved.ids)===JSON.stringify(hostPlayers.map(p=>p.characterId||'human'))){const d=JSON.parse(JSON.stringify(saved),(_,v)=>v&&Object.hasOwn(v,'__set')?new Set(v.__set):v);B.assertState(d.state.s);Object.assign(table,d.state);table.mem=d.mem.map(m=>Object.assign(new BeanMemory(table.seats.length),m));feed=d.feed||[];paused=!!d.paused;done=!!d.done;hadTurn=d.hadTurn;partner=d.partner;mode=d.mode||'';give=new Set(d.give);ask=d.ask||[];chosen=d.chosen;}}catch(e){console.warn('bohnanza restore',e);}fxEvents=[];fxPrevious=null;fxFresh=!saved;restoring=false;render();}
function finishGame(){if(sent||table.s.phase!=='ended')return;sent=true;const ranking=table.s.ranking.map((r,i)=>({seat:hostPlayers[r.player].seat,rank:i+1,score:r.coins}));ctx.standingAvatars?.finish({ranking});ctx.clearAutosave?.();ctx.finish?.({ranking,summary:'보난자 · '+names[table.s.ranking[0].player]+' 승리',detail:{turns:table.s.turn}});}
function handle(code){const exact={'pauseGame()':pauseGame,'newGame()':newGame,'endTrade()':endTrade,'respond(true)':()=>respond(true),'respond(false)':()=>respond(false),'send()':send,'clearDraft();render()':()=>{clearDraft();render()},'table.bids=[];table.picked=true;render()':()=>{table.bids=[];table.picked=true;render()},'finishGame()':finishGame};if(exact[code])return exact[code]();let m;if(m=code.match(/^draft\('([a-z]+)'\)$/))return draft(m[1]);if(m=code.match(/^plant\((\d+)\)$/))return plant(+m[1]);if(m=code.match(/^selectBid\((\d+)\)$/))return selectBid(+m[1]);if(m=code.match(/^toggle\('([a-z]+-\d+)'\)$/))return toggle(m[1]);if(m=code.match(/^add\('([a-z]+)'\)$/))return add(m[1]);if(m=code.match(/^ask\.splice\((\d+),1\);render\(\)$/)){ask.splice(+m[1],1);return render()}if(m=code.match(/^chosen='([a-z]+-\d+)';render\(\)$/)){chosen=m[1];return render()}if(m=code.match(/^doAction\(\{type:'harvest',field:(\d+)\}\)$/))return doAction({type:'harvest',field:+m[1]});if(m=code.match(/^doAction\(\{type:'(endPlant|draw)'\}\)$/))return doAction({type:m[1]});if(code.startsWith("table.act({type:'cancel'")){if(table.s.offer?.from===0){table.act({type:'cancel',player:0});table.depth=0;table.previous=null;notice='제안을 취소했어.';return render()}}throw Error('unknown UI action '+code);}
const dragStyle=document.createElement('style');dragStyle.textContent='#mine [data-bean]{touch-action:pan-x;cursor:grab}#mine [data-field].ba-stage-drop{outline:3px solid #e8cc82;outline-offset:-3px}';shadow.append(dragStyle);
const dragAllowed=()=>!dead&&!mode&&!table.s.offer&&((table.s.phase==='plant'&&table.s.active===0)||table.s.phase==='pending'&&table.s.players[0].pending.length>0);
const dragTargets=t=>{if(!dragAllowed())return [];const s=table.s,p=s.players[0];if(s.phase==='plant'?p.hand[0]!==t.card:!p.pending.includes(t.card))return [];return B.legalFields(s,0,t.card).map(field=>({field}))};
const dragMaster=BoardDrag.mount(shadow,{
 selector:'#mine [data-bean]',keyboard:false,enabled:dragAllowed,revision:()=>{const s=table.s,p=s.players[0];return [s.turn,s.phase,s.active,p.hand.join(','),p.pending.join(','),p.fields.map(f=>f.join(',')).join(';')].join(':')},anchor:'center',touchLift:24,
 source:n=>{const t={card:n.dataset.bean};return dragTargets(t).length?t:null},
 ghost:(t,n)=>BoardDrag.visualClone(n),
 target:p=>{const n=BoardDrag.hitDOM(shadow,p,'#mine [data-field]');return n?{field:+n.dataset.field}:null},
 targets:dragTargets,key:a=>String(a.field),validate:(t,a)=>dragTargets(t).some(m=>m.field===a.field),
 preview:(t,a,v)=>{for(const n of shadow.querySelectorAll('#mine [data-field]'))n.classList.toggle('ba-stage-drop',!!a&&v.ok&&+n.dataset.field===a.field)},
 commit:(t,a)=>{if(!dragTargets(t).some(m=>m.field===a.field))return false;const s=table.s,phase=s.phase;doAction({type:phase==='plant'?'plantHand':'plantPending',card:t.card,field:a.field});return table.s.players[0].fields[a.field].includes(t.card)}
});
shadow.addEventListener('click',e=>{const el=e.target.closest('[data-click]');if(!el||el.disabled||dead)return;try{fxCall('sfx','ui.tap');handle(el.dataset.click)}catch(err){notice=err.message;render()}});shadow.addEventListener('change',e=>{const code=e.target.dataset.change;if(code==='setup()')setup();else if(code==='partner=+this.value;render()'){partner=+e.target.value;render()}});
if(ctx)shadow.querySelector('details').hidden=true;return {destroy(){dragMaster.destroy();fxReset();dead=true;clearTimeout(timer);fxAnchor.remove();cardUi?.dispose();disposeSharedUi();host.remove()}};
}
export default {meta,mount,newGame:N.newGame,currentSeat:N.currentSeat,isOver:N.isOver,legalMoves:N.legalMoves,applyMove:N.applyMove,botChoose:N.botChoose,result:N.result,viewFor:N.viewFor,remoteMoveOK:N.remoteMoveOK};

const BH_PARTY_CSS=`

main[data-card-ui-preset="2"] [data-ui-role="panel-player"]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(145deg,#fff9e9e8,#f5e5c6d4),var(--ba-card-ui-portrait,none) right center / var(--ba-card-ui-portrait-size,auto 95%) no-repeat!important;border:0!important;border-image:none!important;border-radius:10px!important;box-shadow:inset 0 1px 1px #fff9,0 2px 0 #75593630,0 3px 5px #48351c30!important;color:#302d27}
main[data-card-ui-preset="2"] [data-ui-role="panel-player"].active:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){outline:2px solid #b88545;outline-offset:-2px}


main[data-card-ui-preset="2"].art-table [data-ui-role="panel-player"]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){color:#302d27!important}
main[data-card-ui-preset="2"].art-table [data-ui-role="panel-player"] :is(h2,.muted,.field-name){color:#302d27!important}
main[data-card-ui-preset="2"] [data-ui-role="panel-player"] h2{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
main[data-card-ui-preset="2"] [data-ui-role="panel-player"] .field:not(.has-field-art){background:#f6f1dfb5;border-radius:8px}
@media(max-width:700px) and (orientation:portrait){
 main[data-card-ui-preset="2"] .players{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
 main[data-card-ui-preset="2"] .players>.panel{min-width:0;margin-bottom:4px;padding:5px!important}
 main[data-card-ui-preset="2"] .players>.panel:only-child{grid-column:1/-1}
 main[data-card-ui-preset="2"] .players>.panel:last-child:nth-child(odd){grid-column:1/-1}
 main[data-card-ui-preset="2"] #mine .fields{gap:4px}
}

`;
