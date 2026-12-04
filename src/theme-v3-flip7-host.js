// Explicit Stage 5 opt-in, not a settings migration or production default.
import {DOMAINS,THEME_IDS} from '../core/theme-v3-spec.js';
import {PREF_KEY,projectPreferences,setPreference,resolveThemeContext} from '../core/theme-v3-engine.js';
import {THEME_PREF_KEY} from '../core/theme-spec.js';
import {PILOT_KEY} from './theme-host.js';
import {loadPrefs} from '../core/fonts.js';
import {createV3Session} from './theme-v3-renderers.js';
import {attachV3GameRoles} from './theme-v3-game-roles.js';
export const V3_PILOT_GAMES=Object.freeze(['flip7','nothanks','skyjo','lama','azul','qwixx','flash-point']);
export async function attachFlip7V3Pilot({app,entry,root,ctx,isCurrent=()=>true,motionOptions={}}){
 if(!V3_PILOT_GAMES.includes(entry.id)||ctx.net||!isCurrent())return null;
 const requested=new URLSearchParams(root.ownerDocument.defaultView.location.search).get('themeV3');
 if(requested!=='auto'&&!THEME_IDS.includes(requested))return null;
 let session=null;
 try{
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
  const roles=attachV3GameRoles(root,entry.id,session);
  ctx.themeV3Roles=roles;
  ctx.ui={role:(node,id)=>{node.dataset.uiRole=id;return node}};
  return session;
 }catch(error){session?.dispose();delete ctx.themeV3;console.warn('Flip7 V3 pilot skipped',error);return null}
}
