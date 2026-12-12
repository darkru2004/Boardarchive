import test from "node:test";
import assert from "node:assert/strict";
import {createGame,transition,legalBets,legalVip,publicView,result,spotsFor} from "../games/ready-set-bet-game.mjs";
import {chooseBet,chooseVip} from "../games/ready-set-bet-ai.mjs";
function seeded(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
function play(n,seed,options={}){
 const rng=seeded(seed),bots=seeded(seed+123456);
 let s=createGame({players:Array.from({length:n},(_,i)=>({name:"P"+i})),rng,options});
 let steps=0;
 while(s.phase!=="over"&&steps++<4000){
  if(s.phase==="ready"){assert.equal(spotsFor(s).length,67+(s.modes.prop?5:0)+(s.modes.exotic?s.round*3:0));s=transition(s,{type:"start"},rng);}
  else if(s.phase==="race"){
   for(let j=0;j<n;j++){
    const i=(j+s.race.rolls)%n,t={skill:2+(j%9),risk:5,patience:5};
    const a=chooseBet(publicView(s,i),i,t,bots);
    if(a){assert.ok(legalBets(s,i).some(m=>JSON.stringify(m)===JSON.stringify(a)));s=transition(s,a,rng);}
   }
   s=transition(s,{type:"roll"},rng);
  }else if(s.phase==="result")s=transition(s,{type:"continue"},rng);
  else if(s.phase==="vip"){
   for(let i=0;i<n;i++){
    const a=chooseVip(publicView(s,i),i,{skill:2+i%9},bots);
    if(a){assert.ok(legalVip(s,i).some(m=>m.cardId===a.cardId));s=transition(s,a,rng);}
   }
  }
  s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(s.phase,"over");assert.equal(s.history.length,4);
 assert.equal(result(s).ranking.length,n);
 assert.ok(s.players.every(p=>p.score>=0&&p.vip.length===(options.vip===false?0:3)));
 const cards=s.players.flatMap(p=>p.vip.map(c=>c.id));assert.equal(new Set(cards).size,cards.length);
 return s;
}
test("four races and independent public AI for every player count",()=>{
 for(let n=2;n<=8;n++)play(n,100+n);
});
test("simplified variant and deterministic two-seat replay",()=>{
 const opt={vip:false,exotic:false,prop:false};
 const a=play(2,44,opt),b=play(2,44,opt);
 assert.equal(JSON.stringify(a),JSON.stringify(b));
});
test("public view masks future deck and other VIP offers",()=>{
 const rng=seeded(432);let s=createGame({players:[{},{}],rng});
 s=transition(s,{type:"start"},rng);
 while(s.phase==="race")s=transition(s,{type:"roll"},rng);
 s=transition(s,{type:"continue"},rng);
 const v=publicView(s,0);
 assert.equal(v.players[0].offer.length,2);assert.equal(v.players[1].offer.length,0);
 assert.equal("vipDeck" in v,false);assert.equal("propDeck" in v,false);
});
