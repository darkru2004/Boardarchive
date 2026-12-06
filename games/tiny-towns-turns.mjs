// DEVELOPMENT ONLY: not registered in the archive. Card review and complete effects remain release blockers.
import { CARDS,TYPES } from "./tiny-towns-data.mjs";
import { RESOURCES,emptyCells,constructionChoices,applyConstruction,incomingChoices,applyIncoming,constructionEvent,eventChoices,applyEvent,alchemistChoices,bazaarEvent,keepNameChoices } from "./tiny-towns-effects.mjs";
import { scoreTown,optimizeFeeding,scoreTinyTown } from "./tiny-towns-scoring.mjs";
import { startSolo,chooseSolo,startTownHall,nextTownHall,rankTowns } from "./tiny-towns-modes.mjs";
const lookup=new Map(CARDS.map(c=>[c.id,c]));
const draftSet=["cottage","farm","well","chapel","tavern","bakery","trading-post"];
// Only a conservative subset for exercising the turn protocol. No claim of a complete edition.
const supported=new Set([...draftSet,"granary","greenhouse","orchard","shed","fountain","millstone","abbey","cloister","temple","almshouse","inn","market","tailor","theater","cabin","grove","rice-paddy","windmill","atrium","crypt","wall","church","meeting-house","oratory","priory","malt-house","wash-house","barbershop","bookstore","general-store","glaziery","depot","hospital","keep","factory","warehouse","garden","grindstone","bistro","townhouse","feast-hall","bank","guildhall"]);
const supportedMonuments=new Set(["architects-guild","statue-of-the-bondmaker","opaleyes-watch","tinier-town","alchemists-guild","bivouac-bazaar","shrine-of-the-elder-tree","archive-of-the-second-age","barrett-castle","cathedral-of-caterina","fort-ironweed","grand-mausoleum-of-the-rodina","grove-university","mandras-palace","obelisk-of-the-crescent","silva-forum","sky-baths","starloom","bear-basilica","bauers-woodland-academy"]);
const has=(town,id)=>town.board.some(c=>c?.buildingId===id);
const namedChoices=town=>{const banned=town.board.filter(c=>c?.buildingId==="bank").map(c=>c.resource);return RESOURCES.filter(r=>!banned.includes(r));};
const masterChoices=town=>{const held=keepNameChoices(town.board);return held.length?held:namedChoices(town).map(resource=>({kind:"name",resource}));};
const mayName=t=>masterChoices(t).length>0;
const card=id=>{const c=lookup.get(id);if(!c)throw Error("Unknown card");return c;};
const active=s=>s.towns.flatMap((t,i)=>t.finishedRound===null?[i]:[]);
const currentCards=s=>s.cardIds.map(card);
function announce(s,seat,cardId){
 if(card(cardId).type==="monument")return;
 const neighbors=new Set([(seat+1)%s.towns.length,(seat+s.towns.length-1)%s.towns.length]);
 for(const i of neighbors){if(i===seat)continue;const t=s.towns[i];if(t.finishedRound!==null&&t.finishedRound!==s.round)continue;const at=t.board.findIndex(c=>c?.buildingId==="opaleyes-watch"&&c.reserved?.includes(cardId));if(at<0)continue;const c=t.board[at];t.board[at]={...c,reserved:c.reserved.filter(k=>k!==cardId)};t.watchQueue.push(cardId);}
}
function watchMoves(t){return [{kind:"watch-decline"},...emptyCells(t.board).map(index=>({kind:"watch-build",index,cardId:t.watchQueue[0]}))];}
function tinyBuildChoices(t,cards){return t.tiny?cards.flatMap(c=>constructionChoices(t.tiny,c).map(m=>({...m,tiny:true}))):[];}

export function randomDraftCards({edition="base",mode="standard",rng=Math.random}={}){
 if(!["base","architects","mixed"].includes(edition))throw Error("Unknown edition");

 return TYPES.map(type=>{
  const pool=CARDS.filter(c=>c.type===type&&supported.has(c.id)&&(edition==="mixed"||c.edition===edition)&&(mode!=="solo"||!["inn","bank","feast-hall"].includes(c.id)));
  if(!pool.length)throw Error("No supported card for "+type);
  return pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))].id;
 });
}

export function newDraftGame({playerCount=1,mode="solo",cardIds=null,edition=null,cavern=false,monumentEdition=null,rng=Math.random}={}){
 if(!Number.isInteger(playerCount)||playerCount<1||playerCount>6||!["solo","standard","town-hall"].includes(mode)||(mode==="solo")!==(playerCount===1))throw Error("Invalid draft mode");
 cardIds=cardIds??(edition?randomDraftCards({edition,mode,rng}):draftSet);
 if(cardIds.length!==7||new Set(cardIds.map(id=>card(id).type)).size!==7||TYPES.some(t=>!cardIds.some(id=>card(id).type===t))||cardIds.some(id=>!supported.has(id)))throw Error("Unsupported draft setup");
 if(mode==="solo"&&cardIds.some(id=>["inn","bank","feast-hall"].includes(id)))throw Error("Unverified solo card");
 const s={draft:true,mode,cardIds:[...cardIds],cavern:!!cavern,round:0,master:0,seat:0,phase:"name",named:null,individual:false,events:[],done:[],placed:[],towns:Array.from({length:playerCount},()=>({board:Array(16).fill(null),masterTurns:0,cavernLeft:cavern?2:0,finishedRound:null,tiny:null,watchQueue:[],monument:null,monumentOptions:[],monumentBuilt:false})),deck:mode==="solo"?startSolo(rng):mode==="town-hall"?startTownHall(rng):null};
 if(monumentEdition!==null){
  if(!["base","architects","mixed"].includes(monumentEdition))throw Error("Invalid monument edition");

  const deck=CARDS.filter(c=>supportedMonuments.has(c.id)&&(mode!=="solo"||!["fort-ironweed","starloom","opaleyes-watch"].includes(c.id))&&(monumentEdition==="mixed"||c.edition===monumentEdition)).map(c=>c.id);
  if(deck.length<2*playerCount)throw Error("Not enough verified-in-draft monuments for this setup");
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  for(const t of s.towns)t.monumentOptions=deck.splice(0,2);
  s.phase="choose-monument";
 }else if(mode==="town-hall")beginRound(s,rng);
 return s;
}
function beginRound(s,rng){
 s.done=[];s.placed=[];s.events=[];s.named=null;s.individual=false;
 if(!active(s).length){s.phase="over";s.seat=-1;return;}
 if(s.mode==="town-hall"){
  const n=nextTownHall(s.deck,rng);s.deck=n.state;s.named=n.resource;s.individual=n.individual;s.seat=active(s)[0];s.phase="place";
 }else if(s.mode==="solo"){s.phase="name";s.seat=0;}
 else{
  const candidates=active(s).filter(i=>mayName(s.towns[i]));
  if(!candidates.length){for(const i of active(s))s.towns[i].finishedRound=s.round;s.phase="over";s.seat=-1;return;}
  if(!candidates.includes(s.master)||candidates.length>1&&has(s.towns[s.master],"fort-ironweed")){for(let offset=1;offset<=s.towns.length;offset++){const i=(s.master+offset)%s.towns.length;if(candidates.includes(i)&&(!has(s.towns[i],"fort-ironweed")||candidates.length===1)){s.master=i;break;}}}
  s.phase="name";s.seat=s.master;
 }
}
function nextSeat(s,rng){
 const pending=active(s).filter(i=>!s.done.includes(i));
 if(pending.length){s.seat=pending[0];s.phase="build";return;}
 const watcher=s.towns.findIndex(t=>t.watchQueue.length&&(t.finishedRound===null||t.finishedRound===s.round));if(watcher>=0){s.seat=watcher;s.phase="watch";return;}
 s.round++;
 if(s.mode==="standard"&&active(s).length){
  for(let i=1;i<=s.towns.length;i++){const j=(s.master+i)%s.towns.length;if(active(s).includes(j)&&(active(s).length===1||!has(s.towns[j],"fort-ironweed"))){s.master=j;break;}}
 }
 beginRound(s,rng);
}
function external(s){return s.mode==="solo"||s.mode==="town-hall"&&!s.individual||s.mode==="standard"&&s.seat!==s.master;}
export function draftLegalMoves(s){
 if(s.phase==="over")return [];
 const t=s.towns[s.seat],b=t.board,cards=currentCards(s);
 if(s.phase==="watch")return s.events.length?eventChoices(s.events[0].tiny?t.tiny:b,s.events[0],cards):t.watchQueue.length?watchMoves(t):[{kind:"watch-end"},...cards.filter(c=>c.id!=="bank"||b.filter(x=>x?.buildingId==="bank").length<5).flatMap(c=>[...constructionChoices(b,c,has(t,"obelisk-of-the-crescent")),...alchemistChoices(b,c,has(t,"obelisk-of-the-crescent"))]),...tinyBuildChoices(t,cards)];
 if(s.phase==="choose-monument")return t.monumentOptions.map(cardId=>({kind:"choose-monument",cardId}));
 if(s.phase==="name")return s.mode==="solo"?s.deck.face.map((resource,slot)=>({kind:"name",slot})):masterChoices(t);
 if(s.phase==="place"){
  if(s.individual){if(!mayName(t))return [{kind:"bank-skip"}];if(active(s).length>1&&has(t,"fort-ironweed"))return [{kind:"fort-skip"}];return masterChoices(t).flatMap(({resource,at,slot})=>emptyCells(b).map(index=>({kind:"place",resource,index,...(Number.isInteger(at)?{keepAt:at,keepSlot:slot}:{})})));}
  return [...incomingChoices(b,s.named,{external:external(s),cavernLeft:s.mode==="standard"?t.cavernLeft:0}),...(t.tiny&&external(s)?incomingChoices(t.tiny,s.named,{external:true}).map(m=>({...m,tiny:true})):[])];
 }
 if(s.events.length)return eventChoices(s.events[0].tiny?t.tiny:b,s.events[0],cards);
 if(s.phase==="build"){const buildable=(t.monument&&!t.monumentBuilt?[...cards,card(t.monument)]:cards).filter(c=>c.id!=="bank"||b.filter(x=>x?.buildingId==="bank").length<5);return [...buildable.flatMap(c=>[...constructionChoices(b,c,has(t,"obelisk-of-the-crescent")),...alchemistChoices(b,c,has(t,"obelisk-of-the-crescent"))]),...tinyBuildChoices(t,cards),{kind:"end"}];}
 throw Error("Invalid phase");
}
export function draftApply(state,move,rng=Math.random){
 const legal=draftLegalMoves(state).find(m=>JSON.stringify(m)===JSON.stringify(move));if(!legal)throw Error("Illegal move");
 const s=JSON.parse(JSON.stringify(state)),t=s.towns[s.seat];
 if(s.phase==="choose-monument"){t.monument=legal.cardId;t.monumentOptions=[];if(s.seat+1<s.towns.length)s.seat++;else beginRound(s,rng);return s;}
 if(s.phase==="name"){
  if(s.mode==="solo"){const n=chooseSolo(s.deck,legal.slot);s.deck=n.state;s.named=n.resource;}
  else{s.named=legal.resource;t.masterTurns++;if(Number.isInteger(legal.at)){const stored=t.board[legal.at].stored.slice();stored.splice(legal.slot,1);t.board[legal.at]={...t.board[legal.at],stored};}}
  s.phase="place";s.seat=active(s)[0];return s;
 }
 if(s.phase==="place"){
  if(Number.isInteger(legal.keepAt)){const stored=t.board[legal.keepAt].stored.slice();stored.splice(legal.keepSlot,1);t.board[legal.keepAt]={...t.board[legal.keepAt],stored};}
  if(legal.tiny)t.tiny=applyIncoming(t.tiny,s.named,legal);else t.board=applyIncoming(t.board,s.named,legal);
  if(legal.kind==="cavern")t.cavernLeft--;
  s.placed??=[];s.placed.push(s.seat);const pending=active(s).filter(i=>!s.placed.includes(i));if(pending.length){s.seat=pending[0];s.phase="place";}else{s.seat=active(s)[0];s.phase="build";}return s;
 }
 if(s.events.length){
  const e=s.events.shift(),result=applyEvent(e.tiny?t.tiny:t.board,e,legal);if(e.tiny)t.tiny=result.board;else t.board=result.board;if(!e.tiny&&["event-build","event-replace"].includes(legal.kind))announce(s,s.seat,legal.cardId);s.events.unshift(...result.events.map(x=>e.tiny?{...x,tiny:true}:x));return s;
 }
 if(legal.kind==="watch-decline"||legal.kind==="watch-build"){t.watchQueue.shift();if(legal.kind==="watch-build"){t.board[legal.index]={buildingId:legal.cardId};const e=constructionEvent(t.board,legal.cardId,legal.index),bz=bazaarEvent(t.board,legal.index);if(e)s.events.push(e);if(bz)s.events.push(bz);announce(s,s.seat,legal.cardId);}return s;}
 if(legal.kind==="watch-end"){t.finishedRound=emptyCells(t.board).length?null:s.round;nextSeat(s,rng);return s;}
 if(legal.kind==="build"){
  const key=legal.tiny?"tiny":"board";t[key]=applyConstruction(t[key],legal);
  if(card(legal.cardId).type==="monument"){t.monumentBuilt=true;if(legal.cardId==="tinier-town")t.tiny=Array(4).fill(null);}
  const e=constructionEvent(t[key],legal.cardId,legal.target),bz=legal.tiny?null:bazaarEvent(t.board,legal.target);
  if(e)s.events.push(legal.tiny?{...e,tiny:true}:e);if(bz)s.events.push(bz);if(!legal.tiny)announce(s,s.seat,legal.cardId);return s;
 }
 if(legal.kind==="end"){
  if(!emptyCells(t.board).length)t.finishedRound=s.round;
  s.done.push(s.seat);nextSeat(s,rng);return s;
 }
 throw Error("Unsupported move");
}

// Do not substitute a partial score for a final score. Food choices are explicit.
export function draftResults(s,assignments){
 if(s.phase!=="over"||!Array.isArray(assignments)||assignments.length!==s.towns.length)throw Error("Final food allocation required");
 const scores=s.towns.map((t,seat)=>{const right=s.towns[(seat+s.towns.length-1)%s.towns.length];const finishRank=1+s.towns.filter(o=>o.finishedRound<t.finishedRound).length;const ctx={finishRank,rightFeastHalls:right.board.filter(c=>c?.buildingId==="feast-hall").length};const result=scoreTown(t.board,assignments[seat]?.main??assignments[seat],ctx);const tiny=t.tiny?scoreTinyTown(t.tiny,assignments[seat]?.tiny??{},{...ctx,rightFeastHalls:right.tiny?.filter(c=>c?.buildingId==="feast-hall").length??0}):null;const score=result.total===null||tiny?.total===null?null:result.total+(tiny?.total??0);return {seat,score,detail:result,tiny,masterTurns:t.masterTurns,empty:t.board.filter(c=>!c?.buildingId).length,cottages:t.board.filter(c=>c?.buildingId==="cottage").length};});
 return {scores,ranking:scores.some(r=>r.score===null)?null:rankTowns(scores)};
}

export function autoDraftResults(s){
 if(s.phase!=="over")throw Error("Game not over");
 const choices=s.towns.map((t,seat)=>optimizeFeeding(t.board,{finishRank:1+s.towns.filter(o=>o.finishedRound<t.finishedRound).length,rightFeastHalls:s.towns[(seat+s.towns.length-1)%s.towns.length].board.filter(c=>c?.buildingId==="feast-hall").length}));
 return {choices,...draftResults(s,choices.map((c,i)=>({main:c.assignment??{},tiny:s.towns[i].tiny?optimizeFeeding(s.towns[i].tiny,{rightFeastHalls:s.towns[(i+s.towns.length-1)%s.towns.length].tiny?.filter(c=>c?.buildingId==="feast-hall").length??0}).assignment??{}:{}})))};
}
