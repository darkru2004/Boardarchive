// New-edition expansion data and pure rule primitives. Stage 02 transcription.
// NOT wired into live game yet. Verify the secondary face transcription and
// combined timing adjudications before exposing these modules to players.
export const MODULE = Object.freeze({city:1,post:2,stronghold:4,orient:8});
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o};
const city=(id,a,b)=>({id,faces:[a,b].map(([points,counts,other=0],side)=>({id:id+'-'+(side?'b':'a'),points,counts,other}))});
export const CITIES=freeze([
 city('madrid',[12,[3,0,3,3,3]],[12,[0,3,3,3,3]]),
 city('amboise',[13,[0,0,3,0,4]],[13,[0,0,0,4,3]]),
 city('timbuktu',[13,[3,4,0,0,0]],[13,[4,0,0,3,0]]),
 city('delhi',[13,[0,3,4,0,0]],[14,[2,2,2,2,2]]),
 city('samarkand',[14,[4,0,0,0,0],4],[14,[0,0,0,0,4],4]),
 city('seoul',[15,[0,0,0,0,0],5],[13,[0,0,0,0,0],6]),
 city('krakow',[16,[1,1,1,1,1]],[17,[0,0,0,0,0]])
]);
export const POSTS=freeze([
 {id:'buy-gem',counts:[1,0,0,3,0]},
 {id:'take-two-extra',counts:[2,0,0,0,0]},
 {id:'gold-double',counts:[0,3,0,0,1]},
 {id:'post-prestige',counts:[0,0,5,0,0]},
 {id:'reserve-choice',counts:[0,0,0,0,3]}
]);
const gen=(level,rows)=>rows.map(([cost,prestige,color,units,effect],i)=>({id:'orient-'+level+'-'+String(i+1).padStart(2,'0'),level,deck:'orient',cost:Array.isArray(cost)?{kind:'gem',values:cost}:cost,prestige,color,units,effect}));
const sacrifice=color=>({kind:'sacrifice',color,count:2});
export const ORIENT=freeze([
 ...gen(1,[
 [[3,0,0,0,0],0,null,0,'virtualGold2'],[[0,3,0,0,0],0,null,0,'virtualGold2'],[[0,0,3,0,0],0,null,0,'virtualGold2'],[[0,0,0,3,0],0,null,0,'virtualGold2'],[[0,0,0,0,3],0,null,0,'virtualGold2'],
 [[3,0,0,2,0],0,null,0,'copy'],[[0,3,2,0,0],0,null,0,'copy'],[[0,0,3,0,2],0,null,0,'copy'],[[0,2,0,3,0],0,null,0,'copy'],[[2,0,0,0,3],0,null,0,'copy']]),
 ...gen(2,[
 [[0,0,3,4,0],1,0,2,'none'],[[0,0,0,3,4],1,1,2,'none'],[[4,0,0,0,3],1,2,2,'none'],[[3,4,0,0,0],1,3,2,'none'],[[0,3,4,0,0],1,4,2,'none'],
 [[4,3,0,0,1],1,null,0,'copyThenFree1'],[[0,4,0,1,3],1,null,0,'copyThenFree1'],[[3,1,4,0,0],1,null,0,'copyThenFree1'],[[1,0,3,4,0],1,null,0,'copyThenFree1'],[[0,0,1,3,4],1,null,0,'copyThenFree1']]),
 ...gen(3,[
 [[0,6,3,1,0],1,0,1,'free2'],[[0,0,6,3,1],1,1,1,'free2'],[[1,0,0,6,3],1,2,1,'free2'],[[3,1,0,0,6],1,3,1,'free2'],[[6,3,1,0,0],1,4,1,'free2'],
 [sacrifice(2),3,0,1,'none'],[sacrifice(3),3,1,1,'none'],[sacrifice(4),3,2,1,'none'],[sacrifice(0),3,3,1,'none'],[sacrifice(1),3,4,1,'none']])
]);
// Owned records carry resolved color/units, not a live reference to a copied card.
export function ownedFacts(owned,cardFor,posts=[],nobles=0) {
 const bonus=[0,0,0,0,0],counts=[0,0,0,0,0];let points=3*nobles;
 for(const o of owned){
  const d=cardFor(o.id);if(!d)throw Error('unknown card '+o.id);
  const col=o.resolvedColor!==undefined?o.resolvedColor:d.color;
  const units=o.resolvedUnits!==undefined?o.resolvedUnits:d.units;
  if(col!==null&&Number.isInteger(col)&&col>=0&&col<5){counts[col]++;bonus[col]+=units;}
  points+=d.prestige;
 }
 if(posts.includes('post-prestige'))points+=new Set(posts).size;
 return {bonus,counts,points,cards:owned.length};
}
export function qualifiesCity(city,facts){
 return facts.points>=city.points&&city.counts.every((v,i)=>facts.counts[i]>=v)&&(!city.other||facts.counts.some((v,i)=>!city.counts[i]&&v>=city.other));
}
export function setupCities(rng){
 return rng.shuffle(CITIES.map(c=>c.id)).slice(0,3).map(id=>rng.shuffle(CITIES.find(c=>c.id===id).faces.slice())[0]);
}
export function cityRanking(players,goals){
 const rows=players.map((facts,seat)=>({seat,points:facts.points,cards:facts.cards,qualified:goals.some(g=>qualifiesCity(g,facts))}));
 rows.sort((a,b)=>Number(b.qualified)-Number(a.qualified)||b.points-a.points||a.cards-b.cards||a.seat-b.seat);
 let rank=0;return rows.map((v,i)=>{const prev=rows[i-1];if(!prev||v.qualified!==prev.qualified||v.points!==prev.points||v.cards!==prev.cards)rank=i+1;return {...v,rank}});
}
export function availablePosts(counts,owned){
 return POSTS.filter(p=>!owned.includes(p.id)&&p.counts.every((v,i)=>counts[i]>=v)).map(p=>p.id);
}
// Gold cannot split a double unit across colors. This is minimum payment,
// not an enumeration of all alternate legal payments.
export function goldNeeded(cost,bonus,tokens,double=false){
 return cost.reduce((n,v,i)=>n+Math.ceil(Math.max(0,v-bonus[i]-tokens[i])/(double?2:1)),0);
}
// At most one seat may occupy a card. All entries represent physical pieces.
export function canAccess(holds,id,seat){return !holds.some(h=>h.card===id&&h.seat!==seat);}
export function strongholdTargets(holds,market,seat){
 const ids=market.filter(id=>id!=null);
 const own=holds.filter(h=>h.seat===seat),reserve=3-own.length;
 const moves=[];
 for(const id of ids){
  const enemy=holds.filter(h=>h.card===id&&h.seat!==seat);
  if(enemy.length===1)moves.push({type:'remove',card:id,owner:enemy[0].seat});
  if(enemy.length)continue;
  if(reserve>0)moves.push({type:'place',card:id});
  for(const from of new Set(own.map(h=>h.card)))if(from!==id)moves.push({type:'move',from,card:id});
 }
 return moves;
}
export function conquestTargets(holds,market,seat){
 return market.filter(id=>id!=null&&canAccess(holds,id,seat)&&holds.filter(h=>h.card===id&&h.seat===seat).length===3);
}
export function sacrificePairs(owned,color,cardFor){
 const matching=owned.filter(o=>(o.resolvedColor!==undefined?o.resolvedColor:cardFor(o.id).color)===color);
 const copied=matching.filter(o=>o.copiedFromId!=null).length;
 const must=Math.min(copied,2),out=[];
 for(let a=0;a<matching.length;a++)for(let b=a+1;b<matching.length;b++){
  const pair=[matching[a],matching[b]];
  if(pair.filter(o=>o.copiedFromId!=null).length===must)out.push(pair.map(o=>o.id));
 }
 return out;
}
