// Options surface: policy controls and inventory; no eager image previews or audio playback.
import {h,toast} from './ui.js';
import {THEMES as UI_THEMES,themeFor as uiThemeFor} from '../core/ui-kit.js';
import {saveUiKitPref} from './ui-kit.js';
import {FONT_PROFILES,fontThemeFor} from './fontkit.js';
import {themeFor as numberThemeFor,storedAtlas,safeAtlas,inspectNumberAtlases} from './number-kit.js';
import {assetInventory,numberMode,setNumberMode,setThemeBgm,savePresentationPrefs,bgmScopes,DICE_SPEEDS,normalizeDiceSpeed} from '../core/presentation-options.js';
import {listAll} from '../core/sounds.js';
const opt=(v,label,selected)=>h('option',{value:v,selected},label);
const textMode=m=>m==='text'?'텍스트':'자동 이미지 / 텍스트';
const labelTheme=t=>FONT_PROFILES[t]?.label||t;
export function optionsOverview(app,{design,assets}){
 const rows=assetInventory(app.games,app.portraits);
 const n=app.games.filter(g=>!!uiThemeFor(app.uiKitPrefs,g.id)).length;
 return h('div',{class:'paper',id:'optionsOverview'},h('h3',{},'자동 설정 현황'),
  h('div',{class:'muted'},'기존 UI 호환 대상 '+n+'/'+app.games.length+'종 · 대문 저장 '+rows.filter(r=>r.cover).length+'/'+rows.length+'종'),
  h('div',{class:'muted'},'설정은 자동을 기본으로, 필요할 때만 예외를 지정하세요. 실제 화면 적용과 자산 설치 여부는 서로 다른 항목입니다.'),
  h('div',{class:'row wrap',style:'gap:6px;margin-top:8px'},h('button',{class:'btn small go',onclick:design},'디자인 관리'),h('button',{class:'btn small',onclick:assets},'자산·백업'),h('a',{class:'btn small',id:'uiLabGeneralLink',href:'#/uilab'},'UI LAB')));
}
export function presentationCard(app,plainName,{onChange=()=>{}}={}){
 let scope='all',busy=false,legacyOpen=false;const box=h('div',{id:'presentationCard'});
 const update=async(fn)=>{if(busy)return;busy=true;draw();try{await fn();onChange();toast('다음 게임 실행부터 적용돼요')}catch(e){toast(e.message)}finally{busy=false;draw()}};
 function draw(){
  const p=app.presentationPrefs,up=app.uiKitPrefs||{},g=app.games.find(g=>g.id===scope),theme=g?numberThemeFor(g.id):null;
  const uiValue=scope==='all'?(up.default||'auto'):(up.games?.[scope]||'inherit');
  const nm=scope==='all'?(p?.numberDefault||'auto'):(p?.numberGames?.[scope]||'inherit');
  const scopeSelect=h('select',{id:'designScope',disabled:busy,onchange:e=>{scope=e.target.value;draw()}},opt('all','모든 게임',scope==='all'),...app.games.map(g=>opt(g.id,plainName(g.name),scope===g.id)));
  const ui=h('select',{id:'designUiMode',disabled:busy,onchange:e=>{const v=e.target.value;update(()=>saveUiKitPref(app,scope,v))}},
    scope!=='all'?opt('inherit','전체 설정 상속',uiValue==='inherit'):null,opt('auto','자동 추천',uiValue==='auto'),opt('off','기존 UI 유지',uiValue==='off'),...UI_THEMES.map(t=>opt(t,t.toUpperCase(),uiValue===t)));
  const nums=h('select',{id:'designNumberMode',disabled:busy,onchange:e=>{const v=e.target.value;update(()=>savePresentationPrefs(app,setNumberMode(app.presentationPrefs,scope,v)))}},
    scope!=='all'?opt('inherit','전체 설정 상속',nm==='inherit'):null,opt('auto','자동 (FX 숫자 이미지)',nm==='auto'),opt('text','텍스트만',nm==='text'));
  const legacy=h('details',{id:'legacyUiCompatibility'},h('summary',{},'고급 · 기존 UI 호환 설정'),h('div',{style:'margin-top:8px'},h('label',{},'기존 UI 선택',ui)),h('small',{class:'muted'},'이전 게임용 설정입니다. 명시적으로 지정한 기존 UI와 OFF는 자동 테마보다 우선합니다. 테마가 맡은 역할에 기존 그림 틀을 추가로 칠하지 않습니다.'));
  legacy.open=legacyOpen;legacy.addEventListener('toggle',()=>{legacyOpen=legacy.open});
  const diagnostic=h('div',{id:'numberAtlasDiagnostics',class:'muted','aria-live':'polite'},'검사하면 저장된 그림 숫자 10종의 이미지 디코딩과 800×960 규격을 확인합니다.');
  const check=h('button',{type:'button',class:'btn small',id:'checkNumberAtlases',onclick:async()=>{
   check.disabled=true;diagnostic.textContent='설치된 숫자 팩 검사 중…';
   try{const report=await inspectNumberAtlases(app.portraits);const labels={ready:'정상',missing:'미설치',invalid:'형식/디코딩 오류',timeout:'검사 시간 초과'};
    diagnostic.replaceChildren(h('div',{},'정상 '+report.filter(r=>r.status==='ready').length+'/'+report.length+'종'),...report.map(r=>h('div',{'data-number-atlas-status':r.status},labelTheme(r.theme)+' · '+labels[r.status])));
   }catch(error){diagnostic.textContent='검사 실패: '+error.message}finally{check.disabled=false}
  }},'그림 숫자 팩 검사');
  box.replaceChildren(h('h4',{},'테마 세부 설정'),h('label',{},'적용 범위',scopeSelect),
   h('div',{style:'margin-top:8px'},h('label',{},'숫자 FX 표시',nums)),
   g?h('div',{class:'muted',style:'margin-top:8px'},'기존 UI 호환: '+(uiThemeFor(up,g.id)||'게임 고유 UI')+' · 숫자: '+textMode(numberMode(p,g.id))+' · 기존 추천 숫자 팩 '+labelTheme(theme)+' '+(safeAtlas(storedAtlas(app.portraits,theme))?'저장됨 (미검증)':'미설치 또는 형식 오류')):h('div',{class:'muted',style:'margin-top:8px'},'기존 UI 예외 '+app.games.filter(g=>!!up.games?.[g.id]).length+'종 · 숫자 예외 '+app.games.filter(g=>!!p?.numberGames?.[g.id]).length+'종'),
   h('div',{class:'muted',style:'margin-top:6px'},'HUD 숫자와 점수 카운터는 선택된 폰트로 표시합니다. 공용 숫자 팩은 일시적인 FX 전용입니다. 카드·지폐 등 게임 고유 숫자 이미지는 이 설정의 영향을 받지 않습니다.'),check,diagnostic,legacy,
   h('a',{class:'btn small',id:'uiLabLink',href:'#/uilab',style:'margin-top:8px'},'UI LAB · 고급 미리보기'));
 }
 draw();return box;
}
export function themeMusicCard(app,plainName){
 const box=h('div',{class:'paper',id:'themeMusicCard'},h('h3',{},'테마 BGM 공유'),h('div',{class:'muted'},'설치된 메인 음악 확인 중…'));
 let theme='classic',busy=false;
 listAll(app.storage).then(all=>{
  const installed=new Set(all.filter(x=>x.slot==='bgm.main').map(x=>x.scope));
  const candidates=app.games.filter(g=>!g.retired&&g.id!=='sealed'&&installed.has(g.id));
  function draw(){
   const p=app.presentationPrefs,chosen=p?.bgmThemes?.[theme]||'',games=app.games.filter(g=>!g.retired&&g.id!=='sealed'&&fontThemeFor(g.id)===theme);
   const t=h('select',{id:'bgmThemeScope',disabled:busy,onchange:e=>{theme=e.target.value;draw()}},...Object.entries(FONT_PROFILES).map(([id,f])=>opt(id,f.label,theme===id)));
   const s=h('select',{id:'bgmThemeSource',disabled:busy,onchange:async e=>{if(busy)return;const v=e.target.value;busy=true;draw();try{await savePresentationPrefs(app,setThemeBgm(app.presentationPrefs,theme,v));toast('테마 BGM 설정을 저장했어요')}catch(err){toast(err.message)}finally{busy=false;draw()}}},
    opt('','지정 안 함 (기존 공용 음악)',!chosen),chosen&&!candidates.some(g=>g.id===chosen)?opt(chosen,'저장된 원본 없음 · 공용으로 대체',true):null,...candidates.map(g=>opt(g.id,plainName(g.name),chosen===g.id)));
   const shared=games.filter(g=>!installed.has(g.id)&&bgmScopes(p,g.id,theme,'bgm.main',app.games.filter(x=>!x.retired).map(x=>x.id)).some(id=>id!=='all'&&id!==g.id&&installed.has(id))).length;
   box.replaceChildren(h('h3',{},'테마 BGM 공유'),h('div',{class:'muted'},'게임 전용 메인 음악 → 직접 지정한 테마 음악 → 공용 메인 음악. 파일을 복사하지 않습니다.'),
    h('label',{},'테마',t),h('div',{style:'margin-top:6px'},h('label',{},'공유할 음악 원본',s)),
    h('div',{class:'muted',style:'margin-top:8px'},'전용 음악 '+games.filter(g=>installed.has(g.id)).length+'/'+games.length+'종 · 테마 음악 공유 대상 '+shared+'종 · 공용 '+(installed.has('all')?'설치됨':'미설치')),
    h('small',{},'SEALED 및 승패·특수 장면 음악은 테마 공유 대상이 아닙니다. 테마 음악은 직접 지정할 때만 사용합니다.'));
  }
  draw();
 }).catch(()=>box.replaceChildren(h('h3',{},'테마 BGM 공유'),h('div',{class:'muted'},'음원 목록을 읽지 못했어요. 기존 설정은 그대로 유지합니다.')));
 return box;
}

export function diceSpeedCard(app){
 const labels=['느리게 (0.5배)','기본 (1배)','빠르게 (1.5배)','매우 빠르게 (2배)'];
 const select=h('select',{id:'archiveDiceSpeed','aria-label':'주사위 굴림 속도',onchange:async()=>{
   select.disabled=true;try{await savePresentationPrefs(app,{...app.presentationPrefs,diceSpeed:normalizeDiceSpeed(Number(select.value))});toast('주사위 속도를 저장했어요')}catch(e){select.value=String(normalizeDiceSpeed(app.presentationPrefs?.diceSpeed));toast(e.message)}finally{select.disabled=false}
 }},...DICE_SPEEDS.map((v,i)=>opt(String(v),labels[i],normalizeDiceSpeed(app.presentationPrefs?.diceSpeed)===v)));
 return h('div',{class:'paper',id:'diceSpeedCard'},h('h3',{},'주사위 굴림 속도'),h('label',{},'모든 주사위 게임',select),h('div',{class:'muted',style:'margin-top:6px'},'다음 게임부터 적용됩니다. 연결 게임에서는 방장의 속도를 따릅니다. 눈금과 게임 규칙에는 영향을 주지 않습니다.'));
}
