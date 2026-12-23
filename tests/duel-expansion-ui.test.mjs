import assert from 'node:assert/strict';
import test from 'node:test';
import seven from '../games/duel-family/7-wonders-duel.js';
import middle from '../games/duel-family/duel-middle-earth.js';
import {modeOf,expansionModes,expansionLabel,extraDescription,choiceLabel,isDraftIntent,expansionActionLabel} from '../games/duel-family/shared/expansion-ui.mjs';
import {makeRng} from '../sdk/core/rng.js';
const players=[{seat:0,human:true},{seat:1,human:false,characterId:'rapi'}];
for(const [game,mode] of [[seven,'pantheon'],[seven,'agora'],[seven,'combined'],[middle,'allies']])test('archive mode '+mode,()=>{
 const rng=makeRng(123),s=game.newGame({players,options:{mode},rng});assert.equal(modeOf(s.duel.game),mode);assert.deepEqual(game.restore(JSON.parse(JSON.stringify(s))),s);
 let n=0,choices=0,extra=0;while(!game.isOver(s)){assert.ok(++n<500);const seat=game.currentSeat(s),v=game.view(s,seat);const moves=game.legalMoves(s);for(const a of moves){if(a.kind==='choose'){assert.equal(typeof choiceLabel(v,a.option,x=>expansionLabel(x)??String(x)),'string');choices++;}const label=expansionActionLabel(v,a,x=>expansionLabel(x)??String(x));if(label)extra++;if(isDraftIntent(a))assert.ok(v.game.draft.some(d=>d.slotId===a.slot));}
 const d=game.botChoose(s,{skill:5},rng,{seat});assert.ok(moves.some(a=>JSON.stringify(a)===JSON.stringify(d.move)));game.applyMove(s,d.move,rng);if(n%13===0)assert.deepEqual(game.restore(JSON.parse(JSON.stringify(s))),s);}
 assert.equal(game.result(s).detail.mode,mode);assert.ok(choices>0);assert.ok(extra>0);console.log('PASS expansion archive '+mode+' '+n+' actions');
});
test('mode incompatibilities and base compatibility',()=>{assert.equal(modeOf(seven.newGame({players,rng:makeRng(1)}).duel.game),'base');assert.throws(()=>middle.newGame({players,options:{mode:'agora'},rng:makeRng(1)}),/DUEL_INVALID_MODE/);assert.throws(()=>seven.newGame({players,options:{mode:'pantheon',solo:'bilkis'},rng:makeRng(1)}),/DUEL_INVALID_MODE/);assert.ok(extraDescription('balrog'));assert.ok(extraDescription('enki'));assert.equal(expansionModes('seven').length,4);});

// Costs are presentation-only: every legal build/wonder quote from the public view must match authority.
import {sevenCost} from '../games/duel-family/shared/games/seven.mjs';
for(const mode of ['base','pantheon','agora','combined'])test('public cost quotes '+mode,()=>{const rng=makeRng(77),s=seven.newGame({players,options:{mode},rng});let n=0;while(!seven.isOver(s)){assert.ok(++n<500);const seat=seven.currentSeat(s),v=seven.view(s,seat);for(const a of v.legalActions.filter(a=>a.kind==='build'||a.kind==='wonder')){const id=a.kind==='wonder'?a.id:v.game.draft.find(d=>d.slotId===a.slot).definitionId;assert.deepEqual(sevenCost(v.game,seat,id,a.kind==='wonder'),sevenCost(s.duel.game,seat,id,a.kind==='wonder'));}const d=seven.botChoose(s,{skill:5},rng,{seat});seven.applyMove(s,d.move,rng);}});
