import {THEME_IDS} from '../sdk/core/theme-spec.js';
import {ROLE_IDS,ICONS} from '../sdk/core/ui-kit.js';
import {defaultThemePrefs,setThemePreference,resolveDesign} from '../sdk/core/theme-engine.js';
import {createThemeAdapter,createThemeImagePool,createThemeNumberAdapter,resolveThemeFonts,createThemeIcon,roleGeometry} from '../sdk/src/theme-adapter.js';
let count=0;const ok=(v,msg)=>{if(!v)throw Error(msg);count++};const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m);
class Style{constructor(){this.values=new Map()}getPropertyValue(k){return this.values.get(k)?.[0]||''}getPropertyPriority(k){return this.values.get(k)?.[1]||''}setProperty(k,v,p=''){this.values.set(k,[v,p])}removeProperty(k){this.values.delete(k)}}
class Node{constructor(role=null,icon=null){this.attrs=new Map();this.style=new Style();this.children=[];this.textContent='';if(role)this.setAttribute('data-ui-role',role);if(icon)this.setAttribute('data-ui-icon',icon)}getAttribute(k){return this.attrs.get(k)??null}setAttribute(k,v){this.attrs.set(k,String(v))}removeAttribute(k){this.attrs.delete(k)}querySelectorAll(){return this.children.flatMap(x=>[...(x.getAttribute('data-ui-role')||x.getAttribute('data-ui-icon')?[x]:[]),...x.querySelectorAll()])}append(x){this.children.push(x)}replaceChildren(...x){this.children=x}}
const doc={createElement:()=>new Node()};
const imgs=[];class Probe{constructor(){imgs.push(this)}set src(v){this.url=v}succeed(){this.naturalWidth=800;this.naturalHeight=960;this.onload?.()}fail(){this.onerror?.()}}
let next=0,revoked=[];const URLClass={createObjectURL:()=> 'blob:fixture/'+(++next),revokeObjectURL:u=>revoked.push(u)};
const makePool=()=>createThemeImagePool({ImageClass:Probe,URLClass,BlobClass:class{},decode:()=> 'A'});
const tick=()=>Promise.resolve();
const png='data:image/png;base64,AAAA';
const pref=t=>setThemePreference(defaultThemePrefs(),{value:t});
const face=async(_,id)=>id==='valid'?'baf-valid':null;
let disposed=0,created=[];
function factory(app,id,options){created.push({app,id,options});return {ready:async()=>!!app.portraits.get('number:'+options.theme+':atlas'),render(v,o){const e=new Node();return this.update(e,v,o)},update(e,v,o){e.textContent=String(v);e.setAttribute('data-number-mode','text');return e},dispose(){disposed++}}}
const app={skinRecs:new Map(),portraits:new Map(),presentationPrefs:{}};
for(const t of THEME_IDS){
 const root=new Node(),roles=ROLE_IDS.map(r=>new Node(r)),icons=ICONS.map(i=>new Node(null,i));for(const n of [...roles,...icons])root.append(n);
 root.style.setProperty('--fk','original','important');roles[0].style.setProperty('--te-bg','#010101');roles[0].setAttribute('data-te-paint','existing');
 const p=pref(t),a=createThemeAdapter({app,gameId:'nothanks',prefs:p,root,builtins:{},observe:false,fontPrefs:{},face,numberFactory:factory,pool:makePool()});const result=await a.ready;
 eq(result.fonts.themeId,t,'font theme');eq(result.number.themeId,t,'number theme');eq(created.at(-1).options.theme,t,'forwarded');
 for(const n of [...roles,...icons]){eq(n.getAttribute('data-te-theme'),t,'role theme');eq(n.getAttribute('data-te-paint'),'procedural','fallback');ok(!!n.style.getPropertyValue('--te-bg'),'palette');ok(!n.style.getPropertyValue('width')&&!n.style.getPropertyValue('position'),'no geometry writes')}
 const value=result.number.render(24,{tier:'hero'});eq(value.textContent,'24','number value');ok(!!value.style.fontFamily,'number font');
 for(const r of ROLE_IDS)ok(!!roleGeometry(r),'geometry contract');
 a.dispose();a.dispose();eq(root.style.getPropertyValue('--fk'),'original','restore font');eq(root.style.getPropertyPriority('--fk'),'important','restore priority');eq(roles[0].style.getPropertyValue('--te-bg'),'#010101','restore original variable');eq(roles[0].getAttribute('data-te-paint'),'existing','restore attr');ok([...roles,...icons].every(n=>n.getAttribute('data-te-theme')===null),'cleanup');eq(a.stats(),{scopes:0,images:0,refs:0},'disposed');
}
let p=pref('off');p=setThemePreference(p,{component:'number',value:'retro'});const d=resolveDesign(p,'nothanks');eq(createThemeNumberAdapter(d,app,{factory}).themeId,'retro','component override');
const custom=await resolveThemeFonts(resolveDesign(pref('classic'),'nothanks'),app,{prefs:{nothanks:{body:'bad',title:'valid'},_theme:{},'_theme:classic':{body:'valid'},_all:{mode:'original'}},face});eq(custom.body.id,'valid','font fallback from invalid game choice');eq(custom.title.id,'valid','font game override');
const original=await resolveThemeFonts(resolveDesign(pref('classic'),'nothanks'),app,{prefs:{_all:{mode:'original'}},face});eq(original.body.css,null,'original font mode');
eq((await resolveThemeFonts(resolveDesign(pref('off'),'nothanks'),app,{prefs:{},face})).mode,'off','off font');
app.portraits.set('number:classic:atlas',png);app.presentationPrefs={numberDefault:'text'};let nk=createThemeNumberAdapter(resolveDesign(pref('classic'),'nothanks'),app,{factory});eq(nk.mode,'text','existing number mode');eq(app.portraits.get('number:classic:atlas'),png,'atlas unchanged');nk.dispose();
const pool=makePool(),a1=pool.acquire(png),a2=pool.acquire(png);eq(a1.url,a2.url,'shared URL');eq(pool.stats(),{images:1,refs:2},'shared refs');imgs.at(-1).succeed();ok(await a1.ready,'decode succeeds');a1.release();eq(pool.stats().refs,1,'first release');a2.release();eq(pool.stats().images,0,'last release');ok(revoked.includes(a1.url),'revoke');const fail=pool.acquire('data:image/png;base64,BBBB');imgs.at(-1).fail();ok(!(await fail.ready),'failure');fail.release();
const early=pool.acquire('data:image/png;base64,CCCC');early.release();ok(!(await early.ready),'cancel pending');
app.skinRecs.set('skin:nothanks:panel-player',{dataUrl:png,d:10,slices:[12,12,12,12]});const r1=new Node(),r2=new Node(),n1=new Node('panel-player'),n2=new Node('panel-player');r1.append(n1);r2.append(n2);
const adapter=createThemeAdapter({app,gameId:'nothanks',prefs:pref('classic'),root:r1,observe:false,builtins:{},pool:makePool(),fontPrefs:{},face,numberFactory:factory});const off2=adapter.attachScope(r2);eq(adapter.stats(),{scopes:2,images:1,refs:2},'scoped shared resource');eq(n1.getAttribute('data-te-paint'),'procedural','preload fallback');imgs.at(-1).succeed();await tick();eq(n1.getAttribute('data-te-paint'),'image','loaded');eq(n2.getAttribute('data-te-paint'),'image','second loaded');eq(n1.style.getPropertyValue('--te-image-width'),'10px','paint thickness');ok(!n1.style.getPropertyValue('border-width'),'no border geometry write');off2();eq(n2.getAttribute('data-te-role'),null,'detach scope');eq(adapter.stats().refs,1,'detach refs');
 // A game may replace attributes/style on the same DOM node, not just replace the node.
 n1.removeAttribute('data-te-theme');n1.removeAttribute('data-te-paint');n1.style.removeProperty('--te-bg');n1.style.removeProperty('--te-art');n1.style.setProperty('width','137px');
 const leasesBefore=adapter.stats();adapter.refresh();
 eq(n1.getAttribute('data-te-theme'),'classic','reconciled node theme restored');eq(n1.getAttribute('data-te-paint'),'image','reconciled paint restored');ok(!!n1.style.getPropertyValue('--te-bg'),'palette restored');ok(!!n1.style.getPropertyValue('--te-art'),'image restored');eq(n1.style.getPropertyValue('width'),'137px','game geometry unchanged');eq(adapter.stats(),leasesBefore,'repair retains image lease');
r1.children=[];adapter.refresh();eq(adapter.stats().refs,0,'remove role refs');const dynamic=new Node('button-primary');r1.append(dynamic);adapter.refresh();eq(dynamic.getAttribute('data-te-role'),'button-primary','dynamic role');dynamic.setAttribute('data-ui-role','button-danger');adapter.refresh();eq(dynamic.getAttribute('data-te-role'),'button-danger','role change');await adapter.ready;adapter.dispose();eq(dynamic.getAttribute('data-te-role'),null,'dispose dynamic');
const root=new Node(),node=new Node('panel-player');root.append(node);const old=createThemeAdapter({app,gameId:'nothanks',prefs:null,root,observe:false,fontPrefs:{},numberFactory:factory});eq(await old.ready,null,'legacy delegate');eq(node.getAttribute('data-te-role'),null,'legacy no paint');old.dispose();
for(const id of ICONS){const icon=createThemeIcon(doc,id,'label');eq(icon.getAttribute('data-ui-icon'),id,'icon id');eq(icon.getAttribute('aria-label'),'label','icon accessible')}

 // Real existing number-kit, with controlled image probes and DOM nodes.
 const atlasApp={portraits:new Map([['number:classic:atlas',png]]),presentationPrefs:{}};
 class ValidImage{set src(v){this.naturalWidth=800;this.naturalHeight=960;this.onload?.()}}
 class WrongImage{set src(v){this.naturalWidth=799;this.naturalHeight=960;this.onload?.()}}
 class BrokenImage{set src(v){this.onerror?.()}}
 const realDesign=resolveDesign(pref('classic'),'nothanks');
 const real=createThemeNumberAdapter(realDesign,atlasApp,{document:doc,ImageClass:ValidImage});
 ok(await real.ready(),'real kit atlas accepts 800x960');
 const hero=real.render(-24,{tier:'hero',semanticRole:'delta',effect:true});eq(hero.getAttribute('data-number-mode'),'atlas','real atlas mode');eq(hero.getAttribute('aria-label'),'-24','real atlas label');eq(hero.children.length,3,'real glyph count');eq(real.render(24,{tier:'hero',semanticRole:'score-total'}).getAttribute('data-number-mode'),'text','static score is font');
 real.update(hero,42,{tier:'hero',color:'#ff0000'});eq(hero.getAttribute('data-number-mode'),'text','semantic color keeps text');eq(hero.textContent,'42','real text unchanged');real.dispose();
 for(const Bad of [WrongImage,BrokenImage]){const bad=createThemeNumberAdapter(realDesign,atlasApp,{document:doc,ImageClass:Bad});ok(!(await bad.ready()),'real kit invalid atlas fallback');eq(bad.render(24,{tier:'hero'}).getAttribute('data-number-mode'),'text','real fallback text');bad.dispose()}
 const textMode=createThemeNumberAdapter(realDesign,{...atlasApp,presentationPrefs:{numberDefault:'text'}},{document:doc,ImageClass:ValidImage});ok(!(await textMode.ready()),'real text mode no atlas');eq(textMode.render(24,{tier:'hero'}).getAttribute('data-number-mode'),'text','real forced text');textMode.dispose();


 const imageRoot=new Node(),button=new Node('button-normal'),icon=new Node(null,'icon-home');imageRoot.append(button);imageRoot.append(icon);
 const manifest={'skin:theme-classic:button-normal':{url:'sdk/assets/ui/rc1/classic/button-normal.webp',slices:[25,15,25,15],d:10},'skin:ui-common:icon-home':{url:'sdk/assets/ui/rc1/common/icon-home.webp'}};
 const imgAdapter=createThemeAdapter({app,gameId:'nothanks',prefs:pref('classic'),root:imageRoot,builtins:manifest,observe:false,pool:makePool(),fontPrefs:{},face,numberFactory:factory,assetUrl:p=>'https://example.invalid/'+p});
 const probes=imgs.slice(-2);probes[0].fail();probes[1].succeed();await tick();eq(button.getAttribute('data-te-paint'),'procedural','builtin failure fallback');eq(icon.getAttribute('data-te-paint'),'image','builtin icon loaded');ok(icon.style.getPropertyValue('--te-art').includes('icon-home.webp'),'builtin local asset');await imgAdapter.ready;imgAdapter.dispose();eq(icon.getAttribute('data-te-paint'),null,'builtin cleanup');
 const pendingRoot=new Node(),pendingNode=new Node('button-normal');pendingRoot.append(pendingNode);
 const pendingAdapter=createThemeAdapter({app,gameId:'nothanks',prefs:pref('classic'),root:pendingRoot,builtins:manifest,observe:false,pool:makePool(),fontPrefs:{},face,numberFactory:factory,assetUrl:p=>'https://example.invalid/'+p});
 const pendingProbe=imgs.at(-1);pendingAdapter.dispose();pendingProbe.succeed();await pendingAdapter.ready;await tick();eq(pendingNode.getAttribute('data-te-role'),null,'late load cannot repaint disposed scope');eq(pendingAdapter.stats(),{scopes:0,images:0,refs:0},'cancelled scope clean');

console.log('theme-adapter: '+count+' checks passed');
