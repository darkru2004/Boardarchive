import {h,toast} from './ui.js';
import {runAssetImport} from './sounds.js';
import {createUiKit,saveUiKitPref} from './ui-kit.js';
import {THEMES,ROLE_IDS,ICONS,themeFor} from '../core/ui-kit.js';

const opt=(v,t,selected)=>h('option',{value:v,selected},t);
export async function uiLabView(app,root){
 const page=h('section',{class:'uik-lab',id:'uiLab'});
 let theme='classic',game='agentdecker',width=390,overrides=true;
 const scope=()=>game==='all'?'all':game;
 const controls=h('div',{class:'uik-lab-tools'});
 const info=h('p',{class:'muted','aria-live':'polite',id:'uiLabStatus'});
 const preview=h('div',{class:'uik-preview',id:'uiLabPreview'});
 const scroller=h('div',{class:'uik-lab-scroll'},preview);
 const gameSel=h('select',{'aria-label':'게임',onchange:e=>{game=e.target.value;draw();}},opt('all','공용',false),...app.games.map(g=>opt(g.id,g.name,g.id===game)));
 if(!app.games.some(g=>g.id===game)){game='all';gameSel.value='all';}
 const themeSel=h('select',{'aria-label':'테마',onchange:e=>{theme=e.target.value;draw();}},...THEMES.map(t=>opt(t,t.toUpperCase(),t===theme)));
 const widthSel=h('select',{'aria-label':'미리보기 폭',onchange:e=>{width=+e.target.value;draw();}},...[360,390,430,768,1366,1920].map(n=>opt(n,n+' px',n===width)));
 const over=h('input',{type:'checkbox',checked:true,onchange:e=>{overrides=e.target.checked;draw();}});
 const prefSel=h('select',{'aria-label':'저장할 테마'});
 const file=h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async e=>{
   const f=e.target.files[0];e.target.value='';if(!f)return;
   try{await runAssetImport(app,[f],'all');draw();}catch(err){toast(err.message);}
 }});
 controls.append(h('label',{},'게임 ',gameSel),h('label',{},'테마 ',themeSel),h('label',{},'폭 ',widthSel),h('label',{},over,'기존 사용자 스킨 우선'),
   h('button',{class:'btn small',onclick:()=>file.click()},'자산 JSON 설치'),file);
 const decodeStatus=h('small',{'aria-live':'polite'});
 const decode=h('button',{class:'btn small',onclick:async()=>{
   const assets=lastKit?.assets;if(!assets?.size){decodeStatus.textContent='설치된 이미지가 없어요.';return;}
   const checked=new Map();let ok=0,bad=[];
   for(const [id,r] of assets){if(!checked.has(r.key)){try{const im=new Image();im.src=r.dataUrl;await im.decode();checked.set(r.key,im.naturalWidth>0&&im.naturalHeight>0);}catch{checked.set(r.key,false);}}
     if(checked.get(r.key))ok++;else bad.push(id);}
   decodeStatus.textContent='디코딩 '+ok+'/'+assets.size+(bad.length?' · 실패: '+bad.join(', '):' 통과');
 }},'이미지 디코딩 검사');
 let lastKit;
 controls.append(decode,decodeStatus);
 const settings=h('div',{class:'uik-lab-tools'},h('label',{},'실제 게임 적용 ',prefSel),h('button',{class:'btn small go',onclick:async()=>{
   try{await saveUiKitPref(app,scope(),prefSel.value);draw();toast('저장했어요. 게임을 다시 열면 적용돼요.');}catch(err){toast(err.message);}
 }},'저장'));
 page.append(h('h2',{},'UI LAB'),h('p',{class:'muted'},'공용 UI 전용 합성 시험장. 미리보기는 저장하기 전에는 실제 게임을 바꾸지 않아요. 이미지가 없는 요소는 임시 CSS로 표시합니다.'),
   h('a',{class:'btn small',href:'#/settings'},'설정으로'),controls,settings,info,scroller);
 root.append(page);
 function draw(){
   const prefs=app.uiKitPrefs||{};
   const saved=game==='all'?(prefs.default||'off'):(prefs.games?.[game]||'inherit');
   prefSel.replaceChildren(...(game==='all'?[]:[opt('inherit','공용 설정 따름',saved==='inherit')]),opt('off','기존 UI 유지',saved==='off'),...THEMES.map(t=>opt(t,t.toUpperCase(),saved===t)));
   preview.style.width=width+'px';preview.replaceChildren();
   const kit=createUiKit(app,game,preview,{theme,overrides});lastKit=kit;decodeStatus.textContent='';
   const assetCount=kit.assets.size;
   info.textContent='합성 '+assetCount+'/48 · 미설치 CSS '+(48-assetCount)+' · 실제 설정 '+(themeFor(prefs,game)||'기존 UI')+' · 폭 '+width+'px';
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
   preview.append(panelScreen,h('div',{class:'uik-preview-grid'},
     section('버튼 / 상태',row(kit.button('normal',{},'일반'),kit.button('primary',{},'턴 종료'),kit.button('secondary',{},'취소'),kit.button('danger',{},'위험')),row(kit.button('normal',{disabled:true},'비활성'),select,modalButton)),
     kit.panel('player',{},title('플레이어'),row(av('frame'),av('active'),av('inactive')),kit.bubble('speech',{},'이번 턴은 카드 두 장을 받겠습니다.'),kit.bubble('thought',{},'한 번 더 할까?')),
     section('카드 거치대',row(...slots)),
     section('수치 / 상태',row(counter('score',21),counter('resource',8),counter('health',12)),gauge,log),
     kit.panel('modal',{},title('팝업 프레임'),h('p',{},'정보는 이미지가 아니라 코드로 합성한다.'),row(kit.decor('corner',{}),kit.decor('badge',{},'턴'))),
     section('공용 아이콘',h('div',{class:'uik-sample-icons'},...ICONS.map(id=>h('div',{},icon(id),id.slice(5)))))
   ));
   page.querySelector('#uikAssetList')?.remove();
   const list=h('details',{id:'uikAssetList'},h('summary',{},'48개 자산 상세 / 선택 출처'),...([...ROLE_IDS,...ICONS].map(id=>h('div',{},h('b',{},id),' — ',kit.assets.get(id)?.key||'CSS fallback'))));
   page.append(list);
 }
 draw();
}
