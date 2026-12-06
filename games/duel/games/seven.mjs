import data from '../data/seven-wonders-data.mjs';
import {leaders,decisions,chooseSoloCard,leaderExtraTurn} from '../data/seven-solo-data.mjs';
import {availableSlots} from '../core/draft.mjs';
import {quoteCost} from '../core/cost.mjs';
import {createTransactionEngine} from '../core/transaction.mjs';
import {index,sum,copy,seedValue,pick,choice,remove,buildStage,take,reveal,empty,publicDraft,validateCommon,validateCardLocations} from './shared.mjs';
const C=index(data.cards),W=index(data.wonders),T=index(data.progressTokens),keys=data.resources;
const player=()=>({coins:7,cards:[],wonders:[],built:[],progress:[]});
const defs=p=>[...p.cards.map(id=>C[id]),...p.built.map(x=>W[x.id]),...p.progress.map(id=>T[id])];
const effects=p=>defs(p).flatMap(x=>x.effects);
const has=(p,id)=>p.progress.includes(id);
const count=(p,cats)=>sum(cats.map(c=>c==='wonder'?p.built.length:p.cards.filter(id=>C[id].color===c).length));
const science=p=>effects(p).filter(e=>e.op==='science').map(e=>e.symbol);
const maxCity=(g,c)=>Math.max(...g.players.map(p=>count(p,c)));
function production(p,trade=false){const fixed={},choices=[];for(const e of trade?p.cards.filter(id=>['brown','grey'].includes(C[id].color)).flatMap(id=>C[id].effects):effects(p)){if(e.op==='produce')fixed[e.resource]=(fixed[e.resource]??0)+e.amount;if(e.op==='produce_choice')for(let i=0;i<e.amount;i++)choices.push(e.resources);}return {fixed,choices};}
export function sevenCost(g,seat,id,wonder=false){const p=g.players[seat],d=(wonder?W:C)[id];if(!d)throw Error('UNKNOWN_DEFINITION');const {fixed,choices}=production(p),enemy=production(g.players[1-seat],true).fixed;const prices=Object.fromEntries(keys.map(k=>[k,2+(enemy[k]??0)]));for(const e of effects(p))if(e.op==='trade_discount')for(const k of e.resources)prices[k]=e.price;const free=!wonder&&!!d.chainFrom&&p.cards.includes(d.chainFrom);if(wonder&&has(p,'architecture')||!wonder&&d.color==='blue'&&has(p,'masonry'))choices.push(keys,keys);return quoteCost({keys,required:d.cost.resources,coins:d.cost.coins,fixed,choices,prices,free,budget:p.coins});}
function pay(g,s,id,w=false){const q=sevenCost(g,s,id,w),p=g.players[s];if(!q.affordable)throw Error('UNAFFORDABLE');p.coins-=q.coins;if(has(g.players[1-s],'economy'))g.players[1-s].coins+=q.coins-(q.free?0:(w?W:C)[id].cost.coins);return q;}
function card(g,s,id,chain=false){const p=g.players[s];p.cards.push(id);return [...(chain&&has(p,'urbanism')?[{op:'coins',amount:4}]:[]),...C[id].effects.map(e=>({...e,origin:'card',color:C[id].color}))];}
const passive=new Set(['produce','produce_choice','trade_discount','vp','vp_per_max_city','vp_richest_city','discount_resources','receive_opponent_trade','vp_per_progress','bonus_shield','wonder_extra_turn','coins_on_chain']);
function progress(g,s,id){g.players[s].progress.push(id);return {effects:T[id].effects};}
function startStage(g){buildStage(g,data,'seven');}
export function createSeven(seed=1,{first=0,tutorial=false}={}){if(![0,1].includes(first))throw Error('INVALID_FIRST');const g={kind:'seven',rng:seedValue(seed),stage:1,turn:first,first,phase:'wonder_draft',players:[player(),player()],military:0,loot:[[],[]],discard:[],omitted:[],taken:[],reveal:[],draft:null,extra:false,done:false,progressDisplay:[],progressUnused:[],wonderPool:[],wonderMarket:[],wonderPick:0};const tokens=pick(g,data.progressTokens.map(t=>t.id));g.progressDisplay=tokens.slice(0,5);g.progressUnused=tokens.slice(5);g.wonderPool=pick(g,data.wonders.map(w=>w.id));if(tutorial){g.players[0].wonders=['pyramids','great-lighthouse','temple-of-artemis','statue-of-zeus'];g.players[1].wonders=['circus-maximus','piraeus','appian-way','colossus'];g.wonderPool=[];g.phase='play';startStage(g);}else g.wonderMarket=g.wonderPool.splice(0,4);return seven.init(g);}
const D=index(decisions);
const soloLeader=(g,s)=>!!g.solo&&s!==g.solo.human;
function prepareSoloDecision(g){
 if(!soloLeader(g,g.turn)||g.done||g.phase!=='play')return;
 const z=g.solo;
 if(!z.deck.length){z.deck=pick(g,z.used);z.used=[];}
 z.last=z.deck.shift();z.used.push(z.last);
}
function soloAdvance(g,s){g.turn=g.extra?s:1-s;g.extra=false;prepareSoloDecision(g);}
function leaderWonder(g,s,id){
 const p=g.players[s];p.built.push({id,foundation:null});
 for(const e of W[id].effects){
  if(['coins','opponent_loses_coins','shields'].includes(e.op))adapter.applyEffect(g,{...e,origin:'wonder'},s);
  if(e.op==='choose_unused_progress'&&g.progressUnused.length){
   const t=pick(g,g.progressUnused)[0];remove(g.progressUnused,t);
   for(const effect of progress(g,s,t).effects)adapter.applyEffect(g,effect,s);
  }
 }
}
export function createSevenSolo(seed=1,{leader='random',human=0}={}){
 if(![0,1].includes(human)||leader!=='random'&&!Object.hasOwn(leaders,leader))throw Error('INVALID_SOLO_SETUP');
 const g=createSeven(seed).game, l=1-human;
 const id=leader==='random'?pick(g,Object.keys(leaders))[0]:leader;
 g.solo={leader:id,human,deck:pick(g,decisions.map(d=>d.id)),used:[],last:null};
 g.phase='solo_wonders';g.turn=human;g.first=l;g.players[l].coins=0;
 const remaining=pick(g,data.progressTokens.map(t=>t.id).filter(t=>!leaders[id].progress.includes(t)));
 g.progressDisplay=remaining.slice(0,5);g.progressUnused=remaining.slice(5);
 for(const t of leaders[id].progress)for(const e of progress(g,l,t).effects)adapter.applyEffect(g,e,l);
 g.wonderPool=pick(g,data.wonders.map(w=>w.id));g.wonderMarket=g.wonderPool.splice(0,3);g.wonderPick=0;
 return seven.init(g);
}
export function sevenScore(g,s){const p=g.players[s],a=g.military*(s===0?1:-1);const military=a>=6?10:a>=3?5:a>=1?2:0;const pts=es=>sum(es.map(e=>e.op==='vp'?e.amount:e.op==='vp_per_max_city'?e.amount*maxCity(g,e.categories):e.op==='vp_richest_city'?Math.floor(Math.max(...g.players.map(x=>x.coins))/e.divisor):e.op==='vp_per_progress'?p.progress.length*e.amount:0));const buildings=pts(p.cards.flatMap(id=>C[id].effects)),wonders=pts(p.built.flatMap(x=>W[x.id].effects)),progressPts=pts(p.progress.flatMap(id=>T[id].effects)),treasury=Math.floor(p.coins/3),blue=pts(p.cards.filter(id=>C[id].color==='blue').flatMap(id=>C[id].effects));const leaderBonus=soloLeader(g,s)&&g.done?leaders[g.solo.leader].bonus:0;return {military,buildings,wonders,progress:progressPts,treasury,blue,...(g.solo?{leaderBonus}:{}),total:military+buildings+wonders+progressPts+treasury+leaderBonus};}
function terminal(g){if(g.military>=9||g.military<=-9)return {winner:g.military>0?0:1,reason:'military'};for(let s=0;s<2;s++)if(new Set(science(g.players[s])).size>=6)return {winner:s,reason:'science'};if(g.done){const scores=[sevenScore(g,0),sevenScore(g,1)],diff=scores[0].total-scores[1].total||scores[0].blue-scores[1].blue;return {winner:diff===0?null:diff>0?0:1,reason:'civilian',scores};}return null;}
const adapter={actor:g=>g.turn,terminal,
legalActions(g,s){if(g.phase==='solo_wonders')return g.wonderMarket.map(id=>({kind:'select_wonder',id}));if(soloLeader(g,s)){const slots=publicDraft(g).map(x=>({...x,color:C[x.definitionId]?.color}));return [{kind:'build',slot:chooseSoloCard(g.solo.leader,D[g.solo.last],slots)}];}if(g.phase==='wonder_draft')return g.wonderMarket.map(id=>({kind:'select_wonder',id}));const p=g.players[s],out=[];for(const slot of availableSlots(g.draft)){const id=g.draft.slots.find(x=>x.id===slot).cardId;out.push({kind:'discard',slot});if(sevenCost(g,s,id).affordable)out.push({kind:'build',slot});if(sum(g.players.map(p=>p.built.length))<7)for(const w of p.wonders)if(!p.built.some(b=>b.id===w)&&sevenCost(g,s,w,true).affordable)out.push({kind:'wonder',slot,id:w});}return out;},
startAction(g,a,s){g.extra=false;if(g.phase==='solo_wonders'){remove(g.wonderMarket,a.id);g.players[s].wonders.push(a.id);g.wonderPick++;return {continuation:'solo_draft'};}if(a.kind==='select_wonder'){remove(g.wonderMarket,a.id);g.players[s].wonders.push(a.id);g.wonderPick++;return {continuation:'draft'};}const p=g.players[s],id=take(g,a.slot);if(a.kind==='discard'){g.discard.push(id);p.coins+=2+count(p,['yellow']);return {};}if(a.kind==='build'&&soloLeader(g,s)){g.extra=leaderExtraTurn(g.solo.leader,D[g.solo.last]);return {effects:card(g,s,id,!!C[id].chainFrom&&p.cards.includes(C[id].chainFrom))};}if(a.kind==='build'){const q=pay(g,s,id);return {effects:card(g,s,id,q.free)};}pay(g,s,a.id,true);p.built.push({id:a.id,foundation:id});if(sum(g.players.map(x=>x.built.length))===7)for(const x of g.players)x.wonders=x.wonders.filter(w=>x.built.some(b=>b.id===w));const es=W[a.id].effects.map(e=>({...e,origin:'wonder'}));if(has(p,'theology')&&!es.some(e=>e.op==='extra_turn'))es.push({op:'extra_turn'});return {effects:es};},
applyEffect(g,e,s){const p=g.players[s],o=g.players[1-s];switch(e.op){case 'coins':p.coins+=e.amount;break;case 'opponent_loses_coins':o.coins=Math.max(0,o.coins-e.amount);break;case 'coins_per_own':p.coins+=count(p,[e.category])*e.amount;break;case 'coins_per_max_city':p.coins+=maxCity(g,e.categories)*e.amount;break;case 'extra_turn':g.extra=true;break;case 'shields':{const n=e.amount+(e.origin==='card'&&e.color==='red'&&has(p,'strategy')?1:0),sign=s===0?1:-1;g.military=Math.max(-9,Math.min(9,g.military+n*sign));for(const [i,t] of data.military.lootThresholds.entries())if(g.military*sign>=t&&!g.loot[s].includes(t)){g.loot[s].push(t);o.coins=Math.max(0,o.coins-data.military.lootAmounts[i]);}break;}case 'science':if(science(p).filter(x=>x===e.symbol).length===2&&g.progressDisplay.length){if(soloLeader(g,s)){const id=D[g.solo.last].direction==='right'?g.progressDisplay.shift():g.progressDisplay.pop();return progress(g,s,id);}return choice(s,'progress',[...g.progressDisplay,'skip']);}break;case 'choose_unused_progress':{const ids=pick(g,g.progressUnused).slice(0,e.draw);if(ids.length)return choice(s,'unused_progress',ids);break;}case 'destroy_enemy_card':{const ids=o.cards.filter(id=>C[id].color===e.color);if(ids.length)return choice(s,'destroy',ids);break;}case 'build_discard_free':if(g.discard.length)return choice(s,'recover',g.discard);break;default:if(!passive.has(e.op))throw Error('UNKNOWN_SEVEN_EFFECT '+e.op);}return {};},
resolveChoice(g,c,id,s){switch(c.kind){case 'progress':if(id==='skip')return {};remove(g.progressDisplay,id);return progress(g,s,id);case 'unused_progress':remove(g.progressUnused,id);return progress(g,s,id);case 'destroy':remove(g.players[1-s].cards,id);g.discard.push(id);return {};case 'recover':remove(g.discard,id);return {effects:card(g,s,id)};case 'next_first':g.turn=Number(id);prepareSoloDecision(g);return {};default:throw Error('UNKNOWN_CHOICE');}},
finishAction(g,s,cont){if(cont==='solo_draft'){if(g.wonderPick%2===0){g.players[1-s].wonders.push(g.wonderMarket.shift());if(g.wonderPick===4){for(const id of g.players[1-s].wonders)leaderWonder(g,1-s,id);g.phase='play';g.wonderPool=[];g.turn=1-s;startStage(g);prepareSoloDecision(g);}else g.wonderMarket=g.wonderPool.splice(0,3);}return {};}if(cont==='draft'){if(g.wonderPick===8){g.phase='play';g.turn=g.first;g.wonderPool=[];startStage(g);}else{const order=[g.first,1-g.first,1-g.first,g.first,1-g.first,g.first,g.first,1-g.first];g.turn=order[g.wonderPick];if(g.wonderPick===4)g.wonderMarket=g.wonderPool.splice(0,4);}return {};}reveal(g);if(empty(g)){g.extra=false;if(g.stage===3){g.done=true;return {};}g.stage++;startStage(g);g.turn=g.military>0?1:g.military<0?0:s;if(soloLeader(g,g.turn)){prepareSoloDecision(g);return {};}return choice(g.turn,'next_first',['0','1']);}if(g.solo){soloAdvance(g,s);return {};}g.turn=g.extra?s:1-s;g.extra=false;return {};},
observe(g,s,context){return {kind:g.kind,stage:g.stage,phase:g.phase,players:g.players.map(p=>({...copy(p),built:p.built.map(b=>({id:b.id}))})),military:g.military,loot:copy(g.loot),discard:[...g.discard],draft:publicDraft(g,context),progressDisplay:[...g.progressDisplay],progressUnusedCount:g.progressUnused.length,wonderMarket:[...g.wonderMarket],scores:g.players.map((_,s)=>sevenScore(g,s)),takenIds:[...g.taken],...(g.solo?{solo:{leader:g.solo.leader,human:g.solo.human,last:g.solo.last,remaining:g.solo.deck.length}}:{})};},
validateState(g){validateCommon(g);if(g.solo){const z=g.solo,all=[...z.deck,...z.used];if(!Object.hasOwn(leaders,z.leader)||![0,1].includes(z.human)||all.length!==12||new Set(all).size!==12||all.some(id=>!D[id])||(z.last!==null&&!z.used.includes(z.last)))throw Error('INVALID_SOLO_STATE');}validateCardLocations(g,C,[...g.omitted,...g.players.flatMap(p=>p.built.map(b=>b.foundation).filter(id=>id!==null))]);if(!Number.isInteger(g.military)||Math.abs(g.military)>9||sum(g.players.map(p=>p.built.length))>7)throw Error('INVALID_SEVEN_STATE');}};
export const seven=createTransactionEngine(adapter);
