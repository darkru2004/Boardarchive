// Stage 08 standalone fixture: real layout modules, synthetic viewport only.
import {classifyViewport,makeViewportSnapshot} from '../core/layout-geometry.js';
import {planPanels} from '../core/layout-panel-plan.js';
import {createLayout} from './layout-engine.js';
import {LAYOUT_PRESETS,resolveLayoutPreset,applyPresetZones} from './layout-presets.js';
import {createZoneLayouts,revealHandCard} from './layout-zones.js';
import {createLayoutMenu,createLayoutPreferences} from './layout-panels.js';

export const LAB_DEVICES=Object.freeze([
 ['소형 모바일 세로',360,640,'coarse'],['일반 모바일 세로',390,844,'coarse'],['대형 모바일 세로',430,932,'coarse'],
 ['소형 모바일 가로',640,360,'coarse'],['일반 모바일 가로',844,390,'coarse'],
 ['태블릿 세로',800,1280,'coarse'],['태블릿 가로',1280,800,'coarse'],
 ['PC FHD',1920,1080,'fine'],['PC QHD',2560,1440,'fine'],['PC UHD',3840,2160,'fine']
].map(Object.freeze));
const FIXTURES={
 board:['status','board','actions','inventory','objectives','hand','opponents','log'],
 workbench:['status','market','board','inventory','actions','opponents','log','hand'],
 market:['status','market','inventory','board','actions','opponents','hand','log'],
 hand:['status','opponents','deck','board','hand','actions','log'],
 social:['status','opponents','dialogue','board','hand','actions','log'],
 puzzle:['status','objectives','board','hand','actions','log'],
 battle:['status','board','deck','hand','opponents','actions','inventory','log'],
 dice:['status','actions','inventory','board','opponents','log','hand']
};
const LABELS={status:'상태',board:'게임판',market:'시장',hand:'손패',opponents:'상대 캐릭터',inventory:'자원',actions:'행동',deck:'덱',objectives:'목표',log:'진행 로그',dialogue:'대사'};
export function fixtureZones(preset){
 const list=FIXTURES[preset];if(!list)throw Error('unknown fixture');
 const primary=resolveLayoutPreset(preset,'portrait').primary;
 return Object.fromEntries(list.map(id=>[id,{label:LABELS[id],required:id===primary||['status','board','market','hand','actions'].includes(id),collapsible:id!==primary&&['log','opponents','inventory','objectives','dialogue'].includes(id),...(id==='log'?{priority:5}:{}),...(id==='opponents'?{priority:30}:{}),...(id==='hand'?{scroll:'auto'}:{})}]));
}
export function createLabViewport(width,height,pointer='coarse'){
 let snapshot=null,dead=false;const listeners=new Set();
 function set(w,h,p=pointer){if(dead)return snapshot;pointer=p;
  const next=makeViewportSnapshot(snapshot,{rect:{left:0,top:0,right:w,bottom:h,width:w,height:h},pointer:p,hover:p==='fine',anyFine:p==='fine',anyCoarse:p==='coarse'});
  if(next!==snapshot){const prev=snapshot;snapshot=next;for(const f of [...listeners])f(next,prev);}return snapshot;
 }
 set(width,height,pointer);
 return Object.freeze({set,getSnapshot:()=>snapshot,subscribe(f){if(dead)return()=>{};listeners.add(f);return()=>listeners.delete(f)},refresh(){},dispose(){dead=true;listeners.clear();}});
}
export function inspectPlan(plan,zones){
 const faults=[];
 if(!plan)return ['no plan'];
 const eps=.001,boxes=plan.boxes;
 for(const [id,s] of Object.entries(zones))if(id!=='overlay'){
  const b=boxes.find(b=>b.id===id);
  if(!b)faults.push('missing '+id);else if(s.required&&b.collapsed)faults.push('required collapsed '+id);
 }
 for(let i=0;i<boxes.length;i++){
  const a=boxes[i];if(a.width<=0||a.height<=0||a.x<0||a.y<0||a.x+a.width>plan.width+eps||a.y+a.height>plan.height+eps)faults.push('bounds '+a.id);
  for(let j=i+1;j<boxes.length;j++){const b=boxes[j];if(a.x<b.x+b.width-eps&&a.x+a.width>b.x+eps&&a.y<b.y+b.height-eps&&a.y+a.height>b.y+eps)faults.push('overlap '+a.id+'/'+b.id);}
 }
 return faults;
}
export function runLabMatrix(){
 const results=[];
 for(const preset of LAYOUT_PRESETS)for(const [name,width,height,pointer] of LAB_DEVICES){
  const {mode,orientation}=classifyViewport(width,height,pointer),zones=fixtureZones(preset);
  const plan=planPanels({width,height,orientation,mode,zones:applyPresetZones(preset,mode,zones),profile:resolveLayoutPreset(preset,mode)});
  results.push({preset,name,mode,pageScroll:plan.pageScroll,faults:inspectPlan(plan,zones)});
 }
 return results;
}
export function mountLayoutLab(doc=document){
 const $=id=>doc.getElementById(id),win=doc.defaultView,game=$('game'),viewportEl=$('viewport'),frame=$('device-frame'),preview=$('preview'),scaled=$('scaled'),bubble=$('bubble');
 const input={device:$('device'),width:$('width'),height:$('height'),pointer:$('pointer'),preset:$('preset'),players:$('players'),cards:$('cards'),ratio:$('ratio'),overlap:$('overlap')};
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const option=(select,value,text)=>{const e=make('option',text);e.value=value;select.append(e)};
 LAB_DEVICES.forEach(([n,w,h],i)=>option(input.device,String(i),n+' · '+w+'×'+h));option(input.device,'custom','직접 입력');
 const presetNames={board:'지도',workbench:'작업대',market:'시장',hand:'손패',social:'캐릭터',puzzle:'퍼즐',battle:'전투',dice:'주사위'};
 LAYOUT_PRESETS.forEach(id=>option(input.preset,id,presetNames[id]+' / '+id.toUpperCase()));
 input.device.value='4';input.preset.value='hand';
 let layout,menu,adapter,prefs,off,zoneSpecs,sections={},handPlan,seatPlan,selected=-1,speaker=null,turn=1,scale=1,dead=false;
 const cards=[],seats=new Map(),tiles=[],errors=[];
 const viewport=createLabViewport(844,390,'coarse');
 let storage;try{storage=win.localStorage}catch{}
 const fail=e=>{errors.push(String(e));$('diagnostic').textContent='오류: '+String(e);};
 function button(parent,label,action){const b=make('button',label);b.type='button';b.addEventListener('click',action);parent.append(b);return b;}
 function title(parent,id){const t=make('div',LABELS[id]);t.className='lab-zone-title';parent.append(t)}
 function makeZone(id){
  const s=make('section');s.dataset.fixture=id;s.setAttribute('aria-label',LABELS[id]);game.append(s);sections[id]=s;
  if(id==='hand'||id==='opponents'){const surface=make('div');surface.className=id==='hand'?'lab-card-surface':'lab-seat-surface';s.append(surface);return s}
  title(s,id);
  if(id==='board'){const g=make('div');g.className='lab-board-grid';for(let i=0;i<24;i++){const b=button(g,String(i+1),()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')));b.setAttribute('aria-pressed','false');tiles.push(b)}s.append(g);}
  else if(id==='market'||id==='inventory'){const g=make('div');g.className='lab-market';for(let i=0;i<6;i++)g.append(make('span',id==='market'?'◆ '+(i+1):String(i+2)));s.append(g);}
  else if(id==='actions'){const g=make('div');g.className='lab-zone-actions';button(g,'다음 턴',()=>{turn++;updateStatus();renderSeats();});button(g,'마지막 카드',()=>{selected=Math.max(-1,Number(input.cards.value)-1);renderHand(true)});s.append(g);}
  else if(id==='status'){s.append(make('span'));}
  else if(id==='log'){for(let i=1;i<=8;i++)s.append(make('div','기록 '+i+' · 행동 완료'));}
  else if(id==='deck')s.append(make('div','덱 32 / 버림 8'));
  else if(id==='objectives')s.append(make('div','목표 3 / 5'));
  else if(id==='dialogue')s.append(make('div','말풍선은 독립 레이어에 표시'));
  return s;
 }
 function updateStatus(){const s=sections.status;if(s)s.lastElementChild.textContent='TURN '+turn+' · 내 차례';}
 function rectStyle(el,b){Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'});}
 function surfaceSize(el,p){el.style.width=p.contentWidth+'px';el.style.height=p.contentHeight+'px';}
 function renderHand(reveal=false){
  const s=sections.hand;if(!s||!adapter)return;
  handPlan=adapter.hand({count:Number(input.cards.value),aspectRatio:Number(input.ratio.value),overlap:input.overlap.checked});
  if(!handPlan)return;
  const surface=s.firstElementChild;surfaceSize(surface,handPlan);
  while(cards.length>handPlan.cards.length)cards.pop().remove();
  while(cards.length<handPlan.cards.length){const i=cards.length,b=button(surface,'',()=>{selected=i;renderHand(true)});b.className='lab-card';b.textContent=String(i+1)+' ◆';b.setAttribute('aria-label','카드 '+(i+1));b.style.background=['#355f94','#926044','#497653','#a04e56'][i%4];cards.push(b);}
  if(selected>=cards.length)selected=-1;
  handPlan.cards.forEach((b,i)=>{rectStyle(cards[i],b);cards[i].setAttribute('aria-pressed',String(i===selected));});
  if(reveal&&selected>=0){const p=revealHandCard(handPlan,selected,s.scrollLeft,s.scrollTop);if(p){s.scrollLeft=p.left;s.scrollTop=p.top;}}
 }
 function renderSeats(){
  const s=sections.opponents;if(!s||!adapter)return;
  const n=Number(input.players.value);seatPlan=adapter.opponents({seats:Array.from({length:n},(_,i)=>i),localSeat:0});
  if(!seatPlan)return;const surface=s.firstElementChild;surfaceSize(surface,seatPlan);
  const ids=new Set(seatPlan.seats.map(b=>b.id));
  for(const [id,node] of seats)if(!ids.has(id)){node.remove();seats.delete(id);}
  for(const b of seatPlan.seats){let e=seats.get(b.id);if(!e){e=make('div');e.className='lab-seat';e.append(make('b',String(b.id+1)),make('span','PLAYER '+(b.id+1)));surface.append(e);seats.set(b.id,e);}rectStyle(e,b);e.setAttribute('aria-current',String(b.id===turn%n));}
  if(speaker!==null&&!ids.has(speaker))speaker=null;renderBubble();
 }
 function renderBubble(){
  bubble.hidden=true;if(speaker===null||!sections.opponents||sections.opponents.hidden)return;
  const seat=seats.get(speaker);if(!seat)return;
  const f=frame.getBoundingClientRect(),a=seat.getBoundingClientRect(),v=sections.opponents.getBoundingClientRect();
  const left=Math.max(a.left,v.left,f.left),top=Math.max(a.top,v.top,f.top),right=Math.min(a.right,v.right,f.right),bottom=Math.min(a.bottom,v.bottom,f.bottom);
  if(right<=left||bottom<=top)return;
  const p=adapter.dialogue({bounds:{x:0,y:0,width:Number(input.width.value),height:Number(input.height.value)},anchor:{x:(left-f.left)/scale,y:(top-f.top)/scale,width:(right-left)/scale,height:(bottom-top)/scale},width:180,height:64});
  if(!p)return;rectStyle(bubble,p);bubble.textContent='PLAYER '+(speaker+1)+' · 이번에는 내가 이길 차례야.';bubble.hidden=false;
 }
 function diagnose(){
  const snap=layout?.getSnapshot();if(!snap)return;
  const p=snap.plan,faults=inspectPlan(p,zoneSpecs);
  for(const b of p.boxes){const s=sections[b.id];if(!s||s.hidden!==b.collapsed)faults.push('DOM state '+b.id);}
  const overflow=Math.max(0,game.scrollWidth-game.clientWidth);
  if(overflow>2)faults.push('root horizontal overflow '+overflow);
  $('mode').textContent=snap.viewport.mode;
  $('summary').textContent=p.width+' × '+snap.viewport.height+' · '+p.kind+' · '+(p.pageScroll?'세로 스크롤':'한 화면');
  $('diagnostic').textContent=faults.length||errors.length?'확인 필요: '+[...faults,...errors].join(' / '):'배치 검사 통과 · 필수 영역 보존 · 겹침 없음';
  $('details').textContent=JSON.stringify({revision:snap.revision,mode:snap.viewport.mode,kind:p.kind,pageScroll:p.pageScroll,zones:p.boxes.map(({id,x,y,width,height,collapsed,constrained})=>({id,x,y,width,height,collapsed,constrained})),hand:handPlan&&{count:handPlan.cards.length,scrollX:handPlan.scrollX},seats:seatPlan?.seats.length,errors},null,2);
 }
 function render(){renderHand();renderSeats();renderBubble();diagnose();}
 function resizePreview(){
  const w=Number(input.width.value),h=Number(input.height.value);if(!w||!h)return;
  const available=Math.max(1,preview.clientWidth-18);
  scale=Math.min(1,available/w,Math.max(300,win.innerHeight*.75)/h);
  Object.assign(frame.style,{width:w+'px',height:h+'px',transform:'scale('+scale+')'});
  Object.assign(scaled.style,{width:(w*scale)+'px',height:(h*scale)+'px'});
  $('scale').textContent='미리보기 '+Math.round(scale*100)+'%';renderBubble();
 }
 function setSize(w,h,p){w=Math.max(200,Math.min(3840,Math.round(Number(w)||844)));h=Math.max(180,Math.min(3840,Math.round(Number(h)||390)));input.width.value=String(w);input.height.value=String(h);input.pointer.value=p;resizePreview();viewport.set(w,h,p);}
 function rebuild(){
  menu?.dispose();off?.();layout?.dispose();game.replaceChildren();sections={};cards.length=0;seats.clear();tiles.length=0;handPlan=null;seatPlan=null;selected=-1;speaker=null;turn=1;errors.length=0;
  const preset=input.preset.value;zoneSpecs=fixtureZones(preset);
  for(const id of Object.keys(zoneSpecs))makeZone(id);
  prefs=createLayoutPreferences({storage,scope:'layout-lab',gameId:preset,onError:fail});
  layout=createLayout({root:game,viewport,preset,gameId:'lab-'+preset,zones:zoneSpecs,preferences:prefs.get(),onPreferenceChange:(_,delta)=>prefs.setGame(delta),onError:fail});
  for(const [id,s] of Object.entries(sections))layout.registerZone(id,s);
  adapter=createZoneLayouts({layout});off=adapter.subscribe(render);
  menu=createLayoutMenu({layout,mount:$('menu'),fullscreenTarget:doc.documentElement,onError:fail});
  updateStatus();
 }
 input.device.addEventListener('change',()=>{const d=LAB_DEVICES[Number(input.device.value)];if(d)setSize(d[1],d[2],d[3]);});
 for(const k of ['width','height','pointer'])input[k].addEventListener('change',()=>{input.device.value='custom';setSize(input.width.value,input.height.value,input.pointer.value)});
 $('rotate').addEventListener('click',()=>{input.device.value='custom';setSize(input.height.value,input.width.value,input.pointer.value)});
 input.preset.addEventListener('change',rebuild);
 for(const k of ['players','cards','ratio','overlap'])input[k].addEventListener('input',()=>{$('players-out').value=input.players.value;$('cards-out').value=input.cards.value;render()});
 $('speak').addEventListener('click',()=>{speaker=speaker===null?1:null;renderBubble()});
 $('reset').addEventListener('click',()=>{prefs.resetGame();rebuild()});
 $('matrix').addEventListener('click',()=>{const rows=runLabMatrix(),bad=rows.filter(r=>r.faults.length);$('matrix-result').textContent=(rows.length-bad.length)+' / '+rows.length+' 조합 통과 · 세로 스크롤 '+rows.filter(r=>r.pageScroll).length+'조합'+(bad.length?' · '+bad.map(r=>r.preset+'/'+r.name+':'+r.faults.join(',')).join('; '):'');});
 viewportEl.addEventListener('scroll',renderBubble);game.addEventListener('scroll',renderBubble,true);win.addEventListener('resize',resizePreview);
 const ro=typeof win.ResizeObserver==='function'?new win.ResizeObserver(resizePreview):null;ro?.observe(preview);
 setSize(844,390,'coarse');rebuild();
 return Object.freeze({getSnapshot:()=>layout.getSnapshot(),getSelection:()=>selected,getTurn:()=>turn,dispose(){if(dead)return;dead=true;menu?.dispose();off?.();layout?.dispose();viewport.dispose();ro?.disconnect();win.removeEventListener('resize',resizePreview);viewportEl.removeEventListener('scroll',renderBubble);game.removeEventListener('scroll',renderBubble,true);}});
}
if(typeof document!=='undefined'&&document.getElementById('game'))window.layoutLab=mountLayoutLab();
