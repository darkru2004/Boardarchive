import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeDefinitions,artSlotsFor,kind,deck} from '../games/ohanami.js';
import {cardDefinition} from '../core/card-engine.js';
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.find(g=>g.id==='ohanami');
assert.equal(entry.art.groups.reduce((a,g)=>a+g.max,0),34);
const all=makeDefinitions(()=>true).map(cardDefinition),fallback=makeDefinitions().map(cardDefinition);
assert.equal(entry.art.groups.find(g=>g.id==='digit').max,10);
assert.equal(all.length,120);
assert.equal(fallback.length,120);
const kinds=['water','plant','stone','sakura'],seen=new Set();
for(const n of deck()){
 const d=all[n-1],s=artSlotsFor(n),i=kinds.indexOf(kind(n));
 assert.equal(s.symbol,i+1);assert.equal(s.frame,i+1);assert.equal((s.motif-1)%4,i);assert.ok(s.motif>=1&&s.motif<=12);
 assert.equal(d.layers.length,4);seen.add(s.motif);
 for(const l of d.layers.filter(l=>l.art)){const g=entry.art.groups.find(g=>g.id===l.art.group);assert.ok(g&&l.art.slot<=g.max);}
 assert.ok(fallback[n-1].layers.some(l=>l.kind==='number'&&l.value===n));
}
assert.equal(seen.size,12);
console.log('Ohanami: 120 cards, 12 motifs, 4 symbols, 34 slots and fallback OK');
