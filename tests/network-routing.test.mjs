import assert from 'node:assert/strict';
import {createNetwork} from '../sdk/core/network-engine.js';
import {createGridRouting,createFreeRouting,createRouter} from '../sdk/core/network-routing.js';
function runRoutingTests(grid,free,router,assert){
 let count=0;const t=(n,f)=>{try{f();count++}catch(e){throw Error(n+': '+e.message)}};
 const g=(opts={})=>grid({width:5,height:5,...opts});
 t('square shortest',()=>{const r=router(g()).find('0,0','4,4');assert(r.status==='found'&&r.cost===8&&r.cells.length===9)});
 t('hex axial',()=>{const r=router(g({kind:'hex'})).find('0,3','3,0');assert(r.cost===3)});
 t('hex directions',()=>{const a=g({kind:'hex'});assert(a.neighbors('2,2').length===6);for(const e of a.neighbors('2,2'))assert(a.neighbors(e.to).find(x=>x.to===e.from).direction===e.entryDirection)});
 t('square8 diagonal',()=>{const r=router(g({kind:'square8',diagonalCrossing:'allow'})).find('0,0','4,4');assert(Math.abs(r.cost-4*Math.SQRT2)<1e-10)});
 t('canonical reverse',()=>{const a=g();assert(a.neighbors('1,1').find(e=>e.to==='2,1').slots[0]===a.neighbors('2,1').find(e=>e.to==='1,1').slots[0])});
 t('obstacle detour',()=>{const r=router(g()).find('0,0','2,0',{blocked:['1,0']});assert(r.cost===4)});
 t('blocked endpoint',()=>assert(router(g()).find('0,0','2,0',{blocked:['0,0']}).status==='invalid-endpoint'));
 t('no corner cutting',()=>{const r=router(g({kind:'square8'})).find('0,0','1,1',{blocked:['1,0','0,1']});assert(r.status==='unreachable')});
 t('allow corner cutting',()=>assert(router(g({kind:'square8',cornerCut:true})).find('0,0','1,1',{blocked:['1,0','0,1']}).cost===Math.SQRT2));
 t('same cell crossing different sides',()=>{const r=router(g());const a=r.find('0,2','4,2');const b=r.find('2,0','2,4',{occupied:a.slots});assert(b.cost===4&&a.slots.every(k=>!b.slots.includes(k)))});
 t('exclusive cells',()=>{const r=router(g());const a=r.find('0,2','4,2',{reserveInterior:true});const b=r.find('2,0','2,4',{occupied:a.slots,reserveInterior:true});assert(b.status==='found'&&b.cost>4)});
 t('diagonal crossing block',()=>{const a=g({kind:'square8'}),r=router(a),p=r.find('0,0','1,1');const e=a.neighbors('1,0').find(x=>x.to==='0,1');assert(!r.validate('1,0','0,1',[e],{occupied:p.slots}).ok)});
 t('diagonal crossing allow',()=>{const a=g({kind:'square8',diagonalCrossing:'allow'}),r=router(a),p=r.find('0,0','1,1');assert(r.find('1,0','0,1',{occupied:p.slots}).cost===Math.SQRT2)});
 t('ports',()=>{const r=router(g()).find('0,0','2,2',{startDirection:1,endDirection:2});assert(r.steps[0].direction===1&&r.steps.at(-1).entryDirection===2)});
 t('transition',()=>{const r=router(g()).find('0,0','2,2',{transition:(p,e)=>!p||p.direction!==e.direction});assert(r.status==='found'&&r.cost===4)});
 t('cost limits',()=>assert(router(g()).find('0,0','4,4',{maxCost:3}).status==='unreachable'));
 t('budget limit',()=>assert(router(g()).find('0,0','4,4',{maxExpanded:1}).status==='limit'));
 t('free graph parallel and directed',()=>{const a=free({nodes:[{id:'a',x:0,y:0},{id:'b',x:4,y:0}],links:[{id:'one',from:'a',to:'b',cost:1,directed:true},{id:'two',from:'a',to:'b',cost:2}]});const r=router(a);assert(r.find('a','b').steps[0].id==='one'&&r.find('b','a').cost===2)});
 t('free crossing conflict',()=>{const a=free({nodes:['a','b','c','d'].map((id,x)=>({id,x,y:0})),links:[{id:'ab',from:'a',to:'b',conflicts:['cross']},{id:'cd',from:'c',to:'d',conflicts:['cross']}]});const r=router(a);assert(r.find('c','d',{occupied:r.find('a','b').slots}).status==='unreachable')});
 t('invalid forged step',()=>{const r=router(g());const p=r.find('0,0','2,0');p.steps[0].slots=[];p.steps[0].cost=0;assert(r.validate('0,0','2,0',p.steps).cost===2);p.steps[0].id='forged';assert(!r.validate('0,0','2,0',p.steps).ok)});
 t('irregular negative axial',()=>{const a=grid({kind:'hex',cells:[[-1,0],[0,0],[1,-1]]});assert(router(a).find('-1,0','1,-1').cost===2)});
 t('determinism',()=>{const r=router(g());assert(JSON.stringify(r.find('0,0','4,4'))===JSON.stringify(r.find('0,0','4,4')))});
 return count;
}
console.log('network-routing: '+runRoutingTests(createGridRouting,createFreeRouting,createRouter,assert)+' tests passed');

function integrationTests(grid,free,router,create,assert){
  const a=grid({width:12,height:12,kind:'square8'}),r=router(a);
  const big=r.find('0,0','11,11');assert(big.status==='found'&&big.expanded<=144);
  const b=grid({kind:'hex',width:5,height:5}),rr=router(b);
  const p=rr.find('0,2','4,2'),q=rr.find('2,0','2,4',{occupied:p.slots});
  assert(p.status==='found'&&q.status==='found'&&q.cost===4);
  const graph=create();for(const id of ['a','b','c','d']){graph.addNode({id});graph.addPort({id,node:id})}
  graph.connect({id:'ab',from:'a',to:'b',slots:p.slots});graph.connect({id:'cd',from:'c',to:'d',slots:q.slots});
  assert(graph.components().length===2&&graph.shortestPath('a','d')===null);
  assert(!graph.check({id:'ac',from:'a',to:'c',slots:p.slots}).ok);
  graph.disconnect('ab');assert(graph.check({id:'ac',from:'a',to:'c',slots:p.slots}).ok);
  const freeBoard=free({nodes:['s','a','b','t','c'].map((id,x)=>({id,x,y:0})),links:[
    {id:'sa',from:'s',to:'a',cost:1,conflicts:['x']},{id:'ab',from:'a',to:'b',cost:1},{id:'bt',from:'b',to:'t',cost:1,conflicts:['x']},
    {id:'sc',from:'s',to:'c',cost:5},{id:'ct',from:'c',to:'t',cost:5}]});
  const route=router(freeBoard).find('s','t');assert(route.status==='found'&&route.cost===10);
  assert(router(freeBoard).find('s','t',{maxExpanded:4}).status==='limit');
  return 3;
}

console.log('network-routing integration: '+integrationTests(createGridRouting,createFreeRouting,createRouter,createNetwork,assert)+' tests passed');
