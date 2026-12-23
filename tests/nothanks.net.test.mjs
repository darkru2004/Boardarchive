// 3~7인 각 160판: 칩/덱 보호, 합법 수, 오래된 요청, 이탈 및 최종 점수.
import assert from 'node:assert/strict';
import nt from '../games/nothanks/nothanks-revival.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,forced=0,passes=0,takes=0,hidden=0,drop=0,stale=0;
for(let n=3;n<=7;n++)for(let seed=0;seed<160;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:nt.viewFor,players}),g=makeNetGuest({link:b});
 let s=nt.newGame({players,rng}),res=null,disconnected=false,steps=0;
 const apply=m=>{const {turn:seat,card,pot}=s;nt.applyMove(s,m);s.seq=(s.seq||0)+1;s.last={seat,card,pot,move:m};h.publish(s)};
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>{if(!h.isRemote(seat)||!nt.remoteMoveOK(s,seat,m))return false;apply(m.action);return true});
 h.publish(s);
 while(!s.over){
  assert(++steps<2500);const seat=s.turn,ls=nt.legalMoves(s),v=g.view;
  if(!disconnected){
   assert(v.deck.every(x=>x===null)&&v.deck.length===s.deck.length&&!('profiles'in v)&&!('targets'in v)&&!('cardPasses'in v));
   assert(v.chips[gs]===s.chips[gs]&&v.chips.every((x,i)=>i===gs||x===null));hidden+=n-1;
   assert(eq(v.cards,s.cards)&&v.card===s.card&&v.pot===s.pot);
   if(seat===gs)assert(eq(nt.legalMoves(v),ls));
   if(seed%20===0&&steps>15&&seat===gs){a.close();disconnected=true;drop++}
  }
  const m=rng.pick(ls);if(ls.length===1)forced++;if(m==='pass')passes++;else takes++;
  if(seat===gs&&!disconnected){const rev=h.rev;g.move({action:m,seq:(s.seq||0)-1});assert.equal(h.rev,rev);stale++;g.move({action:'invalid',seq:s.seq||0});assert.equal(h.rev,rev);g.move({action:m,seq:s.seq||0});assert.equal(h.rev,rev+1)}
  else{if(!disconnected&&seed%20===1){const rev=h.rev;g.move({action:m,seq:s.seq||0});assert.equal(h.rev,rev)}apply(m)}
  assert.equal(s.chips.reduce((a,b)=>a+b,0)+s.pot,n*(n<=5?11:n===6?9:7));moves++;
 }
 h.end(nt.result(s));if(!disconnected)assert(eq(res,nt.result(s))&&eq(nt.result(g.view),res));
 h.close();g.close();games++;
}
assert.equal(games,800);assert.equal(drop,40);assert.equal(takes,19200);assert(stale>0&&forced>0&&rejects>0);
console.log({games,moves,rejects,forced,passes,takes,hidden,drop,stale});
