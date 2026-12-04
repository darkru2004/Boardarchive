// Stage 7: read-only migration planning. No storage writer or automatic activation.
import {THEME_PREF_KEY,THEME_SPEC_VERSION,THEME_COMPONENTS,RECOMMENDED,AUTO_EXCLUDED} from './theme-spec.js';
import {normalizeThemePrefs,resolveDesign} from './theme-engine.js';
import {THEMES,themeFor as legacyUiTheme} from './ui-kit.js';
import {themeFor as legacyNumberTheme} from '../src/number-kit.js';
import {fontThemeFor as legacyFontTheme} from '../src/fontkit.js';
import {numberMode} from './presentation-options.js';
import {autoFontEnabled} from './fonts.js';

export const MIGRATION_BACKUP_KEY='themeEngineMigrationBackup';
export const SNAPSHOT_KEYS=Object.freeze(['uiKitPrefs','fontPrefs','presentationPrefs',THEME_PREF_KEY,MIGRATION_BACKUP_KEY]);
const LEGACY_KEYS=SNAPSHOT_KEYS.slice(0,3);
const FORMAT='boardarchive-theme-migration-v1';
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const idOK=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!['constructor','prototype','all'].includes(id);
const legacyChoice=v=>v==='auto'||v==='off'||THEMES.includes(v);
const clone=v=>structuredClone(v);
// Settings are JSON data. Reject unsupported/cyclic values instead of silently losing them.
function canonical(v,seen=new Set()){
 if(v===null||typeof v==='string'||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(!Array.isArray(v)&&!plain(v))throw Error('non-JSON setting');
 if(seen.has(v))throw Error('cyclic setting');seen.add(v);
 let out;
 if(Array.isArray(v)){
  if(Object.keys(v).length!==v.length)throw Error('sparse/extended array');
  out='['+v.map(x=>canonical(x,seen)).join(',')+']';
 }else out='{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],seen)).join(',')+'}';
 seen.delete(v);return out;
}
const same=(a,b)=>canonical(a)===canonical(b);
const absent=()=>({present:false});
function record(v){if(v===undefined)return absent();canonical(v);return {present:true,value:clone(v)}}
function checkedSnapshot(s){
 if(!plain(s)||!plain(s.entries)||!SNAPSHOT_KEYS.every(k=>own(s.entries,k)))throw Error('incomplete snapshot');
 const entries={};for(const k of SNAPSHOT_KEYS){const r=s.entries[k];if(!plain(r)||typeof r.present!=='boolean'||r.present!==own(r,'value'))throw Error('invalid snapshot entry '+k);entries[k]=r.present?record(r.value):absent();if(r.present&&!entries[k].present)throw Error('undefined setting '+k)}
 return {entries};
}
export function snapshotFromValues(values={}){
 if(!plain(values))throw Error('settings object required');
 return {entries:Object.fromEntries(SNAPSHOT_KEYS.map(k=>[k,record(own(values,k)?values[k]:undefined)]))};
}
// Existing storage API returns undefined for absence. Reads are sequential, not transactional.
// Activation must re-read under an exclusive transaction/lock in FINAL integration.
export async function readThemeSnapshot(storage){
 if(typeof storage?.get!=='function')throw Error('storage reader required');
 const values={};for(const k of SNAPSHOT_KEYS)values[k]=await storage.get('settings',k);
 return snapshotFromValues(values);
}
const val=(s,k)=>s.entries[k].present?s.entries[k].value:undefined;
const sortedIds=gameIds=>{
 if(!Array.isArray(gameIds)||!gameIds.length||gameIds.some(x=>!idOK(x)))throw Error('explicit game registry required');
 return [...new Set(gameIds)].sort();
};
function checkLegacyUi(raw){
 if(raw===undefined)return {default:'auto',games:{}};
 if(!plain(raw))throw Error('invalid legacy UI settings');
 const d=own(raw,'default')?raw.default:'auto',g=own(raw,'games')?raw.games:{};
 if(!legacyChoice(d)||!plain(g))throw Error('invalid legacy UI selection');
 for(const [id,v] of Object.entries(g))if(!idOK(id)||!legacyChoice(v))throw Error('invalid legacy game UI selection: '+id);
 return {default:d,games:g};
}
const componentPins=['ui','icon','avatar','bubble'];
const currentRegistry=()=>[...Object.keys(RECOMMENDED),...AUTO_EXCLUDED];
export function planThemeMigration(snapshot,{gameIds=currentRegistry()}={}){
 const before=checkedSnapshot(snapshot),ids=sortedIds(gameIds),prior=val(before,THEME_PREF_KEY);
 if(before.entries[THEME_PREF_KEY].present){
  const existing=normalizeThemePrefs(prior);
  return {status:existing?'already-v2':'blocked-v2',reason:'existing V2 key must not be overwritten',before,gameIds:ids};
 }
 if(before.entries[MIGRATION_BACKUP_KEY].present)return {status:'blocked-backup',reason:'previous backup must be archived explicitly',before,gameIds:ids};
 let ui;
 try{ui=checkLegacyUi(val(before,'uiKitPrefs'))}catch(e){return {status:'blocked-legacy',reason:e.message,before,gameIds:ids}}
 const p={schemaVersion:THEME_SPEC_VERSION,default:'off',games:{},components:{all:{},games:{}}};
 const unknown=Object.keys(ui.games).filter(id=>!ids.includes(id)).sort();
 const rows=[];
 for(const id of [...ids,...unknown]){
  const registered=ids.includes(id);
  const u=legacyUiTheme(ui,id);
  // Keep raw legacy alias in component choice so old theme-specific skin wins.
  const explicit=own(ui.games,id)?ui.games[id]:ui.default;
  const pins=Object.fromEntries(componentPins.map(k=>[k,u||'off']));
  if(registered){pins.number=legacyNumberTheme(id);pins.font=legacyFontTheme(id)}
  p.components.games[id]=pins;
  rows.push({gameId:id,registered,ui:u||'off',uiSource:own(ui.games,id)?'game':'global',uiRequested:explicit,
   uiGenerated:explicit==='auto',number:pins.number||null,font:pins.font||null,
   numberMode:numberMode(val(before,'presentationPrefs'),id),fontAuto:autoFontEnabled(val(before,'fontPrefs')),
   background:'off',dice:'off'});
 }
 const candidate=normalizeThemePrefs(p);
 return {status:'ready',before,gameIds:ids,candidate,rows,unknownGameIds:unknown,
  notes:['Existing settings and all assets remain untouched.','Background and dice OFF delegate to original renderers.','Generated compatibility pins are not user overrides; stage 8 may replace only with explicit approval.']};
}
// Returns operations, never executes them. The caller must atomically compare and write at FINAL.
export function prepareThemeActivation(plan,freshSnapshot){
 if(plan?.status!=='ready')return {status:'blocked',reason:'no ready plan',operations:[]};
 const fresh=checkedSnapshot(freshSnapshot);
 if(!same(plan.before,fresh))return {status:'stale',reason:'settings changed after preview',operations:[]};
 const rebuilt=planThemeMigration(fresh,{gameIds:plan.gameIds});
 if(rebuilt.status!=='ready'||!same(plan.candidate,rebuilt.candidate))return {status:'blocked',reason:'candidate differs from reviewed plan',operations:[]};
 const backup={format:FORMAT,before:clone(fresh),candidate:clone(rebuilt.candidate),gameIds:[...rebuilt.gameIds],rows:clone(rebuilt.rows)};
 return {status:'ready',operations:[
  {store:'settings',key:MIGRATION_BACKUP_KEY,op:'put',value:backup},
  {store:'settings',key:THEME_PREF_KEY,op:'put',value:clone(rebuilt.candidate)}
 ]};
}
// Roll back only our V2 key; retain backup for audit. Never erase later user changes.
export function prepareThemeRollback(snapshot){
 const s=checkedSnapshot(snapshot),b=val(s,MIGRATION_BACKUP_KEY);
 if(!plain(b)||b.format!==FORMAT||!plain(b.before)||!plain(b.candidate)||!Array.isArray(b.gameIds))return {status:'blocked',reason:'no recognized migration backup',operations:[]};
 let rebuilt;try{const old=checkedSnapshot(b.before);rebuilt=planThemeMigration(old,{gameIds:b.gameIds});if(rebuilt.status!=='ready'||!same(rebuilt.candidate,b.candidate))throw Error('backup mismatch')}catch{return {status:'blocked',reason:'invalid migration backup',operations:[]}}
 if(!s.entries[THEME_PREF_KEY].present)return {status:'already-legacy',operations:[]};
 if(!same(val(s,THEME_PREF_KEY),b.candidate))return {status:'changed-v2',reason:'V2 preferences edited; export/review before rollback',operations:[]};
 return {status:'ready',operations:[{store:'settings',key:THEME_PREF_KEY,op:'delete'}],
  retained:LEGACY_KEYS.concat(MIGRATION_BACKUP_KEY)};
}
export function migrationParity(plan){
 if(plan?.status!=='ready')return [];
 return plan.rows.map(r=>{const d=resolveDesign(plan.candidate,r.gameId),expected={...Object.fromEntries(componentPins.map(k=>[k,r.ui==='off'?null:({tactical:'industrial',mystic:'mystery'}[r.ui]||r.ui)])),number:r.number,font:r.font,background:null,dice:null};
  return {gameId:r.gameId,ok:THEME_COMPONENTS.every(k=>d.components[k].themeId===expected[k])}});
}
