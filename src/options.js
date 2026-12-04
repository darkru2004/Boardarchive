// Options surface: policy controls and inventory; no eager image previews or audio playback.
import {h,toast} from './ui.js';
import {THEMES as UI_THEMES,themeFor as uiThemeFor} from '../core/ui-kit.js';
import {saveUiKitPref} from './ui-kit.js';
import {FONT_PROFILES,fontThemeFor} from './fontkit.js';
import {themeFor as numberThemeFor,atlasKey,safeAtlas} from './number-kit.js';
import {assetInventory,numberMode,setNumberMode,setThemeBgm,savePresentationPrefs,bgmScopes} from '../core/presentation-options.js';
import {listAll} from '../core/sounds.js';
const opt=(v,label,selected)=>h('option',{value:v,selected},label);
const textMode=m=>m==='text'?'텍스트':'자동 이미지 / 텍스트';
const labelTheme=t=>FONT_PROFILES[t]?.label||t;
export function optionsOverview(app,{design,assets}){
 const rows=assetInventory(app.games,app.portraits);
 const n=app.games.filter(g=>!!uiThemeFor(app.uiKitPrefs,g.id)).length;
 return h('div',{class:'paper',id:'optionsOverview'},h('h3',{},'자동 설정 현황'),
  h('div',{class:'muted'},'공용 UI 선택 '+n+'/'+app.games.length+'종 · 대문 저장 '+rows.filter(r=>r.cover).length+'/'+rows.length+'종'),
  h('div',{class:'muted'},'설정은 자동을 기본으로, 필요할 때만 예외를 지정하세요. 실제 화면 적용과 자산 설치 여부는 서로 다른 항목입니다.'),
  h('div',{class:'row wrap',style:'gap:6px;margin-top:8px'},h('button',{class:'btn small go',onclick:design},'디자인 관리'),h('button',{class:'btn small',onclick:assets},'자산·백업'),h('a',{class:'btn small',id:'uiLabGeneralLink',href:'#/uilab'},'UI LAB')));
}
export function presentationCard(app,plainName){
 let scope='all',busy=false;const box=h('div',{class:'paper',id:'presentationCard'});
 const update=async(fn)=>{if(busy)return;busy=true;draw();try{await fn();toast('다음 게임 실행부터 적용돼요')}catch(e){toast(e.message)}finally{busy=false;draw()}};
 function draw(){
  const p=app.presentationPrefs,up=app.uiKitPrefs||{},g=app.games.find(g=>g.id===scope),theme=g?numberThemeFor(g.id):null;
  const uiValue=scope==='all'?(up.default||'auto'):(up.games?.[scope]||'inherit');
  const nm=scope==='all'?(p?.numberDefault||'auto'):(p?.numberGames?.[scope]||'inherit');
  const scopeSelect=h('select',{id:'designScope',disabled:busy,onchange:e=>{scope=e.target.value;draw()}},opt('all','모든 게임',scope==='all'),...app.games.map(g=>opt(g.id,plainName(g.name),scope===g.id)));
  const ui=h('select',{id:'designUiMode',disabled:busy,onchange:e=>{const v=e.target.value;update(()=>saveUiKitPref(app,scope,v))}},
    scope!=='all'?opt('inherit','전체 설정 상속',uiValue==='inherit'):null,opt('auto','자동 추천',uiValue==='auto'),opt('off','기존 UI 유지',uiValue==='off'),...UI_THEMES.map(t=>opt(t,t.toUpperCase(),uiValue===t)));
  const nums=h('select',{id:'designNumberMode',disabled:busy,onchange:e=>{const v=e.target.value;update(()=>savePresentationPrefs(app,setNumberMode(app.presentationPrefs,scope,v)))}},
    scope!=='all'?opt('inherit','전체 설정 상속',nm==='inherit'):null,opt('auto','자동 (이미지 우선)',nm==='auto'),opt('text','텍스트만',nm==='text'));
  box.replaceChildren(h('h3',{},'공용 UI · 숫자'),h('label',{},'적용 범위',scopeSelect),
   h('div',{style:'margin-top:8px'},h('label',{},'UI 테마',ui)),h('div',{style:'margin-top:8px'},h('label',{},'숫자 표현',nums)),
   g?h('div',{class:'muted',style:'margin-top:8px'},'선택된 UI: '+(uiThemeFor(up,g.id)||'기존 UI')+' · 폰트 추천: '+labelTheme(fontThemeFor(g.id))+' · 숫자: '+textMode(numberMode(p,g.id))+' / '+labelTheme(theme)+' · 이미지 데이터 '+(safeAtlas(app.portraits?.get(atlasKey(theme)))?'저장됨 (실행 시 검증)':'미설치')):h('div',{class:'muted',style:'margin-top:8px'},'게임별 UI 선택 '+app.games.filter(g=>!!up.games?.[g.id]).length+'종 · 숫자 예외 '+app.games.filter(g=>!!p?.numberGames?.[g.id]).length+'종'),
   h('div',{class:'muted',style:'margin-top:6px'},'숫자 이미지는 공용 숫자 엔진을 사용하는 표시에서만 적용됩니다. 모든 게임의 숫자를 바꿨다는 뜻은 아닙니다.'),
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
