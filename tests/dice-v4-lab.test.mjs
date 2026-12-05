import assert from 'node:assert/strict';
import {planDiceV4,DiceWorldV4} from '../core/dice-v4-lab.js';
import {topFace} from '../core/dice.js';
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
