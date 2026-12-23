// Tiny Towns AI V2.1: bounded spatial planning; no hidden deck or opponent monuments.
import { CARDS } from "./tiny-towns-data.mjs";
import { orientations,matchesResource } from "./tiny-towns-geometry.mjs";
import { constructionChoices,applyConstruction,applyIncoming,applyEvent,alchemistChoices,RESOURCES } from "./tiny-towns-effects.mjs";
import { draftLegalMoves } from "./tiny-towns-turns.mjs";
import { optimizeFeeding,feedingSources,scoreTown,scoreTinyTown } from "./tiny-towns-scoring.mjs";
const byId=new Map(CARDS.map(c=>[c.id,c])),layouts=new Map();
const id=c=>c?.buildingId,kind=c=>id(c)==="barrett-castle"?"housing":byId.get(id(c))?.type;
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
const count=(b,k)=>b.filter(c=>id(c)===k).length;
const sizeOf=b=>Math.sqrt(b.length);
const dist=(a,b,n)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n));
const edge=(i,n)=>i%n===0||i%n===n-1||i<n||i>=n*(n-1);
const centers=(i,n)=>!edge(i,n)||n===2;
const resourceCount=c=>c.pattern.replace(/[../]/g,"").length;
const utility={
 "trading-post":4.8,"factory":2.3,"warehouse":2.4,"depot":2.7,"guildhall":2.1,"keep":1.5,
 "obelisk-of-the-crescent":5,"alchemists-guild":5,"opaleyes-watch":3,"statue-of-the-bondmaker":1.7,
 "tinier-town":3,"grove-university":3,"bauers-woodland-academy":4,"architects-guild":2,
 "bear-basilica":1.7,"bivouac-bazaar":1.7,"hospital":1.4,"cabin":.9,"rice-paddy":1.8
};
function shapes(c,n){
 const key=c.id+":"+n;if(!layouts.has(key)){const list=[];for(const shape of orientations(c.pattern)){const w=1+Math.max(...shape.map(p=>p.x)),h=1+Math.max(...shape.map(p=>p.y));for(let y=0;y<=n-h;y++)for(let x=0;x<=n-w;x++)list.push(shape.map(p=>({index:(y+p.y)*n+x+p.x,r:p.r})));}layouts.set(key,list);}return layouts.get(key);
}
function normalize(b,k,i){const c={buildingId:k};if(k==="shrine-of-the-elder-tree")c.builtCount=b.filter(id).length+(id(b[i])?0:1);if(k==="bivouac-bazaar"||["warehouse","depot","keep"].includes(k))c.stored=[];return c;}
function putBuilding(b,k,i){const n=b.slice();n[i]=normalize(b,k,i);return n;}
function built(b,m){const n=applyConstruction(b,m);n[m.target]={...normalize(n,m.cardId,m.target),...n[m.target]};return n;}
function greedyFeeding(b,ctx,exact=true){
 // Exact optimization for ordinary small house counts; bounded legal allocation for dense towns.
 if(exact&&b.filter(c=>kind(c)==="housing"||id(c)==="general-store").length<=5)return optimizeFeeding(b,ctx).result;
 if(b.length===4)return optimizeFeeding(b,ctx).result;
 const sources=feedingSources(b).sort((a,z)=>Math.min(...a.options.map(x=>x.length))-Math.min(...z.options.map(x=>x.length)));
 const fed=new Set(),assign={};for(const f of sources){let best=[],bestV=-1;for(const list of f.options){let left=f.capacity;const take=[];for(const i of list.filter(i=>!fed.has(i)).sort((i,j)=>(id(b[j])==="cottage"?3:2)-(id(b[i])==="cottage"?3:2))){const w=id(b[i])==="barrett-castle"?2:1;if(w<=left){left-=w;take.push(i);}}if(take.length>bestV){bestV=take.length;best=take;}}assign[f.index]=best;best.forEach(i=>fed.add(i));}return scoreTown(b,assign,ctx);
}
export function draftBotChoose(s,traits={},rng=Math.random){
 const moves=draftLegalMoves(s);if(!moves.length)throw Error("No legal move");if(moves.length===1)return {move:moves[0],reason:"only legal action"};
 const t=s.towns[s.seat],b=t.board,publicCards=s.cardIds.map(k=>byId.get(k)),cards=t.monument&&!t.monumentBuilt?[...publicCards,byId.get(t.monument)]:publicCards;
 const skill=clamp(traits.skill??.65),planning=clamp(traits.planning??.6),risk=clamp(traits.risk??.5);
 const right=s.towns[(s.seat+s.towns.length-1)%s.towns.length],ctx={rightFeastHalls:count(right.board,"feast-hall"),finishRank:Math.min(4,1+s.towns.filter(o=>o.finishedRound!==null).length)};
 const tinyCtx={...ctx,rightFeastHalls:count(right.tiny??[],"feast-hall")};
 const memo=new Map(),scoreMemo=new Map(),planMemo=new Map(),weightMemo=new Map(),weightBoards=new WeakMap();
 const key=b=>JSON.stringify(b),structural=b=>key(b.map(c=>id(c)?c:null));
 function actual(board){const k=structural(board);if(!scoreMemo.has(k))scoreMemo.set(k,greedyFeeding(board,board.length===4?tinyCtx:ctx));return scoreMemo.get(k);}
 // Hypothetical placement evaluates the actual scorer, with a cheap legal food allocation.
 function targetWeight(board,c,i){
  let cache=weightBoards.get(board);if(!cache){const sk=structural(board);cache=weightMemo.get(sk);if(!cache){cache=new Map();weightMemo.set(sk,cache);}weightBoards.set(board,cache);}
  const k=c.id,n=sizeOf(board),ck=k+":"+i;if(cache.has(ck))return cache.get(ck);
  if(id(board[i]))return 0;
  const houses=board.flatMap((v,j)=>kind(v)==="housing"?[j]:[]),food=board.flatMap((v,j)=>kind(v)==="food"?[j]:[]),adj=board.flatMap((v,j)=>dist(i,j,n)===1?[j]:[]),line=board.flatMap((v,j)=>j!==i&&(j%n===i%n||Math.floor(j/n)===Math.floor(i/n))?[j]:[]);
  const num=board.filter(id).length,early=Math.max(0,1-num/(board.length*.88)),copies=count(board,k),before=actual(board),fed=before.fed.length;
  const hypothetical=putBuilding(board,k,i),after=greedyFeeding(hypothetical,board.length===4?tinyCtx:ctx,false),delta=after.partialTotal-before.partialTotal-1;
  let v=1.8+Math.max(-1,Math.min(10,delta))*.75+(utility[k]??0)*early*.4;
  if(c.type==="food"){
   v+=Math.max(0,after.fed.length-fed)*2;
   if(!food.length)v+=3.2+Math.min(3,houses.length)*.8;
   else v+=Math.max(0,houses.length-fed)*.5;
   if(k==="granary")v+=adj.filter(j=>!id(board[j])).length*.25;
   if(k==="orchard")v+=line.filter(j=>!id(board[j])).length*.23;
   if(k==="windmill")v+=board.some(x=>kind(x)==="gray")?.8:0;
  }
  if(c.type==="housing"){
   v+=after.fed.length>fed?2.1:food.length?-.6:.5;
   if(publicCards.some(x=>x.id==="grove")&&edge(i,n))v+=.9;
   if(publicCards.some(x=>["greenhouse","garden"].includes(x.id))&&adj.filter(j=>kind(board[j])==="housing").length===1)v+=1.1;
  }
  if(k==="cloister"&&[0,n-1,n*(n-1),n*n-1].includes(i))v+=2;
  if(k==="well"&&!adj.some(j=>kind(board[j])==="housing"))v-=.8;
  if(k==="trading-post"&&!edge(i,n)&&!copies)v+=1.5;
  if(["tavern","almshouse","bistro","townhouse","market"].includes(k))v+=Math.min(2,copies*.4);
  if(c.type==="monument")v+=1.1;
  v=Math.max(.35,v);cache.set(ck,v);return v;
 }
 function plans(board,allowed){
  const mk=key(board)+"|"+allowed.map(c=>c.id).join(",");if(planMemo.has(mk))return planMemo.get(mk);
  const n=sizeOf(board),items=[],covered=new Set();let bestComplete=0;
  const weights=new Map(allowed.map(c=>[c.id,board.map((_,i)=>targetWeight(board,c,i))]));
  for(const c of allowed){for(const sh of shapes(c,n)){
   let missing=0,filled=0,mask=0,ok=true,target=0;const real=[];
   for(const p of sh){const v=board[p.index];if(v===null){missing++;mask|=1<<p.index;}else if(matchesResource(v,p.r)){filled++;real.push(p.index);mask|=1<<p.index;}else if(id(v)==="trading-post"){filled++;}else{ok=false;break;}if(!id(v))target=Math.max(target,weights.get(c.id)[p.index]);}
   if(!ok||!filled||!mask)continue;
   for(const i of real)covered.add(i);
   const priority=(.35+.65*filled/sh.length)*target/(1+missing*.28)+Math.max(0,filled-1)*.25;
   if(!missing&&real.length)bestComplete=Math.max(bestComplete,priority);
   // completed recipes are a near-term opportunity, not a reason to hoard them.
   items.push({mask,v:Math.min(9,priority),missing,real:real.length});
  }}
  items.sort((a,z)=>z.v-a.v||a.missing-z.missing);let reserved=0,total=0,used=0;
  for(const p of items){if(!p.real||p.mask&reserved)continue;total+=p.v*(used===0?1:used===1?.66:.35);reserved|=p.mask;if(++used===3)break;}
  const out={total,covered:covered.size,complete:bestComplete};planMemo.set(mk,out);return out;
 }
 function value(board,allowed=cards){
  const k=key(board)+"|"+allowed.map(c=>c.id).join(",");if(memo.has(k))return memo.get(k);
  const n=sizeOf(board),empty=board.filter(c=>c===null).length,buildings=board.filter(id).length,resources=board.length-empty-buildings,homes=board.filter(c=>kind(c)==="housing").length,foods=board.filter(c=>kind(c)==="food").length;
  const points=actual(board),early=Math.max(0,1-buildings/(board.length*.8));
  let v=points.partialTotal*(1.35+skill*.25)+empty*(.38+planning*.16)+buildings*.15;
  v+=Math.min(foods,1)*(3.0+Math.min(4,homes)*.5)*early;
  v+=Math.min(homes,3)*.35*early+points.fed.length*.65;
  for(let i=0;i<board.length;i++){const c=board[i];if(!id(c))continue;v+=(utility[id(c)]??0)*early*(id(c)==="trading-post"?1/(1+Math.max(0,count(board,id(c))-1)*.45):1);
   if(id(c)==="cloister"&&edge(i,n))v+=.6*early;
   if(id(c)==="trading-post"&&!edge(i,n))v+=.5*early;
   if(kind(c)==="housing"&&publicCards.some(x=>x.id==="grove")&&edge(i,n))v+=.5*early;
  }
  const p=plans(board,allowed);v+=p.total*(.62+planning*.28)-Math.max(0,resources-p.covered)*(.55+skill*.45);
  // Empty islands and completely blocked resource layouts cost future turns.
  for(let i=0;i<board.length;i++)if(board[i]===null&&!board.some((c,j)=>dist(i,j,n)===1&&(!id(c)||id(c)==="trading-post")))v-=.55*early;
  if(!empty&&!p.complete)v-=3.5+skill*2.5;
  memo.set(k,v);return v;
 }
 const allowedFor=board=>board.length===4?publicCards:cards;
 function afterBuildValue(board,m){const n=built(board,m),allowed=allowedFor(board).filter(c=>c.type!=="monument"||c.id!==m.cardId);return value(n,allowed)+.8+Math.min(1.3,m.consumed.length*.26);}
 function bestBuild(board,limit=8){const allowed=allowedFor(board),p=plans(board,allowed);if(!p.complete&&!board.some(c=>id(c)==="alchemists-guild"))return -Infinity;const free=board.some(c=>id(c)==="obelisk-of-the-crescent");let best=-Infinity,ms=[];for(const c of allowed)ms.push(...constructionChoices(board,c,free),...(board.length===16?alchemistChoices(board,c,free):[]));
  // Bound expensive follow-up evaluations, diversify by recipe and destination.
  ms.sort((a,z)=>targetWeight(board,byId.get(z.cardId),z.target)-targetWeight(board,byId.get(a.cardId),a.target)||z.consumed.length-a.consumed.length);
  for(const m of ms.slice(0,limit))best=Math.max(best,afterBuildValue(board,m));return best;
 }
 function placement(board,m,look=true){const n=applyIncoming(board,s.named,m),allowed=allowedFor(board),v=value(n,allowed);if(!look)return v;return Math.max(v,bestBuild(n,skill>.7?8:4)-.35);}
 function bestResource(resource,board=b){let best=-Infinity;const opts=board.flatMap((c,i)=>c===null?[{kind:"place",resource,index:i}]:[]).map(m=>({m,v:placement(board,m,false)})).sort((a,z)=>z.v-a.v);for(const {m,v} of opts.slice(0,2+Math.floor(skill*3)))best=Math.max(best,v,placement(board,m));return Number.isFinite(best)?best:value(board)-5;}
 const current=value(b),tinyBase=t.tiny?value(t.tiny,publicCards):0;
 const rated=moves.map(move=>{const event=s.events?.[0],isTiny=!!(move.tiny||event?.tiny),board=isTiny?t.tiny:b,allowed=allowedFor(board),baseValue=isTiny?tinyBase:current,offset=isTiny?current:tinyBase;let v=baseValue;
 switch(move.kind){
 case "name":{const r=move.resource??s.deck.face[move.slot];v=bestResource(r);if(s.mode==="standard"&&skill>.5&&risk>.45){let pressure=0;for(const opp of s.towns){if(opp===t||opp.finishedRound!==null)continue;let matches=0;for(const c of publicCards)for(const sh of shapes(c,4)){if(sh.some(p=>opp.board[p.index]===null&&matchesResource(r,p.r))&&sh.every(p=>opp.board[p.index]===null||matchesResource(opp.board[p.index],p.r)||id(opp.board[p.index])==="trading-post"))matches++;}pressure+=Math.min(12,matches);}v-=pressure*.012*risk*skill;}break;}
 case "place":v=placement(board,move);break;
 case "build":v=afterBuildValue(board,move);break;
 case "end":case "watch-end":v=baseValue-3.5;break;
 case "choose-monument":{const c=byId.get(move.cardId);v=(utility[c.id]??2)+({"cathedral-of-caterina":6,"sky-baths":4,"grand-mausoleum-of-the-rodina":2,"shrine-of-the-elder-tree":2,"mandras-palace":2,"fort-ironweed":-1}[c.id]??0)-resourceCount(c)*.35;break;}
 case "watch-build":v=value(putBuilding(board,move.cardId,move.index),allowed)+1.5;break;
 case "watch-decline":v=baseValue-1;break;
 case "cavern":v=baseValue-1.35;break;
 case "skip-resource":v=baseValue-.4;break;
 case "warehouse-swap":case "warehouse-store":case "depot-use":case "bond-store":v=placement(board,move)+.35;break;
 default:if(event&&move.kind.startsWith("event-")){const n=applyEvent(board,event,move).board;v=value(n,allowed);if(move.kind==="event-place")v=Math.max(v,bestBuild(n,4)-.35);if(move.kind==="event-stock"||move.kind==="event-mark"){const r=move.resource;v+=.04*(r?bestResource(r,board):0);if(event.cardId==="bank")v-=.15*(r?bestResource(r,board):0);}if(move.kind==="event-done")v-=.5;if(move.kind==="event-build")v+=1;if(move.kind==="event-reserve")v+=1/resourceCount(byId.get(move.cardId));}break;
 }
 // Weak characters evaluate less consistently, but do not use illegal moves.
 return {move,v:v+offset+(rng()-.5)*(1-skill)*(2.0+1.2*risk)};
 });
 rated.sort((a,z)=>z.v-a.v);return {move:rated[0].move,reason:"marginal points, food synergy, reserved recipes and bounded construction lookahead"};
}
