import test from 'node:test';
import assert from 'node:assert/strict';
import core from '../games/draftosaurus/draftosaurus-rules.js';
import {onlineView,hydrateOnlineView,acceptOnlineMove,createDraftPublisher} from '../games/draftosaurus/draftosaurus-online.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const tick=async()=>{for(let i=0;i<15;i++)await Promise.resolve()};
test('compact private projections and deterministic action indices in every mode',()=>{
 let checked=0,max=0;
 for(const n of [2,3,4,5])for(const side of ['summer','winter'])for(const [marina,aerial] of [[false,false],[true,false],[false,true],[true,true]])for(const variant of ['a','b']){
  const s=core.newGame({count:n,seed:checked+11,side,marina,aerial,marinaSide:variant==='a'?'fork':'straight',aerialSide:variant});
  while(s.phase!=='done'){
   const turn=s.turn;
   for(let i=0;i<n&&s.turn===turn;i++){
    if(s.pending[i])continue;
    const v=onlineView(s,i),wire=JSON.stringify(v);max=Math.max(max,new TextEncoder().encode(wire).length);
    for(const k of ['rng','bag','discard','hands','pending','choices'])assert.ok(!(k in v),k);
    assert.deepEqual(v.hand,s.hands[i]);assert.ok(s.hands.every((h,j)=>j===i||h.every(id=>!wire.includes('"'+id+'"'))));
    assert.deepEqual(hydrateOnlineView(v,i).choices,core.choices(s,i));
    const opts=core.choices(s,i);assert.ok(!acceptOnlineMove(s,i,{turn:turn-1,choice:0}));assert.ok(!acceptOnlineMove(s,i,{turn,choice:opts.length}));assert.ok(acceptOnlineMove(s,i,{turn,choice:(checked+i)%opts.length}));checked++;
   }
  }
 }
 assert.ok(max<20000);console.log('Private projection / legal index cases',checked,'max bytes',max);
});
test('four humans same revision, duplicate rejection, lost bot takeover, reconnect',async()=>{
 const links=[1,2,3].map(()=>memoryLinkPair()),keys=['1','2','3'].map(x=>x.repeat(32)),players=Array.from({length:4},(_,seat)=>({seat,name:'P'+seat,remote:seat!==0}));
 const s=core.newGame({count:4,seed:78,marina:true,aerial:true});
 const host=makeNetHost({guests:links.map(([link],i)=>({seat:i+1,link,resumeToken:keys[i]})),players,viewFor:onlineView,compat:null});
 const clients=links.map(([,link])=>makeNetGuest({link,compat:null}));
 const pub=createDraftPublisher(host);let rejects=0;clients.forEach(c=>c.on('reject',()=>rejects++));
 host.onMove((seat,m)=>{if(!host.isRemote(seat)||!acceptOnlineMove(s,seat,m))return false;pub.update(s);return true});
 pub.lobby();pub.update(s);await tick();assert.ok(clients.every(c=>c.rev===host.rev));
 const rev=host.rev;
 for(const c of clients)assert.ok(c.move({turn:0,choice:0}));
 await tick();assert.equal(host.rev,rev);assert.deepEqual(s.pending.map(Boolean),[false,true,true,true]);
 assert.ok(clients[0].move({turn:0,choice:0}));await tick();assert.equal(rejects,1);
 assert.ok(acceptOnlineMove(s,0,{turn:0,choice:0}));pub.update(s);await tick();assert.equal(s.turn,1);assert.equal(host.rev,rev+1);
 clients[1].close();await tick();assert.equal(host.isRemote(2),false);
 assert.ok(acceptOnlineMove(s,2,{turn:1,choice:0}));pub.update(s);
 const [h,g]=memoryLinkPair();const restored=makeNetGuest({link:g,compat:null});assert.ok(host.reattach(2,h,keys[1]));await tick();assert.equal(restored.seat,2);assert.equal(restored.view.ready[2],true);assert.equal(restored.rev,host.rev);
 const active=[clients[0],restored,clients[2]];
 while(s.phase!=='done'){
  const turn=s.turn;
  for(let i=0;i<4&&s.turn===turn;i++){if(s.pending[i])continue;if(i===0){assert.ok(acceptOnlineMove(s,i,{turn,choice:0}));pub.update(s)}else assert.ok(active[i-1].move({turn,choice:0}))}
  await tick();assert.ok(s.turn>turn);
 }
 host.end({detail:core.result(s)});await tick();assert.ok(active.every(c=>JSON.stringify(c.result.detail)===JSON.stringify(core.result(s))));host.close();
});
