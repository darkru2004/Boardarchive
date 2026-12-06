// DEVELOPMENT ONLY: not registered in the archive. Card review and complete effects remain release blockers.
import { CARDS,TYPES } from "./tiny-towns-data.mjs";
import { RESOURCES,emptyCells,constructionChoices,applyConstruction,incomingChoices,applyIncoming,constructionEvent,eventChoices,applyEvent } from "./tiny-towns-effects.mjs";
import { startSolo,chooseSolo,startTownHall,nextTownHall } from "./tiny-towns-modes.mjs";
const lookup=new Map(CARDS.map(c=>[c.id,c]));
const draftSet=["cottage","farm","well","chapel","tavern","bakery","trading-post"];
// Only a conservative subset for exercising the turn protocol. No claim of a complete edition.
const supported=new Set([...draftSet,"granary","greenhouse","orchard","shed","fountain","millstone","abbey","cloister","temple","almshouse","inn","market","tailor","theater","cabin","grove","rice-paddy","windmill","atrium","crypt","wall","church","meeting-house","oratory","priory","malt-house","wash-house","barbershop","bookstore","general-store","glaziery","depot","hospital"]);
const card=id=>{const c=lookup.get(id);if(!c)throw Error("Unknown card");return c;};
const active=s=>s.towns.flatMap((t,i)=>t.finishedRound===null?[i]:[]);
const currentCards=s=>s.cardIds.map(card);
export function newDraftGame({playerCount=1,mode="solo",cardIds=draftSet,cavern=false,rng=Math.random}={}){
 if(!Number.isInteger(playerCount)||playerCount<1||playerCount>6||!["solo","standard","town-hall"].includes(mode)||(mode==="solo")!==(playerCount===1))throw Error("Invalid draft mode");
 if(cardIds.length!==7||new Set(cardIds.map(id=>card(id).type)).size!==7||TYPES.some(t=>!cardIds.some(id=>card(id).type===t))||cardIds.some(id=>!supported.has(id)))throw Error("Unsupported draft setup");
 if(mode==="solo"&&cardIds.some(id=>["inn","bank"].includes(id)||card(id).edition!=="base"))throw Error("Unverified solo card");
 const s={draft:true,mode,cardIds:[...cardIds],cavern:!!cavern,round:0,master:0,seat:0,phase:"name",named:null,individual:false,events:[],done:[],towns:Array.from({length:playerCount},()=>({board:Array(16).fill(null),masterTurns:0,cavernLeft:cavern?2:0,finishedRound:null})),deck:mode==="solo"?startSolo(rng):mode==="town-hall"?startTownHall(rng):null};
 if(mode==="town-hall")beginRound(s,rng);
 return s;
}
function beginRound(s,rng){
 s.done=[];s.events=[];s.named=null;s.individual=false;
 if(!active(s).length){s.phase="over";s.seat=-1;return;}
 if(s.mode==="town-hall"){
  const n=nextTownHall(s.deck,rng);s.deck=n.state;s.named=n.resource;s.individual=n.individual;s.seat=active(s)[0];s.phase="place";
 }else if(s.mode==="solo"){s.phase="name";s.seat=0;}
 else{
  s.phase="name";s.seat=s.master;
 }
}
function nextSeat(s,rng){
 const pending=active(s).filter(i=>!s.done.includes(i));
 if(pending.length){s.seat=pending[0];s.phase="place";return;}
 s.round++;
 if(s.mode==="standard"&&active(s).length){
  for(let i=1;i<=s.towns.length;i++){const j=(s.master+i)%s.towns.length;if(active(s).includes(j)){s.master=j;break;}}
 }
 beginRound(s,rng);
}
function external(s){return s.mode==="solo"||s.mode==="town-hall"&&!s.individual||s.mode==="standard"&&s.seat!==s.master;}
export function draftLegalMoves(s){
 if(s.phase==="over")return [];
 const t=s.towns[s.seat],b=t.board,cards=currentCards(s);
 if(s.phase==="name")return s.mode==="solo"?s.deck.face.map((resource,slot)=>({kind:"name",slot})):RESOURCES.map(resource=>({kind:"name",resource}));
 if(s.phase==="place"){
  if(s.individual)return RESOURCES.flatMap(resource=>emptyCells(b).map(index=>({kind:"place",resource,index})));
  return incomingChoices(b,s.named,{external:external(s),cavernLeft:s.mode==="standard"?t.cavernLeft:0});
 }
 if(s.events.length)return eventChoices(b,s.events[0],cards);
 if(s.phase==="build")return [...cards.flatMap(c=>constructionChoices(b,c)),{kind:"end"}];
 throw Error("Invalid phase");
}
export function draftApply(state,move,rng=Math.random){
 const legal=draftLegalMoves(state).find(m=>JSON.stringify(m)===JSON.stringify(move));if(!legal)throw Error("Illegal move");
 const s=JSON.parse(JSON.stringify(state)),t=s.towns[s.seat];
 if(s.phase==="name"){
  if(s.mode==="solo"){const n=chooseSolo(s.deck,legal.slot);s.deck=n.state;s.named=n.resource;}
  else{s.named=legal.resource;t.masterTurns++;}
  s.phase="place";s.seat=active(s)[0];return s;
 }
 if(s.phase==="place"){
  t.board=applyIncoming(t.board,s.named,legal);
  if(legal.kind==="cavern")t.cavernLeft--;
  s.phase="build";return s;
 }
 if(s.events.length){
  const e=s.events.shift(),result=applyEvent(t.board,e,legal);t.board=result.board;s.events.unshift(...result.events);return s;
 }
 if(legal.kind==="build"){
  t.board=applyConstruction(t.board,legal);const e=constructionEvent(t.board,legal.cardId,legal.target);if(e)s.events.push(e);return s;
 }
 if(legal.kind==="end"){
  if(!emptyCells(t.board).length)t.finishedRound=s.round;
  s.done.push(s.seat);nextSeat(s,rng);return s;
 }
 throw Error("Unsupported move");
}
