import {CARDS,TOKEN_COUNTS} from './harmonies-data.mjs';
import {C_CELLS,D_CELLS,D_ORDINARY,irrigationMask,makeGeometry,orientations} from './harmonies-expansions.mjs';

// Flat-top axial coordinates, 5/4/5/4/5 columns. State contains only JSON values.
export const CELLS=Object.freeze(Array.from({length:5},(_,q)=>Array.from({length:q%2?4:5},(_,y)=>Object.freeze([q,y-Math.floor(q/2)]))).flat());
const baseGeometry=makeGeometry(CELLS),cGeometry=makeGeometry(C_CELLS),dGeometry=makeGeometry(D_CELLS);
export const NEIGHBORS=baseGeometry.neighbors;
export const geometryFor=side=>side==='C'?cGeometry:side==='D'?dGeometry:baseGeometry;
export const geometryOf=board=>board.length===C_CELLS.length?cGeometry:board.length===D_CELLS.length?dGeometry:baseGeometry;
const top=s=>s.at(-1)||0;
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const building=s=>s.length===2&&s[1]===6&&[2,3,6].includes(s[0]);
const matches=(actual,expected)=>expected[0]===0?building(actual):eq(actual,expected);
const patterns=CARDS.map(c=>orientations(c.pattern,!!c.mirror));
export function canPlace(p,color,cell){
 const s=p.board[cell];
 if(!s||p.cubes[cell]!==null||!Number.isInteger(color)||color<1||color>6)return false;
 if(!s.length)return true;
 if(color===2)return s.length<3&&s.every(x=>x===2);
 if(color===3)return eq(s,[3]);
 if(color===4)return s.length<=2&&s.every(x=>x===3);
 if(color===6)return s.length===1&&[2,3,6].includes(s[0]);
 return false;
}
export function habitatMatches(board,card,cell){
 const {cells,index}=geometryOf(board),origin=cells[cell];if(!origin||!patterns[card])return false;
 return patterns[card].some(pattern=>pattern.every(([q,r,stack])=>{
  const i=index.get([origin[0]+q,origin[1]+r].join(','));
  return i!==undefined&&matches(board[i],stack);
 }));
}
export function canSettle(p,id,cell){
 const c=CARDS[id],held=p.cards.find(c=>c.id===id);
 return !!c&&!!held&&held.placed<c.points.length&&p.cubes[cell]===null&&habitatMatches(p.board,id,cell);
}
const groups=(ids,neighbors=NEIGHBORS)=>{
 const rest=new Set(ids),out=[];
 while(rest.size){const root=rest.values().next().value,q=[root];rest.delete(root);
 for(let k=0;k<q.length;k++)for(const n of neighbors[q[k]])if(rest.delete(n))q.push(n);
 out.push(q);}
 return out;
};
export function riverLength(ids,neighbors=NEIGHBORS){
 const allowed=new Set(ids);let best=0;
 for(const i of allowed){const dist=new Map([[i,1]]),q=[i];
 for(let k=0;k<q.length;k++){const a=q[k],d=dist.get(a);best=Math.max(best,d);for(const n of neighbors[a])if(allowed.has(n)&&!dist.has(n)){dist.set(n,d+1);q.push(n);}}}
 return best;
}
export function scoreDetails(p,side='A'){
 const b=p.board,{cells,neighbors}=geometryOf(b),group=ids=>groups(ids,neighbors),t=b.map(top),where=color=>t.flatMap((v,i)=>v===color?[i]:[]);
 const trees=where(4),mountains=where(2),fields=group(where(5)),water=where(1),buildings=b.flatMap((s,i)=>building(s)?[i]:[]);
 const height=i=>[0,1,3,7][b[i].length];
 const len=riverLength(water,neighbors),wet=side==='D'?irrigationMask(b,neighbors,D_ORDINARY):null;
 const d={trees:trees.reduce((n,i)=>n+(wet?(wet[i]?[0,2,4,9][b[i].length]:0):height(i)),0),mountains:mountains.reduce((n,i)=>n+(neighbors[i].some(j=>t[j]===2)?height(i):0),0),fields:(wet?6:5)*fields.filter(g=>g.length>=2&&(!wet||g.some(i=>wet[i]))).length,buildings:(side==='C'?8:5)*buildings.filter(i=>new Set(neighbors[i].map(j=>t[j]).filter(Boolean)).size>=(side==='C'?4:3)).length,water:side==='B'?5*group(cells.map((_,i)=>i).filter(i=>t[i]!==1)).length:[0,0,2,5,8,11,15][Math.min(6,len)]+4*Math.max(0,len-6),animals:p.cards.reduce((n,c)=>n+(CARDS[c.id].spirit?0:CARDS[c.id].points[c.placed-1]||0),0),spirits:0};
 const spirit=p.cards.find(c=>CARDS[c.id].spirit&&c.placed);
 if(spirit){const sum=(a,f)=>a.reduce((n,i)=>n+f(i),0);switch(spirit.id){
 case 32:d.spirits=sum(fields,g=>g.length>=3?10:2);break;
 case 33:d.spirits=5*fields.length;break;
 case 34:d.spirits=4*trees.filter(i=>b[i].length>=2).length;break;
 case 35:d.spirits=sum(trees,i=>b[i].length===3?1:3);break;
 case 36:d.spirits=4*group(buildings).length;break;
 case 37:d.spirits=6*group(buildings).filter(g=>g.length>=2).length;break;
 case 38:d.spirits=4*mountains.filter(i=>b[i].length>=2).length;break;
 case 39:d.spirits=sum(mountains,i=>b[i].length===3?1:3);break;
 case 40:d.spirits=7*group(water).filter(g=>g.length>=2).length;break;
 case 41:d.spirits=2*water.length;break;
 }}
 return d;
}
export const score=(p,side)=>Object.values(scoreDetails(p,side)).reduce((a,b)=>a+b,0);
function shuffle(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function newGame({players,rng,options={}}){
 if(!Array.isArray(players)||players.length<1||players.length>4)throw Error('players');
 const side=options.side??'A';if(!['A','B','C'].includes(side))throw Error('board side');
 const n=players.length,solo=n===1,size=solo?3:5,spirits=!!options.spirits,cells=geometryFor(side).cells;
 const seats=players.map((p,i)=>p.seat??i);if(new Set(seats).size!==n)throw Error('duplicate seat');
 const bag=shuffle(TOKEN_COUNTS.flatMap((count,c)=>Array(count).fill(c)),rng);
 const deck=shuffle(CARDS.filter(c=>!c.spirit).map(c=>c.id),rng);
 const spiritDeck=spirits?shuffle(CARDS.filter(c=>c.spirit).map(c=>c.id),rng):[];
 const first=Math.floor(rng.next()*n);
 return {seats,side,spirits,solo,active:first,first,round:1,turns:0,over:false,finalRound:false,bag,deck,market:Array.from({length:size},()=>bag.splice(-3)),display:Array.from({length:size},()=>deck.pop()),players:seats.map(seat=>({seat,board:cells.map(()=>[]),cubes:cells.map(()=>null),cards:[],spiritOffer:spirits?spiritDeck.splice(-2):[]})),taken:false,drafted:false,pending:[],discardedTokens:[],discardedCards:[]};
}
export const isOver=s=>s.over;
export const currentSeat=s=>s.over?-1:s.seats[s.active];
export function legalMoves(s){
 if(s.over)return [];
 const p=s.players[s.active],out=[];
 if(p.spiritOffer.length)return p.spiritOffer.map(id=>({type:'spirit',id}));
 if(!s.taken)s.market.forEach((group,slot)=>{if(group.length===3)out.push({type:'take',slot});});
 for(const color of new Set(s.pending))for(let cell=0;cell<p.board.length;cell++)if(canPlace(p,color,cell))out.push({type:'place',color,cell});
 if(!s.drafted&&p.cards.filter(c=>c.placed<CARDS[c.id].points.length).length<4)s.display.forEach((id,slot)=>{if(id!==null)out.push({type:'draft',slot});});
 for(const c of p.cards)if(c.placed<CARDS[c.id].points.length)for(let cell=0;cell<p.board.length;cell++)if(canSettle(p,c.id,cell))out.push({type:'settle',id:c.id,cell});
 if(s.taken&&!s.pending.length){out.push({type:'end'});if(s.solo&&!s.drafted&&s.deck.length)s.display.forEach((id,slot)=>{if(id!==null)out.push({type:'discard',slot});});}
 return out;
}
function endTurn(s){
 const p=s.players[s.active];if(p.board.filter(c=>!c.length).length<=2)s.finalRound=true;
 if(s.solo){s.discardedTokens.push(...s.market.flat());s.market=s.market.map(()=>[]);}
 for(let i=0;i<s.market.length;i++)if(!s.market[i].length){
  if(s.bag.length<3)s.finalRound=true;
  if(s.bag.length>=3)s.market[i]=s.bag.splice(-3);
 }
 for(let i=0;i<s.display.length;i++)if(s.display[i]===null&&s.deck.length)s.display[i]=s.deck.pop();
 s.turns++;s.active=(s.active+1)%s.players.length;
 if(s.active===s.first){if(s.finalRound)s.over=true;else s.round++;}
 s.pending=[];s.taken=false;s.drafted=false;
}
export function applyMove(s,m){
 const move=legalMoves(s).find(x=>Object.keys(x).length===Object.keys(m??{}).length&&Object.keys(x).every(k=>x[k]===m[k]));
 if(!move)throw Error('illegal move');
 const p=s.players[s.active];switch(move.type){
 case 'spirit':p.cards.push({id:move.id,placed:0});p.spiritOffer=[];break;
 case 'take':s.pending=s.market[move.slot];s.market[move.slot]=[];s.taken=true;break;
 case 'place':p.board[move.cell].push(move.color);s.pending.splice(s.pending.indexOf(move.color),1);break;
 case 'draft':p.cards.push({id:s.display[move.slot],placed:0});s.display[move.slot]=null;s.drafted=true;break;
 case 'settle':p.cards.find(c=>c.id===move.id).placed++;p.cubes[move.cell]=move.id;break;
 case 'discard':s.discardedCards.push(s.display[move.slot]);s.display[move.slot]=null;endTurn(s);break;
 case 'end':endTurn(s);break;
 }
 return s;
}
export function result(s){
 const scores=s.players.map(p=>({seat:p.seat,score:score(p,s.side),detail:scoreDetails(p,s.side),animals:p.cubes.filter(c=>c!==null&&!CARDS[c].spirit).length}));
 const sorted=scores.slice().sort((a,b)=>b.score-a.score||b.animals-a.animals);
 const ranking=sorted.map((r,i)=>({seat:r.seat,score:r.score,rank:1+sorted.findIndex(x=>x.score===r.score&&x.animals===r.animals)}));
 let suns;if(s.solo&&s.side!=='C'){const p=s.players[0],spirit=p.cards.find(c=>CARDS[c.id].spirit);suns=[40,70,90,110,130,140,150,160].filter(x=>scores[0].score>=x).length+(s.side==='A'?1:0)+(!spirit?2:[32,33,36,37,40].includes(spirit.id)?1:0);}
 return {ranking,scores,detail:scores.map(x=>({seat:x.seat,score:x.score,...x.detail,animalCount:x.animals})),summary:'하모니즈 정산',...(s.solo?{mode:'solo',...(suns===undefined?{}:{suns})}:{})};
}
