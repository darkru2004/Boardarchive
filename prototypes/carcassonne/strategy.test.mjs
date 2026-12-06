import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame,applyMove,legalMoves} from './engine.mjs';
import {chooseCharacterMove} from './strategy.mjs';
const roster=JSON.parse(readFileSync(new URL('../../data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
assert.equal(roster.length,20);
const seeded=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const groups=[...Array.from({length:4},(_,i)=>roster.slice(i*5,i*5+5)),roster.slice(0,2),roster.slice(5,8),roster.slice(10,14)];
let games=0,turns=0,moves=0;
for(const [i,group] of groups.entries()){
 const rng=seeded(711+i);let s=newGame({players:group.length,rng,farmers:i!==5});let steps=0;
 while(s.phase!=='over'){
  const m=chooseCharacterMove(s,group[s.seat],rng);assert(legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)),'AI illegal');
  s=applyMove(s,m);assert(++steps<=142);assert(s.stock.every(x=>x>=0&&x<=7));
  assert.equal(s.stock.reduce((a,b)=>a+b,0)+Object.values(s.board).filter(t=>t.m).length,group.length*7);
  assert.equal(Object.keys(s.board).length+s.deck.length+s.discard.length+Number(s.phase==='place'),72);
 }
 assert(s.stock.every(x=>x===7));games++;turns+=s.turn;moves+=steps;
}
console.log(JSON.stringify({characters:roster.length,games,turns,moves,illegalMoves:0,deadlocks:0}));
