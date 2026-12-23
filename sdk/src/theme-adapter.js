// Shared presentation adapter used by the production V4 and legacy V2 paths.
import {resolveDesign,profileFor,resolveRoleAsset,resolveNumberAsset,componentForRole} from '../core/theme-engine.js';
import {surfaceProfile,isFramelessRole,suppressSharedFrame} from '../core/ui-surface.js';
import {masterFinish,masterFrameKit,masterTypography,masterFontPrefs,commonBackground} from '../core/theme-master.js';
import {ROLE_GEOMETRY} from '../core/theme-spec.js';
import {ROLES,ICONS} from '../core/ui-kit.js';
import {BUILTIN_UI} from './ui-builtins.js';
import {createNumberKit} from './number-kit.js';
import {ensureFace,FONT_PROFILES} from './fontkit.js';
import {fontCandidates,autoFontEnabled,loadPrefs} from '../core/fonts.js';
import {numberMode} from '../core/presentation-options.js';

const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const kebab=k=>k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());
const urlFor=p=>new URL('../../'+p,import.meta.url).href;
const glyphs=['⌂','⚙','?','♪','×','♫','≋','⊘','↶','↻','⛶','⊟','×','✓','⊘','›','‹','i','!','Ⅱ','▶','◉','≡','☰'];
export const roleGeometry=id=>own(ROLE_GEOMETRY,id)?ROLE_GEOMETRY[id]:null;

// Decode once per live session/source, share the resource among roots.
export function createThemeImagePool({ImageClass=globalThis.Image,URLClass=globalThis.URL,BlobClass=globalThis.Blob,decode=globalThis.atob}={}){
 const entries=new Map();
 function acquire(source,{builtin=false}={}){
  let e=entries.get(source);
  if(!e){
   let url=source,blob=false;
   if(!builtin&&URLClass?.createObjectURL&&BlobClass&&decode)try{
    const i=source.indexOf(','),mime=source.slice(5,i).split(';')[0];
    url=URLClass.createObjectURL(new BlobClass([Uint8Array.from(decode(source.slice(i+1)),c=>c.charCodeAt(0))],{type:mime}));blob=true;
   }catch{}
   e={url,blob,refs:0,settle:null,image:null};entries.set(source,e);
   e.ready=new Promise(resolve=>{
    let finished=false;
    const settle=ok=>{if(finished)return;finished=true;if(e.image){e.image.onload=null;e.image.onerror=null;e.image=null}e.settle=null;resolve(!!ok)};
    e.settle=settle;
    if(typeof ImageClass!=='function'){settle(false);return}
    try{e.image=new ImageClass();e.image.onload=()=>settle(e.image?.naturalWidth>0&&e.image?.naturalHeight>0);e.image.onerror=()=>settle(false);e.image.src=url}catch{settle(false)}
   });
  }
  e.refs++;let released=false;
  return {url:e.url,ready:e.ready,release(){if(released)return;released=true;if(--e.refs===0){e.settle?.(false);if(e.blob)URLClass.revokeObjectURL(e.url);if(entries.get(source)===e)entries.delete(source)}}};
 }
 return {acquire,stats:()=>({images:entries.size,refs:[...entries.values()].reduce((n,e)=>n+e.refs,0)})};
}

// Record and restore only adapter-owned paint attributes and variables.
function paintJournal(node){
 const attrs=new Map(),styles=new Map(),paintAttrs=new Map(),paintStyles=new Map();
 const matchesStyle=(k,[v,p])=>node.style.getPropertyValue(k)===v&&(node.style.getPropertyPriority?.(k)||'')===p;
 return {attr(k,v){if(!attrs.has(k))attrs.set(k,node.getAttribute(k));const value=v==null?null:String(v);if(value===null)node.removeAttribute(k);else node.setAttribute(k,value);paintAttrs.set(k,value)},
  css(k,v){if(!styles.has(k))styles.set(k,[node.style.getPropertyValue(k),node.style.getPropertyPriority?.(k)||'']);node.style.setProperty(k,v);paintStyles.set(k,[node.style.getPropertyValue(k),node.style.getPropertyPriority?.(k)||''])},
  missing(){return [...paintAttrs].some(([k,v])=>node.getAttribute(k)!==v)||[...paintStyles].some(([k,v])=>!matchesStyle(k,v))},
  repair(){for(const [k,v] of paintAttrs)if(node.getAttribute(k)!==v){if(v===null)node.removeAttribute(k);else node.setAttribute(k,v)}for(const [k,v] of paintStyles)if(!matchesStyle(k,v))node.style.setProperty(k,...v)},
  restore(){for(const [k,v] of attrs){if(v===null)node.removeAttribute(k);else node.setAttribute(k,v)}for(const [k,[v,p]] of styles){if(v)node.style.setProperty(k,v,p);else node.style.removeProperty(k)}attrs.clear();styles.clear();paintAttrs.clear();paintStyles.clear()}};
}
const roleOf=node=>node.getAttribute('data-ui-role')||node.getAttribute('data-ui-icon');
const selector='[data-ui-role],[data-ui-icon]';
const validFace=v=>typeof v==='string'&&/^baf-[a-z0-9]{2,24}$/.test(v);
export async function resolveThemeFonts(design,app,{prefs,face=ensureFace,master=false}={}){
 const p=profileFor(design,'font');if(!p)return {mode:design?.mode==='legacy'?'legacy':'off',body:null,title:null};
 let selected=prefs;
 if(selected===undefined)try{selected=await loadPrefs(app.storage)}catch{selected={}}
 const type=master?masterTypography(p.id):null;
 if(master)selected=masterFontPrefs(selected);
 const defaults=type?{body:type.body,title:type.display}:FONT_PROFILES[p.id]||{body:p.font.body,title:p.font.display};
 // CLASSIC UNO pilot: only the built-in fallback changes; installed fonts remain first.
 if(master&&design.gameId==='uno'&&p.id==='classic'){defaults.body='DNFForgedBlade,'+defaults.body;defaults.title='DNFForgedBlade,'+defaults.title;}
 const choose=async slot=>{
  for(const id of fontCandidates(selected,design.gameId,p.id,slot)){
   try{const name=await face(app,id);if(validFace(name))return {css:"'"+name+"',"+defaults.body,source:'user',id}}catch{}
  }
  return {css:autoFontEnabled(selected)?defaults[slot]:null,source:autoFontEnabled(selected)?'theme':'original'};
 };
 const [body,title]=await Promise.all(['body','title'].map(choose));return {mode:'v2',themeId:p.id,body,title};
}

export function createThemeNumberAdapter(design,app,{factory=createNumberKit,document:doc=globalThis.document,ImageClass=globalThis.Image,customTitle=null,staticTheme=null}={}){
 const selected=resolveNumberAsset(design,app?.portraits),p=profileFor(design,'number');
 if(!p)return {mode:selected.mode,kit:null,ready:()=>Promise.resolve(false),dispose:()=>{}};
 const textOnly=numberMode(app?.presentationPrefs,design.gameId)==='text';
 // Read-only projection accepts the resolver's validated record without changing the Map.
 const projected={...app,portraits:{get:key=>key===selected.key&&selected.mode==='image'?selected.dataUrl:undefined}};
 const kit=factory(projected,design.gameId,{theme:p.id,document:doc,ImageClass});
 const type=masterTypography(staticTheme);
 const decorate=(node,options={})=>{
  const fx=options.semanticRole==='delta'&&options.effect===true;
  if(type&&!fx&&node.getAttribute('data-number-mode')==='text'){
   node.setAttribute('data-number-theme',staticTheme);
   if(options.tier!=='text'||options.semanticRole){node.style.fontFamily=customTitle||'var(--ufd,var(--fd,'+type.display+'))';node.style.fontWeight=String(type.weight);}
  }else if(!type&&options.tier!=='text'&&node.getAttribute('data-number-mode')==='text')node.style.fontFamily=customTitle||'var(--ufd,var(--fd,'+p.font.display+'))';
  return node;
 };
 return {mode:textOnly?'text':selected.mode,themeId:p.id,kit,ready:()=>kit.ready(),
  render:(v,o={})=>decorate(kit.render(v,o),o),update:(n,v,o={})=>decorate(kit.update(n,v,o),o),dispose:()=>kit.dispose()};
}

// Root must be an explicit experiment scope without the legacy UI renderer attached.
// Role hosts own their geometry and (for overlay art) position:relative.
export function createThemeAdapter({app={},gameId,prefs,legacyPrefs,root,builtins=BUILTIN_UI,legacyOverrides=false,observe=true,pool=createThemeImagePool(),fontPrefs,face,numberFactory,ImageClass,assetUrl=urlFor,preserveRole=()=>false,ownFontFamily=false,extraRoles=null}={}){
 const design=resolveDesign(prefs,gameId,{legacyPrefs});
 const scopedRole=node=>roleOf(node)||extraRoles?.role(node)||null;
 const scopedSelector=extraRoles?.selector?selector+','+extraRoles.selector:selector;
 const scopes=new Map();let dead=false,number=null,fonts=null;
 const mapped=!!extraRoles?.selector;
 const inactive=design.mode!=='v2';
 const numbers=()=>number;
 const paint=(node,id)=>{
  const component=componentForRole(id),profile=profileFor(design,component);
  if(!profile||preserveRole(id))return null;
  const journal=paintJournal(node);
  const resolved=resolveRoleAsset(design,id,{records:app.skinRecs,builtins,legacyOverrides});
  const frameless=ownFontFamily&&suppressSharedFrame(id,resolved,gameId);
  const asset=frameless?{mode:'procedural',source:'v4-frameless'}:resolved;
  journal.attr('data-te-role',id);journal.attr('data-te-family',profile.family);journal.attr('data-te-theme',profile.id);
  for(const [k,v] of Object.entries(profile.palette))journal.css('--te-'+kebab(k),v);
  if(ownFontFamily){const finish=masterFinish(profile.id);if(finish)for(const k of ['panel','log','button','primary','danger','bubble','radius','shadow','scale','blend','lightBlend','dangerBlend'])journal.css('--tm-'+k,finish[k]);}
  const surface=ownFontFamily?surfaceProfile(profile.id,id):null;
  if(surface){journal.attr('data-ba-surface',surface.material);journal.attr('data-ba-surface-kind',surface.kind);for(const [key,value] of Object.entries(surface.vars))journal.css(key,value);
   journal.attr('data-ui-surface','on');journal.attr('data-surface-frame','off');
  }
  if(ownFontFamily&&isFramelessRole(id))journal.attr('data-surface-frame','off');
  const frame=ownFontFamily?masterFrameKit(profile.id,id):null;
  if(frame){
   journal.attr('data-te-frame',frame.kind);
   // Retain the semantic frame kind for existing layout/selection rules, not its artwork.
   journal.attr('data-surface-frame','off');
  }
  const state={id,journal,lease:null,dead:false,asset};
  journal.attr('data-te-paint','procedural');journal.attr('data-te-source',frame&&asset.mode!=='image'?'v4-frameless':asset.source);
  // User-installed role art keeps precedence. Only V4 default RC1 roles covered
  // by the new kit switch to the hollow frame; original RC1 and legacy stay intact.
  if(asset.mode==='image'||(asset.mode==='builtin'&&!frame)){
   const source=asset.mode==='builtin'?assetUrl(asset.record.url):asset.record.dataUrl;
   state.lease=pool.acquire(source,{builtin:asset.mode==='builtin'});
   state.lease.ready.then(ok=>{
    if(!ok||state.dead||dead)return;
    journal.css('--te-art','url("'+state.lease.url+'")');
    const rec=asset.record,def=ROLES[id];
    if(def&&['fill','hollow'].includes(def.type)){
     const slices=Array.isArray(rec.slices)&&rec.slices.length===4?rec.slices.map(v=>Math.min(45,Math.max(5,Number.isFinite(v)?v:def.slice))):Array(4).fill(def.slice);
     journal.css('--te-slice',slices.map(v=>v+'%').join(' '));
     journal.css('--te-image-width',Math.min(12,Math.max(2,Number.isFinite(rec.d)?rec.d:def.d))+'px');
    }
    journal.attr('data-te-paint','image');
   });
  }
  return state;
 };
 const release=s=>{s.dead=true;s.lease?.release();s.journal.restore()};
 function scan(scope){
  if(dead||inactive||scope.dead)return;
  const nodes=new Set([...(scopedRole(scope.root)?[scope.root]:[]),...scope.root.querySelectorAll(scopedSelector)]);
  for(const [node,s] of scope.nodes)if(!nodes.has(node)||scopedRole(node)!==s.id){release(s);scope.nodes.delete(node)}
  for(const node of nodes){const previous=scope.nodes.get(node);if(previous){if(previous.journal.missing())previous.journal.repair()}else{const s=paint(node,scopedRole(node));if(s)scope.nodes.set(node,s)}}
 }
 function applyFont(scope){
  if(!fonts||fonts.mode!=='v2'||scope.dead)return;
  for(const [names,slot] of [[['--fk','--ufk'],'body'],[['--fd','--ufd'],'title']])if(fonts[slot]?.css)for(const key of names)scope.font.css(key,fonts[slot].css);
  if(ownFontFamily&&fonts.body?.css){
   scope.font.css('font-family',fonts.body.css);
   const ui=profileFor(design,'ui'),type=masterTypography(ui?.id),bg=commonBackground(ui?.id);
   if(type)scope.font.css('--tm-number-weight',String(type.weight));
   if(bg){scope.font.css('--tm-table',bg.image);scope.font.css('--tm-table-blend',bg.blend);}
  }
 }
 function attachScope(element){
  if(dead||inactive||!element||typeof element.querySelectorAll!=='function')return ()=>{};
  if(scopes.has(element))return scopes.get(element).dispose;
  const scope={root:element,nodes:new Map(),font:paintJournal(element),observer:null,dead:false};
  scope.dispose=()=>{if(scope.dead)return;scope.dead=true;scope.observer?.disconnect();for(const s of scope.nodes.values())release(s);scope.nodes.clear();scope.font.restore();scopes.delete(element)};
  scopes.set(element,scope);scan(scope);applyFont(scope);
  // Some game renderers reconcile all attributes on reused DOM nodes. Recover only
  // adapter-owned paint, retaining image leases and leaving game geometry untouched.
  if(observe&&typeof MutationObserver==='function'){
   // Score/text updates need no role discovery. Class-dependent explicit maps
   // must also track controls promoted/demoted in place, including ancestor changes.
   const structural=r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1);
   scope.observer=new MutationObserver(records=>{
    if(records.some(r=>r.type==='childList'?structural(r):r.attributeName==='data-ui-role'||r.attributeName==='data-ui-icon'||(mapped&&r.attributeName==='class')||scope.nodes.get(r.target)?.journal.missing()))scan(scope)
   });
   const attributeFilter=['data-ui-role','data-ui-icon','data-te-role','data-te-theme','data-te-family','data-te-paint','data-te-source','data-te-frame','data-ui-surface','data-surface-frame','data-ba-surface','data-ba-surface-kind'];
   if(mapped)attributeFilter.push('class');
   scope.observer.observe(element,{subtree:true,childList:true,attributes:true,attributeFilter});
  }
  return scope.dispose;
 }
 const ready=(async()=>{
  if(inactive||dead)return null;
  fonts=await resolveThemeFonts(design,app,{prefs:fontPrefs,face,master:ownFontFamily});
  if(dead)return null;
  for(const s of scopes.values())applyFont(s);
  number=createThemeNumberAdapter(design,app,{factory:numberFactory,document:root?.ownerDocument||globalThis.document,ImageClass,customTitle:fonts.title?.css||null,staticTheme:ownFontFamily?profileFor(design,'ui')?.id:null});
  return {fonts,number};
 })();
 if(root)attachScope(root);
 return {design,ready,numbers,attachScope,refresh(){for(const s of scopes.values())scan(s)},stats:()=>({scopes:scopes.size,...pool.stats()}),dispose(){if(dead)return;dead=true;for(const s of [...scopes.values()])s.dispose();number?.dispose();number=null}};
}
export function createThemeIcon(doc,id,label=''){
 if(!ICONS.includes(id))throw Error('unknown icon');
 const el=doc.createElement('span');el.setAttribute('data-ui-icon',id);el.textContent=glyphs[ICONS.indexOf(id)];
 if(label){el.setAttribute('role','img');el.setAttribute('aria-label',label)}else el.setAttribute('aria-hidden','true');
 return el;
}
