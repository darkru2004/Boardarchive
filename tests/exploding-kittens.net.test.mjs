// 정식 Wi-Fi: 2~4인 각 200판, 비공개 정보/다른 좌석 입력/무효화/이탈 검증.
import assert from 'node:assert/strict';
import ek from '../games/exploding-kittens/exploding-kittens.js';
import { makeRng } from '../sdk/core/rng.js';
import { makeNetHost, makeNetGuest, memoryLinkPair } from '../sdk/core/netplay.js';
const traits={skill:7,aggression:7,risk:5,patience:7};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let games=0,moves=0,rejects=0,hidden=0,drop=0,phases={},events={},offturn=0;
for(let n=2;n<=4;n++)for(let seed=0;seed<200;seed++){
  const rng=makeRng(12345+n*1000+seed),gs=1+seed%(n-1);
  const players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat===gs,name:'P'+seat}));
  const [a,b]=memoryLinkPair({async:false}),h=makeNetHost({guests:[{seat:gs,link:a}],viewFor:ek.viewFor,players}),g=makeNetGuest({link:b});
  let s=ek.newGame({players,rng}),res=null,disconnected=false,steps=0;
  g.on('reject',()=>rejects++);g.on('end',r=>res=r);
  h.onMove((seat,m)=>{if(!h.isRemote(seat)||!ek._t.remoteMoveOK(s,seat,m))return false;ek.applyMove(s,m,rng);h.publish(s);return true});
  h.publish(s);
  while(!ek.isOver(s)){
    assert(++steps<1500);
    const seat=ek.currentSeat(s),ls=ek.legalMoves(s),v=g.view;
    phases[s.phase]=(phases[s.phase]||0)+1;
    if(!disconnected){
      assert(v.humanSeat===gs&&v.deck.length===s.deck.length&&v.deck.every(x=>x===null));
      assert(v.removed.every(x=>x===null));
      for(let i=0;i<n;i++){
        assert.equal(v.players[i].hand.length,s.players[i].hand.length);
        if(i!==gs){assert(v.players[i].hand.every(x=>x===null)&&v.memory[i].length===0);hidden+=v.players[i].hand.length}
        else assert(eq(v.players[i].hand,s.players[i].hand)&&eq(v.memory[i],s.memory[i]));
      }
      assert(eq(v.peek,s.current===gs?s.peek:null));
      for(const e of v.ev)if((e.k==='draw'&&e.seat!==gs)||(e.k==='give'&&e.seat!==gs&&e.to!==gs)||(e.k==='steal'&&e.seat!==gs&&e.from!==gs))assert.equal(e.id,null);
      if(seat===gs)assert(eq(ek.legalMoves(v),ls));
      if(seed%20===0&&steps>12&&seat===gs){a.close();disconnected=true;drop++}
    }
    const m=ek.botChoose(s,traits,rng,{seat}).move;assert(ls.some(x=>eq(x,m)));
    if(seat===gs&&!disconnected){
      if(s.current!==gs)offturn++;
      const rev=h.rev;g.move({t:'insert',pos:-1});assert.equal(h.rev,rev);g.move(m);assert.equal(h.rev,rev+1);
    }else{
      if(!disconnected&&seed%25===1){const rev=h.rev;g.move(m);assert.equal(h.rev,rev)}
      ek.applyMove(s,m,rng);h.publish(s);
    }
    for(const e of s.ev)events[e.k]=(events[e.k]||0)+1;
    moves++;
  }
  h.end(ek.result(s));if(!disconnected)assert(eq(res,ek.result(s))&&eq(ek.result(g.view),res));
  h.close();g.close();games++;
}
assert.equal(games,600);assert.equal(drop,30);assert(offturn>0&&events.nope>0&&events.cancel>0&&events.steal>0&&events.give>0&&events.insert>0&&events.peek>0);
console.log({games,moves,rejects,hidden,drop,phases,events,offturn});
