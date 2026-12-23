// Board Archive shared UI contract v1. No DOM or game-state dependencies.
export const THEMES = Object.freeze(['classic','casual','modern','tactical','mystic']);
export const ICONS = Object.freeze(['home','settings','help','sound-on','sound-off','music','wifi','disconnect','undo','restart','expand','collapse','close','check','cancel','next','prev','info','warning','pause','play','eye','log','menu'].map(x=>'icon-'+x));
const entries = [
 ['button-normal','fill','button',10,28],['button-primary','fill','button',10,28],['button-secondary','fill','button',10,28],['button-danger','fill','button',10,28],
 ['panel-screen','hollow','screen',18,18],['panel-standard','fill','panel',12,18],['panel-modal','fill','panel',14,18],['panel-player','fill','panel',10,18],['panel-log','fill','panel',9,18],
 ['avatar-frame','overlay',null,0,0],['avatar-active','overlay',null,0,0],['avatar-inactive','overlay',null,0,0],
 ['bubble-speech','fill',null,10,20],['bubble-thought','fill',null,10,20],
 ['slot-card','overlay',null,0,0],['slot-deck','overlay',null,0,0],['slot-discard','overlay',null,0,0],
 ['counter-score','fill',null,8,24],['counter-resource','fill',null,8,24],['counter-health','fill',null,8,24],
 ['decor-divider','repeat',null,0,0],['decor-corner','overlay',null,0,0],['decor-badge','overlay',null,0,0],['decor-bar','hollow','bar',6,30]
];
export const ROLES=Object.freeze(Object.fromEntries(entries.map(([id,type,legacy,d,slice])=>[id,Object.freeze({id,type,legacy,d,slice})])));
export const ROLE_IDS=Object.freeze(Object.keys(ROLES));
export const ALL_IDS=Object.freeze([...ROLE_IDS,...ICONS]);
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj||{},k);
const imageRE=/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const legacyRE=/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
export const MAX_IMAGE_CHARS=4*1024*1024;
export const isTheme=t=>THEMES.includes(t);
export const kitKey=(scope,id)=>'skin:'+scope+':'+id;
export const themeKey=(theme,id)=>kitKey('theme-'+theme,id);
export const iconKey=id=>kitKey('ui-common',id);
export function isKitKey(key) {
 const m=/^skin:([a-z0-9-]+):([a-z0-9-]+)$/.exec(key);
 return !!(m&&(m[1].startsWith('theme-')||m[1]==='ui-common'||ALL_IDS.includes(m[2])));
}
export function parseKitKey(key,gameIds=null) {
 const m=/^skin:([a-z0-9-]+):([a-z0-9-]+)$/.exec(key); if(!m)return null;
 const [,scope,id]=m;
 if(scope.startsWith('theme-')) return isTheme(scope.slice(6))&&own(ROLES,id)?{scope,id}:null;
 if(scope==='ui-common') return ICONS.includes(id)?{scope,id}:null;
 return own(ROLES,id)&&(scope==='all'||(gameIds?gameIds.has(scope):true))?{scope,id}:null;
}
const clamp=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
export function normalizeKitRecord(input,id,{legacy=false}={}) {
 const o=typeof input==='string'?{dataUrl:input}:input;
 if(!o||typeof o.dataUrl!=='string'||o.dataUrl.length>MAX_IMAGE_CHARS||!(legacy?legacyRE:imageRE).test(o.dataUrl))return null;
 const def=ROLES[id];
 if(!def&&!ICONS.includes(id))return null;
 if(!def||!['fill','hollow'].includes(def.type))return {dataUrl:o.dataUrl,trimmed:true};
 const raw=Array.isArray(o.slices)&&o.slices.length===4?o.slices:Array(4).fill(o.slice);
 const slices=raw.map(v=>clamp(v,5,45,def.slice));
 return {dataUrl:o.dataUrl,slices,d:clamp(o.d,2,legacy?60:24,def.d),trimmed:true};
}
export const CLASSIC_STAGE4 = Object.freeze(['lama','skyjo','point-salad','six-nimmt']);
export const CLASSIC_STAGE5 = Object.freeze(['uno','exploding-kittens','sushigo','flip7']);
export const CLASSIC_STAGE6 = Object.freeze(['nothanks','bohnanza','embalming-girl']);
export const CLASSIC_STAGE7 = Object.freeze(['friday','onirim','the-game']);
export const CLASSIC_STAGE8 = Object.freeze(['project-l','sprawlopolis','orchard','grove','forage']);
export const CLASSIC_STAGE9 = Object.freeze(['qwixx','azul','mint-delivery']);
export const CLASSIC_STAGE10 = Object.freeze(['flash-point','sealed','ticket-to-ride']);
export const CLASSIC_STAGE11 = Object.freeze(['regicide-inferno','maquis','thirteen-clues']);
export const isolatedLegacySkin = gameId => gameId==='splendor'||CLASSIC_STAGE4.includes(gameId)||CLASSIC_STAGE5.includes(gameId)||CLASSIC_STAGE6.includes(gameId)||CLASSIC_STAGE7.includes(gameId)||CLASSIC_STAGE8.includes(gameId)||CLASSIC_STAGE9.includes(gameId)||CLASSIC_STAGE10.includes(gameId)||CLASSIC_STAGE11.includes(gameId);
export function themeFor(prefs,gameId) {
 const v=own(prefs?.games,gameId)?prefs.games[gameId]:(prefs?.default??'auto');
 return isTheme(v)?v:v==='auto'&&['kingdomino','splendor','patchwork',...CLASSIC_STAGE4,...CLASSIC_STAGE5,...CLASSIC_STAGE6,...CLASSIC_STAGE7,...CLASSIC_STAGE8,...CLASSIC_STAGE9,...CLASSIC_STAGE10,...CLASSIC_STAGE11].includes(gameId)?'classic':null;
}
export function setThemePref(prefs,gameId,value) {
 const games=Object.fromEntries(Object.entries(prefs?.games||{}).filter(([k,v])=>/^[a-z0-9-]+$/.test(k)&&(v==='off'||isTheme(v))));
 const def=isTheme(prefs?.default)||prefs?.default==='off'?prefs.default:'auto';
 if(gameId==='all')return {default:isTheme(value)||value==='auto'?value:'off',games};
 if(!/^[a-z0-9-]+$/.test(gameId)||gameId==='__proto__')throw Error('invalid game scope');
 if(value==='inherit')delete games[gameId];else if(value==='off'||isTheme(value))games[gameId]=value;else throw Error('invalid theme');
 return {default:def,games};
}
export function resolveKitAsset(records,gameId,theme,id,{overrides=true,legacyOverrides=true}={}) {
 if(!isTheme(theme)||!ALL_IDS.includes(id))return null;
 const def=ROLES[id], candidates=[];
 if(def&&overrides){
   for(const scope of [...new Set([gameId,'all'])]){
     if(!scope)continue;
     candidates.push([kitKey(scope,id),false]);
     if(legacyOverrides&&def.legacy)candidates.push([kitKey(scope,def.legacy),true]);
   }
 }
 candidates.push([def?themeKey(theme,id):iconKey(id),false]);
 for(const [key,legacy] of candidates){
   const rec=normalizeKitRecord(records?.get(key),id,{legacy});
   if(rec)return {...rec,key,legacy};
 }
 return null;
}
export function kitManifest(theme) {
 if(!isTheme(theme))throw Error('invalid theme');
 return [...ROLE_IDS.map(id=>({id,key:themeKey(theme,id),type:ROLES[id].type})),...ICONS.map(id=>({id,key:iconKey(id),type:'icon'}))];
}

// Optional old pressed/off artwork is valid only for the exact legacy base scope.
export function resolveKitButtonState(records,asset,id,state){
 if(!asset?.legacy||!id.startsWith('button-')||!['down','off'].includes(state))return null;
 const key=asset.key+'-'+state;
 const rec=normalizeKitRecord(records?.get(key),id,{legacy:true});
 return rec?{...rec,slices:asset.slices,d:asset.d,key,legacy:true}:null;
}
