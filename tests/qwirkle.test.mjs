import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import game from '../games/qwirkle/qwirkle.js';
const fixture=(board,hand)=>({board,hands:[hand,[]],seats:[0,1],seat:0,bag:[],scores:[0,0],over:false,opening:1,turn:0,passes:0});
assert.equal(game.evaluate(fixture({'0,0':0,'1,0':1,'3,0':3,'4,0':4},[2,5]),[{x:2,y:0,id:2},{x:5,y:0,id:5}]).score,12);
assert.equal(game.evaluate(fixture({'0,0':0,'1,0':1,'2,-1':8},[2]),[{x:2,y:0,id:2}]).score,5);
assert.equal(game.evaluate(fixture({'0,0':0},[36]),[{x:1,y:0,id:36}]),null);
assert.equal(game.evaluate(fixture({'0,0':0},[1,2]),[{x:1,y:0,id:1},{x:3,y:0,id:2}]),null);
const ending=fixture({'0,0':0},[1]);game.applyMove(ending,{t:'place',placements:[{x:1,y:0,id:1}]},makeRng(1));
assert.equal(ending.scores[0],8);assert.equal(game.isOver(ending),true);
const ex=fixture({'0,0':0},[1,2]);ex.bag=[3,4];game.applyMove(ex,{t:'exchange',ids:[1,2]},makeRng(1));
assert.deepEqual(ex.hands[0],[4,3]);assert.deepEqual(ex.bag.sort(),[1,2]);assert.equal(ex.scores[0],0);
let turns=0;
const games=Number(process.env.QWIRKLE_SIM_GAMES||30);
if(!Number.isInteger(games)||games<1||games>10000)throw Error("invalid QWIRKLE_SIM_GAMES");
for(let seed=1;seed<=games;seed++){
 const rng=makeRng(seed),n=2+seed%3;
 const s=game.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng});
 while(!game.isOver(s)&&s.turn<300){
  const m=game.botChoose(s,{},rng).move;
  assert.ok(m);
  game.applyMove(s,m,rng);
  const all=[...s.bag,...s.hands.flat(),...Object.values(s.board)];
  assert.equal(all.length,108);assert.equal(new Set(all).size,108);
  for(const seat of s.seats){
   const view=game.viewFor(s,seat);
   assert.deepEqual(view.hand,s.hands[s.seats.indexOf(seat)]);
   assert.ok(!('hands' in view)&&!('bag' in view));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
  turns++;
 }
 assert.ok(game.isOver(s),'nonterminating seed '+seed);
 assert.equal(game.result(s).ranking.length,n);
}
console.log('Qwirkle: 6 focused cases, '+games+' seeded games, '+turns+' turns');

// Seat projection, malicious inputs, and legal guest moves are independent of rendering.
{
 const rng=makeRng(41),s=game.newGame({players:[0,1,2,3].map(seat=>({seat})),rng}),seat=s.seat,m=game.legalMoves(s)[0];
 assert.ok(game.remoteMoveOK(s,seat,m));assert.equal(game.remoteMoveOK(s,(seat+1)%4,m),false);
 assert.equal(game.remoteMoveOK(s,seat,{t:"place",placements:[{x:0,y:0,id:999}]}),false);
 const {guestState}=await import('../games/qwirkle/qwirkle.js');const v=game.viewFor(s,seat),g=guestState(v,seat);
 assert.deepEqual(g.hands[seat],s.hands[seat]);assert.ok(g.hands.filter((_,i)=>i!==seat).flat().every(x=>x===null));assert.ok(g.bag.every(x=>x===null));assert.deepEqual(game.legalMoves(g),game.legalMoves(s));
}
