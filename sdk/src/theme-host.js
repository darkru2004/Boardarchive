import {isFramelessRole} from '../core/ui-surface.js';
// Host intake: explicitly selected local pilot only. No migration/storage writes.
import {THEME_IDS,AUTO_EXCLUDED,THEME_PREF_KEY,RECOMMENDED,THEME_PROFILES} from '../core/theme-spec.js';
import {automaticThemePlan,automaticPilotChoice,automaticThemeRow,AUTO_RENDER_HOLD} from '../core/theme-assignment.js';
import {defaultThemePrefs,setThemePreference} from '../core/theme-engine.js';
import {themeFor as legacyUiTheme,resolveKitAsset,resolveKitButtonState,isolatedLegacySkin,ROLE_IDS} from '../core/ui-kit.js';
import {BUILTIN_UI} from './ui-builtins.js';
import {fontThemeFor} from './fontkit.js';
import {loadPrefs,fontCandidates} from '../core/fonts.js';
import {h} from './ui.js';
import {prepareMasterTrial,masterRequest} from './theme-master-bridge.js';
import {commonBackground} from '../core/theme-master.js';
import {masterRoleMap} from './theme-master-roles.js';

export const PILOT_KEY='ba_theme_v2_pilot';
const cssURL=new URL('./theme-host.css',import.meta.url).href;
const safeId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!['constructor','prototype','all'].includes(id);
export function normalizePilot(raw){
 if(raw?.version===1&&raw.mode==='auto')return {version:1,mode:'auto'};
 if(!raw||raw.version!==1||!safeId(raw.gameId)||!THEME_IDS.includes(raw.themeId))return null;
 return {version:1,gameId:raw.gameId,themeId:raw.themeId};
}
export function readPilot(storage=globalThis.localStorage){
 try{const raw=storage?.getItem(PILOT_KEY);return raw==null?{version:1,mode:'auto'}:normalizePilot(JSON.parse(raw))}catch{return null}
}
export function writePilot(value,storage=globalThis.localStorage){
 const normalized=normalizePilot(value);
 if(value!==null&&!normalized)throw Error('잘못된 시험 설정');
 storage.setItem(PILOT_KEY,JSON.stringify(normalized||{version:1,mode:'off'}));
 return normalized;
}
export function pilotEligible(app,id){
 // No retrofit of retired/AUTO-excluded games or sandboxed iframe geometry.
 const entry=app.games?.find(g=>g.id===id&&!g.retired&&!g.test);
 return !!entry&&safeId(id)&&!AUTO_EXCLUDED.includes(id)&&!AUTO_RENDER_HOLD.includes(id)&&
  (!!legacyUiTheme(app.uiKitPrefs,id)||!!automaticThemeRow(entry,app.uiKitPrefs).themeId);
}
export function hasLegacyUserSkin(app,id){
 const legacy=legacyUiTheme(app.uiKitPrefs,id);
 const prefixes=['skin:all:','skin:'+id+':','skin:ui-common:', 'skin:theme-'+legacy+':'];
 return [...(app.skinRecs?.keys?.()||[])].some(k=>typeof k==='string'&&prefixes.some(p=>k.startsWith(p)));
}
export function pilotPrefs(app,id,choice,fontPrefs={}){
 if(!choice||choice.gameId!==id||!pilotEligible(app,id))return null;
 let p=setThemePreference(defaultThemePrefs(),{value:choice.themeId});
 // A skin record is not permission to disable a whole component. The resolver owns individual roles.
 // An installed atlas is a resource, not a theme selection. Resolve numbers
 // from the chosen theme; the user's text-only preference is still honored.
 const f=fontThemeFor(id);
 if(['body','title'].some(slot=>fontCandidates(fontPrefs,id,f,slot).length))p=setThemePreference(p,{component:'font',value:f});
 return p;
}
// Keep legacy down/off variants on the exact slot only. Other roles stay V2.
export function preserveLegacyRole(app,id,role){
 const legacy=legacyUiTheme(app.uiKitPrefs,id);
 const rec=resolveKitAsset(app.skinRecs,id,legacy,role,{legacyOverrides:!isolatedLegacySkin(id)});
 return !!(rec?.legacy&&role.startsWith('button-')&&['down','off'].some(state=>resolveKitButtonState(app.skinRecs,rec,role,state)));
}
export function themeBuiltins(theme){
 return Object.fromEntries(Object.entries(BUILTIN_UI).filter(([key])=>key.startsWith('skin:theme-'+theme+':')||(theme==='classic'&&key.startsWith('skin:ui-common:'))));
}
function linkFor(parent,doc){
 const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;parent.append(link);return link;
}
function loadLink(doc){
 const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;
 let timer,settle;
 const ready=new Promise(resolve=>{settle=ok=>{clearTimeout(timer);link.onload=link.onerror=null;resolve(ok)};link.onload=()=>settle(true);link.onerror=()=>settle(false);timer=setTimeout(()=>settle(false),12000)});
 doc.head.append(link);
 return {ready,dispose(){settle(false);link.remove()}};
}
export async function attachThemePilot({app,entry,root,ctx,isCurrent=()=>true,choice=readPilot(),master:resolved}){
 const route={entry,root,network:!!ctx.net};
 const master=resolved===undefined?await prepareMasterTrial({app,...route}):resolved;
 if(!master&&masterRequest(route))return null;
 const auto=!master&&choice?.mode==='auto';
 choice=master?{version:1,gameId:entry.id,themeId:master.context.themeId}:automaticPilotChoice(app,entry.id,choice);
 if(choice?.gameId!==entry.id||(!master&&!pilotEligible(app,entry.id))||!isCurrent())return null;
 const oldUi=ctx.ui,oldNumbers=ctx.numbers,doc=root.ownerDocument;
 let link=null,adapter=null,media=null,dead=false,restoreUiPaint=null;
 const scopes=new Map();
 function scope(element,shadow=null){
  if(dead)return ()=>{};
  if(scopes.has(element))return scopes.get(element);
  const old=element.getAttribute('data-ba-theme-v2'),oldId=element.getAttribute('data-ba-theme-id');
  element.setAttribute('data-ba-theme-v2',auto?'auto':'pilot');
  element.setAttribute('data-ba-theme-id',choice.themeId);
  if(master)element.setAttribute('data-ba-theme-master','4');
  const detach=adapter.attachScope(element);
  const shadowLink=shadow?linkFor(shadow,doc):null;
  let closed=false;const release=()=>{if(closed)return;closed=true;detach();shadowLink?.remove();if(old===null)element.removeAttribute('data-ba-theme-v2');else element.setAttribute('data-ba-theme-v2',old);if(oldId===null)element.removeAttribute('data-ba-theme-id');else element.setAttribute('data-ba-theme-id',oldId);if(master)element.removeAttribute('data-ba-theme-master');scopes.delete(element)};
  scopes.set(element,release);return release;
 }
 function dispose(){
  if(dead)return;dead=true;
  media?.dispose();for(const s of [...scopes.values()])s();adapter?.dispose();link?.dispose();
 }
 try{
  // A durable V2 configuration takes precedence over this temporary AUTO mode.
  // Its activation/migration is deliberately deferred to FINAL.
  if(auto&&(await app.storage.get('settings',THEME_PREF_KEY))!==undefined)return null;
  const fontPrefs=master?.fontPrefs??await loadPrefs(app.storage);
  if(!isCurrent())return null;
  const prefs=master?.prefs??pilotPrefs(app,entry.id,choice,fontPrefs);
  if(!prefs)return null;
  const [{createThemeAdapter,createThemeImagePool},{createThemeMediaAdapter}]=await Promise.all([import('./theme-adapter.js'),import('./theme-media-adapter.js')]);
  if(!isCurrent())return null;
  link=loadLink(doc);if(!await link.ready){console.warn('Theme stylesheet unavailable for',entry.id);dispose();return null}if(!isCurrent()){dispose();return null}
  const pool=createThemeImagePool();
  // Only an explicitly installed per-game legacy state may keep its old painter.
  const preserve=role=>preserveLegacyRole(app,entry.id,role)&&(!master||!isFramelessRole(role)||resolveKitAsset(app.skinRecs,entry.id,legacyUiTheme(app.uiKitPrefs,entry.id),role,{legacyOverrides:!isolatedLegacySkin(entry.id)})?.key?.startsWith('skin:'+entry.id+':'));
  adapter=createThemeAdapter({app,gameId:entry.id,prefs,root,fontPrefs,pool,builtins:master?Object.fromEntries(Object.entries(BUILTIN_UI).filter(([key])=>key.startsWith('skin:theme-')||(master.context.components.icon.themeId==='classic'&&key.startsWith('skin:ui-common:')))):themeBuiltins(choice.themeId),ownFontFamily:!!master,extraRoles:master?masterRoleMap(entry.id):null,legacyOverrides:!isolatedLegacySkin(entry.id),preserveRole:preserve});
  // root was already attached by Stage 4; scope() obtains the same disposer.
  scope(root);
  const result=await adapter.ready;
  if(!result?.number?.kit){console.warn('Theme number adapter unavailable for',entry.id);dispose();return null}if(!isCurrent()){dispose();return null}
  media=createThemeMediaAdapter({design:adapter.design,app,presentationAdapter:adapter,pool});
  // Do not load/paint CLASSIC frame assets underneath V2. Only a legacy
  // button with explicitly installed alternate states keeps legacy ownership.
  restoreUiPaint=oldUi.delegatePaint(ROLE_IDS.filter(preserve));
  const wrap=Object.create(oldUi);
  const shadowOwners=new Map();
  wrap.attachShadowScope=(shadow,element)=>{
   if(shadowOwners.has(element))return shadowOwners.get(element);
   const legacy=oldUi.attachShadowScope(shadow,element),v2=scope(element,shadow);
   let closed=false;const release=()=>{if(closed)return;closed=true;v2();legacy();shadowOwners.delete(element)};
   shadowOwners.set(element,release);return release;
  };
  wrap.modal=(content,options={})=>{
   let release=()=>{};
   const m=oldUi.modal(content,{...options,onClose:()=>{release();options.onClose?.()}});
   release=scope(m.el);return m;
  };
  wrap.refresh=()=>{const state=oldUi.refresh();adapter.refresh();return state};
  wrap.dispose=()=>{for(const release of [...shadowOwners.values()])release();dispose();oldUi.dispose()};
  const n=result.number;
  const numbers={theme:n.kit.theme,key:n.kit.key,get status(){return n.kit.status},ready:n.ready,render:n.render,update:n.update,dispose:n.dispose};
  // Keep original semantic game theme; expose V2 separately for common dice presenter.
  oldNumbers.dispose();ctx.ui=wrap;ctx.numbers=numbers;ctx.design=adapter.design;
  if(master)ctx.themeMaster=master.context;
  const handle={dispose,afterMount(){
   if(dead||!root.isConnected)return;
   // Never replace game art or an existing background. Only add paint behind unpainted game root.
   const hasArt=[...(app.portraits?.keys?.()||[])].some(k=>typeof k==='string'&&k.startsWith('art:'+entry.id+':')&&/:(?:bg|table|background)(?:-[a-z0-9]+)?:\d+$/.test(k));
   if(!hasArt&&!root.getAttribute('data-skins')?.split(' ').includes('screen'))media.attachBackground(root,{preserveExisting:true,finish:master?commonBackground(master.context.components.background.themeId):null});
   adapter.refresh();
  }};
  ctx.themePilot=handle;return handle;
 }catch(error){dispose();restoreUiPaint?.();console.warn('Theme V2 pilot unavailable; legacy presentation retained',error);return null}
}
export function themePilotCard(app){
 const current=readPilot(),ids=app.games.filter(g=>pilotEligible(app,g.id));
 const game=h('select',{id:'themeV2PilotGame'},...ids.map(g=>h('option',{value:g.id},g.name)));
 const theme=h('select',{id:'themeV2PilotTheme'},...THEME_IDS.map(id=>h('option',{value:id},id.toUpperCase())));
 const selectRecommended=()=>{if(RECOMMENDED[game.value])theme.value=RECOMMENDED[game.value]};
 game.addEventListener('change',selectRecommended);selectRecommended();
 if(current&&ids.some(g=>g.id===current.gameId)){game.value=current.gameId;theme.value=current.themeId}
 const status=h('p',{class:'muted',id:'themeV2PilotStatus'});
 const registry=app.allGames||app.games;
 let plan=automaticThemePlan(registry,app.uiKitPrefs);
 const refresh=()=>{plan=automaticThemePlan(registry,app.uiKitPrefs);auto.disabled=!plan.eligible;const p=readPilot();status.textContent=p?.mode==='auto'?'자동 배정 시험 ON · 최대 '+plan.eligible+'종 · 다음 입장부터 적용':p?'시험 ON · '+p.gameId+' / '+p.themeId.toUpperCase()+' · 다음 입장부터 적용':'시험 OFF · 기존 디자인 사용';const open=preview.open;preview.replaceChildren(...assignmentRows());preview.open=open;};
 const auto=h('button',{type:'button',class:'btn small go',id:'themeV2AutoEnable',disabled:!plan.eligible,onclick:()=>{try{writePilot({version:1,mode:'auto'});refresh()}catch(e){status.textContent=e.message}}},'자동 배정 시험 적용');
 const reasons={recommended:'시험 가능',excluded:'자동 제외',inactive:'비활성', 'user-off':'사용자 OFF','user-choice':'사용자 지정 유지','invalid-choice':'설정 확인 필요','renderer-hold':'iframe 검수 대기','legacy-layout-hold':'레이아웃 검수 대기',unregistered:'미배정'};
 const names=new Map(registry.map(g=>[g.id,g.name]));
 const assignmentRows=()=>[h('summary',{},'자동 배정표 · '+plan.recommended+'/'+plan.total+'종 추천 · '+plan.eligible+'종 시험 가능'),...plan.rows.map(r=>h('div',{class:'row wrap','data-theme-assignment':r.gameId,style:'gap:8px;padding:4px 0;border-bottom:1px dashed #0002'},h('span',{class:'grow'},names.get(r.gameId)),h('small',{},(r.recommended?.toUpperCase()||'OFF')+' · '+(reasons[r.reason]||'확인 필요'))))];
 const preview=h('details',{id:'themeV2Assignment'},...assignmentRows());
 const enable=h('button',{type:'button',class:'btn small go',id:'themeV2PilotEnable',disabled:!ids.length,onclick:()=>{try{writePilot({version:1,gameId:game.value,themeId:theme.value});refresh()}catch(e){status.textContent=e.message}}},'선택 게임 시험 적용');
 const off=h('button',{type:'button',class:'btn small',id:'themeV2PilotOff',onclick:()=>{try{writePilot(null);refresh()}catch(e){status.textContent=e.message}}},'OFF · 기존 디자인');
 refresh();
 return h('div',{class:'paper',id:'themeV2PilotCard'},h('h3',{},'구형 엔진 호환·진단'),h('details',{id:'themeV2Compatibility'},h('summary',{},'기존 엔진 호환·진단'),h('p',{class:'muted'},'미전환 게임과 기존 설정 검증 전용. V4 저장 설정은 우선하며 아래 기존 엔진 링크에서 이전 표현을 비교할 수 있습니다.'),h('div',{class:'row wrap'},game,theme,enable,auto,off),status,preview,h('a',{class:'btn small',href:'?themeV4=off'},'기존 엔진 비교 실행'),h('a',{href:'labs/theme-v2/lab.html',target:'_blank',rel:'noopener',class:'btn small'},'THEME LAB 2.0')));
}
