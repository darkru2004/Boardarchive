import test from "node:test";
import assert from "node:assert/strict";
import {createGame,transition,legalBets,legalVip,publicView,result,spotsFor} from "../games/ready-set-bet/ready-set-bet-game.mjs";
import {buildRecord,saveRecord} from "../sdk/core/records.js";
import {chooseBet,chooseVip} from "../games/ready-set-bet/ready-set-bet-ai.mjs";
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

test("finished race history fits shared record storage for 2–8 seats",async()=>{
 for(let n=2;n<=8;n++){
  const s=play(n,730+n),seats=s.players.map(p=>({seat:p.seat,human:p.seat===0,characterId:p.seat===0?null:"bot-"+p.seat}));
  const before=JSON.stringify(s.history),r=result(s);
  const rec=buildRecord({game:{id:"ready-set-bet",version:"0.1.0"},seats,result:r});
  assert.ok(JSON.stringify(rec.detail).length<=4000);assert.equal(rec.detail.rounds.length,4);
  assert.deepEqual(rec.players.map(p=>p.score),s.players.map(p=>p.score));assert.equal(JSON.stringify(s.history),before);
  let saved;await saveRecord({put:async(store,key,value)=>{assert.equal(store,"records");saved=value;}},rec);assert.equal(saved.id,rec.id);
 }
});
