// Wi-Fi: 2–8 seats, hidden cells including own cards, private drawn card, scoring and reconnect safety.
import assert from 'node:assert/strict';
import sk from '../games/skyjo/skyjo.js';
import {makeRng} from '../sdk/core/rng.js';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,hidden=0,heldHidden=0,rounds=0,clears=0,finalClears=0,doubles=0,drop=0,stale=0,lastTurns=0,recycles=0;
for(let n=2;n<=8;n++)for(let seed=0;seed<120;seed++){
 const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
 const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:sk.viewFor,players}),g=makeNetGuest({link:b});
 let s=sk.newGame({players,rng}),res=null,disconnected=false,steps=0;
 const apply=m=>{sk.applyMove(s,m,rng);s.seq=(s.seq||0)+1;h.publish(s)};
 g.on('reject',()=>rejects++);g.on('end',r=>res=r);
 h.onMove((seat,m)=>{if(!h.isRemote(seat)||!sk.remoteMoveOK(s,seat,m))return false;apply({type:m.type,i:m.i});return true});
 h.publish(s);
 while(!sk.isOver(s)){
  assert(++steps<5000);const seat=s.seat,ls=sk.legalMoves(s),v=g.view;
  if(!disconnected){
   assert(v.deck.length===s.deck.length&&v.deck.every(x=>x===null));
   for(let i=0;i<n;i++)for(let j=0;j<12;j++){let x=s.boards[i][j],y=v.boards[i][j];if(!x)assert.equal(y,null);else if(x.up)assert(y?.up===true&&y.v===x.v);else{assert(!y.up&&y.v===null);hidden++}}
   if(s.source==='deck'&&seat!==gs){assert.equal(v.held,null);heldHidden++}else assert.equal(v.held,s.held);
   assert(eq(v.discard,s.discard)&&eq(v.totals,s.totals)&&eq(v.scoring,s.scoring));
   if(seat===gs&&s.phase!=='summary')assert(eq(sk.legalMoves(v),ls));
   if(seed%20===0&&steps>12&&seat===gs&&s.phase!=='summary'){a.close();disconnected=true;drop++}
  }
  const hiddenMoves=ls.filter(m=>m.type==='flip'||m.type==='swap'&&!s.boards[seat][m.i]?.up),m=hiddenMoves.length&&rng.next()<.85?rng.pick(hiddenMoves):rng.pick(ls);
  const prev=s.finisher,phase=s.phase;
  if(seat===gs&&!disconnected&&phase!=='summary'){const rev=h.rev;g.move({...m,seq:(s.seq||0)-1});assert.equal(h.rev,rev);stale++;g.move({type:'next',seq:s.seq||0});assert.equal(h.rev,rev);g.move({...m,seq:s.seq||0});assert.equal(h.rev,rev+1)}
  else{if(!disconnected&&seed%20===1){const rev=h.rev;g.move({...m,seq:s.seq||0});assert.equal(h.rev,rev)}apply(m)}
  if(m.type==='swap'||m.type==='flip'){clears+=s.last.cleared.length;if(prev!==null)lastTurns++}
  if(s.last?.shuffled&&m.type==='deck')recycles++;
  if(s.phase==='summary'&&phase!=='summary'){rounds++;finalClears+=s.scoring.finalClears.length;if(s.scoring.penalty)doubles++}
  moves++;
 }
 h.end(sk.result(s));if(!disconnected)assert(eq(res,sk.result(s))&&eq(sk.result(g.view),res));
 h.close();g.close();games++;
}
assert.equal(games,840);assert(heldHidden>0&&clears>0&&doubles>0&&drop>0&&rejects>0);
let rng=makeRng(999),s=sk.newGame({players:[{human:true},{remote:true}],rng});
while(s.phase==='setup')sk.applyMove(s,sk.legalMoves(s)[0],rng);
s.discard.unshift(...s.deck);s.deck=[];const before=s.discard.length,top=s.discard.at(-1);sk.applyMove(s,{type:'deck'},rng);
assert(s.last.shuffled&&s.discard.length===1&&s.discard[0]===top&&s.deck.length===before-2);
assert(sk.viewFor(s,s.seat).held===s.held&&sk.viewFor(s,1-s.seat).held===null&&sk.viewFor(s,0).deck.every(x=>x===null));
console.log({games,moves,rejects,hidden,heldHidden,rounds,clears,finalClears,doubles,drop,stale,lastTurns,recycles,syntheticRecycle:true});
