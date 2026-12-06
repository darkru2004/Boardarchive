import assert from 'node:assert/strict';
import {planDiceV4,DiceWorldV4} from '../core/dice-v4-lab.js';
import {topFace,rotate} from '../core/dice.js';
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

// Mixed D6/D8: authoritative faces, fixed held poses, and custom symbol D6.
const dot3=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function verifyMixed(w){
 for(const d of w.dice){
   assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite));
   const vv=d.shape.vertices.map(v=>rotate(d.q,v).map(x=>x*d.size));
   assert(Math.abs(d.p[2]+Math.min(...vv.map(v=>v[2])))<1e-6,'die rests on floor');
   assert(vv.every(v=>Math.abs(v[0]+d.p[0])<=w.width/2+1e-6&&Math.abs(v[1]+d.p[1])<=w.height/2+1e-6),'within tray');
 }
 if(w.dice.length===2){
   const [a,b]=w.dice,vertices=d=>d.shape.vertices.map(v=>rotate(d.q,v).map((x,i)=>x*d.size+d.p[i]));
   const A=vertices(a),B=vertices(b),delta=[b.p[0]-a.p[0],b.p[1]-a.p[1],0];
   const edges=d=>d.shape.faces.flatMap(f=>f.ids.map((i,j)=>{const v=d.shape.vertices[f.ids[(j+1)%f.ids.length]],u=d.shape.vertices[i];return rotate(d.q,v.map((x,k)=>x-u[k]))}));
   const cross3=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
   const ea=edges(a),eb=edges(b),axes=[...a.shape.faces.map(f=>rotate(a.q,f.n)),...b.shape.faces.map(f=>rotate(b.q,f.n)),...ea.flatMap(u=>eb.map(v=>cross3(u,v))),delta];
   assert(axes.some(n=>{const len=Math.hypot(...n);if(len<1e-8)return false;n=n.map(x=>x/len);const x=A.map(v=>dot3(v,n)),y=B.map(v=>dot3(v,n));return Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=.002}),'settled mixed dice overlap');
 }
}
for(let a=1;a<=6;a++)for(let b=1;b<=8;b++){
 const specs=[{id:0,type:'d6',result:a},{id:1,type:'d8',result:b}],seed=a*100+b;
 const w=new DiceWorldV4(specs,{seed,width:6,height:4});w.advance(3);verifyMixed(w);
 const held=w.dice[b%2],next=specs.map(s=>s.id===held.id?s:{...s,result:s.result%(s.type==='d8'?8:6)+1});
 const r=new DiceWorldV4(next,{seed:seed+1000,width:6,height:4,held:[held]});r.advance(3);verifyMixed(r);
 assert.deepEqual(r.dice[held.id].p,held.p);assert.deepEqual(r.dice[held.id].q,held.q);
 const p=planDiceV4(specs,{seed,width:6,height:4}),q=planDiceV4(specs.map(s=>({...s,result:s.result%(s.type==='d8'?8:6)+1})),{seed,width:6,height:4});
 for(let i=0;i<p.frames.length;i++)for(let j=0;j<2;j++){
   assert.deepEqual(p.frames[i][j].p,q.frames[i][j].p);
   const shape=w.dice[j].shape,vec=shape.vertices.map(v=>rotate(p.frames[i][j].q,v));
   for(const v of shape.vertices){const x=rotate(q.frames[i][j].q,v);assert(vec.some(y=>Math.hypot(...x.map((z,k)=>z-y[k]))<1e-6),'not a shape symmetry')}
 }
}
const symbols=['숲','초원','좌','우','빈','T×'];
for(const result of symbols){const w=new DiceWorldV4([{id:'placement',type:'d6',labels:symbols,result}],{seed:1,width:6,height:4});w.advance(3);verifyMixed(w);assert.equal(w.result()[0].value,result)}
console.log('V4 mixed D6/D8: 96 rolls, held poses, full-path symmetry and six symbols passed');
