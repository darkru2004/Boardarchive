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

// C3.1 Messages: deterministic full games and all 8 effect paths.
const {newGame:msgNew,legalMoves:msgMoves,applyMove:msgApply,messageChoices}=await import('./engine.mjs');
const {chooseCharacterMove:msgBot}=await import('./strategy.mjs');
const random=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
let messagesSeen=new Set(),messageGames=0,messageActions=0;
for(let i=0;i<24;i++){
 const rng=random(20261206+i),players=2+i%4;let s=msgNew({players,rng,messages:true,abbot:i%2===0,largeMeeple:i%3===0});
 let steps=0;
 while(s.phase!=='over'){
  const ms=msgMoves(s),m=msgBot(s,{traits:{skill:5,patience:5,risk:5,aggression:5}},rng);assert(ms.some(q=>JSON.stringify(q)===JSON.stringify(m)));
  if(s.phase==='message-resolve'){messagesSeen.add(s.messages.card);assert.equal(s.messages.stack.length,7);}
  const v=viewFor(s,s.seat);assert(v.messages.stack.every(x=>x===null));assert.deepEqual(msgMoves(v),ms);
  s=msgApply(s,m);assert(++steps<500);
  if(s.phase!=='message-track')for(let j=0;j<players;j++)assert.equal(s.scores[j],s.messages.tracks[j].reduce((a,b)=>a+b,0));
  assert.equal(s.messages.stack.length+Number(s.messages.card!==null),8);
  if(steps%9===0)s=JSON.parse(JSON.stringify(s));
 }
 assert(s.stock.every(x=>x===7));if(s.largeMeeples)assert(s.largeMeeples.every(x=>x===1));assert.equal(s.messages.card,null);messageGames++;messageActions+=steps;
}
function msgFixture(card){
 const s=msgNew({players:2,rng:random(7),messages:true});s.board={'0,0':{id:'C',r:0,m:{seat:0,g:0}},'3,0':{id:'U',r:0,m:{seat:0,g:0}},'6,0':{id:'B',r:0,m:{seat:0,g:1}},'9,0':{id:'B',r:0,m:{seat:0,g:0}}};
 s.stock=[3,7];s.phase='message-resolve';s.seat=0;s.scores=[5,0];s.messages.tracks=[[5,0],[0,0]];s.messages.card=card;s.messages.stack=[1,2,3,4,5,6,7,8].filter(n=>n!==card);s.messages.turnSeat=0;s.messages.activeTrack=0;s.deck=['B'];return s;
}
for(let card=1;card<=8;card++){
 const s=msgFixture(card),choices=messageChoices(s);assert(choices.some(x=>x.move.type==='message-two'));
 const choice=choices.find(x=>x.move.type!=='message-two');assert(choice,'message '+card);
 const n=msgApply(s,choice.move);assert.equal(n.scores[0],5+choice.points);assert.equal(n.seat,card===4?0:1);assert.equal(n.messages.stack.at(-1),card);assert.equal(n.phase,'place');
 if(card===8)assert.equal(n.stock[0],4);
}
// Passing a multiple of five is not landing on it; no second draw from bonus.
let t=msgFixture(1);t.phase='message-track';t.messages.card=null;t.messages.stack=[1,2,3,4,5,6,7,8];t.messages.pending=[{seat:0,points:6}];t.messages.activeTrack=null;t.scores[0]=11;
t=msgApply(t,{type:'track-main'});assert.equal(t.phase,'place');assert.equal(t.messages.card,null);
console.log(JSON.stringify({messageGames,messageActions,observedCards:[...messagesSeen],allEightEffectFixtures:true}));
