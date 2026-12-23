import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../games/railroad-ink/railroad-ink-engine.js';
import * as G from '../games/railroad-ink/railroad-ink.js';
function seeded(seed=1){return {next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}}}
test('official board, routes and score',()=>{
 assert.equal(Object.keys(E.ROUTES).length,15);
 assert.equal(E.exitAt(1,0,0),'H');assert.equal(E.exitAt(3,0,0),'R');
 assert.equal(E.exitAt(0,1,3),'R');assert.equal(E.exitAt(0,3,3),'H');
 let b=Array(49).fill(null);for(let y=0;y<7;y++)b[y*7+1]={id:'hStraight',rotation:1,flip:false};
 assert.deepEqual(E.score(b),{network:4,highway:7,railway:0,center:0,errors:0,total:11});
 b=Array(49).fill(null);b[24]={id:'overpass',rotation:0,flip:false};
 assert.deepEqual(E.score(b),{network:0,highway:1,railway:1,center:1,errors:4,total:-1});
});
test('same dice, seat-specific revision, simultaneous end barrier and undo',()=>{
 const rng=seeded(6),s=G.newGame({players:Array.from({length:4},()=>({human:true})),rng});
 const m=G.movesFor(s,3).find(a=>a.type==='place'&&a.die===0);
 assert.ok(m);assert.ok(G.remoteMoveOK(s,3,{...m,seq:0}));G.applySeatMove(s,3,m,rng);assert.equal(s.boards[3].used[0],true);
 assert.equal(G.remoteMoveOK(s,3,{...m,seq:0}),false);
 assert.ok(G.remoteMoveOK(s,3,{type:'undo',seq:1}));G.applySeatMove(s,3,{type:'undo'},rng);assert.equal(s.boards[3].used[0],false);
 assert.equal(s.round,1);
 for(const seat of [3,1,0,2]){
  while(!s.ready[seat]&&s.round===1){const moves=G.movesFor(s,seat);const mv=moves.find(a=>a.type==='end')??moves.find(a=>a.die!=null);assert.ok(mv);G.applySeatMove(s,seat,mv,rng);}
 }
 assert.equal(s.round,2);assert.ok(s.ready.every(v=>!v));assert.ok(s.boards.every(b=>JSON.stringify(b.dice)===JSON.stringify(s.boards[0].dice)));
});
