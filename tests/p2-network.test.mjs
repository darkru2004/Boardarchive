import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import sj from '../games/suzume-jong/suzume-jong.js';
import tc from '../games/thirteen-clues/thirteen-clues.js';
import fp from '../games/flash-point/flash-point.js';
import sp from '../games/sprawlopolis/sprawlopolis.js';
const players=n=>Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5}}));
for(const [g,options] of [[sj,{mode:'quick'}],[sj,{mode:'beginner'}],[sj,{mode:'standard'}],[tc,{secret:true}],[fp,{mode:'family'}],[fp,{mode:'expert',map:1}],[sp,{mode:'normal'}],[sp,{mode:'hard'}]])for(const n of [2,3,4])test(g.meta.id+' '+JSON.stringify(options)+' '+n+' seats projection',()=>{
 const rng=makeRng(149+n),s=g.newGame({players:players(n),options,rng});
 for(let step=0;step<24&&!g.isOver(s);step++){
  const seat=g.currentSeat(s),legal=g.legalMoves(s);assert.ok(legal.length);
  for(let i=0;i<n;i++){
   const v=g.viewFor(s,i);
   if(g===sj){assert.ok(!('stock' in v));assert.deepEqual(v.hands[i],s.hands[i]);assert.ok(v.hands.every((h,j)=>j===i||h===null));assert.equal(v.drawn,i===seat?s.drawn:null);assert.deepEqual(v.moves,i===seat?legal:[]);}
   if(g===tc){assert.ok(!('info' in v)&&!('hands' in v));assert.deepEqual(v.cases[i],[]);assert.deepEqual(v.private,s.private[i]);assert.deepEqual(v.seen,s.seen[i]);assert.ok(v.history.every(e=>!e.audience||e.audience.includes(i)));}
   if(g===fp){assert.ok(v.deck.every(x=>x===null));assert.ok(v.poi.every(t=>t.known||t.v===null));assert.deepEqual(v.fire,s.fire);}
   if(g===sp){assert.equal(v.humanSeat,i);assert.deepEqual(v.hands[i],s.hands[i]);assert.ok(v.hands.every((h,j)=>j===i||h.every(x=>x===null)));assert.ok(v.deck.slice(0,-1).every(x=>x===null));assert.equal(v.deck.at(-1),s.deck.at(-1));}
  }
  let move=g===tc?legal.find(m=>m.type==='ask'&&m.secret)||legal[0]:g===fp?legal.find(m=>m.k==='end')||legal[0]:rng.pick(legal);
  assert.notEqual(g.applyMove(s,move,rng),false);
 }
});
