// Stage 5 released Flip7-only pilot, default AUTO. No settings migration.
import {DOMAINS,THEME_IDS,GEOMETRY} from '../../sdk/core/theme-v3-spec.js';
import {PREF_KEY,projectPreferences,setPreference,resolveThemeContext} from '../../sdk/core/theme-v3-engine.js';
import {THEME_PREF_KEY} from '../../sdk/core/theme-spec.js';
import {PILOT_KEY} from '../../sdk/src/theme-host.js';
import {loadPrefs} from '../../sdk/core/fonts.js';
import {createV3Session} from '../../sdk/src/theme-v3-renderers.js';
import {prepareMasterTrial,masterRequest} from '../../sdk/src/theme-master-bridge.js';
export async function attachFlip7V3Pilot({app,entry,root,ctx,isCurrent=()=>true,motionOptions={},master:resolved}){
 if(entry.id!=='flip7'||!isCurrent())return null;
 const route={entry,root,network:!!ctx.net};
 const master=resolved===undefined?await prepareMasterTrial({app,...route}):resolved;
 // V4 OFF/invalid/partial OFF uses the existing base path, not another automatic engine.
 if(!master&&(ctx.net||masterRequest(route)))return null;
 const requested=new URLSearchParams(root.ownerDocument.defaultView.location.search).get('themeV3')??'auto';
 if(!master&&requested!=='auto'&&!THEME_IDS.includes(requested))return null;
 let session=null;
 try{
  if(master){
   // Reuse the existing Flip7 view/number renderer without a second decision or paint owner.
   const context={...master.context,schemaVersion:3,mode:'v3',geometry:GEOMETRY,components:Object.fromEntries(DOMAINS.map(d=>[d,{...master.context.components[d],owner:'v3'}]))};
   session=createV3Session({context,app,document:root.ownerDocument,motionOptions,master:true});
   ctx.themeV3=session;ctx.themeMaster=master.context;
   root.setAttribute('data-ba-theme-master','4');root.setAttribute('data-ba-theme-id',master.context.themeId);
   const dispose=session.dispose;session.dispose=()=>{dispose();root.removeAttribute('data-ba-theme-master');root.removeAttribute('data-ba-theme-id');delete ctx.themeMaster;};
   session.attachScope(root);const result=await session.ready;
   if(!isCurrent()||!result?.numbers){session.dispose();delete ctx.themeV3;return null;}
   return session;
  }
  const raw=root.ownerDocument.defaultView.localStorage.getItem(PILOT_KEY);
  const settings={v3:await app.storage.get('settings',PREF_KEY),v2:await app.storage.get('settings',THEME_PREF_KEY),legacyUi:app.uiKitPrefs,pilot:raw===null?undefined:JSON.parse(raw)};
  const fontPrefs=await loadPrefs(app.storage);
  const registry=app.allGames||app.games;
  const options={gameId:entry.id,registry,settings,fontPrefs,presentationPrefs:app.presentationPrefs};
  let context=resolveThemeContext(options);
  if(DOMAINS.some(d=>context.components[d].owner!=='v3'))return null;
  if(requested!=='auto'){
   const p=projectPreferences(settings).prefs;
   context=resolveThemeContext({...options,settings:{v3:setPreference(p,{scope:entry.id,value:requested})}});
  }
  if(DOMAINS.some(d=>context.components[d].owner!=='v3')||!isCurrent())return null;
  session=createV3Session({context,app,document:root.ownerDocument,motionOptions});
  ctx.themeV3=session;
  session.attachScope(root);
  const result=await session.ready;
  if(!isCurrent()||!result?.numbers){session.dispose();delete ctx.themeV3;return null}
  return session;
 }catch(error){session?.dispose();delete ctx.themeV3;console.warn('Flip7 V3 pilot skipped',error);return null}
}
