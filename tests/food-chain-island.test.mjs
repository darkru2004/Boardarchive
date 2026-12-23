import test from 'node:test';
import assert from 'node:assert/strict';
import rules,{layouts} from '../games/food-chain-island/food-chain-island-rules.js';
import {makeRng} from '../sdk/core/rng.js';
test('200 seeded base games terminate without illegal actions or lost cards',()=>{
 for(let seed=1;seed<=200;seed++){
  const rng=makeRng(seed);let s=rules.newGame({rng}),steps=0;
  assert.deepEqual(s,rules.newGame({rng:makeRng(seed)}));
  while(!rules.isOver(s)){
   assert.ok(++steps<=100);
   const moves=rules.legalMoves(s);assert.ok(moves.length);
   const {move}=rules.botChoose(s,null,rng);assert.ok(moves.includes(move));
   const before=JSON.stringify(s);const n=rules.applyMove(s,move);
   assert.equal(JSON.stringify(s),before);
   const cards=[...Object.values(n.board).flat(),...n.discard];
   assert.equal(cards.length,16);assert.equal(new Set(cards).size,16);
   s=JSON.parse(JSON.stringify(n));
  }
  assert.equal(rules.result(s).coop.won,Object.keys(s.board).length<=3);
 }
});
const base=(board,next=[])=>({v:1,seat:0,board,sea:[],discard:[],next,pending:[],turn:0,ended:false});
test('predator stack preserves newest prey under all previous cards',()=>{
 const s=base({'0,0':[4,7],'1,0':[6],'2,0':[3]});
 const n=rules.applyMove(s,{kind:'eat',a:'0,0',b:'1,0'});
 assert.deepEqual(n.board['1,0'],[6,4,7]);assert.equal(n.pending[0].kind,'swap');
});
test('fox diagonals, lynx jump and lion restriction',()=>{
 const b={'0,0':[9],'1,0':[8],'1,1':[7],'2,0':[6]};
 assert.ok(rules.legalMoves(base(b,[9])).includes(JSON.stringify({kind:'eat',a:'0,0',b:'1,1'})));
 assert.ok(rules.legalMoves(base(b,[10])).includes(JSON.stringify({kind:'eat',a:'0,0',b:'2,0'})));
 assert.ok(!rules.legalMoves(base(b,[14])).includes(JSON.stringify({kind:'eat',a:'0,0',b:'1,1'})));
});
test('gator reverses destination, not stack order',()=>{
 const n=rules.applyMove(base({'0,0':[7],'1,0':[6]},[13]),{kind:'eat',a:'0,0',b:'1,0'});
 assert.deepEqual(n.board['0,0'],[6,7]);assert.ok(!n.board['1,0']);
});
test('shark bypasses previous restriction and still triggers predator ability',()=>{
 const s=base({'0,0':[11],'1,0':[1]},[14]);s.sea=['shark'];
 const n=rules.applyMove(s,{kind:'shark',a:'0,0',b:'1,0'});
 assert.deepEqual(n.board['1,0'],[1,11]);assert.equal(n.turn,0);assert.equal(n.pending[0].only,11);assert.equal(n.sea.length,0);
});

test('all seven official setups have 16 unique cards and sea difficulty options',()=>{for(let layout=0;layout<layouts.length;layout++)for(const seaCount of [0,1,2]){const s=rules.newGame({rng:makeRng(18),layout,seaCount});assert.equal(Object.keys(s.board).length,16);assert.equal(new Set(Object.values(s.board).flat()).size,16);assert.equal(s.sea.length,seaCount)}});

test('shark replaces old next-turn rules, triggers new ones and is single-use',()=>{const s=base({'0,0':[15],'1,0':[3],'2,0':[9]},[14]);s.sea=['shark'];const n=rules.applyMove(s,{kind:'shark',a:'0,0',b:'1,0'});assert.deepEqual(n.next,[15]);assert.equal(n.sea.length,0);assert.ok(!rules.legalMoves(n).includes(JSON.stringify({kind:'eat',a:'1,0',b:'2,0'})))});
