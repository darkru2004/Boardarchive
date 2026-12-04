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
// Only inspect roles in this scope's newly inserted/changed nodes, not the
// entire document after every game animation or render.
const ROLE_SELECTOR='[data-ui-role],[data-ui-icon]';
function scanRoles(root,scope,records=null){
 if(!scope.pending.size||scopes.get(root)!==scope)return;
 const visit=node=>{
   if(node?.nodeType!==1)return;
   scope.activate(node.getAttribute('data-ui-role'));
   scope.activate(node.getAttribute('data-ui-icon'));
 };
 const tree=node=>{
   if(node?.nodeType!==1)return;
   visit(node);
   if(scope.pending.size)for(const el of node.querySelectorAll(ROLE_SELECTOR)){
     visit(el);if(!scope.pending.size)break;
   }
 };
 if(records){
   for(const r of records){
     if(!scope.pending.size)break;
     if(r.type==='attributes'){if(root.contains(r.target))visit(r.target);}
     else for(const n of r.addedNodes){if(root.contains(n))tree(n);if(!scope.pending.size)break;}
   }
 }else tree(root);
 scope.publish();
 if(!scope.pending.size)scope.localObserver?.disconnect();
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
function releaseResources(scope){
 if(!scope)return;
 scope.localObserver?.disconnect();
 for(const source of scope.sources)releaseImage(source);
}
function releaseScope(root){
 const scope=scopes.get(root);
 if(scope){scopes.delete(root);releaseResources(scope);}
 if(!scopes.size&&observer){observer.disconnect();observer=null;}
}
function watchScopes(){
 if(observer||typeof MutationObserver==='undefined'||typeof document==='undefined')return;
 // Document observer only handles attachment/lifetime, never role scans.
 observer=new MutationObserver(()=>{
   for(const [root,scope] of scopes){
     if(root.isConnected)scope.connected=true;
     else if(scope.connected)disposeUiKit(root);
   }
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
 if(!THEMES.includes(theme)){disposeUiKit(root);return {theme:null,assets:new Map()};}
 const previous=scopes.get(root);
 root.removeAttribute('data-ui-theme');root.removeAttribute('data-ui-assets');
 for(const k of activeProps.get(root)||[])root.style.removeProperty(k);
 const written=new Set();activeProps.set(root,written);
 const put=(k,v)=>{root.style.setProperty(k,v);written.add(k);};
 const assets=new Map(),tokens=new Set(),urls=new Map(),sources=new Set(),pending=new Map();
 const imageVar=rec=>{
   if(!urls.has(rec.dataUrl)){
     const k='--uik-url-'+urls.size;
     const url=retainImage(rec.dataUrl);sources.add(rec.dataUrl);
     put(k,'url("'+url+'")');urls.set(rec.dataUrl,k);
   }
   return 'var('+urls.get(rec.dataUrl)+')';
 };
 // Keep the resolved manifest available to UI LAB/frameTheme, but decode
 // uploaded images only once a matching role actually occurs.
 for(const id of (ids?new Set(ids):[...ROLE_IDS,...ICONS])){
   const rec=resolveUiKitAsset(app,gameId,theme,id,{overrides,builtins});
   if(rec){assets.set(id,rec);pending.set(id,rec);}
 }
 let published=null;
 const scope={sources,pending,tokens,connected:!!root.isConnected,
   publish(){
     if(scopes.get(root)!==scope)return;
     const value=[...tokens].join(' ');
     if(value!==published){published=value;root.setAttribute('data-ui-assets',value);}
   },
   activate(id){
     const rec=pending.get(id);if(!rec)return;
     pending.delete(id);
     if(rec.slices){put(prop(id,'slice'),rec.slices.map(v=>v+'%').join(' '));put(prop(id,'d'),rec.d+'px');}
     if(rec.builtin){
       put(prop(id,'img'),'url("'+rec.url+'")');
       loadBuiltin(rec.url).then(ok=>{
         if(!ok||scopes.get(root)!==scope)return;
         tokens.add(id);scope.publish();
       });
     }else{tokens.add(id);put(prop(id,'img'),imageVar(rec));}
     if(id.startsWith('button-'))for(const state of ['down','off']){
       const alternate=resolveKitButtonState(app.skinRecs,rec,id,state);
       if(alternate){put(prop(id,state),imageVar(alternate));tokens.add(id+'-'+state);}
     }
   }
 };
 scopes.set(root,scope);
 root.setAttribute('data-ui-theme',theme);
 // Retain images used by the new scope before releasing the old scope, so
 // refresh does not revoke/redecode identical active artwork.
 scanRoles(root,scope);
 releaseResources(previous);
 if(pending.size&&typeof MutationObserver!=='undefined'){
   scope.localObserver=new MutationObserver(records=>scanRoles(root,scope,records));
   scope.localObserver.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-ui-role','data-ui-icon']});
 }
 watchScopes();
 scope.publish();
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
 const scope=()=>applyUiKit(app,gameId,root,options);
 const state=scope(), shadowScopes=new Map();
 const attachShadowScope=(shadow,element)=>{
   if(!shadow||!element||element.getRootNode()!==shadow)throw Error('invalid shadow UI scope');
   if(shadowScopes.has(element))return shadowScopes.get(element).dispose;
   const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./ui-kit.css',import.meta.url).href;shadow.append(link);
   const refresh=()=>{link.disabled=!state.theme;return applyUiKit(app,gameId,element,{...options,theme:state.theme});};
   const dispose=()=>{disposeUiKit(element);link.remove();shadowScopes.delete(element);};
   shadowScopes.set(element,{refresh,dispose});refresh();return dispose;
 };
 // Sandboxed srcdoc games cannot access the parent DOM or Blob URLs reliably.
 // Export only requested UI role images, not storage or arbitrary CSS.
 const frameTheme=(ids=[])=>{
   if(!state.theme)return {theme:null,assets:[]};
   const assets=[];
   for(const id of new Set(ids)){
     if(!ROLE_IDS.includes(id))continue;
     const rec=resolveUiKitAsset(app,gameId,state.theme,id,options);
     if(!rec)continue;
     const url=rec.builtin?new URL(rec.url,document.baseURI).href:rec.dataUrl;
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
 const role=(id,tag,attrs,...children)=>uiRole(h(tag,attrs,...children),id);
 return {
   get theme(){return state.theme;}, get assets(){return state.assets;}, refresh:()=>{Object.assign(state,scope());for(const s of shadowScopes.values())s.refresh();return state;}, dispose:()=>{for(const s of [...shadowScopes.values()])s.dispose();disposeUiKit(root);}, attachShadowScope, frameTheme, role:uiRole, icon:uiIcon,
   button:(kind,attrs,...children)=>role('button-'+kind,'button',{type:'button',...attrs},...children),
   panel:(kind,attrs,...children)=>role('panel-'+kind,'section',attrs,...children),
   avatar:(kind,node,attrs={})=>role('avatar-'+kind,'div',{...attrs,class:'uik-avatar '+(attrs.class||'')},node),
   bubble:(kind,attrs,...children)=>role('bubble-'+kind,'div',attrs,...children),
   slot:(kind,attrs,...children)=>role('slot-'+kind,'div',attrs,...children),
   counter:(kind,attrs,...children)=>role('counter-'+kind,'span',attrs,...children),
   decor:(kind,attrs,...children)=>role('decor-'+kind,'span',attrs,...children),
   modal:(content,opts={})=>{
     const body=role('panel-modal','section',{class:'uik-modal-body'},content);
     const m=modal(body,opts);
     applyUiKit(app,gameId,m.el,options);
     for(const key of ['--fk','--fd','--ufk','--ufd']){const v=root.style.getPropertyValue(key);if(v)m.el.style.setProperty(key,v);}
     return m;
   }
 };
}
