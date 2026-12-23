import assert from 'node:assert/strict';
import {layoutSeats,swapGameSeats,humanAdjacency,canSeparateHumans} from '../sdk/core/seating.js';
import {makeRng} from '../sdk/core/rng.js';
import {mapGuests} from '../sdk/core/online-lobby.js';
const rng=makeRng(12345);
let samples=0;
for(let n=2;n<=10;n++)for(let h=2;h<=Math.min(4,n);h++){
 const source=Array.from({length:n},(_,seat)=>({seat,...(seat===0?{human:true}:seat<h?{remote:true,guest:seat-1}:{characterId:'bot'+seat})}));
 const identity=s=>s.human?'host':s.remote?'guest'+s.guest:s.characterId;
 for(let i=0;i<100;i++)for(const mode of ['spread','random','manual']){
  const s=layoutSeats(source,rng,mode);
  assert.deepEqual(s.map(identity).sort(),source.map(identity).sort());
  assert(s.every((p,i)=>p.seat===i));
  if(mode==='spread')assert.equal(humanAdjacency(s),Math.max(0,2*h-n));
  if(canSeparateHumans(n,h)){
   const t=layoutSeats(source,rng,mode,true);
   assert.equal(humanAdjacency(t),0);
   const slots=Array.from({length:h-1},(_,i)=>i+1),links=slots.map(slot=>({ready:true,slot}));
   assert(mapGuests(t,slots,{getPeer:slot=>links[slot-1]}).every(x=>t[x.seat].guest===x.slot-1&&x.link.slot===x.slot));
   for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
    const u=swapGameSeats(t,a,b);
    if(humanAdjacency(u))assert.throws(()=>swapGameSeats(t,a,b,true));
    else assert.deepEqual(swapGameSeats(t,a,b,true),u);
   }
  }else assert.throws(()=>layoutSeats(source,rng,mode,true));
  samples++;
 }
}
console.log('seat layouts:',samples);
