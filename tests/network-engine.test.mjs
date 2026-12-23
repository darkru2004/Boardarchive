import assert from 'node:assert/strict';
import {createNetwork,restoreNetwork} from '../sdk/core/network-engine.js';
function runTests(create,restore,assert) {
 let count=0;const t=(name,f)=>{f();count++};
 const make=()=>{const g=create();for(const k of ['a','b','c','d']){g.addNode({id:k});g.addPort({id:k,node:k})}return g};
 const e=(id,from,to,extra={})=>({id,from,to,...extra});
 t('direction',()=>{let g=make();g.connect(e('ab','a','b'));assert(g.shortestPath('a','b').cost===1);assert(g.shortestPath('b','a')===null)});
 t('parallel edges',()=>{let g=make();g.connect(e('ab','a','b',{cost:8,directed:false}));g.connect(e('ab2','a','b',{cost:2,directed:false}));assert(g.shortestPath('b','a').edges[0]==='ab2');assert(g.hasCycle({weak:true}))});
 t('crossing slots',()=>{let g=make();g.connect(e('ab','a','b',{slots:['hex:0:1']}));assert(g.check(e('cd','c','d',{slots:['hex:0:1']})).reason==='SLOT_OCCUPIED');g.connect(e('cd','c','d',{slots:['hex:0:2']}));assert(g.components().length===2);g.disconnect('ab');assert(g.check(e('ac','a','c',{slots:['hex:0:1']})).ok)});
 t('cycle',()=>{let g=make();g.connect(e('ab','a','b'));g.connect(e('bc','b','c'));assert(!g.hasCycle());g.connect(e('ca','c','a'));assert(g.hasCycle())});
 t('undirected tree',()=>{let g=make();g.connect(e('ab','a','b',{directed:false}));g.connect(e('bc','b','c',{directed:false}));assert(!g.hasCycle({weak:true}));assert(!g.hasCycle())});
 t('ports',()=>{let g=make();g.addPort({id:'out',node:'a',direction:'out',resource:'red',capacity:2});g.addPort({id:'in',node:'b',direction:'in',resource:'blue'});assert(g.check(e('bad','in','out')).reason==='PORT_DIRECTION');assert(g.check(e('bad','out','in')).reason==='RESOURCE_MISMATCH');assert(g.check(e('bad','out','b',{capacity:3})).reason==='PORT_CAPACITY')});
 t('serialization',()=>{let g=make();g.connect(e('ab','a','b',{slots:['s']}));assert(JSON.stringify(g.snapshot())===JSON.stringify(restore(g.snapshot()).snapshot()));g.removeNode('a');assert(g.snapshot().edges.length===0);assert(g.check(e('bc','b','c',{slots:['s']})).ok)});
 t('filter and weight',()=>{let g=make();g.connect(e('ab','a','b',{owner:1,cost:2}));g.connect(e('bc','b','c',{owner:2,cost:3}));assert(g.shortestPath('a','c',{filter:e=>e.owner===1})===null);assert(g.shortestPath('a','c',{weight:e=>e.cost*2}).cost===10)});
 t('copy isolation',()=>{let g=make();g.connect(e('ab','a','b'));g.snapshot().edges[0].cost=100;assert(g.shortestPath('a','b').cost===1)});
 t('invalid atomicity',()=>{let g=make();assert(!g.check(e('bad','a','b',{cost:-1})).ok);assert(g.snapshot().edges.length===0);assert(!g.check(e('bad','a','b',{slots:['x','x']})).ok)});
 return count;
}
console.log('network-engine: '+runTests(createNetwork,restoreNetwork,assert)+' tests passed');
