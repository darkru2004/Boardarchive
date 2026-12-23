/* NETWORK ENGINE v0.2: bounded physical routing, no DOM. */
export function createGridRouting({kind='square4',width,height,cells,namespace=kind,diagonalCrossing='block',cornerCut=false}={}){
  const directions={square4:[[1,0],[0,1],[-1,0],[0,-1]],square8:[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],hex:[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]}[kind];
  if(!directions||!['allow','block'].includes(diagonalCrossing)||typeof namespace!=='string')throw Error('INVALID_GRID');
  const key=(x,y)=>{if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))throw Error('INVALID_CELL');return `${x},${y}`};
  const coords=new Map();
  if(cells===undefined){if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>100000)throw Error('INVALID_BOUNDS');cells=[];for(let y=0;y<height;y++)for(let x=0;x<width;x++)cells.push([x,y])}
  for(const [x,y] of cells){const k=key(x,y);if(coords.has(k))throw Error('DUPLICATE_CELL');coords.set(k,[x,y])}
  const slot=(...a)=>JSON.stringify([namespace,...a]);
  function neighbors(from){if(!coords.has(from))return [];const [x,y]=coords.get(from);const list=[];for(let d=0;d<directions.length;d++){const [dx,dy]=directions[d],to=key(x+dx,y+dy);if(!coords.has(to))continue;const diagonal=kind==='square8'&&dx!==0&&dy!==0;const via=diagonal&&!cornerCut?[key(x+dx,y),key(x,y+dy)]:[];if(via.some(k=>!coords.has(k)))continue;const sides=[from,to].sort();const slots=[slot('side',...sides)];if(diagonal&&diagonalCrossing==='block')slots.push(slot('diagonal-crossing',Math.min(x,x+dx),Math.min(y,y+dy)));list.push({id:slot('step',...sides),from,to,direction:d,entryDirection:(d+directions.length/2)%directions.length,slots,via,cost:diagonal?Math.SQRT2:1})}return list}
  return {kind,namespace,key,has:k=>coords.has(k),position:k=>coords.has(k)?coords.get(k).slice():null,neighbors,cellSlot:k=>slot('cell',k),sharedSlots:kind==='square8'&&diagonalCrossing==='block'};
}

export function createFreeRouting({nodes,links,namespace='free'}){
  const positions=new Map(),adj=new Map(),ids=new Set();const slot=(...a)=>JSON.stringify([namespace,...a]);
  for(const n of nodes){if(typeof n.id!=='string'||!n.id||positions.has(n.id)||!Number.isFinite(n.x)||!Number.isFinite(n.y))throw Error('INVALID_NODE');positions.set(n.id,[n.x,n.y]);adj.set(n.id,[])}
  for(const l of links){if(typeof l.id!=='string'||!l.id||ids.has(l.id)||!adj.has(l.from)||!adj.has(l.to)||l.from===l.to)throw Error('INVALID_LINK');ids.add(l.id);const cost=l.cost??Math.hypot(positions.get(l.from)[0]-positions.get(l.to)[0],positions.get(l.from)[1]-positions.get(l.to)[1]);if(!Number.isFinite(cost)||cost<0)throw Error('INVALID_COST');const slots=[slot('link',l.id)];if(l.conflicts!==undefined){if(!Array.isArray(l.conflicts)||l.conflicts.some(x=>typeof x!=='string'||!x))throw Error('INVALID_CONFLICT');for(const c of new Set(l.conflicts))slots.push(slot('conflict',c))}
    adj.get(l.from).push({id:l.id,from:l.from,to:l.to,cost,slots,via:[],direction:l.id,entryDirection:l.id});if(!l.directed)adj.get(l.to).push({id:l.id,from:l.to,to:l.from,cost,slots,via:[],direction:l.id,entryDirection:l.id})}
  return {kind:'free',namespace,has:k=>positions.has(k),position:k=>positions.has(k)?positions.get(k).slice():null,neighbors:k=>(adj.get(k)??[]).map(s=>({...s,slots:s.slots.slice(),via:[]})),cellSlot:k=>slot('cell',k),sharedSlots:links.some(l=>l.conflicts?.length)};
}

export function createRouter(adapter){
  function settings(o={}){const s={...o,occupied:new Set(o.occupied??[]),blocked:new Set(o.blocked??[]),maxExpanded:o.maxExpanded??20000,maxCost:o.maxCost??Infinity,reserveInterior:o.reserveInterior??false};if(!Number.isSafeInteger(s.maxExpanded)||s.maxExpanded<1||typeof s.maxCost!=='number'||Number.isNaN(s.maxCost)||s.maxCost<0)throw Error('INVALID_LIMIT');return s}
  function stepInfo(step,prev,start,goal,s,used){
    if(s.blocked.has(step.to)||step.via.some(k=>s.blocked.has(k)))return null;
    if(step.from===start&&s.startDirection!==undefined&&step.direction!==s.startDirection)return null;
    if(step.to===goal&&s.endDirection!==undefined&&step.entryDirection!==s.endDirection)return null;
    if(s.transition&&!s.transition(prev,step))return null;
    const slots=step.slots.slice();
    if(s.reserveInterior&&step.to!==goal)slots.push(adapter.cellSlot(step.to));
    if(slots.some(k=>s.occupied.has(k)||used.has(k)))return null;
    const cost=s.weight?s.weight(step,prev):step.cost;
    if(!Number.isFinite(cost)||cost<0)throw Error('INVALID_WEIGHT');
    return {slots,cost};
  }
  function validate(start,goal,steps,options={}){
    const s=settings(options);if(!adapter.has(start)||!adapter.has(goal)||s.blocked.has(start)||s.blocked.has(goal))return {ok:false,reason:'INVALID_ENDPOINT'};
    if(!Array.isArray(steps))return {ok:false,reason:'INVALID_ROUTE'};
    let at=start,prev=null,cost=0;const used=new Set(),seen=new Set([start]),canonical=[];
    for(const input of steps){if(!input||seen.has(input.to)||at===goal)return {ok:false,reason:'INVALID_ROUTE'};const step=adapter.neighbors(at).find(e=>e.id===input.id&&e.to===input.to&&input.from===at);if(!step)return {ok:false,reason:'INVALID_STEP'};const info=stepInfo(step,prev,start,goal,s,used);if(!info)return {ok:false,reason:'BLOCKED_STEP'};cost+=info.cost;if(cost>s.maxCost)return {ok:false,reason:'COST_LIMIT'};for(const k of info.slots)used.add(k);canonical.push(step);seen.add(step.to);at=step.to;prev=step}
    if(at!==goal||(steps.length===0&&(s.startDirection!==undefined||s.endDirection!==undefined)))return {ok:false,reason:'INCOMPLETE_ROUTE'};
    return {ok:true,cost,steps:canonical,cells:[start,...canonical.map(e=>e.to)],slots:[...used]};
  }
  function search(start,goal,options={},relaxed=false){
    const s=settings(options);if(!adapter.has(start)||!adapter.has(goal)||s.blocked.has(start)||s.blocked.has(goal))return {status:'invalid-endpoint',expanded:0};
    if(start===goal){const v=validate(start,goal,[],options);return v.ok?{status:'found',expanded:0,...v}:{status:'unreachable',expanded:0}}
    const exact=!!(s.transition||s.weight||(!relaxed&&adapter.sharedSlots));
    // Full simple-path state for path-dependent rules, bounded by maxExpanded.
    const stateKey=n=>exact?JSON.stringify([n.at,n.prev?.id,[...n.seen].sort(),[...n.used].sort()]):n.at;
    const heap=[];let serial=0,expanded=0;const less=(a,b)=>a.cost<b.cost||(a.cost===b.cost&&a.serial<b.serial);
    function push(n){n.serial=serial++;let i=heap.length;heap.push(n);while(i){let p=(i-1)>>1;if(!less(heap[i],heap[p]))break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p}}
    function pop(){const a=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&less(heap[c+1],heap[c]))c++;if(!less(heap[c],heap[i]))break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return a}
    const root={at:start,cost:0,prev:null,seen:new Set([start]),used:new Set(),parent:null};const best=new Map([[stateKey(root),0]]);push(root);
    while(heap.length){const n=pop();if(n.cost!==best.get(stateKey(n)))continue;if(n.at===goal){const steps=[];for(let p=n;p.prev;p=p.parent)steps.push(p.prev);steps.reverse();const v=validate(start,goal,steps,options);if(!v.ok){if(relaxed)return {status:'retry-exact',expanded};throw Error('SEARCH_VALIDATION_MISMATCH')}return {status:'found',expanded,...v}}
      if(expanded>=s.maxExpanded)return {status:'limit',expanded};expanded++;
      for(const step of adapter.neighbors(n.at)){if(n.seen.has(step.to))continue;const info=stepInfo(step,n.prev,start,goal,s,relaxed?new Set():n.used);if(!info)continue;const cost=n.cost+info.cost;if(cost>s.maxCost)continue;const q={at:step.to,cost,prev:step,seen:new Set([...n.seen,step.to]),used:new Set([...n.used,...info.slots]),parent:n};const k=stateKey(q);if(cost>=(best.get(k)??Infinity))continue;best.set(k,cost);push(q)}
    }return {status:'unreachable',expanded};
  }
  function find(start,goal,options={}){
    if(!adapter.sharedSlots||options.transition||options.weight)return search(start,goal,options);
    // First solve the cheaper relaxed graph; a valid result is also globally optimal.
    // If the path internally reuses a conflict slot, retry with exact path state.
    const first=search(start,goal,options,true);
    if(first.status!=='retry-exact')return first;
    const left=settings(options).maxExpanded-first.expanded;
    if(left<1)return {status:'limit',expanded:first.expanded};
    const second=search(start,goal,{...options,maxExpanded:left});
    return {...second,expanded:first.expanded+second.expanded};
  }
  return {find,validate};
}
