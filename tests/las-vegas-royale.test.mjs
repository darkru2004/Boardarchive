import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../games/las-vegas-royale.js';
import {makeRng} from '../core/rng.js';
import {validateDialoguePack} from '../core/dialogue.js';
import {readFileSync} from 'node:fs';
const players=n=>Array.from({length:n},(_,seat)=>({seat}));
const setup=(n,seed=1)=>{const rng=makeRng(seed),s=R.newGame({players:players(n),rng});return {rng,s};};
test('Royale deck and descending prize pairs',()=>{const {s}=setup(3);assert.equal(R.banknotes().length,90);assert.deepEqual(Array.from({length:8},(_,i)=>R.banknotes().filter(b=>b.value===(i+3)*10000).length),[11,11,13,15,13,11,9,7]);assert.ok(s.casinos.every(c=>c.bills.length===2));const totals=s.casinos.map(c=>c.bills.reduce((a,b)=>a+b.value,0));assert.deepEqual(totals,totals.slice().sort((a,b)=>b-a));assert.deepEqual(s.chips,[2,2,2]);});
test('Biggy weighs two and pass consumes chip but not dice',()=>{const {s,rng}=setup(3);const p=s.seat;s.phase='place';s.rolled=[{face:2,big:true},{face:2,big:false}];R.applyMove(s,{type:'place',face:2},rng);assert.equal(s.casinos[1].counts[p],3);assert.deepEqual(s.remaining[p],{own:6,big:0,neutral:0});const j=s.seat,before={...s.remaining[j]};R.applyMove(s,{type:'roll'},rng);R.applyMove(s,{type:'pass'},rng);assert.equal(s.chips[j],1);assert.deepEqual(s.remaining[j],before);});
test('Royale chip scoring and neutral dice',()=>{const {s}=setup(2);assert.equal(s.casinos.reduce((a,c)=>a+c.counts[2],0),8);s.wallets=[[{value:50000}],[{value:30000}]];s.chips=[0,2];assert.deepEqual(R.result(s).ranking.map(x=>[x.seat,x.score,x.rank]),[[1,50000,1],[0,50000,2]]);});
for(const n of [2,3,4,5])test('Royale '+n+' seats 200 seeded games',()=>{for(let i=1;i<=200;i++){const {s,rng}=setup(n,i);let steps=0;while(!R.isOver(s)){assert.ok(++steps<=500);const {move}=R.botChoose(s,{},rng);assert.ok(R.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));R.applyMove(s,move,rng);const b=[...s.deck,...s.wallets.flat(),...s.casinos.flatMap(c=>c.bills)];assert.equal(b.length,90);assert.equal(new Set(b.map(x=>x.id)).size,90);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);}assert.equal(s.round,3);}});
test('20-character casino dialogue pack contract',()=>{const pack=JSON.parse(readFileSync(new URL('../data/dialogue/games/las-vegas.json',import.meta.url)));const chars=JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url)));const ids=(Array.isArray(chars)?chars:chars.characters).map(c=>c.id);assert.deepEqual(validateDialoguePack(pack,'las-vegas',ids),[]);assert.equal(Object.keys(pack.events).length,5);for(const e of Object.values(pack.events))assert.equal(Object.keys(e.lines).length,20);});

import {exactBankPayment,activateTile,settleTiles,PILOT_TILES} from '../games/las-vegas-tiles.js';
test('bank payment uses exact existing note ids and no synthetic cash',()=>{
 const bank=[{id:'a',value:30000},{id:'b',value:40000},{id:'c',value:70000}];
 assert.deepEqual(exactBankPayment(bank,70000),[2]);assert.deepEqual(exactBankPayment(bank,110000),[2,1]);assert.equal(exactBankPayment(bank,10000),null);
});
test('special pilot reserves round bills separately from bank',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:PILOT_TILES},rng});
 assert.equal(s.deck.length,24);assert.equal(s.bank.length,54);assert.equal(s.tiles.length,3);
 assert.equal(new Set([...s.deck,...s.bank,...s.casinos.flatMap(c=>c.bills)].map(b=>b.id)).size,90);
 assert.throws(()=>R.newGame({players:players(3),options:{specialTiles:['A1','C1','D1']},rng}));
});
test('Jackpot failure advances, win pays exact banknote and resets',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:PILOT_TILES},rng});
 const t=s.tiles[0];s.bank=[{id:'jackpot-40',value:40000}];
 const miss=[0,1];activateTile(s,1,0,0,{int:()=>miss.shift()});assert.equal(t.jackpot,40000);
 const win=[2,3];activateTile(s,1,0,0,{int:()=>win.shift()});assert.equal(t.jackpot,30000);assert.equal(s.wallets[0][0].id,'jackpot-40');
});
test('High Five threshold and single token, payment at settlement',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:PILOT_TILES},rng});
 s.bank=[{id:'high-100',value:100000}];s.casinos[1].counts[0]=6;activateTile(s,2,0,4,rng);s.casinos[1].counts[1]=5;activateTile(s,2,1,4,rng);
 assert.equal(s.tiles[1].highFiveOwner,0);assert.equal(s.wallets[0].length,0);settleTiles(s);assert.equal(s.wallets[0][0].id,'high-100');assert.equal(s.wallets[1].length,0);
});
test('Pay Day counts occupied casinos, not dice',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:PILOT_TILES},rng});
 s.bank=[{id:'pay-30',value:30000}];s.casinos[2].counts[0]=4;activateTile(s,3,0,0,rng);assert.equal(s.chips[0],3);
 s.casinos[0].counts[0]=1;s.casinos[1].counts[0]=2;activateTile(s,3,0,3,rng);assert.equal(s.wallets[0][0].id,'pay-30');
});
