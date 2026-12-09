// S4: competitive strategy bands, public information and existing special-mode policy.
import assert from 'node:assert/strict';
import {ai} from '../games/cascadia-ai.mjs';
import {rules} from '../games/cascadia-rules.mjs';
import {makeRng} from '../core/rng.js';
for(const n of [2,3,4]){
 const rng=makeRng(180000+n),s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{mode:'A'}});
 for(let k=0;k<6&&!s.over;k++){
  const before=JSON.stringify(s);
  for(const band of [[2,3],[4,5,6],[7,8],[9,10]]){
   const tr={skill:band[0],risk:6,patience:4,aggression:7},tb=JSON.stringify(tr),a=ai.botChoose(s,tr,makeRng(k+99),{characterId:'rapi'});
   assert.equal(JSON.stringify(tr),tb);assert(rules.validate(s,a.move));
   for(const skill of band.slice(1))assert.deepEqual(ai.botChoose(s,{...tr,skill},makeRng(k+99),{characterId:'rapi'}),a);
  }
  const hidden=JSON.parse(before);hidden.deck.reverse();hidden.bag.reverse();
  assert.deepEqual(ai.botChoose(s,{skill:10},makeRng(88)),ai.botChoose(hidden,{skill:10},makeRng(88)));
  const legal=rules.legalMoves(s);
  assert.deepEqual(ai.botChoose(s,{skill:1,random:true},makeRng(77)).move,legal[Math.floor(makeRng(77).next()*legal.length)]);
  assert.equal(JSON.stringify(s),before);
  rules.applyMove(s,ai.botChoose(s,{skill:8},rng).move,rng);
 }
}
console.log('Cascadia: S4 strategy bands, public information and random legality OK');
