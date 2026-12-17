// Stage 8: registry-driven automatic recommendation, never mutates preferences or game data.
import {THEME_IDS,RECOMMENDED,AUTO_EXCLUDED,normalizeThemeId,usesNativePresentation} from './theme-spec.js';

const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!['constructor','prototype','all'].includes(id);
// Recommendation and renderer readiness are separate concepts.
export const AUTO_RENDER_HOLD=Object.freeze(['mint-delivery']);
export function automaticThemeRow(game,legacyPrefs){
 const id=game?.id;
 const recommended=validId(id)&&!usesNativePresentation(game)&&own(RECOMMENDED,id)?RECOMMENDED[id]:null;
 const gameChoice=own(legacyPrefs?.games,id)?legacyPrefs.games[id]:undefined;
 const requested=gameChoice===undefined?(legacyPrefs?.default??'auto'):gameChoice;
 let reason='recommended',themeId=recommended;
 if(validId(id)&&usesNativePresentation(game)){reason='native';themeId=null}
 else if(!validId(id)||!recommended||AUTO_EXCLUDED.includes(id)){reason=AUTO_EXCLUDED.includes(id)?'excluded':'unregistered';themeId=null}
 else if(game.retired||game.test){reason='inactive';themeId=null}
 else if(requested==='off'){reason='user-off';themeId=null}
 else if(requested!=='auto'){reason=normalizeThemeId(requested)?'user-choice':'invalid-choice';themeId=null}
 else if(AUTO_RENDER_HOLD.includes(id)){reason='renderer-hold';themeId=null}
 // Native V2 games need no legacy CLASSIC opt-in. Explicit OFF/choice above still wins.
 return {gameId:id,recommended,themeId,reason,requested,explicit:requested!=='auto'};
}
export function automaticThemePlan(games,legacyPrefs){
 if(!Array.isArray(games))throw Error('game registry required');
 const seen=new Set();
 const rows=games.map(game=>{
  if(!validId(game?.id)||seen.has(game.id))throw Error('invalid or duplicate game ID');
  seen.add(game.id);return automaticThemeRow(game,legacyPrefs);
 });
 const counts=Object.fromEntries(THEME_IDS.map(id=>[id,rows.filter(r=>r.recommended===id).length]));
 return {rows,counts,total:rows.length,recommended:rows.filter(r=>r.recommended).length,eligible:rows.filter(r=>r.themeId).length,excluded:rows.filter(r=>r.reason==='excluded').length,unregistered:rows.filter(r=>r.reason==='unregistered').map(r=>r.gameId),orphanRecommendations:Object.keys(RECOMMENDED).filter(id=>!seen.has(id))};
}
export function automaticPilotChoice(app,id,choice){
 if(choice?.version!==1||choice.mode!=='auto')return choice;
 const game=app.games?.find(g=>g.id===id);
 if(!game||usesNativePresentation(game))return null;
 const row=automaticThemeRow(game,app.uiKitPrefs);
 return row.themeId?{version:1,gameId:id,themeId:row.themeId}:null;
}
