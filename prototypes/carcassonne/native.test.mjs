import assert from 'node:assert/strict';
import game from '../../games/carcassonne.js';
import {makeRng} from '../../core/rng.js';
import {runBotGame,buildPlayers} from '../../core/runner.js';
import {readFileSync} from 'node:fs';
const roster=JSON.parse(readFileSync(new URL('../../data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
let games=0,actions=0;
for(let count=1;count<=5;count++){
 const seats=Array.from({length:count},(_,seat)=>({seat,human:seat===0,characterId:seat===0?null:roster[seat-1].id}));
 const players=buildPlayers(seats,roster,game.meta.id);
 for(let i=0;i<2;i++){
  const result=runBotGame(game,players,makeRng(count*100+i),{maxSteps:400});
  assert.equal(result.illegal,0);assert(game.isOver(result.state));
  assert.equal(result.result.ranking.length,count);assert(result.result.ranking.every(row=>Number.isInteger(row.score)));
  assert.deepEqual(JSON.parse(JSON.stringify(result.state)),result.state);
  games++;actions+=result.steps;
 }
}
console.log(JSON.stringify({games,actions,illegalMoves:0,deadlocks:0}));
