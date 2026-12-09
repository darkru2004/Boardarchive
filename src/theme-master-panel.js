import {h} from './ui.js';
import {surfaceProfile} from '../core/ui-surface.js';
import {readMasterInputs,saveMasterChoice,MASTER_TRIAL_GAMES,MASTER_NETWORK_DEFAULT} from './theme-master-bridge.js';
import {readMasterPreferences,commonBackground,masterAssignmentRows,PROFILES,RECOMMENDED,masterFinish,masterFrameKit,masterFrameVars,masterTypography} from '../core/theme-master.js';
import {THEME_IDS} from '../core/theme-spec.js';
export function masterSettingsCard(app){
 const scope=h('select',{id:'themeV4Scope','aria-label':'V4 설정 범위'},h('option',{value:'all'},'적용 게임 전체'),...(app.games||[]).filter(g=>MASTER_TRIAL_GAMES.includes(g.id)).map(g=>h('option',{value:g.id},g.name)));
 const choice=h('select',{id:'themeV4Choice','aria-label':'V4 테마'},h('option',{value:'auto'},'자동 추천'),h('option',{value:'off'},'기존 디자인'),...THEME_IDS.map(id=>h('option',{value:id},PROFILES[id].label)));
 const status=h('p',{id:'themeV4Status',class:'muted',role:'status'},'설정 확인 중');
 const sample=h('div',{id:'themeV4Material',style:'padding:10px;border-radius:8px;margin:6px 0'});
 const rows=masterAssignmentRows(app.allGames||app.games||[],MASTER_TRIAL_GAMES);
 const assignment=h('details',{id:'themeV4Assignment'},h('summary',{},'전체 배정표 · '+rows.filter(r=>r.status==='trial').length+'/'+rows.length+'종 적용'),...rows.map(r=>h('div',{'data-v4-assignment':r.gameId,class:'row wrap',style:'padding:4px 0;border-bottom:1px solid #8883'},h('span',{class:'grow'},r.name),h('small',{},(r.recommended?PROFILES[r.recommended].label:'기존')+' · '+({trial:'V4 적용',pending:'전환 미검증',hold:'보류'}[r.status])))));
 let prefs=null,busy=true;
 const pins=h('div',{id:'themeV4Pins'});
 const preview=()=>{
  let id=choice.value==='inherit'?(prefs?.default||'auto'):choice.value;
  if(id==='auto')id=RECOMMENDED[scope.value]||'classic';
  const p=commonBackground(id),f=masterFinish(id),profile=PROFILES[id],type=masterTypography(id);
  sample.style.fontFamily=type?.body||'';
  sample.dataset.previewTheme=id||'';
  sample.style.backgroundImage=p?p.image:'';sample.style.backgroundBlendMode=p?p.blend:'';sample.style.backgroundColor=p?p.color:'';sample.style.backgroundSize=p?'auto,auto,cover,auto':'';sample.style.color=p?profile.palette.text:'';
  sample.replaceChildren(h('strong',{},p?profile.label+' · '+p.asset.split('/').at(-1).replace('.webp',''):'게임별 추천 또는 기존 디자인'));
  if(p){
   const frameStyle=role=>{
    const kit=masterFrameKit(id,role),v=masterFrameVars(kit);
    return 'border:1px solid transparent;border-image:'+v['--tm-frame-normal']+' '+kit.slice+'/'+kit.width+' stretch;';
   };
   const controls=h('div',{class:'ba-surface-legacy-controls',style:'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px'});
   const frame=masterFrameKit(id,'button-primary'),vars=masterFrameVars(frame);
   const states=[['normal','기본'],['hover','호버'],['pressed','눌림'],['selected','선택'],['disabled','비활성']];
   for(const [state,label] of states)controls.append(h('span',{style:'display:inline-block;padding:8px 12px;border:1px solid transparent;border-image:'+vars['--tm-frame-'+state]+' '+frame.slice+'/'+frame.width+' stretch;background-color:'+profile.palette.accent+';background-image:'+f.primary+';background-size:auto,auto,'+f.scale+' auto,auto;background-blend-mode:'+f.lightBlend+';color:'+profile.palette.ink},label));
   // Render the shared surface contract with the same V4 hollow rim and real button states.
   const surfaceNode=(tag,role,label,attrs={})=>{
    const surface=surfaceProfile(id,role),kit=masterFrameKit(id,role),v=masterFrameVars(kit),pal=profile.palette;
    const paint=role==='button-primary'?'primary':role==='button-danger'?'danger':role.startsWith('button-')?'button':role.startsWith('bubble-')?'bubble':'panel';
    const bg=paint==='primary'?pal.accent:paint==='danger'?pal.danger:paint==='bubble'?pal.bubble:pal.surface;
    const ink=paint==='primary'?pal.ink:paint==='danger'?pal.dangerText:paint==='bubble'?pal.bubbleInk:pal.text;
    const style='border:1px solid transparent;border-image:'+v['--tm-frame-normal']+' '+kit.slice+'/'+kit.width+' stretch;background-color:'+bg+';background-image:'+f[paint]+';background-size:auto,auto,'+f.scale+' auto,auto;background-blend-mode:'+(paint==='primary'||paint==='bubble'?f.lightBlend:paint==='danger'?f.dangerBlend:f.blend)+';border-radius:'+f.radius+';color:'+ink+';--surface-face:'+bg+';--uik-accent:'+pal.accent+';'+Object.entries({...surface.vars,...v}).map(([k,val])=>k+':'+val).join(';');
    return h(tag,{'data-ui-surface':'on','data-ba-surface':surface.material,'data-ba-surface-kind':surface.kind,'data-surface-preview':'true','data-surface-frame':'off',style,...attrs},label);
   };
   const elevated=h('div',{class:'ba-surface-preview','data-font-preview':id==='classic'?'game':'default'},h('small',{},'입체 UI V1.5 · '+({wood:'원목',brass:'황동',soft:'소프트'}[surfaceProfile(id,'button-normal').material])+' · 프레임 없음 / 눌러보기'));
   if(id==='classic'){
    const fontChoice=h('select',{'aria-label':'클래식 미리보기 글꼴'},h('option',{value:'game'},'던파 연단된 칼날'),h('option',{value:'default'},'Noto Serif KR'));
    fontChoice.addEventListener('change',()=>{elevated.dataset.fontPreview=fontChoice.value;});
    elevated.append(h('label',{class:'ba-surface-font-switch'},'글꼴 비교 ',fontChoice),h('small',{style:'font:11px system-ui,sans-serif'},'연단된 칼날 © 2023 NEOPLE Inc.'));
   }
   const toggle=surfaceNode('button','button-primary','선택',{type:'button','aria-pressed':'false'});
   toggle.addEventListener('click',()=>toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true')));
   const panel=surfaceNode('div','panel-modal','대화상자');
   panel.append(h('div',{class:'ba-surface-preview-controls',style:'margin-top:8px'},surfaceNode('span','counter-score','24점'),surfaceNode('span','bubble-speech','내 차례야!')));
   elevated.append(h('div',{class:'ba-surface-preview-controls'},surfaceNode('button','button-normal','기본',{type:'button'}),toggle,surfaceNode('button','button-danger','취소',{type:'button'}),surfaceNode('button','button-secondary','비활성',{type:'button',disabled:true})),panel);
   const divider=masterFrameVars(masterFrameKit(id,'decor-divider'))['--tm-frame-normal'];
   const line=h('div',{style:'height:14px;margin:5px 0;background:'+divider+' center/100% 100% no-repeat'});
   const portrait=h('span',{style:'display:inline-grid;place-items:center;width:40px;height:40px;margin-right:6px;vertical-align:middle;background:'+masterFrameVars(masterFrameKit(id,'avatar-active'))['--tm-frame-normal']+' center/contain no-repeat;color:'+profile.palette.text+';font-family:'+type.display+';font-weight:'+type.weight},'24');
   sample.append(h('div',{class:'ba-surface-legacy',style:'margin-top:6px;padding:12px;border-radius:'+f.radius+';background-color:'+profile.palette.surface+';background-image:'+f.panel+';background-size:auto,auto,'+f.scale+' auto,auto;background-blend-mode:'+f.blend+';box-shadow:0 1px 2px #0003;color:'+profile.palette.text+';'+frameStyle('panel-standard')},portrait,h('span',{},'플레이어 · 24점'),line,controls),elevated);
  }
 };
 const showPins=()=>{
  const raw=scope.value==='all'?prefs?.components.all:prefs?.components.games[scope.value];
  const map=Object.fromEntries(Object.entries(raw||{}).filter(([domain])=>domain!=='font'&&domain!=='number'));
  const labels={ui:'UI',icon:'아이콘',background:'배경',dice:'주사위',token:'토큰',avatar:'캐릭터',bubble:'말풍선'};
  pins.replaceChildren(h('small',{class:'muted'},'현재 범위의 기존 컴포넌트 지정: '+(Object.keys(map||{}).length||'없음')),...Object.entries(map||{}).map(([domain,value])=>h('div',{class:'row wrap'},h('span',{class:'grow'},labels[domain]+' · '+value),h('button',{type:'button',class:'btn small',disabled:busy,'data-v4-clear-pin':domain,onclick:async()=>{if(busy)return;busy=true;save.disabled=true;try{prefs=await saveMasterChoice(app,{scope:scope.value,clearDomain:domain});status.textContent='호환 지정 해제 완료 · 다음 입장부터 적용'}catch(e){status.textContent=e.message}finally{busy=false;save.disabled=false;sync()}}},'상속으로 복귀'))));
 };
 const sync=()=>{const id=scope.value;const inherit=choice.querySelector('[value=inherit]');if(id!=='all'&&!inherit)choice.prepend(h('option',{value:'inherit'},'전체 설정 따름'));else if(id==='all'&&inherit)inherit.remove();choice.value=id==='all'?prefs?.default||'auto':prefs?.games[id]||'inherit';preview();showPins();};
 const save=h('button',{id:'themeV4Save',type:'button',class:'btn small go',disabled:true,onclick:async()=>{if(busy)return;busy=true;save.disabled=true;try{prefs=await saveMasterChoice(app,{scope:scope.value,value:choice.value});status.textContent='V4 설정 저장 완료 · 다음 입장부터 적용';sync()}catch(e){status.textContent=e.message}finally{busy=false;save.disabled=false;showPins()}}},'설정 저장');
 scope.addEventListener('change',sync);choice.addEventListener('change',preview);
 (async()=>{try{const p=readMasterPreferences(await readMasterInputs(app));if(!p.prefs)throw Error('기존 설정 확인 필요');prefs=p.prefs;busy=false;sync();status.textContent='기존 설정 출처: '+p.source+' · 다음 입장부터 적용';busy=false;save.disabled=false}catch(e){status.textContent=e.message}})();
 return h('div',{class:'paper',id:'themeV4Trial'},h('h3',{},'THEME MASTER V4'),h('p',{class:'muted'},'일반 대전 '+MASTER_TRIAL_GAMES.length+'종 · 연결 대전 '+MASTER_NETWORK_DEFAULT.length+'종 기본 적용. 테마 하나로 UI·재질·본문·제목·정적 숫자를 선택합니다. 숫자 FX는 플레이/연출 담당입니다. 기존 자산·설정은 보존합니다.'),h('div',{class:'row wrap'},scope,choice,save),sample,status,h('details',{},h('summary',{},'기존 컴포넌트 지정 관리'),h('p',{class:'muted'},'지정한 항목만 해제합니다. 설치된 이미지·폰트와 다른 범위의 설정은 보존합니다.'),pins),assignment,h('details',{},h('summary',{},'호환·비교 실행'),h('p',{class:'muted'},'아래 링크는 저장값을 바꾸지 않는 진단용입니다.'),h('div',{class:'row wrap'},h('a',{class:'btn small',href:'?themeV4=classic'},'CLASSIC 비교'),h('a',{class:'btn small',href:'?themeV4=auto'},'추천 비교'),h('a',{class:'btn small',href:'?themeV4=off'},'기존 디자인 비교'))));
}
