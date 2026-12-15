import assert from 'node:assert/strict';
import test from 'node:test';
import game from '../games/faraway.js';
import {createFarawayRules} from '../games/faraway-rules.mjs';
import {catalog} from '../games/faraway-catalog.mjs';
import {makeRng} from '../core/rng.js';
const E=createFarawayRules(catalog);
test('catalog and reverse scoring',()=>{assert.equal(catalog.regions.length,68);assert.equal(catalog.sanctuaries.length,45);const a=E.score([17,1],[]),b=E.score([1,17],[]);assert.equal(a.regionLines[0].id,1);assert.equal(b.regionLines[0].id,17);assert.equal(a.regionLines[1].points,0);assert.equal(E.score([3],[]).total,4);});
test('2–6 seats, legal choices, JSON round trip, conservation',()=>{for(let n=2;n<=6;n++){for(let seed=1;seed<=10;seed++){const rng=makeRng(seed),players=Array.from({length:n},()=>({human:false})),s=game.newGame({players,rng});assert.deepEqual(JSON.parse(JSON.stringify(s)),s);let steps=0;while(!game.isOver(s)){const legal=game.legalMoves(s);assert(legal.length);const m=game.botChoose(s,{skill:2+seed%7},rng).move;assert(legal.some(x=>x.type===m.type&&x.id===m.id));game.applyMove(s,m,rng);assert(++steps<300);const r=[...s.deck,...s.market,...s.discard,...s.hands.flat(),...s.paths.flat()];assert.equal(r.length,68);assert.equal(new Set(r).size,68);const z=[...s.shrineDeck,...s.offers.flat(),...s.shrines.flat()];assert.equal(z.length,45);assert.equal(new Set(z).size,45);}assert(s.paths.every(p=>p.length===8));assert.equal(game.result(s).ranking.length,n);}}});
