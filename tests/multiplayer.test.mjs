import assert from "node:assert/strict";
import {makeHostSession,makeGuestSession} from "../sdk/core/multiplayer.js";
function mockPair(){
  const make=()=>{const handlers=new Map();return {ready:true,out:[],on(k,f){const s=handlers.get(k)||new Set();handlers.set(k,s);s.add(f);return()=>s.delete(f)},emit(k,v){for(const f of handlers.get(k)||[])f(v)},send(kind,payload){const m={v:1,kind,payload:JSON.parse(JSON.stringify(payload))};this.out.push(m);this.other.emit("message",m)}}};
  const a=make(),b=make();a.other=b;b.other=a;return[a,b];
}
const [a,b]=mockPair();let gv,lv,rejected=0;
const host=makeHostSession({link:a,initial:{turn:0,hands:[[111],[222]],deck:[333,444]},project:(s,seat)=>({turn:s.turn,hand:s.hands[seat],counts:s.hands.map(h=>h.length),remaining:s.deck.length}),reduce:(s,seat,action)=>{if(s.turn!==seat||action?.type!=="draw"||!s.deck.length)throw Error("illegal");s.hands[seat].push(s.deck.pop());s.turn=1-seat;return s},onView:v=>lv=v});
const guest=makeGuestSession({link:b,onView:v=>gv=v,onReject:()=>rejected++});
assert.equal(gv.hand[0],222);assert.equal(lv.hand[0],111);
assert.ok(!JSON.stringify(a.out).includes("111")&&!JSON.stringify(a.out).includes("333")&&!JSON.stringify(a.out).includes("444"));
guest.act({type:"draw",seat:0});assert.equal(rejected,1);assert.equal(gv.turn,0);
assert.ok(host.local({type:"draw"}));assert.equal(gv.turn,1);assert.equal(gv.remaining,1);
guest.act({type:"draw"});assert.equal(gv.turn,0);assert.ok(gv.hand.includes(333)&&lv.hand.includes(444));
b.send("action",{rev:0,action:{type:"draw"}});assert.equal(rejected,2);assert.equal(gv.remaining,0);
host.close();guest.close();console.log("multiplayer state protocol PASS");
