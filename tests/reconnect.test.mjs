import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRng } from '../sdk/core/rng.js';
import { parseCharacters } from '../sdk/core/characters.js';
import { buildPlayers,createTakeoverManager } from '../sdk/core/runner.js';
import { makeNetHost,makeNetGuest,memoryLinkPair } from '../sdk/core/netplay.js';
import { guestPlayers,applyGuestTakeover,applyGuestRestore } from '../platform/src/netguest.js';
import sushi from '../games/sushigo/sushigo.js';
const characters=parseCharacters(JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url)))).characters;
const pause=async()=>{for(let i=0;i<80;i++)await Promise.resolve()};
const seats=Array.from({length:4},(_,seat)=>seat===0?{seat,human:true,characterId:null}:{seat,human:false,remote:true,name:'손님 '+seat,characterId:null});
const players=buildPlayers(seats,characters,'uno'),manager=createTakeoverManager({players,seats,characters,gameId:'uno',rng:makeRng(91)});
const keys=['1','2','3'].map(x=>x.repeat(32)),pairs=keys.map(()=>memoryLinkPair());
const host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link,resumeToken:keys[i]})),players:players.map(p=>({...p,remote:true})),compat:null,viewFor:(s,i)=>({hand:s.hands[i],score:s.scores[i]})});
const clients=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
host.on('lost',seat=>{const info=manager.take(seat);if(info)host.takeover(info);});
host.on('restored',seat=>assert.ok(manager.restore(seat)));
host.publish({hands:[[1],[2],[3],[4]],scores:[0,0,0,0]});await pause();
assert.equal(clients[0].start.resumeToken,keys[0]);assert.equal(clients[2].start.resumeToken,keys[2]);
assert.ok(!JSON.stringify(clients[2].start).includes(keys[0]));assert.ok(!JSON.stringify(clients[2].start).includes(keys[1]));
const others=guestPlayers(clients[2].start);
clients[2].on('takeover',x=>applyGuestTakeover(others,x));clients[2].on('restored',x=>applyGuestRestore(others,x));
pairs[0][1].close();pairs[1][1].close();await pause();
assert.ok(players[1].takeover&&players[2].takeover);assert.ok(players[1].characterId!==players[2].characterId);
const p=memoryLinkPair();assert.equal(host.reattach(1,p[0],keys[1]),false);assert.equal(host.reattach(3,p[0],keys[2]),false);
assert.equal(host.isRemote(1),false);assert.equal(host.isRemote(3),true);
host.publish({hands:[[1],[22,23],[33],[4]],scores:[0,7,8,0]});
const currentRev=host.rev;
const resumed=makeNetGuest({link:p[1],compat:null});
assert.ok(host.reattach(1,p[0],keys[0]));await pause();
assert.equal(resumed.seat,1);assert.equal(resumed.rev,currentRev);assert.deepEqual(resumed.view,{hand:[22,23],score:7});assert.equal(host.rev,currentRev);
assert.equal(players[1].remote,true);assert.equal(players[1].characterId,null);assert.equal(players[2].remote,false);assert.equal(others[1].remote,true);assert.equal(others[2].remote,false);
assert.equal(host.reattach(1,memoryLinkPair()[0],keys[0]),false);assert.equal(resumed.start.players[2].takeover,true);
let moves=[];host.onMove((seat,m)=>{moves.push([seat,m]);return true;});
assert.ok(resumed.move({pick:22}));await pause();assert.deepEqual(moves,[[1,{pick:22}]]);assert.equal(clients[0].move({pick:2}),false);
p[1].close();await pause();assert.ok(players[1].takeover);
const q=memoryLinkPair(),resumedAgain=makeNetGuest({link:q[1],compat:null});assert.ok(host.reattach(1,q[0],keys[0]));await pause();assert.deepEqual(resumedAgain.view,{hand:[22,23],score:7});assert.equal(manager.history.length,2);
const r=memoryLinkPair(),second=makeNetGuest({link:r[1],compat:null});assert.ok(host.reattach(2,r[0],keys[1]));await pause();assert.deepEqual(second.view,{hand:[33],score:8});
q[1].close();await pause();host.end({ranking:[]});assert.equal(host.reattach(1,memoryLinkPair()[0],keys[0]),false);host.close();assert.equal(host.active,false);
const s=sushi.newGame({players,rng:makeRng(1)});s.netPicked=[true,false,true,false];assert.equal(sushi.viewFor(s,0).netPicked,true);assert.equal(sushi.viewFor(s,1).netPicked,false);assert.equal(sushi.viewFor(s,2).netPicked,true);
console.log('reconnect core PASS');

// Recovered LAN private signaling regression from retired PR #19; no production relay calls.
import { webcrypto } from 'node:crypto';
import { hostReconnect,joinReconnect,reconnectSecret } from '../platform/src/netroom.js';
{
const win={crypto:webcrypto},entry={id:'uno'},token=reconnectSecret(win),seen=new Set(),ctl=new AbortController();
const topics=new Map(),waiters=new Map(),offers=new Map();
const relayFactory=(win,spec)=>({
 async post(room,type,text){const key=spec.topic+room+type;const q=topics.get(key)||[];q.push(text);topics.set(key,q);for(const w of waiters.get(key)||[])w();},
 wait(room,type,ms,signal,opts){const key=spec.topic+room+type;return new Promise((resolve,reject)=>{
  const test=()=>{const value=(topics.get(key)||[]).find(t=>!opts.accept||opts.accept(t));if(value){cleanup();resolve(value);}};
  const abort=()=>{cleanup();reject(Error('cancel'));};
  const cleanup=()=>{waiters.get(key)?.delete(test);signal?.removeEventListener('abort',abort);};
  if(signal?.aborted)return abort();if(!waiters.has(key))waiters.set(key,new Set());waiters.get(key).add(test);signal?.addEventListener('abort',abort,{once:true});test();
 });}
});
const link={ready:true,close(){}};
const pause=async()=>{for(let i=0;i<100;i++)await Promise.resolve()};
const connect=async args=>{offers.set(args.relaySpec.topic,args.relaySpec.key);return {link};};
const join=async args=>{return {topic:args.relaySpec.topic,key:args.relaySpec.key};};
async function round(){
 let restored=0;const host=hostReconnect({win,entry,token,signal:ctl.signal,seen,relayFactory,connect,onLink:(l,k)=>{assert.equal(l,link);assert.equal(k,token);restored++;return true;}});
 const result=await joinReconnect({win,entry,token,signal:ctl.signal,relayFactory,join});
 await host;assert.equal(restored,1);assert.equal(offers.get(result.topic),result.key);assert.ok(!result.topic.includes(token));return result;
}
const watchdog=setTimeout(()=>ctl.abort(),3000);
try {
const first=await round(),second=await round();
assert.ok(first.topic!==second.topic);assert.ok(first.key!==second.key);assert.equal(seen.size,2);
const wrong=await joinReconnect({win,entry,token:reconnectSecret(win),signal:ctl.signal,relayFactory,join});
assert.ok(!offers.has(wrong.topic));
const idle=hostReconnect({win,entry,token,signal:ctl.signal,seen,relayFactory,connect,onLink:()=>{throw Error('stale request reused')}});
await pause();ctl.abort();await idle;assert.equal(seen.size,2);
console.log('reconnect private signaling PASS');
} finally { clearTimeout(watchdog); ctl.abort(); }
}
