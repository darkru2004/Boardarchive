// S4 USA policy bands: legality, state immutability, hidden order independence.
import assert from 'node:assert/strict';
import game from '../games/ticket-to-ride.js';
import {makeRng} from '../core/rng.js';
for(const mapId of ['usa-2004','europe-2005','nordic-2007','first-journey-us']){
 const dr=makeRng(209002),s=game.newGame({players:[{seat:0},{seat:1}],rng:dr,options:{mapId}});
 for(let i=0;i<15&&!game.isOver(s);i++){
  const info={seat:s.turn},before=JSON.stringify(s);
  for(const band of [[2,3],[4,5,6],[7,8],[9,10]]){
   const t={skill:band[0],aggression:5,risk:5,patience:5};
   const a=game.botChoose(s,t,makeRng(99),info);
   assert(game.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(a.move)));
   for(const skill of band.slice(1))assert.deepEqual(game.botChoose(s,{...t,skill},makeRng(99),info),a);
  }
  const hidden=JSON.parse(before);hidden.deck.reverse();hidden.ticketDeck.reverse();
  assert.deepEqual(game.botChoose(s,{skill:8},makeRng(77),info),game.botChoose(hidden,{skill:8},makeRng(77),info));
  assert.equal(JSON.stringify(s),before);
  game.applyMove(s,game.botChoose(s,{skill:8},makeRng(i),info).move,dr);
 }
}
console.log('TTR S4 band, legality and hidden-order diagnostic OK');
