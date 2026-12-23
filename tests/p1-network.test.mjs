import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import qwirkle from '../games/qwirkle/qwirkle.js';
import vegas from '../games/las-vegas/las-vegas.js';
import labyrinth from '../games/labyrinth/labyrinth.js';
import oh from '../games/ohanami/ohanami.js';
import pl from '../games/project-l/project-l.js';
const players=n=>Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5}}));
for(const [g,options] of [[qwirkle,{}],[vegas,{mode:'classic'}],[vegas,{mode:'classic-plus'}],[vegas,{mode:'royale'}],[vegas,{mode:'royale-special'}],[labyrinth,{quick:true,count:3}],[labyrinth,{}],[oh,{}],[pl,{}]])for(const n of [2,3,4])test(g.meta.id+' '+JSON.stringify(options)+' '+n+' seats: privacy and valid remote moves',()=>{
 const rng=makeRng(226+n),s=g.newGame({players:players(n),options,rng});
 for(let step=0;step<12&&!g.isOver(s);step++){
  const seat=g.currentSeat(s),moves=g.legalMoves(s),m=moves[0];assert.ok(m);
  for(let i=0;i<n;i++){
   const v=g.viewFor(s,i);
   if(g===qwirkle){assert.deepEqual(v.hand,s.hands[i]);assert.ok(!('hands' in v)&&!('bag' in v));}
   if(g===labyrinth){assert.deepEqual(v.pieces[i].goals,s.pieces[i].goals);for(const p of v.pieces)if(p.id!==i)assert.ok(p.goals.every(x=>x===null)&&p.found.every(x=>x===null));}
   if(g===vegas){assert.ok(!('deck' in v)&&!('bank' in v));for(let j=0;j<n;j++)if(j!==i)assert.deepEqual(v.wallets[j],{count:s.wallets[j].length});}
   if(g===oh){assert.ok(!('deck' in v));assert.deepEqual(v.hands[i],s.hands[i]);assert.ok(v.pending.every(x=>x===null));for(let j=0;j<n;j++)if(j!==i)assert.ok(v.hands[j].every(x=>x===null));}
   if(g===pl){assert.ok(v.game.decks.every(d=>d.every(x=>x===null)));assert.ok(!('deck' in v.game));}
  }
  if(g.remoteMoveOK){if(!(g===vegas&&s.phase==='review'))assert.ok(g.remoteMoveOK(s,seat,m));assert.equal(g.remoteMoveOK(s,(seat+1)%n,m),false);assert.equal(g.remoteMoveOK(s,seat,{type:'not-a-move'}),false);}
  if(g===oh)assert.ok(g.validate(s,seat,m));
  assert.notEqual(g.applyMove(s,m,rng),false);
 }
});
