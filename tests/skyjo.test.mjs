import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game from '../games/skyjo/skyjo.js';
import { makeRng } from '../sdk/core/rng.js';
import { contractCheck } from '../sdk/core/runner.js';
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.find(g=>g.id==='skyjo');
const chars=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url))).characters;
const counts=Array.from({length:15},(_,i)=>i===0?5:i===2?15:10);
function conserve(s){const hist=Array(15).fill(0);for(const v of [...s.deck,...s.discard,...s.boards.flatMap(b=>b.filter(Boolean).map(c=>c.v)),...(s.held===null?[]:[s.held])])hist[v+2]++;assert.deepEqual(hist,counts);}
const traits={skill:8,aggression:5,risk:4,patience:7};
for(let n=2;n<=8;n++){
 const rng=makeRng(n+42),s=game.newGame({players:Array.from({length:n},(_,seat)=>({seat})),options:{},rng});
 for(let step=0;!game.isOver(s);step++){
  assert(step<5000);conserve(s);
  const seat=game.currentSeat(s),a=game.botChoose(s,traits,makeRng(step+1),{seat});
  assert(game.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(a.move)));
  if(step%29===0){const x=JSON.parse(JSON.stringify(s)),hidden=x.boards.flatMap(b=>b.filter(c=>c&&!c.up)),pool=[...hidden.map(c=>c.v),...x.deck].reverse();hidden.forEach(c=>c.v=pool.pop());x.deck=pool;assert.deepEqual(game.botChoose(x,traits,makeRng(step+1),{seat}),a);}
  game.applyMove(s,a.move,rng);
  if(s.phase==='summary'){const {raw,points,finisher,penalty}=s.scoring;assert.equal(penalty,raw[finisher]>0&&raw.some((v,i)=>i!==finisher&&v<=raw[finisher]));assert.deepEqual(points,raw.map((v,i)=>i===finisher&&penalty?v*2:v));}
 }
 conserve(s);assert(s.totals.some(v=>v>=100));assert.equal(game.result(s).ranking.length,n);
}
const report=contractCheck(game,entry,chars,{games:Number(process.env.SKYJO_GAMES||200),seed:77});
assert(report.ok,report.problems.join('\n'));console.log(JSON.stringify(report.sims.map(s=>({count:s.count,ok:s.ok,errors:s.errors,illegal:s.illegal,warnings:s.warnings})),null,2));
