import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {THEME_IDS,RECOMMENDED,AUTO_EXCLUDED} from '../sdk/core/theme-spec.js';
import {automaticThemePlan,automaticThemeRow,automaticPilotChoice} from '../sdk/core/theme-assignment.js';
import {normalizePilot,readPilot,writePilot,pilotPrefs} from '../sdk/src/theme-host.js';
import {resolveDesign} from '../sdk/core/theme-engine.js';
const registry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url)));
const games=[...registry.games,...(registry.archivedGames||[])].filter(g=>g.file);
const app={games,uiKitPrefs:{default:'auto',games:{}},skinRecs:new Map(),portraits:new Map()};
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};const ok=v=>{assert.ok(v);n++};
const p=automaticThemePlan(games,app.uiKitPrefs);
eq(p.total,games.length);eq(p.recommended,games.filter(g=>!AUTO_EXCLUDED.includes(g.id)).length);eq(p.excluded,games.filter(g=>AUTO_EXCLUDED.includes(g.id)).length);eq(p.eligible,games.filter(g=>!g.retired&&!g.test&&!AUTO_EXCLUDED.includes(g.id)&&g.id!=='mint-delivery').length);eq(p.unregistered,[]);eq(p.orphanRecommendations,[]);
eq(Object.values(p.counts).reduce((a,b)=>a+b,0),p.recommended);
for(const id of THEME_IDS)eq(p.counts[id],games.filter(g=>RECOMMENDED[g.id]===id).length);
const a={version:1,mode:'auto'};
for(const g of games){
 const row=p.rows.find(r=>r.gameId===g.id),choice=automaticPilotChoice(app,g.id,a);
 eq(row.recommended,RECOMMENDED[g.id]??null);
 if(g.retired||g.test||AUTO_EXCLUDED.includes(g.id)||g.id==='mint-delivery'){eq(choice,null);continue}
 eq(choice.themeId,RECOMMENDED[g.id]);const d=resolveDesign(pilotPrefs(app,g.id,choice),g.id);
 for(const c of Object.values(d.components))eq(c.themeId,RECOMMENDED[g.id]);
}
for(const v of ['off','classic','casual','modern','tactical','mystic']){
 const prefs={default:v,games:{}};
 eq(automaticThemePlan(games,prefs).eligible,0);
 eq(automaticThemeRow(games.find(g=>g.id==='nothanks'),prefs).reason,v==='off'?'user-off':'user-choice');
}
const mixed={default:'auto',games:{nothanks:'off',uno:'classic'}};
eq(automaticThemePlan(games,mixed).eligible,p.eligible-2);eq(automaticPilotChoice({...app,uiKitPrefs:mixed},'nothanks',a),null);eq(automaticPilotChoice({...app,uiKitPrefs:mixed},'uno',a),null);
eq(automaticThemeRow({id:'new-game'},app.uiKitPrefs).reason,'unregistered');
eq(automaticPilotChoice(app,'new-game',a),null);
assert.throws(()=>automaticThemePlan([games[0],games[0]],{}));n++;
eq(automaticThemeRow({id:'nothanks',retired:true},{}).reason,'inactive');
const tt=automaticPilotChoice(app,'ticket-to-ride',a);
eq(tt.themeId,'industrial');eq(resolveDesign(pilotPrefs(app,'ticket-to-ride',tt),'ticket-to-ride').components.number.themeId,'industrial');
app.portraits.set('number:vintage:atlas','data:image/png;base64,AAAA');
eq(resolveDesign(pilotPrefs(app,'ticket-to-ride',tt),'ticket-to-ride').components.number.themeId,'industrial');
eq(resolveDesign(pilotPrefs(app,'ticket-to-ride',tt,{'_theme:vintage':{title:'custom'}}),'ticket-to-ride').components.font.themeId,'vintage');
const rec=new Map(),storage={getItem:k=>rec.get(k),setItem:(k,v)=>rec.set(k,v),removeItem:k=>rec.delete(k)};
eq(readPilot(storage),a);eq(writePilot(a,storage),a);eq(readPilot(storage),a);eq(rec.size,1);eq(normalizePilot({version:2,mode:'auto'}),null);
writePilot(null,storage);eq(readPilot(storage),null);
console.log('theme automatic assignment checks passed:',n);
