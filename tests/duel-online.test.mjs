import test from 'node:test';
import assert from 'node:assert/strict';
import seven from '../games/duel-family/7-wonders-duel.js';
import middle from '../games/duel-family/duel-middle-earth.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {makeRng} from '../sdk/core/rng.js';
const tick=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
const players=[{seat:0,human:true,name:'방장'},{seat:1,remote:true,name:'손님'}];
for(const game of [seven,middle])test(game.meta.id+' private online matches',async()=>{
 let actions=0,maxBytes=0,reconnects=0,rejections=0;
 for(let n=1;n<=30;n++){
  const rng=makeRng(n),s=game.newGame({players,rng});const key='1'.repeat(32),[h,g]=memoryLinkPair();
  const host=makeNetHost({guests:[{seat:1,link:h,resumeToken:key}],players,viewFor:game.viewFor,compat:null});let guest=makeNetGuest({link:g,compat:null});let rejects=0;guest.on('reject',()=>rejects++);
  host.onMove((seat,m)=>{if(!host.isRemote(seat)||!game.acceptOnline(s,seat,m))return false;host.publish(s);return true;});host.publish(s);await tick();
  assert.equal(guest.seat,1);
  let lostOnce=false;
  while(!game.isOver(s)){
   const v=guest.view,wire=JSON.stringify(v);maxBytes=Math.max(maxBytes,new TextEncoder().encode(wire).length);
   for(const k of ['rng','memories','actorKinds','omitted','progressUnused','wonderPool','stacks','landmarkPool','foundation','queue'])assert.ok(!new RegExp('"'+k+'"\\s*:').test(wire),k);
   for(const d of v.game.draft.filter(x=>x.face==='back'))assert.equal(d.definitionId,undefined);
   assert.deepEqual(v,game.viewFor(s,1));
   if(game.currentSeat(s)===0){assert.ok(!game.acceptOnline(s,1,{revision:s.duel.revision,index:0}));game.applyMove(s,game.legalMoves(s)[0]);host.publish(s);}
   else{const rev=s.duel.revision;assert.ok(!game.acceptOnline(s,1,{revision:rev-1,index:0}));assert.ok(!game.acceptOnline(s,1,{revision:rev,index:9999}));assert.ok(guest.move({revision:rev,index:0}));assert.ok(guest.move({revision:rev,index:0}));await tick();assert.equal(s.duel.revision,rev+1);}
   actions++;await tick();assert.ok(actions<6000);
   if(!lostOnce&&s.duel.revision>=12&&!game.isOver(s)){
    lostOnce=true;guest.close();await tick();assert.equal(host.isRemote(1),false);
    if(game.currentSeat(s)===1){game.applyMove(s,game.botChoose(s,{},rng).move);host.publish(s);}
    const [hh,gg]=memoryLinkPair();guest=makeNetGuest({link:gg,compat:null});guest.on('reject',()=>rejects++);
    assert.equal(host.reattach(1,hh,'2'.repeat(32)),false);assert.ok(host.reattach(1,hh,key));await tick();assert.equal(guest.rev,host.rev);assert.deepEqual(guest.view,game.viewFor(s,1));reconnects++;
   }
  }
  host.end(game.result(s));await tick();assert.deepEqual(guest.result,game.result(s));rejections+=rejects;host.close();
 }
 assert.ok(reconnects>0&&rejections>0);console.log('DUEL ONLINE PASS',game.meta.id,JSON.stringify({games:30,actions,reconnects,rejections,maxBytes}));
});
test('official solo cannot enter connection snapshot',()=>{const s=seven.newGame({players,options:{solo:'bilkis'},rng:makeRng(7)});assert.throws(()=>seven.viewFor(s,1),/SOLO_OFFLINE_ONLY/);});
