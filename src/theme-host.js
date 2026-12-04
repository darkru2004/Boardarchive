// Host intake: explicitly selected local pilot only. No migration/storage writes.
import {THEME_IDS,AUTO_EXCLUDED} from '../core/theme-spec.js';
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
 if(choice?.gameId!==entry.id||!pilotEligible(app,entry.id)||!isCurrent())return null;
 const oldUi=ctx.ui,oldNumbers=ctx.numbers,doc=root.ownerDocument;
 let link=null,adapter=null,media=null,dead=false;
 const scopes=new Map();
 function scope(element,shadow=null){
  if(dead)return ()=>{};
  if(scopes.has(element))return scopes.get(element);
  const old=element.getAttribute('data-ba-theme-v2');
  element.setAttribute('data-ba-theme-v2','pilot');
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
 if(current&&ids.some(g=>g.id===current.gameId)){game.value=current.gameId;theme.value=current.themeId}
 const status=h('p',{class:'muted',id:'themeV2PilotStatus'});
 const refresh=()=>{const p=readPilot();status.textContent=p?'시험 ON · '+p.gameId+' / '+p.themeId.toUpperCase()+' · 다음 입장부터 적용':'시험 OFF · 기존 디자인 사용'};
 const enable=h('button',{type:'button',class:'btn small go',id:'themeV2PilotEnable',disabled:!ids.length,onclick:()=>{try{writePilot({version:1,gameId:game.value,themeId:theme.value});refresh()}catch(e){status.textContent=e.message}}},'선택 게임 시험 적용');
 const off=h('button',{type:'button',class:'btn small',id:'themeV2PilotOff',onclick:()=>{try{writePilot(null);refresh()}catch(e){status.textContent=e.message}}},'OFF · 기존 디자인');
 refresh();
 return h('div',{class:'paper',id:'themeV2PilotCard'},h('h3',{},'THEME ENGINE V2 · 시험 이식'),h('p',{class:'muted'},'기본 OFF. 선택한 게임 하나만 다음 입장부터 변경합니다. 기존 저장·AI·규칙·사용자 자산을 변경하지 않습니다. 기존 사용자 UI 이미지가 있는 게임은 구형 프레임을 유지합니다.'),h('div',{class:'row wrap'},game,theme,enable,off),status,h('a',{href:'theme-lab-v2/lab.html',target:'_blank',rel:'noopener',class:'btn small'},'THEME LAB 2.0'));
}
