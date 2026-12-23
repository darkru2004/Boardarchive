import assert from 'node:assert/strict';
import mod from '../games/patchwork/patchwork.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {compatInfo} from '../sdk/core/compat.js';
const compat=compatInfo({...mod.meta,compatVersion:1});
const players=[{seat:0,name:'나',human:true},{seat:1,name:'손님',remote:true}];
let steps=0,remoteMoves=0,rejected=0,stale=0,leathers=0,losses=0;
for(let i=0;i<200;i++){
 const rng=makeRng(i+1),s=mod.newGame({players,rng}),[a,b]=memoryLinkPair({async:false});
 const host=makeNetHost({guests:[{seat:1,link:a}],viewFor:mod.viewFor,players,compat});
 const guest=makeNetGuest({link:b,compat});let ended=null;guest.on('end',x=>ended=x);
 host.onMove((seat,m)=>{if(!host.isRemote(seat)||!mod.remoteMoveOK(s,seat,m))return false;assert(mod.applyMove(s,m));host.publish(s);return true});
 host.publish(s);assert.equal(guest.seat,1);assert.deepEqual(guest.view,s);
 const v=mod.viewFor(s,1);v.players[0].cash=999;assert.notEqual(s.players[0].cash,999);
 let k=0;
 while(!mod.isOver(s)){
  assert(++k<151);const seat=s.turn,m=mod.botChoose(s,{skill:5+i%5,risk:5,patience:5},rng).move;
  assert(mod.remoteMoveOK(s,seat,m));assert(!mod.remoteMoveOK(s,1-seat,m));
  const before=JSON.stringify(s),rev=host.rev;
  if(seat===1&&host.isRemote(1)){
   guest.move({kind:'buy',id:99,o:0,x:0,y:0});assert.equal(JSON.stringify(s),before);assert.equal(host.rev,rev);rejected++;
   b.send('move',{rev:rev-1,move:m});assert.equal(JSON.stringify(s),before);assert.equal(host.rev,rev);stale++;
   assert(guest.move(m));remoteMoves++;assert.equal(host.rev,rev+1);if(m.kind==='leather')leathers++;
   b.send('move',{rev,move:m});assert.equal(host.rev,rev+1);rejected++;
  }else{
   if(seat===0&&host.isRemote(1)){guest.move({kind:'pass'});assert.equal(JSON.stringify(s),before);rejected++}
   assert(mod.applyMove(s,m));host.publish(s);
  }
  if(host.isRemote(1))assert.deepEqual(guest.view,s);
  if(i<20&&k===10){b.close();assert(!host.isRemote(1));losses++}
  steps++;
 }
 host.end(mod.result(s));if(host.isRemote(1))assert.deepEqual(ended,mod.result(s));host.close();guest.close();
}
console.log({games:200,steps,remoteMoves,rejected,stale,leathers,losses});
