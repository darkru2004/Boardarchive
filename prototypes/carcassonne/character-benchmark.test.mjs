import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame,applyMove,legalMoves} from './engine.mjs';
import {chooseCharacterMove} from './strategy.mjs';
const roster=JSON.parse(readFileSync(new URL('../../data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
assert.equal(roster.length,20);
const shard=Number(process.env.CC_SHARD||0);assert(Number.isInteger(shard)&&shard>=0&&shard<8);
const seeded=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const summary=Object.fromEntries(roster.map(c=>[c.id,{games:0,wins:0,score:0}]));
let games=0,actions=0;
for(let j=0;j<125;j++){
 const id=shard*125+j,rng=seeded(65000+id),count=2+id%4;
 const group=roster.slice();for(let k=group.length-1;k>0;k--){const p=Math.floor(rng()*(k+1));[group[k],group[p]]=[group[p],group[k]];}group.length=count;
 let s=newGame({players:count,rng,farmers:id%5!==0,abbot:id%2===0,messages:id%3===0}),steps=0;
 while(s.phase!=='over'){
  const m=chooseCharacterMove(s,group[s.seat],rng);assert(legalMoves(s).some(q=>JSON.stringify(q)===JSON.stringify(m)));s=applyMove(s,m);
  assert(++steps<500);assert(s.stock.every(n=>n>=0&&n<=7));assert.equal(Object.keys(s.board).length+s.deck.length+s.discard.length+Number(s.phase==='place'),72);
  for(let seat=0;seat<count;seat++){const placed=Object.values(s.board).filter(t=>t.m?.seat===seat);assert.equal(s.stock[seat]+placed.filter(t=>!t.m.kind).length,7);if(s.abbot)assert.equal(s.abbots[seat]+placed.filter(t=>t.m.kind==='abbot').length,1);}
 }
 assert(s.stock.every(n=>n===7));assert.equal(Object.keys(s.board).length+s.discard.length,72);
 for(let k=0;k<count;k++){const a=summary[group[k].id];a.games++;a.score+=s.scores[k];if(s.scores[k]===Math.max(...s.scores))a.wins++;}
 games++;actions+=steps;
}
console.log(JSON.stringify({shard,games,actions,illegalMoves:0,deadlocks:0,summary}));
