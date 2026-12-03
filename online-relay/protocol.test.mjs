import assert from "node:assert/strict";
import {createRoom,freeSeat,route,parseFrame,consumeRate,alive,ticketValid,validCode,validToken,TTL,sealSlots} from "./protocol.js";
export function runTests(assert){
  const now=1000,r=createRoom("uno",4,"host",now);
  assert.equal(r.capacity,4);assert.equal(r.seats.length,4);assert.equal(r.expires,now+TTL);
  assert.equal(freeSeat(r),1);r.seats[1]={hash:"guest"};assert.equal(freeSeat(r),2);r.seats[2]={hash:"guest2"};assert.equal(freeSeat(r),3);r.seats[3]={hash:"guest3"};assert.equal(freeSeat(r),-1);r.seats[3]=null;r.locked=true;assert.equal(freeSeat(r),-1);
  assert.throws(()=>createRoom("uno",5,"h",now));assert.throws(()=>createRoom("../x",2,"h",now));
  for(let from=0;from<4;from++)for(let to=0;to<4;to++)assert.equal(route(from,to,4),from!==to&&(from===0||to===0));
  assert.equal(route(0,3,2),false);assert.equal(route(4,0,4),false);assert.equal(route("0",1,4),false);
  assert.equal(parseFrame('{"type":"ping"}').type,"ping");assert.equal(parseFrame("[]"),null);assert.equal(parseFrame("{"),null);assert.equal(parseFrame("x".repeat(65537)),null);assert.equal(parseFrame('{"type":"'+ "가".repeat(23000)+'"}'),null);
  const a={window:now,count:0};for(let i=0;i<30;i++)assert.equal(consumeRate(a,now),true);assert.equal(consumeRate(a,now),false);assert.equal(consumeRate(a,now+1000),true);
  assert.equal(alive(r,now),true);assert.equal(alive(r,now+TTL),false);assert.equal(ticketValid({ticketHash:"a",ticketExpires:now+1},"a",now),true);assert.equal(ticketValid({ticketHash:"a",ticketExpires:now},"a",now),false);assert.equal(ticketValid(null,"a",now),false);assert.equal(ticketValid({ticketHash:"a",ticketExpires:now+1},"b",now),false);
  const seal=createRoom("uno",4,"host",now);seal.seats[1]={hash:"1"};seal.seats[2]={hash:"2"};seal.seats[3]={hash:"3"};
  assert.deepEqual(sealSlots(seal,[1,3],()=>true),[2]);assert.equal(sealSlots(seal,[1,1],()=>true),null);assert.equal(sealSlots(seal,[0],()=>true),null);assert.equal(sealSlots(seal,[2],()=>false),null);assert.equal(sealSlots(seal,[],()=>true),null);seal.locked=true;assert.equal(sealSlots(seal,[1],()=>true),null);
  assert.equal(validCode("001234"),true);assert.equal(validCode("12345"),false);assert.equal(validToken("a".repeat(64)),true);assert.equal(validToken("x".repeat(64)),false);
}
runTests(assert);
console.log("online relay protocol PASS");
