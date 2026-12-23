import assert from 'node:assert/strict';
import {publicEvent} from '../games/duel-family/shared/ai/public-events.mjs';
const make=(kind)=>({result:null,game:kind==='seven'?{kind,military:0,players:[{cards:[],progress:[]},{cards:[],progress:[]}]}:{kind,ring:[0,0],presence:[1,1],players:[{cards:[],tokens:[]},{cards:[],tokens:[]}]}});
for(const kind of ['seven','middle']){
 const a=make(kind),b=structuredClone(a);if(kind==='seven')b.game.military=6;else b.game.ring[0]=11;
 assert.deepEqual(publicEvent(a,b,{kind:'choose'},0,0),{speaker:1,key:'pressure',targetSeat:0});
 assert.equal(publicEvent(b,b,{kind:'choose'},0,0),null);
 assert.equal(publicEvent(a,a,{kind:'build'},0,0),null);
 assert.deepEqual(publicEvent(a,a,{kind:'build'},1,0),{speaker:1,key:'build'});
 assert.deepEqual(publicEvent(a,a,{kind:'discard'},1,0),{speaker:1,key:'discard'});
 assert.deepEqual(publicEvent(a,a,{kind:kind==='seven'?'wonder':'landmark'},1,0),{speaker:1,key:'build_special'});
 const win={...b,result:{winner:1}};assert.deepEqual(publicEvent(a,win,{kind:'build'},1,0),{speaker:1,key:'win'});
 const lose={...b,result:{winner:0}};assert.deepEqual(publicEvent(a,lose,{kind:'build'},0,0),{speaker:1,key:'lose'});
 assert.equal(publicEvent(a,{...b,result:{winner:null}},{kind:'build'},0,0),null);
}
console.log('PASS 18 public-event cases');
