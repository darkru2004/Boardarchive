import {tokenModel,planStacks,planTokenEvents} from '../core/token-model.js';
import {createTokenEffects} from './token-adapters.js';
export function tintFilter(hex){
 if(typeof hex!=='string'||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex))return 'none';
 let h=hex.slice(1,7);if(h.length===3)h=[...h].map(x=>x+x).join('');
 const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 let hue=0;if(d){hue=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;hue=(hue*60+360)%360;}
 const sat=d?d/(1-Math.abs(2*l-1)):0,light=Math.max(.35,Math.min(1.35,.45+l*.9));
 if(sat<.035)return 'grayscale(1) brightness('+light.toFixed(3)+')';
 // Approximate HSL tint using portable CSS filters. Preserve source luminance and alpha.
 return 'grayscale(1) sepia(1) saturate('+(.6+sat*4).toFixed(3)+') hue-rotate('+Math.round(hue-40)+'deg) brightness('+light.toFixed(3)+')';
}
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
  const doc=root.ownerDocument, defs=model.definitions(options.definitions||[]), entries=new Map(), inventories=new Map(), trays=new Map();
  const selected=new Set(), numberJobs=new Map();let view=null,dead=false, prefs={motion:true,speed:1,quality:'normal'};
  const fxOwner=options.fxOwner??'token';if(!['token','game'].includes(fxOwner))throw Error('TOKEN_FX_OWNER');
  const fx=createTokenEffects(root,{fx:fxOwner==='token'?options.adapters?.fx:null,resolveDefinition:type=>defs.get(type),resolveArt:options.artFlight===true?(id=>resolveImage(id)):undefined,flightProfile:options.artFlight===true?options.flightProfile:undefined,soundOwner:options.soundOwner??(options.artFlight===true?'game':'token')});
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
  const resolveImage=(id,t=null)=>{if(!id||t?.visibility==='masked')return null;try{return safeArt(options.resolveArt?.(id,t),doc);}catch{return null;}};
  const stateGlyph={injured:'+',locked:'🔒',exhausted:'–',active:'ϟ',target:'◎',protected:'⬟',disabled:'×'};
  const stateOrder=['injured','locked','disabled','exhausted','protected','target','active'];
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
   if(!masked&&d.base&&t.quantity>0)classes.push('ba-token--based');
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
   const url=!masked&&t.quantity>0?resolveImage(d.artKey,t):null;
   const based=!masked&&d.base&&t.quantity>0, baseUrl=based?resolveImage('token-base-'+d.base,t):null;
   const tint=!masked&&d.tint==='resource'?tintFilter(d.fallback.color):!masked&&d.tint==='owner'&&t.owner!==null?tintFilter(owner):'none';
   const badges=masked?[]:stateOrder.filter(st=>t.states.includes(st));
   const artClean=[];
   function bindImage(image,fallback,src=url,filter='none'){if(!image||!src)return;
    if(filter!=='none')image.style.setProperty('filter',filter);
    const load=()=>{if(e.key!==key||dead)return;if(svg){attr(image,'visibility','visible');if(fallback)attr(fallback,'visibility','hidden');}else{image.hidden=false;if(fallback)fallback.hidden=true;}};
    const error=()=>{if(e.key!==key||dead)return;image.remove();if(fallback){if(svg)attr(fallback,'visibility','visible');else fallback.hidden=false;}};
    image.addEventListener('load',load);image.addEventListener('error',error);
    artClean.push(()=>{image.removeEventListener('load',load);image.removeEventListener('error',error);});
    if(svg)attr(image,'href',src);else{image.src=src;if(image.complete&&image.naturalWidth>0)load();}
   }
   function pieceList(){return layout.pieces.length?layout.pieces:[{x:0,y:0}];}
   if(svg){
    const x=layout.slotBase!==undefined?layout.slotBase*layout.pitch+W/2:(t.location.x??0),y=layout.slotBase!==undefined?H/2:(t.location.y??0);
    attr(n,'transform','translate('+x+' '+y+')');
    add(n,'rect',{x:-W/2,y:-H/2,width:W,height:H,fill:'transparent',class:'ba-token-hit'},true);
    for(const p of pieceList()){
    const pos=add(n,'g',{transform:'translate('+(p.x-dx)+' '+(p.y-dy)+')',class:'ba-token-piece','pointer-events':'none'},true);
    if(based){
      const common={fill:owner,stroke:'#444','stroke-width':1,class:'ba-token-base-fallback'};
      const plate=d.base==='square'?add(pos,'rect',{x:-s*.44,y:-s*.44,width:s*.88,height:s*.88,rx:s*.08,...common},true):d.base==='hex'?add(pos,'polygon',{points:Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*s*.44,Math.sin(i*Math.PI/3)*s*.44].join(',')).join(' '),...common},true):add(pos,'circle',{r:s*.44,...common},true);
      if(baseUrl)bindImage(add(pos,'image',{class:'ba-token-base-image',x:-s/2,y:-s/2,width:s,height:s,visibility:'hidden',preserveAspectRatio:'xMidYMid meet'},true),plate,baseUrl,t.owner===null?'none':tintFilter(owner));
    }
    const visual=add(pos,'g',{transform:'rotate('+(t.rotation+d.rotation)+')'+(based?' scale(.72)':''),class:'ba-token-visual','pointer-events':'none'},true);
    const f=add(visual,'g',{class:'ba-token-fallback'},true);
    const common={fill:d.fallback.color,stroke:'#222222','stroke-width':1};
    if(d.fallback.shape==='square')add(f,'rect',{x:-s*.43,y:-s*.43,width:s*.86,height:s*.86,rx:s*.1,...common},true);
    else if(d.fallback.shape==='hex')add(f,'polygon',{points:Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*s*.46,Math.sin(i*Math.PI/3)*s*.46].join(',')).join(' '),...common},true);
    else if(d.fallback.shape==='pawn'){add(f,'circle',{cx:0,cy:-s*.22,r:s*.16,...common},true);add(f,'path',{d:'M '+(-s*.14)+' '+(-s*.04)+' L '+(s*.14)+' '+(-s*.04)+' L '+(s*.36)+' '+(s*.4)+' H '+(-s*.36)+' Z',...common},true);}
    else add(f,'circle',{r:s*.44,...common},true);
    add(f,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central','font-size':s*.36,fill:'#ffffff'},true).textContent=d.fallback.glyph;
    const image=url?add(visual,'image',{x:-s/2,y:-s/2,width:s,height:s,preserveAspectRatio:'xMidYMid meet',visibility:'hidden'},true):null;bindImage(image,f,url,tint);
    }
    if(t.owner!==null){add(n,'ellipse',{cx:0,cy:H/2-3,rx:s*.39,ry:s*.09,fill:owner,stroke:'#ffffff','stroke-width':1,class:'ba-token-overlay','pointer-events':'none'},true);add(n,'text',{x:0,y:H/2,fill:'#ffffff','text-anchor':'middle','font-size':Math.max(8,s*.2),'pointer-events':'none'},true).textContent=String(t.owner+1);}
    if(isSelected||t.states.includes('active')||t.states.includes('target'))add(n,'rect',{x:-W/2,y:-H/2,width:W,height:H,rx:5,fill:'none',stroke:isSelected?'#56b8ff':'#e2bc57','stroke-width':2,class:'ba-token-overlay','pointer-events':'none'},true);
    if(t.quantity!==null&&t.quantity!==1)add(n,'text',{x:W/2-2,y:-H/2+12,'text-anchor':'end',fill:'#ffffff',stroke:'#262626','stroke-width':3,'paint-order':'stroke','font-size':s*.3,'pointer-events':'none'},true).textContent=String(t.quantity);
    for(const [i,st] of badges.slice(0,3).entries()){
     const bx=-W/2+8+i*15,by=-H/2+8;
     const badge=add(n,'g',{class:'ba-token-state-art','data-token-state':st,'pointer-events':'none',transform:'translate('+bx+' '+by+')'},true);
     add(badge,'circle',{r:7,fill:'#32363a',stroke:'#eee','stroke-width':.7},true);
     const fallback=add(badge,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central',fill:'#fff','font-size':10},true);fallback.textContent=stateGlyph[st];
     const src=st==='disabled'?null:resolveImage('token-state-'+st,t);
     if(src)bindImage(add(badge,'image',{x:-6,y:-6,width:12,height:12,visibility:'hidden',preserveAspectRatio:'xMidYMid meet'},true),fallback,src);
    }
    add(n,'title',{},true).textContent=label;
   }else{
    n.style.setProperty('--ba-token-size',s+'px');n.style.setProperty('--ba-token-owner',owner);
    n.style.setProperty('--ba-token-angle',(t.rotation+d.rotation)+'deg');
    for(const p of pieceList()){
    const pos=add(n,'span',{class:'ba-token-piece','aria-hidden':'true'});pos.style.setProperty('--ba-token-piece-x',p.x+'px');pos.style.setProperty('--ba-token-piece-y',p.y+'px');
    if(based){
     const plate=add(pos,'span',{class:'ba-token-base-fallback ba-token-base--'+d.base});plate.style.setProperty('--ba-base-color',owner);
     if(baseUrl)bindImage(add(pos,'img',{class:'ba-token-base-image',alt:'',hidden:'',draggable:'false'}),plate,baseUrl,t.owner===null?'none':tintFilter(owner));
    }
    const visual=add(pos,'span',{class:'ba-token-visual','aria-hidden':'true'});
    const fallback=add(visual,'span',{class:'ba-token-fallback ba-token-shape--'+d.fallback.shape});
    fallback.style.setProperty('--ba-token-color',d.fallback.color);fallback.textContent=d.fallback.glyph;
    const image=url?add(visual,'img',{class:'ba-token-image',alt:'',hidden:'',draggable:'false'}):null;bindImage(image,fallback,url,tint);
    }
    if(t.owner!==null)add(n,'span',{class:'ba-token-owner','aria-hidden':'true'}).textContent=String(t.owner+1);
    if(t.quantity!==null&&t.quantity!==1){const badge=add(n,'span',{class:'ba-token-count','aria-hidden':'true'});const value=add(badge,'span',{});value.textContent=String(t.quantity);e.countNode=value;try{numbers?.set?.(value,t.quantity,{tier:'text',image:false});}catch{value.textContent=String(t.quantity);}}
    if(badges.length){
     const group=add(n,'span',{class:'ba-token-states','aria-hidden':'true'});
     for(const st of badges.slice(0,3)){
      const badge=add(group,'span',{class:'ba-token-state-art','data-token-state':st});
      const fallback=add(badge,'span',{});fallback.textContent=stateGlyph[st];
      const src=st==='disabled'?null:resolveImage('token-state-'+st,t);
      if(src)bindImage(add(badge,'img',{alt:'',hidden:'',draggable:'false'}),fallback,src);
     }
    }
   }
   e.artCleanup=()=>{for(const fn of artClean)fn();};
  }
  function setView(raw,opts={}){
   if(dead)return {applied:false,reason:'destroyed'};
   let next, plan, stacks, inventoryPlan, trayPlan;
   try{
    next=model.normalize(raw,defs);
    if(view&&next.revision<=view.revision)return {applied:false,reason:'stale'};
    const zones=new Map(next.zones.map(z=>[z.id,z]));
    stacks=planStacks(next,defs);
    inventoryPlan=new Map();trayPlan=new Map();
    for(const z of next.zones)if(z.tray&&z.layout!=='slots'){const parent=target({location:{zoneId:z.id,slot:0}},z);if(parent.namespaceURI!==NS)trayPlan.set(z.id,{z,parent});}
    for(const z of next.zones)if(z.layout==='slots'){
     const synthetic={location:{zoneId:z.id,slot:0}};
     inventoryPlan.set(z.id,{z,inv:stacks.slots.get(z.id),parent:target(synthetic,z)});
    }
    plan=next.tokens.filter(t=>stacks.plans.has(t.id)).map(t=>({t,z:zones.get(t.location.zoneId),layout:stacks.plans.get(t.id),parent:inventoryPlan.get(t.location.zoneId)?.parent||trayPlan.get(t.location.zoneId)?.parent||target(t,zones.get(t.location.zoneId))}));
   }catch{options.onDiagnostic?.('INVALID_TOKEN_VIEW');return {applied:false,reason:'invalid'};}
   const previous=view,confirmed=opts.animate!==false&&previous&&next.revision===previous.revision+1,animate=confirmed&&motion();
   const presentedIds=new Set(opts.presentedTokenIds??[]),presentedEvents=new Set(opts.presentedEventIds??[]);
   const effects=confirmed?planTokenEvents(previous,next,opts.events).filter(e=>!presentedEvents.has(e.id)&&!(e.kind==='move'&&presentedIds.has(e.fromId))):[];
   const before=new Map();for(const ev of effects)if(ev.fromId)before.set(ev.fromId,entries.get(ev.fromId)?.n.getBoundingClientRect?.());
   stopEffects();try{input?.cancel?.();}catch{}
   const keys=new Set(plan.map(p=>p.t.id));
   for(const [id,rec] of trays)if(!trayPlan.has(id)){rec.layer.remove();trays.delete(id);}
   for(const [id,p] of trayPlan){let rec=trays.get(id);if(!rec){rec={layer:add(p.parent,'div',{class:'ba-token-tray','data-token-tray':id})};trays.set(id,rec);}else if(rec.layer.parentNode!==p.parent)p.parent.appendChild(rec.layer);const src=resolveImage('token-tray-'+p.z.tray);const key=p.z.tray+'|'+(src||'');if(rec.key!==key){rec.key=key;attr(rec.layer,'class','ba-token-tray ba-token-tray--'+p.z.tray);rec.layer.style.setProperty('background-image',src?'url("'+src+'")':'none');}p.layer=rec.layer;}
   for(const p of plan)if(trayPlan.has(p.t.location.zoneId))p.parent=trayPlan.get(p.t.location.zoneId).layer;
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
    const slotArt=p.z.tray==='slot'?resolveImage('token-tray-slot'):null;
    const key=JSON.stringify([inv.cap,inv.display,inv.groups,inv.masked,inv.overflow,inv.compressed,inv.conflict,[...inv.occupied],slotArt]);
    if(rec.key!==key){
     rec.key=key;rec.base.replaceChildren();
     const width=Math.max(48,(inv.display+inv.groups)*48);
     if(!svg){rec.layer.style.setProperty('--ba-inventory-width',width+'px');rec.layer.style.setProperty('--ba-inventory-height','72px');}
     for(let i=0;i<inv.display;i++){
      if(svg&&slotArt)add(rec.base,'image',{class:'ba-token-slot-art',x:i*48+2,y:2,width:44,height:44,href:slotArt,preserveAspectRatio:'xMidYMid meet','pointer-events':'none'},true);
      const cell=add(rec.base,svg?'rect':'span',svg?{x:i*48+2,y:2,width:44,height:44,rx:5,fill:'none',stroke:'#888','stroke-dasharray':'3 2',class:'ba-token-slot','fill-opacity':inv.occupied.has(i)?.18:0,fill:inv.occupied.has(i)?'#888':'none'}:{class:'ba-token-slot'+(inv.occupied.has(i)?' ba-token-slot--occupied':'')},svg);
      if(!svg){cell.style.setProperty('--ba-token-slot-x',i*48+'px');if(slotArt)cell.style.setProperty('background-image','url("'+slotArt+'")');}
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
   // Opt-in host layout pass, before measuring real landing positions.
   try{options.afterLayout?.()}catch{options.onDiagnostic?.('TOKEN_AFTER_LAYOUT')}
   let motionDone=Promise.resolve();
   if(confirmed){
    const after=new Map();for(const ev of effects)if(ev.toId)after.set(ev.toId,entries.get(ev.toId)?.n.getBoundingClientRect?.());
    const destinations=options.artFlight===true?new Map(effects.filter(e=>e.toId).map(e=>[e.toId,entries.get(e.toId)?.n])):undefined;
    try{motionDone=Promise.resolve(fx.play(effects,before,after,{...prefs,motion:!!animate,origins:opts.origins,phases:opts.effectPhases,beforePhase:opts.beforePhase},destinations)).catch(()=>{});}catch{fx.cancel();}
    if(animate&&typeof numbers?.count==='function'){
     const old=new Map(previous.tokens.map(t=>[t.id,t]));
     for(const e of entries.values()){
      const a=old.get(e.token.id),b=e.token,node=e.countNode;
      if(numberJobs.size>=24)break;
      if(!node||a?.visibility!=='public'||b.visibility!=='public'||a.type!==b.type||a.quantity===b.quantity)continue;
      try{numbers.set?.(node,a.quantity,{tier:'text',image:false});numberJobs.set(node,b.quantity);Promise.resolve(numbers.count(node,b.quantity,{from:a.quantity,duration:240/prefs.speed,tier:'text',image:false})).catch(()=>{if(numberJobs.has(node)){try{numbers.set?.(node,b.quantity,{tier:'text',image:false});}catch{node.textContent=String(b.quantity);}}}).then(()=>{numberJobs.delete(node);});}catch{numberJobs.delete(node);node.textContent=String(b.quantity);}
     }
    }
   }
   return {applied:true,revision:next.revision,motionDone};
  }
  function setSelection(ids=[]){if(dead)return;stopNumbers();selected.clear();for(const id of ids){const e=entries.get(id);if(e&&model.canInteract(e.token))selected.add(id);}for(const e of entries.values())paint(e,e.token,e.zone);}
  function cancel(){if(dead)return;stopEffects();try{input?.cancel?.();}catch{}setSelection([]);}
  function destroy(){if(dead)return;cancel();dead=true;fx.dispose();doc.removeEventListener?.('visibilitychange',visibility);try{detachInput?.();}catch{}for(const e of entries.values())remove(e);entries.clear();for(const rec of inventories.values())rec.layer.remove();inventories.clear();for(const rec of trays.values())rec.layer.remove();trays.clear();selected.clear();view=null;}
  const api=Object.freeze({setView,setSelection,cancel,destroy,requestIntent,getRevision:()=>view?.revision??null,getAnchorRect(id){const e=entries.get(id);return e?.token.visibility==='public'?e.n.getBoundingClientRect?.()??null:null;},getInteractionTarget(id){const e=entries.get(id);return e&&allowed(e)?e.n:null;},stats:()=>({...fx.stats(),numberJobs:numberJobs.size}),setPreferences(p={}){if(!dead){prefs={motion:typeof p.motion==='boolean'?p.motion:prefs.motion,speed:Number.isFinite(p.speed)?Math.max(.5,Math.min(2,p.speed)):prefs.speed,quality:['normal','low'].includes(p.quality)?p.quality:prefs.quality};if(!motion())stopEffects();}return {...prefs};}});
  let detachInput=null;try{detachInput=input?.attach?.({root,requestIntent,getRevision:api.getRevision,getInteractionTarget:api.getInteractionTarget,getAnchorRect:api.getAnchorRect});}catch{}
  return api;
 }
 return {mountTokenEngine,safeArt};
}
export const {mountTokenEngine,safeArt}=createTokenRenderer(tokenModel);
