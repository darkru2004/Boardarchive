import assert from 'node:assert/strict';
import {THEME_IDS,THEME_PROFILES} from '../sdk/core/theme-spec.js';
import {defaultThemePrefs,setThemePreference,resolveDesign} from '../sdk/core/theme-engine.js';
import {makeStatic,topFace} from '../sdk/core/dice.js';
import {qwixxSpecs,flashSpecs} from '../sdk/src/dice-presenter.js';
import {resolveDicePresentation,themeDiceSpecs,createThemeDicePresenter,createThemeMediaAdapter,createThemePortrait} from '../sdk/src/theme-media-adapter.js';
const design=(theme,overrides={})=>{
 let p=setThemePreference(defaultThemePrefs(),{value:theme});
 for(const [component,value] of Object.entries(overrides))p=setThemePreference(p,{component,value});
 return resolveDesign(p,'qwixx');
};
const orig=[...qwixxSpecs([1,2,3,4,5,6]),...flashSpecs([6,8])];
for(const s of orig)Object.freeze(s);Object.freeze(orig);
let checks=0;
for(const t of THEME_IDS){
 const d=design(t),c=resolveDicePresentation(d);
 assert.equal(c.surface,THEME_PROFILES[t].dice.tray);assert.equal(c.material,THEME_PROFILES[t].dice.material);checks+=2;
 for(const [i,s] of themeDiceSpecs(orig,c).entries()){
  const {material,...rest}=s,{material:_,...before}=orig[i];assert.deepEqual(rest,before);
  const die=makeStatic(s);assert.equal(die.labels[topFace(die)],s.result);assert.equal(material,c.material);checks+=3;
 }
}
for(const d of [design('off'),design('classic',{dice:'off'}),resolveDesign(null,'qwixx')]){
 const c=resolveDicePresentation(d,{surface:'leather'});assert.equal(c.surface,'leather');assert.strictEqual(themeDiceSpecs(orig,c),orig);checks+=2;
}
let received,rollOptions={key:'test',heldIds:[0],animate:true,onSettled(){}};
let destroyed=false;
const presenter=createThemeDicePresenter(design('fantasy'),{surface:'wood',explicitSurface:true,material:'ivory',factory:opts=>({
 attach(...args){received=[opts,...args];return true},destroy(){destroyed=true},active:true
})});
assert.equal(presenter.attach({},orig,rollOptions),true);assert.equal(received[0].surface,'wood');assert.strictEqual(received[3],rollOptions);
assert.equal(received[2][0].material,'ivory');assert.equal(presenter.active,true);presenter.destroy();assert.equal(destroyed,true);checks+=6;
assert.strictEqual(themeDiceSpecs(orig,{mode:'v2',material:'wood'},{preserveMaterial:true}),orig);checks++;
const node=()=>{const attrs=new Map(),styles=new Map();return {getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),
 style:{getPropertyValue:k=>styles.get(k)?.[0]||'',getPropertyPriority:k=>styles.get(k)?.[1]||'',setProperty:(k,v,p='')=>styles.set(k,[v,p]),removeProperty:k=>styles.delete(k)}}};
const art='data:image/jpeg;base64,AAAA',other='sdk/assets/ui/demo.png';
let calls=[],releases=0;
const pool={acquire(source){calls.push(source);return {url:'blob:test',ready:Promise.resolve(source!==art),release(){releases++}}},stats:()=>({})};
const d=design('nature'),bg=node(),frame=node(),bubble=node(),app={portraits:new Map([['art:qwixx:bg:01',art]])};
let refresh=0;const pa={design:d,refresh(){refresh++}};
bg.style.setProperty('background-color','red','important');
const m=createThemeMediaAdapter({design:d,app,presentationAdapter:pa,pool,assetUrl:x=>x,computed:()=>({backgroundImage:'none'})});
const b=m.attachBackground(bg,{existingArt:other});assert.equal(await b.ready,'existing-art');assert.deepEqual(calls,[art,other]);assert.equal(releases,1);
assert.equal(bg.style.getPropertyValue('background-image'),'url("blob:test")');b.dispose();assert.equal(bg.style.getPropertyValue('background-color'),'red');assert.equal(bg.style.getPropertyPriority('background-color'),'important');assert.equal(bg.style.getPropertyValue('background-image'),'');assert.equal(releases,2);checks+=8;
const char=m.attachCharacter({frame,bubble,state:'active'});assert.equal(frame.getAttribute('data-ui-role'),'avatar-active');assert.equal(bubble.getAttribute('data-ui-role'),'bubble-speech');
char.setState('inactive');char.setThought(true);assert.equal(frame.getAttribute('data-ui-role'),'avatar-inactive');assert.equal(bubble.getAttribute('data-ui-role'),'bubble-thought');assert.throws(()=>m.attachCharacter({frame}));
char.dispose();assert.equal(frame.getAttribute('data-ui-role'),null);assert.equal(bubble.getAttribute('data-ui-role'),null);assert.equal(refresh,4);checks+=8;
const separate=design('classic',{avatar:'off'}),pa2={design:separate,refresh(){}};
const m2=createThemeMediaAdapter({design:separate,presentationAdapter:pa2,computed:()=>({backgroundImage:'url("original")'})});
assert.equal(m2.attachBackground(bg).mode,'existing');const c2=m2.attachCharacter({frame,bubble});assert.equal(frame.getAttribute('data-ui-role'),null);assert.equal(bubble.getAttribute('data-ui-role'),'bubble-speech');c2.dispose();m2.dispose();checks+=3;
const off=createThemeMediaAdapter({design:design('off')});assert.equal(off.attachBackground(bg).mode,'off');off.attachCharacter({frame,bubble});assert.equal(frame.getAttribute('data-ui-role'),null);checks+=2;
let settle;const slowPool={acquire(){return {url:'blob:late',ready:new Promise(r=>settle=r),release(){}}},stats:()=>({})};
const late=createThemeMediaAdapter({design:d,app,pool:slowPool,computed:()=>({backgroundImage:'none'})}),lb=late.attachBackground(bg);late.dispose();settle(true);assert.equal(await lb.ready,'disposed');assert.equal(bg.style.getPropertyValue('background-image'),'');checks+=2;
const fallback=createThemeMediaAdapter({design:d,app,pool,computed:()=>({backgroundImage:'none'})});const fb=fallback.attachBackground(bg);assert.equal(await fb.ready,'procedural');assert.match(bg.style.getPropertyValue('background-image'),/^linear-gradient/);fallback.dispose();checks+=2;
assert.deepEqual(createThemePortrait(app,'id',42,null,(...args)=>args),[app,'id',42,null]);checks++;
m.dispose();assert.equal(m.stats().backgrounds,0);assert.equal(m.stats().characters,0);checks+=2;
console.log('theme media assertions passed:',checks);
