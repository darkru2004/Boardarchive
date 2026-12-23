import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, ROLE_IDS, ICONS, kitManifest, isKitKey, parseKitKey, normalizeKitRecord, resolveKitAsset, resolveKitButtonState, themeFor, setThemePref, MAX_IMAGE_CHARS } from '../sdk/core/ui-kit.js';
const png='data:image/png;base64,AAAA';
const img=(n)=>({dataUrl:'data:image/png;base64,'+n});
test('stable role counts and unique keys',()=>{assert.equal(ROLE_IDS.length,24);assert.equal(ICONS.length,24);assert.equal(new Set(THEMES.flatMap(t=>kitManifest(t).map(r=>r.key))).size,144)});
test('reserved namespaces reject invalid combinations',()=>{assert.ok(isKitKey('skin:theme-bad:button-primary'));assert.equal(parseKitKey('skin:theme-bad:button-primary'),null);assert.equal(parseKitKey('skin:theme-classic:icon-home'),null);assert.equal(parseKitKey('skin:ui-common:button-primary'),null);assert.equal(parseKitKey('skin:unknown:button-primary',new Set(['uno'])),null);assert.ok(parseKitKey('skin:uno:button-primary',new Set(['uno'])))});
test('metadata is bounded and unknown properties removed',()=>{const r=normalizeKitRecord({dataUrl:png,slices:[0,99,20,10],d:999,html:'evil'},'button-primary');assert.deepEqual(r,{dataUrl:png,slices:[5,45,20,10],d:24,trimmed:true});assert.equal(normalizeKitRecord('https://example.com/x.png','button-primary'),null);assert.equal(normalizeKitRecord('data:image/svg+xml;base64,AAAA','button-primary'),null);assert.equal(normalizeKitRecord('data:image/png;base64,'+'A'.repeat(MAX_IMAGE_CHARS),'button-primary'),null)});
test('override precedence and partial fallback',()=>{const r=new Map([['skin:theme-classic:button-primary',img('AAAA')],['skin:all:button',img('BBBB')],['skin:uno:button',img('CCCC')],['skin:uno:button-primary',img('DDDD')]]);assert.equal(resolveKitAsset(r,'uno','classic','button-primary').key,'skin:uno:button-primary');r.delete('skin:uno:button-primary');assert.equal(resolveKitAsset(r,'uno','classic','button-primary').key,'skin:uno:button');r.delete('skin:uno:button');assert.equal(resolveKitAsset(r,'uno','classic','button-primary').key,'skin:all:button');assert.equal(resolveKitAsset(r,'uno','classic','button-primary',{overrides:false}).key,'skin:theme-classic:button-primary');assert.equal(resolveKitAsset(r,'uno','classic','slot-card'),null);assert.equal(resolveKitAsset(r,'uno',null,'button-primary'),null)});
test('actual card skin not reused for empty slots',()=>{const r=new Map([['skin:all:card',img('AAAA')]]);assert.equal(resolveKitAsset(r,'uno','classic','slot-card'),null)});
test('common icons shared across all themes',()=>{const r=new Map([['skin:ui-common:icon-home',img('AAAA')]]);for(const t of THEMES)assert.equal(resolveKitAsset(r,'uno',t,'icon-home').key,'skin:ui-common:icon-home')});
test('preferences are opt-in, scoped, and resettable',()=>{assert.equal(themeFor({},'uno'),'classic');let p=setThemePref({},'all','classic');assert.equal(themeFor(p,'uno'),'classic');p=setThemePref(p,'uno','off');assert.equal(themeFor(p,'uno'),null);assert.equal(themeFor(p,'skyjo'),'classic');p=setThemePref(p,'uno','mystic');assert.equal(themeFor(p,'uno'),'mystic');p=setThemePref(p,'uno','inherit');assert.equal(themeFor(p,'uno'),'classic')});

test('legacy button states never cross scope or override new role artwork',()=>{const r=new Map([['skin:uno:button',img('AAAA')],['skin:all:button-down',img('BBBB')]]);const a=resolveKitAsset(r,'uno','classic','button-primary');assert.equal(resolveKitButtonState(r,a,'button-primary','down'),null);r.set('skin:uno:button-down',img('CCCC'));assert.equal(resolveKitButtonState(r,a,'button-primary','down').key,'skin:uno:button-down');r.set('skin:uno:button-primary',img('DDDD'));const b=resolveKitAsset(r,'uno','classic','button-primary');assert.equal(resolveKitButtonState(r,b,'button-primary','down'),null)});

import { applyUiKit, builtinUiUrl, disposeUiKit } from '../sdk/src/ui-kit.js';
import { importAssets } from '../sdk/core/assets.js';
function fakeRoot(){
 const attrs=new Map(),props=new Map();
 return {attrs,props,style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
}
test('DOM scope isolation, asset dedup and cleanup on off',()=>{
 const a=fakeRoot(),b=fakeRoot();
 const app={uiKitPrefs:{default:'classic',games:{uno:'off'}},skinRecs:new Map([['skin:all:button',img('AAAA')],['skin:all:button-down',img('BBBB')]])};
 const x=applyUiKit(app,'agentdecker',a,{builtins:false});assert.equal(x.theme,'classic');assert.equal(x.assets.size,4);
 assert.equal([...a.props.keys()].filter(k=>k.startsWith('--uik-url-')).length,2);
 assert.equal(a.attrs.get('data-ui-assets').includes('button-primary-down'),true);
 assert.equal(applyUiKit(app,'uno',b).theme,null);assert.equal(b.attrs.has('data-ui-theme'),false);assert.equal(a.attrs.has('data-ui-theme'),true);
 applyUiKit(app,'agentdecker',a,{theme:null});assert.equal(a.props.size,0);assert.equal(a.attrs.size,0);
});
test('common asset import validates kit keys, strips metadata, and leaves legacy intact',async()=>{
 const records=new Map(),storage={put:async(store,k,v)=>{records.set(k,v);}};
 const ctx={games:new Map([['uno',{}]]),listOf:()=>({slots:[]})};
 const pack={format:'boardarchive-assets',schemaVersion:1,gameId:'all',images:{
  'skin:theme-classic:button-primary':{dataUrl:png,slices:[12,34,12,34],d:10,html:'no'},
  'skin:ui-common:icon-home':png,
  'skin:theme-wrong:button-primary':png,
  'skin:theme-classic:icon-home':png,
  'skin:all:button':{dataUrl:png,slice:30,d:10},
  'skin:unknown:button-primary':png}};
 const r=await importAssets(storage,pack,ctx);assert.equal(r.images,3);assert.equal(r.warnings.length,3);
 assert.deepEqual(records.get('skin:theme-classic:button-primary').slices,[12,34,12,34]);
 assert.equal(records.get('skin:theme-classic:button-primary').html,undefined);
 assert.equal(records.get('skin:all:button').slice,30);
});

test('pilot is automatic only when no explicit preference overrides it',()=>{
 assert.equal(themeFor({},'kingdomino'),'classic');
 assert.equal(themeFor({},'skyjo'),'classic');
 assert.equal(themeFor({},'agentdecker'),null);
 assert.equal(themeFor({default:'off'},'kingdomino'),null);
 assert.equal(themeFor({default:'auto',games:{kingdomino:'off'}},'kingdomino'),null);
 assert.equal(themeFor(setThemePref({},'uno','classic'),'kingdomino'),'classic');
 assert.equal(themeFor(setThemePref({default:'off'},'all','auto'),'kingdomino'),'classic');
});

test('migrated games do not double apply legacy UI skins',()=>{const a=fakeRoot(),app={uiKitPrefs:{default:'auto'},skinRecs:new Map([['skin:all:button',img('AAAA')]])};const x=applyUiKit(app,'skyjo',a,{builtins:false});assert.equal(x.theme,'classic');assert.equal(x.assets.size,0);applyUiKit(app,'skyjo',a,{theme:null})});

test('built-in CSS image URLs are absolute and rooted outside src, including repository subpaths',()=>{
 const root=fakeRoot(),app={uiKitPrefs:{default:'classic'},skinRecs:new Map()};
 const path='sdk/assets/ui/rc1/classic/button-primary.webp';
 const expected=new URL('../'+path, new URL('../sdk/src/ui-kit.js',import.meta.url)).href;
 assert.equal(builtinUiUrl(path),expected);
 assert.ok(!expected.includes('/src/assets/'));
 try {applyUiKit(app,'kingdomino',root,{ids:['button-primary']});assert.equal(root.props.get('--uik-button-primary-img'),'url("'+expected+'")');} finally {disposeUiKit(root)}
});
