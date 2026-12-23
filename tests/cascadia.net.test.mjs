import assert from 'node:assert/strict';
import game,{viewFor,remoteMoveOK} from '../games/cascadia/cascadia.js';
import {rules} from '../games/cascadia/cascadia-rules.mjs';
import {makeNetHost,makeNetGuest,memoryLinkPair} from '../sdk/core/netplay.js';
import {makeRng} from '../sdk/core/rng.js';
let games=0,moves=0,rejects=0;
for(const n of [2,3,4])for(const restriction of [0,5,6,7,8,9,10]){if(n===4&&restriction===7)continue;
 const rng=makeRng(n*100+restriction),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:seat!==0,name:"P"+seat}));
 const links=players.slice(1).map(()=>memoryLinkPair({async:false})),tokens=links.map((_,i)=>String(i+1).repeat(32));
 const host=makeNetHost({players,guests:links.map(([link],i)=>({seat:i+1,link,resumeToken:tokens[i]})),viewFor});
 const guests=links.map(([,link])=>makeNetGuest({link}));guests.forEach(g=>g.on("reject",()=>rejects++));
 host.publish({setup:true,n});assert(guests.every(g=>g.view.setup));
 const s=game.newGame({players,rng,options:{restriction,mode:"D"}});
 host.onMove((seat,m)=>{if(!host.isRemote(seat)||!remoteMoveOK(s,seat,m))return false;game.applyMove(s,m,rng);host.publish(s);return true;});host.publish(s);
 let dropped=false;let staleChecks=0;
 while(!game.isOver(s)){
  for(const g of guests){if(g.lost)continue;const v=g.view;assert(v.deck.every(x=>x===null)&&v.bag.every(x=>x===null));assert.deepEqual(v.boards,s.boards);if(restriction===10)for(const a of Object.keys(s.mode)){const i=s.seats.indexOf(g.seat);if(rules.visibleCard(s,a,i)===null)assert.equal(v.mode[a],"A");}}
  const seat=game.currentSeat(s),legal=game.legalMoves(s).filter(m=>m.t==="place");assert(legal.length);for(const g of guests)if(!g.lost&&g.seat!==seat&&staleChecks++<6){const rev=host.rev;g.move(legal[0]);assert.equal(host.rev,rev);}
  if(s.turn===2&&!dropped){links[0][0].close();assert.equal(host.isRemote(1),false);dropped=true;}
  if(s.turn===5&&dropped&&!host.isRemote(1)){const [h,g]=memoryLinkPair({async:false});const re=makeNetGuest({link:g});assert(host.reattach(1,h,tokens[0]));guests[0]=re;assert.equal(re.rev,host.rev);}
  const m=rng.pick(legal);if(host.isRemote(seat)){const g=guests[seat-1],rev=host.rev;g.move({...m,tile:-1});assert.equal(host.rev,rev);g.move(m);assert.equal(host.rev,rev+1);}else{game.applyMove(s,m,rng);host.publish(s);}
  moves++;
 }
 host.end(game.result(s));for(const g of guests)if(!g.lost)assert.deepEqual(g.result,game.result(s));host.close();games++;
}
console.log(JSON.stringify({games,moves,rejects}));
