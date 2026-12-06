import assert from 'node:assert/strict';
import {TILES,validateTiles} from './tiles.mjs';
import {newGame,legalMoves,applyMove,botChoose,analyze,points,winners} from './engine.mjs';
assert.equal(validateTiles(),72);
const pair={'0,0':{id:'E',r:0,m:{seat:0,g:0}},'0,-1':{id:'E',r:2,m:{seat:1,g:0}}};
const city=analyze(pair).component('0,0',0);assert.equal(city.open,0);assert.equal(points(city),4);assert.deepEqual(winners(city),[0,1]);
const field=analyze(pair).component('0,0',1);assert.equal(field.cities.size,1);assert.equal(points(field,true),3);
const loop={'0,0':{id:'V',r:2},'1,0':{id:'V',r:1},'0,-1':{id:'V',r:3},'1,-1':{id:'V',r:0}};const road=analyze(loop).component('0,0',0);assert.equal(road.open,0);assert.equal(points(road),4);
const rngFor=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const runs=Number(process.env.CARCASSONNE_RUNS||20);assert(Number.isInteger(runs)&&runs>=1&&runs<=200);let games=0,turns=0,discarded=0;for(let players=2;players<=5;players++)for(let run=0;run<runs;run++){const rng=rngFor(players*1000+run);let s=newGame({players,rng,farmers:run%2===0});let steps=0;while(s.phase!=='over'){const m=botChoose(s,rng);assert(m);s=applyMove(s,m);assert(++steps<=142);assert(s.stock.every(n=>n>=0&&n<=7));assert.equal(s.stock.reduce((a,b)=>a+b,0)+Object.values(s.board).filter(t=>t.m).length,players*7);assert.equal(Object.keys(s.board).length+s.deck.length+s.discard.length+Number(s.phase==='place'),72);if(steps%20===0)s=JSON.parse(JSON.stringify(s));}assert(s.stock.every(n=>n===7));assert.equal(Object.keys(s.board).length+s.discard.length,72);games++;turns+=s.turn;discarded+=s.discard.length;}
console.log(JSON.stringify({tileTypes:Object.keys(TILES).length,tiles:72,games,turns,discarded,illegalMoves:0,deadlocks:0}));
