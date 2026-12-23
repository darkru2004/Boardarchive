import assert from 'node:assert/strict';
import game from '../games/ono-99/ono-99.js';
import {makeRng} from '../sdk/core/rng.js';
import {test} from 'node:test';
test('ono-99 offline seeded game',()=>{for(let n=2;n<=6;n++){let rng=makeRng(7+n),s=game.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng}),steps=0;while(!game.isOver(s)&&steps++<5000){const m=game.botChoose(s,{skill:5},rng).move;assert.ok(game.legalMoves(s).some(a=>JSON.stringify(a)===JSON.stringify(m)));game.applyMove(s,m,rng);}assert.ok(game.isOver(s));assert.equal(game.result(s).ranking.length,n);}});
