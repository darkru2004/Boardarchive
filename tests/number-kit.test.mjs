import assert from 'node:assert/strict';
import * as k from '../sdk/src/number-kit.js';
import {readFileSync} from 'node:fs';
let passed=0;
const check=(value,label)=>{assert.ok(value,label);passed++;};
check(k.GLYPHS.length===20&&new Set(k.GLYPHS).size===20,'glyphs');
check(k.glyphPosition(',').x===100&&k.glyphPosition(',').y===100,'position');
check(k.glyphIndex('-')===k.glyphIndex('−'),'alias');
check(k.canUseAtlas('-12.5/30'),'ratio');
check(!k.canUseAtlas('12점')&&!k.canUseAtlas('1'.repeat(25)),'unsupported');
check(k.formatNumber(-2.34,{precision:1})==='-2.3','precision');
check(k.formatNumber(Infinity)==='—','nonfinite');
check(k.themeFor('flip7')==='casino'&&k.themeFor('flip7','modern')==='modern','theme');
check(k.themeFor('__proto__')==='classic','unknown');
const games=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.filter(g=>!g.retired&&!g.test&&!g.standaloneHtml);
check(games.every(g=>Object.hasOwn(k.GAME_THEMES,g.id)),'all active legacy-rendered games mapped');
check(k.themeFor('ticket-to-ride')==='vintage','ticket to ride theme');
check(k.validAtlasSize(800,960)&&!k.validAtlasSize(960,800),'dimensions');
check(!k.safeAtlas('https://example.com/a.png'),'remote');
class N {
 constructor(){this.attributes={};this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}};this.children=[];this.textContent=''}
 setAttribute(k,v){this.attributes[k]=v}
 removeAttribute(k){delete this.attributes[k]}
 replaceChildren(...p){this.children=p}
}
class I{set src(v){this.naturalWidth=800;this.naturalHeight=960;this.onload?.()}}
class Bad{set src(v){this.naturalWidth=960;this.naturalHeight=800;this.onload?.()}}
class Pending{set src(v){}}
const doc={createElement:()=>new N()},app={portraits:new Map([['number:casino:atlas','data:image/png;base64,AAAA']])};
let kit=k.createNumberKit(app,'flip7',{document:doc,ImageClass:I});
check(await kit.ready(),'loaded');
let n=kit.render(-123,{tier:'hero',semanticRole:'delta',effect:true});
check(n.children.length===4&&n.attributes['aria-label']==='-123','atlas');
kit.update(n,42,{tier:'standard'});
check(n.textContent==='42'&&!n.attributes.role&&!n.style['--ba-number-atlas'],'fallback cleanup');
check(kit.render(55,{tier:'hero',semanticRole:'delta',effect:true,color:'red'}).attributes['data-number-mode']==='text','color');
for(const role of ['score-total','score-round','score-final','health','attack','defense','resource','delta']){
 const d=kit.render(99,{tier:'standard',semanticRole:role,minDigits:3});
 check(d.attributes['data-number-mode']==='text'&&d.textContent==='99','major '+role);
 const w=d.style.minWidth;kit.update(d,100,{tier:'standard',semanticRole:role,minDigits:3});check(d.style.minWidth===w&&d.textContent==='100','stable slot '+role);
}
for(const role of ['score-target','score-projected','count','turn','deck-remaining','objective','progress','card-face'])check(kit.render(10,{tier:'hero',semanticRole:role}).attributes['data-number-mode']==='text','auxiliary '+role);
check(kit.render(-10,{tier:'hero',semanticRole:'score-total',image:false}).attributes['data-number-mode']==='text','explicit text');
check(kit.render(0,{tier:'hero',semanticRole:'health',color:'red'}).attributes['data-number-mode']==='text','semantic color preserved');
check(kit.render(10,{tier:'hero',semanticRole:'score-total',effect:true}).attributes['data-number-mode']==='text','FX marker cannot convert score total');
check(kit.render(10,{tier:'hero',semanticRole:'delta',effect:true}).attributes['data-number-mode']==='atlas','explicit FX delta');
check(kit.render(10,{tier:'hero',semanticRole:'transient-total',effect:true}).attributes['data-number-mode']==='text','other games cannot opt into LOBO total');
const loboKit=k.createNumberKit(app,'lobo-77',{document:doc,ImageClass:I});await loboKit.ready();
check(loboKit.render(66,{tier:'hero',semanticRole:'transient-total',effect:true}).attributes['data-number-mode']==='atlas','LOBO temporary total atlas');
check(loboKit.render(66,{tier:'hero',semanticRole:'transient-total'}).attributes['data-number-mode']==='text','LOBO persistent total stays text');loboKit.dispose();
const textKit=k.createNumberKit({...app,presentationPrefs:{numberDefault:'text'}},'flip7',{document:doc,ImageClass:I});
check(!await textKit.ready()&&textKit.render(123,{tier:'hero',semanticRole:'score-total'}).attributes['data-number-mode']==='text','user text only');textKit.dispose();
kit.dispose();check(!await kit.ready(),'dispose');
let missing=k.createNumberKit({portraits:new Map()},'azul',{document:doc,ImageClass:I});
check(missing.render(0,{tier:'hero'}).textContent==='0'&&!await missing.ready(),'missing');
let bad=k.createNumberKit(app,'flip7',{document:doc,ImageClass:Bad});
check(!await bad.ready()&&bad.render(9,{tier:'hero'}).textContent==='9','bad size');
let pending=k.createNumberKit(app,'flip7',{document:doc,ImageClass:Pending});
let p=pending.ready();pending.dispose();check(!await p,'pending disposal');
const packs=new Map(Object.keys(k.THEMES).map(t=>[k.atlasKey(t),{dataUrl:'data:image/png;base64,AAAA'}]));
const result=await k.inspectNumberAtlases(packs,{ImageClass:I});
check(result.length===10&&result.every(r=>r.status==='ready'),'ten atlas records');
packs.delete(k.atlasKey('classic'));packs.set(k.atlasKey('casino'),'data:text/plain;base64,AAAA');
const failed=await k.inspectNumberAtlases(packs,{ImageClass:Bad});
check(failed.find(r=>r.theme==='classic').status==='missing','missing atlas');
check(failed.filter(r=>r.status==='invalid').length===9,'invalid atlases');
const slow=await k.inspectNumberAtlases(new Map([[k.atlasKey('classic'),'data:image/png;base64,AAAA']]),{ImageClass:Pending,timeout:1});
check(slow.find(r=>r.theme==='classic').status==='timeout','timeout cleanup');
console.log('Number Kit: '+passed+' checks passed');
