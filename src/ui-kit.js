import { h, modal } from './ui.js';
import { THEMES, ROLE_IDS, ICONS, ROLES, themeFor, resolveKitAsset, resolveKitButtonState, setThemePref } from '../core/ui-kit.js';

export const UI_PREF_KEY='uiKitPrefs';
export async function loadUiKitPrefs(app){app.uiKitPrefs=await app.storage.get('settings',UI_PREF_KEY)||{default:'off',games:{}};}
export async function saveUiKitPref(app,scope,value){
 const next=setThemePref(app.uiKitPrefs,scope,value);
 await app.storage.put('settings',UI_PREF_KEY,next); app.uiKitPrefs=next;
}
const prop=(id,suffix)=>'--uik-'+id+'-'+suffix;
const activeProps=new WeakMap();
export function applyUiKit(app,gameId,root,{theme=themeFor(app.uiKitPrefs,gameId),overrides=true}={}){
 // Clear only the properties previously installed on this exact scope.
 root.removeAttribute('data-ui-theme');root.removeAttribute('data-ui-assets');
 for(const k of activeProps.get(root)||[])root.style.removeProperty(k);
 const written=new Set(); activeProps.set(root,written);
 const put=(k,v)=>{root.style.setProperty(k,v);written.add(k);};
 if(!THEMES.includes(theme))return {theme:null,assets:new Map()};
 const assets=new Map(),tokens=[],urls=new Map();
 const imageVar=rec=>{
   if(!urls.has(rec.key)){const k='--uik-url-'+urls.size;put(k,'url("'+rec.dataUrl+'")');urls.set(rec.key,k);}
   return 'var('+urls.get(rec.key)+')';
 };
 for(const id of [...ROLE_IDS,...ICONS]){
   const rec=resolveKitAsset(app.skinRecs,gameId,theme,id,{overrides});
   if(!rec)continue;
   assets.set(id,rec);tokens.push(id);
   put(prop(id,'img'),imageVar(rec));
   if(rec.slices){put(prop(id,'slice'),rec.slices.map(v=>v+'%').join(' '));put(prop(id,'d'),rec.d+'px');}
   if(id.startsWith('button-'))for(const state of ['down','off']){
     const alternate=resolveKitButtonState(app.skinRecs,rec,id,state);
     if(alternate){put(prop(id,state),imageVar(alternate));tokens.push(id+'-'+state);}
   }
 }
 root.setAttribute('data-ui-theme',theme);
 root.setAttribute('data-ui-assets',tokens.join(' '));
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
 const state=scope();
 const role=(id,tag,attrs,...children)=>uiRole(h(tag,attrs,...children),id);
 return {
   get theme(){return state.theme;}, get assets(){return state.assets;}, refresh:()=>Object.assign(state,scope()), role:uiRole, icon:uiIcon,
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
