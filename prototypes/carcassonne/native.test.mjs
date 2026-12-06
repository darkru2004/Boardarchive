import assert from 'node:assert/strict';
import game, {viewFor,remoteMoveOK} from '../../games/carcassonne.js';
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

// Four-human-capable public view/authority test, without exposing deck identities.
const seats=Array.from({length:4},(_,seat)=>({seat,human:true,characterId:null}));
const rng=makeRng(605);
let s=game.newGame({players:seats,options:{abbot:true},rng});
let n=0;
while(!game.isOver(s)){
 const seat=game.currentSeat(s),m=game.legalMoves(s)[0];
 for(let i=0;i<4;i++){
  const v=viewFor(s,i);
  assert.equal(v.humanSeat,i);assert.equal(v.deck.length,s.deck.length);assert(v.deck.every(t=>t===null));
  assert.deepEqual(game.legalMoves(v),game.legalMoves(s));assert.deepEqual(v.board,s.board);
  assert.equal(remoteMoveOK(s,i,m),i===seat);
 }
 assert(!remoteMoveOK(s,seat,{type:'place',k:'999,999',r:0}));
 game.applyMove(s,m,rng);assert(++n<200);
}
assert(!remoteMoveOK(s,0,{type:'skip'}));assert.deepEqual(viewFor({setup:true,deck:['A']},2),{setup:true,humanSeat:2});
assert.throws(()=>viewFor(game.newGame({players:[seats[0]],rng}),0));
console.log(JSON.stringify({fourSeatAuthorityActions:n,privateDeck:true,illegalAccepted:0}));
