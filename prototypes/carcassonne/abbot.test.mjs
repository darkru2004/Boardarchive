import assert from 'node:assert/strict';
import {TILES,GARDEN_IDS,BASE_IDS,validateTiles} from './tiles.mjs';
import {newGame,legalMoves,applyMove,analyze,points} from './engine.mjs';
import {chooseCharacterMove} from './strategy.mjs';
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
assert.equal(validateTiles(),72);assert.equal(BASE_IDS.length,24);assert.equal(GARDEN_IDS.length,8);
let games=0,actions=0,abbotPlacements=0,recalls=0;
for(let i=0;i<40;i++){const rng=seed(i+801);const players=2+i%4;let s=newGame({players,rng,abbot:true,farmers:i%2===0});const ids=[...s.deck,s.draw];assert.equal(ids.filter(id=>id.endsWith('-g')).length,8);
let steps=0;while(s.phase!=='over'){const moves=legalMoves(s),m=chooseCharacterMove(s,{traits:{skill:5,patience:8,risk:4,aggression:4}},rng);assert(moves.some(x=>JSON.stringify(x)===JSON.stringify(m)));abbotPlacements+=Number(m.type==='abbot');recalls+=Number(m.type==='recall-abbot');s=applyMove(s,m);assert(++steps<=142);
const tiles=Object.values(s.board);assert.equal(s.stock.reduce((a,b)=>a+b,0)+tiles.filter(t=>t.m&&t.m.kind!=='abbot').length,players*7);assert.equal(s.abbots.reduce((a,b)=>a+b,0)+tiles.filter(t=>t.m?.kind==='abbot').length,players);
assert.equal(tiles.length+s.deck.length+s.discard.length+Number(s.phase==='place'),72);}
assert(s.abbots.every(x=>x===1));assert(s.stock.every(x=>x===7));games++;actions+=steps;}
assert(abbotPlacements>0&&recalls>0);
// Garden cannot be claimed with a standard meeple. Early recall scores nearby tiles.
let s=newGame({players:2,rng:seed(1),abbot:true});s.board={'0,0':{id:'E-g',r:0}};s.last='0,0';s.phase='meeple';s.seat=0;s.deck=['B'];s.draw='E-g';
const g=TILES['E-g'].groups.findIndex(g=>g.type==='garden');assert(!legalMoves(s).some(m=>m.type==='meeple'&&m.g===g));assert(legalMoves(s).some(m=>m.type==='abbot'&&m.g===g));
s=applyMove(s,{type:'abbot',g});assert.equal(s.abbots[0],0);s.seat=0;s.phase='meeple';s.board['1,0']={id:'B',r:0};s.last='1,0';s.deck=[];assert.equal(points(analyze(s.board).component('0,0',g),true),2);s=applyMove(s,{type:'recall-abbot',k:'0,0'});assert.equal(s.scores[0],2);assert.equal(s.abbots[0],1);
console.log(JSON.stringify({games,actions,abbotPlacements,recalls,illegalMoves:0}));
