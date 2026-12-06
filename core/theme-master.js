// THEME MASTER V4 — decision contract. No DOM, storage writes, layout or game logic.
// V3's tested projection is the compatibility reader, not another runtime host.
import {projectPreferences,normalizePrefs,defaultPrefs,setPreference,setEnabled,resolveThemeContext} from './theme-v3-engine.js';
import {VERSION as V3,DOMAINS,PROFILES,RECOMMENDED} from './theme-v3-spec.js';
export const VERSION=4;
export const PREF_KEY='themeMasterV4Prefs';
export {DOMAINS,PROFILES,RECOMMENDED};
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const toV4=p=>({...p,schemaVersion:VERSION});
const toV3=p=>plain(p)&&own(p,'schemaVersion')&&p.schemaVersion===VERSION?normalizePrefs({...p,schemaVersion:V3}):null;
export const defaultMasterPrefs=()=>toV4(defaultPrefs());
export function normalizeMasterPrefs(raw){const p=toV3(raw);return p?toV4(p):null}
// A present malformed V4 record is never silently replaced by old AUTO.
export function readMasterPreferences({v4,...legacy}={}){
 if(v4!==undefined){
  const p=normalizeMasterPrefs(v4);
  return freeze(p?{status:'ready',source:'v4',prefs:p,review:[]}:{status:'blocked',source:'invalid-v4',prefs:null,review:['V4 settings require review']});
 }
 const old=projectPreferences(legacy);
 return freeze({...old,prefs:old.prefs?toV4(old.prefs):null});
}
// Explicit edits only. Existing component pins are retained until individually cleared.
export function chooseMasterTheme(raw,{scope='all',value}={}){
 const p=toV3(raw);if(!p)throw Error('valid V4 settings required');
 return toV4(setPreference(p,{scope,value}));
}
export function enableMaster(raw,enabled){
 const p=toV3(raw);if(!p)throw Error('valid V4 settings required');
 return toV4(setEnabled(p,enabled));
}
export function clearCompatibilityPin(raw,{scope='all',domain}={}){
 const p=toV3(raw);if(!p||!DOMAINS.includes(domain))throw Error('valid V4 settings and domain required');
 return toV4(setPreference(p,{scope,domain,value:'inherit'}));
}
export function resolveMaster({settings={},...inputs}={}){
 const projection=readMasterPreferences(settings);
 // Invalid records stay delegated, rather than accidentally enabling a legacy AUTO.
 const context=resolveThemeContext({...inputs,settings:{v3:projection.prefs?toV3(projection.prefs):null}});
 const components=Object.fromEntries(DOMAINS.map(d=>{
  const c=context.components[d];
  return [d,{...c,owner:c.owner==='v3'?'v4':'legacy'}];
 }));
 const p=projection.prefs,id=context.gameId;
 const requested=p?(own(p.games,id)?p.games[id]:p.default):null;
 const primary=p?.enabled&&requested!=='off'?(requested==='auto'?context.recommended:requested):null;
 const active=DOMAINS.some(d=>components[d].owner==='v4');
 const themeId=active?primary:null;
 return freeze({schemaVersion:VERSION,gameId:id,mode:active?'v4':'legacy',themeId,requested,
  recommended:context.recommended,settingsSource:projection.source,review:projection.review,
  components,font:context.font,numeric:context.numeric,
  compatibilityPins:DOMAINS.filter(d=>components[d].scope?.endsWith('component')),
  // Deliberately do not expose V3 geometry: each game owns its layout.
  preserveGameArt:true,preserveLayout:true});
}
export function masterProfile(context,domain){
 const c=context?.components?.[domain];
 return DOMAINS.includes(domain)&&c?.owner==='v4'&&own(PROFILES,c.themeId)?PROFILES[c.themeId]:null;
}
// Static game numbers and components are never replaced by a common atlas.
export function numberArtPolicy({role,temporary=false,effect=false}={}){
 if(['card-face','card-cost','card-score','component-art','banknote','tile'].includes(role))return 'game-art';
 return role==='delta'&&temporary===true&&effect===true?'fx-atlas-eligible':'font';
}

// Shared existing Background Master textures. Theme-owned paint only; no geometry or game art.
const FINISH_TEXTURES=Object.freeze({
 wood:'repeating-linear-gradient(103deg,#ffffff06 0 1px,transparent 1px 8px)',
 felt:'repeating-linear-gradient(45deg,#ffffff05 0 1px,transparent 1px 4px)',
 print:'repeating-linear-gradient(0deg,#0000000a 0 1px,transparent 1px 4px)',
 matte:'radial-gradient(ellipse at 45% 30%,#ffffff08,transparent 75%)',
 leather:'radial-gradient(ellipse at 30% 20%,#ffffff07,transparent 65%)',
 flat:'linear-gradient(135deg,#ffffff04,transparent)',
 metal:'repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 5px)',
 crystal:'linear-gradient(135deg,#ffffff09,transparent 60%)',
 linen:'repeating-linear-gradient(90deg,#ffffff05 0 1px,transparent 1px 5px)',
 paper:'radial-gradient(ellipse at center,#ffffff09,transparent 80%)'
});
// One source image can serve different roles and multiple themes. No new image generation.
export const MASTER_TEXTURES=freeze({
 classic:{table:'wood_walnut',ui:'wood_walnut'},
 casino:{table:'felt_green',ui:'felt_green'},
 retro:{table:'wood_mahogany',ui:'felt_burgundy'},
 casual:{table:'felt_navy',ui:'felt_navy'},
 mystery:{table:'leather_black',ui:'leather_black'},
 modern:{table:'linen_beige',ui:'linen_beige'},
 industrial:{table:'leather_black',ui:'leather_black'},
 fantasy:{table:'leather_brown',ui:'leather_brown'},
 nature:{table:'wood_oak',ui:'wood_oak'},
 vintage:{table:'parchment',ui:'parchment'}
});
const texturePath=id=>'assets/common/backgrounds/'+id+'.webp';
const textureUrl=id=>'url("'+new URL('../'+texturePath(id),import.meta.url).href+'")';
const tint=(color,alpha)=>'linear-gradient('+color+alpha+','+color+alpha+')';
// The last layer is a safe procedural fallback if the WebP cannot be decoded.
const textured=(id,color,alpha,light,fallback)=>[light==='none'?'linear-gradient(transparent,transparent)':light,tint(color,alpha),textureUrl(id),fallback].join(', ');
export function commonBackground(themeId){
 if(!own(PROFILES,themeId))return null;
 const p=PROFILES[themeId],material=p.background.material,id=MASTER_TEXTURES[themeId].table;
 return freeze({themeId,material,asset:texturePath(id),color:p.palette.bg,image:textured(id,p.palette.bg,'99',FINISH_TEXTURES[material],'linear-gradient(145deg,'+p.palette.surface+','+p.palette.bg+')')});
}

// A single profile supplies every procedural role finish. Existing images remain preferred.
const BUTTON_FINISH=Object.freeze({
 classic:'linear-gradient(180deg,#ffffff18,transparent 48%,#00000015)',
 casino:'linear-gradient(180deg,#ffffff12,transparent 60%,#00000018)',
 retro:'linear-gradient(180deg,#ffffff13 0 50%,#0000000d 50% 100%)',
 casual:'linear-gradient(180deg,#ffffff18,transparent 65%)',
 mystery:'radial-gradient(ellipse at top,#ffffff12,transparent 70%)',
 modern:'none',
 industrial:'repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 4px)',
 fantasy:'linear-gradient(135deg,#ffffff16,transparent 50%,#00000020)',
 nature:'repeating-linear-gradient(110deg,#ffffff07 0 1px,transparent 1px 6px)',
 vintage:'radial-gradient(ellipse at center,#ffffff10,transparent 80%)'
});
export function masterFinish(id){
 if(!own(PROFILES,id))return null;
 const p=PROFILES[id],f=p.finish,a=MASTER_TEXTURES[id].ui,c=p.palette;
 const paint=(color,alpha,light)=>textured(a,color,alpha,light,'linear-gradient('+color+','+color+')');
 const shadow=f.edge==='double'?'inset 0 0 0 1px '+c.bg+', inset 0 0 0 2px '+c.edge+', inset 0 3px 4px #ffffff12, inset 0 -3px 5px #0004':f.edge==='soft'?'inset 0 2px #ffffff30, inset 0 -3px #0003':'inset 0 1px #ffffff35, inset 0 -2px #0004';
 return freeze({themeId:id,material:f.surface,asset:texturePath(a),
  panel:paint(c.surface,'df',FINISH_TEXTURES[f.surface]),log:paint(c.bg,'df',FINISH_TEXTURES[f.surface]),
  button:paint(c.surface,'df',BUTTON_FINISH[id]),primary:paint(c.accent,'ee',BUTTON_FINISH[id]),
  danger:paint(c.danger,'f2',BUTTON_FINISH[id]),bubble:paint(c.bubble,'f2','linear-gradient(180deg,#ffffff12,transparent)'),
  radius:f.radius+'px',shadow});
}
export function masterAssignmentRows(registry,trialIds=[]){
 return freeze(registry.map(g=>{
  const c=resolveMaster({gameId:g.id,registry});
  const reason=g.retired||g.test?'inactive':c.components.ui.reason;
  return {gameId:g.id,name:g.name,recommended:c.recommended,themeId:c.themeId,status:c.mode==='v4'?(trialIds.includes(g.id)?'trial':'pending'):'hold',reason:reason||null};
 }));
}
