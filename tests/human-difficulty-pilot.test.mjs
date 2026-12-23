import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRng} from '../sdk/core/rng.js';
import salad from '../games/point-salad/point-salad.js';
import flip from '../games/flip7/flip7.js';
import skyjo from '../games/skyjo/skyjo.js';
import * as yahtzee from '../games/yahtzee/yahtzee-engine.js';
for(const [id,g,n] of [['salad',salad,2],['flip',flip,3],['skyjo',skyjo,2],['yahtzee',yahtzee,2]])test(id+' skill pilot legal, deterministic, immutable',()=>{for(const skill of [1,2,4,6,10]){const rng=makeRng(9182+skill),s=g.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{mode:'base'}});let steps=0;while(!g.isOver(s)){const legal=g.legalMoves(s),before=JSON.stringify(s),traits={skill,risk:3,patience:5,random:skill===1},info={seat:g.currentSeat(s)};const a=g.botChoose(s,traits,makeRng(steps+9),info),b=g.botChoose(s,traits,makeRng(steps+9),info);assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);assert.ok(legal.some(m=>JSON.stringify(m)===JSON.stringify(a.move)));g.applyMove(s,a.move,rng);assert.ok(++steps<4000);}}});

import uno from '../games/uno-family/uno.js';
import sushi from '../games/sushigo/sushigo.js';
import lama from '../games/lama/lama.js';
import nimmt from '../games/six-nimmt/6-nimmt.js';
import kittens from '../games/exploding-kittens/exploding-kittens.js';
for(const [id,g,max] of [['uno',uno,4],['sushi',sushi,5],['lama',lama,6],['nimmt',nimmt,10],['kittens',kittens,4]])test(id+' mixed skill all seat counts',()=>{for(let n=2;n<=max;n++){const rng=makeRng(1902+n),s=g.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng});let steps=0;while(!g.isOver(s)){const seat=g.currentSeat(s),skill=[2,5,8,10,3,6,1,7,4,9][(seat+1902+n)%10],traits={skill,risk:seat%2?8:3,patience:seat%2?3:8,aggression:seat%2?7:3,random:skill===1},info={seat},legal=g.legalMoves(s),before=JSON.stringify(s),a=g.botChoose(s,traits,makeRng(steps+1902),info),b=g.botChoose(s,traits,makeRng(steps+1902),info);assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);assert.ok(legal.some(m=>JSON.stringify(m)===JSON.stringify(a.move)));g.applyMove(s,a.move,rng);assert.ok(++steps<6000);}}});

import projectL from '../games/project-l/project-l.js';
import azul from '../games/azul/azul.js';
import * as ohanami from '../games/ohanami/ohanami-engine.js';
import draftosaurus from '../games/draftosaurus/draftosaurus.js';
import {rules as cascadiaRules} from '../games/cascadia/cascadia-rules.mjs';
import {botChoose as cascadiaChoose} from '../games/cascadia/cascadia-ai.mjs';
for(const [id,g] of [['project-l',projectL],['azul',azul],['ohanami',ohanami],['draftosaurus',draftosaurus],['cascadia',{...cascadiaRules,botChoose:cascadiaChoose}]])test(id+' spatial personality legal match',()=>{const rng=makeRng(5201),s=g.newGame({players:[{seat:0,characterId:'fern'},{seat:1,characterId:'erwin'}],rng});let steps=0;while(!g.isOver(s)){const seat=g.currentSeat(s),t=seat?{skill:9,risk:7,patience:4,aggression:8}:{skill:3,risk:3,patience:8,aggression:3},info={seat},legal=g.legalMoves(s),before=JSON.stringify(s),input=()=>id==='project-l'?JSON.parse(before):s,a=g.botChoose(input(),t,makeRng(steps+5201),info),b=g.botChoose(input(),t,makeRng(steps+5201),info);assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);assert.ok(legal.some(m=>JSON.stringify(m)===JSON.stringify(a.move)));assert.notEqual(g.applyMove(s,a.move,rng),false);assert.ok(++steps<2500);}});

import qwixx from '../games/qwixx/qwixx.js';
import splendor from '../games/splendor/splendor.js';
for(const [id,g,options] of [['qwixx',qwixx,{mode:'base'}],['splendor',splendor,{}]])test(id+' human strategy legal deterministic match',()=>{const rng=makeRng(8201),s=g.newGame({players:[{seat:0},{seat:1}],options,rng});let steps=0;while(!g.isOver(s)){const seat=g.currentSeat(s),t={skill:seat?9:2,risk:seat?8:2,patience:seat?3:8,aggression:seat?8:3},info={seat},before=JSON.stringify(s),legal=g.legalMoves(s),a=g.botChoose(s,t,makeRng(steps+8201),info),b=g.botChoose(s,t,makeRng(steps+8201),info);assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);assert.ok(legal.some(x=>JSON.stringify(x)===JSON.stringify(a.move)));assert.notEqual(g.applyMove(s,a.move,rng),false);assert.ok(++steps<4000);}});
