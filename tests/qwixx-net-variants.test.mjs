import assert from 'node:assert/strict';
import game,{score} from '../games/qwixx/qwixx.js';
import {makeRng} from '../sdk/core/rng.js';
const players=[{seat:0},{seat:1}],rng=makeRng(1);
for(const mode of ['base','color','number','big','doubleA','doubleB','bonusA','bonusB','steps','chain','xchange']){for(let n=2;n<=5;n++)for(let g=0;g<200;g++){let r=makeRng(g+100*n),s=game.newGame({players:Array.from({length:n},(_,seat)=>({seat})),options:{mode},rng:r}),steps=0;while(!game.isOver(s)){assert.ok(++steps<2000);let i=game.currentSeat(s),m=game.botChoose(s,{skill:7},r,{seat:i}).move;assert.ok(game.remoteMoveOK(s,i,{...m,seq:s.seq}));assert.ok(!game.remoteMoveOK(s,(i+1)%n,{...m,seq:s.seq}));assert.ok(!game.remoteMoveOK(s,i,{...m,seq:s.seq-1}));assert.deepEqual(game.viewFor(s,i).pending,[]);game.applyMove(s,m,r)}assert.ok(game.result(s).ranking.length===n)}}
let s=game.newGame({players,options:{mode:'color'},rng});s.active=0;s.phase='white';s.dice=[6,6,1,1,1,1];s.players[0].rows[0]=31;game.applyMove(s,{type:'mark',r:0,i:10},rng);assert.equal(s.locked,0);game.applyMove(s,{type:'pass'},rng);assert.equal(s.locked,1);s.phase='white';s.cursor=0;s.dice=[1,1,null,1,1,1];assert.ok(game.legalMoves(s).some(m=>m.type==='mark'&&m.r===1&&m.i===0));
s=game.newGame({players,options:{mode:'big'},rng});s.active=0;s.phase='white';s.dice=[1,2,2,2,2,2];s.players[0].rows[0]=2;game.applyMove(s,{type:'mark',r:4,i:1},rng);game.applyMove(s,{type:'pass'},rng);assert.equal(score(s.players[0]),4);
console.log('Qwixx variants and network validation passed');

let d=game.newGame({players,options:{mode:'doubleA'},rng});d.active=0;d.phase='white';d.dice=[1,2,2,2,2,2];d.players[0].rows[0]=2;game.applyMove(d,{type:'mark',r:0,i:1},rng);game.applyMove(d,{type:'pass'},rng);assert.equal(score(d.players[0]),3);assert.ok(!game.legalMoves(d).some(m=>m.r===0&&m.i===1));
