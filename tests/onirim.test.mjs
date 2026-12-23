import assert from 'node:assert/strict';
import mod,{game} from '../games/onirim/onirim.js';
import {makeRng} from '../sdk/core/rng.js';
const E=["book","glyphs","dreamcatchers","towers","premonitions","crossroads","oniverse"];
let count=0,steps=0,wins=0;
for(let mask=0;mask<128;mask++)for(let j=0;j<8;j++){
const rng=makeRng(mask*100+j+1);let s=mod.newGame({options:{mods:E.filter((_,i)=>mask>>i&1)},rng});let n=0;
while(!mod.isOver(s)){assert(++n<1800);const g=game(s),cards=[g.deck,g.hand,g.row,g.doors,g.discard,g.limbo,g.removed,g.towers,g.denizens,g.stored,g.catches.flat(),g.pending,g.pool,g.ordering,g.keepers.map(k=>k.owner)].flat();assert.equal(cards.length,g.total);assert.equal(new Set(cards.map(c=>c.id)).size,g.total);
const {move}=mod.botChoose(s,{},rng);assert(mod.legalMoves(s).some(x=>x.i===move.i));mod.applyMove(s,move);
if(n===10){let clone=JSON.parse(JSON.stringify(s));assert.deepEqual(mod.legalMoves(clone),mod.legalMoves(s));s=clone;}}
count++;steps+=n;if(mod.result(s).coop.won)wins++;}
console.log({count,steps,wins});
