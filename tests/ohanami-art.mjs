import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeDefinitions,artSlotsFor,kind,deck,scorePreview,points} from '../games/ohanami/ohanami.js';
import {cardDefinition} from '../sdk/core/card-engine.js';
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.find(g=>g.id==='ohanami');
assert.equal(entry.art.groups.reduce((a,g)=>a+g.max,0),46);
const all=makeDefinitions(()=>true).map(cardDefinition),fallback=makeDefinitions().map(cardDefinition);
assert.equal(entry.art.groups.find(g=>g.id==='digit').max,10);
assert.equal(all.length,120);
assert.equal(fallback.length,120);
const kinds=['water','plant','stone','sakura'],seen=new Set();
for(const n of deck()){
 const d=all[n-1],s=artSlotsFor(n),i=kinds.indexOf(kind(n));
 assert.equal(s.symbol,i+1);assert.equal(s.frame,i+1);assert.equal((s.motif-1)%4,i);assert.ok(s.motif>=1&&s.motif<=12);
 assert.equal(d.layers.length,2);assert.equal(d.layers[0].art.group,'face');assert.equal(d.layers[0].art.slot,s.motif);assert.equal(d.layers[1].value,n);assert.deepEqual(d.layers[1].rect,[.10,.085,.30,.095]);assert.ok(d.layers.every(l=>l.id!=='tight-symbol'&&l.id!=='corner'));seen.add(s.motif);
 for(const l of d.layers.filter(l=>l.art)){const g=entry.art.groups.find(g=>g.id===l.art.group);assert.ok(g&&l.art.slot<=g.max);}
 assert.ok(fallback[n-1].layers.some(l=>l.kind==='number'&&l.value===n));
}
assert.equal(seen.size,12);
console.log('Ohanami: 120 cards, 12 motifs, 4 symbols, 46 slots and fallback OK');

const legacy=makeDefinitions(g=>g!=='face').map(cardDefinition);assert.ok(legacy.every(d=>d.layers.length===4&&d.layers[0].art.group==='frame'));console.log('V3 fallback retained');

const suits=Object.fromEntries(kinds.map(k=>[k,deck().filter(n=>kind(n)===k)]));
const g=[suits.sakura.slice(0,12),[],[]], pair=suits.sakura.slice(12,14);
const p=scorePreview(g,2,pair);
assert.deepEqual(p.rows.map(x=>x.total),[13,14]);
assert.equal(p.total,27);assert.deepEqual(p.byRound,[0,0,27]);
assert.equal(g[0].length,12);
assert.equal(scorePreview(g,2,pair,[-1,0]).total,13);
assert.equal(scorePreview(g,2,pair,[0,-1]).total,13);
assert.equal(scorePreview(g,2,pair,[-1,-1]).total,0);
assert.deepEqual(scorePreview([suits.sakura.slice(0,14),[],[]],3,suits.sakura.slice(14,16)).rows.map(x=>x.total),[15,0]);
assert.equal(scorePreview([suits.sakura.slice(0,15),[],[]],3,suits.sakura.slice(15,17)).total,0);
for(let r=1;r<=3;r++){for(const k of kinds){const n=suits[k][0],a=scorePreview([[],[],[]],r,[n]);const expected=[1,2,3].map(t=>t<r?0:points([[n],[],[]],t));assert.deepEqual(a.byRound,expected);}}
console.log('Score preview: per-round values, two blossoms, discard, cap and immutable garden OK');
