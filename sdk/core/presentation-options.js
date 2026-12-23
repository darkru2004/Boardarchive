import {registeredArtNumber,coverSource} from './art-slot.js';
// Presentation policies only: never mutate game rules, imported assets or save games.
export const PRESENTATION_KEY='presentationPrefs';
const own=(o,k)=>o&&Object.hasOwn(o,k);
const gameId=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v)&&!['constructor','prototype'].includes(v);
const themeId=v=>['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage'].includes(v);
const mode=v=>v==='auto'||v==='text';
export const DICE_SPEEDS=Object.freeze([0.5,1,1.5,2]);
export const normalizeDiceSpeed=value=>DICE_SPEEDS.includes(value)?value:1;
export const diceSpeedFor=(prefs,networkStart=null)=>normalizeDiceSpeed(networkStart===null?prefs?.diceSpeed:networkStart?.options?.diceSpeed);
export function normalizePresentationPrefs(input){
 const p={numberDefault:'auto',numberGames:{},bgmThemes:{},diceSpeed:normalizeDiceSpeed(input?.diceSpeed)};
 if(mode(input?.numberDefault))p.numberDefault=input.numberDefault;
 for(const [k,v] of Object.entries(input?.numberGames||{}))if(gameId(k)&&mode(v))p.numberGames[k]=v;
 for(const [k,v] of Object.entries(input?.bgmThemes||{}))if(themeId(k)&&gameId(v))p.bgmThemes[k]=v;
 return p;
}
export const numberMode=(prefs,id)=>own(prefs?.numberGames,id)&&mode(prefs.numberGames[id])?prefs.numberGames[id]:mode(prefs?.numberDefault)?prefs.numberDefault:'auto';
export function setNumberMode(prefs,scope,value){
 const p=normalizePresentationPrefs(prefs);
 if(scope==='all'){if(mode(value))p.numberDefault=value;}
 else if(gameId(scope)){if(value==='inherit')delete p.numberGames[scope];else if(mode(value))p.numberGames[scope]=value;}
 return p;
}
export function setThemeBgm(prefs,theme,source){
 const p=normalizePresentationPrefs(prefs);if(!themeId(theme))return p;
 if(gameId(source))p.bgmThemes[theme]=source;else delete p.bgmThemes[theme];
 return p;
}
// Only main can inherit a deliberately selected theme track. Scene and outcome cues never inherit.
// SEALED owns its narrative music; it is excluded as both an inheritor and a source.
export function bgmScopes(prefs,id,theme,slot,knownIds=[]){
 const out=[id],source=own(prefs?.bgmThemes,theme)?prefs.bgmThemes[theme]:null;
 if(slot==='bgm.main'&&id!=='sealed'&&source&&source!=='sealed'&&knownIds.includes(source)&&source!==id&&source!=='all')out.push(source);
 if(id!=='all')out.push('all');return out;
}
export async function loadPresentationPrefs(app){app.presentationPrefs=normalizePresentationPrefs(await app.storage.get('settings',PRESENTATION_KEY));return app.presentationPrefs;}
export async function savePresentationPrefs(app,next){const p=normalizePresentationPrefs(next);await app.storage.put('settings',PRESENTATION_KEY,p);app.presentationPrefs=p;return p;}
// Registered storage capacity is not a required art list or a quality score.
export function assetInventory(games,portraits){
 const rows=games.map(g=>{const source=coverSource(g,portraits);return {id:g.id,cover:source!=='none',coverSource:source,groups:0,filled:0,complete:0,partial:0,slots:0,images:0};});
 const by=new Map(rows.map(r=>[r.id,r])),defs=new Map(games.map(g=>[g.id,new Map((g.art?.groups||[]).map(x=>[x.id,x.max]))])),seen=new Map();
 for(const r of rows){const groups=defs.get(r.id);r.groups=groups.size;r.slots=[...groups.values()].reduce((a,n)=>a+(Number.isSafeInteger(n)&&n>0?n:0),0);seen.set(r.id,new Map());}
 for(const [key,value] of portraits||[]){
  if(!value||typeof key!=='string')continue;
  const m=/^art:([^:]+):([^:]+):(\d+)$/.exec(key);if(!m)continue;
  const [,id,group]=m,max=defs.get(id)?.get(group),n=registeredArtNumber(key,'art:'+id+':'+group+':',max);
  if(!Number.isSafeInteger(max)||n===null||!by.has(id))continue;
  const groupMap=seen.get(id);if(!groupMap.has(group))groupMap.set(group,new Set());groupMap.get(group).add(n);
 }
 for(const r of rows){for(const [group,ids] of seen.get(r.id)){r.images+=ids.size;r.filled++;if(ids.size===defs.get(r.id).get(group))r.complete++;else r.partial++;}}
 return rows;
}
