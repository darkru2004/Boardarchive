import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../sdk/core/rng.js';
import { parseCharacters } from '../sdk/core/characters.js';
import { buildPlayers,createTakeoverManager } from '../sdk/core/runner.js';
import { makeNetHost,makeNetGuest,memoryLinkPair } from '../sdk/core/netplay.js';
import { buildRecord } from '../sdk/core/records.js';
import { validateRecord } from '../sdk/core/schema.js';
import { guestPlayers,applyGuestTakeover } from '../platform/src/netguest.js';
const characters=parseCharacters(JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url)))).characters;
const makeSeats=n=>Array.from({length:n},(_,seat)=>seat===0?{seat,human:true,characterId:null}:{seat,human:false,remote:true,name:'손님 '+seat,characterId:null});
const pause=async()=>{for(let i=0;i<60;i++)await Promise.resolve()};
{
 const seats=makeSeats(4),players=buildPlayers(seats,characters,'uno'),manager=createTakeoverManager({players,seats,characters,gameId:'uno',rng:makeRng(91)}),original=JSON.stringify(seats);
 const refs=players.slice(),pairs=[1,2,3].map(()=>memoryLinkPair());
 const host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players:players.map(p=>({...p,remote:true})),compat:null,viewFor:(s,i)=>({hand:s.hands[i]})});
 const clients=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
 host.publish({hands:[[1],[2],[3],[4]]});await pause();
 const others=guestPlayers(clients[2].start);clients[2].on('takeover',info=>applyGuestTakeover(others,info));
 const seen=[];host.on('lost',seat=>{const info=manager.take(seat);if(info){seen.push(info);assert.ok(host.takeover(info));}});
 const rev=host.rev;pairs[0][1].close();pairs[1][1].close();await pause();
 assert.equal(seen.length,2);assert.equal(host.rev,rev);assert.equal(host.isRemote(3),true);assert.equal(host.isRemote(1),false);assert.equal(host.isRemote(2),false);
 assert.equal(players[1],refs[1]);assert.equal(players[2],refs[2]);assert.equal(players[1].remote,false);assert.ok(players[1].characterId!==players[2].characterId);
 assert.equal(others[1].characterId,players[1].characterId);assert.equal(others[2].characterId,players[2].characterId);assert.equal(others[3].human,true);assert.deepEqual(clients[2].view,{hand:[4]});
 assert.equal(clients[2].start.players[1].takeover,true);assert.equal(manager.take(1),null);assert.equal(manager.take(0),null);assert.equal(JSON.stringify(seats),original);
 const record=buildRecord({game:{id:'uno',version:'1'},seats,result:{ranking:seats.map(s=>({seat:s.seat,rank:s.seat+1,score:s.seat}))},takeovers:manager.history});
 assert.deepEqual(validateRecord(record),[]);assert.equal(record.players[1].remote,true);assert.equal(record.players[1].characterId,null);assert.equal(record.players[1].substituteId,players[1].characterId);
 host.close();assert.equal(manager.history.length,2);
}
{
 const seats=makeSeats(2),players=buildPlayers(seats,[],'uno'),manager=createTakeoverManager({players,seats,characters:[],gameId:'uno',rng:makeRng(2)});
 assert.equal(manager.take(1).name,'대타 AI');assert.equal(players[1].remote,false);assert.equal(players[1].traits.skill,5);
}
{
 const seats=makeSeats(3).map((s,i)=>i===2?{seat:2,human:false,characterId:characters[0].id}:s),players=buildPlayers(seats,characters,'uno'),manager=createTakeoverManager({players,seats,characters,gameId:'uno',rng:makeRng(3)});
 assert.ok(manager.take(1).characterId!==characters[0].id);assert.equal(manager.take(2),null);
}
console.log('takeover common tests PASS');

const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games.filter(g=>g.net&&!g.standaloneHtml);
for(const g of games)for(let seed=0;seed<3;seed++){
 const m=(await import('../games/'+g.file)).default,n=g.players.max===2?2:4,seats=makeSeats(n),players=buildPlayers(seats,characters,g.id),rng=makeRng(713+seed),manager=createTakeoverManager({players,seats,characters,gameId:g.id,rng:makeRng(714+seed)});
 const state=m.newGame({players,rng,options:{mode:g.id==='cascadia'?'A':g.id==='las-vegas'?'classic':g.id==='suzume-jong'?'quick':g.id==='flash-point'?'family':'base'}});let guard=0;
 while(!m.isOver(state)&&m.currentSeat(state)===0&&guard++<200){const legal=m.legalMoves(state);m.applyMove(state,legal.includes('pass')?'pass':g.id==='flash-point'?legal.find(a=>a.k==='end')||legal[0]:legal[0],rng);}
 assert.ok(!m.isOver(state),g.id+' ended before handoff');
 const seat=m.currentSeat(state),before=JSON.stringify(state);assert.ok(seat>0,g.id);assert.ok(manager.take(seat));assert.equal(JSON.stringify(state),before,g.id+' state altered by handoff');
 const p=players[seat];assert.equal(p.remote,false);assert.ok(p.characterId);
 const choice=m.botChoose(state,p.traits,rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats,samples:2});
 assert.ok(m.legalMoves(state).some(x=>JSON.stringify(x)===JSON.stringify(choice.move)),g.id+' substitute chose illegal move');
 assert.ok(m.applyMove(state,choice.move,rng)!==false,g.id+' rejected substitute move');
 const after=JSON.stringify(state);assert.ok(manager.restore(seat));assert.equal(players[seat],p);assert.equal(p.remote,true);assert.equal(p.characterId,null);assert.equal(JSON.stringify(state),after,g.id+' state altered by restore');
 console.log(g.id+' takeover and restore PASS seed '+seed);
}
