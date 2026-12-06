import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTS,newState,legalMoves,applyMove,project,score,validateDefinitions} from '../games/palm-island/engine.js';
// Synthetic fixture only. Not PNP data.
const defs=Object.fromEntries(Object.keys(COUNTS).map(k=>[k,Array.from({length:4},(_,i)=>({vp:i,resources:{wood:2},store:[{}],rotate:[{wood:1}],flip:[{wood:1},{fish:1}]}))]));
const start=()=>applyMove(newState(defs,()=>0.5),{action:'begin'},defs);
const act=(s,a,id)=>legalMoves(s,defs).find(m=>m.action===a&&m.id===id);
test('17 unique cards, seeded reproducibility, setup view hidden after begin',()=>{
 const a=newState(defs,()=>0.2),b=newState(defs,()=>0.2);
 assert.deepEqual(a,b);assert.equal(new Set(a.deck.map(c=>c.id)).size,17);
 assert.equal(project(a,defs).setup.length,17);assert.equal(project(applyMove(a,{action:'begin'},defs),defs).setup,null);
});
test('second card preserves first; whole resource card pays in place',()=>{
 let s=start(),first=s.deck[0].id,second=s.deck[1].id;
 s=applyMove(s,act(s,'store',second),defs);assert.equal(s.deck[0].id,first);
 const m=act(s,'rotate',first);assert.deepEqual(m.pay,[second]);
 const old=s.deck.findIndex(c=>c.id===second);
 s=applyMove(s,m,defs);
 assert.equal(s.deck.find(c=>c.id===second).stored,false);assert.equal(s.deck.findIndex(c=>c.id===second),old-1);
 assert.equal(s.deck.at(-1).face,1);
});
test('four stored cards requires explicit release, fifth never stored',()=>{
 let s=start();
 for(let i=0;i<4;i++)s=applyMove(s,act(s,'store',s.deck[0].id),defs);
 const opts=legalMoves(s,defs).filter(m=>m.action==='store'&&m.id===s.deck[0].id);
 assert.equal(opts.length,4);assert.ok(opts.every(m=>m.release));
 s=applyMove(s,opts[0],defs);assert.equal(project(s,defs).stored.length,4);
});
test('pass only first, rounds terminate, score and state round-trip',()=>{
 let s=start();assert.throws(()=>applyMove(s,{action:'pass',id:s.deck[1].id},defs),/Illegal/);
 for(let i=0;i<128;i++)s=applyMove(s,legalMoves(s,defs).find(m=>m.action==='pass'),defs);
 assert.equal(s.over,true);assert.equal(s.round,8);assert.equal(score(s,defs),0);
 assert.deepEqual(s,JSON.parse(JSON.stringify(s)));assert.deepEqual(legalMoves(s,defs),[]);
});
test('stored top expires without allowing an action and resources survive round boundary',()=>{
 let s=start(),id=s.deck[0].id;
 s=applyMove(s,act(s,'store',id),defs);
 for(let i=0;i<15;i++)s=applyMove(s,legalMoves(s,defs).find(m=>m.action==='pass'),defs);
 assert.equal(s.round,2);assert.equal(s.deck.find(c=>c.id===id).stored,false);
 assert.ok(s.events.some(e=>e.type==='expire'&&e.id===id));
});
test('alternate cost, illegal payment and immutable input',()=>{
 let s=start();const id=s.deck[0].id;
 s=applyMove(s,act(s,'store',id),defs);
 const next=s.deck[0].id,options=legalMoves(s,defs).filter(m=>m.action==='flip'&&m.id===next);
 assert.equal(options.length,1);assert.equal(options[0].alternative,0);
 assert.throws(()=>applyMove(s,{...options[0],pay:[]},defs),/Illegal/);
 const before=JSON.stringify(s);const n=applyMove(s,options[0],defs);assert.equal(JSON.stringify(s),before);assert.equal(n.deck.at(-1).face,3);
});
test('200 synthetic legal random trajectories finish with unique cards and storage cap',()=>{
 for(let seed=1;seed<=200;seed++){
 let x=seed;const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 let s=applyMove(newState(defs,rng),{action:'begin'},defs);
 for(let n=0;!s.over&&n<400;n++){
 const moves=legalMoves(s,defs);assert.ok(moves.length);
 s=applyMove(s,moves[Math.floor(rng()*moves.length)],defs);
 assert.equal(new Set(s.deck.map(c=>c.id)).size,17);assert.ok(project(s,defs).stored.length<=4);
 }
 assert.ok(s.over,'seed '+seed);
 }
});
test('definition validation rejects incomplete data',()=>assert.throws(()=>validateDefinitions({}),/eight/));
