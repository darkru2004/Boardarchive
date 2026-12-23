import { h, modal } from './ui.js';
import { BUILTIN_UI } from './ui-builtins.js';
import { THEMES, ROLE_IDS, ICONS, ROLES, themeFor, resolveKitAsset, resolveKitButtonState, setThemePref, isolatedLegacySkin } from '../core/ui-kit.js';

export const UI_PREF_KEY='uiKitPrefs';
export async function loadUiKitPrefs(app){app.uiKitPrefs=await app.storage.get('settings',UI_PREF_KEY)||{default:'auto',games:{}};}
export async function saveUiKitPref(app,scope,value){
 const next=setThemePref(app.uiKitPrefs,scope,value);
 await app.storage.put('settings',UI_PREF_KEY,next); app.uiKitPrefs=next;
}
const prop=(id,suffix)=>'--uik-'+id+'-'+suffix;
const activeProps=new WeakMap();
// Blob URLs keep megabytes of base64 out of inherited CSS values. Cache by
// source, share between roots, and revoke when the last active scope releases.
const pool=new Map(), scopes=new Map();
let observer=null;
// Built-in immutable URLs are fetched only when a corresponding role appears.
// Keep user uploads on their existing Blob URL path; never write built-ins to IDB.
const builtinLoads=new Map();
// CSS custom-property url() is resolved against the consuming stylesheet, not the document.
// Resolve once relative to this module, preserving GitHub Pages repository subpaths.
export const builtinUiUrl=path=>new URL('../../'+path,import.meta.url).href;
export function resolveUiKitAsset(app,gameId,theme,id,{overrides=true,builtins=true}={}){
 const custom=resolveKitAsset(app.skinRecs,gameId,theme,id,{overrides,legacyOverrides:!isolatedLegacySkin(gameId)});
 if(custom||!builtins||!THEMES.includes(theme))return custom;
 const key=ICONS.includes(id)?'skin:ui-common:'+id:'skin:theme-'+theme+':'+id;
 const rec=BUILTIN_UI[key];
 return rec?{...rec,key,builtin:true}:null;
}
function loadBuiltin(url){
 if(!builtinLoads.has(url)){
   const promise=new Promise(resolve=>{
     if(typeof Image==='undefined'){resolve(false);return;}
     const image=new Image();
     image.onload=()=>resolve(image.naturalWidth>0);
     image.onerror=()=>resolve(false);
     image.src=url;
   });
   builtinLoads.set(url,promise);
   promise.then(ok=>{if(!ok&&builtinLoads.get(url)===promise)builtinLoads.delete(url);});
 }
 return builtinLoads.get(url);
}
function scanBuiltins(root,scope){
 if(!scope.pending.size||!root.querySelector)return;
 for(const [id,record] of scope.pending){
   if(!root.querySelector('[data-ui-role="'+id+'"],[data-ui-icon="'+id+'"]'))continue;
   scope.pending.delete(id);
   loadBuiltin(record.url).then(ok=>{
     if(!ok||scopes.get(root)!==scope)return;
     scope.tokens.add(id);
     root.setAttribute('data-ui-assets',[...scope.tokens].join(' '));
   });
 }
}
function retainImage(dataUrl){
 let entry=pool.get(dataUrl);
 if(!entry){
   try{
     const comma=dataUrl.indexOf(','), type=dataUrl.slice(5,comma).split(';')[0];
     const raw=atob(dataUrl.slice(comma+1)), bytes=new Uint8Array(raw.length);
     for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
     entry={url:URL.createObjectURL(new Blob([bytes],{type})),refs:0,blob:true};
   }catch{entry={url:dataUrl,refs:0,blob:false};}
   pool.set(dataUrl,entry);
 }
 entry.refs++;
 return entry.url;
}
function releaseImage(dataUrl){
 const e=pool.get(dataUrl);if(!e)return;
 if(--e.refs<=0){if(e.blob)URL.revokeObjectURL(e.url);pool.delete(dataUrl);}
}
function releaseScope(root){
 const scope=scopes.get(root);if(!scope)return;
 scope.localObserver?.disconnect();
 for(const source of scope.sources)releaseImage(source);
 scopes.delete(root);
 if(!scopes.size&&observer){observer.disconnect();observer=null;}
}
function watchScopes(){
 if(observer||typeof MutationObserver==='undefined'||typeof document==='undefined')return;
 observer=new MutationObserver(()=>{
   for(const [root,scope] of scopes){
     if(root.isConnected){scope.connected=true;scanBuiltins(root,scope);}
     else if(scope.connected)releaseScope(root);
   }
   if(!scopes.size&&observer){observer.disconnect();observer=null;}
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
export function disposeUiKit(root){
 releaseScope(root);
 for(const k of activeProps.get(root)||[])root.style.removeProperty(k);
 activeProps.delete(root);
 root.removeAttribute('data-ui-theme');root.removeAttribute('data-ui-assets');
}
export function uiKitCacheStats(){return {images:pool.size,scopes:scopes.size};}
export function applyUiKit(app,gameId,root,{theme=themeFor(app.uiKitPrefs,gameId),overrides=true,ids=null,builtins=true}={}){
 // Clear only the properties previously installed on this exact scope.
 root.removeAttribute('data-ui-theme');root.removeAttribute('data-ui-assets');
 for(const k of activeProps.get(root)||[])root.style.removeProperty(k);
 const written=new Set(); activeProps.set(root,written);
 const put=(k,v)=>{root.style.setProperty(k,v);written.add(k);};
 if(!THEMES.includes(theme)){releaseScope(root);return {theme:null,assets:new Map()};}
 const assets=new Map(),tokens=new Set(),urls=new Map(),sources=new Set(),pending=new Map();
 const imageVar=rec=>{
   if(!urls.has(rec.dataUrl)){
     const k='--uik-url-'+urls.size;
     const url=retainImage(rec.dataUrl);sources.add(rec.dataUrl);
     put(k,'url("'+url+'")');urls.set(rec.dataUrl,k);
   }
   return 'var('+urls.get(rec.dataUrl)+')';
 };
 for(const id of (ids?new Set(ids):[...ROLE_IDS,...ICONS])){
   const rec=resolveUiKitAsset(app,gameId,theme,id,{overrides,builtins});
   if(!rec)continue;
   assets.set(id,rec);
   if(rec.builtin){const url=builtinUiUrl(rec.url);pending.set(id,{...rec,url});put(prop(id,'img'),'url("'+url+'")');}
   else {tokens.add(id);put(prop(id,'img'),imageVar(rec));}
   if(rec.slices){put(prop(id,'slice'),rec.slices.map(v=>v+'%').join(' '));put(prop(id,'d'),rec.d+'px');}
   if(id.startsWith('button-'))for(const state of ['down','off']){
     const alternate=resolveKitButtonState(app.skinRecs,rec,id,state);
     if(alternate){put(prop(id,state),imageVar(alternate));tokens.add(id+'-'+state);}
   }
 }
 releaseScope(root);
 const scope={sources,pending,tokens,connected:!!root.isConnected};
 if(sources.size||pending.size){scopes.set(root,scope);watchScopes();
   if(typeof MutationObserver!=='undefined'&&root.getRootNode()?.host){scope.localObserver=new MutationObserver(()=>scanBuiltins(root,scope));scope.localObserver.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-ui-role','data-ui-icon']});}
 }
 root.setAttribute('data-ui-theme',theme);
 root.setAttribute('data-ui-assets',[...tokens].join(' '));
 scanBuiltins(root,scope);
 return {theme,assets};
}

export function uiRole(el,id){if(ROLE_IDS.includes(id))el.setAttribute('data-ui-role',id);return el;}
const glyphs=['⌂','⚙','?','♪','×','♫','≋','⊘','↶','↻','⛶','⊟','×','✓','⊘','›','‹','i','!','Ⅱ','▶','◉','≡','☰'];
export function uiIcon(id,label=''){
 const el=h('span',{class:'uik-icon','data-ui-icon':id,'aria-hidden':'true'},glyphs[ICONS.indexOf(id)]||'·');
 if(label)el.title=label;
 return el;
}
export function createUiKit(app,gameId,root,options={}){
 // One renderer owns role artwork. A themed session can retain only explicitly
 // delegated compatibility roles while keeping the legacy geometry/API contract.
 let assetOptions={...options};
 const scope=()=>applyUiKit(app,gameId,root,assetOptions);
 const state=scope(), shadowScopes=new Map(), modalScopes=new Set();
 let disposed=false;
 const attachShadowScope=(shadow,element)=>{
   if(disposed)return ()=>{};
   if(!shadow||!element||element.getRootNode()!==shadow)throw Error('invalid shadow UI scope');
   if(shadowScopes.has(element))return shadowScopes.get(element).dispose;
   const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./ui-kit.css',import.meta.url).href;shadow.append(link);
   const refresh=()=>{link.disabled=!state.theme;return applyUiKit(app,gameId,element,{...assetOptions,theme:state.theme});};
   const dispose=()=>{disposeUiKit(element);link.remove();shadowScopes.delete(element);};
   shadowScopes.set(element,{refresh,dispose});refresh();return dispose;
 };
 // Sandboxed srcdoc games cannot access the parent DOM or Blob URLs reliably.
 // Export only requested UI role images, not storage or arbitrary CSS.
 const frameTheme=(ids=[])=>{
   if(!state.theme)return {theme:null,assets:[]};
   const assets=[];
   for(const id of new Set(ids)){
     if(!ROLE_IDS.includes(id)||(assetOptions.ids&&!assetOptions.ids.includes(id)))continue;
     const rec=resolveUiKitAsset(app,gameId,state.theme,id,assetOptions);
     if(!rec)continue;
     const url=rec.builtin?builtinUiUrl(rec.url):rec.dataUrl;
     if(!url)continue;
     const item={id,url,slices:rec.slices,d:rec.d};
     if(id.startsWith('button-'))for(const key of ['down','off']){
       const alt=resolveKitButtonState(app.skinRecs,rec,id,key);
       if(alt?.dataUrl)item[key]=alt.dataUrl;
     }
     assets.push(item);
   }
   return {theme:state.theme,stylesheet:new URL('./ui-kit.css',import.meta.url).href,assets};
 };
 const refresh=()=>{if(disposed)return state;Object.assign(state,scope());for(const s of shadowScopes.values())s.refresh();for(const m of modalScopes)applyUiKit(app,gameId,m,assetOptions);return state;};
 const delegatePaint=ids=>{if(disposed)throw Error('UI kit disposed');const previous=assetOptions;assetOptions={...options,ids:[...new Set(ids)],builtins:false};refresh();let restored=false;return ()=>{if(restored||disposed)return;restored=true;assetOptions=previous;refresh();};};
 const role=(id,tag,attrs,...children)=>uiRole(h(tag,attrs,...children),id);
 return {
   get theme(){return state.theme;}, get assets(){return state.assets;}, refresh, delegatePaint, dispose:()=>{if(disposed)return;disposed=true;for(const m of modalScopes){disposeUiKit(m);m.remove();}modalScopes.clear();for(const s of [...shadowScopes.values()])s.dispose();disposeUiKit(root);}, attachShadowScope, frameTheme, role:uiRole, icon:uiIcon,
   button:(kind,attrs,...children)=>role('button-'+kind,'button',{type:'button',...attrs},...children),
   panel:(kind,attrs,...children)=>role('panel-'+kind,'section',attrs,...children),
   avatar:(kind,node,attrs={})=>role('avatar-'+kind,'div',{...attrs,class:'uik-avatar '+(attrs.class||'')},node),
   bubble:(kind,attrs,...children)=>role('bubble-'+kind,'div',attrs,...children),
   slot:(kind,attrs,...children)=>role('slot-'+kind,'div',attrs,...children),
   counter:(kind,attrs,...children)=>role('counter-'+kind,'span',attrs,...children),
   decor:(kind,attrs,...children)=>role('decor-'+kind,'span',attrs,...children),
   modal:(content,opts={})=>{
     const body=role('panel-modal','section',{class:'uik-modal-body'},content);
     if(disposed)throw Error('UI kit disposed');
     const m=modal(body,{...opts,onClose:()=>{modalScopes.delete(m.el);disposeUiKit(m.el);opts.onClose?.();}});
     modalScopes.add(m.el);
     try{applyUiKit(app,gameId,m.el,assetOptions);}catch(error){modalScopes.delete(m.el);disposeUiKit(m.el);m.el.remove();throw error;}
     for(const key of ['--fk','--fd','--ufk','--ufd']){const v=root.style.getPropertyValue(key);if(v)m.el.style.setProperty(key,v);}
     return m;
   }
 };
}
