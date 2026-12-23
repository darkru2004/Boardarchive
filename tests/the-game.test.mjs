import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import game from '../games/the-game/the-game.js';
import {makeRng} from '../sdk/core/rng.js';
import {contractCheck} from '../sdk/core/runner.js';
import {parseCharacters} from '../sdk/core/characters.js';
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.find(g=>g.id==='the-game');
const chars=parseCharacters(JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url)))).characters;
const players=Array.from({length:3},(_,seat)=>({seat,human:seat===0,characterId:seat?'rapi':null}));
const rng=makeRng(123);
const s=game.newGame({players,rng});
s.hands[0]=[20,30];s.piles[0].n=30;
assert(game.legalMoves(s).some(m=>m.kind==='play'&&m.n===20&&m.i===0));
assert(!game.legalMoves(s).some(m=>m.kind==='play'&&m.n===30&&m.i===0));
function run(mode,count,seed){
 const rng=makeRng(seed),players=Array.from({length:count},(_,seat)=>({seat,human:seat===0,characterId:seat?'rapi':null}));
 const s=game.newGame({players,options:{mode},rng});
 let steps=0;while(!game.isOver(s)){
  assert(++steps<220);
  const {move}=game.botChoose(s,{skill:7,aggression:5,risk:5,patience:7},rng);
  assert(game.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));
  game.applyMove(s,move,rng);
  const all=[...s.deck,...s.hands.flat(),...s.history];assert.equal(all.length,98);assert.equal(new Set(all).size,98);
 }
 assert.equal(game.result(s).coop.score,s.total);return s;
}
for(const mode of ['base','fire','extreme','expert'])for(let n=1;n<=5;n++)for(let i=0;i<10;i++)run(mode,n,i+300);
assert.deepEqual(run('base',3,11),run('base',3,11));
const r=contractCheck(game,entry,chars,{games:200,seed:7});
assert(r.ok,JSON.stringify(r.problems));
console.log(JSON.stringify({ok:r.ok,sims:r.sims.map(({count,ok,errors,illegal,coop})=>({count,ok,errors,illegal,coop})),warnings:r.warnings},null,2));
