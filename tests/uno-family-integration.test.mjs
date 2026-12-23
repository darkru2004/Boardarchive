// UNO family adapter regression: does not add a release gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRng} from '../sdk/core/rng.js';
import {compatInfo,checkCompat} from '../sdk/core/compat.js';
import legacy from '../games/uno-family/uno.js';
import expansion from '../games/uno-family/uno-expansion.js';
import allWild from '../games/uno-family/uno-all-wild.js';
import mercy from '../games/uno-family/uno-no-mercy.js';
import spin from '../games/uno-family/uno-spin.js';
import golf from '../games/uno-family/uno-golf.js';
import {CLASSIC_PACKS} from '../games/uno-family/uno-family-decks.js';
const entries=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games;
const players=Array.from({length:4},(_,seat)=>({seat,human:seat===0}));
const stable=moves=>moves.map(m=>JSON.stringify(m)).sort();
const opts=[
 [expansion,{packs:Object.keys(CLASSIC_PACKS)}],
 [allWild,{}],[mercy,{expanded:false}],[mercy,{expanded:true}],
 [spin,{singleRound:true}],[golf,{}]
];
test('classic legacy and nested expansion have distinct room and save identities',()=>{
 const base=entries.find(e=>e.id==='uno'),add=entries.find(e=>e.id==='uno-expansion');
 assert.equal(legacy.meta.id,base.id);
 assert.equal(base.compatVersion,1);
 assert.equal(add.variantOf,'uno');
 assert.equal(expansion.meta.id,add.id);
 assert.equal(checkCompat(compatInfo(base),compatInfo(add)).code,'game');
 assert.equal(checkCompat(compatInfo(add),compatInfo(add)).ok,true);
 assert.equal(legacy._t.CARDS.length,108);
});
test('new UNO registry and module metadata agree',()=>{
 for(const [game] of opts){
  const entry=entries.find(e=>e.id===game.meta.id);
  assert.ok(entry);
  for(const k of ['id','version','compatVersion','minutes','players','net'])assert.deepEqual(entry[k],game.meta[k],game.meta.id+': '+k);
 }
});
test('projected current-seat state allows the same moves as authoritative state',()=>{
 for(const [game,options] of opts){
  const rng=makeRng(29);
  const s=game.newGame({players,rng,options});
  let steps=0;
  while(!game.isOver(s)&&steps++<6000){
   const seat=game.currentSeat(s),v=game.viewFor(s,seat);
   assert.deepEqual(stable(game.legalMoves(v)),stable(game.legalMoves(s)),game.meta.id+' '+s.phase);
   const {move}=game.botChoose(s,{},rng);
   game.applyMove(s,move,rng);s.rev++;
   game._t.check(s);
  }
  assert.ok(game.isOver(s),game.meta.id);
 }
});

test('Stack limit applies only to newly created games containing Stack',()=>{
 const create=(n,packs)=>expansion.newGame({players:Array.from({length:n},()=>({})),rng:makeRng(77),options:{packs}});
 assert.equal(create(6,['stack']).n,6);
 assert.throws(()=>create(7,['stack']),/최대 6인/);
 assert.throws(()=>create(10,['reverse','stack']),/최대 6인/);
 assert.equal(create(10,['reverse']).n,10);
});

test('Stack house limit counts committed actions and finishes after the existing attack chain',()=>{
 const rng=makeRng(93),s=expansion.newGame({players:Array.from({length:6},()=>({})),rng,options:{packs:['stack']}});
 let steps=0;
 while(!expansion.isOver(s)&&steps<500){const m=expansion.botChoose(s,{},rng).move;expansion.applyMove(s,m,rng);steps++;assert.equal(s.stackActions,steps);expansion._t.check(s);if(steps>=300&&!expansion.isOver(s))assert.ok(['reaction','colorChallenge'].includes(s.phase));}
 assert.ok(expansion.isOver(s));assert.ok(s.limitEnd);assert.ok(steps>=300&&steps<500);assert.equal(expansion.result(s).ranking[0].seat,s.winner);assert.equal(s.hands[s.winner].length,Math.min(...s.hands.map(h=>h.length)));assert.equal(expansion.viewFor(s,0).stackLimit,300);
 const other=expansion.newGame({players,rng:makeRng(1),options:{packs:['reverse']}});assert.equal(other.stackActions,undefined);
});
