// Numeric presentation motion. No authoritative game state, no blocking timers.
export const MOTION_LIMITS=Object.freeze({counters:24,popups:6,frameMs:50});
const clamp=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER;
export function sampleCount(from,to,t,precision=0){
 if(t<=0)return from;if(t>=1)return to;
 const eased=1-Math.pow(1-t,3),scale=10**Math.floor(clamp(precision,0,6,0));
 const x=from*(1-eased)+to*eased;
 return Math.max(Math.min(from,to),Math.min(Math.max(from,to),Math.round(x*scale)/scale));
}
export function createNumberMotion(kit,{root,document:doc=globalThis.document,enabled=()=>true,speed=()=>1,request=globalThis.requestAnimationFrame?.bind(globalThis),cancel=globalThis.cancelAnimationFrame?.bind(globalThis),now=()=>globalThis.performance.now()}={}){
 const jobs=new Map(),values=new WeakMap(),popups=new Set(),bindings=new Map(),seen=new Map();
 let frame=null,dead=false,lastTick=-Infinity;
 const active=()=>!dead&&!!request&&enabled()&&!doc?.hidden;
 const duration=(ms,def=480)=>clamp(ms,0,3000,def)/clamp(speed(),.5,2,1);
 const optionsOf=o=>({tier:o.tier||'hero',size:o.size,color:o.color,precision:o.precision,image:false,minDigits:o.minDigits,...(o.semanticRole?{semanticRole:o.semanticRole}:{})});
 function paint(node,value,o){if(o.writer){if(!o.writer(value))return false;}else kit.update(node,value,optionsOf(o));values.set(node,value);return true;}
 function stopFrame(){if(frame!==null){cancel?.(frame);frame=null;}}
 function ensureFrame(){if(frame===null&&jobs.size&&!dead)frame=request(tick);}
 function finish(node,j,completed,paintFinal=false){
   if(jobs.get(node)!==j)return;
   jobs.delete(node);
   if(paintFinal)paint(node,j.targets.at(-1),j.options);
   j.resolve({completed,value:values.get(node)});
   if(!jobs.size)stopFrame();
 }
 function tick(t){
   frame=null;
   if(dead)return;
   if(!active()){for(const [n,j] of jobs)finish(n,j,true,true);return;}
   // At most 20 numeric DOM updates/sec; always commit a completed final value.
   const due=t-lastTick>=MOTION_LIMITS.frameMs;
   if(due)lastTick=t;
   for(const [n,j] of jobs){
     if(n.isConnected===false||j.options.valid&&!j.options.valid()){finish(n,j,false);continue;}
     const elapsed=Math.max(0,t-j.start),end=j.ms*j.targets.length;
     if(elapsed>=end){finish(n,j,true,true);continue;}
     if(!due)continue;
     const index=Math.min(j.targets.length-1,Math.floor(elapsed/j.ms));
     const from=index===0?j.from:j.targets[index-1],to=j.targets[index];
     const v=sampleCount(from,to,(elapsed-index*j.ms)/j.ms,j.options.precision);
     if(values.get(n)!==v&&!paint(n,v,j.options))finish(n,j,false);
   }
   ensureFrame();
 }
 function run(node,targets,o={}){
   const final=targets.at(-1);
   const previous=jobs.get(node);
   if(previous)finish(node,previous,false);
   if(dead)return Promise.resolve({completed:false,value:values.get(node)});
   const from=o.forceFrom?o.from:values.has(node)?values.get(node):o.from;
   const ms=Math.min(duration(o.duration,480),6000/Math.max(1,targets.length));
   const safe=targets.length>0&&targets.length<=32&&targets.every(numeric)&&numeric(from);
   if(!safe||!active()||!ms||node.isConnected===false||jobs.size>=MOTION_LIMITS.counters||targets.every(v=>v===from)){
     paint(node,final,o);return Promise.resolve({completed:true,value:final});
   }
   paint(node,from,o);
   return new Promise(resolve=>{
     jobs.set(node,{from,targets,options:{...o},ms,start:now(),resolve});ensureFrame();
   });
 }
 function set(node,value,o={}){
   if(dead)return node;
   const j=jobs.get(node);if(j)finish(node,j,false);
   paint(node,value,o);return node;
 }
 function count(node,to,o={}){return run(node,[to],o);}
 function settle(node,valuesOrDeltas,o={}){
   // Absolute running totals by default; optional deltas start from explicit from or displayed value.
   if(!Array.isArray(valuesOrDeltas)||!valuesOrDeltas.length||dead)return Promise.resolve({completed:false,value:values.get(node)});
   let list=valuesOrDeltas.slice();
   if(o.deltas){let sum=o.from??values.get(node)??0;if(!numeric(sum)||!list.every(numeric))return Promise.resolve({completed:false,value:values.get(node)});list=list.map(v=>sum+=v);o={...o,from:o.from??values.get(node)??0};}
   if(!list.every(numeric))return Promise.resolve({completed:false,value:values.get(node)});
   return run(node,list,{...o,duration:o.duration??300});
 }
 function removePopup(p){
   if(!popups.delete(p))return;
   try{p.animation?.cancel();}catch{}
   p.el.remove();
 }
 function popup(anchor,delta,o={}){
   if(!active()||!numeric(delta)||delta===0||!anchor||anchor.isConnected===false||!doc?.body)return null;
   const raw=anchor.getBoundingClientRect?.()??anchor,r={left:raw.left??raw.x,top:raw.top??raw.y,width:raw.width??raw.w,height:raw.height??raw.h};
   if(![r.left,r.top,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)return null;
   if(o.eventId!=null){const key=JSON.stringify([String(o.eventId),String(o.subject??''),delta]);let targets=seen.get(key);if(!targets){targets=new Set();seen.set(key,targets);if(seen.size>256)seen.delete(seen.keys().next().value);}const target=o.subject!=null?String(o.subject):anchor;if(targets.has(target))return null;targets.add(target);}
   if(popups.size>=MOTION_LIMITS.popups)removePopup(popups.values().next().value);
   const el=doc.createElement('span'),negative=delta<0,kind=o.kind||'score';
   const text=typeof o.numericText==='string'&&/^[×]?[+−-]?\d+(?:\.\d+)?$/.test(o.numericText)?o.numericText:(o.glyphPrefix==='×'?'×':'')+(delta>0&&o.signed!==false?'+':'')+(Number.isInteger(o.precision)?delta.toFixed(clamp(o.precision,0,6,0)):String(delta));
   const color=o.color||(negative?'#ff8175':kind==='health'?'#8ce3ab':'#ffdc83');
   // Semantic color uses text; neutral themed atlas is opt-in.
   const art=o.art!==false;
   const child=kit.render(text,{tier:art?'hero':'standard',size:clamp(o.size,16,72,30),color:art?undefined:color,image:art,effect:true,semanticRole:'delta'});
   if(typeof o.prefix==='string'&&o.prefix)el.append(doc.createTextNode(o.prefix));el.append(child);if(typeof o.suffix==='string'&&o.suffix)el.append(doc.createTextNode(o.suffix));el.setAttribute('aria-hidden','true');
   if(art&&typeof kit.ready==='function')Promise.resolve(kit.ready()).then(ok=>{if(ok&&!dead&&el.isConnected&&popups.has(p))kit.update(child,text,{tier:'hero',size:clamp(o.size,16,72,30),image:true,effect:true,semanticRole:'delta'});}).catch(()=>{});
   Object.assign(el.style,{position:'fixed',left:(r.left+r.width/2)+'px',top:(r.top+r.height/2+clamp(o.offsetY,-100,100,0))+'px',pointerEvents:'none',zIndex:'11000',whiteSpace:'nowrap',fontSize:clamp(o.size,16,72,30)+'px',fontWeight:'bold',textShadow:'0 1px 3px #000,0 0 2px #000',willChange:'transform,opacity',transform:'translate(-50%,-50%)',color});
   // Root-independent overlay for Shadow DOM/overflow containers. No pointer interception.
   (doc.fullscreenElement||doc.body).append(el);
   const p={el,animation:null};popups.add(p);
   try{
     if(typeof el.animate!=='function'){removePopup(p);return null;}
     const shift=negative?5:0,large=Math.abs(delta)>=(o.largeThreshold??20),dy=clamp(o.dy,-140,-12,-55);
     p.animation=el.animate([
       {transform:'translate(-50%,-50%) scale(.85)',opacity:0,offset:0},
       {transform:'translate(calc(-50% + '+shift+'px),calc(-50% - 14px)) scale('+(large?1.25:1.05)+')',opacity:1,offset:.18},
       {transform:'translate(calc(-50% - '+shift+'px),calc(-50% - 30px)) scale(1)',opacity:1,offset:.65},
       {transform:'translate(-50%,calc(-50% + '+dy+'px)) scale(1)',opacity:0,offset:1}
     ],{duration:duration(o.popupDuration,760),easing:'ease-out'});
     Promise.resolve(p.animation.finished).then(()=>removePopup(p),()=>removePopup(p));
   }catch{removePopup(p);return null;}
   return el;
 }
 // A legacy FX float is routed here only if it is one unambiguous number.
 function float(anchor,text,o={}){
   const m=String(text).trim().match(/^([×]?[+−-]?\d+(?:\.\d+)?)(!?|\s+COMBO)$/i);
   if(!m)return null;
   const delta=Number(m[1].replace('×','').replace('−','-'));if(!numeric(delta)||delta===0)return null;
   const el=popup(anchor,delta,{...o,numericText:m[1],suffix:m[2],popupDuration:o.popupDuration??o.dur});
   if(!el)return Promise.resolve();
   const p=[...popups].find(x=>x.el===el);
   return Promise.resolve(p?.animation?.finished).catch(()=>{});
 }
 // Keep existing label/DOM ownership; animate an exact numeric text node only.
 function countText(el,to,o={}){
   if(dead||!numeric(to)||!el?.isConnected)return Promise.resolve({completed:false});
   const walk=doc.createTreeWalker?.(el,globalThis.NodeFilter?.SHOW_TEXT??4);if(!walk)return Promise.resolve({completed:false});
   const candidates=[];while(walk.nextNode()){const n=walk.currentNode,m=String(n.data).match(/^\s*([+−-]?\d+(?:\.\d+)?)\s*$/);if(m)candidates.push([n,m]);}
   if(candidates.length!==1)return Promise.resolve({completed:false});
   const [n,m]=candidates[0],prior=jobs.get(n);let expected=n.data;
   const initial=Number(m[1].replace('−','-')),from=prior&&prior.options.valid?.()?values.get(n):numeric(o.from)?o.from:initial;
   const pre=expected.slice(0,expected.indexOf(m[1])),post=expected.slice(expected.indexOf(m[1])+m[1].length);
   const valid=()=>n.isConnected!==false&&n.data===expected;
   const writer=v=>{if(!valid())return false;expected=pre+v+post;n.data=expected;return true;};
   return run(n,[to],{...o,from,forceFrom:true,writer,valid});
 }
 function change(node,to,o={}){
   const previous=jobs.get(node);
   const from=Number.isFinite(o.from)?o.from:previous?.targets.at(-1)??values.get(node);
   if(numeric(from)&&numeric(to)&&o.popup!==false)popup(o.anchor||node,to-from,o);
   return count(node,to,o);
 }
 function bind(parent,key,value,o={}){
   if(dead||!parent)return null;
   let rec=bindings.get(key),opts={...o};
   if(!rec){
     if(bindings.size>=128){const [oldKey,old]=bindings.entries().next().value;const job=jobs.get(old.node);if(job)finish(old.node,job,false);bindings.delete(oldKey);}
     rec={node:kit.render(value,optionsOf(opts)),target:value,options:opts};bindings.set(key,rec);set(rec.node,value,opts);
   }
   if(rec.node.parentNode!==parent){parent.replaceChildren();if(o.prefix)parent.append(doc.createTextNode(o.prefix));parent.append(rec.node);if(o.suffix)parent.append(doc.createTextNode(o.suffix));}
   const changed=rec.target!==value;const previous=rec.target;rec.target=value;rec.options=opts;
   if(changed){if(o.animate===false)set(rec.node,value,opts);else void change(rec.node,value,{...opts,from:previous,popup:o.popup===true,anchor:parent});}
   else if(!jobs.has(rec.node))paint(rec.node,value,opts);
   return rec.node;
 }
 // Only game-declared numeric slots, within the game-selected render subtree.
 // No generic DOM parsing or MutationObserver; preserve labels and card artwork.
 const slotNodes=new WeakMap();
 function paintSlots(scope){
   if(dead||!scope?.querySelectorAll)return;
   for(const slot of scope.querySelectorAll('[data-ba-major][data-ba-value]')){
     const role=slot.dataset.baMajor,value=Number(slot.dataset.baValue);
     if(!['score-total','score-round','score-final','health','attack','defense','resource'].includes(role)||!slot.dataset.baValue.trim()||!Number.isFinite(value))continue;
     const opts={tier:'hero',semanticRole:role,minDigits:Number(slot.dataset.baDigits)||0,size:Number(slot.dataset.baSize)||undefined};
     let node=slotNodes.get(slot);
     if(!node||node.parentNode!==slot){node=kit.render(value,opts);slotNodes.set(slot,node);slot.replaceChildren(node)}
     else kit.update(node,value,opts);
   }
 }
 function flush(){for(const [n,j] of jobs)finish(n,j,true,true);for(const p of [...popups])removePopup(p);}
 function visibility(){if(doc?.hidden)flush();}
 doc?.addEventListener?.('visibilitychange',visibility);
 function dispose(){if(dead)return;dead=true;stopFrame();for(const [n,j] of jobs)finish(n,j,false);for(const p of [...popups])removePopup(p);doc?.removeEventListener?.('visibilitychange',visibility);bindings.clear();seen.clear();}
 return Object.freeze({set,count,countText,change,popup,float,settle,bind,paintSlots,flush,dispose,stats:()=>({counters:jobs.size,popups:popups.size}),value:node=>values.get(node)});
}
