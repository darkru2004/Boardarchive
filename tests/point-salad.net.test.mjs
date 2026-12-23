// Wi-Fi: 2–6 seats, face-down rules protected, legal public slot mapping, score agreement.
import assert from 'node:assert/strict';
import ps from '../games/point-salad/point-salad.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,hidden=0,market=0,flips=0,points=0,vegs=0,drop=0,stale=0;
for(let n=2;n<=6;n++)for(let seed=0;seed<160;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:ps.viewFor,players}),g=makeNetGuest({link:b});
 let s=ps.newGame({players,rng}),res=null,disconnected=false,steps=0;
 const apply=m=>{ps.applyMove(s,m);s.seq=(s.seq||0)+1;h.publish(s)};
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>{if(!h.isRemote(seat))return false;const a=ps.remoteMove(s,seat,m);if(!a)return false;apply(a);return true});
 h.publish(s);
 while(!ps.isOver(s)){
  assert(++steps<500);const seat=s.current,ls=ps.legalMoves(s),v=g.view;
  if(!disconnected){
   assert(!('initial'in v)&&v.players.every(p=>!('collected'in p)));
   for(let i=0;i<3;i++){assert(v.piles[i].length===s.piles[i].length&&v.piles[i][0]===s.piles[i][0]&&v.piles[i].slice(1).every(x=>x===null));hidden+=Math.max(0,v.piles[i].length-1)}
   for(let i=0;i<6;i++){assert.equal(v.market[i],s.market[i]==null?null:Math.floor(s.market[i]/18)*18);if(v.market[i]!=null)market++}
   assert(eq(ps.result(v),ps.result(s)));
   if(s.last?.type==='veg')assert(v.last.ids.every(x=>x%18===0));
   assert(v.log.every(x=>x.type!=='veg'||x.ids.every(i=>i%18===0)));
   if(seat===gs){assert.equal(ps.legalMoves(v).length,ls.length);for(const m of ps.legalMoves(v))assert(ps.remoteMove(s,gs,{...m,seq:s.seq||0}))}
   if(seed%20===0&&steps>10&&seat===gs){a.close();disconnected=true;drop++}
  }
  const m=rng.pick(ls);if(m.type==='flip')flips++;if(m.type==='point')points++;if(m.type==='veg')vegs++;
  if(seat===gs&&!disconnected){const vm=ps.legalMoves(v)[ls.indexOf(m)],rev=h.rev;g.move({...vm,seq:(s.seq||0)-1});assert.equal(h.rev,rev);stale++;g.move({type:'bogus',seq:s.seq||0});assert.equal(h.rev,rev);g.move({...vm,seq:s.seq||0});assert.equal(h.rev,rev+1)}
  else{if(!disconnected&&seed%20===1){const rev=h.rev;g.move({...m,seq:s.seq||0});assert.equal(h.rev,rev)}apply(m)}
  moves++;
 }
 h.end(ps.result(s));if(!disconnected)assert(eq(res,ps.result(s))&&eq(ps.result(g.view),res));
 h.close();g.close();games++;
}
assert.equal(games,800);assert(flips>0&&points>0&&vegs>0&&drop>0&&rejects>0);
console.log({games,moves,rejects,hidden,market,flips,points,vegs,drop,stale});
