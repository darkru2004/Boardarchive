// Host intake: explicitly selected local pilot only. No migration/storage writes.
import {THEME_IDS,AUTO_EXCLUDED,THEME_PREF_KEY,RECOMMENDED} from '../core/theme-spec.js';
import {automaticThemePlan,automaticPilotChoice} from '../core/theme-assignment.js';
import {defaultThemePrefs,setThemePreference} from '../core/theme-engine.js';
import {themeFor as legacyUiTheme} from '../core/ui-kit.js';
import {themeFor as legacyNumberTheme,safeAtlas} from './number-kit.js';
import {fontThemeFor} from './fontkit.js';
import {loadPrefs,fontCandidates} from '../core/fonts.js';
import {h} from './ui.js';

export const PILOT_KEY='ba_theme_v2_pilot';
const cssURL=new URL('./theme-host.css',import.meta.url).href;
const safeId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&!['constructor','prototype','all'].includes(id);
export function normalizePilot(raw){
 if(raw?.version===1&&raw.mode==='auto')return {version:1,mode:'auto'};
 if(!raw||raw.version!==1||!safeId(raw.gameId)||!THEME_IDS.includes(raw.themeId))return null;
 return {version:1,gameId:raw.gameId,themeId:raw.themeId};
}
export function readPilot(storage=globalThis.localStorage){
 try{return normalizePilot(JSON.parse(storage?.getItem(PILOT_KEY)||'null'))}catch{return null}
}
export function writePilot(value,storage=globalThis.localStorage){
 const normalized=normalizePilot(value);
 if(value!==null&&!normalized)throw Error('잘못된 시험 설정');
 if(normalized)storage.setItem(PILOT_KEY,JSON.stringify(normalized));else storage.removeItem(PILOT_KEY);
 return normalized;
}
export function pilotEligible(app,id){
 // No retrofit of retired/AUTO-excluded games or sandboxed iframe geometry.
 return safeId(id)&&!AUTO_EXCLUDED.includes(id)&&id!=='mint-delivery'&&
  !!legacyUiTheme(app.uiKitPrefs,id)&&!!app.games?.some(g=>g.id===id&&!g.retired&&!g.test);
}
export function hasLegacyUserSkin(app,id){
 const legacy=legacyUiTheme(app.uiKitPrefs,id);
 const prefixes=['skin:all:','skin:'+id+':','skin:ui-common:', 'skin:theme-'+legacy+':'];
 return [...(app.skinRecs?.keys?.()||[])].some(k=>typeof k==='string'&&prefixes.some(p=>k.startsWith(p)));
}
export function pilotPrefs(app,id,choice,fontPrefs={}){
 if(!choice||choice.gameId!==id||!pilotEligible(app,id))return null;
 let p=setThemePreference(defaultThemePrefs(),{value:choice.themeId});
 // Preserve custom legacy frame states and user-selected images until unified asset parity is proven.
 if(hasLegacyUserSkin(app,id))for(const component of ['ui','icon','avatar','bubble'])p=setThemePreference(p,{component,value:'off'});
 const n=legacyNumberTheme(id),f=fontThemeFor(id);
 const atlas=app.portraits?.get?.('number:'+n+':atlas');
 if(safeAtlas(typeof atlas==='string'?atlas:atlas?.dataUrl))p=setThemePreference(p,{component:'number',value:n});
 if(['body','title'].some(slot=>fontCandidates(fontPrefs,id,f,slot).length))p=setThemePreference(p,{component:'font',value:f});
 return p;
}
function linkFor(parent,doc){
 const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;parent.append(link);return link;
}
function loadLink(doc){
 const link=doc.createElement('link');link.rel='stylesheet';link.href=cssURL;
 let timer,settle;
 const ready=new Promise(resolve=>{settle=ok=>{clearTimeout(timer);link.onload=link.onerror=null;resolve(ok)};link.onload=()=>settle(true);link.onerror=()=>settle(false);timer=setTimeout(()=>settle(false),3500)});
 doc.head.append(link);
 return {ready,dispose(){settle(false);link.remove()}};
}
export async function attachThemePilot({app,entry,root,ctx,isCurrent=()=>true,choice=readPilot()}){
 const auto=choice?.mode==='auto';
 choice=automaticPilotChoice(app,entry.id,choice);
 if(choice?.gameId!==entry.id||!pilotEligible(app,entry.id)||!isCurrent())return null;
 const oldUi=ctx.ui,oldNumbers=ctx.numbers,doc=root.ownerDocument;
 let link=null,adapter=null,media=null,dead=false;
 const scopes=new Map();
 function scope(element,shadow=null){
  if(dead)return ()=>{};
  if(scopes.has(element))return scopes.get(element);
  const old=element.getAttribute('data-ba-theme-v2');
  element.setAttribute('data-ba-theme-v2',auto?'auto':'pilot');
  const detach=adapter.attachScope(element);
  const shadowLink=shadow?linkFor(shadow,doc):null;
  let closed=false;const release=()=>{if(closed)return;closed=true;detach();shadowLink?.remove();if(old===null)element.removeAttribute('data-ba-theme-v2');else element.setAttribute('data-ba-theme-v2',old);scopes.delete(element)};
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
  const fontPrefs=await loadPrefs(app.storage);
  if(!isCurrent())return null;
  const prefs=pilotPrefs(app,entry.id,choice,fontPrefs);
  if(!prefs)return null;
  const [{createThemeAdapter,createThemeImagePool},{createThemeMediaAdapter}]=await Promise.all([import('./theme-adapter.js'),import('./theme-media-adapter.js')]);
  if(!isCurrent())return null;
  link=loadLink(doc);if(!await link.ready||!isCurrent()){dispose();return null}
  const pool=createThemeImagePool();
  adapter=createThemeAdapter({app,gameId:entry.id,prefs,root,fontPrefs,pool});
  // root was already attached by Stage 4; scope() obtains the same disposer.
  scope(root);
  const result=await adapter.ready;
  if(!result?.number?.kit||!isCurrent()){dispose();return null}
  media=createThemeMediaAdapter({design:adapter.design,app,presentationAdapter:adapter,pool});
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
  const handle={dispose,afterMount(){
   if(dead||!root.isConnected||hasLegacyUserSkin(app,entry.id))return;
   // Never replace game art or an existing background. Only add paint behind unpainted game root.
   const hasArt=[...(app.portraits?.keys?.()||[])].some(k=>typeof k==='string'&&k.startsWith('art:'+entry.id+':')&&/:(?:bg|table|background)(?:-[a-z0-9]+)?:\d+$/.test(k));
   if(!hasArt&&!root.hasAttribute('data-skins'))media.attachBackground(root,{preserveExisting:true});
   adapter.refresh();
  }};
  ctx.themePilot=handle;return handle;
 }catch(error){dispose();console.warn('Theme V2 pilot unavailable; legacy presentation retained',error);return null}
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
 const plan=automaticThemePlan(registry,app.uiKitPrefs);
 const refresh=()=>{const p=readPilot();status.textContent=p?.mode==='auto'?'자동 배정 시험 ON · 최대 '+plan.eligible+'종 · 다음 입장부터 적용':p?'시험 ON · '+p.gameId+' / '+p.themeId.toUpperCase()+' · 다음 입장부터 적용':'시험 OFF · 기존 디자인 사용'};
 const auto=h('button',{type:'button',class:'btn small go',id:'themeV2AutoEnable',disabled:!plan.eligible,onclick:()=>{try{writePilot({version:1,mode:'auto'});refresh()}catch(e){status.textContent=e.message}}},'자동 배정 시험 적용');
 const reasons={recommended:'시험 가능',excluded:'자동 제외',inactive:'비활성', 'user-off':'사용자 OFF','user-choice':'사용자 지정 유지','invalid-choice':'설정 확인 필요','renderer-hold':'iframe 검수 대기','legacy-layout-hold':'레이아웃 검수 대기',unregistered:'미배정'};
 const names=new Map(registry.map(g=>[g.id,g.name]));
 const preview=h('details',{id:'themeV2Assignment'},h('summary',{},'자동 배정표 · '+plan.recommended+'/'+plan.total+'종 추천 · '+plan.eligible+'종 시험 가능'),...plan.rows.map(r=>h('div',{class:'row wrap','data-theme-assignment':r.gameId,style:'gap:8px;padding:4px 0;border-bottom:1px dashed #0002'},h('span',{class:'grow'},names.get(r.gameId)),h('small',{},(r.recommended?.toUpperCase()||'OFF')+' · '+reasons[r.reason]))));
 const enable=h('button',{type:'button',class:'btn small go',id:'themeV2PilotEnable',disabled:!ids.length,onclick:()=>{try{writePilot({version:1,gameId:game.value,themeId:theme.value});refresh()}catch(e){status.textContent=e.message}}},'선택 게임 시험 적용');
 const off=h('button',{type:'button',class:'btn small',id:'themeV2PilotOff',onclick:()=>{try{writePilot(null);refresh()}catch(e){status.textContent=e.message}}},'OFF · 기존 디자인');
 refresh();
 return h('div',{class:'paper',id:'themeV2PilotCard'},h('h3',{},'THEME ENGINE V2 · 시험 이식'),h('p',{class:'muted'},'기본 OFF. 개별 시험 또는 전체 자동 배정 시험 중 하나를 선택합니다. 기존 사용자 지정·OFF는 자동 배정보다 우선합니다. 기존 사용자 UI 이미지·숫자·글꼴은 보존하며 실제 설정 이행은 하지 않습니다.'),h('div',{class:'row wrap'},game,theme,enable,auto,off),status,preview,h('a',{href:'theme-lab-v2/lab.html',target:'_blank',rel:'noopener',class:'btn small'},'THEME LAB 2.0'));
}
