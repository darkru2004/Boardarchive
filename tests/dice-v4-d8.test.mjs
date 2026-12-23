import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DiceWorldV4,planDiceV4,packDiceV4Plan} from '../sdk/core/dice-v4-lab.js';
import {rotate,topFace} from '../sdk/core/dice.js';
const close=(a,b,t=1e-7)=>Math.abs(a-b)<t;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const run=(specs,opts={})=>{const plan=planDiceV4(specs,opts),packed=packDiceV4Plan(plan),w=new DiceWorldV4(specs,{...opts,preparedPlan:packed});w.advance(3);assert(w.done);return {w,plan}};
test('D8 octahedron and mixed pair, all faces, surfaces, held rerolls',()=>{
 let rolls=0;
 for(const surface of ['felt','leather','wood'])for(let seed=0;seed<40;seed++){
  const specs=[{id:0,type:'d6',result:seed%6+1},{id:1,type:'d8',result:seed%8+1}],opts={seed,width:6,height:4,surface};
  const {w,plan}=run(specs,opts);
  const changed=specs.map(s=>({...s,result:s.result%(s.type==='d8'?8:6)+1})),alt=planDiceV4(changed,opts);
  for(let k=0;k<plan.frames.length;k++)for(let i=0;i<2;i++)assert.deepEqual(plan.frames[k][i].p,alt.frames[k][i].p);
  for(const d of w.dice){
   assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite));assert(close(Math.hypot(...d.q),1));
   const pts=d.shape.vertices.map(v=>rotate(d.q,v).map((x,i)=>x*d.size+d.p[i]));
   assert(Math.min(...pts.map(v=>v[2]))>=-1e-6,'floor penetration');
   assert(pts.every(v=>Math.abs(v[0])<=3+1e-6&&Math.abs(v[1])<=2+1e-6),'tray bounds');
  }
  const [a,b]=w.dice;assert(Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])>=a.radius+b.radius-.002,'mixed footprint');
  const idx=seed%2,held=w.dice[idx],next=changed.map((s,i)=>i===idx?specs[i]:s);
  const reroll=run(next,{...opts,seed:seed+100,held:[held]});
  for(const frame of reroll.plan.frames){assert.deepEqual(frame[idx].p,held.p);assert.deepEqual(frame[idx].q,held.q)}
  for(const d of reroll.w.dice)assert.equal(topFace(d),d.target);
  rolls+=2;
 }
 for(let result=1;result<=8;result++){const {w}=run([{id:0,type:'d8',result}],{width:6,height:4});assert.equal(w.result()[0].value,result);assert.equal(topFace(w.dice[0]),result-1);rolls++}
 assert.throws(()=>planDiceV4(Array.from({length:3},(_,id)=>({id,type:'d8',result:1}))));
 console.log('Mixed D6/D8 plans and held rerolls:',rolls);
});
