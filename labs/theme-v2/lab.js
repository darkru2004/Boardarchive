import {THEME_IDS,THEME_PROFILES,THEME_COMPONENTS,PREVIEW_WIDTHS} from '../../sdk/core/theme-spec.js';
import {defaultThemePrefs,setThemePreference,profileFor} from '../../sdk/core/theme-engine.js';
import {ROLE_IDS,ICONS,themeKey} from '../../sdk/core/ui-kit.js';
import {createThemeAdapter,createThemeIcon,createThemeImagePool} from '../../sdk/src/theme-adapter.js';
import {createThemeMediaAdapter,createThemePortrait,createThemeDicePresenter,resolveDicePresentation} from '../../sdk/src/theme-media-adapter.js';
import {qwixxSpecs} from '../../sdk/src/dice-presenter.js';
const $=id=>document.getElementById(id);
const gameId='qwixx',app={skinRecs:new Map(),portraits:new Map(),presentationPrefs:{},lookup:()=>({color:'#576b92',initial:'AI'})};
const pool=createThemeImagePool(),short='이번에는 카드를 넘길게.',long='이번에는 카드를 넘길게. 다음 차례에는 더 좋은 선택지가 생길지도 모르겠어. 긴 대사가 계속 나와도 패널의 위치와 크기, 카드 비율, 주사위 트레이 영역은 유지되어야 해.';
const names={ui:'UI',font:'글꼴',number:'숫자',icon:'아이콘',background:'배경',dice:'주사위',avatar:'프레임',bubble:'말풍선'};
const options=(el,extra=[])=>{for(const [label,id] of extra)el.add(new Option(label,id));for(const id of THEME_IDS)el.add(new Option(id.toUpperCase(),id));el.add(new Option('OFF','off'))};
options($('theme'));for(const k of THEME_COMPONENTS){const label=document.createElement('label'),select=document.createElement('select');select.id='component-'+k;options(select,[['상위 설정','inherit']]);label.append(names[k],select);$('components').append(label)}
for(const id of ROLE_IDS)$('role').add(new Option(id,id));$('theme').value='classic';
let current=null,gallery=[],epoch=0,longSpeech=false,active=true,thought=false,busy=false,disposed=false,fileEpoch=0;
const fixedDice=qwixxSpecs([1,2,3,4,5,6]);
const template='<h3></h3><section class="player" data-ui-role="panel-player" data-geom><div class="avatar-frame" data-geom></div><span class="player-name" data-geom>플레이어 02</span><span class="score" data-ui-role="counter-score" data-geom>24</span></section><div class="bubble" data-geom></div><div class="slots" data-geom><div data-ui-role="slot-card" data-geom>손패</div><div data-ui-role="slot-deck" data-geom>덱</div><div data-ui-role="slot-discard" data-geom>버림</div></div><div class="actions" data-geom><button data-ui-role="button-normal" data-geom>선택</button><button data-ui-role="button-primary" data-geom>확정</button><button data-ui-role="button-danger" data-geom>취소</button></div><div class="icons" data-geom></div><div class="extras" data-geom></div><div class="dice-slot" data-geom><div class="dice-fallback">1 · 2 · 3 · 4 · 5 · 6</div></div><div class="dice-meta" data-geom></div><div class="meta" data-geom></div>';
function prefs(theme,overrides={}){let p=setThemePreference(defaultThemePrefs(),{value:theme});for(const [component,value] of Object.entries(overrides))p=setThemePreference(p,{component,value});return p}
const selectedOverrides=()=>Object.fromEntries(THEME_COMPONENTS.map(k=>[k,$('component-'+k).value]));
function makeFixture(parent,{theme,overrides={},width=null,full=false,canvas=false,showDiceSlot=canvas,art=$('builtins').checked}){
 const root=document.createElement('article');root.className='fixture';root.dataset.theme=theme;root.innerHTML=template;if(width)root.style.width=width+'px';parent.append(root);
 const q=s=>root.querySelector(s),frame=q('.avatar-frame'),bubble=q('.bubble'),score=q('.score'),icons=q('.icons'),extras=q('.extras'),fallback=q('.dice-fallback');
 q('h3').textContent=theme==='off'?'OFF · 원래 표현':theme.toUpperCase()+' · '+THEME_PROFILES[theme].label;
 frame.append(createThemePortrait(app,'sample',40,null));bubble.textContent=short;
 const used=new Set([...root.querySelectorAll('[data-ui-role]')].map(n=>n.dataset.uiRole));['avatar-frame','avatar-active','avatar-inactive','bubble-speech','bubble-thought'].forEach(k=>used.add(k));
 for(const id of full?ROLE_IDS.filter(k=>!used.has(k)):[]){const el=document.createElement('div');el.dataset.uiRole=id;el.dataset.geom='';el.className='role-name';el.textContent=id;extras.append(el)}
 extras.hidden=!full;
 for(const id of full?ICONS:['icon-home','icon-settings','icon-sound-on','icon-help']){const el=createThemeIcon(document,id,id);el.dataset.geom='';icons.append(el)}
 const pending=[];const localPool={acquire(...args){const lease=pool.acquire(...args);pending.push(lease.ready);return lease},stats:pool.stats};
 const adapter=createThemeAdapter({app,gameId,prefs:prefs(theme,overrides),root,fontPrefs:{},pool:localPool,builtins:art?undefined:{},observe:false});
 const media=createThemeMediaAdapter({design:adapter.design,app,presentationAdapter:adapter,pool:localPool});
 const bg=media.attachBackground(root);
 const character=media.attachCharacter({frame,bubble,state:'active'});
 const choice=resolveDicePresentation(adapter.design);
 q('.dice-meta').textContent='주사위 '+(choice.material||'원래 재질')+' / '+choice.surface+' · 결과 1~6 고정';
 q('.dice-slot').hidden=!showDiceSlot;
 let dice=null,dead=false,seq=0,diceOK=null;
 function roll(animate=false){if(!dice||dead)return false;diceOK=dice.attach(fallback,fixedDice,{key:'lab-'+(++seq),animate,label:'1 · 2 · 3 · 4 · 5 · 6'});return diceOK}
 if(canvas){dice=createThemeDicePresenter(adapter.design,{height:'190px'});roll()}
 const updateMeta=()=>{if(dead)return;const ids=THEME_COMPONENTS.map(k=>names[k]+':'+(profileFor(adapter.design,k)?.id||'OFF'));q('.meta').textContent=ids.join(' · ')+' / 배경 '+bg.mode};
 updateMeta();
 const ready=(async()=>{const result=await adapter.ready;if(dead)return;
  if(result?.number?.kit){const n=result.number.render(24,{tier:'hero',size:26});score.replaceChildren(n);await result.number.ready();if(dead)return;result.number.update(n,24,{tier:'hero',size:26})}
  await bg.ready;await Promise.allSettled(pending);updateMeta();
 })();
 const setSpeech=value=>{if(!dead)bubble.textContent=value?long:short};
 const setState=(value,think)=>{if(dead)return;character.setState(value?'active':'inactive');character.setThought(think)};
 function geometry(){const origin=root.getBoundingClientRect();return [root,...root.querySelectorAll('[data-geom]')].filter(n=>n.getClientRects().length&&!n.closest('[hidden]')).map(n=>{const r=n.getBoundingClientRect();return [r.x-origin.x,r.y-origin.y,r.width,r.height].map(v=>Math.round(v*100)/100)})}
 return {root,adapter,media,ready,roll,setSpeech,setState,geometry,settled:()=>!dead&&diceOK,dispose(){if(dead)return;dead=true;dice?.destroy();media.dispose();adapter.dispose();root.remove()}};
}
const timeout=(promise,ms=7000)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('이미지/어댑터 준비 시간 초과')),ms);Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v)},e=>{clearTimeout(t);reject(e)})});
const cleanup=()=>{current?.dispose();current=null;for(const f of gallery)f.dispose();gallery=[]};
function applyState(f){f.setSpeech(longSpeech);f.setState(active,thought)}
async function render(){if(disposed)return;const token=++epoch;cleanup();app.presentationPrefs={numberDefault:$('textMode').checked?'text':'auto'};
 current=makeFixture($('inspector'),{theme:$('theme').value,overrides:selectedOverrides(),width:Number($('width').value),full:true,canvas:true});applyState(current);
 $('comparison').hidden=!$('compare').checked;
 if($('compare').checked)for(const theme of THEME_IDS){const f=makeFixture($('gallery'),{theme});applyState(f);gallery.push(f)}
 $('status').textContent='표현 및 이미지 로딩 중';
 try{await timeout(Promise.all([current.ready,...gallery.map(f=>f.ready)]));if(token!==epoch||disposed)return;$('status').textContent='선택 '+$('theme').value.toUpperCase()+' · '+gallery.length+'종 비교 · 공유 이미지 '+pool.stats().images+' · '+(current.settled()?'Canvas 준비':'기본 주사위 표시')}catch(e){if(token===epoch&&!disposed)$('status').textContent=e.message+' · 코드 fallback 또는 기본 표시 유지'}
}
function safeRender(){render().catch(e=>{$('status').textContent=String(e)})}
for(const id of ['theme','width','builtins','textMode','compare',...THEME_COMPONENTS.map(k=>'component-'+k)])$(id).onchange=()=>{if(!busy)safeRender()};
$('speech').onclick=()=>{if(busy)return;longSpeech=!longSpeech;[current,...gallery].filter(Boolean).forEach(f=>f.setSpeech(longSpeech))};
$('active').onclick=()=>{if(busy)return;active=!active;[current,...gallery].filter(Boolean).forEach(f=>f.setState(active,thought))};
$('thought').onclick=()=>{if(busy)return;thought=!thought;[current,...gallery].filter(Boolean).forEach(f=>f.setState(active,thought))};
$('roll').onclick=()=>{if(!busy)current?.roll(true)};
$('resetPrefs').onclick=()=>{if(busy)return;$('theme').value='classic';for(const k of THEME_COMPONENTS)$('component-'+k).value='inherit';safeRender()};
function readImage(id,apply,max,types){$(id).onchange=()=>{if(busy)return;const f=$(id).files[0],token=fileEpoch;if(!f)return;if(f.size>max||!types.includes(f.type)){$('status').textContent='허용된 이미지 형식 및 크기 초과';return}const r=new FileReader(),theme=$('theme').value,role=$('role').value;r.onload=()=>{if(disposed||busy||token!==fileEpoch)return;try{apply(r.result,theme,role);safeRender()}catch(e){$('status').textContent=e.message}};r.onerror=()=>{$('status').textContent='이미지 읽기 실패'};r.readAsDataURL(f)}}
const imageTypes=['image/jpeg','image/png','image/webp'],alphaTypes=['image/png','image/webp'];
readImage('backgroundFile',v=>app.portraits.set('art:qwixx:bg:01',v),6*1024*1024,imageTypes);
readImage('portraitFile',v=>app.portraits.set('sample',v),2*1024*1024,imageTypes);
readImage('atlasFile',(v,theme)=>{if(theme==='off')throw Error('테마를 먼저 선택');app.portraits.set('number:'+theme+':atlas',v)},1500000,alphaTypes);
readImage('roleFile',(v,theme,role)=>{if(theme==='off')throw Error('테마를 먼저 선택');app.skinRecs.set(themeKey(theme,role),{dataUrl:v})},3*1024*1024-10,alphaTypes);
$('clearAssets').onclick=()=>{if(busy)return;fileEpoch++;app.portraits.clear();app.skinRecs.clear();for(const id of ['backgroundFile','portraitFile','atlasFile','roleFile'])$(id).value='';safeRender()};
const frame=()=>new Promise(requestAnimationFrame);
$('check').onclick=async()=>{
 if(busy||disposed)return;busy=true;fileEpoch++;const controls=[...document.querySelectorAll('.tools select,.tools button,.tools input')];controls.forEach(n=>n.disabled=true);
 let total=0,errors=0,failures=[],fixture=null;const started=performance.now();$('report').textContent='검증 시작 · 샘플 기하 / 4폭 × 11설정';
 try{
  for(const width of PREVIEW_WIDTHS){let reference=null;for(const theme of ['off',...THEME_IDS]){
   try{fixture=makeFixture($('probe'),{theme,width,full:true,canvas:false,showDiceSlot:true});await timeout(fixture.ready);await frame();
    const base=JSON.stringify(fixture.geometry());if(reference===null)reference=base;else if(reference!==base){errors++;failures.push(width+' / '+theme+' / OFF 대비 기하')}
    fixture.setSpeech(true);await frame();if(base!==JSON.stringify(fixture.geometry())){errors++;failures.push(width+' / '+theme+' / 긴 대사')}
    fixture.setState(false,true);await frame();if(base!==JSON.stringify(fixture.geometry())){errors++;failures.push(width+' / '+theme+' / 상태·말풍선')}
    total++;
   }catch(e){errors++;failures.push(width+' / '+theme+' / '+e.message)}finally{fixture?.dispose();fixture=null}
   $('report').textContent='완료 '+total+'/44 · 오류 '+errors+'건';
  }}
  $('report').textContent='4폭 × 11설정: '+total+'/44 완료 / 오류 '+errors+'건 / '+Math.round(performance.now()-started)+'ms\n'+(failures.join('\n')||'샘플 기하 일치')+'\n실제 게임·기기 viewport·Canvas 성능·픽셀 품질 검증은 아님.';
 }finally{fixture?.dispose();busy=false;controls.forEach(n=>n.disabled=false)}
};
window.addEventListener('pagehide',()=>{disposed=true;epoch++;fileEpoch++;cleanup()});safeRender();
