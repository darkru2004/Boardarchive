// Wi-Fi regression: 2–6 seats, masked hands until settlement, host-only next, stale input.
import assert from 'node:assert/strict';
import lm from '../games/lama/lama.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,hidden=0,rounds=0,refunds=0,ten=0,quits=0,drop=0,draws=0,stale=0;
for(let n=2;n<=6;n++)for(let seed=0;seed<160;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:lm.viewFor,players}),g=makeNetGuest({link:b});
 let s=lm.newGame({players,rng}),res=null,disconnected=false,steps=0;
 const apply=m=>{lm.applyMove(s,m,rng);s.seq=(s.seq||0)+1;h.publish(s)};
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>{if(!h.isRemote(seat)||!lm.remoteMoveOK(s,seat,m))return false;apply({type:m.type,v:m.v});return true});
 h.publish(s);
 while(!lm.isOver(s)){
  assert(++steps<2000);const seat=s.turn,ls=lm.legalMoves(s),v=g.view;
  if(!disconnected){assert(v.deck.every(x=>x===null)&&v.deck.length===s.deck.length);
   assert(eq(v.hands[gs],s.hands[gs])&&eq(v.points,s.points)&&eq(v.discard,s.discard));
   if(s.settlement)assert(eq(v.settlement,s.settlement)&&eq(v.hands,s.hands));
   else for(let i=0;i<n;i++)if(i!==gs){assert(v.hands[i].length===s.hands[i].length&&v.hands[i].every(x=>x===null));hidden+=v.hands[i].length}
   if(seat===gs&&s.phase==='play')assert(eq(lm.legalMoves(v),ls));
   if(seed%20===0&&steps>10&&seat===gs&&s.phase==='play'){a.close();disconnected=true;drop++}
  }
  const ps=ls.filter(m=>m.type==='play'),m=ps.length&&rng.next()<.85?rng.pick(ps):rng.pick(ls);
  if(m.type==='quit')quits++;if(m.type==='draw')draws++;
  if(seat===gs&&!disconnected&&s.phase==='play'){const rev=h.rev;g.move({...m,seq:(s.seq||0)-1});assert.equal(h.rev,rev);stale++;g.move({type:'next',seq:s.seq||0});assert.equal(h.rev,rev);g.move({...m,seq:s.seq||0});assert.equal(h.rev,rev+1)}
  else{if(!disconnected&&seed%20===1){const rev=h.rev;g.move({...m,seq:s.seq||0});assert.equal(h.rev,rev)}apply(m)}
  if(s.settlement&&m.type!=='next'){rounds++;for(const x of s.settlement.delta)if(x<0){refunds++;if(x===-10)ten++}}
  moves++;
 }
 h.end(lm.result(s));if(!disconnected)assert(eq(res,lm.result(s))&&eq(lm.result(g.view),res));
 h.close();g.close();games++;
}
assert.equal(games,800);assert(ten>0&&refunds>0&&drop>0&&rejects>0);
console.log({games,moves,rejects,hidden,rounds,refunds,ten,quits,drop,draws,stale});
