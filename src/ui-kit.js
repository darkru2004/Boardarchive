import { h, modal } from './ui.js';
import { THEMES, ROLE_IDS, ICONS, ROLES, themeFor, resolveKitAsset, setThemePref } from '../core/ui-kit.js';

export const UI_PREF_KEY='uiKitPrefs';
export async function loadUiKitPrefs(app){app.uiKitPrefs=await app.storage.get('settings',UI_PREF_KEY)||{default:'off',games:{}};}
export async function saveUiKitPref(app,scope,value){
 const next=setThemePref(app.uiKitPrefs,scope,value);
 await app.storage.put('settings',UI_PREF_KEY,next); app.uiKitPrefs=next;
}
const prop=(id,suffix)=>'--uik-'+id+'-'+suffix;
export function applyUiKit(app,gameId,root,{theme=themeFor(app.uiKitPrefs,gameId),overrides=true}={}){
 // Scope only the explicitly opted-in root. Clear stale values when switching.
 root.removeAttribute('data-ui-theme');root.removeAttribute('data-ui-assets');
 for(const id of [...ROLE_IDS,...ICONS])for(const suffix of ['img','slice','d'])root.style.removeProperty(prop(id,suffix));
 if(!THEMES.includes(theme))return {theme:null,assets:new Map()};
 const assets=new Map();
 for(const id of [...ROLE_IDS,...ICONS]){
   const rec=resolveKitAsset(app.skinRecs,gameId,theme,id,{overrides});
   if(!rec)continue;
   assets.set(id,rec);
   root.style.setProperty(prop(id,'img'),'url("'+rec.dataUrl+'")');
   if(rec.slices){root.style.setProperty(prop(id,'slice'),rec.slices.map(v=>v+'%').join(' '));root.style.setProperty(prop(id,'d'),rec.d+'px');}
 }
 root.setAttribute('data-ui-theme',theme);
 root.setAttribute('data-ui-assets',[...assets.keys()].join(' '));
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
   theme:state.theme, assets:state.assets, refresh:scope, role:uiRole, icon:uiIcon,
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
     return m;
   }
 };
}
