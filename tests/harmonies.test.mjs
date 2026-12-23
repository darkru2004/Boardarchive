import assert from 'node:assert/strict';
import {CARDS,TOKEN_COUNTS} from '../games/harmonies/harmonies-data.mjs';
import {CELLS,NEIGHBORS,newGame,legalMoves,applyMove,isOver,result,canPlace,habitatMatches,scoreDetails,riverLength} from '../games/harmonies/harmonies-rules.mjs';
const rngFor=seed=>({next:()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296});
const players=n=>Array.from({length:n},(_,seat)=>({seat}));
const blank=()=>({board:CELLS.map(()=>[]),cubes:CELLS.map(()=>null),cards:[]});
const idx=(q,r)=>CELLS.findIndex(([a,b])=>a===q&&b===r);
assert.equal(CELLS.length,23);
assert.equal(CARDS.length,42);
assert.equal(CARDS.filter(c=>!c.spirit).length,32);
assert.equal(TOKEN_COUNTS.reduce((a,b)=>a+b,0),120);
for(let i=0;i<23;i++)for(const j of NEIGHBORS[i])assert(NEIGHBORS[j].includes(i));
const p=blank(),center=idx(2,1);
p.board[center]=[3,3];assert(canPlace(p,4,center));assert(!canPlace(p,6,center));
p.board[center]=[2];assert(canPlace(p,2,center));assert(canPlace(p,6,center));assert(!canPlace(p,4,center));
p.cubes[center]=0;assert(!canPlace(p,2,center));p.cubes[center]=null;
p.board[center]=[3,3,4];assert.equal(scoreDetails(p).trees,7);
assert.equal(scoreDetails(blank(),'B').water,5);
const triangle=[idx(1,1),idx(2,1),idx(2,0)];
assert.equal(riverLength(triangle),2);
for(const card of CARDS){
 for(let rot=0;rot<6;rot++){
  const shape=card.pattern.map(([q,r,stack])=>{for(let k=0;k<rot;k++)[q,r]=[-r,q+r];return [q,r,stack]});
  const anchor=CELLS.findIndex(([q,r])=>shape.every(([a,b])=>idx(q+a,r+b)>=0));
  assert(anchor>=0,card.name+' no fitting orientation');
  const b=blank(),[q,r]=CELLS[anchor];
  for(const [a,c,stack] of shape)b.board[idx(q+a,r+c)]=stack[0]===0?[3,6]:[...stack];
  assert(habitatMatches(b.board,card.id,anchor),card.name+' rotation '+rot);
  b.board[anchor]=[];assert(!habitatMatches(b.board,card.id,anchor));
 }
}
let games=0,actions=0;
for(let n=1;n<=4;n++)for(const side of ['A','B'])for(const spirits of [false,true])for(let seed=1;seed<=20;seed++){
 const options={side,spirits},rng=rngFor(seed*4099+n);
 const s=newGame({players:players(n),rng,options});
 assert.deepEqual(s,newGame({players:players(n),rng:rngFor(seed*4099+n),options}));
 assert.deepEqual(s,JSON.parse(JSON.stringify(s)));
 const before=JSON.stringify(s);assert.throws(()=>applyMove(s,{type:'place',color:7,cell:99}));assert.equal(JSON.stringify(s),before);
 let steps=0;
 while(!isOver(s)&&steps++<1000){
  const moves=legalMoves(s);assert(moves.length,'deadlock');
  const settlements=moves.filter(m=>m.type==='settle'),pick=settlements.length?settlements:moves;
  applyMove(s,pick[Math.floor(rng.next()*pick.length)]);
  assert.equal(s.bag.length+s.market.flat().length+s.pending.length+s.discardedTokens.length+s.players.reduce((sum,p)=>sum+p.board.flat().length,0),120);
  assert(s.players.every(p=>p.cards.filter(c=>c.placed<CARDS[c.id].points.length).length<=4));
 }
 assert(isOver(s),'turn limit');assert.equal(s.turns%n,0);assert.equal(result(s).ranking.length,n);
 games++;actions+=steps;
}
console.log('Harmonies P0:',games,'games,',actions,'actions; rotation, scoring, conservation and deterministic setup passed');

import {botChoose} from '../games/harmonies/harmonies-ai.mjs';
import {viewFor,remoteMoveOK} from '../games/harmonies/harmonies.js';
let aiGames=0;
for(let n=1;n<=4;n++){
 const rng=rngFor(n+10);let state=newGame({players:players(n),rng,options:{side:n%2?'A':'B',spirits:true}});
 let steps=0;
 while(!isOver(state)&&steps++<1000){
  const seat=state.seats[state.active],view=viewFor(state,seat);
  assert(view.bag.every(x=>x===null));assert(view.deck.every(x=>x===null));
  assert(view.players.every(p=>p.seat===seat||p.spiritOffer.every(x=>x===null)));
  assert.deepEqual(view.players[state.active].spiritOffer,state.players[state.active].spiritOffer);
  const move=botChoose(state,{skill:n+2},rng).move;
  assert(remoteMoveOK(state,seat,move));assert(!remoteMoveOK(state,-1,move));
  applyMove(state,move);
  if(steps%10===0)state=JSON.parse(JSON.stringify(state));
 }
 assert(isOver(state));assert.equal(result(state).detail.players.length,n);assert(JSON.stringify(result(state).detail).length<=4000);assert(!Array.isArray(result(state).detail));aiGames++;
}
console.log('Harmonies AI/save/network projection:',aiGames,'games');
