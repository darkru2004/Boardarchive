import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRng} from '../sdk/core/rng.js';
import {buildPlayers} from '../sdk/core/runner.js';
import mod from '../games/flip7/flip7.js';
const roster=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters.filter(c=>c.status!=='retired');
const index=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.find(g=>g.id===mod.meta.id);
assert.equal(index.version,mod.meta.version);assert.deepEqual(index.players,mod.meta.players);
const games=Number(process.env.FLIP7_GAMES||200);
const modes=process.argv[2]?[process.argv[2]]:['base','vengeance','brutal'];
function check(s){const cards=[...s.deck,...s.discard,...s.players.flatMap(p=>p.cards),...s.queue.flatMap(x=>[...(x.c?[x.c]:[]),...(x.deferred||[]).map(d=>d.c)]),...(s.pending?.c?[s.pending.c]:[])];assert.equal(cards.length,s.mode==='base'?94:108);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);}
function play(mode,n,seed){const rng=makeRng(seed);const cs=rng.shuffle(roster).slice(0,n-1);const seats=Array.from({length:n},(_,seat)=>({seat,human:seat===0,characterId:seat?cs[seat-1].id:null}));const players=buildPlayers(seats,roster,mod.meta.id);const s=mod.newGame({players,options:{mode},rng});check(s);let steps=0;while(!mod.isOver(s)){const seat=mod.currentSeat(s),p=players[seat],moves=mod.legalMoves(s);assert.ok(moves.length);const ch=mod.botChoose(s,p.traits,rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});assert.ok(moves.some(m=>JSON.stringify(m)===JSON.stringify(ch.move)));mod.applyMove(s,ch.move,rng);check(s);if(++steps>5000)throw Error('loop');}assert.equal(mod.result(s).ranking.filter(p=>p.rank===1).length,1);assert.ok(Math.max(...s.players.map(p=>p.total))>=200);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);return mod.result(s);}
for(const mode of modes){for(let n=3;n<=6;n++){for(let i=0;i<games;i++)play(mode,n,10000*n+i);assert.deepEqual(play(mode,n,7),play(mode,n,7));console.log(mode,n,games,'passed; replay passed');}}
