// Exercise the actual shared host/guest transport with the extended seat projection.
import assert from 'node:assert/strict';
import sp from '../games/splendor/splendor.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {compatInfo,checkCompat,canResume} from '../sdk/core/compat.js';
import {newExpansionGame,expansionLegalMoves,expansionApplyMove,expansionInvariant,expansionBotChoose,expansionRegistry as REG,expansionResult} from '../games/splendor/expansion-engine.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const tr={skill:8,aggression:6,risk:4,patience:7,targetMode:'leader'};
const token='f'.repeat(32);
const compat=compatInfo({id:'splendor',version:'2.0.0',compatVersion:2});
assert(!checkCompat(compat,compatInfo({id:'splendor',version:'1.1.0',compatVersion:1})).ok);
{
 const entry={id:'splendor',version:'2.0.0',compatVersion:2};
 const state=sp.newGame({players:[{human:true},{}],rng:makeRng(7)});
 assert(canResume({gameId:'splendor',compatVersion:1,data:{state}},entry).ok);
 assert(!canResume({gameId:'splendor',compatVersion:1,data:{state:{...state,v:2}}},entry).ok);
 assert(!canResume({gameId:'other',compatVersion:1,data:{state}},entry).ok);
 assert(!canResume({gameId:'splendor',compatVersion:1,data:{state:{...state,players:[]}}},entry).ok);
 assert(!canResume({compatVersion:1,data:{state}},{id:'other',compatVersion:2}).ok);
}
function checkView(s,v,seat){
 assert.equal(v.mask,s.mask);assert.equal(v.turn,s.turn);
 assert(v.decks.every((d,i)=>d.length===s.decks[i].length&&d.every(x=>x===null)));
 for(let i=0;i<s.n;i++)for(let j=0;j<s.players[i].res.length;j++){
   const r=s.players[i].res[j],vv=v.players[i].res[j];
   if(i!==seat&&!r.open){assert.equal(vv.id,null);assert.equal(vv.lv,REG.get(r.id).lv);assert.equal(vv.deck,REG.get(r.id).deck);}
   else assert.deepEqual(vv,r);
 }
 if(s.reservePending){
  if(s.turn===seat)assert.deepEqual(v.reservePending,s.reservePending);
  else assert(v.reservePending.ids.every(id=>id===null));
 }
 if(s.turn===seat&&!s.over)assert.deepEqual(expansionLegalMoves(v),expansionLegalMoves(s));
}
let matches=0,moves=0,rejects=0,restores=0;
for(let mask=1;mask<16;mask++)for(let n=2;n<=4;n++)for(let seed=0;seed<2;seed++){
 const rng=makeRng(5000+mask*100+n*11+seed),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat>0,name:'P'+seat}));
 let s=newExpansionGame({players,rng,mask}),peers=[];
 for(let seat=1;seat<n;seat++){
   const [a,b]=memoryLinkPair({async:false});
   peers.push({seat,a,b,g:makeNetGuest({link:b}),resumeToken:seat.toString(16).repeat(32)});
 }
 const h=makeNetHost({guests:peers.map(x=>({seat:x.seat,link:x.a,resumeToken:x.resumeToken})),players,viewFor:sp.viewFor});
 h.onMove((seat,m)=>{
   if(!h.isRemote(seat)||s.over||s.turn!==seat||!expansionLegalMoves(s).some(x=>same(x,m)))return false;
   expansionApplyMove(s,m);expansionInvariant(s);h.publish(s);return true;
 });
 for(const p of peers)p.g.on('reject',()=>rejects++);
 h.publish(s);
 let restored=false,iterations=0;
 while(!s.over){
   assert(++iterations<1800,'network match stalled');
   const current=s.turn,ls=expansionLegalMoves(s);
   for(const p of peers)checkView(s,p.g.view,p.seat);
   const active=peers.find(p=>p.seat===current);
   const other=peers.find(p=>p.seat!==current);
   const rev=h.rev;
   if(other&&iterations%13===0){other.g.move(ls[0]);assert.equal(h.rev,rev);}
   if(active&&iterations%7===0){active.g.move({t:'invalid',id:'forged'});assert.equal(h.rev,rev);}
   const m=(s.phase==='act'&&iterations<15&&seed===0?ls.find(x=>x.t==='reserve-deck'):null)||expansionBotChoose(s,tr,rng,{humanSeat:0});
   assert(m);
   if(active&&seed===0&&!restored&&iterations>6){
     const old=active.g;active.a.close();
     assert(!h.isRemote(current));assert(old.lost);
     // Host's takeover may advance a pending phase while the guest is away.
     expansionApplyMove(s,m);expansionInvariant(s);h.publish(s);
     if(!s.over){
       const [a,b]=memoryLinkPair({async:false}),g=makeNetGuest({link:b});
       assert(!h.reattach(current,a,token));
       assert(h.reattach(current,a,active.resumeToken));
       active.a=a;active.b=b;active.g=g;
       g.on('reject',()=>rejects++);
       checkView(s,g.view,current);
       restores++;
     }else peers=peers.filter(x=>x!==active);
     old.close();restored=true;
   }else if(active){
     if(iterations%11===0){active.b.send('move',{rev:rev-1,move:m});assert.equal(h.rev,rev);}
     assert(active.g.move(m));assert.equal(h.rev,rev+1);
   }else{expansionApplyMove(s,m);expansionInvariant(s);h.publish(s);}
   moves++;
 }
 const result=expansionResult(s);h.end(result);
 for(const p of peers){assert.deepEqual(p.g.result,result);checkView(s,p.g.view,p.seat);p.g.close();}
 h.close();matches++;
}
assert.equal(matches,90);assert(restores>0&&rejects>0);
console.log(JSON.stringify({matches,moves,rejects,restores}));
