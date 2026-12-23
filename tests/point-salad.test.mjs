import assert from 'node:assert/strict';
import game, {deck,points,remaining} from '../games/point-salad/point-salad.js';
import {makeRng} from '../sdk/core/rng.js';
import {contractCheck} from '../sdk/core/runner.js';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
assert.equal(deck.length,108);
for(let b=0;b<6;b++)assert.equal(deck.filter(c=>c.back===b).length,18);
assert.equal(points({kind:'set',req:[2,0,0,0,0,0],p:5},[5,0,0,0,0,0],[]),10);
assert.equal(points({kind:'linear',terms:[[0,3],[1,-2]]},[3,2,0,0,0,0],[]),5);
assert.equal(points({kind:'fewest',v:0,p:7},[0,0,0,0,0,0],[[1,0,0,0,0,0]]),7);
for(let n=2;n<=6;n++)for(let seed=1;seed<=5;seed++){
 const rng=makeRng(seed),s=game.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng});
 assert.equal(remaining(s),n*18);
 while(!game.isOver(s)){
  const m=game.botChoose(s,{skill:8},rng).move;
  assert.ok(game.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));
  game.applyMove(s,m,rng);
  const ids=[...s.piles.flat(),...s.market.filter(x=>x!=null),...s.players.flatMap(p=>[...p.rules,...p.collected])];
  assert.equal(ids.length,n*18);assert.equal(new Set(ids).size,n*18);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
 assert.equal(remaining(s),0);assert.equal(game.result(s).ranking.length,n);
}
const entry=read('../games/index.json').games.find(x=>x.id===game.meta.id);
const characters=read('../sdk/data/characters.json').characters;
const check=contractCheck(game,entry,characters,{games:Number(process.env.GAMES||200)});
console.log(JSON.stringify(check,null,2));assert.equal(check.ok,true,check.problems.join('; '));
