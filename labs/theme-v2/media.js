import {THEME_IDS} from '../../sdk/core/theme-spec.js';
import {defaultThemePrefs,setThemePreference} from '../../sdk/core/theme-engine.js';
import {createThemeAdapter,createThemeImagePool} from '../../sdk/src/theme-adapter.js';
import {createThemeMediaAdapter,createThemePortrait,createThemeDicePresenter} from '../../sdk/src/theme-media-adapter.js';
import {qwixxSpecs} from '../../sdk/src/dice-presenter.js';
const $=id=>document.getElementById(id),root=$('fixture'),status=$('status');
const app={skinRecs:new Map(),portraits:new Map(),presentationPrefs:{},lookup:()=>({color:'#576b92',initial:'AI'})};
const keys=['theme','background','dice','avatar','bubble'];
for(const id of keys){if(id!=='theme')$(id).add(new Option('상위 설정','inherit'));for(const t of THEME_IDS)$(id).add(new Option(t.toUpperCase(),t));$(id).add(new Option('OFF','off'))}
let adapter,media,dice,char,epoch=0,seq=0,active=true,thought=false,busy=false;
const pool=createThemeImagePool(),specs=qwixxSpecs([1,2,3,4,5,6]);
function prefs(){let p=setThemePreference(defaultThemePrefs(),{value:$('theme').value});for(const component of keys.slice(1))p=setThemePreference(p,{component,value:$(component).value});return p}
function cleanup(){dice?.destroy();media?.dispose();adapter?.dispose();dice=media=adapter=char=null}
function portrait(){$('frame').replaceChildren(createThemePortrait(app,'sample',44,null))}
function show(animate=false){dice?.attach($('fallback'),specs,{key:'sample-'+(++seq),animate,label:'1 · 2 · 3 · 4 · 5 · 6'});}
async function draw(){const token=++epoch;cleanup();portrait();
 adapter=createThemeAdapter({app,gameId:'qwixx',prefs:prefs(),root,fontPrefs:{},pool});
 media=createThemeMediaAdapter({design:adapter.design,app,presentationAdapter:adapter,pool});
 const bg=media.attachBackground(root);char=media.attachCharacter({frame:$('frame'),bubble:$('speech'),state:active?'active':'inactive',thought});
 dice=createThemeDicePresenter(adapter.design);show();
 const bgMode=await bg.ready;if(token!==epoch)return;
 status.textContent='배경 '+bgMode+' · 주사위 '+dice.choice.mode+' / '+dice.choice.surface+' / '+(dice.choice.material||'original')+' · 눈 1~6 고정';
}
const safeDraw=()=>draw().catch(e=>status.textContent=String(e));
for(const id of keys)$(id).onchange=()=>{if(!busy)safeDraw()};
for(const [id,key] of [['bgFile','art:qwixx:bg:01'],['portraitFile','sample']])$(id).onchange=()=>{const f=$(id).files[0];if(!f||busy)return;if(f.size>6*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){status.textContent='JPEG/PNG/WebP 6MB 이하만 허용';return}const r=new FileReader();r.onload=()=>{app.portraits.set(key,r.result);safeDraw()};r.readAsDataURL(f)};
$('reset').onclick=()=>{app.portraits.clear();safeDraw()};$('state').onclick=()=>{active=!active;char?.setState(active?'active':'inactive')};$('thought').onclick=()=>{thought=!thought;char?.setThought(thought)};$('roll').onclick=()=>show(true);
const geometry=()=>[root,$('frame'),$('speech'),root.querySelector('.dice')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100)});
$('geometry').onclick=async()=>{if(busy)return;busy=true;const controls=[...document.querySelectorAll('button,input,select')];controls.forEach(n=>n.disabled=true);const old=$('theme').value;let reference=null,errors=0;try{for(const id of [...THEME_IDS,'off']){$('theme').value=id;await draw();await new Promise(requestAnimationFrame);const actual=JSON.stringify(geometry());if(reference===null)reference=actual;else if(actual!==reference)errors++}status.textContent='11개 설정 / 기하 불일치 '+errors+'건'}catch(e){status.textContent=String(e)}finally{const result=status.textContent;$('theme').value=old;await safeDraw();status.textContent=result;busy=false;controls.forEach(n=>n.disabled=false)}};
window.addEventListener('pagehide',cleanup);safeDraw();
