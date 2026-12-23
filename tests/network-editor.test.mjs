import assert from 'node:assert/strict';
import {validateFlow} from '../sdk/core/network-flow.js';
import {projectNetworkRoute,buildNetworkScene,networkSceneSVG} from '../sdk/core/network-renderer.js';
import {createNetwork} from '../sdk/core/network-engine.js';
import {createGridRouting,createFreeRouting} from '../sdk/core/network-routing.js';
import {createNetworkEditor} from '../sdk/core/network-editor.js';
function runEditorTests(create,grid,free,editor,assert){
  let count=0;const t=(n,f)=>{try{f();count++}catch(e){throw Error(n+': '+e.message)}};
  const fixture=(opts={})=>{const adapter=grid({kind:'hex',width:7,height:7}),g=create();for(const [id,cell,direction] of [['a','0,3','out'],['b','6,3','in'],['c','2,0','out'],['d','2,6','in']]){g.addNode({id,cell});g.addPort({id,node:id,direction,resource:'r'})}return {adapter,e:editor({adapter,snapshot:g.snapshot(),...opts})}};
  const connect=(id,from,to,steps)=>({type:'connect',edge:{id,from,to},...(steps?{steps}:{})});
  const ab=()=>connect('ab','a','b'),cd=()=>connect('cd','c','d');
  t('preview pure',()=>{const {e}=fixture(),before=JSON.stringify(e.snapshot()),p=e.preview([ab()]);assert(p.ok&&p.diff.costDelta===6&&e.revision===0&&JSON.stringify(e.snapshot())===before&&!e.canUndo)});
  t('commit exact',()=>{const {e}=fixture(),p=e.preview([ab()]);const r=e.commit([ab()],{expectedRevision:p.revision});assert(r.ok&&r.revision===1&&JSON.stringify(r.snapshot)===JSON.stringify(p.snapshot)&&e.canUndo)});
  t('atomic failure',()=>{const {e}=fixture(),before=JSON.stringify(e.snapshot()),r=e.commit([ab(),connect('bad','b','a')]);assert(!r.ok&&r.reason==='PORT_DIRECTION'&&JSON.stringify(e.snapshot())===before&&!e.canUndo)});
  t('stale revision',()=>{const {e}=fixture();e.commit([ab()]);assert(e.commit([cd()],{expectedRevision:0}).reason==='STALE_REVISION'&&e.snapshot().edges.length===1)});
  t('crossing remains separate',()=>{const {e}=fixture();assert(e.commit([ab(),cd()]).ok);assert(e.snapshot().edges[1].route.cells.includes('2,3'));assert(e.snapshot().edges[0].slots.every(k=>!e.snapshot().edges[1].slots.includes(k)))});
  t('undo redo',()=>{const {e}=fixture();e.commit([ab(),cd()]);const after=JSON.stringify(e.snapshot());assert(e.undo().ok&&e.revision===2&&e.snapshot().edges.length===0&&e.canRedo);assert(e.redo().ok&&e.revision===3&&JSON.stringify(e.snapshot())===after)});
  t('redo branch cleared',()=>{const {e}=fixture();e.commit([ab()]);e.undo();e.commit([cd()]);assert(!e.canRedo&&e.redo().reason==='EMPTY_HISTORY')});
  t('history bounded',()=>{const {e}=fixture({historyLimit:1});e.commit([ab()]);e.commit([cd()]);assert(e.undo().ok&&!e.canUndo)});
  t('history zero',()=>{const {e}=fixture({historyLimit:0});e.commit([ab()]);assert(!e.canUndo)});
  t('remove and reclaim slots',()=>{const {e}=fixture();e.commit([ab()]);assert(e.commit([{type:'remove-edge',id:'ab'},ab()]).ok&&e.snapshot().edges.length===1)});
  t('cascade remove node',()=>{const {e}=fixture();e.commit([ab()]);assert(e.commit([{type:'remove-node',id:'a'}]).ok&&e.snapshot().edges.length===0&&e.snapshot().ports.length===3);assert(e.undo().ok&&e.snapshot().edges.length===1)});
  t('cascade port',()=>{const {e}=fixture();e.commit([ab()]);assert(e.commit([{type:'remove-port',id:'a'}]).ok&&e.snapshot().edges.length===0)});
  t('manual canonicalization',()=>{const {e}=fixture(),p=e.preview([ab()]);const steps=p.snapshot.edges[0].route.steps;steps[0].cost=999;steps[0].slots=['fake'];const r=e.commit([connect('ab','a','b',steps)]);assert(r.ok&&r.snapshot.edges[0].cost===6&&!r.snapshot.edges[0].slots.includes('fake'))});
  t('manual invalid path',()=>{const {e}=fixture(),steps=e.preview([ab()]).snapshot.edges[0].route.steps;steps[0].id='fake';assert(!e.commit([connect('ab','a','b',steps)]).ok&&e.revision===0)});
  t('reroute transaction',()=>{const {e}=fixture();e.commit([ab()]);const r=e.commit([{type:'reroute',id:'ab'}]);assert(r.ok&&e.snapshot().edges.length===1)});
  t('move and reroute',()=>{const {e}=fixture();e.commit([ab()]);const r=e.commit([{type:'move-node',id:'b',cell:'6,4'}]);assert(r.ok&&r.snapshot.edges[0].route.cells.at(-1)==='6,4'&&r.diff.changed.includes('ab'));assert(e.undo().snapshot.nodes.find(n=>n.id==='b').cell==='6,3')});
  t('move blocked rollback',()=>{const {e}=fixture();e.commit([ab()]);const before=JSON.stringify(e.snapshot());assert(!e.commit([{type:'move-node',id:'b',cell:'2,0'}]).ok&&JSON.stringify(e.snapshot())===before)});
  t('new footprint cannot block existing route',()=>{const {e}=fixture();e.commit([ab()]);assert(!e.commit([{type:'add-node',node:{id:'block',cell:'3,3'}}]).ok&&e.snapshot().nodes.length===4)});
  t('multiple commands clear obstacle and connect',()=>{const {e}=fixture();assert(e.commit([{type:'add-node',node:{id:'block',cell:'3,3'}},ab()]).ok);assert(!e.snapshot().edges[0].route.cells.includes('3,3'))});
  t('policy budget rollback',()=>{const {e}=fixture({validate:s=>s.edges.reduce((a,b)=>a+b.cost,0)<=6?true:{reason:'BUDGET'}});assert(e.commit([ab()]).ok);const r=e.commit([cd()]);assert(!r.ok&&r.reason==='BUDGET'&&e.snapshot().edges.length===1)});
  t('port direction and footprint',()=>{const {e}=fixture();assert(!e.commit([{type:'add-port',port:{id:'p',node:'a',cell:'1,3'}}]).ok);assert(e.commit([{type:'add-port',port:{id:'p',node:'a',cell:'0,3',side:0,direction:'out',resource:'r'}},connect('p-b','p','b')]).ok)});
  t('multi-cell move explicit updates',()=>{const a=grid({width:5,height:5}),g=create();g.addNode({id:'m',cell:'0,0',cells:['0,0','0,1']});g.addPort({id:'p',node:'m',cell:'0,1'});const e=editor({adapter:a,snapshot:g.snapshot()});assert(!e.commit([{type:'move-node',id:'m',cell:'1,0'}]).ok);assert(!e.commit([{type:'move-node',id:'m',cell:'1,0',cells:['1,0','1,1']}]).ok);assert(e.commit([{type:'move-node',id:'m',cell:'1,0',cells:['1,0','1,1'],ports:[{id:'p',cell:'1,1'}]}]).ok)});
  t('snapshot detached',()=>{const {e}=fixture(),r=e.commit([ab()]);r.snapshot.edges[0].cost=9;const s=e.snapshot();s.nodes[0].cell='x';assert(e.snapshot().edges[0].cost===6&&e.snapshot().nodes[0].cell==='0,3')});
  t('free parallel explicit links',()=>{const a=free({nodes:[{id:'x',x:0,y:0},{id:'y',x:1,y:0}],links:[{id:'one',from:'x',to:'y',cost:1},{id:'two',from:'x',to:'y',cost:2}]});const g=create();for(const id of ['x','y']){g.addNode({id,cell:id});g.addPort({id,node:id})}const e=editor({adapter:a,snapshot:g.snapshot()});assert(e.commit([connect('one','x','y'),connect('two','x','y')]).ok&&e.snapshot().edges[1].cost===2)});
  t('explicit junction split batch',()=>{const {e}=fixture();e.commit([ab()]);const r=e.commit([{type:'remove-edge',id:'ab'},{type:'add-node',node:{id:'j',cell:'3,3'}},{type:'add-port',port:{id:'jin',node:'j',direction:'in',resource:'r'}},{type:'add-port',port:{id:'jout',node:'j',direction:'out',resource:'r'}},connect('aj','a','jin'),connect('jb','jout','b')]);assert(r.ok&&r.diff.removed[0]==='ab'&&r.diff.added.length===2&&r.diff.costDelta===0);assert(e.undo().snapshot.edges[0].id==='ab')});
  t('initial noncanonical route rejects',()=>{const {e,adapter}=fixture();const s=e.preview([ab()]).snapshot;s.edges[0].cost=999;let threw=false;try{editor({adapter,snapshot:s})}catch{threw=true}assert(threw)});
  return count;
}
console.log('network-editor: '+runEditorTests(createNetwork,createGridRouting,createFreeRouting,createNetworkEditor,assert)+' tests passed');

function editorIntegrationTest(create,grid,editor,flow,project,scene,svg,assert){
  const a=grid({kind:'hex',width:5,height:5}),g=create();
  g.addNode({id:'tank',cell:'0,2'});g.addPort({id:'out',node:'tank',direction:'out',resource:'r',capacity:3});
  g.addNode({id:'sink',cell:'4,2'});g.addPort({id:'in',node:'sink',direction:'in',resource:'r',capacity:3});
  const e=editor({adapter:a,snapshot:g.snapshot()});
  const plan={sources:[{node:'tank',resource:'r',amount:3,kind:'tank'}],sinks:[{node:'sink',resource:'r',amount:3}],flows:[{edge:'line',amount:3}]};
  const p=e.preview([{type:'connect',edge:{id:'line',from:'out',to:'in'}}]);
  assert(p.ok&&e.snapshot().edges.length===0);
  const r=e.commit([{type:'connect',edge:{id:'line',from:'out',to:'in'}}],{expectedRevision:p.revision});
  const report=flow(r.snapshot,plan);assert(report.ok);
  const draw=s=>scene({routes:s.edges.map(x=>({id:x.id,points:project(a,x.route,{size:20}),directed:x.directed})),report,motion:true});
  assert(draw(r.snapshot).animated===1&&svg(draw(r.snapshot)).includes('data-route-id="line"'));
  assert(e.commit([{type:'move-node',id:'sink',cell:'4,3'}]).ok);
  assert(flow(e.snapshot(),plan).ok&&draw(e.snapshot()).routes[0].d!==draw(r.snapshot).routes[0].d);
  e.undo();assert(draw(e.snapshot()).routes[0].d===draw(r.snapshot).routes[0].d);
  return 1;
}
console.log('network-editor integration: '+editorIntegrationTest(createNetwork,createGridRouting,createNetworkEditor,validateFlow,projectNetworkRoute,buildNetworkScene,networkSceneSVG,assert)+' tests passed');
