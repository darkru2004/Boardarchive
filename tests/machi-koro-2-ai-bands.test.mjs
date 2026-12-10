import assert from 'node:assert/strict';
import {newGame,botChoose,applyMove,legalMoves,isOver} from '../games/machi-koro-2-engine.js';
import {makeRng} from '../core/rng.js';
for(let n=2;n<=5;n++)for(const promo of [false,true]){
 const rng=makeRng(220000+n),s=newGame({players:Array.from({length:n},(_,seat)=>({seat})),options:{promo},rng});
 for(let k=0;k<30&&!isOver(s);k++){
  const before=JSON.stringify(s),hidden=JSON.parse(before);hidden.decks.forEach(d=>d.reverse());
  for(const band of [[2,3],[4,5,6],[7,8],[9,10]]){
   const traits={skill:band[0],aggression:5,risk:5,patience:5},a=botChoose(s,traits,makeRng(99));
   assert(legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(a.move)));
   for(const skill of band.slice(1))assert.deepEqual(botChoose(s,{...traits,skill},makeRng(99)),a);
   assert.deepEqual(botChoose(hidden,traits,makeRng(99)),a);
  }
  assert.equal(JSON.stringify(s),before);
  applyMove(s,botChoose(s,{skill:10},makeRng(k)).move,rng);
 }
}
console.log('Machi Koro 2 S4: bands, legal moves, public information and immutability');
