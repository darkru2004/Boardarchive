// Theme Master V3 Stage 3. Pure decision layer; no DOM, storage writes or engine imports.
import {VERSION,DOMAINS,PROFILES,RECOMMENDED,TYPE,NUMERIC_ROLES,GEOMETRY} from './theme-v3-spec.js';
import {normalizeThemeId,AUTO_EXCLUDED,LEGACY_ALIASES,usesNativePresentation} from './theme-spec.js';
import {ROLES,ICONS,normalizeKitRecord,kitKey,themeKey,iconKey} from './ui-kit.js';
import {numberMode} from './presentation-options.js';
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const get=(o,k)=>object(o)&&own(o,k)?o[k]:undefined;
const idOK=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!['constructor','prototype','all'].includes(id);
const fontIdOK=id=>typeof id==='string'&&/^[a-z0-9]{2,24}$/.test(id);
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
export const PREF_KEY='themeMasterPrefs';
export const HOLD=freeze(['mint-delivery']);
const choice=(v,allowAuto=true)=>v==='off'||(allowAuto&&v==='auto')?v:normalizeThemeId(v);
export const defaultPrefs=()=>({schemaVersion:VERSION,enabled:true,default:'auto',games:{},components:{all:{},games:{}}});
function clean(raw,version){
 if(!object(raw)||raw.schemaVersion!==version)return null;
 // Never coerce an invalid stored decision into AUTO.
 if(version===VERSION&&typeof raw.enabled!=='boolean')return null;
 if(!choice(raw.default))return null;
 if(!object(raw.games)||!object(raw.components)||!object(raw.components.all)||!object(raw.components.games))return null;
 const domains=version===2?DOMAINS.filter(d=>d!=='token'):DOMAINS;
 const p={...defaultPrefs(),enabled:version===VERSION?raw.enabled:true,default:choice(raw.default)};
 function componentMap(map){
  if(!object(map))throw Error('component map');
  const result={};for(const [d,v] of Object.entries(map)){if(!domains.includes(d)||!choice(v,false))throw Error('invalid component');result[d]=choice(v,false)}return result;
 }
 try{
  for(const [id,v] of Object.entries(raw.games)){if(!idOK(id)||!choice(v))throw Error('game theme');p.games[id]=choice(v)}
  p.components.all=componentMap(raw.components.all);
  for(const [id,map] of Object.entries(raw.components.games)){if(!idOK(id))throw Error('game scope');p.components.games[id]=componentMap(map)}
 }catch{return null}
 return p;
}
export const normalizePrefs=raw=>clean(raw,VERSION);
export function setPreference(raw,{scope='all',domain=null,value}={}){
 const p=normalizePrefs(raw);if(!p)throw Error('valid V3 settings required');
 if(scope!=='all'&&!idOK(scope))throw Error('invalid scope');
 if(domain!==null&&!DOMAINS.includes(domain))throw Error('invalid domain');
 if(value==='inherit'&&scope==='all'&&domain===null)throw Error('default cannot inherit');
 if(value!=='inherit'&&!choice(value,domain===null))throw Error('invalid theme choice');
 const v=value==='inherit'?value:choice(value,domain===null);
 if(domain===null){
  if(scope==='all')p.default=v;
  else if(v==='inherit')delete p.games[scope];else p.games[scope]=v;
 }else{
  const map=scope==='all'?p.components.all:(p.components.games[scope]||{});
  if(v==='inherit')delete map[domain];else map[domain]=v;
  if(scope!=='all'){if(Object.keys(map).length)p.components.games[scope]=map;else delete p.components.games[scope]}
 }
 return p;
}
export function setEnabled(raw,enabled){
 const p=normalizePrefs(raw);if(!p||typeof enabled!=='boolean')throw Error('invalid master toggle');p.enabled=enabled;return p;
}
const uiDomains=['ui','icon','avatar','bubble'];
// Read-only compatibility projection. Existing V2 pins are not guessed to be auto-generated.
export function projectPreferences({v3,v2,legacyUi,pilot}={}){
 if(v3!==undefined){
  const p=normalizePrefs(v3);return p?{status:'ready',source:'v3',prefs:p,review:[]}:{status:'blocked',source:'invalid-v3',prefs:null,review:['V3 settings require review']};
 }
 if(pilot?.version===1&&pilot.mode==='off')return {status:'ready',source:'pilot-off',prefs:setEnabled(defaultPrefs(),false),review:[]};
 if(v2!==undefined){
  const p=clean(v2,2);
  if(!p)return {status:'blocked',source:'invalid-v2',prefs:null,review:['Unknown or malformed V2 settings']};
  return {status:'ready',source:'v2-projection',prefs:p,review:['Existing V2 component pins retained; generated-pin removal requires explicit migration review']};
 }
 const p=defaultPrefs();
 if(legacyUi!==undefined){
  if(!object(legacyUi))return {status:'blocked',source:'invalid-legacy',prefs:null,review:['Malformed legacy UI preferences']};
  const d=legacyUi.default??'auto',games=legacyUi.games??{};
  if(!choice(d)||!object(games))return {status:'blocked',source:'invalid-legacy',prefs:null,review:['Malformed legacy UI selection']};
  for(const [id,v] of Object.entries(games))if(!idOK(id)||!choice(v))return {status:'blocked',source:'invalid-legacy',prefs:null,review:['Malformed legacy game selection']};
  // Preserve old explicit UI selection as UI-related domain choices, not unrelated numeric/font pins.
  // Per-game auto must bypass global legacy UI choice on all four domains.
  if(d!=='auto')for(const k of uiDomains)p.components.all[k]=choice(d);
  for(const [id,v] of Object.entries(games)){
   if(v==='auto'){
    if(d!=='auto'){
     // A per-game AUTO overrides global legacy UI only; choose the registry result for those domains.
     const t=get(RECOMMENDED,id)||'off';p.components.games[id]=Object.fromEntries(uiDomains.map(k=>[k,t]));
    }
   }else p.components.games[id]=Object.fromEntries(uiDomains.map(k=>[k,choice(v)]));
  }
  // Old UI OFF disabled pilot entirely; retain that behavior until an explicit V3 choice.
  if(d==='off')p.default='off';
  for(const [id,v] of Object.entries(games))if(v==='off')p.games[id]='off';else if(d==='off')p.games[id]='auto';
 }
 if(pilot?.version===1&&idOK(pilot.gameId)&&normalizeThemeId(pilot.themeId)){
  // A deliberately selected single-game pilot is an explicit game-wide override.
  const id=pilot.gameId;
  if(p.games[id]!=='off'&&p.default!=='off'){p.games[id]=normalizeThemeId(pilot.themeId);delete p.components.games[id]}
 }
 return {status:'ready',source:'legacy-projection',prefs:p,review:['Legacy explicit UI choices preserved; installed fonts and atlases do not select themes']};
}
function selected(p,id,domain,rec){
 const chain=[[get(get(p.components.games,id),domain),'game-component'],[get(p.games,id),'game'],[get(p.components.all,domain),'global-component'],[p.default,'global']];
 const [requested,scope]=chain.find(([v])=>v!==undefined)||['auto','default'];
 if(requested==='off')return {themeId:null,requested,scope,reason:'explicit-off',owner:'legacy'};
 const themeId=requested==='auto'?rec:requested;
 return themeId?{themeId,requested,scope,reason:requested==='auto'?'recommended':'explicit',owner:'v3'}:{themeId:null,requested,scope,reason:'no-recommendation',owner:'legacy'};
}
export function resolveThemeContext({gameId,registry,settings={},fontPrefs={},presentationPrefs={}}={}){
 const projection=projectPreferences(settings);
 const entry=Array.isArray(registry)&&idOK(gameId)?registry.find(g=>g?.id===gameId):null;
 const rec=entry&&!usesNativePresentation(entry)&&own(RECOMMENDED,gameId)?RECOMMENDED[gameId]:null;
 const p=projection.prefs;
 let reason=null;
 if(!entry)reason='unregistered';
 else if(entry.retired||entry.test)reason='inactive';
 else if(usesNativePresentation(entry))reason='native';
 else if(HOLD.includes(gameId))reason='renderer-hold';
 else if(AUTO_EXCLUDED.includes(gameId))reason='excluded';
 else if(!p)reason=projection.source;
 else if(!p.enabled)reason='master-off';
 // Registered future games with no recommendation stay original unless explicitly assigned.
 const components=Object.fromEntries(DOMAINS.map(d=>[d,reason?{themeId:null,requested:null,scope:null,reason,owner:'legacy'}:selected(p,gameId,d,rec)]));
 const c=components.font,number=components.number;
 const original=get(get(fontPrefs,'_all'),'mode')==='original';
 const fontCandidates=slot=>{
  const list=[],seen=new Set();
  for(const [scope,source] of [[gameId,'user-game'],[c.themeId?'_theme:'+c.themeId:null,'user-theme'],['_all','user-global']]){
   if(!scope)continue;
   const row=get(fontPrefs,scope);
   for(const k of slot==='display'?['title','body']:['body']){
    const id=get(row,k);if(fontIdOK(id)&&!seen.has(id)){seen.add(id);list.push({id,source,scope,slot:k})}
   }
  }
  return list;
 };
 const font=c.owner==='v3'?{themeId:c.themeId,automatic:!original,body:{candidates:fontCandidates('body'),fallback:original?null:PROFILES[c.themeId].fonts.body},display:{candidates:fontCandidates('display'),fallback:original?null:PROFILES[c.themeId].fonts.display}}:null;
 const numeric=number.owner==='v3'?{themeId:number.themeId,atlasKey:PROFILES[number.themeId].numberAtlasKey,mode:numberMode(presentationPrefs,gameId),fonts:{number:PROFILES[number.themeId].fonts.number,numericText:PROFILES[number.themeId].fonts.numericText}}:null;
 return freeze({schemaVersion:VERSION,gameId:idOK(gameId)?gameId:null,recommended:rec,mode:DOMAINS.some(d=>components[d].owner==='v3')?'v3':'legacy',settingsSource:projection.source,review:[...projection.review],components,font,numeric,geometry:GEOMETRY});
}
export function profile(ctx,domain){
 const c=ctx?.components?.[domain];return DOMAINS.includes(domain)&&c?.owner==='v3'&&own(PROFILES,c.themeId)?PROFILES[c.themeId]:null;
}
export function roleDomain(role){
 if(ICONS.includes(role))return 'icon';
 if(role==='panel-table')return 'ui';
 if(!own(ROLES,role))return null;
 return role.startsWith('avatar-')?'avatar':role.startsWith('bubble-')?'bubble':'ui';
}
const read=(records,key)=>typeof records?.get==='function'?records.get(key):undefined;
export function resolveRole(ctx,role,{records,builtins,allowLegacySlots=false}={}){
 const domain=roleDomain(role);if(!domain)return freeze({owner:'none',source:'unknown-role'});
 const p=profile(ctx,domain);if(!p)return freeze({owner:'legacy',source:'delegated',role});
 const def=ROLES[role],keys=[];
 // panel-table is a new role; compatible assets come from panel-standard only when no exact role exists.
 const assetRole=role==='panel-table'?'panel-standard':role;
 const d=ROLES[assetRole];
 if(d){
  for(const scope of [ctx.gameId,'all']){
   keys.push([kitKey(scope,assetRole),scope==='all'?'user-global':'user-game',false]);
   if(allowLegacySlots&&d.legacy)keys.push([kitKey(scope,d.legacy),scope==='all'?'user-legacy-global':'user-legacy-game',true]);
  }
  for(const theme of [p.id,...Object.keys(LEGACY_ALIASES).filter(a=>LEGACY_ALIASES[a]===p.id)])keys.push([themeKey(theme,assetRole),'user-theme',false]);
 }else keys.push([iconKey(role),'user-common-icon',false]);
 for(const [key,source,legacy] of keys){
  const record=normalizeKitRecord(read(records,key),assetRole,{legacy});
  if(record)return freeze({owner:'v3',mode:'image',role,themeId:p.id,source,key,record});
 }
 const key=d?themeKey(p.id,assetRole):iconKey(role),b=get(builtins,key);
 if(object(b)&&typeof b.url==='string'&&/^assets\/ui\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(b.url)&&(d||p.id==='classic')){
  // Copy trusted scalar fields; no caller object is frozen or retained.
  return freeze({owner:'v3',mode:'builtin',role,themeId:p.id,source:'selected-theme-builtin',key,record:{url:b.url,...(Array.isArray(b.slices)?{slices:b.slices.slice(0,4).map(Number)}:{}),...(Number.isFinite(b.d)?{d:b.d}:{})}});
 }
 return freeze({owner:'v3',mode:'procedural',role,themeId:p.id,source:'profile-fallback',palette:p.palette,finish:p.finish});
}
const atlasSafe=url=>typeof url==='string'&&url.length<=2*1024*1024&&/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(url);
const glyphs=/^[0-9+−×÷=%:/. ,\-]+$/;
export function resolveNumeric(ctx,role,{value,atlasRecords,allowArt=false}={}){
 const policy=get(NUMERIC_ROLES,role);
 if(!policy)return freeze({owner:'none',mode:'unmanaged',reason:'unknown-role'});
 if(policy.mode==='identity')return freeze({owner:'game',mode:'identity',reason:'game-card-art'});
 const p=profile(ctx,'number');
 if(!p)return freeze({owner:'legacy',mode:'delegated',reason:'number-domain-off'});
 const type=TYPE[role],str=typeof value==='number'&&Number.isFinite(value)||typeof value==='string'||typeof value==='bigint'?String(value):'—';
 const stored=read(atlasRecords,ctx.numeric.atlasKey),url=typeof stored==='string'?stored:get(stored,'dataUrl');
 const eligible=policy.atlas&&allowArt&&ctx.numeric.mode!=='text'&&str.length>0&&str.length<=24&&glyphs.test(str)&&!str.includes(' ')&&type.size>=policy.minAtlasPx;
 const image=!!(eligible&&atlasSafe(url));
 return freeze({owner:'v3',role,themeId:p.id,mode:image?'image-candidate':'text',source:image?'selected-theme-atlas':'theme-font',reason:image?'decode-required':!policy.atlas?'authoritative-text':ctx.numeric.mode==='text'?'user-text-mode':!allowArt?'art-not-requested':!eligible?'unsupported-token':'atlas-missing',text:str,accessibleText:str,type:{...type,fontFamily:ctx.numeric.fonts[type.font],tabular:true},...(image?{key:ctx.numeric.atlasKey,dataUrl:url}:{})});
}
export function resolveMedia(ctx,domain){
 const p=profile(ctx,domain);if(!p||!['dice','token','background'].includes(domain))return freeze({owner:'legacy',domain,source:'delegated'});
 return freeze({owner:'v3',domain,themeId:p.id,source:'profile',...p[domain],preserveSemanticColors:true,preserveGameArt:true});
}
export function describeContext(ctx){
 return freeze({gameId:ctx.gameId,recommended:ctx.recommended,mode:ctx.mode,settingsSource:ctx.settingsSource,components:Object.fromEntries(DOMAINS.map(d=>[d,{...ctx.components[d]}])),font:ctx.font,numeric:ctx.numeric,review:[...ctx.review]});
}
