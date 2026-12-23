import {h,toast} from '../../sdk/src/ui.js';
import {runAssetImport} from '../../sdk/src/sounds.js';
import {createUiKit,saveUiKitPref} from '../../sdk/src/ui-kit.js';
import {THEMES,ROLE_IDS,ICONS,themeFor} from '../../sdk/core/ui-kit.js';

const opt=(v,t,selected)=>h('option',{value:v,selected},t);
export async function uiLabView(app,root){
 const page=h('section',{class:'uik-lab',id:'uiLab'});
 let theme='classic',game='kingdomino',width=390,overrides=false,group='buttons',art=false;
 const scope=()=>game==='all'?'all':game;
 const controls=h('div',{class:'uik-lab-tools'});
 const info=h('p',{class:'muted','aria-live':'polite',id:'uiLabStatus'});
 const preview=h('div',{class:'uik-preview',id:'uiLabPreview'});
 const groups={
   buttons:['button-normal','button-primary','button-secondary','button-danger','panel-standard','panel-modal','panel-screen','decor-divider'],
   players:['panel-standard','panel-player','avatar-frame','avatar-active','avatar-inactive','bubble-speech','bubble-thought'],
   slots:['panel-standard','slot-card','slot-deck','slot-discard'],
   counters:['panel-standard','counter-score','counter-resource','counter-health','decor-bar','panel-log'],
   decor:['panel-standard','panel-modal','decor-corner','decor-badge','decor-divider','panel-screen'],
   icons:['panel-standard',...ICONS]
 };
 const labels={buttons:'버튼',players:'캐릭터',slots:'카드 슬롯',counters:'수치·로그',decor:'장식',icons:'아이콘'};
 const groupSel=h('select',{'aria-label':'부품 분류',onchange:e=>{group=e.target.value;draw();}},...Object.keys(groups).map(k=>opt(k,labels[k],k===group)));
 const artToggle=h('button',{class:'btn go',onclick:()=>{art=!art;artToggle.textContent=art?'이미지 끄기':'이미지 미리보기';draw();}},'이미지 미리보기');
 const scroller=h('div',{class:'uik-lab-scroll'},preview);
 const gameSel=h('select',{'aria-label':'게임',onchange:e=>{game=e.target.value;draw();}},opt('all','공용',false),...app.games.map(g=>opt(g.id,g.name,g.id===game)));
 if(!app.games.some(g=>g.id===game)){game='all';gameSel.value='all';}
 const themeSel=h('select',{'aria-label':'테마',onchange:e=>{theme=e.target.value;draw();}},...THEMES.map(t=>opt(t,t.toUpperCase(),t===theme)));
 const widthSel=h('select',{'aria-label':'미리보기 폭',onchange:e=>{width=+e.target.value;preview.style.width=width+'px';}},...[360,390,430,768,1366,1920].map(n=>opt(n,n+' px',n===width)));
 const over=h('input',{type:'checkbox',checked:false,onchange:e=>{overrides=e.target.checked;draw();}});
 const prefSel=h('select',{'aria-label':'저장할 테마'});
 const file=h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async e=>{
   const f=e.target.files[0];e.target.value='';if(!f)return;
   try{await runAssetImport(app,[f],'all');draw();}catch(err){toast(err.message);}
 }});
 controls.append(h('label',{},'부품 ',groupSel),artToggle,h('label',{},'게임 ',gameSel),h('label',{},'테마 ',themeSel),h('label',{},'폭 ',widthSel),h('label',{},over,'기존 사용자 스킨 우선'),
   h('button',{class:'btn small',onclick:()=>file.click()},'자산 JSON 설치'),file);
 const decodeStatus=h('small',{'aria-live':'polite'});
 const decode=h('button',{class:'btn small',onclick:async()=>{
   const assets=lastKit?.assets;if(!assets?.size){decodeStatus.textContent='이미지 미리보기를 먼저 켜 주세요.';return;}
   const checked=new Map();let ok=0,bad=[];
   for(const [id,r] of assets){if(!checked.has(r.key)){try{const im=new Image();im.src=r.url||r.dataUrl;await im.decode();checked.set(r.key,im.naturalWidth>0&&im.naturalHeight>0);}catch{checked.set(r.key,false);}}
     if(checked.get(r.key))ok++;else bad.push(id);}
   decodeStatus.textContent='디코딩 '+ok+'/'+assets.size+(bad.length?' · 실패: '+bad.join(', '):' 통과');
 }},'이미지 디코딩 검사');
 let lastKit;
 controls.append(decode,decodeStatus);
 const settings=h('div',{class:'uik-lab-tools'},h('label',{},'실제 게임 적용 ',prefSel),h('button',{class:'btn small go',onclick:async()=>{
   try{await saveUiKitPref(app,scope(),prefSel.value);draw();toast('저장했어요. 게임을 다시 열면 적용돼요.');}catch(err){toast(err.message);}
 }},'저장'));
 page.append(h('h2',{},'UI LAB'),h('p',{class:'muted'},'공용 UI 전용 합성 시험장. 미리보기는 저장하기 전에는 실제 게임을 바꾸지 않아요. CLASSIC은 기본 내장되어 있습니다. 사용자 JSON은 선택 사항이며 이미지가 없는 요소는 CSS로 표시합니다.'),
   h('a',{class:'btn small',href:'#/settings'},'설정으로'),controls,settings,info,scroller);
 root.append(page);
 function draw(){
   const prefs=app.uiKitPrefs||{};
   const saved=game==='all'?(prefs.default||'auto'):(prefs.games?.[game]||'inherit');
   prefSel.replaceChildren(...(game==='all'?[opt('auto','게임 기본 디자인',saved==='auto')]:[opt('inherit','공용 설정 따름',saved==='inherit')]),opt('off','기존 UI 유지',saved==='off'),...THEMES.map(t=>opt(t,t.toUpperCase(),saved===t)));
   preview.style.width=width+'px';preview.replaceChildren();
   const kit=createUiKit(app,game,preview,{theme,overrides,ids:art?groups[group]:[]});lastKit=kit;decodeStatus.textContent='';
   const assetCount=kit.assets.size;
   info.textContent=(art?'현재 분류 합성 '+assetCount+'/'+groups[group].length:'가벼운 CSS 미리보기 · 이미지는 버튼으로 켜기')+' · 실제 설정 '+(themeFor(prefs,game)||'기존 UI');
   const row=(...nodes)=>h('div',{class:'uik-sample-row'},...nodes);
   const title=(t)=>h('h3',{},t);
   const section=(t,...nodes)=>kit.panel('standard',{},title(t),...nodes);
   const icon=(id)=>kit.icon(id);
   const select=kit.button('secondary',{'aria-pressed':'false',onclick:e=>e.currentTarget.setAttribute('aria-pressed',e.currentTarget.getAttribute('aria-pressed')==='true'?'false':'true')},'선택 토글');
   const log=kit.panel('log',{},'라운드 2 · 카드 3장 획득');
   const modalButton=kit.button('primary',{onclick:()=>{const m=kit.modal(h('div',{},title('행동 확인'),h('p',{},'이 창은 body에 붙지만 선택한 테마를 유지한다.'),kit.button('normal',{onclick:()=>m.close()},'닫기')));}},'팝업 열기');
   const av=k=>kit.avatar(k,h('span',{},'AI'));
   const slots=['card','deck','discard'].map(k=>kit.slot(k,{},k.toUpperCase()));
   const counter=(k,v)=>kit.counter(k,{},k.toUpperCase(),' ',String(v));
   const gauge=kit.decor('bar',{},h('span',{style:'display:block;width:65%;height:18px;background:var(--uik-accent)'}));
   const panelScreen=kit.panel('screen',{},h('h2',{},theme.toUpperCase()),kit.decor('divider',{}));
   // Build only the selected category; no hidden image-heavy DOM.
   let sample;
   if(group==='buttons')sample=section('버튼 / 상태',row(kit.button('normal',{},'일반'),kit.button('primary',{},'턴 종료'),kit.button('secondary',{},'취소'),kit.button('danger',{},'위험')),row(kit.button('normal',{disabled:true},'비활성'),select,modalButton));
   else if(group==='players')sample=kit.panel('player',{},title('플레이어'),row(av('frame'),av('active'),av('inactive')),kit.bubble('speech',{},'이번 턴은 카드 두 장을 받겠습니다.'),kit.bubble('thought',{},'한 번 더 할까?'));
   else if(group==='slots')sample=section('카드 거치대',row(...slots));
   else if(group==='counters')sample=section('수치 / 상태',row(counter('score',21),counter('resource',8),counter('health',12)),gauge,log);
   else if(group==='decor')sample=kit.panel('modal',{},title('팝업 프레임'),h('p',{},'정보는 코드로 합성한다.'),row(kit.decor('corner',{}),kit.decor('badge',{},'턴')),panelScreen);
   else sample=section('공용 아이콘',h('div',{class:'uik-sample-icons'},...ICONS.map(id=>h('div',{},icon(id),id.slice(5)))));
   preview.append(sample);
   page.querySelector('#uikAssetList')?.remove();
   const list=h('details',{id:'uikAssetList'},h('summary',{},'현재 분류 자산 상세 / 선택 출처'),...(groups[group].map(id=>h('div',{},h('b',{},id),' — ',kit.assets.get(id)?.builtin?'기본 내장 · '+kit.assets.get(id).key:kit.assets.get(id)?.key||'CSS fallback'))));
   page.append(list);
 }
 draw();
}
