import {THEME_IDS} from '../../sdk/core/theme-spec.js';
import {defaultThemePrefs,setThemePreference} from '../../sdk/core/theme-engine.js';
import {ROLE_IDS,ICONS} from '../../sdk/core/ui-kit.js';
import {createThemeAdapter,createThemeIcon} from '../../sdk/src/theme-adapter.js';
const $=id=>document.getElementById(id),root=$('fixture'),status=$('status'),score=$('score');
const app={skinRecs:new Map(),portraits:new Map(),presentationPrefs:{}};
for(const id of ['theme','number','font']){const s=$(id);if(id!=='theme')s.add(new Option('상위 설정 따름','inherit'));for(const t of THEME_IDS)s.add(new Option(t.toUpperCase(),t));s.add(new Option('OFF','off'))}
const used=new Set([...root.querySelectorAll('[data-ui-role]')].map(e=>e.dataset.uiRole));
for(const id of ROLE_IDS.filter(x=>!used.has(x))){const e=document.createElement('div');e.setAttribute('data-ui-role',id);e.textContent=id;$('extras').append(e)}
for(const id of ICONS)$('icons').append(createThemeIcon(document,id,id));
let adapter=null,epoch=0,long=false,busy=false;
function prefs(){let p=setThemePreference(defaultThemePrefs(),{value:$('theme').value});for(const k of ['number','font'])p=setThemePreference(p,{component:k,value:$(k).value});return p}
async function draw({silent=false}={}){
 const token=++epoch;adapter?.dispose();score.textContent='24';app.presentationPrefs={numberDefault:$('text').checked?'text':'auto'};
 const p=prefs(),a=createThemeAdapter({app,gameId:'nothanks',prefs:p,root,fontPrefs:{},builtins:$('art').checked?undefined:{}});
 adapter=a;let result=await a.ready;if(token!==epoch)return;
 if(result?.number?.kit){const n=result.number.render(24,{tier:'hero',size:26});score.replaceChildren(n);await result.number.ready();if(token!==epoch)return;result.number.update(n,24,{tier:'hero',size:26})}
 if(!silent)status.textContent='UI '+(a.design.components.ui.themeId||'OFF')+' · 숫자 '+(a.design.components.number.themeId||'OFF')+' · 폰트 '+(a.design.components.font.themeId||'OFF')+' · 활성 스코프 '+a.stats().scopes;
}
function geometry(){return [root,...root.querySelectorAll('[data-ui-role],[data-ui-icon]')].map(n=>{const q=n.getBoundingClientRect();return [q.x,q.y,q.width,q.height].map(x=>Math.round(x*100)/100)})}
for(const id of ['theme','number','font','art','text'])$(id).onchange=()=>{if(!busy)draw().catch(e=>status.textContent=String(e))};
$('speech').onclick=()=>{long=!long;$('bubble').textContent=long?'이번에는 카드를 넘길게. 다음 차례에 더 좋은 선택지가 생길지도 모르겠어. 긴 대사가 나와도 패널과 다른 요소의 위치는 그대로 유지되어야 해.':'이번에는 카드를 넘길게.'};
$('atlas').onchange=async()=>{if(busy)return;const f=$('atlas').files[0];if(!f||f.size>1500000){status.textContent='PNG/WebP 1.5MB 이하만 허용';return}const reader=new FileReader();reader.onload=()=>{const t=$('number').value==='inherit'?$('theme').value:$('number').value;if(THEME_IDS.includes(t))app.portraits.set('number:'+t+':atlas',reader.result);draw()};reader.readAsDataURL(f)};
$('reset').onclick=()=>{if(!busy){app.portraits.clear();draw()}};
$('test').onclick=async()=>{if(busy)return;busy=true;const controls=[...document.querySelectorAll('.tools select,.tools input,.tools button')];controls.forEach(n=>n.disabled=true);const previous=$('theme').value;let base=null,errors=0,n=0;try{for(const id of [...THEME_IDS,'off']){$('theme').value=id;await draw({silent:true});await new Promise(requestAnimationFrame);const now=JSON.stringify(geometry());if(base===null)base=now;else if(now!==base)errors++;n++}status.textContent='테마 '+n+'종, 기하 불일치 '+errors+'건 (현재 브라우저 샘플 기준)'}catch(e){status.textContent=String(e)}finally{$('theme').value=previous;busy=false;controls.forEach(n=>n.disabled=false);await draw({silent:true})}};
window.addEventListener('pagehide',()=>adapter?.dispose());draw();
