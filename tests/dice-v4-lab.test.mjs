import assert from 'node:assert/strict';
import {planDiceV4,DiceWorldV4,packDiceV4Plan} from '../sdk/core/dice-v4-lab.js';
import {topFace,rotate} from '../sdk/core/dice.js';
let count=0;
for(let seed=0;seed<120;seed++){
 const specs=Array.from({length:5},(_,id)=>({id,result:1+(seed+id)%6}));
 const w=new DiceWorldV4(specs,{seed});
 while(!w.done)w.advance(1/60);
 for(const d of w.dice){assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite));count++}
 const held=w.dice.slice(0,2);
 const next=specs.map((s,i)=>i<2?s:{...s,result:s.result%6+1});
 const p=planDiceV4(next,{seed:seed+1000,held});
 for(const f of p.frames)for(let i=0;i<held.length;i++){assert.deepEqual(f[i].p,held[i].p);assert.deepEqual(f[i].q,held[i].q)}
 const a=planDiceV4(specs,{seed}),b=planDiceV4(specs.map(s=>({...s,result:s.result%6+1})),{seed});
 for(let k=0;k<a.frames.length;k++)for(let i=0;i<5;i++)assert.deepEqual(a.frames[k][i].p,b.frames[k][i].p);
 if(seed===0)assert.deepEqual(a,planDiceV4(specs,{seed}));
}
console.log('V4 lab authoritative faces:',count);

 // Actual adapter and final oriented footprint validation, with irregular frame intervals.
function overlap(a,b){
 const axes=d=>[rotate(d.q,[1,0,0]),rotate(d.q,[0,1,0])];
 const A=axes(a),B=axes(b),dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
 const delta=[b.p[0]-a.p[0],b.p[1]-a.p[1]];
 return [...A,...B].every(n=>a.size*A.reduce((s,v)=>s+Math.abs(dot(v,n)),0)+b.size*B.reduce((s,v)=>s+Math.abs(dot(v,n)),0)-Math.abs(dot(delta,n))>.002);
}
for(let seed=0;seed<60;seed++){
 const specs=Array.from({length:5},(_,id)=>({id,result:1+(seed+id)%6}));
 const w=new DiceWorldV4(specs,{seed});while(!w.done)w.advance(1/60);
 const held=w.dice.slice(0,seed%5),next=specs.map((s,i)=>i<held.length?s:{...s,result:s.result%6+1});
 const q=new DiceWorldV4(next,{seed:seed+99,held});q.advance(.05);q.advance(.15);q.advance(3);
 assert(q.done);
 for(const d of q.dice){assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite))}
 for(const d of held){const x=q.dice.find(v=>v.id===d.id);assert.deepEqual(x.p,d.p);assert.deepEqual(x.q,d.q)}
 for(const world of [w,q])for(let i=0;i<world.dice.length;i++)for(let j=0;j<i;j++)assert(!overlap(world.dice[i],world.dice[j]),'settled dice overlap');
}
console.log('V4 irregular-frame, held and footprint checks passed');

// Vegas opts into larger single-tray batches; default six-die contract unchanged.
assert.throws(()=>planDiceV4(Array.from({length:7},(_,id)=>({id,result:1}))));
for(const n of [7,8,9,10,11,12])for(let seed=0;seed<40;seed++){
 const specs=Array.from({length:n},(_,id)=>({id,result:1+(seed+id)%6,size:id===0?.43:.34}));
 const w=new DiceWorldV4(specs,{seed,width:10.8,height:5.8,largeBatch:true});w.advance(3);assert(w.done);
 for(const d of w.dice){assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite));assert(Math.abs(d.p[0])<5.4&&Math.abs(d.p[1])<2.9);}
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert(!overlap(w.dice[i],w.dice[j]),'large batch overlap');
}
assert.throws(()=>planDiceV4(Array.from({length:13},(_,id)=>({id,result:1})),{largeBatch:true}));
console.log('V4 single-tray 7–12 dice: 240 plans passed');

 // Packed worker transfer must preserve every position, quaternion, and impact exactly.
for(const n of [2,4,5,6,8,12]){
 const specs=Array.from({length:n},(_,id)=>({id,result:id%6+1}));
 const config={seed:93+n,width:n<=2?6:n<=6?8.2:10.8,height:n<=2?4:n<=6?4.6:5.8,largeBatch:n>6};
 const raw=planDiceV4(specs,config), packed=packDiceV4Plan(raw);
 assert.equal(packed.packedFrames.byteLength,raw.frames.length*n*7*8);
 assert.equal(packed.frames,undefined);
 const clone=structuredClone(packed,{transfer:[packed.packedFrames.buffer]});
 assert.equal(packed.packedFrames.byteLength,0);
 const impactsA=[],impactsB=[];
 const a=new DiceWorldV4(specs,{...config,preparedPlan:raw,onImpact:e=>impactsA.push(e)});
 const b=new DiceWorldV4(specs,{...config,preparedPlan:clone,onImpact:e=>impactsB.push(e)});
 for(let k=0;k<raw.frames.length;k++){a.sample(k);b.sample(k);assert.deepEqual(a.dice.map(d=>[d.p,d.q]),b.dice.map(d=>[d.p,d.q]))}
 for(let k=0;!a.done;k++){a.advance(.013+(k%4)*.008);b.advance(.013+(k%4)*.008)}
 assert(b.done);assert.deepEqual(a.result(),b.result());assert.deepEqual(impactsA,impactsB);
 for(const d of b.dice)assert.equal(topFace(d),d.target);
}
console.log('Packed transfer exact parity: 2,4,5,6,8,12 dice');
