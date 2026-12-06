import assert from 'node:assert/strict';
import {newSolo,soloMoves,soloApply,soloResult} from './solo.mjs';
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
let games=0,actions=0,tiles=0,ends={tiles:0,meeples:0};
for(let i=0;i<100;i++){
 const rng=seed(i+1000);let s=newSolo({rng,meeples:3+i%3});assert.deepEqual(s.scores,[1,2,3]);assert.equal(s.piles.flat().length,70);
 let steps=0;while(s.phase!=='over'){
  const ms=soloMoves(s);assert(ms.length);const m=ms[Math.floor(rng()*ms.length)];
  s=soloApply(s,m);assert(++steps<400);
  assert.equal(Object.keys(s.board).length+s.piles.flat().length+s.discard.length+Number(s.draw!==null),72);
  assert.equal(s.stock.reduce((a,b)=>a+b,0)+Object.values(s.board).filter(t=>t.m).length,s.meeples*3);
  if(steps%9===0)s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(soloResult(s),Math.min(...s.scores));assert(s.stock.every(n=>n===s.meeples));ends[s.endReason]++;games++;actions+=steps;tiles+=s.turn;
}
// Explicit scoring order: two complete cities can be scored in either order.
let s={...newSolo({rng:seed(1)}),phase:'score',draw:null,board:{'0,0':{id:'E',r:0,m:{seat:0,g:0}},'0,-1':{id:'E',r:2},'3,0':{id:'E',r:0,m:{seat:1,g:0}},'3,-1':{id:'E',r:2}},scores:[1,2,3],stock:[3,3,4]};
let m=soloMoves(s);assert.equal(m.length,2);let a=soloApply(s,m.find(x=>x.k==='0,0'));assert.deepEqual(a.scores,[5,2,3]);a=soloApply(a,soloMoves(a)[0]);assert.deepEqual(a.scores,[5,6,3]);
let b=soloApply(s,m.find(x=>x.k==='3,0'));assert.deepEqual(b.scores,[1,2,3]);
console.log(JSON.stringify({games,actions,tiles,ends}));

// Last tile ends normal scoring immediately, even if it completes a city.
// Synthetic boundary fixture: not a claim that a full game reached 60 points.
let last={...newSolo({rng:seed(21),meeples:7}),board:{'0,0':{id:'E',r:0,m:{seat:0,g:0}}},piles:[[],[],[]],draw:'E',phase:'place',seat:0,scores:[59,60,61],stock:[6,7,7],turn:70};
last=soloApply(last,{type:'place',k:'0,-1',r:2});
assert.deepEqual(soloMoves(last),[{type:'skip'}]);
last=soloApply(last,{type:'skip'});
assert.equal(last.phase,'final-score');assert.equal(last.endReason,'tiles');
assert.deepEqual(last.scores,[59,60,61]);
last=soloApply(last,soloMoves(last)[0]);assert.equal(last.phase,'over');assert.deepEqual(last.scores,[61,60,61]);assert.equal(soloResult(last),60);
// No stock + free feature forces immediate end, without regular scoring.
let exhausted={...newSolo({rng:seed(22)}),board:{'0,0':{id:'B',r:0}},last:'0,0',phase:'meeple',seat:0,stock:[0,4,4],scores:[1,2,3]};
assert.deepEqual(soloMoves(exhausted),[{type:'exhausted'}]);
exhausted=soloApply(exhausted,{type:'exhausted'});assert.equal(exhausted.endReason,'meeples');assert.equal(exhausted.phase,'over');
console.log('Solo last-tile and exhaustion boundary fixtures passed');
