// Draft rule helpers; these do not certify any card transcription.
import { orientations, matchesResource } from "./tiny-towns-geometry.mjs";
export const RESOURCES = Object.freeze([... "WYRGS"]);
export const emptyCells = b => b.flatMap((c,i)=>c===null?[i]:[]);
export const isBuilding = c => !!c?.buildingId;
export function constructionChoices(board,card,freeTarget=false){
 const size=Math.sqrt(board.length);if(![2,4].includes(size))throw Error("Invalid board size");
 const out=new Map();
 for(const shape of orientations(card.pattern)){
  const w=1+Math.max(...shape.map(p=>p.x)),h=1+Math.max(...shape.map(p=>p.y));
  for(let y=0;y<=size-h;y++)for(let x=0;x<=size-w;x++){
   const cells=shape.map(p=>({index:(y+p.y)*size+x+p.x,expected:p.r}));
   const consumed=[],posts=[];
   if(!cells.every(({index,expected})=>{
    if(matchesResource(board[index],expected)){consumed.push(index);return true;}
    if(board[index]?.buildingId==="trading-post"){posts.push(index);return true;}return false;
   })||!consumed.length)continue;
   consumed.sort((a,b)=>a-b);posts.sort((a,b)=>a-b);
   const targets=freeTarget||card.id==="shed"?[...emptyCells(board),...consumed].sort((a,b)=>a-b):consumed;
   for(const target of targets){
    const wild=card.id==="guildhall"?cells.find(c=>c.expected==="*"):null;
    if(wild&&!RESOURCES.includes(board[wild.index]))continue;
    const move={kind:"build",cardId:card.id,consumed,posts,target,...(wild?{resource:board[wild.index]}:{})};
    out.set(JSON.stringify(move),move);
   }
  }
 }
 return [...out.values()];
}
export function applyConstruction(board,move){
 const next=board.slice();
 for(const i of move.consumed)next[i]=null;
 if(next[move.target]!==null)throw Error("Occupied build target");
 next[move.target]={buildingId:move.cardId,...(move.resource?{resource:move.resource}:{})};return next;
}
export function incomingChoices(board,named,{external=false,cavernLeft=0}={}){
 if(!RESOURCES.includes(named))throw Error("Invalid named resource");
 const out=[],empty=emptyCells(board);
 for(const index of empty)out.push({kind:"place",index,resource:named});
 if(!external)return out;
 if(cavernLeft>0)out.push({kind:"cavern"});
 if(board.some(c=>c?.buildingId==="statue-of-the-bondmaker"))board.forEach((c,at)=>{if(["cottage","cabin"].includes(c?.buildingId)&&!c.storedResource)out.push({kind:"bond-store",at});});
 if(board.some(c=>c?.buildingId==="factory"&&c.resource===named)){
  for(const resource of RESOURCES.filter(r=>r!==named))for(const index of empty)out.push({kind:"place",index,resource});
 }
 for(let at=0;at<board.length;at++){
  const c=board[at];
  if(c?.buildingId==="warehouse"){
   const stored=c.stored??[];
   if(stored.length<3)out.push({kind:"warehouse-store",at});
   for(let slot=0;slot<stored.length;slot++)for(const index of empty)out.push({kind:"warehouse-swap",at,slot,index});
  }
  if(c?.buildingId==="depot"){
   for(let slot=0;slot<(c.stored??[]).length;slot++)for(const index of empty)out.push({kind:"depot-use",at,slot,index});
  }
  if(c?.buildingId==="guildhall"&&c.resource===named)out.push({kind:"skip-resource",at});
 }
 return out;
}
export function applyIncoming(board,named,move){
 const b=board.slice();
 if(move.kind==="place")b[move.index]=move.resource;
 if(move.kind==="bond-store")b[move.at]={...b[move.at],storedResource:named};
 if(move.kind==="warehouse-store")b[move.at]={...b[move.at],stored:[...(b[move.at].stored??[]),named]};
 if(move.kind==="warehouse-swap"||move.kind==="depot-use"){
  const c=b[move.at],stored=c.stored.slice(),old=stored[move.slot];
  if(move.kind==="warehouse-swap")stored[move.slot]=named;else stored.splice(move.slot,1);
  b[move.at]={...c,stored};b[move.index]=old;
 }
 return b;
}
// Explicit choices for the currently implemented construction-triggered effects.
export function constructionEvent(board,cardId,index){
 const c=board[index];if(c?.buildingId!==cardId)throw Error("Missing built card");
 switch(cardId){
 case "guildhall":return c.resource?null:{kind:"guildhall-mark",index};
 case "opaleyes-watch":return {kind:"watch-reserve",index,remaining:3};
 case "bivouac-bazaar":return {kind:"bazaar-init",index};
 case "shrine-of-the-elder-tree":return {kind:"record-count",index};
 case "factory":case "bank":return {kind:"mark-resource",index,cardId};
 case "depot":case "keep":return {kind:"stock-resources",index,remaining:3};
 case "cabin":return {kind:"extra-resource",remaining:1,optional:true};
 case "hospital":return {kind:"extra-resource",remaining:2,optional:false};
 case "rice-paddy":return {kind:"free-housing",remaining:1};
 case "grove-university":return {kind:"free-building",remaining:1};
 case "bauers-woodland-academy":return {kind:"duplicate-building",remaining:2};
 case "architects-guild":return {kind:"replace-building",remaining:2,optional:true,used:[]};
 case "bear-basilica":return {kind:"remove-resource",remaining:2,optional:true};
 default:return null;
 }
}
export function eventChoices(board,event,publicCards){
 const empty=emptyCells(board),out=[];
 switch(event.kind){
 case "guildhall-mark":return RESOURCES.map(resource=>({kind:"event-mark",resource}));
 case "watch-reserve":return publicCards.filter(c=>c.type!=="monument"&&!(board[event.index].reserved??[]).includes(c.id)).map(c=>({kind:"event-reserve",cardId:c.id}));
 case "bazaar-init":return [{kind:"event-bazaar-init"}];
 case "bazaar-move":
  if(board[event.at]?.buildingId==="bivouac-bazaar")for(const index of empty.filter(i=>i%4===event.at%4||(i>>2)===(event.at>>2)))for(const resource of RESOURCES)out.push({kind:"event-bazaar",index,resource});break;
 case "record-count":return [{kind:"event-count"}];
 case "mark-resource":{
  const used=event.cardId==="bank"?board.filter(c=>c?.buildingId==="bank").map(c=>c.resource):[];
  return RESOURCES.filter(r=>!used.includes(r)).map(resource=>({kind:"event-mark",resource}));
 }
 case "stock-resources":return RESOURCES.map(resource=>({kind:"event-stock",resource}));
 case "extra-resource":
  for(const resource of RESOURCES)for(const index of empty)out.push({kind:"event-place",index,resource});break;
 case "free-housing":case "free-building":
  for(const card of publicCards.filter(c=>c.type!=="monument"&&(event.kind!=="free-housing"||c.type==="housing")&&(c.id!=="bank"||board.filter(b=>b?.buildingId==="bank").length<5)))for(const index of empty)out.push({kind:"event-build",index,cardId:card.id});break;
 case "replace-building":
  for(const card of publicCards.filter(c=>c.type!=="monument"&&(c.id!=="bank"||board.filter(b=>b?.buildingId==="bank").length<5)))board.forEach((b,index)=>{if(isBuilding(b)&&publicCards.some(c=>c.id===b.buildingId)&&b.buildingId!==card.id&&!event.used.includes(index))out.push({kind:"event-replace",index,cardId:card.id});});break;
 case "duplicate-building":
  for(const card of publicCards.filter(c=>c.type!=="monument"&&board.some(b=>b?.buildingId===c.id)&&(c.id!=="bank"||board.filter(b=>b?.buildingId==="bank").length<5)))for(const index of empty)out.push({kind:"event-build",index,cardId:card.id});break;
 case "remove-resource":
  board.forEach((c,index)=>{if(RESOURCES.includes(c))out.push({kind:"event-remove",index});});break;
 default:throw Error("Unknown event");
 }
 if(event.optional||!out.length)out.push({kind:"event-done"});
 return out;
}
export function applyEvent(board,event,move){
 const b=board.slice();
 if(move.kind==="event-done")return {board:b,events:[]};
 if(move.kind==="event-bazaar-init")b[event.index]={...b[event.index],stored:[]};
 if(move.kind==="event-bazaar"){const c=b[event.at];b[event.at]=null;b[move.index]={...c,stored:[...(c.stored??[]),move.resource]};}
 if(move.kind==="event-count")b[event.index]={...b[event.index],builtCount:b.filter(isBuilding).length};
 if(move.kind==="event-reserve")b[event.index]={...b[event.index],reserved:[...(b[event.index].reserved??[]),move.cardId]};
 if(move.kind==="event-mark")b[event.index]={...b[event.index],resource:move.resource};
 if(move.kind==="event-stock")b[event.index]={...b[event.index],stored:[...(b[event.index].stored??[]),move.resource]};
 if(move.kind==="event-place")b[move.index]=move.resource;
 if(move.kind==="event-remove")b[move.index]=null;
 if(move.kind==="event-build"||move.kind==="event-replace")b[move.index]={buildingId:move.cardId};
 const events=[];
 if(move.kind==="event-build"||move.kind==="event-replace"){const next=constructionEvent(b,move.cardId,move.index),bazaar=board.length===4?null:bazaarEvent(b,move.index);if(next)events.push(next);if(bazaar)events.push(bazaar);}
 if((event.remaining??1)>1)events.push({...event,remaining:event.remaining-1,...(move.kind==="event-replace"?{used:[...event.used,move.index]}:{})});
 return {board:b,events};
}

// Missing resource may be occupied, empty, or outside the board; it is never consumed.
export function alchemistChoices(board,card,freeTarget=false){
 if(!["orange","yellow","black"].includes(card.type)||!board.some(c=>c?.buildingId==="alchemists-guild"))return [];
 const out=new Map();
 for(const shape of orientations(card.pattern)){
  for(let omitted=0;omitted<shape.length;omitted++){
   const required=shape.filter((_,j)=>j!==omitted);
   const minX=Math.min(...required.map(p=>p.x)),maxX=Math.max(...required.map(p=>p.x)),minY=Math.min(...required.map(p=>p.y)),maxY=Math.max(...required.map(p=>p.y));
   for(let y=-minY;y<4-maxY;y++)for(let x=-minX;x<4-maxX;x++){
    const consumed=[],posts=[];let wildResource=null;
    if(!required.every(p=>{const i=(y+p.y)*4+x+p.x,v=board[i];
     if(matchesResource(v,p.r)){consumed.push(i);if(p.r==="*"&&card.id==="guildhall")wildResource=v;return true;}
     if(v?.buildingId==="trading-post"&&!(card.id==="guildhall"&&p.r==="*")){posts.push(i);return true;}return false;
    })||!consumed.length)continue;
    // Guildhall with waived wildcard remains locked pending a ruling.
    // A waived wildcard carries no actual resource; resolve the designation as an explicit event.
    const miss=shape[omitted],mx=x+miss.x,my=y+miss.y,missing=mx<0||mx>3||my<0||my>3?null:my*4+mx;
    consumed.sort((a,b)=>a-b);posts.sort((a,b)=>a-b);
    const targets=(freeTarget?[...emptyCells(board),...consumed]:consumed).filter(i=>i!==missing);
    for(const target of targets){const m={kind:"build",cardId:card.id,consumed,posts,target,waived:true,missing,...(wildResource?{resource:wildResource}:{})};out.set(JSON.stringify(m),m);}
   }
  }
 }
 return [...out.values()];
}
export function bazaarEvent(board,builtIndex){
 const at=board.findIndex(c=>c?.buildingId==="bivouac-bazaar");
 if(at<0||at===builtIndex||Math.abs(at%4-builtIndex%4)+Math.abs((at>>2)-(builtIndex>>2))!==1)return null;
 return {kind:"bazaar-move",optional:true,at};
}
export function keepNameChoices(board){
 return board.flatMap((c,at)=>c?.buildingId==="keep"?(c.stored??[]).map((resource,slot)=>({kind:"name",resource,at,slot})):[]);
}
