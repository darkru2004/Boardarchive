// V3 opt-in presentation session. No concurrent legacy/V2 paint.
import {TYPE,NUMERIC_ROLES,cssVariables} from '../core/theme-v3-spec.js';
import {profile,resolveRole,resolveNumeric,resolveMedia,describeContext} from '../core/theme-v3-engine.js';
import {ROLES} from '../core/ui-kit.js';
import {surfaceProfile,isFramelessRole,suppressSharedFrame} from '../core/ui-surface.js';
import {masterFinish,commonBackground,masterFrameKit,masterTypography} from '../core/theme-master.js';
import {BUILTIN_UI} from './ui-builtins.js';
import {createThemeImagePool,createThemeIcon} from './theme-adapter.js';
import {createNumberKit,formatNumber} from './number-kit.js';
import {createNumberMotion} from './number-motion.js';
import {ensureFace} from './fontkit.js';
import {createDicePresenter} from './dice-presenter.js';
import {materials,trays} from './dice.js';
import {avatar} from './ui.js';
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const assetUrl=p=>new URL('../../'+p,import.meta.url).href;
const cssURL=new URL('./theme-v3-renderers.css',import.meta.url).href;
const selector='[data-ui-role],[data-ui-icon],[data-v3-type]';
const roleOf=n=>n.getAttribute('data-ui-role')||n.getAttribute('data-ui-icon');
const validFace=n=>typeof n==='string'&&/^baf-[a-z0-9]{2,24}$/.test(n);
const legacySelector='[data-ui-theme],[data-ba-theme-v2],[data-skins]';
function journal(node){
 const attrs=new Map(),styles=new Map();
 return {attr(k,v){if(!attrs.has(k))attrs.set(k,{before:node.getAttribute(k)});if(v===null)node.removeAttribute(k);else node.setAttribute(k,String(v));attrs.get(k).after=node.getAttribute(k)},
 css(k,v){if(!styles.has(k))styles.set(k,{before:node.style.getPropertyValue(k),priority:node.style.getPropertyPriority(k)});node.style.setProperty(k,v);Object.assign(styles.get(k),{after:node.style.getPropertyValue(k),afterPriority:node.style.getPropertyPriority(k)})},
 restore(){for(const [k,o] of attrs)if(node.getAttribute(k)===o.after){if(o.before===null)node.removeAttribute(k);else node.setAttribute(k,o.before)}
 for(const [k,o] of styles)if(node.style.getPropertyValue(k)===o.after&&node.style.getPropertyPriority(k)===o.afterPriority){if(o.before)node.style.setProperty(k,o.before,o.priority);else node.style.removeProperty(k)}attrs.clear();styles.clear()}};
}
export async function loadContextFonts(context,app,{face=ensureFace}={}){
 if(!context.font)return {body:null,display:null};
 const select=async slot=>{
  const info=context.font[slot];
  for(const candidate of info.candidates)try{const name=await face(app,candidate.id);if(validFace(name))return {css:"'"+name+"',"+(info.fallback||'system-ui,sans-serif'),source:candidate.source,id:candidate.id}}catch{}
  return {css:info.fallback,source:info.fallback?'theme':'original'};
 };
 const [body,display]=await Promise.all(['body','display'].map(select));return {body,display};
}
export function createV3Numbers(context,app,{doc=globalThis.document,fonts=()=>({}),factory=createNumberKit,ImageClass=globalThis.Image,motionOptions={},master=false}={}){
 if(!context.numeric)return null;
 const key=context.numeric.atlasKey,source=app.portraits?.get?.(key),url=typeof source==='string'?source:source?.dataUrl;
 const records=new Map([[key,url]]);
 const raw=factory({portraits:records,presentationPrefs:{numberDefault:context.numeric.mode}},context.gameId,{theme:context.numeric.themeId,document:doc,ImageClass});
 let dead=false;
 const nodes=new WeakSet(),standalone=new Set(),bound=new Map();
 function update(node,value,o={}){
  if(dead)return node;
  const role=o.semanticRole||node.getAttribute('data-v3-number-role');
  if(!own(NUMERIC_ROLES,role)||role==='card-face')throw Error('explicit numeric role required');
  const r=resolveNumeric(context,role,{value:formatNumber(value,{precision:o.precision}),atlasRecords:records,allowArt:o.effect===true&&role==='delta'&&o.image!==false&&o.art!==false&&!o.color});
  const art=r.mode==='image-candidate';
  raw.update(node,r.text,{tier:art?'hero':'standard',image:art,effect:art,semanticRole:role,size:r.type.size,color:o.color,minDigits:o.minDigits});
  node.setAttribute('data-v3-number-role',role);node.setAttribute('data-v3-number-owner','v3');
  node.setAttribute('data-v3-number-source',node.getAttribute('data-number-mode')==='atlas'?'selected-theme-atlas':'theme-font');
  const type=master&&role!=='delta'?masterTypography(context.components.ui.themeId):null;
  const chosen=fonts()[type?'display':r.type.font==='numericText'?'body':'display'];
  if(type)node.setAttribute('data-number-theme',context.components.ui.themeId);
  node.style.fontFamily=chosen?.css||'var(--'+(type||r.type.font!=='numericText'?'fd':'fk')+','+(type?type.display:r.type.fontFamily)+')';
  node.style.fontWeight=String(type?type.weight:r.type.weight);node.style.lineHeight=String(r.type.line);
  return node;
 }
 function render(value,o){const node=doc.createElement('span');node.className='ba-number';nodes.add(node);return update(node,value,o)}
 const kit={render,update,ready:()=>raw.ready()};
 const motion=createNumberMotion(kit,{document:doc,...motionOptions});
 function bind(parent,key,role,value,o={}){
  if(dead||!parent||!own(NUMERIC_ROLES,role)||role==='card-face')throw Error('invalid numeric binding');
  let b=bound.get(key);
  if(b&&b.parent!==parent)throw Error('numeric binding key already in use');
  if(!b){if(bound.size>=128)throw Error('numeric binding limit');b={parent,before:[...parent.childNodes],role};bound.set(key,b)}
  if(b.role!==role)throw Error('numeric role changed for binding');
  const node=motion.bind(parent,key,value,{...o,semanticRole:role,tier:NUMERIC_ROLES[role].atlas?'hero':'standard',image:o.image!==false,animate:false,popup:false});
  if(node)b.node=node;return node;
 }
 function dispose(){
  if(dead)return;dead=true;motion.dispose();raw.dispose();
  for(const b of bound.values())if(b.node?.parentNode===b.parent)b.parent.replaceChildren(...b.before);
  bound.clear();for(const n of standalone)n.remove();standalone.clear();
 }
 return {render:(role,value,o={})=>{if(dead)throw Error('disposed');const n=render(value,{...o,semanticRole:role,tier:o.art?'hero':'standard'});standalone.add(n);return n},update:(node,role,value,o={})=>{if(!nodes.has(node))throw Error('numeric node not owned');return update(node,value,{...o,semanticRole:role,tier:o.art?'hero':'standard'})},bind,ready:kit.ready,popup:(anchor,value,o={})=>motion.popup(anchor,value,o),float:motion.float,countText:motion.countText,flush:motion.flush,stats:motion.stats,dispose,get status(){return raw.status}};
}
export function createV3Dice(context,{factory=createDicePresenter,ctx={},...options}={}){
 const d=resolveMedia(context,'dice');if(d.owner!=='v3')return null;
 const surface=Object.hasOwn(trays,d.tray)?d.tray:'felt',material=Object.hasOwn(materials,d.material)?d.material:null;
 const presenter=factory({...options,ctx:{...ctx,design:undefined},surface});
 return {choice:{...d,surface,material},attach:(node,specs,o)=>presenter.attach(node,specs.map(s=>material?{...s,material}:{...s}),o),destroy:()=>presenter.destroy(),get active(){return presenter.active}};
}
function texture(material){return ({wood:'repeating-linear-gradient(100deg,#ffffff04 0 1px,transparent 1px 8px)',felt:'radial-gradient(#ffffff0b 1px,transparent 1px)',print:'repeating-linear-gradient(0deg,#00000010 0 2px,transparent 2px 5px)',leather:'radial-gradient(ellipse at top,#ffffff06,transparent 65%)',metal:'repeating-linear-gradient(0deg,#ffffff07 0 1px,transparent 1px 4px)',crystal:'linear-gradient(135deg,#ffffff0c,transparent 60%)',linen:'repeating-linear-gradient(90deg,#ffffff06 0 1px,transparent 1px 4px)',paper:'radial-gradient(ellipse at center,#ffffff06,transparent 80%)'})[material]||'none'}
export function createV3Session({context,app={},document:doc=globalThis.document,pool=createThemeImagePool(),builtins=BUILTIN_UI,face,allowLegacySlots=false,motionOptions={},observe=true,master=false}={}){
 if(!context||context.schemaVersion!==3)throw Error('V3 ThemeContext required');
 let dead=false,fonts={},numbers=null;
 const scopes=new Map(),sheets=new Map(),media=new Map(),dice=new Set();
 function stylesheet(root){
  const host=root.getRootNode(),parent=host?.nodeType===11?host:doc.head;
  let state=sheets.get(parent);
  if(!state){const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;parent.append(link);state={link,refs:0};sheets.set(parent,state)}
  state.refs++;return ()=>{if(--state.refs===0){state.link.remove();sheets.delete(parent)}};
 }
 const palette=(j,p)=>{for(const [k,v] of Object.entries(cssVariables(p.id)))if(!k.startsWith('--v3-font-'))j.css(k,v)};
 function applyFont(scope){
  if(!profile(context,'font')||dead)return;
  for(const [slot,keys] of [['body',['--v3-font-body','--fk','--ufk']],['display',['--v3-font-display','--fd','--ufd']]])if(fonts[slot]?.css)for(const key of keys)scope.rootJournal.css(key,fonts[slot].css);
  if(fonts.body?.css)scope.rootJournal.css('font-family',fonts.body.css);
 }
 function paint(node,id,type){
  const j=journal(node),state={id,type,j,lease:null,dead:false};
  if(id){
   const resolved=resolveRole(context,id,{records:app.skinRecs,builtins,allowLegacySlots});
   const a=master&&resolved.owner==='v3'&&suppressSharedFrame(id,resolved,context.gameId)?{...resolved,mode:'procedural',source:'v4-frameless'}:resolved;
   if(a.owner==='v3'){
    const p=profile(context,id.startsWith('icon-')?'icon':id.startsWith('avatar-')?'avatar':id.startsWith('bubble-')?'bubble':'ui');
    j.attr('data-v3-role',id);j.attr('data-v3-owner','v3');j.attr('data-v3-theme',p.id);j.attr('data-v3-source',a.source);j.attr('data-v3-paint','procedural');
    palette(j,p);j.attr('data-v3-edge',p.finish.edge);j.css('--v3-texture',texture(p.finish.surface));j.css('--v3-radius',p.finish.radius+'px');
    if(master){const f=masterFinish(p.id);if(f){j.attr('data-v3-master-finish','4');for(const k of ['panel','log','button','primary','danger','bubble','shadow','scale','blend','lightBlend','dangerBlend'])j.css('--tm-'+k,f[k]);}}
    const surface=master?surfaceProfile(p.id,id):null;
    if(surface){j.attr('data-ba-surface',surface.material);j.attr('data-ba-surface-kind',surface.kind);j.attr('data-ui-surface','on');j.attr('data-surface-frame','off');for(const [key,value] of Object.entries(surface.vars))j.css(key,value);}
    if(master&&isFramelessRole(id))j.attr('data-surface-frame','off');
    const frame=master?masterFrameKit(p.id,id):null;
    if(frame){
     j.attr('data-v3-frame',frame.kind);
     j.attr('data-surface-frame','off');
     if(a.mode!=='image')j.attr('data-v3-source','v4-frameless');
    }
    if(a.mode==='image'||(a.mode==='builtin'&&!frame)){
     state.lease=pool.acquire(a.mode==='builtin'?assetUrl(a.record.url):a.record.dataUrl,{builtin:a.mode==='builtin'});
     state.lease.ready.then(ok=>{
      if(dead||state.dead)return;
      if(!ok){j.attr('data-v3-source','decode-fallback');return}
      j.css('--v3-art','url("'+state.lease.url+'")');
      const def=ROLES[id==='panel-table'?'panel-standard':id];
      if(def&&['fill','hollow'].includes(def.type)){
       const slices=Array.isArray(a.record.slices)&&a.record.slices.length===4?a.record.slices.map(x=>Math.max(5,Math.min(45,Number.isFinite(x)?x:def.slice))):Array(4).fill(def.slice);
       j.css('--v3-slice',slices.map(x=>x+'%').join(' '));j.css('--v3-art-width',Math.max(2,Math.min(12,a.record.d||def.d))+'px');
      }
      j.attr('data-v3-paint','image');
     });
    }
   }
  }
  if(type&&own(TYPE,type)&&!own(NUMERIC_ROLES,type)&&profile(context,'font')){
   const t=TYPE[type];j.attr('data-v3-type-owned','true');j.css('--v3-type-size',t.size+'px');j.css('--v3-type-weight',String(t.weight));j.css('--v3-type-line',String(t.line));j.css('--v3-type-font','var(--v3-font-'+t.font+',inherit)');
  }
  return state;
 }
 function release(s){s.dead=true;s.lease?.release();s.j.restore()}
 function scan(scope){
  if(dead||scope.dead)return;
  const list=new Set([...(scope.root.matches(selector)?[scope.root]:[]),...scope.root.querySelectorAll(selector)]);
  for(const [node,s] of scope.nodes)if(!list.has(node)||roleOf(node)!==s.id||node.getAttribute('data-v3-type')!==s.type){release(s);scope.nodes.delete(node)}
  for(const node of list)if(!scope.nodes.has(node))scope.nodes.set(node,paint(node,roleOf(node),node.getAttribute('data-v3-type')));
 }
 function attachScope(root){
  if(dead||context.mode!=='v3')return ()=>{};
  if(scopes.has(root))return scopes.get(root).dispose;
  if(!root?.matches||root.ownerDocument!==doc)throw Error('explicit same-document element scope required');
  if(root.closest(legacySelector)||root.querySelector(legacySelector)||root.closest('[data-v3-scope]')||root.querySelector('[data-v3-scope]'))throw Error('concurrent presentation owner');
  const outer=root.getRootNode()?.host;if(outer?.closest(legacySelector))throw Error('legacy shadow host');
  const j=journal(root),scope={root,rootJournal:j,nodes:new Map(),observer:null,dead:false,sheet:stylesheet(root)};
  j.attr('data-v3-scope','true');const p=profile(context,'ui');if(p)palette(j,p);
  scope.dispose=()=>{if(scope.dead)return;scope.dead=true;scope.observer?.disconnect();for(const [n,close] of [...media])if(root===n||root.contains(n))close();for(const s of scope.nodes.values())release(s);scope.nodes.clear();j.restore();scope.sheet();scopes.delete(root)};
  scopes.set(root,scope);applyFont(scope);scan(scope);
  if(observe&&doc.defaultView?.MutationObserver){scope.observer=new doc.defaultView.MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))scan(scope)
   });scope.observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ui-role','data-ui-icon','data-v3-type']})}
  return scope.dispose;
 }
 function attachMedia(node,domain){
  if(dead||!node?.style||node.ownerDocument!==doc)throw Error('explicit media element required');
  const choice=resolveMedia(context,domain);if(choice.owner!=='v3')return ()=>{};
  if(media.has(node))throw Error('media already owned');
  if(![...scopes.keys()].some(root=>root===node||root.contains(node)))throw Error('media outside theme scope');
  if(domain==='background'&&doc.defaultView.getComputedStyle(node).backgroundImage!=='none')return ()=>{};
  const j=journal(node);j.attr('data-v3-media',domain);j.attr('data-v3-material',choice.material);
  if(domain==='background'){const p=profile(context,'background'),f=master?commonBackground(p.id):null;j.css('background-color',p.palette.bg);j.css('background-image',f?.image||texture(choice.material));if(f)j.css('background-blend-mode',f.blend);if(!f&&choice.material==='felt')j.css('background-size','5px 5px')}
  if(domain==='token')j.css('--v3-token-texture',texture(choice.material==='resin'?'crystal':choice.material));
  const close=()=>{j.restore();media.delete(node)};media.set(node,close);return close;
 }
 const ready=(async()=>{if(context.mode!=='v3')return null;const loaded=await loadContextFonts(context,app,{face});if(dead)return null;fonts=loaded;for(const s of scopes.values())applyFont(s);numbers=createV3Numbers(context,app,{doc,fonts:()=>fonts,motionOptions,master});return {fonts,numbers}})();
 return {context,ready,attachScope,refresh:()=>{for(const s of scopes.values())scan(s)},attachBackground:node=>attachMedia(node,'background'),attachToken:node=>attachMedia(node,'token'),createIcon:(id,label)=>createThemeIcon(doc,id,label),portrait:(id,size,who)=>avatar(app,id,size,who),createDice(options={}){if(dead)return null;const d=createV3Dice(context,options);if(d)dice.add(d);return d},get numbers(){return numbers},diagnostics:()=>({context:describeContext(context),fonts:Object.fromEntries(Object.entries(fonts).map(([k,v])=>[k,v?{source:v.source,id:v.id||null,css:v.css}:null])),scopes:scopes.size,roles:[...scopes.values()].reduce((n,s)=>n+s.nodes.size,0),...pool.stats()}),dispose(){if(dead)return;dead=true;numbers?.dispose();for(const d of dice)d.destroy();dice.clear();for(const close of [...media.values()])close();for(const s of [...scopes.values()])s.dispose();}};
}
