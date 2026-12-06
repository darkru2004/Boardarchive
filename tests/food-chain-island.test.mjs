import test from 'node:test';
import assert from 'node:assert/strict';
import rules,{layouts} from '../games/food-chain-island-rules.js';
import {makeRng} from '../core/rng.js';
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

test('Friendly Waters dolphin reverses stacking and manta prevents ability',()=>{
 const s=base({'0,0':[3],'1,0':[2]});s.sea=['dolphin','manta'];
 const muted=rules.applyMove(s,{kind:'manta'});
 const n=rules.applyMove(muted,{kind:'dolphin',a:'0,0',b:'1,0'});
 assert.deepEqual(n.board['1,0'],[3,2]);assert.equal(n.pending.length,0);assert.equal(n.manta,false);assert.equal(n.sea.length,0);
});
test('octopus resolves a discarded lizard ability without consuming the turn',()=>{
 const s=base({'0,0':[4],'1,0':[2],'2,0':[5]},[14]);s.sea=['octopus'];
 const n=rules.applyMove(s,{kind:'octopus',a:'0,0'});
 assert.deepEqual(n.discard,[4]);assert.equal(n.pending[0].kind,'discard');assert.deepEqual(n.next,[14]);assert.equal(n.turn,0);
});
test('Tough Skies owl retains exactly one random card and eagle preserves all piles',()=>{
 const s=base({'0,0':[0,1,2],'1,0':[3],'2,0':[4]});s.sky=['owl','eagle'];s.random=42;
 const n=rules.applyMove(s,{kind:'owl',a:'0,0'});assert.equal(n.board['0,0'].length,1);assert.equal(n.discard.length,2);
 const m=rules.applyMove(n,{kind:'eagle',a:'0,0',b:'1,0',c:'2,0'});assert.deepEqual(Object.values(m.board).flat().sort(),Object.values(n.board).flat().sort());assert.equal(m.sky.length,0);
 assert.deepEqual(rules.applyMove(s,{kind:'owl',a:'0,0'}),n);
});
test('buzzard restricts predators and incomplete sky objectives prevent wins',()=>{
 const s=base({'0,0':[3],'1,0':[2],'2,0':[1]});s.sky=['buzzard'];
 const n=rules.applyMove(s,{kind:'buzzard'});assert.equal(n.buzzard,3);
 assert.ok(!rules.legalMoves(n).includes(JSON.stringify({kind:'eat',a:'1,0',b:'2,0'})));
 assert.equal(rules.result(n).coop.won,false);
 const m=rules.applyMove(n,{kind:'eat',a:'0,0',b:'1,0'});assert.equal(m.buzzard,2);
});
test('eight expansion combinations, 200 seeds each, preserve cards and terminate',()=>{
 for(const friendly of [false,true])for(const tough of [0,1,2,3])for(let seed=1;seed<=200;seed++){
  const rng=makeRng(seed);let s=rules.newGame({rng,friendly,tough,layout:seed%7}),steps=0;
  while(!rules.isOver(s)){
   assert.ok(++steps<=100);const move=rules.botChoose(s,null,rng).move;assert.ok(rules.legalMoves(s).includes(move));s=rules.applyMove(s,move);
   const cards=[...Object.values(s.board).flat(),...s.discard];assert.equal(cards.length,16);assert.equal(new Set(cards).size,16);
  }
 }
});
