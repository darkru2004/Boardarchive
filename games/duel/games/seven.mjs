import data from '../data/seven-wonders-data.mjs';
import research from '../data/expansion-research.mjs';
import {leaders,decisions,chooseSoloCard,leaderExtraTurn} from '../data/seven-solo-data.mjs';
import {availableSlots,createDraft,createAgoraDraft} from '../core/draft.mjs';
import {quoteCost} from '../core/cost.mjs';
import {createTransactionEngine} from '../core/transaction.mjs';
import {index,sum,copy,seedValue,pick,choice,remove,buildStage,take,reveal,empty,publicDraft,validateCommon,validateCardLocations} from './shared.mjs';
import {agoraDefinitions,initAgora,controlCount,senateVP,ownedDecrees,agoraActions,startAgoraAction,agoraEffect,agoraResolve,agoraView,validateAgora} from './agora.mjs';
const P=research.pantheon;
export const pantheonDefinitions={
 cards:P.grandTemples.map(t=>({id:t.id,name:t.id,stage:3,color:'purple',myth:t.myth,cost:{coins:0,resources:t.cost},effects:[]})),
 wonders:[{id:'sanctuary',name:'The Sanctuary',cost:{coins:0,resources:P.wonders[0].cost},effects:[{op:'pantheon_discount'},{op:'extra_turn'}]},{id:'divine-theater',name:'The Divine Theater',cost:{coins:0,resources:P.wonders[1].cost},effects:[{op:'pantheon_theater'},{op:'vp',amount:2}]}],
 progress:[{id:'mysticism',effects:[{op:'pantheon_mysticism'}]},{id:'poliorcetics',effects:[{op:'pantheon_poliorcetics'}]},{id:'engineering',effects:[{op:'pantheon_engineering'}]}],
 divinities:P.divinities
};
const C=index([...data.cards,...pantheonDefinitions.cards,...agoraDefinitions.cards]),W=index([...data.wonders,...pantheonDefinitions.wonders,...agoraDefinitions.wonders]),T=index([...data.progressTokens,...pantheonDefinitions.progress,...agoraDefinitions.progress]),G=index(P.divinities),keys=data.resources;
const protectedCoins=p=>p.protectedCoins??0;
const budget=p=>p.coins+protectedCoins(p);
function spend(p,n,protectedSpend=undefined){const a=protectedSpend??Math.max(0,n-p.coins);if(!Number.isInteger(a)||a<0||a>protectedCoins(p)||a>n||n-a>p.coins)throw Error('INVALID_PAYMENT');p.coins-=n-a;if(Object.hasOwn(p,'protectedCoins'))p.protectedCoins-=a;}
function paymentVariants(p,a,n){const out=[];for(let i=Math.max(0,n-p.coins);i<=Math.min(n,protectedCoins(p));i++)out.push(i?{...a,protectedSpend:i}:a);return out;}

const player=()=>({coins:7,cards:[],wonders:[],built:[],progress:[]});
const defs=p=>[...p.cards.map(id=>C[id]),...p.built.map(x=>W[x.id]),...p.progress.map(id=>T[id])];
const effects=p=>defs(p).flatMap(x=>x.effects);
const has=(p,id)=>p.progress.includes(id);
const count=(p,cats)=>sum(cats.map(c=>c==='wonder'?p.built.length:p.cards.filter(id=>C[id].color===c).length));
const science=p=>[...effects(p).filter(e=>e.op==='science').map(e=>e.symbol),...(p.divinities?.includes('ishtar')?['law']:[]),...(p.snakeSymbol?[p.snakeSymbol]:[])];
const maxCity=(g,c)=>Math.max(...g.players.map(p=>count(p,c)));
function production(p,trade=false){const fixed={},choices=[];for(const e of trade?p.cards.filter(id=>['brown','grey'].includes(C[id].color)).flatMap(id=>C[id].effects):effects(p)){if(e.op==='produce')fixed[e.resource]=(fixed[e.resource]??0)+e.amount;if(e.op==='produce_choice')for(let i=0;i<e.amount;i++)choices.push(e.resources);}return {fixed,choices};}
export function sevenCost(g,seat,id,wonder=false){const p=g.players[seat],d=(wonder?W:C)[id];if(!d)throw Error('UNKNOWN_DEFINITION');if(d.senator){const coins=has(p,'corruption')?0:p.cards.filter(id=>C[id].senator).length;return {coins,affordable:budget(p)>=coins,missing:{},allocation:[],free:false,senator:true};}const ds=ownedDecrees(g,seat);const {fixed,choices}=production(p),enemy=production(g.players[1-seat],true).fixed;const prices=Object.fromEntries(keys.map(k=>[k,2+(enemy[k]??0)]));for(const e of effects(p))if(e.op==='trade_discount')for(const k of e.resources)prices[k]=e.price;for(const k of keys)if(ds.includes(['wood','clay','stone'].includes(k)?'trade-brown':'trade-grey'))prices[k]=Math.max(1,prices[k]-1);const free=!wonder&&(!!d.chainFrom&&(p.cards.includes(d.chainFrom)||ds.includes('borrow-chain')&&g.players[1-seat].cards.includes(d.chainFrom))||!!d.myth&&p.mythology?.includes(d.myth));if(wonder&&has(p,'architecture')||!wonder&&d.color==='blue'&&has(p,'masonry'))choices.push(keys,keys);if(wonder&&ds.includes('wonder-discount'))choices.push(keys);const discount=!wonder&&ds.includes('discount-'+d.color);if(discount)choices.push(keys);let q=quoteCost({keys,required:d.cost.resources,coins:d.cost.coins,fixed,choices,prices,free,budget:budget(p)});if(discount&&d.cost.coins){const alt=quoteCost({keys,required:d.cost.resources,coins:0,fixed,choices:choices.slice(0,-1),prices,free,budget:budget(p)});if(alt.coins<q.coins)q={...alt,printedPaid:0};}if(!wonder&&!free&&(d.chainFrom||d.myth)&&has(p,'engineering')&&q.coins>1)return {...q,coins:1,affordable:budget(p)>=1,missing:{},allocation:[],engineering:true};return q;}
function pay(g,s,id,w=false,protectedSpend){const q=sevenCost(g,s,id,w),p=g.players[s];if(!q.affordable)throw Error('UNAFFORDABLE');spend(p,q.coins,protectedSpend);if(has(g.players[1-s],'economy')){const printed=(w?W:C)[id].cost.coins;g.players[1-s].coins+=q.free||q.engineering||q.senator?0:g.agora?Math.max(0,q.coins-(q.printedPaid??printed)):q.coins-printed;};return q;}
function card(g,s,id,chain=false){const p=g.players[s];p.cards.push(id);if(g.agora)for(let i=0;i<2;i++)if(ownedDecrees(g,i).includes('income-'+C[id].color))g.players[i].coins+=g.stage;return [...(chain&&has(p,'urbanism')?[{op:'coins',amount:4}]:[]),...C[id].effects.map(e=>({...e,origin:'card',color:C[id].color}))];}
const passive=new Set(['produce','produce_choice','trade_discount','vp','vp_per_max_city','vp_richest_city','discount_resources','receive_opponent_trade','vp_per_progress','bonus_shield','wonder_extra_turn','coins_on_chain','pantheon_discount','pantheon_mysticism','pantheon_poliorcetics','pantheon_engineering']);
function progress(g,s,id){g.players[s].progress.push(id);return {effects:T[id].effects};}
function startStage(g){
 if(g.agora){const order=pick(g,data.cards.filter(c=>c.stage===g.stage&&!c.guild).map(c=>c.id));g.omitted.push(...order.splice(0,3));if(g.stage===3){const guilds=pick(g,data.cards.filter(c=>c.guild).map(c=>c.id));order.push(...guilds.splice(0,3));g.omitted.push(...guilds);}order.push(...g.agora.senators.splice(0,g.stage===3?3:5));g.draft=createAgoraDraft(g.stage,pick(g,order));g.reveal=[];g.taken=[];return;}
 if(!g.pantheon){buildStage(g,data,'seven');return;}
 const z=g.pantheon;
 if(g.stage===3){const order=pick(g,data.cards.filter(c=>c.stage===3&&!c.guild).map(c=>c.id)),temples=pick(g,pantheonDefinitions.cards.map(c=>c.id));g.omitted.push(...order.splice(0,3),...data.cards.filter(c=>c.guild).map(c=>c.id),...temples.splice(3));g.draft=createDraft(3,pick(g,[...order,...temples]));g.reveal=[];g.taken=[];}
 else buildStage(g,data,'seven');
 z.tokens={};
 if(g.stage===1||g.stage===2){const ids=pick(g,g.stage===1?[...P.mythologies,...P.mythologies]:P.offeringDiscounts);P.baseLayoutTokenSlots[g.stage].forEach((slot,i)=>{z.tokens[slot]=ids[i];});}
 if(g.stage===2){const i=z.board.findIndex(x=>x===null);if(i<0||z.board.filter(Boolean).length!==5)throw Error('PANTHEON_SETUP');z.board[i]={id:'gate',owner:null};if(z.board.some(x=>x.id==='enki'))prepareEnki(g);}
}
function initializePantheon(g){g.pantheon={board:Array(6).fill(null),decks:Object.fromEntries(P.mythologies.map(m=>[m,pick(g,P.divinities.filter(d=>d.myth===m).map(d=>d.id))])),tokens:{},enki:[],minerva:null,snake:null,retired:[]};for(const p of g.players)Object.assign(p,{mythology:[],offerings:[],divinities:[],protectedCoins:0,snakeSymbol:null});}
export function createSevenAgora(seed=1,options={}){return createSeven(seed,{...options,agora:true});}
export function createSevenPantheon(seed=1,options={}){return createSeven(seed,{...options,pantheon:true});}
function prepareEnki(g){const z=g.pantheon;if(z.enki.length)return;z.enki=pick(g,g.progressUnused).slice(0,2);for(const id of z.enki)remove(g.progressUnused,id);}
function returnEnki(g){g.progressUnused.push(...g.pantheon.enki);g.pantheon.enki=[];}
function unbuilt(p){return p.wonders.filter(w=>!p.built.some(b=>b.id===w));}
function canBuildWonder(g){return sum(g.players.map(p=>p.built.length))<7;}
function buildWonder(g,s,id,foundation){const p=g.players[s];p.built.push({id,foundation});if(g.agora)for(let i=0;i<2;i++)if(ownedDecrees(g,i).includes('income-wonder'))g.players[i].coins+=g.stage;if(!canBuildWonder(g))for(const x of g.players)x.wonders=x.wonders.filter(w=>x.built.some(b=>b.id===w));const es=W[id].effects.map(e=>({...e,origin:'wonder'}));if(has(p,'theology')&&!es.some(e=>e.op==='extra_turn'))es.push({op:'extra_turn'});return es;}
function claimToken(g,s,slot){const z=g.pantheon,p=g.players[s],token=z.tokens[slot];if(token===undefined)return {};delete z.tokens[slot];if(typeof token==='number'){p.offerings.push(token);return {};}p.mythology.push(token);const ds=z.decks[token].slice(0,2);const spots=z.board.flatMap((v,i)=>v===null?[String(i)]:[]);const opts=ds.flatMap(id=>spots.map(i=>id+'@'+i));if(!opts.length)throw Error('NO_DIVINITY_PLACEMENT');return choice(s,'pantheon_place',opts,{myth:token});}
function pantheonEnd(g,s){const pending=g.reveal.filter(id=>Object.hasOwn(g.pantheon.tokens,id));if(pending.length){return {effects:[...pending.map(slot=>({op:'pantheon_claim',slot})),{op:'pantheon_finish'}]};}return finishNormal(g,s,null);}
function pantheonCost(g,s,slot,offerings=[]){const z=g.pantheon,p=g.players[s];return Math.max(0,P.slotCost[s][slot]*(z.board[slot].id==='gate'?2:1)-(p.built.some(b=>b.id==='sanctuary')?2:0)-sum(offerings));}
function activateOptions(g,s){if(g.stage===1)return [];const p=g.players[s],offers=p.offerings,sets=[[]];for(const o of offers)sets.push(...sets.map(a=>[...a,o]));return g.pantheon.board.flatMap((v,i)=>v?sets.flatMap(used=>paymentVariants(p,{kind:'activate',slot:String(i),offerings:used},pantheonCost(g,s,i,used))):[]);}
function freeDivinityChoice(g,s,ids,kind,meta={}){if(!ids.length)return {};if(ids.includes('enki'))prepareEnki(g);return choice(s,kind,ids,meta);}
function activateDivinity(g,s,id){const p=g.players[s],z=g.pantheon;if(id==='gate'){p.divinities.push(id);return freeDivinityChoice(g,s,Object.values(z.decks).filter(d=>d.length).map(d=>d[0]),'pantheon_gate');}p.divinities.push(id);switch(id){
 case 'enki':prepareEnki(g);if(z.enki.length)return choice(s,'pantheon_enki',z.enki);break;
 case 'ishtar':return {effects:[{op:'science',symbol:'law'}]};
 case 'nisaba':{const ids=g.players[1-s].cards.filter(id=>C[id].color==='green');if(ids.length)return choice(s,'pantheon_snake',ids);break;}
 case 'astarte':p.protectedCoins+=7;break;
 case 'baal':{const ids=g.players[1-s].cards.filter(id=>['brown','grey'].includes(C[id].color));if(ids.length)return choice(s,'pantheon_baal',ids);break;}
 case 'tanit':return {effects:[{op:'coins',amount:12}]};
 case 'aphrodite':break;
 case 'hades':if(g.discard.length)return choice(s,'recover',g.discard);break;
 case 'zeus':{const ids=g.draft.slots.filter(x=>x.cardId!==null).map(x=>x.id);if(ids.length)return choice(s,'pantheon_zeus',ids);break;}
 case 'anubis':{const ids=g.players.flatMap((q,i)=>q.built.map(w=>i+'@'+w.id));if(ids.length)return choice(s,'pantheon_anubis',ids);break;}
 case 'isis':if(g.discard.length&&canBuildWonder(g)&&unbuilt(p).length)return choice(s,'pantheon_isis_wonder',unbuilt(p));break;
 case 'ra':{const ids=unbuilt(g.players[1-s]);if(ids.length)return choice(s,'pantheon_ra',ids);break;}
 case 'mars':return {effects:[{op:'shields',amount:2}]};
 case 'minerva':return choice(s,'pantheon_minerva',Array.from({length:19},(_,i)=>String(i-9)));
 case 'neptune':{const ids=militaryTokens(g);if(ids.length)return choice(s,'pantheon_neptune_remove',ids);break;}
 default:throw Error('UNKNOWN_DIVINITY '+id);
 }return {};}
function militaryTokens(g){return [0,1].flatMap(s=>data.military.lootThresholds.filter(t=>!g.loot[s].includes(t)).map(t=>s+'@'+t));}
function discardAny(g,slot){const v=g.draft.slots.find(x=>x.id===slot);if(!v||v.cardId===null)throw Error('MISSING_ZEUS_CARD');g.discard.push(v.cardId);g.taken.push(v.cardId);v.cardId=null;v.faceUp=false;g.reveal=g.reveal.filter(x=>x!==slot);for(const id of availableSlots(g.draft)){const v=g.draft.slots.find(x=>x.id===id);if(!v.faceUp&&!g.reveal.includes(id))g.reveal.push(id);}}
function moveMilitary(g,s,n){const sign=s===0?1:-1,o=g.players[1-s];for(let i=0;i<n;i++){const next=Math.max(-9,Math.min(9,g.military+sign));if(next===g.military)break;if(g.pantheon?.minerva===next){g.pantheon.minerva=null;break;}g.military=next;if(has(g.players[s],'poliorcetics'))o.coins=Math.max(0,o.coins-1);for(const [j,t] of data.military.lootThresholds.entries())if(g.military*sign>=t&&!g.loot[s].includes(t)){g.loot[s].push(t);o.coins=Math.max(0,o.coins-data.military.lootAmounts[j]);}if(Math.abs(g.military)===9)break;}}
function pantheonResolve(g,c,id,s){const z=g.pantheon,p=g.players[s],o=g.players[1-s];switch(c.kind){
 case 'pantheon_place':{const [god,i]=id.split('@');remove(z.decks[c.myth],god);z.board[Number(i)]={id:god,owner:s};return {};}
 case 'pantheon_gate':case 'pantheon_theater_god':{if(id!=='enki'&&c.options.includes('enki'))returnEnki(g);const deck=z.decks[G[id].myth];remove(deck,id);if(c.kind==='pantheon_theater_god'&&deck.length>1)return {effects:[{op:'pantheon_free_god',id},{op:'pantheon_reorder',myth:G[id].myth}]};return activateDivinity(g,s,id);}
 case 'pantheon_theater_myth':return freeDivinityChoice(g,s,z.decks[id],'pantheon_theater_god');
 case 'pantheon_reorder':{const deck=z.decks[c.myth];const [a,b]=id.split('@');deck.splice(0,deck.length,a,b);return {};}
 case 'pantheon_enki':returnEnki(g);remove(g.progressUnused,id);return progress(g,s,id);
 case 'pantheon_snake':{z.snake={seat:s,card:id};p.snakeSymbol=C[id].effects.find(e=>e.op==='science').symbol;return {effects:[{op:'science',symbol:p.snakeSymbol}]};}
 case 'pantheon_baal':remove(o.cards,id);p.cards.push(id);return {};
 case 'pantheon_zeus':discardAny(g,id);return claimToken(g,s,id);
 case 'pantheon_anubis':{const [seat,w]=id.split('@'),q=g.players[Number(seat)],i=q.built.findIndex(x=>x.id===w),b=q.built.splice(i,1)[0];g.discard.push(b.foundation);return {};}
 case 'pantheon_isis_wonder':return choice(s,'pantheon_isis_card',g.discard,{wonder:id});
 case 'pantheon_isis_card':remove(g.discard,id);return {effects:buildWonder(g,s,c.wonder,id)};
 case 'pantheon_ra':remove(o.wonders,id);p.wonders.push(id);return {};
 case 'pantheon_minerva':z.minerva=Number(id);return {};
 case 'pantheon_neptune_remove':{const [seat,t]=id.split('@').map(Number);g.loot[seat].push(t);const ids=militaryTokens(g);if(ids.length)return choice(s,'pantheon_neptune_apply',ids);return {};}
 case 'pantheon_neptune_apply':{const [seat,t]=id.split('@').map(Number);g.loot[seat].push(t);o.coins=Math.max(0,o.coins-data.military.lootAmounts[data.military.lootThresholds.indexOf(t)]);return {};}
 default:throw Error('UNKNOWN_PANTHEON_CHOICE '+c.kind);
 }}
function pantheonView(g,s){const z=g.pantheon;return {board:z.board.map(v=>v===null?null:g.stage>=2||v.owner===s?{id:v.id}:{back:G[v.id].myth}),tokens:copy(z.tokens),deckCounts:Object.fromEntries(Object.entries(z.decks).map(([k,v])=>[k,v.length])),enki:g.stage>=2&&z.board.some(v=>v?.id==='enki')?[...z.enki]:[],minerva:z.minerva,snake:copy(z.snake)};}
function validatePantheon(g){const z=g.pantheon,ids=[...Object.values(z.decks).flat(),...z.board.filter(Boolean).map(v=>v.id),...g.players.flatMap(p=>p.divinities)].filter(x=>x!=='gate');if(ids.length!==15||new Set(ids).size!==15||ids.some(id=>!G[id])||z.board.length!==6||g.players.some(p=>!Number.isInteger(p.protectedCoins)||p.protectedCoins<0||p.protectedCoins>7)||new Set([...g.progressDisplay,...g.progressUnused,...z.enki,...g.players.flatMap(p=>p.progress)]).size!==13)throw Error('INVALID_PANTHEON_STATE');}

export function createSeven(seed=1,{first=0,tutorial=false,pantheon=false,agora=false}={}){if(![0,1].includes(first)||(pantheon||agora)&&tutorial||pantheon&&agora)throw Error('INVALID_FIRST_OR_MODE');const g={kind:'seven',rng:seedValue(seed),stage:1,turn:first,first,phase:'wonder_draft',players:[player(),player()],military:0,loot:[[],[]],discard:[],omitted:[],taken:[],reveal:[],draft:null,extra:false,done:false,progressDisplay:[],progressUnused:[],wonderPool:[],wonderMarket:[],wonderPick:0};if(pantheon)initializePantheon(g);if(agora)initAgora(g);const tokens=pick(g,[...data.progressTokens,...(pantheon?pantheonDefinitions.progress:[]),...(agora?agoraDefinitions.progress:[])].map(t=>t.id));g.progressDisplay=tokens.slice(0,5);g.progressUnused=tokens.slice(5);g.wonderPool=pick(g,[...data.wonders,...(pantheon?pantheonDefinitions.wonders:[]),...(agora?agoraDefinitions.wonders:[])].map(w=>w.id));if(tutorial){g.players[0].wonders=['pyramids','great-lighthouse','temple-of-artemis','statue-of-zeus'];g.players[1].wonders=['circus-maximus','piraeus','appian-way','colossus'];g.wonderPool=[];g.phase='play';startStage(g);}else g.wonderMarket=g.wonderPool.splice(0,4);return seven.init(g);}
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
export function sevenScore(g,s){const p=g.players[s],a=g.military*(s===0?1:-1);const military=a>=6?10:a>=3?5:a>=1?2:0;const pts=es=>sum(es.map(e=>e.op==='vp'?e.amount:e.op==='vp_per_max_city'?e.amount*maxCity(g,e.categories):e.op==='vp_richest_city'?Math.floor(Math.max(...g.players.map(x=>x.coins))/e.divisor):e.op==='vp_per_progress'?p.progress.length*e.amount:0));const buildings=pts(p.cards.flatMap(id=>C[id].effects)),wonders=pts(p.built.flatMap(x=>W[x.id].effects)),progressPts=pts(p.progress.flatMap(id=>T[id].effects)),treasury=Math.floor(p.coins/3),blue=pts(p.cards.filter(id=>C[id].color==='blue').flatMap(id=>C[id].effects));const leaderBonus=soloLeader(g,s)&&g.done?leaders[g.solo.leader].bonus:0;const divinities=g.pantheon?(p.divinities.includes('aphrodite')?9:0)+p.protectedCoins:0,temples=g.pantheon?P.grandTempleVP[p.cards.filter(id=>C[id].myth).length]:0,mysticism=g.pantheon&&has(p,'mysticism')?2*(p.mythology.length+p.offerings.length):0;return {military,buildings,wonders,progress:progressPts,treasury,blue,...(g.solo?{leaderBonus}:{}),...(g.pantheon?{divinities,temples,mysticism}:{}),...(g.agora?{senate:senateVP(g,s)}:{}),total:military+buildings+wonders+progressPts+treasury+leaderBonus+divinities+temples+mysticism+(g.agora?senateVP(g,s):0)};}
function terminal(g){if(g.military>=9||g.military<=-9)return {winner:g.military>0?0:1,reason:'military'};const scienceWinners=[0,1].filter(s=>new Set(science(g.players[s])).size>=6);if(scienceWinners.length)return {winner:scienceWinners.length===2?null:scienceWinners[0],reason:'science'};if(g.agora)for(let s=0;s<2;s++)if(controlCount(g,s)===6)return {winner:s,reason:'political'};if(g.done){const scores=[sevenScore(g,0),sevenScore(g,1)],diff=scores[0].total-scores[1].total||scores[0].blue-scores[1].blue;return {winner:diff===0?null:diff>0?0:1,reason:'civilian',scores};}return null;}
const adapter={actor:g=>g.turn,terminal,
legalActions(g,s){if(g.phase==='solo_wonders')return g.wonderMarket.map(id=>({kind:'select_wonder',id}));if(soloLeader(g,s)){const slots=publicDraft(g).map(x=>({...x,color:C[x.definitionId]?.color}));return [{kind:'build',slot:chooseSoloCard(g.solo.leader,D[g.solo.last],slots)}];}if(g.phase==='wonder_draft')return g.wonderMarket.map(id=>({kind:'select_wonder',id}));const p=g.players[s],out=[];for(const slot of availableSlots(g.draft)){const id=g.draft.slots.find(x=>x.id===slot).cardId;out.push({kind:'discard',slot});const q=sevenCost(g,s,id);if(q.affordable)out.push(...paymentVariants(p,{kind:'build',slot},q.coins));if(sum(g.players.map(p=>p.built.length))<7)for(const w of p.wonders)if(!p.built.some(b=>b.id===w)&&sevenCost(g,s,w,true).affordable)out.push(...paymentVariants(p,{kind:'wonder',slot,id:w},sevenCost(g,s,w,true).coins));}if(g.pantheon)out.push(...activateOptions(g,s));if(g.agora)out.push(...agoraActions(g,s,availableSlots(g.draft)));return out;},
startAction(g,a,s){g.extra=false;if(g.agora&&['prepare_conspiracy','trigger_conspiracy'].includes(a.kind))return startAgoraAction(g,s,a,agoraHooks);if(g.phase==='solo_wonders'){remove(g.wonderMarket,a.id);g.players[s].wonders.push(a.id);g.wonderPick++;return {continuation:'solo_draft'};}if(a.kind==='select_wonder'){remove(g.wonderMarket,a.id);g.players[s].wonders.push(a.id);g.wonderPick++;return {continuation:'draft',...(g.agora&&a.id==='curia-julia'?{effects:[{op:'agora_conspire'}]}:g.agora&&a.id==='knossos'?{effects:[{op:'agora_place'}]}:{})};}const p=g.players[s];if(a.kind==='activate'){const i=Number(a.slot),z=g.pantheon,id=z.board[i].id;spend(p,pantheonCost(g,s,i,a.offerings),a.protectedSpend);for(const o of a.offerings)remove(p.offerings,o);z.board[i]=null;return activateDivinity(g,s,id);}const id=take(g,a.slot);if(a.kind==='discard'){g.discard.push(id);p.coins+=2+count(p,['yellow'])+(ownedDecrees(g,s).includes('discard-income')?2:0);return {};}if(a.kind==='build'&&soloLeader(g,s)){g.extra=leaderExtraTurn(g.solo.leader,D[g.solo.last]);return {effects:card(g,s,id,!!C[id].chainFrom&&p.cards.includes(C[id].chainFrom))};}if(a.kind==='build'){const q=pay(g,s,id,false,a.protectedSpend);return {effects:card(g,s,id,q.free)};}pay(g,s,a.id,true,a.protectedSpend);return {effects:buildWonder(g,s,a.id,id)};},
applyEffect(g,e,s){const p=g.players[s],o=g.players[1-s];if(e.op==='agora_other_science'){if(science(o).filter(x=>x===e.symbol).length===2&&g.progressDisplay.length)return choice(1-s,'agora_other_progress',[...g.progressDisplay,'skip']);return {};}if(e.op.startsWith('agora_'))return agoraEffect(g,e,s,agoraHooks);switch(e.op){case 'pantheon_claim':return claimToken(g,s,e.slot);case 'pantheon_finish':return finishNormal(g,s,null);case 'pantheon_theater':{const ids=Object.keys(g.pantheon.decks).filter(m=>g.pantheon.decks[m].length);if(ids.length)return choice(s,'pantheon_theater_myth',ids);break;}case 'pantheon_free_god':return activateDivinity(g,s,e.id);case 'pantheon_reorder':{const d=g.pantheon.decks[e.myth];if(d.length>1)return choice(s,'pantheon_reorder',[d.join('@'),[...d].reverse().join('@')],{myth:e.myth});break;}case 'coins':p.coins+=e.amount;break;case 'opponent_loses_coins':o.coins=Math.max(0,o.coins-e.amount);break;case 'coins_per_own':p.coins+=count(p,[e.category])*e.amount;break;case 'coins_per_max_city':p.coins+=maxCity(g,e.categories)*e.amount;break;case 'extra_turn':g.extra=true;break;case 'shields':{const n=e.amount+(e.origin==='card'&&e.color==='red'&&has(p,'strategy')?1:0),sign=s===0?1:-1;if(g.agora)return agoraMilitary(g,s,n);if(g.pantheon){moveMilitary(g,s,n);break;}g.military=Math.max(-9,Math.min(9,g.military+n*sign));for(const [i,t] of data.military.lootThresholds.entries())if(g.military*sign>=t&&!g.loot[s].includes(t)){g.loot[s].push(t);o.coins=Math.max(0,o.coins-data.military.lootAmounts[i]);}break;}case 'science':if(science(p).filter(x=>x===e.symbol).length===2&&g.progressDisplay.length){if(soloLeader(g,s)){const id=D[g.solo.last].direction==='right'?g.progressDisplay.shift():g.progressDisplay.pop();return progress(g,s,id);}return choice(s,'progress',[...g.progressDisplay,'skip']);}break;case 'choose_unused_progress':{const ids=pick(g,g.progressUnused).slice(0,e.draw);if(ids.length)return choice(s,'unused_progress',ids);break;}case 'destroy_enemy_card':{const ids=o.cards.filter(id=>C[id].color===e.color);if(ids.length)return choice(s,'destroy',ids);break;}case 'build_discard_free':if(g.discard.length)return choice(s,'recover',g.discard);break;default:if(!passive.has(e.op))throw Error('UNKNOWN_SEVEN_EFFECT '+e.op);}return {};},
resolveChoice(g,c,id,s){if(c.kind.startsWith('agora_'))return agoraResolve(g,c,id,s,agoraHooks);if(c.kind.startsWith('pantheon_'))return pantheonResolve(g,c,id,s);switch(c.kind){case 'progress':if(id==='skip')return {};remove(g.progressDisplay,id);return progress(g,s,id);case 'unused_progress':remove(g.progressUnused,id);return progress(g,s,id);case 'destroy':remove(g.players[1-s].cards,id);g.discard.push(id);return {};case 'recover':remove(g.discard,id);return {effects:card(g,s,id)};case 'next_first':g.turn=Number(id);prepareSoloDecision(g);return {};default:throw Error('UNKNOWN_CHOICE');}},
finishAction(g,s,cont){if(g.agora&&cont==='agora_trigger'){reveal(g);if(!empty(g))return {};return finishNormal(g,s,null);}if(g.pantheon&&cont===null)return pantheonEnd(g,s);return finishNormal(g,s,cont);},
observe(g,s,context){return {kind:g.kind,stage:g.stage,phase:g.phase,players:g.players.map(p=>({...Object.fromEntries(Object.entries(copy(p)).filter(([k])=>k!=='conspiracies')),built:p.built.map(b=>({id:b.id}))})),military:g.military,loot:copy(g.loot),discard:[...g.discard],draft:publicDraft(g,context),progressDisplay:[...g.progressDisplay],progressUnusedCount:g.progressUnused.length,wonderMarket:[...g.wonderMarket],scores:g.players.map((_,s)=>sevenScore(g,s)),takenIds:[...g.taken],...(g.pantheon?{pantheon:pantheonView(g,s)}:{}),...(g.agora?{agora:agoraView(g,s)}:{}),...(g.solo?{solo:{leader:g.solo.leader,human:g.solo.human,last:g.solo.last,remaining:g.solo.deck.length}}:{})};},
validateState(g){validateCommon(g);if(g.pantheon)validatePantheon(g);if(g.agora)validateAgora(g);if(g.solo){const z=g.solo,all=[...z.deck,...z.used];if(!Object.hasOwn(leaders,z.leader)||![0,1].includes(z.human)||all.length!==12||new Set(all).size!==12||all.some(id=>!D[id])||(z.last!==null&&!z.used.includes(z.last)))throw Error('INVALID_SOLO_STATE');}validateCardLocations(g,C,[...g.omitted,...g.players.flatMap(p=>p.built.map(b=>b.foundation).filter(id=>id!==null)),...(g.agora?[...g.agora.senators,...g.agora.destroyedWonders.map(b=>b.foundation),...g.players.flatMap(p=>p.conspiracies.map(c=>c.prepared).filter(Boolean))]:[])]);if(!Number.isInteger(g.military)||Math.abs(g.military)>9||sum(g.players.map(p=>p.built.length))>7)throw Error('INVALID_SEVEN_STATE');}};
function finishNormal(g,s,cont){if(g.agora&&cont===null)g.agora.triggered=false;if(cont==='solo_draft'){if(g.wonderPick%2===0){g.players[1-s].wonders.push(g.wonderMarket.shift());if(g.wonderPick===4){for(const id of g.players[1-s].wonders)leaderWonder(g,1-s,id);g.phase='play';g.wonderPool=[];g.turn=1-s;startStage(g);prepareSoloDecision(g);}else g.wonderMarket=g.wonderPool.splice(0,3);}return {};}if(cont==='draft'){if(g.wonderPick===8){g.phase='play';g.turn=g.first;g.wonderPool=[];startStage(g);}else{const order=[g.first,1-g.first,1-g.first,g.first,1-g.first,g.first,g.first,1-g.first];g.turn=order[g.wonderPick];if(g.wonderPick===4)g.wonderMarket=g.wonderPool.splice(0,4);}return {};}reveal(g);if(empty(g)){g.extra=false;if(g.stage===3){g.done=true;return {};}g.stage++;startStage(g);g.turn=g.military>0?1:g.military<0?0:s;if(soloLeader(g,g.turn)){prepareSoloDecision(g);return {};}return choice(g.turn,'next_first',['0','1']);}if(g.solo){soloAdvance(g,s);return {};}g.turn=g.extra?s:1-s;g.extra=false;return {};}
function agoraMilitary(g,s,n){const sign=s===0?1:-1,es=[];g.military=Math.max(-9,Math.min(9,g.military+n*sign));for(const t of data.military.lootThresholds)if(g.military*sign>=t&&!g.loot[s].includes(t)){g.loot[s].push(t);es.push(...(t===3?[{op:'agora_place'}]:[{op:'agora_remove'},{op:'agora_move'}]));}return {effects:es};}
const agoraHooks={C,card,progress,take,reveal,available:g=>availableSlots(g.draft),move:agoraMilitary};
export const seven=createTransactionEngine(adapter);
