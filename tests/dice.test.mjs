import assert from 'node:assert/strict';
import {DiceWorld,makeStatic,topFace,shapes} from '../core/dice.js';
let rolls=0,dice=0,staticCount=0,impacts={floor:0,wall:0,die:0},maxOverlap=0;
for(const type of ['d6','d8'])for(let i=0;i<shapes[type].faces.length;i++){const d=makeStatic({type,faceIndex:i},i*.9);assert.equal(topFace(d),i);staticCount++}
for(let seed=0;seed<160;seed++){
 const n=[1,2,6,15,16][seed%5],specs=Array.from({length:n},(_,i)=>({id:i,type:i%3===0?'d8':'d6',faceIndex:(seed+i)%(i%3===0?8:6)}));
 const w=new DiceWorld(specs,{seed,onImpact:e=>impacts[e.kind]++});
 for(let k=0;k<200&&!w.done;k++)w.advance(1/60);
 assert(w.done);for(const d of w.dice){assert.equal(topFace(d),d.target);assert(d.p.every(Number.isFinite));assert(Math.abs(d.p[0])+d.radius<=w.width/2+1e-8);assert(Math.abs(d.p[1])+d.radius<=w.height/2+1e-8);dice++}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let a=w.dice[i],b=w.dice[j];maxOverlap=Math.max(maxOverlap,a.radius+b.radius-Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]))}
 rolls++;
}
assert(maxOverlap<.03);assert(Object.values(impacts).every(n=>n>0));
let a=new DiceWorld([{result:6}],{seed:42}),b=new DiceWorld([{result:6}],{seed:42});
for(let i=0;i<126;i++){a.advance(1/60);b.advance(1/120);b.advance(1/120)}
assert.deepEqual(a.dice,b.dice);assert.throws(()=>new DiceWorld([{result:9}]));assert.throws(()=>new DiceWorld([]));assert.throws(()=>new DiceWorld(Array.from({length:17},()=>({result:1}))));
const custom=makeStatic({labels:['leaf','leaf','sun','moon',9,12],faceIndex:1});assert.equal(topFace(custom),1);assert.equal(custom.labels[1],'leaf');
const copy={id:'red',labels:[1,2,3,4,5,6],result:4};const world=new DiceWorld([copy]);world.dice[0].labels[3]='x';assert.equal(copy.labels[3],4);
console.log(JSON.stringify({rolls,dice,staticCount,impacts,maxOverlap,determinism:true,custom:true},null,2));
