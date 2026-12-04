import {tokenModel,planStacks,planTokenEvents} from '../core/token-model.js';
import {createTokenEffects} from './token-adapters.js';
function createTokenRenderer(model){
 const NS='http://www.w3.org/2000/svg', colors=['#bb4b43','#397ec1','#378d57','#aa7b17','#9060b8','#157f84'];
 const safeArt=(raw,doc)=>{
  if(typeof raw!=='string'||raw.length>8_000_000)return null;
  if(/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(raw))return raw;
  try{const u=new URL(raw,doc.baseURI);const base=new URL(doc.baseURI);
   if(u.protocol==='blob:'&&u.origin===base.origin)return u.href;
   if(['https:','http:'].includes(u.protocol)&&u.origin===base.origin&&!u.username&&!u.password)return u.href;
  }catch{}return null;
 };
 function mountTokenEngine(root,options={}){
  if(!root?.ownerDocument||!root.appendChild)throw Error('TOKEN_ROOT');
  const doc=root.ownerDocument, defs=model.definitions(options.definitions||[]), entries=new Map(), inventories=new Map();
  const selected=new Set(), numberJobs=new Map();let view=null,dead=false, prefs={motion:true,speed:1,quality:'normal'};
  const fx=createTokenEffects(root,{fx:options.adapters?.fx,resolveDefinition:type=>defs.get(type)});
  const numbers=options.adapters?.numbers;
  const input=options.adapters?.input;
  const motion=()=>prefs.motion&&!doc.hidden&&!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  function stopNumbers(){for(const [n,v] of numberJobs){try{numbers?.set?.(n,v,{tier:'text',image:false});}catch{n.textContent=String(v);}}numberJobs.clear();}
  function stopEffects(){fx.cancel();stopNumbers();}
  const visibility=()=>{if(doc.hidden)stopEffects();};doc.addEventListener?.('visibilitychange',visibility);
  const node=(tag,svg=false)=>svg?doc.createElementNS(NS,tag):doc.createElement(tag);
  const attr=(n,k,v)=>{if(v===null||v===undefined)n.removeAttribute(k);else n.setAttribute(k,String(v));};
  const add=(p,tag,attrs={},svg=false)=>{let n=node(tag,svg);for(const [k,v] of Object.entries(attrs))attr(n,k,v);p.appendChild(n);return n;};
  const ownerColor=i=>i===null?'#888888':colors[i%colors.length];
  function target(t,z){
   const a=options.resolveAnchor?.(t.location,z)||root;
   if(!a||a.ownerDocument!==doc||!a.appendChild||(a!==root&&!root.contains(a)))throw Error('TOKEN_ANCHOR');
   return a;
  }
  const allowed=e=>!dead&&entries.get(e.token.id)===e&&model.canInteract(e.token);
  function intent(e,source){if(allowed(e))requestIntent({kind:'activate',tokenId:e.token.id,source});}
  function requestIntent(intent){
   if(dead||!intent||!['select','activate','drop','cancel'].includes(intent.kind))return false;
   const e=entries.get(intent.tokenId);if(!e||!allowed(e))return false;
   if(intent.kind==='drop'&&(intent.revision!==view?.revision||!intent.target||typeof intent.target!=='object'))return false;
   const clean={kind:intent.kind,tokenId:e.token.id,source:['pointer','keyboard','external'].includes(intent.source)?intent.source:'external'};
   if(intent.kind==='drop'){const t=intent.target;if(typeof t.zoneId==='string'&&view.zones.some(z=>z.id===t.zoneId)&&Number.isSafeInteger(t.slot??0)&&(t.slot??0)>=0)clean.target={zoneId:t.zoneId,slot:t.slot??0};else if(typeof t.boardId==='string'&&t.boardId.length<=160&&((Number.isFinite(t.x)&&Number.isFinite(t.y))||typeof t.anchorId==='string')){clean.target={boardId:t.boardId};if(typeof t.anchorId==='string'&&t.anchorId.length<=160)clean.target.anchorId=t.anchorId;if(Number.isFinite(t.x)&&Number.isFinite(t.y)){clean.target.x=t.x;clean.target.y=t.y;}}else return false;clean.revision=view.revision;}
   options.onIntent?.(clean);return true;
  }
  function make(parent,t){
   const svg=parent.namespaceURI===NS;
   const n=node(svg?'g':'div',svg);attr(n,'class','ba-token');attr(n,'data-token-id',t.id);
   const e={n,svg,token:t,key:null,parent,artCleanup:null};
   e.click=ev=>{if(!allowed(e)||input?.ownsPointer===true&&ev.detail!==0)return;ev.stopPropagation();intent(e,ev.detail===0?'keyboard':'pointer');};
   e.keydown=ev=>{if(!allowed(e)||!['Enter',' '].includes(ev.key)||ev.repeat)return;ev.preventDefault();ev.stopPropagation();intent(e,'keyboard');};
   n.addEventListener('click',e.click);n.addEventListener('keydown',e.keydown);
   parent.appendChild(n);return e;
  }
  function remove(e){e.artCleanup?.();e.n.removeEventListener('click',e.click);e.n.removeEventListener('keydown',e.keydown);e.n.remove();}
  function paint(e,t,z,layout=e.layout){
   const d=t.visibility==='masked'?model.unknown:defs.get(t.type);
   const isSelected=t.visibility==='public'&&(selected.has(t.id)||t.states.includes('selected'));
   const key=JSON.stringify([t,z?.showEmpty,isSelected,layout]);
   e.token=t;if(e.key===key)return;
   e.countNode=null;
   e.key=key;e.artCleanup?.();e.artCleanup=null;
   const n=e.n,svg=e.svg,s=layout.size, interactive=model.canInteract(t), masked=t.visibility==='masked';
   const classes=['ba-token','ba-token--'+d.kind,'ba-token--'+d.material,...t.states.map(x=>'ba-token--'+x)];
   if(isSelected&&!classes.includes('ba-token--selected'))classes.push('ba-token--selected');
   if(masked)classes.push('ba-token--masked');
   if(t.quantity===0)classes.push('ba-token--empty');
   attr(n,'class',classes.join(' '));attr(n,'role',interactive?'button':'img');
   attr(n,'tabindex',interactive?0:null);attr(n,'aria-disabled',interactive?null:'true');
   attr(n,'aria-pressed',interactive?String(isSelected):null);
   const label=masked?'비공개 토큰':d.label+(t.quantity===1?'':' '+t.quantity+'개')+(t.owner===null?'':' · 플레이어 '+(t.owner+1))+(t.states.length?' · '+t.states.join(', '):'');
   attr(n,'aria-label',label);n.replaceChildren();
   const owner=ownerColor(t.owner);
   const W=layout.width,H=layout.height, dx=(W-s)/2,dy=(H-s)/2;
   attr(n,'data-token-layout',layout.mode);
   attr(n,'data-token-pieces',layout.pieces.length);
   if(!svg){n.style.setProperty('--ba-token-width',W+'px');n.style.setProperty('--ba-token-height',H+'px');n.style.setProperty('--ba-token-slot-x',layout.slotBase===undefined?'0px':layout.slotBase*layout.pitch+'px');}
   if(layout.slotBase!==undefined)attr(n,'data-token-slot','true');else attr(n,'data-token-slot',null);
   let url=null;if(!masked&&d.artKey&&t.quantity>0){try{url=safeArt(options.resolveArt?.(d.artKey,t),doc);}catch{}}
   const artClean=[];
   function bindImage(image,fallback){if(!image)return;
    const load=()=>{if(e.key!==key||dead)return;if(svg){attr(image,'visibility','visible');attr(fallback,'visibility','hidden');}else{image.hidden=false;fallback.hidden=true;}};
    const error=()=>{if(e.key!==key||dead)return;image.remove();if(svg)attr(fallback,'visibility','visible');else fallback.hidden=false;};
    image.addEventListener('load',load);image.addEventListener('error',error);
    artClean.push(()=>{image.removeEventListener('load',load);image.removeEventListener('error',error);});
    if(svg)attr(image,'href',url);else{image.src=url;if(image.complete&&image.naturalWidth>0)load();}
   }
   function pieceList(){return layout.pieces.length?layout.pieces:[{x:0,y:0}];}
   if(svg){
    const x=layout.slotBase!==undefined?layout.slotBase*layout.pitch+W/2:(t.location.x??0),y=layout.slotBase!==undefined?H/2:(t.location.y??0);
    attr(n,'transform','translate('+x+' '+y+')');
    add(n,'rect',{x:-W/2,y:-H/2,width:W,height:H,fill:'transparent',class:'ba-token-hit'},true);
    for(const p of pieceList()){
    const pos=add(n,'g',{transform:'translate('+(p.x-dx)+' '+(p.y-dy)+')',class:'ba-token-piece','pointer-events':'none'},true);
    const visual=add(pos,'g',{transform:'rotate('+(t.rotation+d.rotation)+')',class:'ba-token-visual','pointer-events':'none'},true);
    const f=add(visual,'g',{class:'ba-token-fallback'},true);
    const common={fill:d.fallback.color,stroke:'#222222','stroke-width':1};
    if(d.fallback.shape==='square')add(f,'rect',{x:-s*.43,y:-s*.43,width:s*.86,height:s*.86,rx:s*.1,...common},true);
    else if(d.fallback.shape==='hex')add(f,'polygon',{points:Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*s*.46,Math.sin(i*Math.PI/3)*s*.46].join(',')).join(' '),...common},true);
    else if(d.fallback.shape==='pawn'){add(f,'circle',{cx:0,cy:-s*.22,r:s*.16,...common},true);add(f,'path',{d:'M '+(-s*.14)+' '+(-s*.04)+' L '+(s*.14)+' '+(-s*.04)+' L '+(s*.36)+' '+(s*.4)+' H '+(-s*.36)+' Z',...common},true);}
    else add(f,'circle',{r:s*.44,...common},true);
    add(f,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central','font-size':s*.36,fill:'#ffffff'},true).textContent=d.fallback.glyph;
    const image=url?add(visual,'image',{x:-s/2,y:-s/2,width:s,height:s,preserveAspectRatio:'xMidYMid meet',visibility:'hidden'},true):null;bindImage(image,f);
    }
    if(t.owner!==null){add(n,'ellipse',{cx:0,cy:H/2-3,rx:s*.39,ry:s*.09,fill:owner,stroke:'#ffffff','stroke-width':1,class:'ba-token-overlay','pointer-events':'none'},true);add(n,'text',{x:0,y:H/2,fill:'#ffffff','text-anchor':'middle','font-size':Math.max(8,s*.2),'pointer-events':'none'},true).textContent=String(t.owner+1);}
    if(isSelected||t.states.includes('active')||t.states.includes('target'))add(n,'rect',{x:-W/2,y:-H/2,width:W,height:H,rx:5,fill:'none',stroke:isSelected?'#56b8ff':'#e2bc57','stroke-width':2,class:'ba-token-overlay','pointer-events':'none'},true);
    if(t.quantity!==null&&t.quantity!==1)add(n,'text',{x:W/2-2,y:-H/2+12,'text-anchor':'end',fill:'#ffffff',stroke:'#262626','stroke-width':3,'paint-order':'stroke','font-size':s*.3,'pointer-events':'none'},true).textContent=String(t.quantity);
    if(t.states.includes('injured')||t.states.includes('locked')||t.states.includes('disabled')||t.states.includes('exhausted'))add(n,'text',{x:W/2-2,y:H/2-2,'text-anchor':'end',fill:'#ffffff',stroke:'#333','stroke-width':3,'paint-order':'stroke','font-size':s*.3,'pointer-events':'none'},true).textContent=t.states.includes('injured')?'+':t.states.includes('locked')?'🔒':t.states.includes('exhausted')?'–':'×';
    add(n,'title',{},true).textContent=label;
   }else{
    n.style.setProperty('--ba-token-size',s+'px');n.style.setProperty('--ba-token-owner',owner);
    n.style.setProperty('--ba-token-angle',(t.rotation+d.rotation)+'deg');
    for(const p of pieceList()){
    const pos=add(n,'span',{class:'ba-token-piece','aria-hidden':'true'});pos.style.setProperty('--ba-token-piece-x',p.x+'px');pos.style.setProperty('--ba-token-piece-y',p.y+'px');
    const visual=add(pos,'span',{class:'ba-token-visual','aria-hidden':'true'});
    const fallback=add(visual,'span',{class:'ba-token-fallback ba-token-shape--'+d.fallback.shape});
    fallback.style.setProperty('--ba-token-color',d.fallback.color);fallback.textContent=d.fallback.glyph;
    const image=url?add(visual,'img',{class:'ba-token-image',alt:'',hidden:'',draggable:'false'}):null;bindImage(image,fallback);
    }
    if(t.owner!==null)add(n,'span',{class:'ba-token-owner','aria-hidden':'true'}).textContent=String(t.owner+1);
    if(t.quantity!==null&&t.quantity!==1){const badge=add(n,'span',{class:'ba-token-count','aria-hidden':'true'});const value=add(badge,'span',{});value.textContent=String(t.quantity);e.countNode=value;try{numbers?.set?.(value,t.quantity,{tier:'text',image:false});}catch{value.textContent=String(t.quantity);}}
    if(t.states.includes('injured')||t.states.includes('locked')||t.states.includes('disabled')||t.states.includes('exhausted'))add(n,'span',{class:'ba-token-state','aria-hidden':'true'}).textContent=t.states.includes('injured')?'+':t.states.includes('locked')?'🔒':t.states.includes('exhausted')?'–':'×';
   }
   e.artCleanup=()=>{for(const fn of artClean)fn();};
  }
  function setView(raw,opts={}){
   if(dead)return {applied:false,reason:'destroyed'};
   let next, plan, stacks, inventoryPlan;
   try{
    next=model.normalize(raw,defs);
    if(view&&next.revision<=view.revision)return {applied:false,reason:'stale'};
    const zones=new Map(next.zones.map(z=>[z.id,z]));
    stacks=planStacks(next,defs);
    inventoryPlan=new Map();
    for(const z of next.zones)if(z.layout==='slots'){
     const synthetic={location:{zoneId:z.id,slot:0}};
     inventoryPlan.set(z.id,{z,inv:stacks.slots.get(z.id),parent:target(synthetic,z)});
    }
    plan=next.tokens.filter(t=>stacks.plans.has(t.id)).map(t=>({t,z:zones.get(t.location.zoneId),layout:stacks.plans.get(t.id),parent:inventoryPlan.get(t.location.zoneId)?.parent||target(t,zones.get(t.location.zoneId))}));
   }catch{options.onDiagnostic?.('INVALID_TOKEN_VIEW');return {applied:false,reason:'invalid'};}
   const previous=view, animate=opts.animate!==false&&motion()&&previous&&next.revision===previous.revision+1;
   const effects=animate?planTokenEvents(previous,next,opts.events):[];
   const before=new Map();for(const ev of effects)if(ev.fromId)before.set(ev.fromId,entries.get(ev.fromId)?.n.getBoundingClientRect?.());
   stopEffects();try{input?.cancel?.();}catch{}
   const keys=new Set(plan.map(p=>p.t.id));
   for(const [id,rec] of inventories)if(!inventoryPlan.has(id)){rec.layer.remove();inventories.delete(id);}
   for(const [id,p] of inventoryPlan){
    const {parent,inv}=p,svg=parent.namespaceURI===NS;
    let rec=inventories.get(id);
    if(rec&&rec.svg!==svg){rec.layer.remove();inventories.delete(id);rec=null;}
    if(!rec){
     const layer=add(parent,svg?'g':'div',{class:'ba-token-inventory','data-token-zone':id},svg);
     const base=add(layer,svg?'g':'div',{class:'ba-token-inventory-base','aria-hidden':'true'},svg);
     rec={layer,base,svg,key:null};inventories.set(id,rec);
    }else if(rec.layer.parentNode!==parent)parent.appendChild(rec.layer);
    const key=JSON.stringify([inv.cap,inv.display,inv.groups,inv.masked,inv.overflow,inv.compressed,inv.conflict,[...inv.occupied]]);
    if(rec.key!==key){
     rec.key=key;rec.base.replaceChildren();
     const width=Math.max(48,(inv.display+inv.groups)*48);
     if(!svg){rec.layer.style.setProperty('--ba-inventory-width',width+'px');rec.layer.style.setProperty('--ba-inventory-height','72px');}
     for(let i=0;i<inv.display;i++){
      const cell=add(rec.base,svg?'rect':'span',svg?{x:i*48+2,y:2,width:44,height:44,rx:5,fill:'none',stroke:'#888','stroke-dasharray':'3 2',class:'ba-token-slot','fill-opacity':inv.occupied.has(i)?.18:0,fill:inv.occupied.has(i)?'#888':'none'}:{class:'ba-token-slot'+(inv.occupied.has(i)?' ba-token-slot--occupied':'')},svg);
      if(!svg)cell.style.setProperty('--ba-token-slot-x',i*48+'px');
     }
     const info=add(rec.base,svg?'text':'span',svg?{x:0,y:64,fill:'currentColor','font-size':11,class:'ba-token-capacity'}:{class:'ba-token-capacity'},svg);
     info.textContent='용량 '+inv.cap+(inv.cap>inv.display?' · '+inv.display+'칸 표시':'')+(!inv.masked&&inv.overflow?' · 초과/충돌 '+inv.overflow:'')+(!inv.masked&&inv.compressed?' · 축약 '+inv.compressed:'');
     if(inv.conflict&&!inv.masked)options.onDiagnostic?.('TOKEN_SLOT_CONFLICT');
    }
    p.layer=rec.layer;
   }
   for(const p of plan)if(inventoryPlan.has(p.t.location.zoneId))p.parent=inventoryPlan.get(p.t.location.zoneId).layer;
   for(const [id,e] of entries){if(!keys.has(id)){remove(e);entries.delete(id);selected.delete(id);}}
   for(const p of plan){
    const {t,z,parent,layout}=p;if(!model.canInteract(t))selected.delete(t.id);
    let e=entries.get(t.id);
    if(e&&e.svg!==(parent.namespaceURI===NS)){remove(e);entries.delete(t.id);e=null;}
    if(!e){e=make(parent,t);entries.set(t.id,e);}
    else if(e.parent!==parent){parent.appendChild(e.n);e.parent=parent;}
    e.zone=z;e.layout=layout;paint(e,t,z,layout);
   }
   // Reorder only owned nodes, preserving the game's unrelated siblings.
   const byParent=new Map();for(const p of plan){const e=entries.get(p.t.id);if(!byParent.has(p.parent))byParent.set(p.parent,[]);byParent.get(p.parent).push(e.n);}
   for(const [p,desired] of byParent){const owned=new Set(desired),actual=Array.from(p.children).filter(n=>owned.has(n));if(actual.some((n,i)=>n!==desired[i]))for(const n of desired)p.appendChild(n);}
   view=next;
   if(animate){
    const after=new Map();for(const ev of effects)if(ev.toId)after.set(ev.toId,entries.get(ev.toId)?.n.getBoundingClientRect?.());
    try{fx.play(effects,before,after,prefs);}catch{fx.cancel();}
    if(typeof numbers?.count==='function'){
     const old=new Map(previous.tokens.map(t=>[t.id,t]));
     for(const e of entries.values()){
      const a=old.get(e.token.id),b=e.token,node=e.countNode;
      if(numberJobs.size>=24)break;
      if(!node||a?.visibility!=='public'||b.visibility!=='public'||a.type!==b.type||a.quantity===b.quantity)continue;
      try{numbers.set?.(node,a.quantity,{tier:'text',image:false});numberJobs.set(node,b.quantity);Promise.resolve(numbers.count(node,b.quantity,{from:a.quantity,duration:240/prefs.speed,tier:'text',image:false})).catch(()=>{if(numberJobs.has(node)){try{numbers.set?.(node,b.quantity,{tier:'text',image:false});}catch{node.textContent=String(b.quantity);}}}).then(()=>{numberJobs.delete(node);});}catch{numberJobs.delete(node);node.textContent=String(b.quantity);}
     }
    }
   }
   return {applied:true,revision:next.revision};
  }
  function setSelection(ids=[]){if(dead)return;stopNumbers();selected.clear();for(const id of ids){const e=entries.get(id);if(e&&model.canInteract(e.token))selected.add(id);}for(const e of entries.values())paint(e,e.token,e.zone);}
  function cancel(){if(dead)return;stopEffects();try{input?.cancel?.();}catch{}setSelection([]);}
  function destroy(){if(dead)return;cancel();dead=true;fx.dispose();doc.removeEventListener?.('visibilitychange',visibility);try{detachInput?.();}catch{}for(const e of entries.values())remove(e);entries.clear();for(const rec of inventories.values())rec.layer.remove();inventories.clear();selected.clear();view=null;}
  const api=Object.freeze({setView,setSelection,cancel,destroy,requestIntent,getRevision:()=>view?.revision??null,getAnchorRect(id){const e=entries.get(id);return e?.token.visibility==='public'?e.n.getBoundingClientRect?.()??null:null;},getInteractionTarget(id){const e=entries.get(id);return e&&allowed(e)?e.n:null;},stats:()=>({...fx.stats(),numberJobs:numberJobs.size}),setPreferences(p={}){if(!dead){prefs={motion:typeof p.motion==='boolean'?p.motion:prefs.motion,speed:Number.isFinite(p.speed)?Math.max(.5,Math.min(2,p.speed)):prefs.speed,quality:['normal','low'].includes(p.quality)?p.quality:prefs.quality};if(!motion())stopEffects();}return {...prefs};}});
  let detachInput=null;try{detachInput=input?.attach?.({root,requestIntent,getRevision:api.getRevision,getInteractionTarget:api.getInteractionTarget,getAnchorRect:api.getAnchorRect});}catch{}
  return api;
 }
 return {mountTokenEngine,safeArt};
}
export const {mountTokenEngine,safeArt}=createTokenRenderer(tokenModel);
