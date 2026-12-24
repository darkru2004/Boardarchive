import {openCharacterFraming,openCharacterExchange} from '../../sdk/src/character-framing-ui.js';
import {characterPortrait} from '../../sdk/core/character-standing.js';
import {isNormalizedStanding} from '../../sdk/core/character-framing.js';
import {familyProfileButton} from './family-profile-ui.js';
import {loadFamily,activeBadge} from '../../sdk/core/family-profile.js';
import { gameActivity, matchesGame, matchesPlayers, orderedGames, pinnedGames, ARCHIVE_CATEGORIES, matchesCategory, categoryGroups, catalogEntries, catalogRecords, catalogPins, catalogModes, catalogLaunch, playerRecommendation, bestPlayerCounts, preferredPlayerCount, playerFilterCount } from '../core/archive-catalog.js';
import { h, avatar, modal, toast, fileToPortrait, fileToCover, downloadJson, fmtDate, pct, ornament, bubbles, dieSvg, lockSvg } from '../../sdk/src/ui.js';
import { TRAIT_KEYS, TRAIT_LABELS, TARGET_LABELS, APP_VERSION, SCHEMA } from '../../sdk/core/schema.js';
import { drawSeats, DIFFICULTIES, DIFF_LABEL } from '../../sdk/core/seating.js';
import { makeRng } from '../../sdk/core/rng.js';
import { listRecords } from '../../sdk/core/records.js';
import { filterByDifficulty, overall, gameStats, characterStats, botStats, coopStats, isCoop, computeAchievements } from '../core/stats.js';
import { exportBackup, parseBackup, importBackup, migrateBackup, exportImageBackupParts, isSafePortrait } from '../../sdk/core/backup.js';
import {artCoverKey} from '../../sdk/core/art-slot.js';
import { activeOnly } from '../../sdk/core/characters.js';
import { openArtManager } from '../../sdk/src/art.js';
import { skinCard } from '../../sdk/src/skin.js';
import { listFonts, saveFont, deleteFont, loadPrefs, savePref, isSafeFont, ALBUM_ID, FONT_MAX_BYTES, FONT_EXT, FONT_ALL, fontThemeScope, autoFontEnabled, saveFontMode } from '../../sdk/core/fonts.js';
import { applyAlbumFonts, forgetFace, clearFontFaces, applyFonts, FONT_PROFILES, fontThemeFor, fontScopeTheme } from '../../sdk/src/fontkit.js';
import { soundCard, soundPackCard, runAssetImport, clearSoundCache } from '../../sdk/src/sounds.js';
import { assetCard } from './assets.js';
import {optionsOverview,themeMusicCard,diceSpeedCard,presentationCard} from './options.js';
import {masterSettingsCard} from './theme-master-panel.js';
import {assetInventory,loadPresentationPrefs} from '../../sdk/core/presentation-options.js';
import {loadUiKitPrefs} from '../../sdk/src/ui-kit.js';
import {themePilotCard} from '../../sdk/src/theme-host.js';
export { recordsView, gameRecordsView } from './recviews.js';
import { launchGame, achCtx, AUTO_SLOT } from './host.js';
import {standaloneLaunchURL} from '../core/standalone-bridge.js';
import { canResume } from '../../sdk/core/compat.js';
import { makeFx, fxPrefs } from '../../sdk/src/fx.js';
import { fxControls } from './fxlab.js';
import { loadCampaign, deleteCampaign } from '../../sdk/core/storage.js';
import { openEkPanel } from '../../games/exploding-kittens/ek-package.js';
import {netGame,openMultiplayerHost,openMultiplayerJoin} from './netui.js';
import {getAptitude, aptitudePanel} from './aptitudeview.js';
import {characterExperience} from '../core/mastery.js';
import {masteryPanel} from './masteryview.js';
import {clubRelationships} from '../core/relationships.js';
import {relationshipPanel} from './relationshipview.js';

export const BACKUP_NUDGE_EVERY = 10;
const top = (title, sub, recHtml) => {
  const r = h('div', { class: 'rec' }); r.innerHTML = recHtml || '';
  return h('div', { class: 'top' }, h('div', { class: 'brand' }, title, h('small', {}, sub)), r);
};
const plainName = n => n.replace(/\s*\(.*\)\s*$/, '');

// ================= 홈: 스테이지(게임) 선택 =================
export async function homeView(app, root) {
  const [recs,meta,prefs,resumeRows]=await Promise.all([
    listRecords(app.storage),
    app.storage.get('settings','backupMeta').then(v=>v||{recordsAt:0,lastAt:null}),
    homePrefs(app),
    Promise.all(app.games.map(async g=>{try{return [g.id,await loadCampaign(app.storage,g.id,AUTO_SLOT)];}catch{return [g.id,null];}}))
  ]);
  const catalogGames=catalogEntries(app.games);
  const catalogRecs=catalogRecords(recs,app.games);
  const ov = overall(recs), gs = gameStats(catalogRecs), cs = coopStats(recs).byGame;
  root.append(h('header', {class:'archive-hero'},
    h('div', {class:'hero-copy'}, h('div',{class:'archive-kicker'},'THE BOARD GAME CLUB'),
      h('h1',{},'Board Archive'),h('p',{},'나만의 보드게임 컬렉션')),
    h('div',{class:'hero-score'},h('span',{},'누적 플레이'),h('strong',{},recs.length),h('small',{},`${ov.wins}승 · ${catalogGames.length}개 게임`)),
    h('div',{class:'archive-hero-actions'},familyProfileButton(app),
      app.games.some(netGame) ? h('button',{class:'btn go archive-join archive-multi-join',id:'btnJoin',onclick:()=>openMultiplayerJoin(app)},'연결 참가',h('small',{},'온라인 · 로컬')) : null)));
  if (recs.length - meta.recordsAt >= BACKUP_NUDGE_EVERY) {
    root.append(h('div', { class: 'paper taped banner', style: '--r:-1deg' }, `마지막 백업 이후 ${recs.length - meta.recordsAt}판이 쌓였어요. 설정에서 백업 파일을 만들어 두세요.`));
  }
  const st = (g) => (g.mode === 'coop' ? (cs[g.id] && { wins: cs[g.id].wins }) : gs[g.id]);
  const activity=gameActivity(catalogRecs);
  const count = id => activity.get(id)?.count || 0;
  const order = catalogGames.map((g, i) => ({ g, i }));
  function getFavorites() {
    if (prefs.mode === 'pin') return pinnedGames(order,prefs.pins).slice(0,prefs.count);
    const ranked = order.filter(o => count(o.g.id) > 0).sort((a,b) => count(b.g.id)-count(a.g.id) || a.i-b.i);
    return ranked.concat(order.filter(o => !ranked.includes(o))).slice(0,prefs.count);
  }
  let favs=getFavorites();
  // 이어하기: 저장된 판이 있는 게임(AUTO_SLOT) 모으기
  const resumes = new Map(resumeRows.filter(([id,r])=>!app.games.find(g=>g.id===id)?.standaloneHtml&&r?.data&&Array.isArray(r.data.seats)));
  const wrap = h('div', {class:'archive-library'});
  const recentIds=new Set(order.slice(-8).map(o=>o.g.id)); // Registry append order; not a fabricated release date.
  const FILTERS = [['all','전체',()=>true],['two','2인',g=>matchesPlayers(g,'2')],['solo-only','1인 전용',g=>g.players.max===1],['family','가족 추천',g=>g.tags?.includes('family')],['quick','15분 이하',g=>Number.isFinite(g.minutes)&&g.minutes<=15],['new','최근 등록 8종',g=>recentIds.has(g.id)],['vs','경쟁',g=>g.mode!=='coop' && g.players.max>1],['coop','협력',g=>g.mode==='coop'],['solo','1인',g=>g.players.min===1],['wifi','연결',netGame],['favorite','즐겨찾기',g=>prefs.mode==='pin'?prefs.pins.includes(g.id):favs.some(o=>o.g.id===g.id)],['unplayed','미플레이',g=>!count(g.id)]];
  const read = (key, fallback) => { try {return localStorage.getItem(key)||fallback;}catch{return fallback;} };
  const write = (key,value) => {try{localStorage.setItem(key,value);}catch{}};
  let hf=read('ba_homefilter','all'), layout=read('ba_homelayout','gallery');
  if(!FILTERS.some(f=>f[0]===hf))hf='all';
  if(layout!=='list')layout='gallery';
  let category=read('ba_homecategory','all');
  const categoryItems=[['all','전체 장르'],...ARCHIVE_CATEGORIES.filter(([id])=>catalogGames.some(g=>matchesCategory(g,id)))];
  if(!categoryItems.some(([id])=>id===category))category='all';
  let query='', sort=read('ba_bggsort','default'), wf=read('ba_bggweight','all'), pf=read('ba_homeplayers','all');
  const maxPlayers=Math.max(4,...catalogGames.map(g=>g.players.max));
  const PLAYER_FILTERS=[['all','전체 인원'],...Array.from({length:maxPlayers},(_,i)=>[String(i+1),(i+1)+'인 가능']),...Array.from({length:maxPlayers},(_,i)=>['best:'+(i+1),(i+1)+'인 베스트'])];
  if(!PLAYER_FILTERS.some(x=>x[0]===pf))pf='all';
  if(!BGG_SORTS.some(x=>x[0]===sort))sort='default';
  if(!BGG_FILTERS.some(x=>x[0]===wf))wf='all';
  const catalog=h('div',{id:'archiveCatalog'});
  const search=h('input',{id:'archiveSearch',type:'search',placeholder:'게임 이름 검색','aria-label':'게임 이름 검색',autocomplete:'off',oninput:e=>{query=e.currentTarget.value.trim().toLowerCase();drawCatalog();}});
  const match=g=>catalogModes(app.games,g.id).some(m=>matchesGame(m,query));
  // Keep every existing filter and preference key. Only common choices occupy the first row.
  const QUICK_IDS=['all','favorite','solo','two','coop','wifi'];
  const chip=([k,n,fn])=>h('button',{class:'btn small'+(hf===k?' on':''),'data-hf':k,'aria-pressed':String(hf===k),onclick:()=>{hf=k;write('ba_homefilter',k);drawCatalog();}},n,h('small',{},String(catalogGames.filter(fn).length)));
  const chips=h('div',{id:'homeFilter',class:'archive-filter-groups'},h('div',{class:'homechips archive-quick-filters'},...QUICK_IDS.map(id=>chip(FILTERS.find(f=>f[0]===id)))));
  const extraChips=h('div',{class:'homechips archive-extra-chips'},...FILTERS.filter(f=>!QUICK_IDS.includes(f[0])).map(chip));
  chips.append(extraChips);
  const modeButtons=h('div',{class:'archive-modes',role:'group','aria-label':'게임 목록 표시 방식'},...['gallery','list'].map(k=>h('button',{class:'btn small'+(layout===k?' on':''),'data-layout':k,'aria-pressed':String(layout===k),onclick:()=>{layout=k;write('ba_homelayout',k);drawCatalog();}},k==='gallery'?'갤러리':'목록')));
  const makeSelect=(id,label,items,value,change)=>{const el=h('select',{id,class:'archive-bgg-select','aria-label':label,onchange:e=>change(e.currentTarget.value)},...items.map(([v,t])=>h('option',{value:v},t)));el.value=value;return el;};
  const categorySelect=makeSelect('archiveCategory','게임 장르',categoryItems,category,k=>{category=k;write('ba_homecategory',k);drawCatalog();});
  const sorting=makeSelect('archiveSort','게임 정렬',BGG_SORTS,sort,k=>{sort=k;write('ba_bggsort',k);drawCatalog();});
  const weightFilter=makeSelect('archiveWeight','웨이트 필터',BGG_FILTERS,wf,k=>{wf=k;write('ba_bggweight',k);drawCatalog();});
  const playerFilter=makeSelect('archivePlayers','인원 필터',PLAYER_FILTERS,pf,k=>{pf=k;write('ba_homeplayers',k);drawCatalog();});
  const reset=h('button',{class:'btn small archive-reset',id:'archiveReset',onclick:()=>{query='';search.value='';hf='all';wf='all';pf='all';category='all';categorySelect.value=category;sort='default';weightFilter.value=wf;playerFilter.value=pf;sorting.value=sort;for(const [k,v] of [['ba_homefilter',hf],['ba_homecategory',category],['ba_bggweight',wf],['ba_homeplayers',pf],['ba_bggsort',sort]])write(k,v);drawCatalog();}},'초기화');
  const filterStatus=h('span',{id:'archiveFilterStatus','aria-live':'polite'});
  const filterToggle=h('button',{id:'archiveFilterToggle',type:'button',class:'btn small','aria-expanded':'false','aria-controls':'archiveAdvancedFilters'},'상세 필터');
  const advanced=h('div',{id:'archiveAdvancedFilters',class:'archive-advanced-filters',hidden:true},
    h('div',{class:'archive-bgg-controls'},...[[categorySelect,'장르'],[playerFilter,'인원'],[weightFilter,'웨이트'],[sorting,'정렬']].map(([el,label])=>h('label',{class:'archive-filter-field'},h('small',{},label),el))));
  // Keep the historical homeFilter ancestor for all quick/extra choices.
  const extraPanel=h('div',{id:'archiveExtraFilters',hidden:true},extraChips);
  chips.append(extraPanel);
  function setFilterOpen(open){advanced.hidden=!open;extraPanel.hidden=!open;filterToggle.setAttribute('aria-expanded',String(open));filterToggle.textContent=open?'상세 필터 닫기':'상세 필터';}
  filterToggle.onclick=()=>setFilterOpen(advanced.hidden);
  if(!QUICK_IDS.includes(hf)||category!=='all'||wf!=='all'||pf!=='all'||sort!=='default')setFilterOpen(true);
  const holder=h('div',{id:'setupHolder'});
  let returnFocus=null;
  const clearLegacy=()=>{if(holder.archiveLegacy){holder.archiveLegacy.destroy();holder.archiveLegacy=null;}};
  const closeSetup=()=>{clearLegacy();holder.replaceChildren();if(returnFocus?.isConnected)returnFocus.focus();};
  const layer=h('div',{id:'setupLayer',onclick:e=>{if(e.target===layer)closeSetup();},onkeydown:e=>{if(e.key==='Escape'&&!document.querySelector('#netSheet,#onlineSheet,#multiSheet')){e.preventDefault();closeSetup();}}},
    h('section',{class:'archive-setup-sheet',role:'dialog','aria-modal':'true','aria-label':'게임 준비'},
      h('div',{class:'archive-sheet-head'},h('b',{},'게임 준비'),h('button',{class:'btn small',id:'closeSetup',onclick:closeSetup,'aria-label':'게임 준비 닫기'},'닫기 ×')),holder));
  const prepare=fn=>{returnFocus=document.activeElement;clearLegacy();fn();layer.querySelector('#closeSetup').focus({preventScroll:true});};
  const gc=(o,compact)=>gameCard(app,o.g,o.i,st(o.g),compact,catalogModes(app.games,o.g.id).some(m=>resumes.has(m.id)&&canResume(resumes.get(m.id),m).ok),()=>prepare(()=>{const entry=catalogLaunch(app.games,o.g.id,query,pf)||app.games.find(g=>g.id===o.g.id);const requested=pf==='all'?preferredPlayerCount(entry,activeOnly(app.characters).length+1):playerFilterCount(pf);const count=Math.max(entry.players.min,Math.min(entry.players.max,activeOnly(app.characters).length+1,requested));app.startSetup(entry,count,holder);}));
  // The full catalog is always complete; the shortcut shelf is independent.
  let pinBusy=false;
  const selected=id=>prefs.mode==='pin'?prefs.pins.includes(id):favs.some(o=>o.g.id===id);
  async function togglePin(id){
    if(pinBusy)return;
    pinBusy=true;
    const next={...prefs,pins:prefs.mode==='pin'?[...prefs.pins]:favs.map(o=>o.g.id)};
    const wasSelected=next.pins.includes(id);
    next.mode='pin';
    next.pins=wasSelected?next.pins.filter(x=>x!==id):[id,...next.pins];
    try{
      await app.storage.put('settings','homePrefs',next);
      Object.assign(prefs,next);favs=getFavorites();drawCatalog();
      const b=catalog.querySelector('[data-pin="'+id+'"]');if(b)b.focus({preventScroll:true});
      toast(wasSelected?'즐겨찾기에서 해제했어요':'즐겨찾기에 고정했어요');
    }catch(e){toast('즐겨찾기 저장 실패: '+e.message);}
    finally{pinBusy=false;}
  }
  const catalogCard=o=>h('div',{class:'archive-game-slot'},
    gc(o,false),h('button',{class:'archive-pin'+(selected(o.g.id)?' on':''),'data-pin':o.g.id,'aria-pressed':String(selected(o.g.id)),'aria-label':o.g.name+' 즐겨찾기 '+(selected(o.g.id)?'해제':'고정'),title:prefs.mode==='auto'?'직접 고정 모드로 전환':'즐겨찾기 고정/해제',onclick:()=>togglePin(o.g.id)},selected(o.g.id)?'★':'☆'));
  const heading=(title,sub)=>h('h2',{class:'secH'},title,h('small',{},sub));
  function drawCatalog(){
    for(const b of chips.querySelectorAll('button')){const on=b.dataset.hf===hf;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));const f=FILTERS.find(x=>x[0]===b.dataset.hf);b.querySelector('small').textContent=String(catalogGames.filter(f[2]).length);}
    for(const b of modeButtons.querySelectorAll('button')){const on=b.dataset.layout===layout;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}
    catalog.className='archive-catalog '+(layout==='list'?'archive-list':'archive-gallery');
    const fn=FILTERS.find(f=>f[0]===hf)[2];
    const normal=orderedGames(order.filter(o=>fn(o.g)&&matchesCategory(o.g,category)&&match(o.g)&&matchesWeight(o.g,wf)&&matchesPlayers(o.g,pf)),sort,activity,compareBgg);
    const showFav=hf==='all'&&category==='all'&&!query&&wf==='all'&&pf==='all';
    reset.disabled=hf==='all'&&category==='all'&&!query&&wf==='all'&&pf==='all'&&sort==='default';
    const active=[hf!=='all'?FILTERS.find(f=>f[0]===hf)[1]:null,category!=='all'?categoryItems.find(f=>f[0]===category)[1]:null,pf!=='all'?PLAYER_FILTERS.find(x=>x[0]===pf)?.[1]:null,wf!=='all'?BGG_FILTERS.find(f=>f[0]===wf)[1]:null,sort!=='default'?BGG_SORTS.find(f=>f[0]===sort)[1]:null].filter(Boolean);
    filterStatus.textContent=normal.length+' / '+order.length+'종'+(active.length?' · '+active.join(' · '):'');
    catalog.replaceChildren(...[
      showFav&&favs.length?heading('즐겨찾기',prefs.mode==='pin'?'고정한 게임':'자주 하는 게임'):null,
      showFav&&favs.length?h('div',{class:'ggrid compact',id:'favGrid'},...favs.map(o=>gc(o,true))):null,
      heading(category==='all'?(hf==='all'?'전체 게임':FILTERS.find(f=>f[0]===hf)[1]):categoryItems.find(([id])=>id===category)[1],`${normal.length}개 게임`),
      h('div',{class:'ggrid',id:'allGrid'},...(category==='all'&&sort==='default'&&!query?categoryGroups(normal).flatMap(group=>[h('h3',{class:'secH','data-category-heading':group.id,style:'grid-column:1 / -1;margin:12px 0 2px'},group.label,h('small',{},`${group.rows.length}종`)),...group.rows.map(catalogCard)]):normal.map(catalogCard))),
      !normal.length?h('p',{class:'archive-empty'},'검색 조건에 맞는 게임이 없어요.'):null].filter(Boolean));
  }
  // Native details stays closed on every home render; saves are not modified.
  if(resumes.size)wrap.append(h('details',{id:'resumeSection'},
    h('summary',{class:'secH',style:'cursor:pointer'},h('h2',{style:'display:inline;margin:0'},'이어서 하기',h('small',{},`${resumes.size}개 저장된 게임`))),
    h('div',{class:'paper resumebox',id:'resumeList'},...[...resumes].map(([id,r])=>{
      const g=app.games.find(x=>x.id===id),d=r.data,rc=canResume(r,g);
      return h('div',{class:'row rsrow','data-g':id,style:'gap:8px;align-items:center;padding:8px 0;border-bottom:1px dashed #00000020'},
        h('div',{class:'grow'},h('b',{},plainName(g.name)),h('div',{class:'muted',style:'font-size:11px'},rc.ok?`${d.seats.length}인${d.state&&d.state.round?` · ${d.state.round}라운드`:''} · ${fmtDate(r.updatedAt)}`:'규칙이 바뀌어 이어할 수 없어요')),
        rc.ok?h('button',{class:'btn small go',onclick:()=>launchGame(app,g,d.seats,d.difficulty||null,r).catch(e=>toast('실행 오류: '+e.message))},'이어하기'):
        h('button',{class:'btn small',onclick:async()=>{await deleteCampaign(app.storage,id,AUTO_SLOT);toast('저장된 판을 지웠어요');app.render();}},'지우기'));
    }))));
  wrap.append(h('div',{class:'archive-tools archive-tools-p1'},h('div',{class:'archive-search-row'},search,modeButtons),chips,h('div',{class:'archive-filter-actions'},filterStatus,filterToggle,reset),advanced),catalog);
  drawCatalog();
  root.append(wrap,layer);

}

// 홈 표시 설정: mode 'auto'(플레이 횟수 순) | 'pin'(직접 고정), count 6|8, pins [gameId]
export async function homePrefs(app) {
  const p = (await app.storage.get('settings', 'homePrefs')) || {};
  return { mode: p.mode === 'pin' ? 'pin' : 'auto', count: p.count === 8 ? 8 : 6, pins: Array.isArray(p.pins) ? catalogPins(p.pins,app.games) : [] };
}
const coverKey = id => 'game:' + id;
// Coalesce duplicate gallery cards; do not retain encoded images outside rendered nodes.
const pendingCovers=new WeakMap();
function readSlotCover(app,key){
 let pending=pendingCovers.get(app);if(!pending){pending=new Map();pendingCovers.set(app,pending);}
 if(pending.has(key))return pending.get(key);
 const task=Promise.resolve().then(()=>app.storage.get('portraits',key)).then(v=>v?.dataUrl).finally(()=>pending.delete(key));
 pending.set(key,task);return task;
}
const bggWeight = g => {const w=g.bgg?.weight ?? g.bgg?.estimatedWeight;return typeof w==='number'&&w>=1&&w<=5?w:null;};
const bggRating = g => {const r=g.bgg?.rating;return typeof r==='number'&&r>=1&&r<=10?r:null;};
const BGG_SORTS=[['default','등록순'],['weight-asc','웨이트 낮은 순'],['weight-desc','웨이트 높은 순'],['rating-desc','BGG 평점 높은 순'],['recent','최근 플레이 순'],['played','많이 플레이한 순'],['name','이름순']];
const BGG_FILTERS=[['all','전체 웨이트'],['light','1.00~1.49'],['medium','1.50~1.99'],['two','2.00~2.49'],['heavy','2.50 이상'],['unknown','미확인']];
function matchesWeight(g,k){const w=bggWeight(g);return k==='all'||(k==='unknown'?w===null:w!==null&&(k==='light'?w<1.5:k==='medium'?w>=1.5&&w<2:k==='two'?w>=2&&w<2.5:k==='heavy'?w>=2.5:false));}
function compareBgg(a,b,k){
  if(k==='default')return a.i-b.i;
  const rating=k==='rating-desc', x=rating?bggRating(a.g):bggWeight(a.g),y=rating?bggRating(b.g):bggWeight(b.g);
  if(x===null||y===null)return x===null&&y===null?a.i-b.i:x===null?1:-1;
  return (k==='weight-asc'?x-y:y-x)||a.i-b.i;
}
function bggLabel(g){const r=bggRating(g),w=bggWeight(g),est=g.bgg?.original===true;
  return h('span',{class:'bgg-metrics',title:est?'자체 제작 · 내부 웨이트 추정':g.bgg?.checked?'BGG 사용자 평균 / 웨이트 · '+g.bgg.checked:'BGG 미확인'},
    r!==null?h('span',{class:'bgg-rating'},'★ '+r.toFixed(1)):h('span',{class:'bgg-unrated'},est?'자체 제작':'BGG —'),
    w!==null?h('span',{class:'bgg-weight'+(est?' estimated':''),'data-weight':String(w)},(est?'추정 ':'W ')+w.toFixed(2)):null);
}

function gameCard(app, g, i, st, compact = false, resume = false, onOpen = null) {
  const maxN = Math.min(g.players.max, activeOnly(app.characters).length + 1);
  const can = maxN >= g.players.min;
  const status = !can ? '잠김' : st ? (st.wins ? '클리어' : '플레이함') : '미플레이';
  const th = g.theme || null;     // 게임별 표지 (games/index.json의 theme)
  const pic = th ? h('span', { class: 'big cover', style: `color:${th.accent}` }, th.glyph || plainName(g.name).slice(0, 1))
    : h('span', { class: 'big' }, plainName(g.name).slice(0, 1));
  const fallbackKey=artCoverKey(g),stored=app.portraits.get(fallbackKey);
  const titleCover=app.portraits.get(coverKey(g.id));
  const cover=(isSafePortrait(titleCover)?titleCover:null)||(isSafePortrait(stored)?stored:null);
  const fallbackStyle=th && th.table ? `background:radial-gradient(80% 70% at 40% 35%,${th.table},${th.table2 || th.table})` : '';
  const card = h('button', { class: 'pol gcard' + (compact ? ' compact' : '') + (cover ? ' hasimg' : ''), 'data-id': g.id, 'aria-label': `${g.name} 플레이`, disabled: !can,
    onclick: () => can && (onOpen ? onOpen() : app.startSetup(g, preferredPlayerCount(g,maxN))) },
    h('div', { class: 'no' }, String(i + 1).padStart(2, '0')),
    h('div', { class: 'st' }, status, g.test ? h('span', { class: 'tag test' }, '시험') : null, g.mode === 'coop' ? h('span', { class: 'tag coop' }, '협력') : null, netGame(g) ? h('span',{class:'tag wifi'},'연결') : null, resume ? h('span', { class: 'tag resume' }, '이어하기') : null),
    h('div', { class: 'pic', style: cover ? 'background:#111' : th && th.table ? `background:radial-gradient(80% 70% at 40% 35%,${th.table},${th.table2 || th.table})` : '' }, cover ? h('img',{class:'archive-cover-image',src:cover,loading:'lazy',decoding:'async',alt:'',draggable:'false'}) : pic),
    h('div', { class: 'ttl' }, plainName(g.name)),
    h('div', { class: 'meta' }, can ? (g.players.min === g.players.max ? `${g.players.min}인` : `${g.players.min}~${g.players.max}인`) : '캐릭터 부족',Number.isFinite(g.minutes)&&g.minutes>0?h('span',{class:'archive-duration'},` · ${g.minutes}분`):null,bggLabel(g),h('span',{style:'display:block;font-size:.9em;font-weight:700;margin-top:2px',title:g.catalogBestPlayers?'우노 모드별 베스트 합산':'BGG 커뮤니티 베스트 / 고정 인원'},bestPlayerCounts(g).length?(g.players.min===g.players.max?'전용 ':'Best ')+bestPlayerCounts(g).join('·')+'인':'Best 미확인')));
  const target=card.querySelector('.pic');
  const resetCover=()=>{card.classList.remove('hasimg');target.style.cssText=fallbackStyle;target.replaceChildren(pic);};
  const initialImage=target.querySelector('img');
  if(initialImage)initialImage.addEventListener('error',resetCover,{once:true});
  // Only registered cover slots; read the cold value without making other game art resident.
  if(!cover&&fallbackKey&&stored){
    readSlotCover(app,fallbackKey).then(url=>{
      if(!isSafePortrait(url)||app.portraits.get(coverKey(g.id))||!app.portraits.get(fallbackKey))return;
      const target=card.querySelector('.pic');if(!target)return;
      const img=h('img',{class:'archive-cover-image',src:url,loading:'lazy',decoding:'async',alt:'',draggable:'false'});
      img.addEventListener('error',resetCover,{once:true});
      target.style.background='#111';target.replaceChildren(img);card.classList.add('hasimg');
    }).catch(()=>{});
  }
  return card;
}


export function setupPanel(app, entry, count, holder) {
  if (entry.id === 'fox-in-the-forest-duet') {
    const seats = [{seat:0,human:true,characterId:null},{seat:1,human:false,characterId:'erwin'}];
    const box=h('div',{class:'paper taped',id:'setup'},h('h3',{},'숲속의 여우 듀엣 · 협력 검증'),
      h('div',{class:'muted'},'기본 A면 · 사람 1명 + 엘빈 스미스 Lv.10 고정'),
      h('div',{class:'seats'},...seats.map(s=>h('div',{class:'th seat'+(s.human?' me':'')},avatar(app,s.characterId,58,s.human?activeBadge(app.familyProfiles):null),s.human?'나':'엘빈 스미스'))),
      h('div',{class:'row'},h('button',{class:'btn small',id:'btnRec',onclick:()=>{location.hash='#/records/'+entry.id;}},'기록'),h('button',{class:'btn go grow',id:'btnStart',onclick:()=>launchGame(app,entry,seats,null).catch(e=>toast('실행 오류: '+e.message))},'시작')));
    holder.replaceChildren(box);box.scrollIntoView({behavior:'smooth',block:'nearest'});resumeNote(app,entry,holder,box);return;
  }

  const rng = makeRng();
  const maxN = Math.min(entry.players.max, activeOnly(app.characters).length + 1);
  let diff = (() => { try { const d = localStorage.getItem('ba_diff'); return DIFFICULTIES.includes(d) ? d : 'random'; } catch { return 'random'; } })();
  const draw = () => {
    const next=drawSeats({ characters: app.characters, count, rng, difficulty: diff, gameId: entry.id });
    if(entry.standaloneHtml){const i=next.findIndex(s=>s.human);[next[0],next[i]]=[next[i],next[0]];next.forEach((s,index)=>s.seat=index);}
    return next;
  };
  let seats = draw();
  // Each mode keeps its independent runtime/record/save/connection identity.
  const unoModes=catalogModes(app.games,'uno');
  const unoLabels={'uno':'기본판','uno-expansion':'확장팩 6종','uno-all-wild':'올 와일드','uno-no-mercy':'데스매치','uno-spin':'스핀','uno-golf':'골프'};
  const unoOptions=()=>!unoModes.some(m=>m.id===entry.id)||unoModes.length<2?null:h('div',{id:'unoSetupMode',style:'margin:8px 0 12px;padding:8px;border:1px solid #a68c58;border-radius:8px'},
    h('b',{},'우노 모드 선택'),
    h('div',{class:'cnt',style:'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:6px'},...unoModes.map(mode=>h('button',{type:'button',class:'btn small'+(entry.id===mode.id?' on':''),'data-uno-mode':mode.id,style:'min-height:44px;white-space:normal;min-width:0;padding:5px','aria-pressed':String(entry.id===mode.id),onclick:()=>{if(entry.id!==mode.id)app.startSetup(mode,Math.max(mode.players.min,Math.min(mode.players.max,count)),holder);}},unoLabels[mode.id]||mode.name))),
    h('small',{class:'muted'},entry.desc||'모드별 규칙·저장·기록·연결 유지'));
  // Splendor launch-time choice.
  let splendorMask=entry.id==='splendor'&&Number.isInteger(entry.splendorExpansionMask)?entry.splendorExpansionMask&15:0;
  const unoPacks=[['stack','스택'],['reverse','리버스'],['swap','스왑'],['speed','스피드'],['billie','빌리 아일리시'],['defense','디펜스']];
  let unoChosen=new Set(['stack']),mercyExpanded=false,spinSingle=false;
  let repairingUnoArt=false,unoArtProgress='';
  const unoArtRepair=()=>!['uno','uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'].includes(entry.id)?null:h('div',{class:'row',style:'gap:6px;align-items:center'},
    h('button',{type:'button',class:'btn small',disabled:repairingUnoArt,id:'unoRepairSymbols',onclick:async()=>{
      if(repairingUnoArt)return;repairingUnoArt=true;unoArtProgress='확인 중';render();
      try{const {repairUnoFamilySymbols}=await import('../../games/uno-family/uno-family-art-repair.js');const result=await repairUnoFamilySymbols(app,(n,total)=>{unoArtProgress=n+'/'+total;render();});unoArtProgress='복구 '+(result.added+result.updated)+'칸 · 기존 '+(result.already+result.kept)+'칸'+(result.failed?' · 실패 '+result.failed+'종':'');toast(unoArtProgress);}
      catch(error){unoArtProgress='복구 실패: '+error.message;toast(unoArtProgress);}
      finally{repairingUnoArt=false;render();}
    }},repairingUnoArt?'심볼 복구 중':'누락 심볼 복구'),h('small',{class:'muted'},unoArtProgress||'제작 PNG만 복구 · 기존 이미지 유지'));
  const familyOptions=()=>entry.id==='uno-expansion'?{packs:[...unoChosen]}:entry.id==='uno-no-mercy'?{expanded:mercyExpanded}:entry.id==='uno-spin'?{singleRound:spinSingle}:null;
  const launchEntry=()=>entry.id==='splendor'?{...entry,splendorExpansionMask:splendorMask}:familyOptions()?{...entry,unoFamilyOptions:familyOptions()}:entry;
  const unoPackOptions=()=>entry.id==='uno-expansion'?h('div',{id:'unoPackChoices',class:'cnt',style:'flex-wrap:wrap;gap:4px'},
    ...unoPacks.map(([id,label])=>h('button',{type:'button',class:'btn small'+(unoChosen.has(id)?' on':''),'data-uno-pack':id,'aria-pressed':String(unoChosen.has(id)),onclick:()=>{if(unoChosen.has(id)){if(unoChosen.size>1)unoChosen.delete(id);}else unoChosen.add(id);render();}},label)),
    h('button',{type:'button',class:'btn small'+(unoChosen.size===6?' on':''),onclick:()=>{unoChosen=new Set(unoPacks.map(([id])=>id));render();}},'전체 확장'),
    h('small',{class:'muted',style:'width:100%'},(108+16*unoChosen.size)+'장 · '+unoChosen.size+'종 선택'+(unoChosen.has('stack')?' · 스택 최대 6인 / 300행동 제한':''))):null;
  const unoIndependentOptions=()=>entry.id==='uno-no-mercy'||entry.id==='uno-spin'?h('div',{id:'unoIndependentMode',style:'margin:8px 0 12px'},
    h('b',{},'게임 모드 선택'),
    h('div',{class:'cnt'},...[false,true].map(v=>{const mercy=entry.id==='uno-no-mercy',selected=mercy?mercyExpanded:spinSingle;return h('button',{class:'btn small'+(selected===v?' on':''),type:'button','aria-pressed':String(selected===v),onclick:()=>{if(mercy)mercyExpanded=v;else spinSingle=v;render();}},mercy?(v?'전용 확장 포함':'기본판'):(v?'한 라운드':'500점 정식 게임'));}))):null;
  const splendorOptions=()=>entry.id!=='splendor'?null:h('div',{id:'splendorSetupMode',style:'margin:8px 0 12px;padding:8px;border:1px solid #a68c58;border-radius:8px'},
    h('b',{},'게임 모드 선택'),
    h('div',{class:'cnt',style:'flex-wrap:wrap;gap:4px;margin-top:6px'},
      h('button',{class:'btn small'+(!splendorMask?' on':''),type:'button','data-sp-mode':'0','aria-pressed':String(!splendorMask),onclick:()=>{splendorMask=0;render();}},'기본판'),
      ...[[1,'대도시'],[2,'교역소'],[4,'성채'],[8,'동방무역']].map(([bit,name])=>h('button',{class:'btn small'+(splendorMask&bit?' on':''),type:'button','data-sp-mode':String(bit),'aria-pressed':String(!!(splendorMask&bit)),onclick:()=>{splendorMask^=bit;render();}},name)),
      h('button',{class:'btn small'+(splendorMask===15?' on':''),type:'button','data-sp-mode':'15','aria-pressed':String(splendorMask===15),onclick:()=>{splendorMask=15;render();}},'전체 확장')),
    h('small',{class:'muted',id:'splendorModeSummary'},splendorMask?'기본판 + '+[[1,'대도시'],[2,'교역소'],[4,'성채'],[8,'동방무역']].filter(([bit])=>splendorMask&bit).map(([,name])=>name).join(' · '):'기본판으로 시작'));
  const box = h('div', { class: 'paper taped', id: 'setup', style: '--r:.5deg' });
  const chooseCharacter=s=>{
    const options=activeOnly(app.characters).filter(c=>c.id===s.characterId||!seats.some(other=>other.characterId===c.id));
    const select=h('select',{class:'archive-bgg-select','aria-label':`${s.seat+1}번 AI 캐릭터`,'data-standalone-seat':s.seat,style:'max-width:100%;min-width:0;font-size:12px',onchange:e=>{s.characterId=e.currentTarget.value;render();}},...options.map(c=>h('option',{value:c.id},c.name)));
    select.value=s.characterId;return select;
  };
  const startStandalone=()=>{
    try{location.assign(standaloneLaunchURL(entry,seats,diff,document.baseURI));}catch(e){toast('실행 오류: '+e.message);}
  };
  const render = () => {
    const allowedMax=entry.id==='uno-expansion'&&unoChosen.has('stack')?Math.min(maxN,6):maxN;
    const recommendation=playerRecommendation(entry),best=recommendation.best.filter(n=>n<=allowedMax),recommended=recommendation.recommended.filter(n=>n<=allowedMax);
    if(count>allowedMax){count=allowedMax;seats=draw();}
    box.replaceChildren(...[
      h('h3', {}, `${plainName(entry.name)} · 자리 뽑기`),
      h('div',{class:'archive-bgg-detail'},bggLabel(entry),entry.bgg?.id?h('a',{href:entry.bgg.url||'https://boardgamegeek.com/boardgame/'+entry.bgg.id,target:'_blank',rel:'noopener noreferrer'},'BGG 원작 ↗'):null,entry.bgg?.basis==='base'||entry.bgg?.basis==='original-solo-adaptation'?h('small',{},'원작 기본판 기준'):entry.bgg?.original?h('small',{},'웨이트는 내부 추정치'):null),
      h('div',{style:'font-size:13px;line-height:1.5;margin:6px 0',id:'bggPlayerAdvice'},best.length?(recommendation.source==='fixed'?'전용 인원: ':'BGG 베스트: ')+best.join('·')+'인'+(recommendation.source==='base'?' (기본판 기준)':''):'BGG 베스트 미확인',recommended.length&&recommendation.source!=='fixed'?h('small',{style:'display:block'},'커뮤니티 추천: '+recommended.join('·')+'인'+(!recommended.includes(count)?' · 현재 '+count+'인은 추천 범위 밖':!best.includes(count)?' · 현재 '+count+'인은 베스트 아님':'')):null),
      unoOptions(),
      unoPackOptions(),
      unoIndependentOptions(),
      unoArtRepair(),
      splendorOptions(),
      h('div', { class: 'cnt' }, ...Array.from({ length: allowedMax - entry.players.min + 1 }, (_, i) => entry.players.min + i).map(n =>
        h('button', { class: 'btn small' + (n === count ? ' on' : ''), 'data-n': n, 'data-bgg-best':best.includes(n)?'true':null, title:best.includes(n)?'BGG 베스트':recommended.includes(n)?'BGG 추천':'지원 인원', onclick: () => { count = n; seats = draw(); render(); } }, `${n}인${best.includes(n)&&recommendation.source!=='fixed'?' ★':''}`))),
      entry.mode === 'coop' ? h('div', { class: 'muted', style: 'margin:6px 0' }, '협력 게임: 캐릭터들이 한 팀이에요. 난이도는 게임 안에서 고릅니다.') : count===1 ? null : h('div', { class: 'cnt diff' }, h('small', { style: 'margin-right:6px' }, '난이도'), ...DIFFICULTIES.map(d =>
        h('button', { class: 'btn small' + (d === diff ? ' on' : ''), 'data-d': d, onclick: () => { diff = d; try { localStorage.setItem('ba_diff', d); } catch {} seats = draw(); render(); } }, DIFF_LABEL[d]))),
      h('div', { class: 'seats', style: 'background:#00000030;padding:12px 6px 8px' }, ...seats.map(s => h('div', { class: 'th seat' + (s.human ? ' me' : '') },
        avatar(app, s.characterId, 58, s.human?activeBadge(app.familyProfiles):null), s.human ? '나' : entry.standaloneHtml ? chooseCharacter(s) : app.lookup(s.characterId).name.split(' ').pop(), h('small', {}, `${s.seat + 1}번 자리`)))),
      h('div', { class: 'muted', style: 'margin-bottom:10px' }, count===1?'혼자 플레이합니다.':entry.standaloneHtml?'난이도로 AI를 뽑고, 캐릭터를 직접 바꿀 수도 있어요. 선택된 자리 그대로 시작합니다.':entry.mode === 'coop' || diff === 'random' ? '함께할 캐릭터와 자리 순서는 판마다 무작위로 정해져요. 1번 자리부터 시작합니다.' : `${DIFF_LABEL[diff]}: 이 게임에서 실력이 ${diff === 'easy' ? '낮은' : diff === 'hard' ? '높은' : '중간인'} 캐릭터들이 앉아요. (봇 수준은 그대로)`),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', id: 'btnRec', onclick: () => { location.hash = '#/records/' + entry.id; } }, '기록', h('small', {}, 'RECORD')),
        count>1?h('button', { class: 'btn', onclick: () => { seats = draw(); render(); } }, '다시 뽑기', h('small', {}, 'SHUFFLE')):null,
        h('button', { class: 'btn go grow', id: 'btnStart', onclick: () => entry.standaloneHtml?startStandalone():launchGame(app, launchEntry(), seats, entry.mode === 'coop' ? null : diff).catch(e => toast('실행 오류: ' + e.message)) }, '시작', h('small', {}, 'START'))),
      (!entry.standaloneHtml || entry.standaloneNetwork===1) && netGame(entry) && count >= 2 ? h('div',{class:'row archive-multi-setup'},h('button',{class:'btn grow',id:'btnHostNet',onclick:()=>openMultiplayerHost(app,launchEntry(),count,diff)},'멀티플레이 방 만들기',h('small',{},'온라인 · 로컬 / 인간 + AI'))) : null,
      // 리본을 뗀 뒤(2026-12-01) 손님도 아카이브 → 구형 패키지에 '방 참가'(손님 역할)를 같이 둔다. 패키지는 역할마다 따로 저장돼 처음 한 번 가져와야 함
      entry.id === 'exploding-kittens' && !netGame(entry) ? h('div', {class:'row',style:'margin-top:8px;gap:8px'},
        h('button',{class:'btn grow',id:'btnLegacyEk',onclick:()=>{holder.archiveLegacy=openEkPanel(holder,'host');}}, '로컬 방 만들기',h('small',{},'구형 패키지 · 정식 멀티플레이 이식 전까지')),
        h('button',{class:'btn grow',id:'btnLegacyEkJoin',onclick:()=>{holder.archiveLegacy=openEkPanel(holder,'guest');}}, '로컬 참가',h('small',{},'구형 패키지 · 방 번호로'))) : null].filter(node=>node!=null));
  };
  render();
  holder.replaceChildren(box);
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if(!entry.standaloneHtml)resumeNote(app, entry, holder, box);
}

// 이어하기: 끝나지 않은 판이 저장되어 있으면 자리 뽑기 위에 쪽지로 보여 준다(새로 시작하면 덮어씀)
async function resumeNote(app, entry, holder, setupBox) {
  let rec = null;
  try { rec = await loadCampaign(app.storage, entry.id, AUTO_SLOT); } catch { rec = null; }
  if (!rec || !rec.data || !Array.isArray(rec.data.seats) || !holder.isConnected || !holder.contains(setupBox)) return;
  const d = rec.data, names = d.seats.filter(x => !x.human).map(x => app.lookup(x.characterId).name.split(' ').pop()).join(' · ');
  const rc = canResume(rec, entry);
  if (!rc.ok) {   // 규칙(대전 호환 버전)이 바뀐 옛 저장: 이어하기 대신 지우기만
    const box = h('div', { class: 'paper taped', id: 'resume', style: '--r:-.6deg;margin-bottom:14px' },
      h('h3', {}, '저장된 판'), h('div', { class: 'muted', style: 'margin-bottom:10px' }, rc.message),
      h('button', { class: 'btn', onclick: async () => { await deleteCampaign(app.storage, entry.id, AUTO_SLOT); box.remove(); toast('저장된 판을 지웠어요'); } }, '지우기', h('small', {}, 'DELETE')));
    holder.prepend(box); return;
  }
  const box = h('div', { class: 'paper taped', id: 'resume', style: '--r:-.6deg;margin-bottom:14px' },
    h('h3', {}, '이어서 하기'),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, `${d.seats.length}인 · ${names}${d.state && d.state.round ? ` · ${d.state.round}라운드` : ''} · ${fmtDate(rec.updatedAt)} 저장`),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: async () => { await deleteCampaign(app.storage, entry.id, AUTO_SLOT); box.remove(); toast('저장된 판을 지웠어요'); } }, '지우기', h('small', {}, 'DELETE')),
      h('button', { class: 'btn go grow', id: 'btnResume', onclick: () => launchGame(app, entry, d.seats, d.difficulty || null, rec).catch(e => toast('실행 오류: ' + e.message)) }, '이어하기', h('small', {}, 'CONTINUE'))),
    h('div', { class: 'muted', style: 'margin-top:8px;font-size:12px' }, '아래에서 새로 시작하면 저장된 판은 지워져요.'));
  holder.prepend(box);
}

// ================= 도감: 캐릭터 셀렉트 =================
export async function dexView(app, root) {
  const [recs, aptitude] = await Promise.all([listRecords(app.storage), getAptitude(app)]);
  const roster = activeOnly(app.characters);
  const profiles = characterExperience(recs, roster);
  const club = clubRelationships(profiles, roster);
  const met = roster.filter(c => profiles[c.id].played > 0).length;
  root.append(top('캐릭터 도감', 'BOARD GAME CLUB', `<b>${met}</b> / ${roster.length}<br>MET`));
  if (!roster.length) { root.append(h('div', { class: 'paper' }, '캐릭터 데이터가 없습니다.')); return; }
  const sel = roster.find(c => c.id === app.dexSel) || roster[0];
  const profile = profiles[sel.id];
  const rank = sel.traits.skill >= 9 ? 'S' : sel.traits.skill >= 7 ? 'A' : 'B';
  const rivals = sel.relations.filter(r => r.type === 'rival' && roster.some(c => c.id === r.id)).map(r => app.lookup(r.id).name.split(' ').pop());
  const line = (sel.lines.win || sel.lines.start || [])[0];
  const input = h('input', { type: 'file', accept: 'image/*', style: 'display:none', id: 'portraitFile', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const dataUrl = await fileToPortrait(f);
      await app.storage.put('portraits', sel.id, { dataUrl, updatedAt: new Date().toISOString() });
      app.portraits.set(sel.id, dataUrl); toast('초상화를 저장했어요'); app.render();
    } catch (err) { toast('이미지를 읽지 못했어요: ' + err.message); }
  } });
  const profileArt=characterPortrait(app.portraits,sel.id);
  const heroAv = avatar(app, sel.id, 'css');
  // The square V3 album portrait is an authored image, not a runtime crop of a standing sprite.
  const dexAvatar=c=>{
    const src=app.portraits.get('profile-v3:'+c.id);
    const standing=app.portraits.get('standing:'+c.id+':neutral');
    if(!isNormalizedStanding(standing)||typeof src!=='string'||!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src))return avatar(app,c.id,62);
    const node=h('div',{class:'av',style:`width:62px;height:62px;--c:${c.color};background-size:100% 100%;background-position:center;background-repeat:no-repeat`});
    node.style.backgroundImage=`url("${src}")`;return node;
  };
  root.append(h('div', { class: 'dexstage' },
    h('div', { class: 'pol sel hero', style: 'cursor:default' },
      h('div', { class: 'no' }, rank), h('div', { class: 'st' }, rivals.length ? `RIVAL · ${rivals.join(', ')}` : ''),
      h('div', { class: 'pic' }, heroAv, profileArt ? null : h('span', { class: 'lbl' }, 'PORTRAIT')),
      h('div', { class: 'ttl' }, sel.name), h('div', { class: 'meta' }, TARGET_LABELS[sel.traits.targetMode])),
    h('div', { class: 'paper sheet' }, h('h4', {}, sel.name),
      h('div', { class: 'rk' }, `기본 실력 ${sel.traits.skill} · ${rank}등급 · ${profile.played}전 · ${profile.experience.label}`),
      ...TRAIT_KEYS.map(k => h('div', { class: 'stat' }, h('b', {}, TRAIT_LABELS[k]), h('div', {}, h('i', { style: `width:${sel.traits[k] * 10}%` }))))),
    line ? h('div', { class: 'paper taped quote' }, line, h('em', {}, sel.lines.win ? '이겼을 때' : '시작할 때')) : null,
    ornament(80, 'left:44%;top:300px'), ...bubbles([['82%', '70px', 14], ['87%', '52px', 8], ['4%', '300px', 10]])));
  root.append(h('div', { class: 'row', style: 'justify-content:center;margin:6px 0 18px' },
    profileArt?.standing && !isNormalizedStanding(profileArt.src) ? h('button',{class:'btn small',onclick:()=>openCharacterFraming(app,sel)},'캐릭터 위치·크기 보정') : null,
    h('button',{class:'btn small',onclick:()=>openCharacterExchange(app)},'캐릭터 JSON 관리'),
    h('button', { class: 'btn go small', onclick: () => input.click() }, profileArt?.standing?'예비 초상화 설정':app.portraits.has(sel.id) ? '초상화 바꾸기' : '초상화 넣기'),
    app.portraits.has(sel.id) ? h('button', { class: 'btn small', onclick: async () => { await app.storage.del('portraits', sel.id); app.portraits.delete(sel.id); toast('초상화를 지웠어요'); app.render(); } }, profileArt?.standing?'예비 초상화 지우기':'지우기') : null, input));
  root.append(h('div', { class: 'thumbs', style: 'background:#00000026;padding:14px 8px 10px' }, ...roster.map(c =>
    h('button', { class: 'th dex' + (c.id === sel.id ? ' on' : ''), 'data-id': c.id, onclick: () => { app.dexSel = c.id; app.render(); } },
      dexAvatar(c), c.name.split(' ').pop(), h('small', {}, profiles[c.id].played ? `${profiles[c.id].played}전 · ${profiles[c.id].experience.label}` : '미대면')))));
  root.append(relationshipPanel(app, sel, profile, club));
  root.append(masteryPanel(app, profile));
  root.append(aptitudePanel(app, sel.id, aptitude));
  root.append(h('p', { class: 'muted', style: 'margin:12px 4px' }, '초상화는 이 기기에 저장되고 백업 파일에 함께 담깁니다.'));
}

// ================= 설정: 백업·저장 상태 =================
export async function settingsView(app, root) {
  root.append(top('설정', 'ARCHIVE SETTINGS', ''));
  // Six user-facing sections; preserve previously saved general/home/deco/data keys.
  const TABS = [['general','플레이'],['home','아카이브'],['deco','디자인'],['assets','자산 관리'],['data','데이터 관리'],['advanced','고급 설정']];
  const P = Object.fromEntries(TABS.map(([k]) => [k, h('div', { class: 'spane', 'data-pane': k, hidden:true, role:'tabpanel','aria-labelledby':'settings-tab-'+k,id:'settings-pane-'+k })]));
  let curTab = 'general'; try { const t = localStorage.getItem('ba_settab'); if (Object.hasOwn(P,t)) curTab = t; } catch {}
  const showTab = k => { curTab = k; try { localStorage.setItem('ba_settab', k); } catch {} for (const [id, el] of Object.entries(P)) el.hidden = id !== k; bar.querySelectorAll('button').forEach(b => {const active=b.dataset.st===k;b.classList.toggle('on',active);b.setAttribute('aria-selected',String(active));}); };
  const bar = h('div', { class: 'settabs', id: 'settabs',role:'tablist','aria-label':'설정 분류' }, ...TABS.map(([k, n]) => h('button', { class: 'btn small', 'data-st': k,role:'tab',id:'settings-tab-'+k,'aria-controls':'settings-pane-'+k,onclick: () => showTab(k) }, n)));
  root.append(bar, ...Object.values(P));
  P.general.append(optionsOverview(app,{design:()=>showTab('deco'),assets:()=>showTab('assets')}));
  // 게임 연출 켜기/끄기 (기기에 저장)
  const fxRow = (key, label, get) => h('button', { class: 'btn small' + (get() ? ' on' : ''), 'data-fx': key, onclick: ev => {
    const on = !get(); fxPrefs.set(key, on); ev.currentTarget.classList.toggle('on', on); ev.currentTarget.lastChild.textContent = on ? '켜짐' : '꺼짐';
    if (on && key === 'ba_sfx') makeFx().sfx('chips'); if (on && key === 'ba_haptic') makeFx().buzz(30);
  } }, label + ' ', h('small', {}, get() ? '켜짐' : '꺼짐'));
  P.general.append(h('h2', {}, '게임 연출'), h('div', { class: 'paper', id: 'fxPrefs', style: '--r:-.4deg' },
    h('div', { class: 'row wrap' }, fxRow('ba_fx', '움직임', () => fxPrefs.motion), fxRow('ba_sfx', '효과음', () => fxPrefs.sound), fxRow('ba_haptic', '진동', () => fxPrefs.haptic)),
    h('div', { style: 'margin-top:8px' }, fxControls(()=>{const b=document.querySelector('#fxPrefs [data-fx="ba_fx"]');if(b){b.classList.toggle('on',fxPrefs.motion);b.lastChild.textContent=fxPrefs.motion?'켜짐':'꺼짐'}})),
    h('div', { class: 'muted', style: 'margin-top:6px' }, '카드·칩·타일이 날아가는 움직임, 효과음, 폰 진동. 진동은 안드로이드에서만 동작해요.')));

  P.general.append(diceSpeedCard(app));
  P.general.append(h('h2', {}, '소리'), soundCard(app, app.games, plainName,P.assets),themeMusicCard(app,plainName));
  P.general.append(h('div', { class: 'muted', id: 'appBuild', style: 'font-size:11px;margin:10px 4px;text-align:right' }, app.build ? `앱 버전 ${app.build.at || ''} · ${app.build.build}` : '앱 버전 확인 중(새로 열면 표시)'));
  // 홈 화면: 자주 하는 게임 + 게임 타이틀 이미지
  const hp = await homePrefs(app);
  const saveHp = async () => { await app.storage.put('settings', 'homePrefs', hp); app.render(); };
  const coverIn = h('input', { type: 'file', accept: 'image/*', style: 'display:none', id: 'coverFile', onchange: async e => {
    const f = e.target.files[0], id = coverIn.dataset.gid; e.target.value = ''; if (!f || !id) return;
    try { const dataUrl = await fileToCover(f); await app.storage.put('portraits', coverKey(id), { dataUrl, updatedAt: new Date().toISOString() }); app.portraits.set(coverKey(id), dataUrl); toast('타이틀 이미지를 저장했어요'); app.render(); }
    catch (err) { toast('이미지를 읽지 못했어요: ' + err.message); }
  } });
  P.home.append(h('h2', {}, '홈 화면'), h('div', { class: 'paper', id: 'homePrefs', style: '--r:.3deg' },
    h('div', { class: 'row wrap', style: 'gap:6px;align-items:center' }, h('small', {}, '자주 하는 게임'),
      h('button', { class: 'btn small' + (hp.mode === 'auto' ? ' on' : ''), 'data-hm': 'auto', onclick: () => { hp.mode = 'auto'; saveHp(); } }, '자동(많이 한 순)'),
      h('button', { class: 'btn small' + (hp.mode === 'pin' ? ' on' : ''), 'data-hm': 'pin', onclick: () => { hp.mode = 'pin'; saveHp(); } }, '직접 고정')),
    h('div', { class: 'row wrap', style: 'gap:6px;align-items:center;margin-top:6px' }, h('small', {}, '표시 개수'),
      ...[6, 8].map(n => h('button', { class: 'btn small' + (hp.count === n ? ' on' : ''), 'data-hc': n, onclick: () => { hp.count = n; saveHp(); } }, `${n}개`))),
    hp.mode === 'pin' ? h('div', { style: 'margin-top:10px' }, ...catalogEntries(app.games).map(g => {
      const pinned = hp.pins.includes(g.id);
      return h('div', { class: 'row', 'data-g': g.id, style: 'gap:6px;align-items:center;padding:5px 0;border-bottom:1px dashed #00000020' },
        h('div', { class: 'grow' }, plainName(g.name)),
        h('button', { class: 'btn small pinb' + (pinned ? ' on' : ''), onclick: () => { hp.pins = pinned ? hp.pins.filter(x => x !== g.id) : [...hp.pins, g.id]; saveHp(); } }, pinned ? '고정됨' : '고정'));
    })) : null,
    h('div', { class: 'muted', style: 'margin-top:6px' }, hp.mode === 'pin' ? '고정한 순서대로 홈 위쪽에 나와요.' : '자동: 많이 한 게임이 위에 나와요. 아직 안 한 게임은 목록 순서대로 채워요.')));
  // Compose each existing control once. Reparenting preserves its listeners and saved preference keys.
  const pilot=themePilotCard(app),presentation=presentationCard(app,plainName),master=masterSettingsCard(app);
  P.deco.append(h('h2',{},'게임 디자인'),master);
  P.general.append(h('div',{class:'paper'},presentation));
  P.advanced.append(h('h2',{},'개발 시험 및 진단'),h('div',{class:'paper',id:'archiveLabLinks'},h('h3',{},'시험장'),h('p',{class:'muted'},'운영 설정과 별개로 공용 기능을 검증하는 화면입니다.'),h('div',{class:'row wrap'},h('a',{class:'btn small go',id:'fxLabLink',href:'#/fxlab'},'연출 시험장'),h('a',{class:'btn small',id:'uiLabGeneralLink',href:'#/uilab'},'UI 시험장'))),pilot,h('div',{class:'paper',id:'tokenLabCard'},h('h3',{},'TOKEN ENGINE · 공용 토큰'),h('p',{class:'muted'},'독립 실험실. 기존 게임은 자동 변경되지 않아요. 자산·백업에서 공용 토큰 이미지 JSON을 가져오면 실험실에서 확인할 수 있어요.'),h('a',{class:'btn small',href:'labs/token/',target:'_blank',rel:'noopener',id:'tokenLabLink'},'TOKEN LAB 열기')));
  const inventory=assetInventory(app.games,app.portraits),inventoryById=new Map(inventory.map(r=>[r.id,r]));
  const imageFilter=h('select',{id:'imageFilter'},h('option',{value:'all'},'전체 게임'),h('option',{value:'cover'},'대문 이미지 미설치'),h('option',{value:'art'},'미설치 슬롯 있음'),h('option',{value:'missing'},'미설치 자산 있음'));
  const imageSearch=h('input',{type:'search',id:'imageSearch',placeholder:'게임 검색',style:'width:100%;max-width:100%;margin:6px 0'});
  const imageCount=h('small',{id:'imageCount',class:'muted','aria-live':'polite'});
  const imageRows=h('div',{});const renderImageRows=()=>{
   const q=imageSearch.value?.trim().toLowerCase()||'',filter=imageFilter.value;
   const found=app.games.filter(g=>{const r=inventoryById.get(g.id);return matchesGame(g,q)&&(filter==='cover'?!r.cover:filter==='art'?r.images<r.slots:filter==='missing'?(!r.cover||r.images<r.slots):true)});
   imageCount.textContent=found.length+' / '+app.games.length+'종';
   imageRows.replaceChildren(...[...found.map(g=>{
    const r=inventoryById.get(g.id),has=r.cover;
    return h('div',{class:'row wrap','data-g':g.id,style:'gap:6px;align-items:center;padding:6px 0;border-bottom:1px dashed #00000020'},
      h('div',{class:'grow'},h('b',{},plainName(g.name)),h('small',{class:'muted',style:'display:block'},(r.coverSource==='title'?'대문 별도 이미지':r.coverSource==='slot'?'대문 아트 슬롯 사용':'대문 기본 표시')+' · 슬롯 '+r.images+'/'+r.slots+'장 · 그룹 전체 '+r.complete+'/'+r.groups+' · 일부 '+r.partial)),
      g.art?h('button',{class:'btn small artb',onclick:()=>openArtManager(app,g).catch(e=>toast('그림 불러오기 실패: '+e.message))},'카드 그림'):null,
      h('button',{class:'btn small covb',onclick:()=>{coverIn.dataset.gid=g.id;coverIn.click()}},r.coverSource==='title'?'대문 바꾸기':r.coverSource==='slot'?'별도 대문 지정':'이미지 넣기'),
      r.coverSource==='title'?h('button',{class:'btn small',onclick:async()=>{await app.storage.del('portraits',coverKey(g.id));app.portraits.delete(coverKey(g.id));toast('별도 대문을 지웠어요. 대문 아트가 있으면 사용합니다.');app.render()}},'별도 대문 지우기'):null);
   }),found.length?null:h('div',{class:'muted'},'조건에 맞는 게임이 없어요.')].filter(node=>node!=null));
  };
  imageFilter.addEventListener('change',renderImageRows);imageSearch.addEventListener('input',renderImageRows);
  const imagesPanel=h('div',{class:'paper',id:'gameImages'},h('h3',{},'게임 그림 설치 현황'),
   h('div',{class:'muted'},'대문 '+inventory.filter(r=>r.cover).length+'/'+inventory.length+'종 · 등록 슬롯 '+inventory.reduce((a,r)=>a+r.images,0)+'/'+inventory.reduce((a,r)=>a+r.slots,0)+'장 · 전체 설치 그룹 '+inventory.reduce((a,r)=>a+r.complete,0)+'/'+inventory.reduce((a,r)=>a+r.groups,0)+'개 · 일부 설치 그룹 '+inventory.reduce((a,r)=>a+r.partial,0)+'개'),
   h('div',{class:'muted'},'등록 가능한 슬롯의 저장 현황입니다. 선택·예비 슬롯도 포함되므로 게임 완성도는 아닙니다. 별도 대문이 없으면 등록된 대문 아트를 사용합니다.'),imageSearch,imageFilter,imageCount,imageRows,coverIn);
  renderImageRows();
  const recs = await listRecords(app.storage);
  const meta = (await app.storage.get('settings', 'backupMeta')) || { recordsAt: 0, lastAt: null };
  const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
  let usage = '';
  try { const e = await navigator.storage.estimate(); usage = Number.isFinite(e.usage)?`${(e.usage / 1024).toFixed(0)}KB 사용`:'확인 불가'; } catch { usage = '확인 불가'; }

  const importBox = h('div', { id: 'importBox' });
  const fileIn = h('input', { type: 'file', style: 'display:none', id: 'importFile', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const obj = migrateBackup(parseBackup(await f.text()));
      const d = obj.data;
      importBox.replaceChildren(h('div', { class: 'paper', style: 'margin-top:12px;--r:.5deg;background:#efece4' },
        h('div', {}, `파일 내용: 기록 ${d.records.length}판 · 초상화 ${Object.keys(d.portraits || {}).length}개 · 캠페인 슬롯 ${Object.keys(d.campaigns || {}).length}개${d.family?' · 개인 전적 '+(d.family.entries?.length||0)+'판':''}`),
        h('div', { class: 'muted' }, `만든 시각 ${fmtDate(obj.exportedAt)}`),
        h('div', { class: 'row wrap', style: 'margin-top:10px' },
          h('button', { class: 'btn go', id: 'btnMerge', onclick: () => doImport(obj, 'merge') }, '합치기 (권장)'),
          h('button', { class: 'btn warn', id: 'btnReplace', onclick: ev => {
            const b = ev.currentTarget;
            if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = '현재 데이터가 지워집니다. 한 번 더 누르세요'; return; }
            doImport(obj, 'replace');
          } }, '전체 교체'),
          h('button', { class: 'btn', onclick: () => importBox.replaceChildren() }, '취소')),
        h('div', { class: 'muted', style: 'margin-top:8px' }, '합치기: 지금 있는 기록은 그대로 두고 없는 것만 추가합니다. 같은 파일을 다시 가져와도 중복되지 않아요.')));
    } catch (err) { importBox.replaceChildren(h('div', { class: 'paper taped', style: 'margin-top:14px' }, err.message)); }
  } });
  async function doImport(obj, mode) {
    try {
      const s = await importBackup(app.storage, obj, { mode });
      app.familyProfiles=await loadFamily(app.storage);
      await app.loadPortraits();await loadUiKitPrefs(app);await loadPresentationPrefs(app);await applyAlbumFonts(app);
      toast(`가져오기 완료: 기록 +${s.records.added} (중복 ${s.records.skipped}, 오류 ${s.records.invalid}), 초상화 +${s.portraits.added + s.portraits.updated}${s.family?' · 개인 전적 +'+s.family.added:''}`);
      app.render();
    } catch (err) { importBox.replaceChildren(h('div', { class: 'paper taped', style: 'margin-top:14px' }, '가져오기 실패: ' + err.message)); }
  }

  P.assets.prepend(assetCard(app, plainName));
  P.data.append(h('div',{class:'paper',id:'driveSyncCard'},h('h3',{},'Google Drive 동기화'),h('p',{class:'muted'},'기록과 이미지의 최신 백업을 두 기기에서 공유합니다.'),h('button',{class:'btn go',onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await (await import('./drive-syncview.js')).openDriveSync(app);}catch(err){toast('Drive 동기화: '+err.message);}finally{b.disabled=false;}}},'Drive 동기화 열기')));
  P.data.append(h('div', { class: 'paper taped', id: 'backupCard', style: '--r:-.6deg' },
    h('h3', {}, '① 데이터 백업', h('small', { style: 'margin-left:8px' }, '기록')),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, `기록 ${recs.length}판 · 개인 프로필·전적 · 업적 · 이어하기 저장. 이미지·폰트·BGM은 들어가지 않아요(아래 ②③). 마지막 백업 ${meta.lastAt ? fmtDate(meta.lastAt) : '없음'}`),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn go', id: 'btnExport', onclick: async () => {
        const b = await exportBackup(app.storage, { images: false });
        const d = new Date(), z = n => String(n).padStart(2, '0');
        downloadJson(b, `boardarchive-backup-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`);
        await app.storage.put('settings', 'backupMeta', { lastAt: d.toISOString(), recordsAt: recs.length });
        toast('백업 파일을 만들었어요'); app.render();
      } }, '백업 파일 만들기', h('small', {}, 'EXPORT')),
      h('button', { class: 'btn', onclick: () => fileIn.click() }, '백업 가져오기', h('small', {}, 'IMPORT'))),
    h('div', { class: 'muted', style: 'margin-top:10px' }, 'PC에서 만든 백업 파일을 폰에서 가져오면 기록이 그대로 옮겨져요. 예전에 만든 통째 백업 파일(이미지 포함)도 그대로 가져올 수 있어요.'),
    importBox, fileIn));

  // 폰트: 파일을 올려 두고 게임·앨범마다 "본문 / 제목·숫자" 폰트를 고른다
  const fonts = await listFonts(app.storage), fprefs = await loadPrefs(app.storage);
  const b64 = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const fontIn = h('input', { type: 'file', multiple: true, style: 'display:none', id: 'fontFile', onchange: async e => {
    const files = [...e.target.files]; e.target.value = ''; let ok = 0;
    for (const f of files) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!FONT_EXT.includes(ext)) { toast(`${f.name}: ttf·otf·woff·woff2 파일만 돼요`); continue; }
      if (f.size > FONT_MAX_BYTES) { toast(`${f.name}: ${(f.size / 1048576).toFixed(1)}MB — 6MB 이하만 돼요`); continue; }
      try {
        const buf = await f.arrayBuffer(); const test = new FontFace('baf-test', buf); await test.load();   // 읽을 수 있는 폰트인지 확인
        const id = 'f' + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36);
        await saveFont(app.storage, { id, name: f.name.replace(/\.[^.]+$/, ''), ext, size: f.size, dataUrl: `data:font/${ext};base64,${b64(buf)}`, updatedAt: new Date().toISOString() }); ok++;
      } catch { toast(`${f.name}: 읽을 수 없는 폰트예요`); }
    }
    if (ok) toast(`폰트 ${ok}개를 저장했어요`); app.render();
  } });
  let fontScope=ALBUM_ID, previewSeq=0;
  const fontPanel=h('div',{class:'paper',id:'fontsCard',style:'--r:-.3deg'});
  const sample=h('div',{style:'border:1px solid #b4a07b;border-radius:8px;padding:12px;margin-top:10px;background:#faf3e3;color:#3b3023;overflow:hidden;min-height:100px'},h('strong',{style:'font-family:var(--fd);font-size:24px'},'게임 제목 · BOARD GAME'),h('div',{style:'font-family:var(--fk);font-size:14px;margin-top:6px'},'카드를 선택하고 차례를 진행하세요.'),h('div',{style:'font-family:var(--fd);font-size:30px;font-weight:700;font-variant-numeric:tabular-nums'},'123 · 45 / 6'));
  const controls=h('div',{});
  const reloadPrefs=async()=>{const fresh=await loadPrefs(app.storage);const copy={...fresh};for(const k of Object.keys(fprefs))delete fprefs[k];Object.assign(fprefs,copy)};
  const drawFonts=()=>{
   const theme=fontScopeTheme(fontScope);
   const field=slot=>h('select',{'data-g':fontScope,'data-slot':slot,onchange:async e=>{
    const gid=fontScope;await savePref(app.storage,gid,slot,e.target.value||null);
    await reloadPrefs();if(gid===ALBUM_ID)await applyAlbumFonts(app);drawFonts();toast('폰트 설정을 저장했어요');
   }},h('option',{value:'',selected:!(fprefs[fontScope]||{})[slot]},slot==='title'?'자동 / 본문 상속':'자동 / 상속'),...fonts.map(f=>h('option',{value:f.id,selected:(fprefs[fontScope]||{})[slot]===f.id},f.name)));
   const select=h('select',{id:'fontScope',onchange:e=>{fontScope=e.target.value;drawFonts()}},
    h('option',{value:ALBUM_ID,selected:fontScope===ALBUM_ID},'앨범 (홈·기록·설정)'),
    h('optgroup',{label:'테마 서체 자산 등록'},...Object.entries(FONT_PROFILES).map(([t,p])=>h('option',{value:fontThemeScope(t),selected:fontScope===fontThemeScope(t)},p.label))));
   controls.replaceChildren(h('div',{style:'margin-top:8px'},h('label',{},'서체 파일 등록 대상',select)),
    h('div',{class:'muted',style:'margin:6px 0'},theme?'자동 추천: '+FONT_PROFILES[theme].label:fontScope===ALBUM_ID?'앨범은 독립 설정':'전체 공통 사용자 지정 · 클래식 예시 미리보기'),
    h('div',{class:'row',style:'gap:8px;align-items:flex-start'},h('label',{class:'grow'},'본문·대사',field('body')),h('label',{class:'grow'},'제목·강조 숫자',field('title'))),
    h('small',{},'V4는 선택된 테마의 등록 서체 또는 기본 서체만 사용합니다. 기존 게임/전체 지정은 구형 경로용으로 보존합니다.'));
   const seq=++previewSeq,temp=document.createElement('div');
   applyFonts(app,fontScope===FONT_ALL?fontThemeScope('classic'):fontScope,temp,fontScope===FONT_ALL?{...fprefs,[fontThemeScope('classic')]:{}}:fprefs).then(()=>{if(seq!==previewSeq)return;for(const k of ['--fk','--fd','--ufk','--ufd']){const v=temp.style.getPropertyValue(k);if(v)sample.style.setProperty(k,v);else sample.style.removeProperty(k)}}).catch(()=>{});
  };
  const library=h('details',{style:'margin-top:10px'},h('summary',{},'직접 올린 폰트 관리 · '+fonts.length+'개'),
   ...fonts.map(f=>h('div',{class:'row','data-f':f.id,style:'gap:6px;align-items:center;padding:4px 0'},h('div',{class:'grow'},f.name,h('small',{style:'margin-left:6px'},(f.size/1048576).toFixed(1)+'MB')),h('button',{class:'btn small',onclick:async()=>{await deleteFont(app.storage,f.id);forgetFace(f.id);await applyAlbumFonts(app);toast('폰트를 지웠어요');app.render()}},'지우기'))));
  fontPanel.append(h('div',{class:'muted',style:'margin-bottom:8px'},'일반 폰트와 정적 숫자는 V4 테마를 따릅니다. 이곳은 테마용 서체 파일과 앨범용 서체 자산 등록 전용입니다.'),controls,sample,
   h('div',{class:'row wrap',style:'gap:6px;margin-top:10px'},h('button',{class:'btn small go',id:'btnAddFont',onclick:()=>fontIn.click()},'폰트 파일 올리기'),h('small',{},'.ttf .otf .woff .woff2 · 6MB 이하')),library,fontIn);
  drawFonts();P.assets.append(h('h2',{},'서체 자산 관리'),fontPanel);
  P.assets.append(h('h2',{},'게임 그림'),imagesPanel);
  P.advanced.append(h('details',{id:'legacySkinSettings'},h('summary',{},'고급 · 기존 UI 틀 설정'),h('div',{class:'muted',style:'margin:6px 0'},'기존에 올린 틀은 보존됩니다. 공용 UI가 활성화된 일부 게임은 중복 테두리를 방지하기 위해 기존 틀을 표시하지 않습니다.'),skinCard(app,app.games,plainName)));
  // 이미지만 백업(초상화·게임 타이틀·카드 그림)
  let importingImages=false;
  const imgIn = h('input', { type: 'file', multiple:true, style: 'display:none', id: 'imagesFile', onchange: async e => {
    const files=[...e.target.files];e.target.value='';if(!files.length||importingImages)return;
    importingImages=true;
    const status=h('p',{role:'status','aria-live':'polite'},'파일을 읽는 중…');
    const panel=modal(h('div',{class:'artm'},h('h3',{},'이미지 가져오기'),status,h('p',{class:'muted'},'대용량 백업은 먼저 파일 전체의 구조를 확인한 뒤 이미지를 저장해요. 앱을 닫지 마세요.')));
    try {
      await runAssetImport(app, files, 'all',{onProgress:p=>{
        status.textContent=(p.stage==='validate'?'파일 확인 ':'이미지 저장 ')+Math.min(100,Math.floor(p.read/Math.max(1,p.total)*100))+'% · '+p.count+'개';
      }});
      app.render();
    } catch (err) { toast(err.message); }
    finally{importingImages=false;panel.close();}
  } });
  function openImageExport(split){
    const status=h('div',{class:'muted',role:'status','aria-live':'polite'},'이미지 목록을 읽는 중…');
    const actions=h('div',{class:'row wrap'}),nextButton=h('button',{class:'btn',disabled:true},'다음 파일 준비');
    const d=new Date(),z=n=>String(n).padStart(2,'0');
    const base='boardarchive-images-'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds());
    let closed=false,busy=false,url=null,clicked=false;
    const release=()=>{if(url){const old=url;url=null;setTimeout(()=>URL.revokeObjectURL(old),60000);}};
    const iterator=exportImageBackupParts(app.storage,{split,cancelled:()=>closed,onProgress:(n,total)=>{if(!closed)status.textContent='백업 준비 중 '+n+' / '+total;}});
    const m=modal(h('div',{class:'artm'},h('h3',{},split?'이미지 분할 백업':'이미지 전체 백업'),
      h('p',{class:'muted'},split?'파일마다 저장 버튼을 직접 누르세요. 모두 저장한 뒤 한꺼번에 가져올 수 있어요.':'준비가 끝나면 저장 버튼을 눌러 주세요. 실패하면 분할 백업을 사용하세요.'),
      status,actions,h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn',onclick:()=>m.close()},'닫기'))),
      {onClose:()=>{closed=true;release();if(!busy)iterator.return().catch(()=>{});}});
    async function prepare(){
      if(closed||busy)return;busy=true;clicked=false;release();actions.replaceChildren();status.textContent='파일 준비 중…';
      try{
        const step=await iterator.next();if(closed)return;
        if(step.done){status.textContent='모든 파일 준비 완료';return;}
        const p=step.value;url=URL.createObjectURL(p.blob);
        const filename=base+(split?'-part'+String(p.part).padStart(3,'0'):'')+'.json';
        const link=h('a',{class:'btn go',href:url,download:filename},'파일 저장 ('+(p.blob.size/1048576).toFixed(1)+'MB)');
        status.textContent=(split?'파일 '+p.part+' · ':'')+'이미지 '+p.processed+' / '+p.total+' · 저장할 준비 완료';
        nextButton.disabled=true;
        link.addEventListener('click',()=>{clicked=true;if(!closed){nextButton.disabled=false;status.textContent=p.done?'마지막 파일 다운로드 요청 완료. 다운로드 목록을 확인하세요.':'다운로드 요청 완료. 저장을 확인하고 다음 파일을 준비하세요.';}});
        actions.append(link);if(!p.done)actions.append(nextButton);
      }catch(err){if(!closed){status.textContent='백업 준비 실패: '+(err?.message||String(err))+(split?'':' · 분할 내보내기를 이용하세요.');}}
      finally{busy=false;if(closed)iterator.return().catch(()=>{});}
    }
    nextButton.addEventListener('click',()=>{if(clicked)prepare();});
    prepare();
  }
  P.data.append(h('div', { class: 'paper taped', id: 'imagesCard', style: '--r:.5deg' },
    h('h3', {}, '② 이미지 백업', h('small', { style: 'margin-left:8px' }, '그림·폰트·UI 틀')),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, `캐릭터 초상화 · 게임 타이틀 · 카드 그림 · UI 틀 ${app.portraits.size}개와 폰트 ${fonts.length}개. 기록·BGM은 들어가지 않아요.`),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn go', id: 'btnExportImages', onclick: () => openImageExport(app.portraits.size>=500) }, '이미지만 내보내기', h('small', {}, app.portraits.size>=500?'대용량 분할 백업':'EXPORT')),
      h('button', { class: 'btn small', onclick: () => openImageExport(app.portraits.size<500) }, app.portraits.size>=500?'단일 JSON':'분할 JSON'),
      h('button', { class: 'btn', onclick: () => imgIn.click() }, '이미지만 가져오기', h('small', {}, 'IMPORT'))),
    h('div', { class: 'muted', style: 'margin-top:8px' }, '대용량은 여러 JSON으로 나눠 저장해요. 분할 파일을 모두 선택해서 가져오세요. 같은 이미지는 더 최근 것을 남기고 합쳐요. 기록은 그대로예요.'), imgIn));

  // 소리 팩(소리 파일만 zip으로)
  P.data.append(await soundPackCard(app));


  P.data.append(h('div', { class: 'paper', id: 'storageCard', style: '--r:.5deg' },
    h('h3', {}, '저장 상태'),
    h('div', { class: 'muted' }, `영구 저장 보호: ${persisted === true ? '켜짐' : persisted === false ? '꺼짐 (브라우저가 공간이 부족하면 지울 수 있어요. 백업을 꼭 만들어 두세요)' : '확인 불가'}`),
    h('div', { class: 'muted' }, `사용량: ${usage}`)));

  P.data.append(h('div', { class: 'paper', style: '--r:-.3deg' },
    h('h3', {}, '앱 정보'),
    h('div', { class: 'muted' }, `앱 v${APP_VERSION} · 기록 형식 v${SCHEMA.record} · 백업 형식 v${SCHEMA.backup}`),
    h('div', { class: 'muted' }, `캐릭터 ${activeOnly(app.characters).length}명 (데이터 v${app.charactersVersion ?? '-'}) · 게임 ${app.games.length}개`),
    app.charErrors.length ? h('div', { class: 'muted', style: 'margin-top:8px;color:var(--danger)' }, `캐릭터 데이터 경고 ${app.charErrors.length}건: ${app.charErrors[0]}`) : null));

  P.data.append(h('div', { class: 'paper', style: '--r:.4deg' },
    h('h3', { style: 'color:var(--danger)' }, '모든 데이터 삭제'),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, '기록·초상화·캠페인 저장을 모두 지웁니다. 먼저 백업을 만들어 두세요.'),
    h('button', { class: 'btn warn', id: 'btnWipe', onclick: async ev => {
      const b = ev.currentTarget;
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = '정말 삭제합니다. 한 번 더 누르세요'; return; }
      for (const s of ['records', 'portraits', 'campaigns', 'settings']) await app.storage.clear(s);
      clearSoundCache();clearFontFaces();app.familyProfiles=await loadFamily(app.storage);await app.loadPortraits();await loadUiKitPrefs(app);await loadPresentationPrefs(app);await applyAlbumFonts(app);toast('모두 삭제했어요'); app.render();
    } }, '모두 삭제')));
  showTab(curTab);
}
