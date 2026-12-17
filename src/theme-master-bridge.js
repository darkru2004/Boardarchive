// V4 rollout bridge. One decision, existing role renderer; not a second paint layer.
import {resolveMaster,readMasterPreferences,chooseMasterTheme,enableMaster,clearCompatibilityPin,PREF_KEY,DOMAINS,masterFontPrefs} from '../core/theme-master.js';
import {THEME_PREF_KEY,THEME_SPEC_VERSION,THEME_COMPONENTS,THEME_IDS,usesNativePresentation} from '../core/theme-spec.js';
import {PREF_KEY as V3_KEY} from '../core/theme-v3-engine.js';
import {loadPrefs} from '../core/fonts.js';
export const MASTER_TRIAL_GAMES=Object.freeze(['nothanks','splendor','patchwork','qwirkle','skyjo','lama','six-nimmt','sushigo','azul','bohnanza','ohanami','kingdomino','regicide-inferno','sprawlopolis','friday','maquis','exploding-kittens','uno','the-game','point-salad','thirteen-clues','sealed','flash-point','embalming-girl','onirim','qwixx','orchard','grove','forage','ticket-to-ride','flip7','labyrinth','las-vegas','suzume-jong','yahtzee','draftosaurus','cascadia','cant-stop','7-wonders-duel','duel-middle-earth','machi-koro-2','railroad-ink','palm-island','food-chain-island','for-northwood','fox-in-the-forest-duet','tiny-towns','ono-99','lobo-77','dos','harmonies']);
export function rendererPrefs(context){
 if(context?.mode!=='v4'||!context.themeId||DOMAINS.some(d=>context.components[d]?.owner!=='v4'))return null;
 return {schemaVersion:THEME_SPEC_VERSION,default:context.themeId,games:{},components:{all:Object.fromEntries(THEME_COMPONENTS.map(d=>[d,context.components[d].themeId])),games:{}}};
}
export async function readMasterInputs(app,storage=globalThis.localStorage){
 const v4=await app.storage.get('settings',PREF_KEY);
 // A present V4 record is the sole source of truth, including malformed V4.
 // Legacy storage is consulted only when there is no V4 record.
 if(v4!==undefined)return {v4};
 const v3=await app.storage.get('settings',V3_KEY);
 if(v3!==undefined)return {v3};
 const raw=storage?.getItem('ba_theme_v2_pilot');
 return {v3,v2:await app.storage.get('settings',THEME_PREF_KEY),legacyUi:app.uiKitPrefs,pilot:raw==null?undefined:JSON.parse(raw)};
}
// Explicit cohort: registry contract checks that every supported connected title is covered.
export const MASTER_NETWORK_DEFAULT=Object.freeze(["nothanks","kingdomino","splendor","sprawlopolis","exploding-kittens","uno","the-game","sushigo","flip7","skyjo","lama","six-nimmt","point-salad","thirteen-clues","flash-point","embalming-girl","qwixx","patchwork","bohnanza","azul","ticket-to-ride","ohanami","qwirkle","labyrinth","las-vegas","suzume-jong","yahtzee","draftosaurus","7-wonders-duel","duel-middle-earth","cascadia","cant-stop","machi-koro-2","railroad-ink","harmonies"]);
export function masterRequest({entry,root,network=false}){
 if(usesNativePresentation(entry)||!MASTER_TRIAL_GAMES.includes(entry.id))return null;
 const query=new URLSearchParams(root.ownerDocument.defaultView.location.search);
 const requested=query.get('themeV4');
 if(requested!==null)return requested==='auto'||requested==='saved'||THEME_IDS.includes(requested)?requested:null;
 // Keep explicit old-engine diagnostic links working, including Flip7 V3 OFF.
 if(query.has('themeV3'))return null;
 return !network||MASTER_NETWORK_DEFAULT.includes(entry.id)?'saved':null;
}
export async function prepareMasterTrial({app,entry,root,network=false}){
 const requested=masterRequest({entry,root,network});if(!requested)return null;
 const win=root.ownerDocument.defaultView;
 try{
  const settings=await readMasterInputs(app,win.localStorage),projection=readMasterPreferences(settings);
  if(!projection.prefs)return null;
  const input={gameId:entry.id,registry:app.allGames||app.games,fontPrefs:await loadPrefs(app.storage),presentationPrefs:app.presentationPrefs};
  let context=resolveMaster({...input,settings});
  // No preview over an explicit OFF, excluded game or partial domain opt-out.
  if(!rendererPrefs(context))return null;
  if(requested!=='saved'){
   const prefs=chooseMasterTheme(projection.prefs,{scope:entry.id,value:requested});
   context=resolveMaster({...input,settings:{v4:prefs}});
  }
  const prefs=rendererPrefs(context);
  return prefs?{context,prefs,fontPrefs:masterFontPrefs(input.fontPrefs)}:null;
 }catch(error){console.warn('V4 trial settings unavailable',error);return null}
}

// Explicit user edit only; old settings and asset records are never rewritten.
export async function saveMasterChoice(app,{scope='all',value,enabled=true,clearDomain}={}){
 if(scope!=='all'&&(!MASTER_TRIAL_GAMES.includes(scope)||usesNativePresentation((app.allGames||app.games||[]).find(g=>g.id===scope))))throw Error('시험 대상이 아닙니다.');
 const projection=readMasterPreferences(await readMasterInputs(app));
 if(!projection.prefs)throw Error('기존 설정을 먼저 확인해야 합니다.');
 let prefs=projection.prefs;
 if(value!==undefined)prefs=chooseMasterTheme(prefs,{scope,value});
 if(clearDomain!==undefined)prefs=clearCompatibilityPin(prefs,{scope,domain:clearDomain});
 // Pin-only edits must not silently re-enable an explicitly disabled master.
 if(clearDomain===undefined||value!==undefined)prefs=enableMaster(prefs,enabled);
 await app.storage.put('settings',PREF_KEY,prefs);
 return prefs;
}
