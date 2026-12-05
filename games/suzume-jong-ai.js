import {allTiles,typeOf,isRed,qualifies,viewFor,legalMoves} from './suzume-jong-rules.js';
// Structural 5-tile waits indexed by five-tile type multiset; partial distances by four-tile subsets.
// Encode 11 counts in base 5: exactly represented and no 32-bit truncation.
const POW=Array.from({length:11},(_,i)=>5**i);
const encode=types=>types.reduce((k,t)=>k+POW[t-1],0);
const combos=[...Array.from({length:11},(_,i)=>[i+1,i+1,i+1]),...Array.from({length:7},(_,i)=>[i+1,i+2,i+3])];
const waits=new Map(),near=new Set(),far=new Set();
for(let a=0;a<combos.length;a++)for(let b=a;b<combos.length;b++){
 const t=[...combos[a],...combos[b]];if(t.some(x=>t.filter(y=>x===y).length>4))continue;
 for(let i=0;i<6;i++){
  const five=t.filter((_,k)=>k!==i),key=encode(five);if(!waits.has(key))waits.set(key,new Set());waits.get(key).add(t[i]);
  for(let j=0;j<5;j++){const four=five.filter((_,k)=>k!==j);near.add(encode(four));for(let k=0;k<4;k++)far.add(encode(four.filter((_,l)=>l!==k)));}
 }
}
function distance(types){
 if(waits.has(encode(types)))return 0;
 for(let i=0;i<5;i++)if(near.has(encode(types.filter((_,j)=>j!==i))))return 1;
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)if(far.has(encode(types.filter((_,k)=>k!==i&&k!==j))))return 2;
 return 3;
}
export function evaluateDiscard(v,id,traits={}){
 const me=v.seat,hand=v.hands[me].filter(t=>t!==id),types=hand.map(typeOf),discardType=typeOf(id);
 const known=new Set([...v.hands[me],v.dora,...v.rivers.flat()]),unseen=allTiles().filter(t=>!known.has(t));
 const waitTypes=waits.get(encode(types))??new Set(),furiten=new Set([...v.rivers[me],id].map(typeOf));
 let ukeire=0,expected=0,ronWeight=0;
 for(const t of unseen){if(!waitTypes.has(typeOf(t)))continue;const d=qualifies([...hand,t],v.dora,v.minScore);if(d){ukeire++;expected+=d.score;ronWeight+=furiten.has(typeOf(t))?0:1;}}
 const dist=distance(types);let improvement=0;
 if(!ukeire){for(const t of unseen){const ts=typeOf(t);if(hand.some((_,i)=>waits.has(encode(types.filter((_,j)=>i!==j).concat(ts)))))improvement++;}}
 const red=hand.filter(isRed).length,dora=types.filter(t=>t===typeOf(v.dora)).length;
 const progress=1-v.stockCount/(43-v.n*5);
 let danger=0;
 for(let i=0;i<v.n;i++)if(i!==me){
  const river=v.rivers[i].map(typeOf);if(river.includes(discardType))continue;
  const otherCopies=unseen.filter(t=>typeOf(t)===discardType).length;
  const seq=discardType<=9?[-2,-1,1,2].filter(d=>discardType+d>=1&&discardType+d<=9).reduce((sum,d)=>sum+unseen.filter(t=>typeOf(t)===discardType+d).length,0)/12:0;
  danger+=(.1+progress*.8)*(otherCopies*.30+seq*.55+(isRed(id)?0.23:0)+(discardType===typeOf(v.dora)?.30:0));
 }
 const risk=(traits.risk??5)/10,aggression=(traits.aggression??5)/10,skill=(traits.skill??5)/10;
 const lead=v.scores[me]-Math.max(...v.scores.filter((_,i)=>i!==me));
 const defense=(1.5-risk)*(.6+skill)*(.75+progress*1.2)*(lead>10?1.25:1);
 const value=(ukeire?16:0)+ukeire*(1.4+aggression*.4)+expected*.16+ronWeight*.8-dist*3.1+improvement*.12+red*.65+dora*.85-danger*defense;
 return {id,value,ukeire,expected,ronWeight,dist,improvement,danger};
}
export function chooseFromView(v,traits,rng){
 const moves=v.moves;if(!moves.length)throw Error('no legal moves');
 if(moves.includes('tsumo'))return {move:'tsumo',reason:'win'};
 if(moves.includes('ron'))return {move:'ron',reason:'win'};
 if(moves.length===1)return {move:moves[0],reason:'forced'};
 const noise=(10-(traits?.skill??5))*.10;
 const candidates=moves.filter(m=>m.startsWith('discard:')).map(move=>{const x=evaluateDiscard(v,Number(move.slice(8)),traits);return {...x,move,rank:x.value+noise*(rng.next()-.5)};}).sort((a,b)=>b.rank-a.rank);
 const best=candidates[0];return {move:best.move,reason:best.ukeire?'wait':best.danger<.2?'safe':'shape'};
}
export function botChoose(s,traits,rng){return chooseFromView(viewFor(s,s.turn),traits,rng);}
