import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../core/rng.js';
import { parseCharacters } from '../core/characters.js';
import { buildPlayers,createTakeoverManager } from '../core/runner.js';
import { makeNetHost,makeNetGuest,memoryLinkPair } from '../core/netplay.js';
import { buildRecord } from '../core/records.js';
import { validateRecord } from '../core/schema.js';
import { guestPlayers,applyGuestTakeover } from '../src/netguest.js';
const characters=parseCharacters(JSON.parse(readFileSync(new URL('../data/characters.json',import.meta.url)))).characters;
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
