import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import * as R from '../games/suzume-jong/suzume-jong-rules.js';
import {botChoose,evaluateDiscard} from '../games/suzume-jong/suzume-jong-ai.js';
const t=(type,copy=0)=>(type-1)*4+copy;
test('physical inventory and bonuses',()=>{
 const deck=R.allTiles();assert.equal(deck.length,44);assert.equal(deck.filter(R.isRed).length,13);
 assert.equal(R.scoreHand([t(2),t(3),t(4),t(7),t(7,1),t(7,3)],t(7,2)).score,8);
 assert.equal(R.scoreHand([t(2),t(3),t(4),t(8),t(8,1),t(8,2)],t(8,3)).score,13);
 assert.equal(R.scoreHand([t(1),t(1,1),t(1,2),t(9),t(9,1),t(9,2)],t(1,3)).score,19);
 assert.equal(R.scoreHand([t(1,3),t(2,3),t(3,3),t(11),t(11,1),t(11,2)],t(11,3)).score,23);
 assert.equal(R.scoreHand([t(8),t(9),t(1),t(2),t(2,1),t(2,2)],t(2,3)),null);
 assert.equal(R.qualifies([t(1),t(2),t(3),t(6),t(7),t(8)],t(9)),null);
 assert.equal(R.qualifies([t(1),t(2),t(3),t(6),t(7),t(8)],t(9),2).score,2);
});
test('ron furiten across colors and capped payments',()=>{
 const hand=[t(1),t(2),t(3),t(11),t(11,1)];
 assert.ok(R.canRon(hand,[],t(11,2),t(3,1)));
 assert.equal(R.canRon(hand,[t(11,3)],t(11,2),t(3,1)),null);
 const hand2=[t(2),t(3),t(5),t(5,1),t(5,3)];
 assert.ok(R.canRon(hand2,[],t(4,3),t(5,2)));
 assert.equal(R.canRon(hand2,[t(4)],t(4,3),t(5,2)),null);
 const scores=[3,40,40];assert.equal(R.transfer(scores,0,1,7),3);assert.equal(R.transfer(scores,0,2,7),0);assert.deepEqual(scores,[0,43,40]);
});
test('double ron, seat order and insolvency',()=>{
 const rng=makeRng(1),s=R.newGame({players:[{},{},{}],rng});
 const tile=t(3,3),h1=[t(1),t(2),t(11),t(11,1),t(11,2)],h2=[t(4),t(5),t(9),t(9,1),t(9,3)];
 Object.assign(s,{dealer:1,turn:1,phase:'ron',scores:[3,40,77],dora:t(9,2),hands:[[],h1,h2],rivers:[[tile],[],[]],pending:{tile,from:0,responded:0,winners:[]}});
 R.applyMove(s,'ron',rng);assert.equal(s.phase,'ron');R.applyMove(s,'ron',rng);
 assert.equal(s.phase,'result');assert.deepEqual(s.last.wins.map(w=>w.seat),[1,2]);assert.deepEqual(s.last.wins.map(w=>w.received),[3,0]);assert.deepEqual(s.scores,[0,43,77]);
});
test('tsumo rounded payments and dealer bonus',()=>{
 const rng=makeRng(2),s=R.newGame({players:[{},{},{},{}],rng});
 const hand=[t(2),t(3),t(4,3),t(7),t(7,1),t(7,2)];
 Object.assign(s,{dealer:0,turn:0,phase:'discard',hands:[hand,[],[],[]],dora:t(7,3)});
 R.applyMove(s,'tsumo',rng);assert.equal(s.last.wins[0].nominal,10);assert.deepEqual(s.last.delta,[12,-4,-4,-4]);
});
function play(n,seed,mode='standard'){
 const rng=makeRng(seed),s=R.newGame({players:Array.from({length:n},()=>({})),options:{mode},rng});let steps=0,rounds=0,ron=0,tsumo=0,draw=0;
 while(!R.isOver(s)){
  const me=R.currentSeat(s),v=R.viewFor(s,me);assert.equal(v.hands.filter(Boolean).length,1);assert.equal('stock' in v,false);assert.ok(!v.pending||!('winners' in v.pending));
  const m=botChoose(s,{skill:5+me%5,risk:3+me,aggression:5},rng).move;assert.ok(R.legalMoves(s).includes(m));R.applyMove(s,m,rng);
  const physical=[...s.stock,s.dora,...s.hands.flat(),...s.rivers.flat()];assert.equal(physical.length,44);assert.equal(new Set(physical).size,44);
  assert.equal(s.scores.reduce((a,b)=>a+b,0),n*40);assert.ok(s.scores.every(x=>Number.isInteger(x)&&x>=0));
  if(s.phase==='result'){rounds++;if(s.last.kind==='ron')ron++;else if(s.last.kind==='tsumo')tsumo++;else draw++;}
  if(++steps>5000)throw Error('loop');
 }
 assert.equal(rounds,n*(mode==='quick'?1:4));assert.equal(s.history.length,rounds);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);return {scores:s.scores,steps,rounds,ron,tsumo,draw};
}
for(let n=2;n<=5;n++)test(n+' seats: 200 full games',()=>{
 const total={steps:0,rounds:0,ron:0,tsumo:0,draw:0};for(let i=0;i<200;i++){const r=play(n,n*10000+i);for(const k of Object.keys(total))total[k]+=r[k];}assert.deepEqual(play(n,7),play(n,7));console.log('SUZUME_SIM',n,JSON.stringify(total));
});
test('beginner and quick modes',()=>{for(const mode of ['beginner','quick'])for(let n=2;n<=5;n++)play(n,123,mode);});
test('AI cannot use unseen hand or stock ordering',()=>{const rng=makeRng(19),s=R.newGame({players:[{},{},{}],rng});R.applyMove(s,'draw',rng);const me=s.turn,other=(me+1)%s.n;const copy=JSON.parse(JSON.stringify(s));[copy.stock[0],copy.hands[other][0]]=[copy.hands[other][0],copy.stock[0]];assert.deepEqual(botChoose(s,{},makeRng(1)),botChoose(copy,{},makeRng(1)));});
