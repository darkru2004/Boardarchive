import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DOMAINS,PROFILES,THEME_IDS,RECOMMENDED,NUMERIC_ROLES,TYPE} from '../core/theme-v3-spec.js';
import {defaultPrefs,normalizePrefs,setPreference,setEnabled,projectPreferences,resolveThemeContext,profile,roleDomain,resolveRole,resolveNumeric,resolveMedia,describeContext} from '../core/theme-v3-engine.js';
import {usesNativePresentation} from '../core/theme-spec.js';
const registry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games;
const ctx=(gameId='flip7',settings={},extra={})=>resolveThemeContext({gameId,registry,settings,...extra});
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};const ok=(v)=>{assert.ok(v);n++};
ok(registry.filter(g=>!usesNativePresentation(g)&&!g.retired&&!g.test&&!['agentdecker'].includes(g.id)).every(g=>THEME_IDS.includes(RECOMMENDED[g.id])));
for(const g of registry){
 const c=ctx(g.id),expected=usesNativePresentation(g)||g.retired||g.test||['agentdecker','mint-delivery'].includes(g.id)?null:RECOMMENDED[g.id];
 eq(c.recommended,usesNativePresentation(g)?null:RECOMMENDED[g.id]??null);
 for(const d of DOMAINS){eq(c.components[d].themeId,expected??null);eq(profile(c,d)?.id,expected??undefined)}
 ok(Object.isFrozen(c));ok(Object.isFrozen(c.components));
}
const base=defaultPrefs(),before=JSON.stringify(base);
for(const id of THEME_IDS){
 let p=setPreference(base,{value:id});
 const c=ctx('flip7',{v3:p});
 for(const d of DOMAINS)eq(profile(c,d).id,id);
 eq(c.numeric.atlasKey,'number:'+id+':atlas');eq(c.font.themeId,id);
 eq(resolveMedia(c,'dice').material,PROFILES[id].dice.material);eq(resolveMedia(c,'token').material,PROFILES[id].token.material);eq(resolveMedia(c,'background').material,PROFILES[id].background.material);
 eq(resolveRole(c,'panel-table').themeId,id);eq(resolveRole(c,'icon-home').themeId,id);
 for(const role of Object.keys(NUMERIC_ROLES)){const r=resolveNumeric(c,role,{value:123,allowArt:true});eq(r.mode,role==='card-face'?'identity':'text');if(role!=='card-face')eq(r.type.size,TYPE[role].size)}
}
eq(JSON.stringify(base),before);
let p=setPreference(base,{value:'modern'});
p=setPreference(p,{domain:'number',value:'retro'});
p=setPreference(p,{scope:'flip7',value:'casino'});
p=setPreference(p,{scope:'flip7',domain:'number',value:'industrial'});
let c=ctx('flip7',{v3:p});eq(c.components.number.themeId,'industrial');eq(c.components.ui.themeId,'casino');
p=setPreference(p,{scope:'flip7',domain:'number',value:'inherit'});eq(ctx('flip7',{v3:p}).components.number.themeId,'casino');
p=setPreference(p,{scope:'flip7',value:'inherit'});eq(ctx('flip7',{v3:p}).components.number.themeId,'retro');eq(ctx('flip7',{v3:p}).components.ui.themeId,'modern');
p=setPreference(p,{scope:'flip7',domain:'font',value:'off'});eq(ctx('flip7',{v3:p}).font,null);
eq(ctx('flip7',{v3:setEnabled(p,false)}).mode,'legacy');
eq(ctx('flip7',{pilot:{version:1,mode:'off'}}).mode,'legacy');
eq(ctx('flip7',{v3:defaultPrefs(),pilot:{version:1,mode:'off'}}).mode,'v3');
eq(ctx('fake',{v3:setPreference(base,{value:'casino'})}).mode,'legacy');
eq(ctx('mint-delivery',{v3:setPreference(base,{value:'casino'})}).mode,'legacy');
eq(ctx('agentdecker',{v3:setPreference(base,{value:'casino'})}).mode,'legacy');
let future=resolveThemeContext({gameId:'new-game',registry:[{id:'new-game'}]});eq(future.mode,'legacy');
future=resolveThemeContext({gameId:'new-game',registry:[{id:'new-game'}],settings:{v3:setPreference(base,{value:'modern'})}});eq(future.components.ui.themeId,null);eq(future.mode,'legacy');
const migrated=resolveThemeContext({gameId:'azul',registry:[{id:'azul',presentationMode:'native'}],settings:{v3:setPreference(base,{value:'modern'})}});eq(migrated.mode,'legacy');eq(migrated.components.ui.reason,'native');
for(const bad of [null,{}, {...base,schemaVersion:4},{...base,enabled:'true'},{...base,default:'garbage'},{...base,games:{constructor:'casino'}},{...base,components:{all:{number:'auto'},games:{}}}]){
 eq(normalizePrefs(bad),null);eq(ctx('flip7',{v3:bad}).mode,'legacy');
}
eq(ctx('flip7',{v2:{schemaVersion:99}}).mode,'legacy');
const v2={schemaVersion:2,default:'off',games:{},components:{all:{},games:{flip7:{ui:'classic',number:'casino',font:'vintage'}}}};
const v2json=JSON.stringify(v2);c=ctx('flip7',{v2});eq(c.settingsSource,'v2-projection');eq(c.components.ui.themeId,'classic');eq(c.components.font.themeId,'vintage');eq(c.components.token.themeId,null);eq(JSON.stringify(v2),v2json);ok(c.review.length);
c=ctx('flip7',{legacyUi:{default:'classic',games:{}}});eq(c.components.ui.themeId,'classic');eq(c.components.number.themeId,'casino');eq(c.components.font.themeId,'casino');
c=ctx('flip7',{legacyUi:{default:'off',games:{}}});eq(c.mode,'legacy');
c=ctx('flip7',{legacyUi:{default:'auto',games:{flip7:'off'}}});eq(c.mode,'legacy');
c=ctx('flip7',{legacyUi:{default:'classic',games:{flip7:'auto'}}});eq(c.components.ui.themeId,'casino');
c=ctx('flip7',{legacyUi:{default:'off',games:{flip7:'auto'}}});eq(c.components.ui.themeId,'casino');
c=ctx('flip7',{pilot:{version:1,gameId:'flip7',themeId:'retro'}});for(const d of DOMAINS)eq(c.components[d].themeId,'retro');
eq(ctx('ticket-to-ride').components.number.themeId,'industrial');eq(ctx('ticket-to-ride').components.font.themeId,'industrial');
const fontPrefs={flip7:{body:'gamebody',title:'gametitle'},'_theme:casino':{body:'casinobody',title:'casinotitle'},'_theme:classic':{body:'wrongtheme'},_all:{body:'globalbody',title:'globaltitle'}};
const fJSON=JSON.stringify(fontPrefs);c=ctx('flip7',{}, {fontPrefs});eq(c.font.body.candidates.map(x=>x.id),['gamebody','casinobody','globalbody']);eq(c.font.display.candidates.map(x=>x.id),['gametitle','gamebody','casinotitle','casinobody','globaltitle','globalbody']);eq(JSON.stringify(fontPrefs),fJSON);
const orig=ctx('flip7',{}, {fontPrefs:{_all:{mode:'original',body:'globalbody'}}});eq(orig.font.automatic,false);eq(orig.font.body.fallback,null);eq(orig.font.body.candidates[0].id,'globalbody');
const img={dataUrl:'data:image/png;base64,AAAA',d:8,slices:[20,20,20,20]};
const records=new Map([['skin:theme-classic:button-primary',img],['skin:theme-casino:panel-player',img],['skin:all:panel-player',img],['skin:flip7:panel-player',img],['skin:ui-common:icon-home',img]]);
eq(resolveRole(c,'button-primary',{records}).mode,'procedural');eq(resolveRole(c,'panel-player',{records}).source,'user-game');
records.delete('skin:flip7:panel-player');eq(resolveRole(c,'panel-player',{records}).source,'user-global');records.delete('skin:all:panel-player');eq(resolveRole(c,'panel-player',{records}).source,'user-theme');
eq(resolveRole(c,'icon-home',{records}).source,'user-common-icon');eq(resolveRole(c,'bad',{records}).owner,'none');eq(roleDomain('panel-table'),'ui');eq(roleDomain('avatar-active'),'avatar');eq(roleDomain('bubble-speech'),'bubble');
ok(!Object.isFrozen(img));ok(!Object.isFrozen(img.slices));
const builtins={'skin:theme-casino:button-primary':{url:'assets/ui/rc1/casino/button-primary.webp',d:8,slices:[20,20,20,20]},'skin:theme-classic:panel-player':{url:'assets/ui/rc1/classic/panel-player.webp'},'skin:ui-common:icon-settings':{url:'assets/ui/rc1/classic/icon-settings.webp'}};
eq(resolveRole(c,'button-primary',{builtins}).mode,'builtin');eq(resolveRole(c,'panel-player',{builtins}).mode,'procedural');eq(resolveRole(c,'icon-settings',{builtins}).mode,'procedural');ok(!Object.isFrozen(builtins['skin:theme-casino:button-primary'].slices));
const atlases=new Map([['number:classic:atlas',img.dataUrl],['number:casino:atlas',img.dataUrl]]);
for(const role of ['score-total','score-round','score-final','health','attack','defense','resource'])eq(resolveNumeric(c,role,{value:126,atlasRecords:atlases,allowArt:true}).mode,'text');
for(const role of ['score-target','score-projected','count','turn','deck-remaining','objective','progress'])eq(resolveNumeric(c,role,{value:126,atlasRecords:atlases,allowArt:true}).mode,'text');
eq(resolveNumeric(ctx('flip7',{}, {presentationPrefs:{numberDefault:'text'}}),'score-total',{value:126,atlasRecords:atlases,allowArt:true}).mode,'text');
eq(resolveNumeric(c,'delta',{value:'+26',atlasRecords:atlases,allowArt:true}).mode,'image-candidate');
eq(resolveNumeric(c,'delta',{value:'+26',atlasRecords:new Map([['number:classic:atlas',img.dataUrl]]),allowArt:true}).mode,'text');
eq(resolveNumeric(c,'delta',{value:'+26',atlasRecords:atlases}).mode,'text');
eq(resolveNumeric(c,'delta',{value:'+26 pts',atlasRecords:atlases,allowArt:true}).mode,'text');
eq(resolveNumeric(c,'delta',{value:'+26',atlasRecords:atlases,allowArt:true}).accessibleText,'+26');
eq(resolveNumeric(c,'delta',{value:NaN,atlasRecords:atlases,allowArt:true}).text,'—');
eq(resolveNumeric(ctx('flip7',{}, {presentationPrefs:{numberDefault:'text'}}),'delta',{value:26,atlasRecords:atlases,allowArt:true}).mode,'text');
eq(resolveNumeric(c,'card-face',{value:8,atlasRecords:atlases,allowArt:true}).owner,'game');
eq(resolveNumeric(c,'unknown',{value:8}).owner,'none');
eq(resolveMedia(c,'token').preserveSemanticColors,true);eq(resolveMedia(c,'dice').preserveGameArt,true);
ok(!JSON.stringify(describeContext(c)).includes('data:image'));ok(Object.isFrozen(describeContext(c)));
console.log('V3 Stage 3 resolver checks:',n);
