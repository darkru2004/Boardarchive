import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultMasterPrefs,readMasterPreferences,chooseMasterTheme,enableMaster,clearCompatibilityPin,resolveMaster,masterProfile,numberArtPolicy,DOMAINS,RECOMMENDED} from '../core/theme-master.js';
const registry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url))).games;
const resolve=(gameId,settings={},extra={})=>resolveMaster({gameId,registry,settings,...extra});
test('registry recommendations use a single profile and preserve game-owned geometry',()=>{
 for(const g of registry.filter(g=>!usesNativePresentation(g)&&!g.retired&&!g.test&&RECOMMENDED[g.id]&&g.id!=='mint-delivery')){
  const c=resolve(g.id);
  assert.equal(c.themeId,RECOMMENDED[g.id],g.id);
  assert.equal(c.mode,'v4');
  for(const d of DOMAINS){assert.equal(masterProfile(c,d).id,c.themeId);assert.equal(c.components[d].owner,'v4');}
  assert.equal(c.preserveLayout,true);assert.equal(c.preserveGameArt,true);assert.equal('geometry' in c,false);
 }
});
test('game choice and master off apply consistently without mutating settings',()=>{
 const p=defaultMasterPrefs();const q=chooseMasterTheme(p,{scope:'ticket-to-ride',value:'vintage'});
 assert.deepEqual(p.games,{});
 assert.equal(resolve('ticket-to-ride',{v4:q}).themeId,'vintage');
 assert.equal(resolve('flip7',{v4:enableMaster(q,false)}).mode,'legacy');
 assert.equal(resolve('flip7',{v4:chooseMasterTheme(q,{scope:'flip7',value:'off'})}).mode,'legacy');
});
test('legacy font pins are preserved but V4 follows UI theme',()=>{
 const old={schemaVersion:2,default:'auto',games:{},components:{all:{font:'vintage'},games:{}}};
 const p=readMasterPreferences({v2:old}).prefs;
 const c=resolve('ticket-to-ride',{v4:p});
 assert.equal(c.themeId,'industrial');assert.equal(c.components.font.themeId,'industrial');
 assert.deepEqual(c.compatibilityPins,[]);assert.equal(p.components.all.font,'vintage');
 assert.equal(resolve('ticket-to-ride',{v4:clearCompatibilityPin(p,{domain:'font'})}).components.font.themeId,'industrial');
 assert.equal(old.components.all.font,'vintage');
});
test('malformed V4 and legacy explicit off never silently become AUTO',()=>{
 assert.equal(readMasterPreferences({v4:{schemaVersion:4},legacyUi:{default:'auto'}}).status,'blocked');
 assert.equal(resolve('flip7',{v4:{schemaVersion:4}}).mode,'legacy');
 assert.equal(resolve('flip7',{pilot:{version:1,mode:'off'}}).mode,'legacy');
 assert.equal(resolve('agentdecker').mode,'legacy');
 assert.equal(resolve('mint-delivery').mode,'legacy');
});
test('same decision for host and guest inputs; no storage writes or mutation',()=>{
 const settings={v4:chooseMasterTheme(defaultMasterPrefs(),{scope:'all',value:'classic'})};
 const before=JSON.stringify(settings);
 assert.deepEqual(resolve('flip7',settings,{network:true}),resolve('flip7',settings,{network:false}));
 assert.equal(JSON.stringify(settings),before);
});
test('static numeric text and card identities are protected even when effect is requested',()=>{
 for(const role of ['score-total','score-final','health','resource','count','attack','defense'])assert.equal(numberArtPolicy({role,effect:true,temporary:true}),'font');
 for(const role of ['card-face','card-cost','card-score','component-art','banknote','tile'])assert.equal(numberArtPolicy({role,effect:true,temporary:true}),'game-art');
 assert.equal(numberArtPolicy({role:'delta',effect:true,temporary:true}),'fx-atlas-eligible');
 assert.equal(numberArtPolicy({role:'delta',effect:true}),'font');
});

import {rendererPrefs,prepareMasterTrial,MASTER_TRIAL_GAMES,readMasterInputs,saveMasterChoice} from '../src/theme-master-bridge.js';
import {resolveDesign} from '../core/theme-engine.js';
test('V4 bridge projects the exact decisions into a single compatible paint renderer',()=>{
 for(const gameId of MASTER_TRIAL_GAMES){
  const c=resolve(gameId,{v4:chooseMasterTheme(defaultMasterPrefs(),{scope:gameId,value:'classic'})});
  const p=rendererPrefs(c),d=resolveDesign(p,gameId);
  for(const [domain,value] of Object.entries(d.components))assert.equal(value.themeId,c.components[domain].themeId);
 }
 assert.equal(rendererPrefs(resolve('flip7',{v4:enableMaster(defaultMasterPrefs(),false)})),null);
});
test('default and explicit routing read only, honor OFF and preserve unverified titles',async()=>{
 const root={ownerDocument:{defaultView:{location:{search:'?themeV4=classic'},localStorage:{getItem:()=>null}}}};
 const app={games:registry,storage:{get:async()=>undefined,put:async()=>{throw Error('must not write')}},uiKitPrefs:{default:'auto',games:{}}};
 const c=await prepareMasterTrial({app,entry:{id:'skyjo'},root});
 assert.equal(c.context.themeId,'classic');
 assert.equal((await prepareMasterTrial({app,entry:{id:'flip7'},root})).context.themeId,'classic');
 assert.equal(await prepareMasterTrial({app,entry:{id:'project-l'},root}),null);
 root.ownerDocument.defaultView.localStorage.getItem=()=>JSON.stringify({version:1,mode:'off'});
 assert.equal(await prepareMasterTrial({app,entry:{id:'skyjo'},root}),null);
 root.ownerDocument.defaultView.localStorage.getItem=()=>null;
 root.ownerDocument.defaultView.location.search='';
 assert.equal((await prepareMasterTrial({app,entry:{id:'skyjo'},root})).context.themeId,RECOMMENDED.skyjo);
 assert.equal((await prepareMasterTrial({app,entry:{id:'skyjo'},root,network:true})).context.themeId,RECOMMENDED.skyjo);
 assert.equal((await prepareMasterTrial({app,entry:{id:'uno'},root,network:true})).context.themeId,RECOMMENDED.uno);
 assert.equal((await prepareMasterTrial({app,entry:{id:'flip7'},root,network:true})).context.themeId,RECOMMENDED.flip7);
 root.ownerDocument.defaultView.location.search='?themeV4=classic';
 assert.equal((await prepareMasterTrial({app,entry:{id:'flip7'},root,network:true})).context.themeId,'classic');
 root.ownerDocument.defaultView.location.search='?themeV4=off';
 assert.equal(await prepareMasterTrial({app,entry:{id:'skyjo'},root}),null);
 root.ownerDocument.defaultView.location.search='?themeV3=casino';
 assert.equal(await prepareMasterTrial({app,entry:{id:'flip7'},root}),null);
});

import {commonBackground,MASTER_TEXTURES} from '../core/theme-master.js';
import {THEME_IDS,usesNativePresentation} from '../core/theme-spec.js';
test('all ten shared WebP textures are reused with procedural fallback and no geometry',()=>{
 const ids=new Set(Object.values(MASTER_TEXTURES).flatMap(x=>[x.table,x.ui]));assert.equal(ids.size,10);
 for(const id of ids){const bytes=readFileSync(new URL('../assets/common/backgrounds/'+id+'.webp',import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');}
 for(const id of THEME_IDS){const p=commonBackground(id);assert.equal(p.themeId,id);assert.ok(p.image.includes('gradient('));assert.ok(p.image.includes('/'+p.asset));assert.ok(!p.image.includes('undefined'));assert.equal(Object.isFrozen(p),true);}
 assert.equal(commonBackground('unknown'),null);
});
test('saved trial uses selected theme without changing old settings',async()=>{
 const settings={v4:chooseMasterTheme(defaultMasterPrefs(),{scope:'skyjo',value:'nature'})};
 const root={ownerDocument:{defaultView:{location:{search:'?themeV4=saved'},localStorage:{getItem:()=>null}}}};
 const app={games:registry,storage:{get:async(_,key)=>key==='themeMasterV4Prefs'?settings.v4:undefined,put:async()=>{throw Error('must not write')}},uiKitPrefs:{default:'auto',games:{}}};
 assert.equal((await prepareMasterTrial({app,entry:{id:'skyjo'},root})).context.themeId,'nature');
});

import {masterFinish,masterAssignmentRows} from '../core/theme-master.js';
import {contrastReport} from '../core/theme-v3-spec.js';
test('all ten V4 finishes are complete, distinct, and have readable palette contrast',()=>{
 const finishes=THEME_IDS.map(id=>masterFinish(id));
 assert.equal(new Set(finishes.map(p=>p.panel+'|'+p.button+'|'+p.radius)).size,10);
 for(const p of finishes){assert.equal(typeof p.panel,'string');assert.equal(typeof p.button,'string');for(const k of ['panel','log','button','primary','danger','bubble']){assert.ok(p[k].includes('/'+p.asset),k);assert.ok(p[k].includes('gradient('),k);}assert.ok(p.shadow);assert.ok(contrastReport(p.themeId).every(r=>r.pass),p.themeId);}
 assert.equal(masterFinish('unknown'),null);
});
test('registry assignment separates recommended from tested and held games',()=>{
 const rows=masterAssignmentRows(registry,MASTER_TRIAL_GAMES);
 assert.equal(rows.length,registry.length);assert.equal(rows.filter(r=>r.status==='trial').length,registry.filter(g=>!usesNativePresentation(g)&&MASTER_TRIAL_GAMES.includes(g.id)).length);
 for(const row of rows){if(row.status!=='hold')assert.ok(row.themeId);if(row.status==='trial')assert.ok(MASTER_TRIAL_GAMES.includes(row.gameId));}
 assert.equal(rows.find(r=>r.gameId==='mint-delivery').status,'hold');
 assert.equal(rows.find(r=>r.gameId==='agentdecker').status,'hold');
 console.log('V4 registry',JSON.stringify({total:rows.length,trial:rows.filter(r=>r.status==='trial').length,pending:rows.filter(r=>r.status==='pending').length,hold:rows.filter(r=>r.status==='hold').map(r=>r.gameId),themes:Object.fromEntries(THEME_IDS.map(id=>[id,rows.filter(r=>r.recommended===id).length]))}));
});

import {masterRoleMap} from '../src/theme-master-roles.js';
test('V4 role bridges are opt-in allowlists, not blanket button painting',()=>{
 for(const id of ['labyrinth','las-vegas','suzume-jong','yahtzee','draftosaurus','cascadia','cant-stop','7-wonders-duel','duel-middle-earth','machi-koro-2','railroad-ink','palm-island','food-chain-island','for-northwood','tiny-towns']){
  const m=masterRoleMap(id);assert.ok(m.selector,id);assert.equal(m.role({matches:()=>false}),null);assert.ok(!m.selector.split(',').some(s=>s.trim()==='button')); 
 }
 assert.equal(masterRoleMap('project-l').selector,'');assert.equal(masterRoleMap('unknown').role({matches:()=>true}),null);
});

test('persisted master OFF and per-game OFF prevent V4 in default and explicit trials',async()=>{
 const root={ownerDocument:{defaultView:{location:{search:''},localStorage:{getItem:()=>null}}}};
 let saved=enableMaster(defaultMasterPrefs(),false);
 const app={games:registry,storage:{get:async(_,key)=>key==='themeMasterV4Prefs'?saved:undefined},uiKitPrefs:{default:'auto',games:{}}};
 assert.equal(await prepareMasterTrial({app,entry:{id:'uno'},root,network:true}),null);
 saved=chooseMasterTheme(defaultMasterPrefs(),{scope:'flip7',value:'off'});
 assert.equal(await prepareMasterTrial({app,entry:{id:'flip7'},root}),null);
 root.ownerDocument.defaultView.location.search='?themeV4=classic';
 assert.equal(await prepareMasterTrial({app,entry:{id:'flip7'},root}),null);
});

test('all connected registry entries use the same default decision on both presentation paths',async()=>{
 const {MASTER_NETWORK_DEFAULT}=await import('../src/theme-master-bridge.js');
 const ids=registry.filter(g=>!g.retired&&!g.test&&g.net?.guests>=1&&MASTER_TRIAL_GAMES.includes(g.id)&&g.id!=='lobo-77'&&!usesNativePresentation(g)).map(g=>g.id).sort();
 assert.deepEqual([...MASTER_NETWORK_DEFAULT].sort(),ids);
 // Frozen LOBO77 deliberately retains its pre-V4 network renderer.
 assert.equal(MASTER_NETWORK_DEFAULT.includes('lobo-77'),false);
 const root={ownerDocument:{defaultView:{location:{search:''},localStorage:{getItem:()=>null}}}};
 const app={games:registry,storage:{get:async()=>undefined,put:async()=>{throw Error('unexpected write')}},uiKitPrefs:{default:'auto',games:{}}};
 for(const id of ids){
  const a=await prepareMasterTrial({app,entry:{id},root});
  const b=await prepareMasterTrial({app,entry:{id},root,network:true});
  assert.deepEqual(b,a,id);
 }
});

test('saved V4 ignores damaged legacy pilot and no longer reads old decisions',async()=>{
 const p=chooseMasterTheme(defaultMasterPrefs(),{scope:'skyjo',value:'nature'});
 const reads=[];const app={games:registry,storage:{get:async(_,k)=>{reads.push(k);return p;}}};
 const storage={getItem:()=>{throw Error('old storage unavailable')}};
 assert.deepEqual(await readMasterInputs(app,storage),{v4:p});
 assert.deepEqual(reads,['themeMasterV4Prefs']);
 const root={ownerDocument:{defaultView:{location:{search:'?themeV4=auto'},localStorage:storage}}};
 assert.equal((await prepareMasterTrial({app,entry:{id:'skyjo'},root})).context.themeId,RECOMMENDED.skyjo);
 assert.equal(p.games.skyjo,'nature');
});
test('explicit pin release preserves disabled master, other pins and legacy settings',async()=>{
 let p=enableMaster(readMasterPreferences({v2:{schemaVersion:2,default:'auto',games:{},components:{all:{font:'vintage',number:'classic'},games:{}}}}).prefs,false);
 const app={storage:{get:async(_,k)=>{assert.equal(k,'themeMasterV4Prefs');return p},put:async(_,k,v)=>{assert.equal(k,'themeMasterV4Prefs');p=v}}};
 await saveMasterChoice(app,{clearDomain:'font'});
 assert.equal(p.enabled,false);assert.deepEqual(p.components.all,{number:'classic'});
});

test('new game role maps target controls, not card or board selectors',()=>{
 for(const [id,selector,role] of [['palm-island','.pi-footer > button.on','button-primary'],['palm-island','.pi-dock > button','button-secondary'],['food-chain-island','.fci-sea > button[data-action="end"]','button-primary'],['railroad-ink','.ri-actions > button','button-secondary'],['for-northwood','.nw-controls > button[data-options]','button-primary'],['tiny-towns','.tt-top > button','button-secondary']]){
  assert.equal(masterRoleMap(id).role({matches:s=>s.split(',').includes(selector)}),role,id);
 }
 assert.ok(!masterRoleMap('palm-island').selector.includes('.pi-list'));
});

test('P1.2 blends visible texture for every profile with role-specific contrast guards',()=>{
 for(const id of THEME_IDS){
  const p=masterFinish(id);assert.equal(p.blend,'normal,normal,'+(id==='nature'||id==='vintage'?'multiply':id==='casual'?'soft-light':'overlay')+',normal');assert.equal(p.lightBlend,'normal,normal,soft-light,normal');assert.equal(p.dangerBlend,'normal,normal,multiply,normal');
  assert.ok(parseInt(p.scale)>=480,id);assert.ok(parseInt(p.guards.panel.alpha,16)<180,id+' panel tint');assert.ok(parseInt(p.guards.button.alpha,16)<180,id+' button tint');
  for(const [role,g] of Object.entries(p.guards)){assert.ok(g.contrast>=4.5,id+' '+role+' '+g.contrast);assert.ok(p[role].includes(g.alpha),id+' '+role);}
 }
});

import {masterFrameKit,masterFrameVars,MASTER_FRAME_FAMILY} from '../core/theme-master.js';
test('P2 frame kit maps ten profiles to 35 actual hollow WebP assets without changing permanent roles',()=>{
 const seen=new Set();
 const roles=['button-normal','button-primary','button-secondary','button-danger','panel-standard','panel-player','panel-modal','panel-log','panel-table','bubble-speech','bubble-thought','counter-score','counter-resource','counter-health','decor-bar','avatar-frame','avatar-active','avatar-inactive','decor-divider','decor-corner'];
 for(const id of THEME_IDS){
  assert.ok(MASTER_FRAME_FAMILY[id]);
  for(const role of roles){
   const kit=masterFrameKit(id,role),vars=masterFrameVars(kit);assert.ok(kit,role);assert.ok(vars['--tm-frame-normal']);
   if(kit.kind==='button')assert.deepEqual(Object.keys(kit.assets),['normal','hover','pressed','selected','disabled']);
   for(const path of Object.values(kit.assets)){assert.match(path,/^assets\/ui\/v4-p2\/[a-z-]+\.webp$/);seen.add(path);}
  }
  for(const role of ['slot-card','slot-deck','icon-home','panel-screen','not-a-role'])assert.equal(masterFrameKit(id,role),null);
 }
 assert.equal(seen.size,35);
 for(const path of seen){const b=readFileSync(new URL('../'+path,import.meta.url));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');}
 assert.equal(masterFrameKit('unknown','button-normal'),null);
});

import {masterTypography,masterFontPrefs} from '../core/theme-master.js';
test('V4 typography ignores independent old font theme and game overrides',()=>{
 const saved=readMasterPreferences({v2:{schemaVersion:2,default:'auto',games:{},components:{all:{font:'modern'},games:{friday:{font:'retro'}}}}}).prefs;
 const fonts={friday:{body:'oldgame'},_all:{body:'oldglobal',mode:'original'},'_theme:vintage':{body:'vintagefont',title:'vintagetitle'}};
 const c=resolve('friday',{v4:saved},{fontPrefs:fonts});
 assert.equal(c.components.ui.themeId,'vintage');assert.equal(c.components.font.themeId,'vintage');
 assert.equal(c.typography,masterTypography('vintage'));assert.equal(c.font.body.candidates[0].id,'vintagefont');assert.equal(c.font.display.candidates[0].id,'vintagetitle');
 assert.deepEqual(Object.keys(masterFontPrefs(fonts)),['_theme:vintage']);assert.equal(saved.components.games.friday.font,'retro');
 for(const id of THEME_IDS){const t=masterTypography(id);assert.ok(t.body&&t.display&&t.weight);}
 assert.ok(masterRoleMap('friday').selector.includes('.fr-hud'));
});

import {surfaceProfile} from '../core/ui-surface.js';
test('Surface V1 is paint-only, uses existing themes and excludes game geometry',()=>{
 for(const id of THEME_IDS){
  for(const role of ['button-normal','button-primary','button-secondary','button-danger','panel-standard','panel-modal','panel-log','bubble-speech','bubble-thought','counter-score','counter-resource','counter-health']){
   const p=surfaceProfile(id,role);assert.ok(p);assert.ok(['wood','brass','soft'].includes(p.material));assert.ok(p.vars['--surface-rest']);assert.ok(Object.isFrozen(p.vars));
  }
  for(const role of ['panel-screen','panel-player','panel-table','slot-card','slot-deck','avatar-active','decor-bar','constructor'])assert.equal(surfaceProfile(id,role),null);
 }
 assert.equal(surfaceProfile('constructor','button-normal'),null);
});

test('Surface V1.1 expands the existing image rim without changing geometry',()=>{
 for(const id of THEME_IDS){const b=surfaceProfile(id,'button-primary'),p=surfaceProfile(id,'panel-modal'),c=surfaceProfile(id,'counter-score');assert.ok(parseInt(b.vars['--surface-rim'])>=9);assert.ok(parseInt(p.vars['--surface-rim'])>=10);assert.ok(parseInt(c.vars['--surface-rim'])>=6);assert.equal(b.vars['--surface-press-y'],'4px');assert.notEqual(b.vars['--surface-rest'],b.vars['--surface-pressed']);}
});

test('Surface V1.2 sidewall follows semantic face colour',()=>{for(const [role,token] of [['button-normal','surface'],['button-primary','accent'],['button-danger','danger'],['bubble-speech','bubble']]){const p=surfaceProfile('classic',role);assert.ok(p.vars['--surface-rest'].includes('--te-'+token));assert.ok(p.vars['--surface-rest'].includes('color-mix'));assert.ok(p.vars['--surface-radius']);}assert.equal(surfaceProfile('classic','button-primary').vars['--surface-press-y'],'4px');});

test('native ignores global and diagnostic themes without writing settings',async()=>{
 const {masterRequest}=await import('../src/theme-master-bridge.js');
 const root={ownerDocument:{defaultView:{location:{search:'?themeV4=classic'},localStorage:{getItem:()=>null}}}};
 const app={games:[],storage:{get:async()=>{throw Error('native must not read theme settings')},put:async()=>{throw Error('must not write')}}};
 for(const entry of [{id:'future-title'},{id:'azul',presentationMode:'native'}]){
  const settings={v4:chooseMasterTheme(defaultMasterPrefs(),{scope:'all',value:'classic'})};
  const c=resolveMaster({gameId:entry.id,registry:[entry],settings});
  assert.equal(c.mode,'legacy');assert.equal(c.components.ui.reason,'native');
  for(const network of [false,true]){assert.equal(masterRequest({entry,root,network}),null);assert.equal(await prepareMasterTrial({app,entry,root,network}),null);}
 }
});
