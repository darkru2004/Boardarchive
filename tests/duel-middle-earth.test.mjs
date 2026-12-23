import assert from 'node:assert/strict';
import game from '../games/duel-family/duel-middle-earth.js';
import {makeRng} from '../sdk/core/rng.js';
const rng=makeRng(91),s=game.newGame({players:[{seat:0,human:true},{seat:1,human:false}],options:{},rng});
assert.equal(game.meta.id,'duel-middle-earth');const d=game.botChoose(s,{},rng,{seat:game.currentSeat(s)});assert.deepEqual(game.legalMoves(s).find(a=>JSON.stringify(a)===JSON.stringify(d.move)),d.move);game.applyMove(s,d.move,rng);assert.deepEqual(game.restore(JSON.parse(JSON.stringify(s))),s);
