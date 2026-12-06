import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../games/cant-stop-engine.js';
import {makeRng} from '../core/rng.js';
function setup(n=2,options={},seed=1){const rng=makeRng(seed);return {s:E.newGame({players:Array.from({length:n},(_,seat)=>({seat})),options,rng}),rng};}
test('board has 83 steps and all 3 pairings',()=>{assert.equal(E.columns.reduce((a,n)=>a+E.height(n),0),83);assert.deepEqual(E.pairings([1,4,5,6]),[[5,11],[6,10],[7,9]]);});
test('must use both sums where possible; third runner conflict allows either',()=>{const {s}=setup();s.phase='choose';s.dice=[1,4,5,6];assert.deepEqual(E.legalMoves(s).map(m=>m.sums),[[5,11],[6,10],[7,9]]);s.active={2:1,3:1};assert.deepEqual(E.legalMoves(s).map(m=>m.sums),[[5],[11],[6],[10],[7],[9]]);});
test('double advances twice, bust rolls back, stop claims',()=>{const {s,rng}=setup();s.phase='choose';s.dice=[1,2,1,2];E.applyMove(s,{type:'climb',sums:[3,3]},rng);assert.equal(s.active[3],2);assert.equal(s.progress[s.seat][3],0);const seat=s.seat;s.active={2:1,3:2,4:1};E.applyMove(s,{type:'roll'},{int:()=>5});assert.equal(s.last.type,'bust');assert.equal(s.progress[seat][3],0);assert.deepEqual(s.active,{});s.phase='decide';s.active={2:3};E.applyMove(s,{type:'stop'},rng);assert.equal(s.claimed[2],(seat+1)%2);});
test('no resting and jump',()=>{const {s,rng}=setup(2,{noRest:true,jump:true});s.progress[1-s.seat][5]=1;s.phase='choose';s.dice=[1,4,5,6];E.applyMove(s,{type:'climb',sums:[5,11]},rng);assert.equal(s.active[5],2);s.active[5]=1;assert.equal(E.canStop(s),false);});
test('probability exact at 7 alone',()=>{const {s}=setup();s.active={7:1,2:3,12:3};assert.equal(E.survival(s),834/1296);});
for(const [n,options] of [[2,{}],[3,{}],[4,{}],[5,{mode:'extended'}],[6,{mode:'extended'}],[2,{mode:'long'}],[3,{mode:'quick'}],[4,{noRest:true,jump:true}]]){
 test(JSON.stringify([n,options])+' seeded simulations',()=>{for(let seed=1;seed<=1250;seed++){const {s,rng}=setup(n,options,seed);let steps=0;while(!E.isOver(s)){assert.ok(++steps<10000);const m=E.botChoose(s,{skill:1+seed%10,risk:1+(seed+s.seat)%10},rng).move;assert.ok(E.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));E.applyMove(s,m,rng);assert.ok(Object.keys(s.active).length<=3);}assert.ok(s.claimed.filter(x=>x===s.winner).length>=s.target);}});
}
