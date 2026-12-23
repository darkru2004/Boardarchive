import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeRng} from '../sdk/core/rng.js';
import {buildPlayers,contractCheck} from '../sdk/core/runner.js';
import game,{penalty} from '../games/lama/lama.js';
const chars=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters;
const entry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.find(g=>g.id==='lama');
assert.equal(penalty([2,2,5,7,7]),17);
const p=Array.from({length:4},(_,seat)=>({seat,human:seat===0,characterId:seat?chars[seat-1].id:null}));
const players=buildPlayers(p,chars,'lama');

// A player with zero penalties who plays the last card must save a canonical +0 delta.
{
 const rng=makeRng(11),s=game.newGame({players,rng});
 const i=s.turn,v=s.discard.at(-1);s.hands[i]=[v];s.points[i]=0;
 game.applyMove(s,{type:'play',v},rng);
 assert.equal(s.settlement.winner,i);assert.equal(s.settlement.delta[i],0);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
}
for(let k=0;k<30;k++){const s=game.newGame({players,rng:makeRng(k)}),i=s.turn,t=JSON.parse(JSON.stringify(s));const o=t.hands.map((_,j)=>j).filter(j=>j!==i);[t.hands[o[0]],t.hands[o[1]]]=[t.hands[o[1]],t.hands[o[0]]];t.deck.reverse();assert.deepEqual(game.botChoose(s,players[i].traits,makeRng(9)),game.botChoose(t,players[i].traits,makeRng(9)));}
for(let n=2;n<=6;n++){const seats=Array.from({length:n},(_,seat)=>({seat,human:seat===0,characterId:seat?chars[seat-1].id:null}));const ps=buildPlayers(seats,chars,'lama'),rng=makeRng(n),s=game.newGame({players:ps,rng});let steps=0;while(!game.isOver(s)){assert.ok(++steps<5000);const i=game.currentSeat(s);const ch=game.botChoose(s,ps[i].traits,rng,{seat:i});assert.ok(game.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(ch.move)));game.applyMove(s,ch.move,rng);const cards=[...s.deck,...s.discard,...s.hands.flat()];assert.equal(cards.length,56);for(let v=1;v<=7;v++)assert.equal(cards.filter(c=>c===v).length,8);assert.ok(s.points.every(p=>p>=0));}assert.ok(Math.max(...s.points)>=40);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);}
const r=contractCheck(game,entry,chars,{games:Number(process.env.LAMA_GAMES||200),seed:17});console.log(JSON.stringify(r,null,2));assert.ok(r.ok,r.problems.join('\n'));
