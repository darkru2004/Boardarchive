import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import mod from '../games/patchwork.js';
import {makeRng} from '../core/rng.js';
const chars=JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url))).characters;
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.find(x=>x.id==='patchwork');
assert.equal(entry.version,mod.meta.version);
assert.deepEqual(entry.players,mod.meta.players);
const players=[{seat:0},{seat:1}];
function play(seed,traits){let rng=makeRng(seed),s=mod.newGame({players,rng}),n=0;while(!mod.isOver(s)){let legal=mod.legalMoves(s),t=traits[s.turn],m=t.random?rng.pick(legal):mod.botChoose(s,t,rng).move;assert(legal.some(q=>JSON.stringify(q)===JSON.stringify(m)));assert(mod.applyMove(s,m));assert(++n<151);for(let p of s.players){assert(p.cash>=0);assert.equal(p.grid.filter(x=>x>=0).length,p.area);assert(p.time<=53)}if(n===10)s=JSON.parse(JSON.stringify(s));}assert.equal(s.players[0].time,53);assert.equal(s.players[1].time,53);assert.equal(mod.result(s).ranking.filter(x=>x.rank===1).length,1);return mod.result(s);}
for(let i=0;i<200;i++){const a=chars[i%chars.length].traits,b=chars[(i+7)%chars.length].traits;play(i+1,[a,b]);}
assert.deepEqual(play(123,[chars[0].traits,chars[1].traits]),play(123,[chars[0].traits,chars[1].traits]));
let s=mod.newGame({players,rng:makeRng(1)});let old=JSON.stringify(s);assert.equal(mod.applyMove(s,{kind:'buy',id:99,o:0,x:0,y:0}),false);assert.equal(JSON.stringify(s),old);
console.log('Patchwork: 200 games, JSON roundtrip, deterministic seed, illegal move atomicity OK');
