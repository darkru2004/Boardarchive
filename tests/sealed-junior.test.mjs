import assert from 'node:assert/strict';
import {engine} from '../games/sealed/junior/engine.mjs';
import {artModule} from '../games/sealed/junior/art.mjs';
const m=engine(),a=artModule(),r=m.test();
assert.deepEqual([r.cards,r.places,r.endings],[36,5,2]);
assert.ok(r.checks>=23);
for(let id=1;id<=36;id++){const svg=a.art(id,m.fresh(),m.C);assert.match(svg,/^<svg /);assert.ok(svg.length>600,'art '+id);assert.match(svg,/<\/svg>$/);}
let s=m.reduce(m.fresh(),{type:'start'});
s=m.reduce(s,{type:'draw',id:3});
s=m.reduce(s,{type:'draw',id:12});
s=m.reduce(s,{type:'unlock',order:['triangle','circle','star']});
s=m.reduce(s,{type:'draw',id:14});
assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))),JSON.stringify(s));
console.log('SEALED JUNIOR',r,'36 SVG illustrations and JSON persistence');
