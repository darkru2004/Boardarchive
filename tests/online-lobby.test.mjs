import assert from 'node:assert/strict';
import {onlineGuestLimit,inviteURL,parseInvite,readySlots,mapGuests} from '../sdk/core/online-lobby.js';
export function run(assert){
const entry={id:'uno',players:{min:2,max:4},net:{guests:1}};
assert.equal(onlineGuestLimit(entry,4),1);assert.equal(onlineGuestLimit({...entry,net:{guests:1,multiGuests:3}},4),3);assert.equal(onlineGuestLimit({...entry,net:{guests:3}},2),1);assert.equal(onlineGuestLimit(entry,5),0);assert.equal(onlineGuestLimit({...entry,retired:true},4),0);assert.equal(onlineGuestLimit({...entry,test:true},4),0);
const url=inviteURL('https://darkru2004.github.io/Boardarchive/?fast=1#settings','uno','001234');assert.deepEqual(parseInvite(url),{game:'uno',code:'001234'});assert.equal(new URL(url).searchParams.has('fast'),false);assert.equal(parseInvite('https://x.test/?online=123&game=uno'),null);assert.throws(()=>inviteURL('https://x.test/','../uno','123456'));
const links=new Map([[1,{ready:true}],[2,{ready:false}],[3,{ready:true}]]),room={presence:[{seat:0,online:true},{seat:1,online:true},{seat:2,online:true},{seat:3,online:true}],getPeer:s=>links.get(s)};
const approved=new Map([[1,links.get(1)],[2,links.get(2)],[3,{}]]);assert.deepEqual(readySlots(room,approved),[1]);approved.set(3,links.get(3));assert.deepEqual(readySlots(room,approved),[1,3]);
const seats=[{seat:0,remote:true,guest:1},{seat:1,human:true},{seat:2,remote:true,guest:0}];
assert.deepEqual(mapGuests(seats,[1,3],room).map(x=>[x.seat,x.slot]),[[2,1],[0,3]]);assert.throws(()=>mapGuests(seats,[1,1],room));assert.throws(()=>mapGuests(seats,[1,2],room));assert.throws(()=>mapGuests(seats,[1],room));links.set(1,{ready:true});assert.deepEqual(readySlots(room,approved),[3]);
}
run(assert);
console.log('online lobby logic PASS');
