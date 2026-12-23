// THEME ENGINE V2 — pure decision layer. No DOM, storage writes or game state.
import {THEME_SPEC_VERSION,THEME_PROFILES,THEME_COMPONENTS,LEGACY_ALIASES,RECOMMENDED,AUTO_EXCLUDED,normalizeThemeId} from './theme-spec.js';
import {ROLES,ICONS,normalizeKitRecord,kitKey,themeKey,iconKey,themeFor as legacyThemeFor} from './ui-kit.js';

const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const get=(o,k)=>obj(o)&&own(o,k)?o[k]:undefined;
const safeId=id=>typeof id==='string'&&id.length<=80&&/^[a-z0-9][a-z0-9-]*$/.test(id)&&!['constructor','prototype','all'].includes(id);
const valid=(v,kind)=>typeof v==='string'&&(!!normalizeThemeId(v)||v==='off'||(kind!=='component'&&v==='auto')||(kind!=='default'&&v==='inherit'));
const pick=(o,k,kind)=>{const v=get(o,k);return valid(v,kind)?v:undefined};
const entries=o=>obj(o)?Object.entries(o):[];
const cleanComponents=o=>Object.fromEntries(THEME_COMPONENTS.flatMap(k=>{const v=pick(o,k,'component');return v&&v!=='inherit'?[[k,v]]:[]}));
const freeze=o=>{if(obj(o)||Array.isArray(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};

// No silent migration. Null means old/missing/unknown schema: delegate to the old system.
export function normalizeThemePrefs(raw){
 if(get(raw,'schemaVersion')!==THEME_SPEC_VERSION)return null;
 const games=Object.fromEntries(entries(get(raw,'games')).filter(([id,v])=>safeId(id)&&valid(v,'game')&&v!=='inherit'));
 const src=get(raw,'components');
 const all=cleanComponents(get(src,'all'));
 const byGame=Object.fromEntries(entries(get(src,'games')).filter(([id])=>safeId(id)).map(([id,v])=>[id,cleanComponents(v)]).filter(([,v])=>Object.keys(v).length));
 return {schemaVersion:THEME_SPEC_VERSION,default:pick(raw,'default','default')||'auto',games,components:{all,games:byGame}};
}
export function defaultThemePrefs(){return {schemaVersion:THEME_SPEC_VERSION,default:'auto',games:{},components:{all:{},games:{}}}}
export function setThemePreference(raw,{gameId='all',component=null,value}={}){
 const p=normalizeThemePrefs(raw);
 if(!p)throw new Error('V2 settings required; migration is separate');
 if(gameId!=='all'&&!safeId(gameId))throw new Error('invalid game ID');
 if(component!==null&&!THEME_COMPONENTS.includes(component))throw new Error('invalid component');
 const kind=component!==null?'component':gameId==='all'?'default':'game';
 if(!valid(value,kind))throw new Error('invalid theme choice');
 // New choices use canonical IDs. Existing alias values are preserved on unrelated edits.
 const v=normalizeThemeId(value)||value;
 if(component===null){
  if(gameId==='all')p.default=v;
  else if(v==='inherit')delete p.games[gameId];else p.games[gameId]=v;
 }else{
  const scope=gameId==='all'?p.components.all:(p.components.games[gameId]||{});
  if(v==='inherit')delete scope[component];else scope[component]=v;
  if(gameId!=='all'){if(Object.keys(scope).length)p.components.games[gameId]=scope;else delete p.components.games[gameId]}
 }
 return p;
}

function autoChoice(gameId){
 if(AUTO_EXCLUDED.includes(gameId))return {themeId:null,source:'auto-excluded'};
 if(safeId(gameId)&&own(RECOMMENDED,gameId))return {themeId:RECOMMENDED[gameId],source:'recommended'};
 return {themeId:null,source:'unregistered-auto'};
}
function choice(p,gameId,component){
 const candidates=[
  [get(get(p.components.games,gameId),component),'game-component'],
  [get(p.games,gameId),'game'],
  [get(p.components.all,component),'global-component'],
  [p.default,'global']
 ];
 const [requested,scope]=candidates.find(([v])=>v&&v!=='inherit')||['auto','default'];
 if(requested==='auto'){const a=autoChoice(gameId);return {...a,scope,requested,enabled:!!a.themeId}}
 if(requested==='off')return {themeId:null,requested,source:scope,scope,enabled:false};
 const themeId=normalizeThemeId(requested);
 return {themeId,requested,source:scope,scope,enabled:!!themeId};
}
export function resolveDesign(raw,gameId,{legacyPrefs}={}){
 const id=safeId(gameId)?gameId:null,p=normalizeThemePrefs(raw);
 if(!p){
  const legacyUiTheme=id?legacyThemeFor(legacyPrefs,id):null;
  return freeze({schemaVersion:null,mode:'legacy',gameId:id,legacyUiTheme,components:Object.fromEntries(THEME_COMPONENTS.map(k=>[k,{enabled:false,themeId:null,requested:null,source:'legacy-delegated',scope:null}]))});
 }
 const components=Object.fromEntries(THEME_COMPONENTS.map(k=>[k,id?choice(p,id,k):{enabled:false,themeId:null,requested:null,source:'invalid-game',scope:null}]));
 return freeze({schemaVersion:THEME_SPEC_VERSION,mode:'v2',gameId:id,components});
}
export function profileFor(design,component){
 if(!THEME_COMPONENTS.includes(component)||design?.mode!=='v2')return null;
 const c=get(design.components,component);
 return c?.enabled&&own(THEME_PROFILES,c.themeId)?THEME_PROFILES[c.themeId]:null;
}

export function componentForRole(id){
 if(ICONS.includes(id))return 'icon';
 if(!own(ROLES,id))return null;
 if(id.startsWith('avatar-'))return 'avatar';
 if(id.startsWith('bubble-'))return 'bubble';
 return 'ui';
}
function themeCandidates(c){
 const out=[];
 if(normalizeThemeId(c.requested)===c.themeId&&c.requested!==c.themeId)out.push(c.requested);
 out.push(c.themeId);
 for(const [alias,id] of Object.entries(LEGACY_ALIASES))if(id===c.themeId)out.push(alias);
 return [...new Set(out)];
}
const read=(records,key)=>typeof records?.get==='function'?records.get(key):undefined;
const descriptor=(mode,source,extra={})=>({mode,source,...extra});
// Returns a single owner. Renderer must not overlay legacy data-skin and role frames.
// Data URL format/limits are checked by existing normalizer; decoding belongs to adapter.
export function resolveRoleAsset(design,id,{records,builtins,legacyOverrides=false}={}){
 const component=componentForRole(id);
 if(!component)return descriptor('none','unknown-role');
 if(design?.mode!=='v2')return descriptor('legacy','legacy-delegated');
 const c=get(design.components,component);
 if(!c?.enabled||!own(THEME_PROFILES,c.themeId))return descriptor('off','component-off');
 const def=get(ROLES,id),keys=[];
 if(def){
  for(const scope of [design.gameId,'all']){
   if(scope!=='all'&&!safeId(scope))continue;
   keys.push([kitKey(scope,id),scope==='all'?'user-global':'user-game',false]);
   if(legacyOverrides&&def.legacy)keys.push([kitKey(scope,def.legacy),scope==='all'?'user-legacy-global':'user-legacy-game',true]);
  }
  for(const t of themeCandidates(c))keys.push([themeKey(t,id),'user-theme',false]);
 }else keys.push([iconKey(id),'user-common-icon',false]);
 for(const [key,source,legacy] of keys){
  const record=normalizeKitRecord(read(records,key),id,{legacy});
  if(record)return descriptor('image',source,{key,legacy,record});
 }
 // Trusted built-in manifest supplied by adapter. Only exact local UI asset paths.
 const key=def?themeKey(c.themeId,id):iconKey(id),builtin=get(builtins,key);
 if(obj(builtin)&&typeof builtin.url==='string'&&/^sdk\/assets\/ui\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(builtin.url)){
  return descriptor('builtin','builtin',{key,record:{...builtin,slices:Array.isArray(builtin.slices)?[...builtin.slices]:undefined}});
 }
 return descriptor('procedural','profile-fallback',{themeId:c.themeId,role:id});
}
const atlasSafe=url=>typeof url==='string'&&url.length<=2*1024*1024&&/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(url);
export function resolveNumberAsset(design,records){
 if(design?.mode!=='v2')return descriptor('legacy','legacy-delegated');
 const c=get(design.components,'number');
 if(!c?.enabled||!own(THEME_PROFILES,c.themeId))return descriptor('off','component-off');
 const key='number:'+c.themeId+':atlas',stored=read(records,key);
 const url=typeof stored==='string'?stored:get(stored,'dataUrl');
 return atlasSafe(url)?descriptor('image','user-atlas',{key,dataUrl:url,themeId:c.themeId}):descriptor('text','font-fallback',{themeId:c.themeId,font:THEME_PROFILES[c.themeId].font.display});
}
