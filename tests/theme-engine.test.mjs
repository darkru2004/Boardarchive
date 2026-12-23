import {THEME_IDS,THEME_COMPONENTS,RECOMMENDED,AUTO_EXCLUDED} from '../sdk/core/theme-spec.js';
import {ROLE_IDS,ICONS,themeFor} from '../sdk/core/ui-kit.js';
import {defaultThemePrefs,normalizeThemePrefs,setThemePreference,resolveDesign,profileFor,componentForRole,resolveRoleAsset,resolveNumberAsset} from '../sdk/core/theme-engine.js';
let count=0;
const ok=(v,label)=>{if(!v)throw Error(label);count++};
const eq=(a,b,label)=>ok(JSON.stringify(a)===JSON.stringify(b),label);
const throws=(fn,label)=>{let caught=false;try{fn()}catch{caught=true}ok(caught,label)};
const base=defaultThemePrefs(),change=(p,value,gameId='all',component=null)=>setThemePreference(p,{gameId,component,value});
const comp=(p,id='nothanks',k='ui')=>resolveDesign(p,id).components[k];
const legacyCases=[undefined,null,{},[],{schemaVersion:1},{schemaVersion:3},{schemaVersion:'2'}];
for(const raw of legacyCases){for(const id of [...Object.keys(RECOMMENDED),...AUTO_EXCLUDED]){const d=resolveDesign(raw,id,{legacyPrefs:{default:'auto'}});ok(d.mode==='legacy'&&d.legacyUiTheme===themeFor({default:'auto'},id),id+' legacy');ok(Object.values(d.components).every(x=>!x.enabled),id+' delegated');}}
for(const id of Object.keys(RECOMMENDED)){const d=resolveDesign(base,id);for(const k of THEME_COMPONENTS){eq(d.components[k].themeId,RECOMMENDED[id],id+' '+k);eq(d.components[k].source,'recommended','source');ok(Object.isFrozen(d.components[k]),'frozen');}}
for(const id of AUTO_EXCLUDED){ok(Object.values(resolveDesign(base,id).components).every(x=>!x.enabled&&x.source==='auto-excluded'),'excluded '+id);eq(comp(change(base,'retro'),id).themeId,'retro','explicit choice works');}
eq(comp(base,'future-game').source,'unregistered-auto','new game default safe');
eq(comp(change(base,'modern'),'future-game').themeId,'modern','new game manual');
for(const id of [null,undefined,{},'__proto__','constructor','all','BAD ID'])ok(Object.values(resolveDesign(change(base,'classic'),id).components).every(x=>!x.enabled),'invalid ID');
for(const k of THEME_COMPONENTS){
 for(const t of THEME_IDS){
  let p=change(base,t);eq(comp(p,'nothanks',k).themeId,t,'global');
  p=change(p,'nature','all',k);eq(comp(p,'nothanks',k).themeId,'nature','global component');
  p=change(p,'mystery','nothanks');eq(comp(p,'nothanks',k).themeId,'mystery','game overrides global component');
  p=change(p,'retro','nothanks',k);eq(comp(p,'nothanks',k).themeId,'retro','game component');
  p=change(p,'off','nothanks',k);ok(!comp(p,'nothanks',k).enabled,'component off');
  p=change(p,'inherit','nothanks',k);eq(comp(p,'nothanks',k).themeId,'mystery','component inherit');
  p=change(p,'auto','nothanks');eq(comp(p,'nothanks',k).themeId,'casino','game auto bypass global');
  p=change(p,'inherit','nothanks');eq(comp(p,'nothanks',k).themeId,'nature','game inherit');
  p=change(p,'inherit','all',k);eq(comp(p,'nothanks',k).themeId,t,'global component inherit');
 }
}
let p=change(base,'off');ok(THEME_COMPONENTS.every(k=>!comp(p,'nothanks',k).enabled),'global off');p=change(p,'modern','nothanks','number');eq(comp(p,'nothanks','number').themeId,'modern','explicit component overrides off');ok(!comp(p).enabled,'other off');p=change(p,'classic','nothanks');eq(comp(p).themeId,'classic','explicit game overrides off');
const hostile=JSON.parse('{"schemaVersion":2,"default":"__proto__","games":{"constructor":"classic","__proto__":"retro","nothanks":"tactical","uno":"invalid","future-game":"inherit"},"components":{"all":{"number":"farm","ui":"auto","bad":"classic"},"games":{"__proto__":{"ui":"retro"},"nothanks":{"font":"mystic","bubble":"inherit","ui":"off"}}}}');
const before=JSON.stringify(hostile),clean=normalizeThemePrefs(hostile);
eq(clean.default,'auto','bad default');eq(Object.keys(clean.games),['nothanks'],'safe keys');eq(clean.games.nothanks,'tactical','raw alias preserved');eq(comp(hostile,'nothanks','font').themeId,'mystery','alias normalized');eq(comp(hostile,'nothanks','number').themeId,'industrial','game before global component');ok(!comp(hostile).enabled,'component off');eq(JSON.stringify(hostile),before,'no mutate');
const edited=change(hostile,'classic','uno');eq(edited.games.nothanks,'tactical','alias retained on other edits');eq(JSON.stringify(hostile),before,'edit immutable');
const inherited=Object.create({schemaVersion:2,default:'casino'});ok(normalizeThemePrefs(inherited)===null,'inherited schema ignored');
throws(()=>change(undefined,'classic'),'missing schema cannot edit');throws(()=>change(base,'auto','all','ui'),'component auto invalid');throws(()=>change(base,'inherit'),'global inherit invalid');throws(()=>change(base,'x'),'unknown theme');throws(()=>change(base,'classic','__proto__'),'unsafe game');throws(()=>change(base,'classic','all','constructor'),'unsafe component');eq(change(base,'farm').default,'nature','new alias canonical');
eq(profileFor(resolveDesign(base,'nothanks'),'dice').id,'casino','profile');ok(profileFor(resolveDesign(change(base,'off'),'nothanks'),'dice')===null,'off profile');
for(const role of ROLE_IDS)ok(['ui','avatar','bubble'].includes(componentForRole(role)),role);for(const role of ICONS)eq(componentForRole(role),'icon',role);eq(componentForRole('__proto__'),null,'invalid role');
const png='data:image/png;base64,AAAA',webp='data:image/webp;base64,BBBB',jpg='data:image/jpeg;base64,CCCC';
const d=resolveDesign(change(base,'classic'),'nothanks'),role='panel-player',rec=new Map(),bi={'skin:theme-classic:panel-player':{url:'sdk/assets/ui/rc1/classic/panel-player.webp',d:10,slices:[12,12,12,12]},'skin:ui-common:icon-home':{url:'sdk/assets/ui/rc1/common/icon-home.webp'}};
const asset=(opts={})=>resolveRoleAsset(d,role,{records:rec,builtins:bi,...opts});
eq(asset().source,'builtin','built-in');rec.set('skin:theme-classic:panel-player',{dataUrl:png});eq(asset().source,'user-theme','theme user');rec.set('skin:all:panel-player',{dataUrl:webp});eq(asset().source,'user-global','global user');rec.set('skin:nothanks:panel-player',{dataUrl:png,d:999,slices:[-1,99,18,20]});eq(asset().source,'user-game','game user');eq(asset().record.d,24,'clamped d');eq(asset().record.slices,[5,45,18,20],'clamped slices');
const snap=JSON.stringify([...rec]);asset();eq(JSON.stringify([...rec]),snap,'asset immutable');rec.set('skin:nothanks:panel-player',{dataUrl:'javascript:alert(1)'});eq(asset().source,'user-global','invalid game record fallback');rec.set('skin:nothanks:panel',{dataUrl:jpg});eq(asset().source,'user-global','legacy opt in only');eq(asset({legacyOverrides:true}).source,'user-legacy-game','single legacy owner');
rec.clear();eq(asset({builtins:{}}).mode,'procedural','no image fallback');eq(asset({builtins:{'skin:theme-classic:panel-player':{url:'https://evil.test/a.webp'}}}).mode,'procedural','remote url rejected');
const aliasPrefs={...base,default:'tactical'},aliasDesign=resolveDesign(aliasPrefs,'nothanks');
rec.set('skin:theme-tactical:panel-player',{dataUrl:png});rec.set('skin:theme-industrial:panel-player',{dataUrl:webp});
eq(resolveRoleAsset(aliasDesign,role,{records:rec}).key,'skin:theme-tactical:panel-player','explicit old alias first');eq(resolveRoleAsset(resolveDesign(change(base,'industrial'),'nothanks'),role,{records:rec}).key,'skin:theme-industrial:panel-player','canonical first');rec.delete('skin:theme-industrial:panel-player');eq(resolveRoleAsset(resolveDesign(change(base,'industrial'),'nothanks'),role,{records:rec}).key,'skin:theme-tactical:panel-player','alias fallback');
const split=resolveDesign(change(change(base,'off','nothanks','ui'),'fantasy','nothanks','avatar'),'nothanks');eq(resolveRoleAsset(split,role,{records:rec}).mode,'off','ui off');eq(resolveRoleAsset(split,'avatar-frame').themeId,'fantasy','avatar independent');
eq(resolveRoleAsset(d,'icon-home',{builtins:bi}).mode,'builtin','common icon');rec.set('skin:ui-common:icon-home',{dataUrl:png});eq(resolveRoleAsset(d,'icon-home',{records:rec,builtins:bi}).source,'user-common-icon','common icon override');
eq(resolveRoleAsset(resolveDesign(null,'nothanks'),role).mode,'legacy','legacy asset delegation');
const nd=resolveDesign(change(base,'nature'),'orchard');eq(resolveNumberAsset(nd,new Map()).mode,'text','no atlas fallback');rec.set('number:nature:atlas',png);eq(resolveNumberAsset(nd,rec).mode,'image','existing atlas key');rec.set('number:nature:atlas','data:image/jpeg;base64,AAAA');eq(resolveNumberAsset(nd,rec).mode,'text','bad atlas rejected');eq(resolveNumberAsset(resolveDesign(change(base,'off'),'orchard'),rec).mode,'off','number off');eq(resolveNumberAsset(resolveDesign(null,'orchard'),rec).mode,'legacy','legacy number');
console.log('theme-engine: '+count+' checks passed');
