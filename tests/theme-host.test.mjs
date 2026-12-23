import assert from 'node:assert/strict';
import {normalizePilot,readPilot,writePilot,pilotEligible,pilotPrefs,hasLegacyUserSkin,preserveLegacyRole,themeBuiltins,PILOT_KEY} from '../sdk/src/theme-host.js';
import {resolveDesign} from '../sdk/core/theme-engine.js';
const app={games:['nothanks','qwixx','ticket-to-ride','mint-delivery','loveletter'].map(id=>({id})),uiKitPrefs:{default:'auto',games:{}},skinRecs:new Map(),portraits:new Map()};
const select={version:1,gameId:'nothanks',themeId:'casino'};
const records=new Map(),storage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
assert.deepEqual(readPilot(storage),{version:1,mode:'auto'});assert.deepEqual(writePilot(select,storage),select);assert.deepEqual(readPilot(storage),select);assert.equal(records.size,1);assert.ok(records.has(PILOT_KEY));writePilot(null,storage);assert.equal(readPilot(storage),null);
for(const raw of [null,{}, {...select,version:2},{...select,gameId:'constructor'},{...select,themeId:'bogus'}])assert.equal(normalizePilot(raw),null);
assert.throws(()=>writePilot({},storage));assert.equal(pilotEligible(app,'nothanks'),true);assert.equal(pilotEligible(app,'mint-delivery'),false);assert.equal(pilotEligible(app,'loveletter'),false);assert.equal(pilotEligible(app,'unknown'),false);
assert.equal(pilotPrefs(app,'qwixx',select),null);
let p=pilotPrefs(app,'nothanks',select),d=resolveDesign(p,'nothanks');for(const c of Object.values(d.components))assert.equal(c.themeId,'casino');
app.skinRecs.set('skin:all:button-off',{dataUrl:'example'});assert.equal(hasLegacyUserSkin(app,'nothanks'),true);p=pilotPrefs(app,'nothanks',select);d=resolveDesign(p,'nothanks');for(const c of ['ui','icon','avatar','bubble'])assert.equal(d.components[c].themeId,'casino');assert.equal(d.components.dice.themeId,'casino');
app.skinRecs.clear();app.portraits.set('number:vintage:atlas','data:image/png;base64,AAAA');
p=pilotPrefs(app,'ticket-to-ride',{...select,gameId:'ticket-to-ride',themeId:'industrial'},{'_theme:vintage':{body:'abc'}});d=resolveDesign(p,'ticket-to-ride');assert.equal(d.components.number.themeId,'industrial');assert.equal(d.components.font.themeId,'vintage');assert.equal(d.components.ui.themeId,'industrial');
app.uiKitPrefs.games.nothanks='off';assert.equal(pilotEligible(app,'nothanks'),false);assert.equal(pilotPrefs(app,'nothanks',select),null);
console.log('Theme host pilot contract passed');

import {resolveRoleAsset} from '../sdk/core/theme-engine.js';
const img={dataUrl:'data:image/png;base64,AAAA'};
app.uiKitPrefs={default:'auto',games:{}};app.skinRecs=new Map([['skin:theme-classic:button-primary',img],['skin:all:panel-player',img],['skin:ui-common:icon-home',img]]);
p=pilotPrefs(app,'nothanks',select);d=resolveDesign(p,'nothanks');
assert.equal(resolveRoleAsset(d,'button-primary',{records:app.skinRecs,builtins:themeBuiltins('casino')}).mode,'procedural');
assert.equal(resolveRoleAsset(d,'panel-player',{records:app.skinRecs,builtins:themeBuiltins('casino')}).source,'user-global');
assert.equal(resolveRoleAsset(d,'icon-home',{records:app.skinRecs,builtins:themeBuiltins('casino')}).source,'user-common-icon');
assert.equal(resolveRoleAsset(d,'icon-settings',{records:app.skinRecs,builtins:themeBuiltins('casino')}).mode,'procedural');
assert.equal(preserveLegacyRole(app,'nothanks','button-primary'),false);
assert.ok(Object.keys(themeBuiltins('classic')).length>0);assert.equal(Object.keys(themeBuiltins('casino')).length,0);

// Installed legacy atlas must not choose the theme for a V2 session.
import {resolveNumberAsset} from '../sdk/core/theme-engine.js';
assert.equal(resolveNumberAsset(d,app.portraits).mode,'text');
const atlasDesign=resolveDesign(pilotPrefs(app,'ticket-to-ride',{version:1,gameId:'ticket-to-ride',themeId:'industrial'}),'ticket-to-ride');
app.portraits.set('number:industrial:atlas','data:image/png;base64,AAAA');
assert.equal(resolveNumberAsset(atlasDesign,app.portraits).key,'number:industrial:atlas');
