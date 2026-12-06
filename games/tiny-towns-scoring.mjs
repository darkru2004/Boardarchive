// Development scorer. A null total denotes unresolved scoring, never a zero fallback.
// Explicit food assignment preserves player choice; no automatic greedy assignment.
import { CARDS } from "./tiny-towns-data.mjs";
function createScorer(types,size=4){
 const id=c=>c?.buildingId;
 const kind=c=>id(c)==="barrett-castle"?"housing":types[id(c)];
 const check=b=>{if(!Array.isArray(b)||b.length!==size*size)throw Error("Unexpected board size");for(const c of b)if(c!==null&&!(typeof c==="string"&&c.length===1&&"WYRGS".includes(c))&&!types[id(c)])throw Error("Invalid cell");};
 const range=Array.from({length:size*size},(_,i)=>i);
 const dist=(a,b)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size));
 const adjacent=i=>range.filter(j=>dist(i,j)===1);
 const around=i=>range.filter(j=>i!==j&&Math.abs(i%size-j%size)<=1&&Math.abs(Math.floor(i/size)-Math.floor(j/size))<=1);
 const row=i=>range.filter(j=>Math.floor(j/size)===Math.floor(i/size));
 const col=i=>range.filter(j=>j%size===i%size);
 const cross=i=>[...new Set([...row(i),...col(i)])];
 const zone=i=>Math.floor(i%size/2)+(size/2)*Math.floor(i/(size*2));
 const corners=[0,size-1,size*(size-1),size*size-1],center=size===2?range:[5,6,9,10];
 const edge=i=>i%size===0||i%size===size-1||i<size||i>=size*(size-1);
 const weight=c=>id(c)==="barrett-castle"?2:1;
 const sum=(xs,fn)=>xs.reduce((s,x)=>s+fn(x),0);
 const uniq=xs=>new Set(xs.filter(Boolean)).size;
 function components(indices){
  const remain=new Set(indices), result=[];
  while(remain.size){const first=remain.values().next().value, stack=[first],group=[];remain.delete(first);
   while(stack.length){const i=stack.pop();group.push(i);for(const j of adjacent(i))if(remain.delete(j))stack.push(j);}
   result.push(group);
  }return result;
 }
 function feedingSources(b){
  check(b);const needs=range.filter(i=>kind(b[i])==="housing"||id(b[i])==="general-store");
  const groups=components(needs);
  const near=(i,list)=>needs.filter(j=>list(i).includes(j));
  return range.flatMap(i=>{let options=null,capacity=16;switch(id(b[i])){
   case "farm":options=[needs];capacity=4;break;
   case "granary":options=[near(i,around)];break;
   case "greenhouse":options=groups.length?groups:[[]];break;
   case "orchard":options=[near(i,cross)];capacity=6;break;
   case "garden":options=[needs.filter(j=>near(j,adjacent).length===1)];break;
   case "grove":options=[needs.filter(edge)];capacity=5;break;
   case "rice-paddy":options=[needs];capacity=2;break;
   case "windmill":options=[needs.filter(j=>around(j).some(k=>kind(b[k])==="gray"))];break;
  }return options===null?[]:[{index:i,options,capacity}];});
 }
 function validateFeeding(b,assignments={}){
  const sources=feedingSources(b),fed=new Set();
  for(const key of Object.keys(assignments))if(!sources.some(s=>String(s.index)===key))throw Error("Unknown food source");
  for(const s of sources){const list=assignments[s.index]??[];if(!Array.isArray(list)||new Set(list).size!==list.length||!s.options.some(o=>list.every(i=>o.includes(i)))||sum(list,i=>weight(b[i]))>s.capacity)throw Error("Illegal food assignment");
   for(const i of list){if(fed.has(i))throw Error("Duplicate feeding");fed.add(i);}
  }return fed;
 }
 function scoreTown(b,assignments={},ctx={}){
  check(b);const fed=validateFeeding(b,assignments),buildings=range.filter(i=>id(b[i]));
  const indices=k=>buildings.filter(i=>id(b[i])===k);
  const count=k=>indices(k).length;
  const houses=buildings.filter(i=>kind(b[i])==="housing"),fedHouses=houses.filter(i=>fed.has(i)),houseCount=xs=>sum(xs,i=>weight(b[i]));
  const at=(i,k)=>adjacent(i).filter(j=>kind(b[j])===k);
  const has=(i,k)=>at(i,k).length>0;
  const entries=[],unresolved=[];
  const add=(key,points)=>entries.push({key,points});
  const groupScore=(key,n,table,cap)=>{if(!n)return;if(n>=table.length&&!cap){unresolved.push(key+": table overflow");return;}add(key,table[Math.min(n,table.length-1)]);};
  const distinct=xs=>uniq(xs.map(j=>kind(b[j])));
  const maxType=xs=>Math.max(0,...["housing","food","gray","orange","green","black","monument"].map(k=>xs.filter(j=>kind(b[j])===k).length));
  const byId=(xs,k)=>xs.filter(j=>id(b[j])===k);
  const groupIds=new Set(["almshouse","tavern","bistro","townhouse"]);
  for(const i of buildings){const k=id(b[i]),c=b[i];let p=0;if(groupIds.has(k))continue;
   switch(k){
    case "cottage":p=fed.has(i)?3:0;break;
    case "cabin":p=fed.has(i)?2:0;break;
    case "barrett-castle":p=fed.has(i)?5:0;break;
    case "farm":case "granary":case "greenhouse":case "orchard":case "garden":case "grove":case "windmill":case "factory":case "trading-post":case "obelisk-of-the-crescent":case "opaleyes-watch":case "guildhall":case "alchemists-guild":p=0;break;
    case "rice-paddy":p=houseCount(fedHouses);break;
    case "fountain":p=has(i,"gray")?2:0;break;
    case "millstone":p=has(i,"food")||has(i,"yellow")?2:0;break;
    case "shed":case "grindstone":case "hospital":case "architects-guild":p=1;break;
    case "well":p=houseCount(at(i,"housing"));break;
    case "abbey":p=["green","yellow","black"].some(k=>has(i,k))?0:3;break;
    case "chapel":p=houseCount(fedHouses);break;
    case "cloister":p=byId(corners,k).length;break;
    case "temple":p=houseCount(at(i,"housing").filter(j=>fed.has(j)))>=2?4:0;break;
    case "feast-hall":if(!Number.isInteger(ctx.rightFeastHalls)){unresolved.push(k+": right neighbor count");continue;}p=count(k)>ctx.rightFeastHalls?3:2;break;
    case "inn":p=byId(cross(i),k).length===1?3:0;break;
    case "bakery":p=has(i,"food")||has(i,"black")?3:0;break;
    case "market":p=Math.max(byId(row(i),k).length,byId(col(i),k).length);break;
    case "tailor":p=1+byId(center,k).length;break;
    case "theater":p=distinct(cross(i).filter(j=>j!==i&&id(b[j])!==k));break;
    case "bank":case "keep":p=4;break;
    case "warehouse":if(c.stored!==undefined&&(!Array.isArray(c.stored)||c.stored.length>3)){unresolved.push(k+": stored resources");continue;}p=-(c.stored??[]).length;break;
    case "archive-of-the-second-age":p=distinct(buildings.filter(j=>kind(b[j])!=="monument"));break;
    case "cathedral-of-caterina":p=2;break;
    case "fort-ironweed":p=7;break;
    case "grand-mausoleum-of-the-rodina":p=3*houseCount(houses.filter(j=>!fed.has(j)));break;
    case "grove-university":case "bauers-woodland-academy":case "bear-basilica":p=3;break;
    case "mandras-palace":p=2*distinct(adjacent(i));break;
    case "shrine-of-the-elder-tree":if(!Number.isInteger(c.builtCount)||c.builtCount<1){unresolved.push(k+": construction count");continue;}p=[0,1,2,3,4,5,8][Math.min(c.builtCount,6)];break;
    case "silva-forum":p=1+Math.max(0,...[...new Set(buildings.map(j=>kind(b[j])))].flatMap(t=>components(buildings.filter(j=>kind(b[j])===t)).map(g=>g.length)));break;
    case "sky-baths":p=2*(7-distinct(buildings.filter(j=>kind(b[j])!=="monument")));break;
    case "starloom":if(!Number.isInteger(ctx.finishRank)||ctx.finishRank<1){unresolved.push(k+": finish rank");continue;}p=[0,6,3,2,0][Math.min(ctx.finishRank,4)];break;
    case "statue-of-the-bondmaker":p=0;break;
    case "atrium":p=distinct(adjacent(i).filter(j=>kind(b[j])!=="gray"));break;
    case "crypt":p=buildings.filter(j=>kind(b[j])==="gray").length<=2?3:1;break;
    case "wall":p=edge(i)?2:0;break;
    case "church":p=uniq(houses.map(j=>String(zone(j))));break;
    case "meeting-house":p=1+buildings.filter(j=>kind(b[j])==="green"&&dist(i,j)<=2).length;break;
    case "oratory":p=1+houseCount(around(i).filter(j=>kind(b[j])==="housing"));break;
    case "priory":p=1+uniq(fedHouses.map(j=>String(Math.floor(j/size))));break;
    case "malt-house":p=2*Number(has(i,"food"))+2*Number(has(i,"yellow"));break;
    case "wash-house":p=1+distinct(buildings.filter(j=>zone(j)===zone(i)&&kind(b[j])!=="green"));break;
    case "barbershop":p=2*Number(has(i,"housing"))+2*Number(has(i,"black"));break;
    case "bookstore":p=1+distinct(center);break;
    case "general-store":p=fed.has(i)?distinct(corners.filter(j=>kind(b[j])!=="yellow")):0;break;
    case "glaziery":p=1+Math.max(maxType(row(i)),maxType(col(i)));break;
    case "depot":p=2;break;
    case "bivouac-bazaar":if(!Array.isArray(c.stored)){unresolved.push(k+": stored resources");continue;}p=1+c.stored.length;break;
    case "tinier-town":p=0;break;
    default:unresolved.push(k+": missing scoring rule");continue;
   }add(i+":"+k,p);
  }
  groupScore("almshouse",count("almshouse"),[0,-1,5,-3,15,-5,26],true);
  groupScore("tavern",count("tavern"),[0,2,5,9,14,20],true);
  groupScore("bistro",indices("bistro").filter(i=>at(i,"housing").some(j=>fed.has(j))).length,[0,3,7,11,16,22],false);
  groupScore("townhouse",indices("townhouse").filter(i=>indices("townhouse").some(j=>j!==i&&zone(i)===zone(j))).length,[0,0,6,10,15,22],false);
  add("empty",count("cathedral-of-caterina")?0:buildings.length-size*size);
  return {total:unresolved.length?null:sum(entries,e=>e.points),partialTotal:sum(entries,e=>e.points),entries,fed:[...fed],unresolved};
 }
 return {feedingSources,validateFeeding,scoreTown};
}
export const { feedingSources,validateFeeding,scoreTown }=createScorer(Object.fromEntries(CARDS.map(c=>[c.id,c.type])));

export function optimizeFeeding(board,ctx={}){
 const scorer=board.length===4?tinyScorer:{feedingSources,scoreTown};
 const sources=scorer.feedingSources(board),weight=i=>board[i]?.buildingId==="barrett-castle"?2:1;
 let states=new Map([[0,{}]]);
 for(const f of sources){
  const options=new Map([[0,[]]]);
  for(const list of f.options){
   const walk=(k,mask,used,indices)=>{
    if(k===list.length){options.set(mask,indices.slice());return;}
    walk(k+1,mask,used,indices);
    const i=list[k],w=weight(i);
    if(used+w<=f.capacity){indices.push(i);walk(k+1,mask|(1<<i),used+w,indices);indices.pop();}
   };walk(0,0,0,[]);
  }
  const next=new Map();
  for(const [mask,assignment] of states)for(const [add,indices] of options){
   if(mask&add)continue;const combined=mask|add;
   if(!next.has(combined))next.set(combined,{...assignment,[f.index]:indices});
  }
  states=next;
 }
 let best=null;
 for(const assignment of states.values()){
  const result=scorer.scoreTown(board,assignment,ctx);
  if(result.total===null)continue;
  if(!best||result.total>best.result.total)best={assignment,result};
 }
 return best??{assignment:null,result:scorer.scoreTown(board,{},ctx)};
}

const tinyScorer=createScorer(Object.fromEntries(CARDS.map(c=>[c.id,c.type])),2);
export const scoreTinyTown=tinyScorer.scoreTown;
