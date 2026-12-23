import assert from 'node:assert/strict';
import {test} from 'node:test';
import E from '../games/fox-in-the-forest-duet/fox-in-the-forest-duet-engine.js';
import {makeRng} from '../sdk/core/rng.js';
test('seeded complete cooperative games conserve cards and gems, and hide private information',()=>{
 for(let seed=1;seed<=200;seed++){
  const rng=makeRng(seed), bots=[makeRng(seed+1000),makeRng(seed+2000)],s=E.newGame({rng});
  let actions=0;
  while(!E.isOver(s)){
   E.assertState(s);
   const actor=E.currentSeat(s),v=E.viewFor(s,actor);
   assert.equal('hands' in v,false);assert.equal('deck' in v,false);assert.equal('gifts' in v,false);
   const m=E.chooseFromView(v,bots[actor],seed%2===0&&actor===0).move;
   assert.ok(E.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));
   E.applyMove(s,m,rng);assert.ok(++actions<300);
   if(actions%7===0)E.assertState(JSON.parse(JSON.stringify(s)));
  }
  E.assertState(s);assert.equal(E.result(s).coop.won,s.status==='won');
 }
});
test('rank and movement definitions are consistent across suits',()=>{
 for(let i=0;i<30;i++){assert.equal(E.rank(i),i%10+1);assert.equal(E.suit(i),Math.floor(i/10));assert.equal(E.paws(i),E.PAWS[E.rank(i)])}
});
