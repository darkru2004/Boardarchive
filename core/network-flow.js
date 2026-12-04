/* NETWORK ENGINE v0.3: explicit integer resource flow and provenance validator. */
import {restoreNetwork} from './network-engine.js';
export function validateFlow(snapshot,plan={},options={}){
  // Graph validity is delegated to the topology core; inputs never mutated.
  const graph=restoreNetwork(snapshot).snapshot();
  const {sources=[],sinks=[],recipes=[],flows=[]}=plan;
  const {cyclePolicy='reject',allowSpill=false,allowSplit=true,allowMerge=true,forbiddenMix=[]}=options;
  if(!['reject','steady-state'].includes(cyclePolicy)||typeof allowSpill!=='boolean'||typeof allowSplit!=='boolean'||typeof allowMerge!=='boolean'||!Array.isArray(forbiddenMix)||forbiddenMix.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>typeof x!=='string'||!x)))throw Error('INVALID_POLICY');
  if([sources,sinks,recipes,flows].some(a=>!Array.isArray(a)))throw Error('INVALID_PLAN');
  const nodes=new Set(graph.nodes.map(n=>n.id)),ports=new Map(graph.ports.map(p=>[p.id,p])),edges=new Map(graph.edges.map(e=>[e.id,e]));
  const quantity=x=>{if(!Number.isSafeInteger(x)||x<0)throw Error('INVALID_QUANTITY');return x};
  const add=(a,b)=>quantity(a+b);
  const mul=(a,b)=>quantity(quantity(a)*quantity(b));
  const resource=x=>{if(typeof x!=='string'||!x.trim())throw Error('INVALID_RESOURCE');return x};
  const issues=[],channels=new Map(),portTotals=new Map(),assignments=new Map(),recipeNodes=new Set(),arcs=[];
  const issue=(code,details={})=>issues.push({code,...details});
  const key=(node,r)=>JSON.stringify([node,r]);
  function channel(node,r){
    if(!nodes.has(node))throw Error('UNKNOWN_NODE');resource(r);const k=key(node,r);
    if(!channels.has(k))channels.set(k,{key:k,node,resource:r,source:null,demand:0,demandSet:false,incoming:0,outgoing:0,inEdges:[],outEdges:[],origins:new Map(),usedSupply:0,deficit:0,spill:0});
    return channels.get(k);
  }
  function source(s){
    const c=channel(s.node,s.resource);if(c.source)throw Error('DUPLICATE_SOURCE');
    if(typeof s.kind!=='string'||!s.kind.trim())throw Error('INVALID_SOURCE_KIND');
    if(s.mustUse!==undefined&&typeof s.mustUse!=='boolean')throw Error('INVALID_SOURCE_POLICY');
    c.source={id:c.key,node:c.node,resource:c.resource,kind:s.kind,amount:quantity(s.amount),mustUse:s.mustUse??false};
  }
  function sink(s){const c=channel(s.node,s.resource);if(c.demandSet)throw Error('DUPLICATE_DEMAND');c.demandSet=true;c.demand=quantity(s.amount)}
  for(const s of sources)source(s);
  for(const s of sinks)sink(s);
  for(const r of recipes){
    if(!nodes.has(r.node)||recipeNodes.has(r.node))throw Error('INVALID_RECIPE_NODE');
    recipeNodes.add(r.node);
    if(!Array.isArray(r.inputs)||!Array.isArray(r.outputs)||!r.inputs.length||!r.outputs.length)throw Error('INVALID_RECIPE');
    const runs=quantity(r.runs??1),inputTypes=new Set(r.inputs.map(x=>resource(x.resource)));
    if(r.outputs.some(x=>inputTypes.has(resource(x.resource))))throw Error('RECIPE_OVERLAP');
    for(const x of r.inputs)sink({node:r.node,resource:x.resource,amount:mul(x.amount,runs)});
    for(const x of r.outputs)source({node:r.node,resource:x.resource,amount:mul(x.amount,runs),kind:r.kind??'machine',mustUse:r.mustUseOutputs??false});
  }
  for(const f of flows){
    if(!edges.has(f.edge)||assignments.has(f.edge))throw Error('INVALID_FLOW_EDGE');assignments.set(f.edge,quantity(f.amount));
  }
  for(const e of graph.edges){
    const amount=assignments.get(e.id)??0;if(!amount)continue;
    const a=ports.get(e.from),b=ports.get(e.to);
    if(!e.directed){issue('UNDIRECTED_FLOW',{edge:e.id});continue}
    if(typeof e.resource!=='string'||!e.resource.trim()){issue('UNTYPED_FLOW',{edge:e.id});continue}
    if(amount>e.capacity)issue('EDGE_CAPACITY',{edge:e.id,amount,capacity:e.capacity});
    for(const p of [a,b])portTotals.set(p.id,add(portTotals.get(p.id)??0,amount));
    const u=channel(a.node,e.resource),v=channel(b.node,e.resource);
    u.outgoing=add(u.outgoing,amount);v.incoming=add(v.incoming,amount);
    u.outEdges.push(e.id);v.inEdges.push(e.id);arcs.push({edge:e.id,from:u,to:v,amount});
  }
  for(const [id,amount] of portTotals){const capacity=ports.get(id).capacity;if(amount>capacity)issue('PORT_CAPACITY_TOTAL',{port:id,amount,capacity})}
  for(const c of channels.values()){
    const required=add(c.outgoing,c.demand),available=c.source?.amount??0;
    c.usedSupply=c.source?.mustUse?available:Math.min(available,Math.max(0,required-c.incoming));
    const received=add(c.incoming,c.usedSupply);
    c.deficit=Math.max(0,required-received);c.spill=Math.max(0,received-required);
    if(c.deficit)issue('SHORTAGE',{node:c.node,resource:c.resource,amount:c.deficit});
    if(c.spill&&!allowSpill)issue('SURPLUS',{node:c.node,resource:c.resource,amount:c.spill});
    if(c.usedSupply)c.origins.set(c.source.id,c.source);
    if(!allowSplit&&c.outEdges.length>1)issue('SPLIT_FORBIDDEN',{node:c.node,resource:c.resource});
    if(!allowMerge&&c.inEdges.length+(c.usedSupply>0?1:0)>1)issue('MERGE_FORBIDDEN',{node:c.node,resource:c.resource});
  }
  // Production dependency cycles include conversion between resource channels at each active recipe.
  const next=new Map([...channels.keys()].map(k=>[k,[]])),degree=new Map([...channels.keys()].map(k=>[k,0]));
  function dependency(a,b){next.get(a).push(b);degree.set(b,degree.get(b)+1)}
  for(const a of arcs)dependency(a.from.key,a.to.key);
  for(const r of recipes)if((r.runs??1)>0)for(const i of r.inputs)if(i.amount>0)for(const o of r.outputs)if(o.amount>0)dependency(key(r.node,i.resource),key(r.node,o.resource));
  const q=[...degree].filter(([,n])=>n===0).map(([k])=>k);
  for(let i=0;i<q.length;i++)for(const k of next.get(q[i])){const d=degree.get(k)-1;degree.set(k,d);if(d===0)q.push(k)}
  const hasCycle=q.length!==channels.size;
  if(hasCycle&&cyclePolicy==='reject')issue('ACTIVE_CYCLE');
  if(hasCycle&&cyclePolicy==='steady-state'){
    // A recipe dependency is on a cycle iff its output can reach its input.
    // Passive circulation may be allowed; conversion loops need a separate inventory/startup model.
    for(const r of recipes)if((r.runs??1)>0){
      let cyclic=false;
      for(const o of r.outputs)if(o.amount>0){
        const start=key(r.node,o.resource),seen=new Set([start]),todo=[start];
        for(let i=0;i<todo.length;i++)for(const k of next.get(todo[i]))if(!seen.has(k)){seen.add(k);todo.push(k)}
        if(r.inputs.some(i=>i.amount>0&&seen.has(key(r.node,i.resource))))cyclic=true;
      }
      if(cyclic)issue('RECIPE_CYCLE_UNSUPPORTED',{node:r.node});
    }
  }
  // Homogeneous per-resource channels: origins are a conservative set, not per-origin quantities.
  // Recipe outputs start new provenance; a machine is not an unlimited pass-through of its inputs.
  const forward=new Map([...channels.keys()].map(k=>[k,[]]));
  for(const a of arcs)forward.get(a.from.key).push(a.to);
  const queue=[...channels.values()].filter(c=>c.origins.size),queued=new Set(queue.map(c=>c.key));
  for(let i=0;i<queue.length;i++){
    const c=queue[i];queued.delete(c.key);
    for(const dest of forward.get(c.key)){
      let changed=false;for(const [id,o] of c.origins)if(!dest.origins.has(id)){dest.origins.set(id,o);changed=true}
      if(changed&&!queued.has(dest.key)){queued.add(dest.key);queue.push(dest)}
    }
  }
  for(const c of channels.values()){
    const kinds=new Set([...c.origins.values()].map(o=>o.kind));
    for(const [a,b] of forbiddenMix)if(kinds.has(a)&&kinds.has(b)&&(a!==b||[...c.origins.values()].filter(o=>o.kind===a).length>1))issue('SOURCE_MIX_FORBIDDEN',{node:c.node,resource:c.resource,kinds:[a,b]});
  }
  for(const a of arcs)if(!a.from.origins.size)issue('UNGROUNDED_FLOW',{edge:a.edge,resource:a.from.resource});
  const origins=c=>[...c.origins.values()].map(({id,node,resource,kind})=>({id,node,resource,kind}));
  return {ok:issues.length===0,issues,hasCycle,
    channels:[...channels.values()].map(c=>({node:c.node,resource:c.resource,supply:c.source?.amount??0,usedSupply:c.usedSupply,unusedSupply:(c.source?.amount??0)-c.usedSupply,incoming:c.incoming,outgoing:c.outgoing,demand:c.demand,deficit:c.deficit,spill:c.spill,origins:origins(c)})),
    edges:arcs.map(a=>({edge:a.edge,amount:a.amount,resource:a.from.resource,origins:origins(a.from)})),
    ports:[...portTotals].map(([port,amount])=>({port,amount,capacity:ports.get(port).capacity}))};
}
