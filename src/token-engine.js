import {tokenModel} from '../core/token-model.js';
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
  const doc=root.ownerDocument, defs=model.definitions(options.definitions||[]), entries=new Map();
  const selected=new Set();let view=null,dead=false, prefs={motion:true,speed:1,quality:'normal'};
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
  function intent(e,source){if(allowed(e))options.onIntent?.({kind:'activate',tokenId:e.token.id,source});}
  function make(parent,t){
   const svg=parent.namespaceURI===NS;
   const n=node(svg?'g':'div',svg);attr(n,'class','ba-token');attr(n,'data-token-id',t.id);
   const e={n,svg,token:t,key:null,parent,artCleanup:null};
   e.click=ev=>{if(!allowed(e))return;ev.stopPropagation();intent(e,ev.detail===0?'keyboard':'pointer');};
   e.keydown=ev=>{if(!allowed(e)||!['Enter',' '].includes(ev.key)||ev.repeat)return;ev.preventDefault();ev.stopPropagation();intent(e,'keyboard');};
   n.addEventListener('click',e.click);n.addEventListener('keydown',e.keydown);
   parent.appendChild(n);return e;
  }
  function remove(e){e.artCleanup?.();e.n.removeEventListener('click',e.click);e.n.removeEventListener('keydown',e.keydown);e.n.remove();}
  function paint(e,t,z){
   const d=t.visibility==='masked'?model.unknown:defs.get(t.type);
   const isSelected=t.visibility==='public'&&(selected.has(t.id)||t.states.includes('selected'));
   const key=JSON.stringify([t,z?.showEmpty,isSelected]);
   e.token=t;if(e.key===key)return;
   e.key=key;e.artCleanup?.();e.artCleanup=null;
   const n=e.n,svg=e.svg,s=d.size, interactive=model.canInteract(t), masked=t.visibility==='masked';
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
   let url=null;if(!masked&&d.artKey&&t.quantity>0){try{url=safeArt(options.resolveArt?.(d.artKey,t),doc);}catch{}}
   let fallback,image;
   if(svg){
    const x=t.location.x??0,y=t.location.y??0;
    attr(n,'transform','translate('+x+' '+y+')');
    const hit=Math.max(44,s);
    add(n,'rect',{x:-hit/2,y:-hit/2,width:hit,height:hit,fill:'transparent',class:'ba-token-hit'},true);
    const visual=add(n,'g',{transform:'rotate('+(t.rotation+d.rotation)+')',class:'ba-token-visual','pointer-events':'none'},true);
    const f=add(visual,'g',{class:'ba-token-fallback'},true);fallback=f;
    const common={fill:d.fallback.color,stroke:'#222222','stroke-width':1};
    if(d.fallback.shape==='square')add(f,'rect',{x:-s*.43,y:-s*.43,width:s*.86,height:s*.86,rx:s*.1,...common},true);
    else if(d.fallback.shape==='hex')add(f,'polygon',{points:Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*s*.46,Math.sin(i*Math.PI/3)*s*.46].join(',')).join(' '),...common},true);
    else if(d.fallback.shape==='pawn'){add(f,'circle',{cx:0,cy:-s*.22,r:s*.16,...common},true);add(f,'path',{d:'M '+(-s*.14)+' '+(-s*.04)+' L '+(s*.14)+' '+(-s*.04)+' L '+(s*.36)+' '+(s*.4)+' H '+(-s*.36)+' Z',...common},true);}
    else add(f,'circle',{r:s*.44,...common},true);
    add(f,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central','font-size':s*.36,fill:'#ffffff'},true).textContent=d.fallback.glyph;
    if(url)image=add(visual,'image',{x:-s/2,y:-s/2,width:s,height:s,href:url,preserveAspectRatio:'xMidYMid meet',visibility:'hidden'},true);
    if(t.owner!==null){add(n,'ellipse',{cx:0,cy:s*.43,rx:s*.39,ry:s*.09,fill:owner,stroke:'#ffffff','stroke-width':1,class:'ba-token-overlay','pointer-events':'none'},true);add(n,'text',{x:0,y:s*.47,fill:'#ffffff','text-anchor':'middle','font-size':Math.max(8,s*.2),'pointer-events':'none'},true).textContent=String(t.owner+1);}
    if(isSelected||t.states.includes('active')||t.states.includes('target'))add(n,'circle',{r:s*.56,fill:'none',stroke:isSelected?'#56b8ff':'#e2bc57','stroke-width':2,class:'ba-token-overlay','pointer-events':'none'},true);
    if(t.quantity!==null&&t.quantity!==1)add(n,'text',{x:s*.45,y:-s*.34,'text-anchor':'end',fill:'#ffffff',stroke:'#262626','stroke-width':3,'paint-order':'stroke','font-size':s*.3,'pointer-events':'none'},true).textContent=String(t.quantity);
    if(t.states.includes('injured')||t.states.includes('locked')||t.states.includes('disabled')||t.states.includes('exhausted'))add(n,'text',{x:s*.45,y:s*.46,'text-anchor':'end',fill:'#ffffff',stroke:'#333','stroke-width':3,'paint-order':'stroke','font-size':s*.3,'pointer-events':'none'},true).textContent=t.states.includes('injured')?'+':t.states.includes('locked')?'🔒':t.states.includes('exhausted')?'–':'×';
    add(n,'title',{},true).textContent=label;
   }else{
    n.style.setProperty('--ba-token-size',s+'px');n.style.setProperty('--ba-token-owner',owner);
    n.style.setProperty('--ba-token-angle',(t.rotation+d.rotation)+'deg');
    const visual=add(n,'span',{class:'ba-token-visual','aria-hidden':'true'});
    fallback=add(visual,'span',{class:'ba-token-fallback ba-token-shape--'+d.fallback.shape});
    fallback.style.setProperty('--ba-token-color',d.fallback.color);fallback.textContent=d.fallback.glyph;
    if(url)image=add(visual,'img',{class:'ba-token-image',alt:'',hidden:'',draggable:'false'});
    if(t.owner!==null)add(n,'span',{class:'ba-token-owner','aria-hidden':'true'}).textContent=String(t.owner+1);
    if(t.quantity!==null&&t.quantity!==1)add(n,'span',{class:'ba-token-count','aria-hidden':'true'}).textContent=String(t.quantity);
    if(t.states.includes('injured')||t.states.includes('locked')||t.states.includes('disabled')||t.states.includes('exhausted'))add(n,'span',{class:'ba-token-state','aria-hidden':'true'}).textContent=t.states.includes('injured')?'+':t.states.includes('locked')?'🔒':t.states.includes('exhausted')?'–':'×';
   }
   if(image){
    const load=()=>{if(e.key!==key||dead)return;if(svg){attr(image,'visibility','visible');attr(fallback,'visibility','hidden');}else{image.hidden=false;fallback.hidden=true;}};
    const error=()=>{if(e.key!==key||dead)return;image.remove();if(svg)attr(fallback,'visibility','visible');else fallback.hidden=false;};
    image.addEventListener('load',load);image.addEventListener('error',error);
    e.artCleanup=()=>{image.removeEventListener('load',load);image.removeEventListener('error',error);};
    if(svg){attr(image,'href',url);}else{image.src=url;if(image.complete&&image.naturalWidth>0)load();}
   }
  }
  function setView(raw,opts={}){
   if(dead)return {applied:false,reason:'destroyed'};
   let next, plan;
   try{
    next=model.normalize(raw,defs);
    if(view&&next.revision<=view.revision)return {applied:false,reason:'stale'};
    const zones=new Map(next.zones.map(z=>[z.id,z]));
    plan=next.tokens.filter(t=>model.visible(t,zones.get(t.location.zoneId))).map(t=>({t,z:zones.get(t.location.zoneId),parent:target(t,zones.get(t.location.zoneId))}));
   }catch{options.onDiagnostic?.('INVALID_TOKEN_VIEW');return {applied:false,reason:'invalid'};}
   const keys=new Set(plan.map(p=>p.t.id));
   for(const [id,e] of entries){if(!keys.has(id)){remove(e);entries.delete(id);selected.delete(id);}}
   for(const p of plan){
    const {t,z,parent}=p;if(!model.canInteract(t))selected.delete(t.id);
    let e=entries.get(t.id);
    if(e&&e.svg!==(parent.namespaceURI===NS)){remove(e);entries.delete(t.id);e=null;}
    if(!e){e=make(parent,t);entries.set(t.id,e);}
    else if(e.parent!==parent){parent.appendChild(e.n);e.parent=parent;}
    e.zone=z;paint(e,t,z);
   }
   // Reorder only owned nodes, preserving the game's unrelated siblings.
   const byParent=new Map();for(const p of plan){const e=entries.get(p.t.id);if(!byParent.has(p.parent))byParent.set(p.parent,[]);byParent.get(p.parent).push(e.n);}
   for(const [p,desired] of byParent){const owned=new Set(desired),actual=Array.from(p.children).filter(n=>owned.has(n));if(actual.some((n,i)=>n!==desired[i]))for(const n of desired)p.appendChild(n);}
   view=next;return {applied:true,revision:next.revision};
  }
  function setSelection(ids=[]){if(dead)return;selected.clear();for(const id of ids){const e=entries.get(id);if(e&&model.canInteract(e.token))selected.add(id);}for(const e of entries.values())paint(e,e.token,e.zone);}
  function cancel(){setSelection([]);}
  function destroy(){if(dead)return;dead=true;for(const e of entries.values())remove(e);entries.clear();selected.clear();view=null;}
  return Object.freeze({setView,setSelection,cancel,destroy,getAnchorRect(id){return entries.get(id)?.n.getBoundingClientRect?.()??null;},setPreferences(p={}){if(!dead)prefs={...prefs,...p};return {...prefs};}});
 }
 return {mountTokenEngine,safeArt};
}
export const {mountTokenEngine}=createTokenRenderer(tokenModel);
