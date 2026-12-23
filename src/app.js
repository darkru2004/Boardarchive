import {loadFamily} from '../core/family-profile.js';
import { createIdbStorage, ensureDataSchema } from '../core/storage.js';
import { initSounds, loadScope } from './sounds.js';
import { migrateBgm } from '../core/sounds.js';
import { parseCharacters, makeLookup } from '../core/characters.js';
import { isSafePortrait } from '../core/backup.js';
import { loadSkins } from './skin.js';
import {loadPortraitIndex,loadGameArt,releaseGameArt,artResidency} from '../core/art-residency.js';
import { h, toast } from './ui.js';
import { applyAlbumFonts } from './fontkit.js';
import { fxLabView } from './fxlab.js';
import {makeFx} from './fx.js';
import {createButtonArtFX} from './button-art-fx.js';
import {surfaceProfile} from '../core/ui-surface.js';
import { loadUiKitPrefs } from './ui-kit.js';
import {loadPresentationPrefs} from '../core/presentation-options.js';
import { homeView, dexView, recordsView, gameRecordsView, settingsView, setupPanel } from './views.js?v=multiplayer-ui-20261204';

const ARCHIVE_ART = ['logo-wide','logo-emblem','banner-pc','banner-mobile','bg-main','texture-panel','icon-play','icon-album','icon-record','icon-settings','medal-bronze','medal-silver','medal-gold','medal-locked','frame-game','frame-favorite','loading-pc','loading-mobile'];
function applyArchiveArt(app) {
  const root=document.documentElement;
  for(const id of ARCHIVE_ART){
    const url=app.portraits.get('archive:'+id);
    if(isSafePortrait(url)){root.style.setProperty('--aa-'+id,'url("'+url+'")');root.classList.add('aa-'+id);}
    else{root.style.removeProperty('--aa-'+id);root.classList.remove('aa-'+id);}
  }
}
function showArchiveLoading(){
  if(!document.documentElement.classList.contains('aa-loading-pc')&&!document.documentElement.classList.contains('aa-loading-mobile'))return;
  const cover=h('div',{id:'archiveLoading',role:'status','aria-label':'아카이브 불러오는 중'});
  document.body.append(cover);return cover;
}
import {openOnlineJoin} from './online-ui.js';
import {parseInvite} from '../core/online-lobby.js';

// Reuse the exact two installed UNO trial images, without hydrating other game artwork.
const ARCHIVE_FX_GROUPS=['ui-click-flash','ui-confirm-ring'];
let archiveFx=null,archiveButtonFX=null,archiveFxGeneration=0;
async function refreshArchiveButtonFX(app){
 const generation=++archiveFxGeneration;
 try{
  const keys=ARCHIVE_FX_GROUPS.map(g=>'art:uno:'+g+':01').filter(k=>app.portraits.has(k));
  if(!keys.length){archiveButtonFX?.dispose();archiveButtonFX=null;return;}
  const rows=await app.storage.getMany('portraits',keys);
  if(generation!==archiveFxGeneration)return;
  const art=new Map(rows.filter(r=>isSafePortrait(r.value?.dataUrl)).map(r=>[r.key,r.value.dataUrl]));
  archiveButtonFX?.dispose();archiveButtonFX=null;
  if(!art.size)return;
  archiveFx??=makeFx({fast:app.fast,game:'all'});
  archiveButtonFX=createButtonArtFX({artAt:g=>[art.get('art:uno:'+g+':01')||null]},archiveFx);
 }catch(error){console.warn('Archive button FX unavailable',error);}
}
function onArchiveButtonClick(e){
 if(!archiveButtonFX||!e.isTrusted||e.defaultPrevented||document.body.classList.contains('playing'))return;
 const el=e.target?.closest?.('#nav a[data-tab],.archive-shell button,.archive-shell a.btn');
 if(!el||el.disabled||el.closest('[inert],[aria-disabled="true"],[hidden]')||el.classList.contains('gcard')||el.closest('.gcard')||el.matches('[role="switch"]'))return;
 const kind=el.matches('.btn.go,.btn.primary,[data-ui-role="button-primary"]')?'confirm':'tap';
 archiveButtonFX.play(el,kind,e);
}

// Archive shell is independent from the game theme adapter; reuse its surface profile.
function archiveSurface(node){
 const profile=surfaceProfile('classic','button-normal');
 node.setAttribute('data-archive-surface','on');
 for(const [key,value] of Object.entries(profile.vars))node.style.setProperty(key,value);
}

const app = {
  fast: new URLSearchParams(location.search).has('fast'),
  storage: null, characters: [], lookup: null, charErrors: [], charactersVersion: null,
  achievementDefs: [], games: [], portraits: new Map(), view: null, tab: 'home',
  async loadPortraits() {
    const rows=await loadPortraitIndex(app);
    if(!rows)return;
    applyArchiveArt(app);
    await loadSkins(app, rows);
    // Non-blocking refresh, including immediately after asset import.
    void refreshArchiveButtonFX(app);
  },
  async loadGameArt(id){
    if(!app.fast&&['uno','uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'].includes(id)&&globalThis.navigator?.onLine!==false){
      const tried=app.unoArtRecoveryTried??=new Set();
      if(!tried.has(id)){
        tried.add(id);
        try{const {repairUnoFamilySymbols}=await import('./uno-family-art-repair.js');await repairUnoFamilySymbols(app,()=>{},{gameId:id,timeoutMs:4500,reload:false});}catch(error){console.warn('UNO local artwork recovery:',error);}
      }
    }
    return loadGameArt(app,id);
  },
  artResidency(){return artResidency(app);},
  // 주소에 #/가 없을 때(처음 연 직후) hash를 바꾸면 hashchange가 한 번 더 그려 직후에 연 자리 뽑기 패널을 지웠다 → 그 그리기가 끝날 때까지 기다린다
  goHome() {
    if (location.hash === '#/') return app.render();
    return new Promise(res => { addEventListener('hashchange', () => setTimeout(res, 0), { once: true }); location.hash = '#/'; }).then(() => app.lastRender);
  },
  startSetup(entry, count, holder) {
    if (app.tab !== 'home') return;
    holder = holder || document.getElementById('setupHolder');
    if (!holder) return;
    if (document.body.classList.contains('playing')) return;
    setupPanel(app, entry, count, holder);
  },
  async render() {
    // Only the newest route render may replace the live screen. Slow storage reads
    // from the previous route must not remove controls from the current route.
    const generation = app.renderGeneration = (app.renderGeneration || 0) + 1;
    const route = location.hash;
    try{app.activeGameCleanup?.()}catch(error){console.warn('Game cleanup failed',error)}
    app.activeGameCleanup=null;
    releaseGameArt(app);
    const root = h('div', {class:'archive-shell'});
    archiveSurface(root);
    document.body.classList.remove('playing', 'wide', 'immersive');
    document.querySelectorAll('.gmenu').forEach(e => e.remove());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const [tab, sub] = (route.replace('#/', '') || 'home').split('/');
    app.tab = ['fxlab','uilab'].includes(tab) ? 'settings' : ['home', 'dex', 'records', 'settings'].includes(tab) ? tab : 'home';   // 연출 시험장은 설정 아래 화면
    root.classList.add('archive-'+app.tab);
    if(tab==='fxlab')root.classList.add('archive-fxlab');
    if(tab==='uilab')root.classList.add('archive-uilab');
    try {
      if (tab === 'fxlab') await fxLabView(app, root);
      else if (tab === 'uilab') await (await import('./ui-lab.js?v=classic-pilot-20261204d')).uiLabView(app, root);
      else if (app.tab === 'records' && sub) await gameRecordsView(app, root, decodeURIComponent(sub));
      else await { home: homeView, dex: dexView, records: recordsView, settings: settingsView }[app.tab](app, root);
    } catch (e) { root.append(h('div', { class: 'banner' }, '화면 오류: ' + e.message)); console.error(e); }
    if (generation !== app.renderGeneration || route !== location.hash) return;
    app.view.replaceChildren(root);
    renderNav();
    window.scrollTo(0, 0);
  }
};

function renderNav() {
  const items = [['home', 'PLAY', '게임'], ['dex', 'ALBUM', '도감'], ['records', 'RECORD', '기록'], ['settings', 'OPTION', '설정']];
  const nav=document.getElementById('nav');archiveSurface(nav);
  nav.replaceChildren(...items.map(([k, en, ko]) =>
    h('a', { href: k === 'home' ? '#/' : `#/${k}`, class: app.tab === k ? 'on' : '', 'data-tab': k }, h('span',{class:'nav-symbol','aria-hidden':'true'}, ({home:'▦',dex:'♙',records:'▤',settings:'⚙'})[k]), ko, h('small', {}, en))));
}

async function boot() {
  app.view = document.getElementById('view');
  let loading;
  try {
    app.storage = createIdbStorage();
    await ensureDataSchema(app.storage);
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${u} 불러오기 실패`); return r.json(); });
    const [chars, ach, games, sounds]=await Promise.all([
      get('data/characters.json'),get('data/achievements.json'),get('games/index.json'),get('core/sounds.json'),
      loadFamily(app.storage).then(f=>{app.familyProfiles=f;}),
      app.loadPortraits().then(()=>{loading=showArchiveLoading();}),
      loadUiKitPrefs(app),loadPresentationPrefs(app)
    ]);
    const parsed = parseCharacters(chars);
    app.characters = parsed.characters; app.charErrors = parsed.errors; app.charactersVersion = parsed.dataVersion;
    app.lookup = makeLookup(app.characters);
    app.achievementDefs = ach.achievements;
    // 개발 중단 게임(retired)은 앱에서 숨긴다. 기록 탭에서만 "개발 중단"으로 남는다. 테스트·점검용으로 localStorage ba_showretired=1이면 다 보인다.
    const showRetired = (() => { try { return localStorage.getItem('ba_showretired') === '1'; } catch { return false; } })();
    // Permanently withdrawn games are not registered for play. Keep historical metadata for records and regression-only diagnostics.
    app.allGames = [...games.games, ...(games.archivedGames || [])];
    app.games = showRetired ? app.allGames : games.games.filter(g => !g.retired);
    app.soundCatalog = sounds; initSounds(app);
    try { await migrateBgm(app.storage); } catch { /* 옛 BGM 이전 실패는 무시(다음 시작에 다시 시도) */ }
    loadScope(app, 'all').catch(() => {});
    try { await applyAlbumFonts(app); } catch { /* 폰트 실패는 기본 서체로 */ }
    if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch { /* 무시 */ } }
  } catch (e) {
    app.view.replaceChildren(h('div', { class: 'banner' }, '앱을 시작하지 못했습니다: ' + e.message));
    loading?.remove(); console.error(e); return;
  }
  document.addEventListener('click',onArchiveButtonClick,true);
  window.addEventListener('hashchange', () => { app.lastRender = app.render(); });
  window.__ba = app;                          // 자동 테스트·점검용
  try { await app.render(); } finally { loading?.remove(); }
  const invite=parseInvite(location.href);
  if(invite){const u=new URL(location.href);u.searchParams.delete('online');u.searchParams.delete('game');history.replaceState(null,'',u.href);openOnlineJoin(app,invite);}
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(reg => { app.swReg = reg; reg.update().catch(() => {}); }).catch(() => { /* 미리보기 환경 등에서는 실패해도 앱은 동작 */ });
  }
  watchUpdates(app);
}
// 새 버전 알림: 시작할 때의 build 지문을 기억해 두고, 앱으로 돌아올 때(폰에서 다시 열 때)마다 서버 것과 비교한다.
// 폰 앱(홈 화면 설치)은 닫지 않고 뒤로 보내 두면 옛 화면이 그대로 남아 있어서, 바뀌었으면 위에 "새로고침" 띠를 띄운다.
async function readBuild() {
  try { const r = await fetch('precache.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j.build ? { build: j.build, at: j.at } : null; } catch { return null; }
}
function watchUpdates(app) {
  let busy = false, shown = false;
  readBuild().then(b => { app.build = b; });
  const check = async () => {
    if (busy || shown || document.hidden || !app.build) return; busy = true;
    const b = await readBuild(); busy = false;
    if (!b || b.build === app.build.build) return;
    shown = true; if (app.swReg) app.swReg.update().catch(() => {});
    const bar = h('div', { id: 'updBar', style: 'position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;background:#2b2118;color:#fff6e0;padding:10px 16px;border-radius:12px;box-shadow:0 4px 18px #0006;font-size:14px;display:flex;gap:10px;align-items:center;max-width:92vw' },
      h('span', {}, `새 버전이 올라왔어요 (${b.at || b.build})`),
      h('button', { class: 'btn small go', onclick: () => location.reload() }, '새로고침'),
      h('button', { class: 'btn small', onclick: () => bar.remove() }, '나중에'));
    document.body.append(bar);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.addEventListener('focus', check);
  setInterval(check, 5 * 60 * 1000);
}
boot();
