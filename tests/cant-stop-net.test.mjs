import test from 'node:test';
import assert from 'node:assert/strict';
import game from '../games/cant-stop/cant-stop.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
for(const mode of ['classic','highway'])for(const n of [2,3,4]){
 test(mode+' '+n+' seats: actual host/guest, stale and foreign moves, reconnect',()=>{
  const players=Array.from({length:n},(_,seat)=>({seat,name:'P'+seat,human:seat===0,remote:seat>0})),rng=makeRng(n*173+mode.length),state=game.newGame({players,options:{mode},rng});
  const links=[],guests=[],ends=[],tokens=players.map(p=>String(p.seat).padStart(32,'0'));
  for(let i=1;i<n;i++){const [a,b]=memoryLinkPair({async:false});links[i]=a;guests[i]=makeNetGuest({link:b});}
  const host=makeNetHost({guests:links.flatMap((link,seat)=>link?[{seat,link,resumeToken:tokens[seat]}]:[]),viewFor:game.viewFor,players});
  const bind=i=>guests[i].on('end',r=>ends[i]=r);for(let i=1;i<n;i++)bind(i);
  host.onMove((seat,m)=>{if(!host.isRemote(seat)||!game.remoteMoveOK(state,seat,m))return false;game.applyMove(state,m,rng);host.publish(state);return true});
  host.publish(state);links[1].close();assert.equal(host.isRemote(1),false);
  let rejoined=false,steps=0;
  while(!game.isOver(state)){
   assert.ok(++steps<10000);const i=game.currentSeat(state),seq=state.serial,legal=game.legalMoves(state),move=game.botChoose(state,{skill:6,risk:5},rng).move;
   assert.ok(legal.some(m=>JSON.stringify(m)===JSON.stringify(move)));
   if(i>0&&host.isRemote(i)){
    assert.deepEqual(guests[i].view,game.viewFor(state,i));
    const old=JSON.stringify(state);guests[i].move({...move,seq:seq-1});assert.equal(JSON.stringify(state),old);assert.equal(game.remoteMoveOK(state,(i+1)%n,{...move,seq}),false);
    guests[i].move({...move,seq});assert.equal(state.serial,seq+1);
   }else{game.applyMove(state,move,rng);host.publish(state);}
   if(!rejoined&&steps>=10&&!game.isOver(state)){const [a,b]=memoryLinkPair({async:false});guests[1]=makeNetGuest({link:b});bind(1);assert.equal(host.reattach(1,a,'f'.repeat(32)),false);assert.equal(host.reattach(1,a,tokens[1]),true);assert.deepEqual(guests[1].view,game.viewFor(state,1));rejoined=true;}
   if(mode==='highway')for(const t of Object.values(game.viewFor(state,0).highway.tiles))if(!t.faceUp)assert.deepEqual(t,{faceUp:false});
  }
  assert.ok(rejoined);const res=game.result(state);host.end(res);for(let i=1;i<n;i++)if(host.isRemote(i))assert.deepEqual(ends[i],res);host.close();
 });
}
