import {mountTokenEngine} from '../../sdk/src/token-engine.js';
import {makeFx} from '../../sdk/src/fx.js';
import {createNumberKit} from '../../sdk/src/number-kit.js';
import {createNumberMotion} from '../../sdk/src/number-motion.js';
import {labModel} from './lab-model.js';
import {TOKEN_ART_IDS,tokenArt} from '../../sdk/src/token-art.js';
import {createIdbStorage} from '../../sdk/core/storage.js';
const $=id=>document.getElementById(id),root=$('token-root');
let state=labModel.reset(),engine=null,kit=null,numbers=null,selected=null,elapsed=0,statsFrame=0,dead=false;
const diagnostics=[], portraits=new Map();
async function loadTokenArt(){const storage=createIdbStorage();try{await Promise.all(TOKEN_ART_IDS.map(async id=>{const key=tokenArt.key(id),v=await storage.get('portraits',key);if(tokenArt.valid(v?.dataUrl))portraits.set(key,v.dataUrl);}));}catch{log('공용 아트 저장소 접근 불가 · 기본 도형 사용');}finally{try{await storage.close()}catch{}}if(dead)return;const g=$('art-gallery');for(const id of TOKEN_ART_IDS){const fig=document.createElement('figure'),u=tokenArt.resolve(portraits,id),n=document.createElement(u?'img':'div');if(u){n.loading='lazy';n.alt='';n.src=u;}else{n.className='missing';n.textContent='미설치';}const caption=document.createElement('figcaption');caption.textContent=id;fig.append(n,caption);g.append(fig);}$('art-status').textContent='공용 아트 '+portraits.size+' / '+TOKEN_ART_IDS.length+' · 미설치 자산은 기본 도형 사용';}
function log(message){diagnostics.unshift(String(message));diagnostics.length=Math.min(diagnostics.length,32);$('log').textContent=diagnostics.join('\n');}
const rawFx=makeFx({game:'token-lab'});
// Respect the archive's existing user settings without writing localStorage from this lab.
const fx={get on(){return rawFx.on;},scope(host){const s=rawFx.scope(host);return {get on(){return s.on;},fly:o=>s.fly(o),sfx:name=>{if($('sound').checked)s.sfx(name);}};}};
function prefs(){engine?.setPreferences({motion:$('motion').checked,quality:$('quality').value,speed:Number($('speed').value)});}
function anchor(l){return l.boardId?$('map-tokens'):$(l.zoneId==='stress'?'stress-zone':l.zoneId);}
function mount(){
 kit=createNumberKit(null,'token-lab',{theme:'classic'});
 numbers=createNumberMotion(kit,{root,enabled:()=>$('motion').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:()=>1});
 engine=mountTokenEngine(root,{definitions:labModel.definitions,resolveArt:id=>$('art-enabled').checked?tokenArt.resolve(portraits,id):null,resolveAnchor:anchor,adapters:{fx,numbers},onIntent(intent){if(intent.kind==='activate'){selected=intent.tokenId;engine.setSelection([selected]);sync();log('선택 요청: '+selected);}},onDiagnostic:code=>log('진단: '+code)});
 prefs();
}
function dispose(){engine?.destroy();numbers?.dispose();kit?.dispose();engine=null;numbers=null;kit=null;selected=null;}
function metrics(){if(!engine)return;const nodes=[...root.querySelectorAll('[data-token-id]')];$('revision').textContent=String(engine.getRevision()??'—');$('groups').textContent=String(nodes.length);$('pieces').textContent=String(nodes.reduce((n,x)=>n+Number(x.getAttribute('data-token-pieces')||0),0));const s=engine.stats();$('jobs').textContent=s.ghosts+' / '+s.numberJobs;$('duration').textContent=elapsed.toFixed(2)+' ms';}
function monitor(){if(statsFrame||dead)return;let frames=0;const tick=()=>{statsFrame=0;metrics();const s=engine?.stats();if(!dead&&s&&(s.ghosts||s.numberJobs)&&++frames<240)statsFrame=requestAnimationFrame(tick);};statsFrame=requestAnimationFrame(tick);}
function sync(){
 for(const k of ['layout','qty','owner','state','rotation','capacity','mints','cargoExtra','stress'])$(k).value=String(state[k]);
 $('masked').checked=state.masked;$('qty-out').textContent=state.qty;$('rotation-out').textContent=state.rotation+'°';$('stack-label').textContent=state.layout+' · '+state.qty+'개';$('bank-out').textContent=state.bank;$('player-out').textContent=state.player;
 $('take').disabled=state.bank===0;$('take3').disabled=state.bank===0;$('return').disabled=state.player===0;$('consume').disabled=state.player===0;
 if(selected&&!engine?.getInteractionTarget(selected))selected=null;
 $('selection').textContent=selected?'선택: '+selected:'선택 없음';
 const hidden=root.querySelector('[data-token-id="private-display"]');
 const ok=state.masked&&hidden?.getAttribute('aria-label')==='비공개 토큰'&&!hidden.hasAttribute('tabindex')&&!hidden.querySelector('.ba-token-count')&&engine.getAnchorRect('private-display')===null;
 $('privacy-result').textContent=state.masked?(ok?'PASS · 비공개 수량 및 조작 정보 미노출':'FAIL · 비공개 표시 검사'):'공개 상태: 4개 (가상 데이터)';
}
function render(options={}){
 const t=performance.now(),r=engine.setView(labModel.snapshot(state),options);elapsed=performance.now()-t;sync();metrics();monitor();return r;
}
function dispatch(a){if(!engine)return;const r=labModel.action(state,a);if(r.state===state){log(r.notice);return;}state=r.state;const result=render({animate:r.animate,events:r.events});log(r.notice+' · rev '+state.revision+' · '+(result.applied?'applied':result.reason));}
function reset(){dispose();state=labModel.reset();diagnostics.length=0;mount();render({animate:false});log('초기화 완료');}
function selectMap(id){if(engine.getInteractionTarget(id)){selected=id;engine.setSelection([id]);sync();}}
function move(cell){if(selected!=='crew-map'&&selected!=='truck-map'){log('이동할 말을 먼저 선택');return;}dispatch({kind:'move',tokenId:selected,cell});}
const ns='http://www.w3.org/2000/svg';
for(let i=0;i<10;i++){const r=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x:8+i%5*100,y:8+Math.floor(i/5)*100,width:94,height:94,rx:5,tabindex:0,role:'button','aria-label':(i+1)+'번 칸'}))r.setAttribute(k,v);r.addEventListener('click',()=>move(i));r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();move(i);}});$('map-grid').append(r);}
for(const k of ['layout','state'])$(k).addEventListener('change',e=>dispatch({kind:k,value:e.target.value}));
for(const k of ['qty','rotation'])$(k).addEventListener('input',e=>dispatch({kind:k,value:Number(e.target.value)}));
for(const k of ['owner','capacity','mints','cargoExtra','stress'])$(k).addEventListener('change',e=>dispatch({kind:k,value:Number(e.target.value)}));
$('masked').addEventListener('change',e=>dispatch({kind:'masked',value:e.target.checked}));
$('quantity-presets').addEventListener('click',e=>{const b=e.target.closest('[data-qty]');if(b)dispatch({kind:'qty',value:Number(b.dataset.qty)});});
for(const k of ['motion','quality','speed'])$(k).addEventListener('change',()=>{prefs();metrics();});
for(const k of ['take','take3','return','gain','consume'])$(k).addEventListener('click',()=>dispatch({kind:k==='take3'?'take':k,value:k==='take3'?3:1}));
$('choose-crew').addEventListener('click',()=>selectMap('crew-map'));$('choose-truck').addEventListener('click',()=>selectMap('truck-map'));
$('move-next').addEventListener('click',()=>move(((selected==='truck-map'?state.truckCell:state.crewCell)+1)%10));
$('cancel').addEventListener('click',()=>{engine.cancel();selected=null;sync();metrics();log('토큰 소유 연출 및 선택 취소');});
$('reset').addEventListener('click',reset);
$('art-enabled').addEventListener('change',()=>{dispose();mount();render({animate:false});log($('art-enabled').checked?'설치 이미지 모드':'기본 도형 모드');});
$('viewport').addEventListener('change',e=>{const v=e.target.value;$('stage').classList.toggle('preview',v!=='auto');$('stage').style.setProperty('--preview-width',v==='auto'?'100%':v+'px');});
$('stale').addEventListener('click',()=>{const r=engine.setView(labModel.snapshot(state));log('중복 REV · '+(r.reason==='stale'?'PASS':'FAIL'));metrics();});
$('invalid').addEventListener('click',()=>{const bad=labModel.snapshot({...state,revision:state.revision+1});bad.tokens.push(bad.tokens[0]);const r=engine.setView(bad);log('잘못된 VIEW · '+(!r.applied&&engine.getRevision()===state.revision?'PASS':'FAIL'));metrics();});
$('gap').addEventListener('click',()=>dispatch({kind:'gap'}));
$('burst').addEventListener('click',()=>{let max=0,total=0;for(let i=0;i<30;i++){const r=labModel.action(state,{kind:'qty',value:i%2?1:1000});if(r.state!==state){state=r.state;const start=performance.now();engine.setView(labModel.snapshot(state),{animate:false});const dt=performance.now()-start;max=Math.max(max,dt);total+=dt;}}elapsed=total/30;sync();metrics();log('30회 갱신 · 평균 '+elapsed.toFixed(2)+'ms · 최대 '+max.toFixed(2)+'ms');});
$('remount').addEventListener('click',()=>{let clean=true;for(let i=0;i<10;i++){dispose();clean=clean&&!root.querySelector('[data-token-id], .ba-token-inventory, .ba-token-tray, .ba-token-fx-host');mount();engine.setView(labModel.snapshot(state),{animate:false});}sync();metrics();log('10회 재생성 · '+(clean?'PASS: 소유 DOM 제거':'FAIL: 잔여 DOM'));});
window.addEventListener('pagehide',e=>{if(e.persisted){engine?.cancel();return;}dead=true;if(statsFrame)cancelAnimationFrame(statsFrame);dispose();rawFx.dispose?.();});
reset();
loadTokenArt().then(()=>{if(!dead&&portraits.size){dispose();mount();render({animate:false});log('공용 토큰 아트 적용');}}).catch(()=>{});
