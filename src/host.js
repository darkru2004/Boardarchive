import {diceSpeedFor} from '../core/presentation-options.js';
import {newFamilyMatch,saveFamilyEntry} from '../core/family-ledger.js';
import {activeBadge,profileBadge,localFamilyIdentity} from '../core/family-profile.js';
// 게임 실행기: 게임 모듈을 불러와 ctx를 만들어 주고, 끝나면 기록 저장·업적 판정·결과 화면을 처리한다.
import { makeRng } from '../core/rng.js';
import { artList, artSlots } from './art.js';
import { loadText, textFor } from '../core/assets.js';
import { compatInfo, compatOf, canResume } from '../core/compat.js';
import { applyFonts } from './fontkit.js';
import { applySkins } from './skin.js';
import { createUiKit } from './ui-kit.js';
import { attachThemePilot } from './theme-host.js';
import { attachFlip7V3Pilot } from './theme-v3-flip7-host.js';
import { attachArchiveLayout } from './layout-host.js';
import { createNumberKit } from './number-kit.js';
import { createNumberMotion } from './number-motion.js';
import { createTokenHost } from './token-host.js';
import { buildPlayers, randomAware, createTakeoverManager } from '../core/runner.js';
import { buildRecord, saveRecordAndClearCampaign, listRecords } from '../core/records.js';
import { computeAchievements } from '../core/stats.js';
import {persistUnlocks} from '../core/achievements-v2.js';
import {cupTagValid,cupSlot,cupProgress,seasonOf} from '../core/league.js';
import { campaignKey, saveCampaign, loadCampaign, deleteCampaign } from '../core/storage.js';

// 이어하기(자동 저장) 슬롯 이름. meta.autosave가 있는 게임만 쓴다. 판이 끝나면 지운다.
export const AUTO_SLOT = 'auto';
// Presentation lifetimes are separate from the rule engine and network session.
function disposePresentation(ctx){for(const item of [ctx?.dialogue,ctx?.tokens,ctx?.layout,ctx?.fx,ctx?.numberMotion,ctx?.numbers,ctx?.ui,ctx?.themeV3]){try{item?.dispose?.();}catch(error){console.warn('Presentation cleanup failed',error);}}}

// Mobile UI Reset: one fullscreen target and menu for local, host and guest play.
// Keep game-specific immersive/layout flags independent of the browser fullscreen state.
function mountArchivePlayMenu({exitBtn,bgmBtn=null}) {
  const doc=document, target=doc.documentElement;
  let disposed=false;
  const supported=()=>typeof target.requestFullscreen==='function' && doc.fullscreenEnabled!==false;
  const toggleFullscreen=async()=>{
    try {
      if(doc.fullscreenElement) await doc.exitFullscreen();
      else if(supported()) await target.requestFullscreen();
      else if(!disposed) toast('이 브라우저는 전체화면을 지원하지 않아요.');
    }catch(error){if(!disposed)toast('전체화면 전환 실패 · 브라우저 설정을 확인해 주세요.');}
  };
  const fsBtn=h('button',{onclick:()=>{menu.classList.remove('open');trigger.setAttribute('aria-expanded','false');void toggleFullscreen();}},'전체화면');
  const outBtn=h('button',{onclick:()=>{exitBtn.click();reflect();}},'나가기');
  const music=bgmBtn?h('button',{hidden:true,onclick:()=>{bgmBtn.click();reflect();}},'BGM'):null;
  const trigger=h('button',{class:'gm','aria-label':'게임 메뉴','aria-expanded':'false',onclick:()=>{const open=menu.classList.toggle('open');trigger.setAttribute('aria-expanded',String(open));reflect();}},'☰');
  const panel=h('div',{class:'gp'},fsBtn,...(music?[music]:[]),outBtn);
  const menu=h('div',{class:'gmenu archive-play-menu'},trigger,panel);
  function reflect(){
    if(disposed)return;
    const active=!!doc.fullscreenElement;
    fsBtn.disabled=!active&&!supported();
    fsBtn.textContent=active?'전체화면 종료':supported()?'전체화면 시작':'전체화면 미지원';
    fsBtn.setAttribute('aria-pressed',String(active));
    outBtn.textContent=exitBtn.textContent;
    if(music){music.hidden=bgmBtn.hidden;music.textContent=bgmBtn.textContent;}
  }
  const observer=new MutationObserver(reflect);
  observer.observe(exitBtn,{childList:true,characterData:true,subtree:true});
  if(bgmBtn)observer.observe(bgmBtn,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  doc.addEventListener('fullscreenchange',reflect);
  doc.body.append(menu);reflect();
  return {panel,toggleFullscreen,dispose(){if(disposed)return;disposed=true;observer.disconnect();doc.removeEventListener('fullscreenchange',reflect);menu.remove();}};
}

import { activeOnly } from '../core/characters.js';
import { makeDialogue, loadDialoguePack, dialogueReadMs } from '../core/dialogue.js';
import { h, avatar, modal, toast, dieSvg, ornament, bubbles } from './ui.js';
import { makeFx, fxPrefs } from './fx.js';
import { makeBgm, bgmPrefs } from './bgm.js';
import { loadScope } from './sounds.js';
import { makeNetHost, makeNetGuest } from '../core/netplay.js';
import { reconnectSecret, hostReconnect, joinReconnect } from './netroom.js';
import { guestCtx, guestPlayers, applyGuestTakeover, applyGuestRestore, REMOTE_COLOR } from './netguest.js';

export const achCtx = app => ({ activeIds: activeOnly(app.characters).map(c => c.id), gameIds: app.games.filter(g => !g.test && g.mode !== 'coop').map(g => g.id) });

export async function unlockNew(app) {
  const recs = await listRecords(app.storage);
  const comp = computeAchievements(recs, app.achievementDefs, achCtx(app));
  return (await persistUnlocks(app.storage,comp)).fresh;
}

// 멀티플레이 참가자 자리가 있는 판인지
// Mark generated portraits so games that cache DOM nodes can replace them on a handoff.
function trackedAvatar(app,players,seat,size){
  const p=players[seat];
  const node=p?.characterId?avatar(app,p.characterId,size):avatar(app,null,size,p?.human&&!p?.profileBadge?null:p);
  node.dataset.baSeat=String(seat);node.dataset.baSize=String(size??44);node.dataset.baTakeover=p?.takeover?'1':'0';if(p?.takeover){node.title=p.name+' · 대타 AI';node.setAttribute('aria-label',node.title);}
  return node;
}
function refreshPortraits(app,players,root,seat){
  for(const node of root.querySelectorAll('[data-ba-seat="'+seat+'"]')){
    const size=node.dataset.baSize==='css'?'css':Number(node.dataset.baSize)||44;
    const fresh=trackedAvatar(app,players,seat,size);
    node.style.setProperty('--c',fresh.style.getPropertyValue('--c'));node.style.backgroundImage=fresh.style.backgroundImage;
    node.textContent=fresh.textContent;
    for(const key of ['title','aria-label']){if(fresh.hasAttribute(key))node.setAttribute(key,fresh.getAttribute(key));else if(node.dataset.baTakeover==='1')node.removeAttribute(key)}
    node.dataset.baTakeover=players[seat]?.takeover?'1':'0';
  }
}
export const hasRemote = seats => Array.isArray(seats) && seats.some(s => s.remote);
// 게임 모듈이 멀티플레이을 지원하는지(meta.net + viewFor)
export const netReady = mod => !!(mod && mod.meta && mod.meta.net && typeof mod.viewFor === 'function');

// net: Wi-Fi 방장일 때 { guests:[{seat, link}] } (src/netroom.js가 연결해서 넘긴다)
export async function launchGame(app, entry, seats, difficulty = null, resume = null, net = null, cup = null) {
  if(cup){
    if(net||difficulty!=='normal'||entry.retired||seats.length<entry.players.min||seats.length>entry.players.max||!cupTagValid(cup,entry.id,seats)||cup.season!==seasonOf()||seats.some(s=>!s.human&&!app.characters.some(c=>c.id===s.characterId&&c.status!=='retired')))throw Error('클럽컵 참가 조건이 달라졌어요');
    if(cupProgress(await listRecords(app.storage),cup.season).next?.round!==cup.round)throw Error('이미 완료했거나 순서가 다른 라운드입니다');
    if(resume&&(resume.slot!==cupSlot(cup)||!cupTagValid(resume.data?.clubCup,entry.id,resume.data?.seats)||resume.data?.state==null||resume.data.clubCup.season!==cup.season||resume.data.clubCup.round!==cup.round))throw Error('컵 저장 정보 불일치');
  }else if(resume?.data?.clubCup)throw Error('클럽컵에서 이어하기를 선택해 주세요');
  const autoSlot=cup?cupSlot(cup):AUTO_SLOT;
  const mod = (await import(`../games/${entry.file}`)).default;
  if (mod.meta.id !== entry.id) throw new Error('게임 파일의 id가 목록과 다릅니다');
  if (resume) { const rc = canResume(resume, entry); if (!rc.ok) throw new Error(rc.message || '이 저장은 이어할 수 없어요'); }   // 규칙이 바뀐 옛 저장은 열지 않는다
  const compatVersion = compatOf(entry);
  randomAware(mod);   // 무작위 캐릭터(윤서 등)는 모든 게임에서 합법 수 중 아무거나
  if (net && !netReady(mod)) throw new Error('이 게임은 아직 멀티플레이을 지원하지 않아요');
  if (hasRemote(seats) && !net) throw new Error('멀티플레이 참가자이 연결되지 않았어요');
  if(app.loadGameArt&&!await app.loadGameArt(entry.id))throw Error('게임 그림 불러오기가 취소됐어요');
  const identity=localFamilyIdentity(app.familyProfiles);
  if(identity)seats=seats.map(s=>s.human?{...s,familyRole:identity.role,name:identity.name,profileBadge:profileBadge(identity)}:s);
  const familyMatch=newFamilyMatch(seats);
  const players = buildPlayers(seats, app.characters, entry.id).map(p => {
    const badge=profileBadge(seats.find(s=>s.seat===p.seat)?.profileBadge)||(p.human?activeBadge(app.familyProfiles):null);
    if(badge&&(p.human||p.remote))return {...p,...badge,profileBadge:badge};
    const c = p.human ? { color: '#2a7de1', initial: '나' } : p.remote ? { color: REMOTE_COLOR, initial: String(p.name || '손').slice(0, 1) } : app.lookup(p.characterId);
    return { ...p, color: c.color, initial: c.initial };
  });
  // Wi-Fi 방장 세션: 손님에게는 그 자리에서 보이는 것만(viewFor) 보낸다. 방장 자신은 손님 화면에 '방장'으로 보인다.
  const diceSpeed=diceSpeedFor(app.presentationPrefs,net?.round?{options:{diceSpeed:net.diceSpeed}}:null);
  const reconnectGuests=net?net.guests.map(g=>({...g,resumeToken:reconnectSecret()})):[];
  const netHost = net ? makeNetHost({ guests: reconnectGuests, viewFor: (st, seat) => mod.viewFor(st, seat), compat: compatInfo(entry),familyMatch,options:{diceSpeed},rematch:!['draftosaurus','cascadia','cant-stop'].includes(entry.id),round:net.round||0,
    players: players.map(p => ({ seat: p.seat, name: p.human&&!p.profileBadge ? '방장' : p.name, color: p.human&&!p.profileBadge ? REMOTE_COLOR : p.color, initial: p.human&&!p.profileBadge ? '방' : p.initial, remote: p.human || !!p.remote, characterId: p.characterId })) }) : null;
  const root = h('div', {});
  const gameRoot = h('div', {});
  let resultSheet=null, rematchStarting=false, recordReady=false, nextOptions=net?.options||null;
  let instance = null, finished = false, leaving=false, confirmExit = false, numbers=null, numberMotion=null, layoutMenuMount=null, playMenu=null;
  const replacements=netHost?createTakeoverManager({players,seats,characters:app.characters,gameId:entry.id,rng:makeRng()}):null;
  const reconnectJobs=new Map(),reconnectSeen=new Map();
  const onlineRoom=net?.onlineRoom||null;let onlineOff=()=>{},onlineStatusOff=()=>{};
  const stopReconnect=()=>{for(const ctl of reconnectJobs.values())ctl.abort();reconnectJobs.clear();onlineOff();onlineStatusOff();};
  if(netHost){
    netHost.on('lost',seat=>{
      if(finished||netHost.ended)return;
      const info=replacements.take(seat);if(!info)return;
      netHost.takeover(info);
      refreshPortraits(app,players,gameRoot,seat);
      toast(info.originalName+' 연결 끊김 · '+info.name+' 대타 참전');
      const guest=reconnectGuests.find(g=>g.seat===seat);if(!guest||onlineRoom||reconnectJobs.has(seat))return;
      const ctl=new AbortController();reconnectJobs.set(seat,ctl);
      if(!reconnectSeen.has(seat))reconnectSeen.set(seat,new Set());
      hostReconnect({entry,token:guest.resumeToken,signal:ctl.signal,seen:reconnectSeen.get(seat),onLink:(link,token)=>{if(finished||!netHost.reattach(seat,link,token))return false;if(reconnectJobs.get(seat)===ctl)reconnectJobs.delete(seat);return true;}}).catch(()=>{}).finally(()=>{if(reconnectJobs.get(seat)===ctl)reconnectJobs.delete(seat);});
    });
    netHost.on('restored',seat=>{replacements.restore(seat);refreshPortraits(app,players,gameRoot,seat);toast(players[seat].name+' 재접속 · 조작권 반환');});
    if(onlineRoom){
      const tryRestore=(slot,link)=>{const g=reconnectGuests.find(x=>x.slot===slot);if(g&&!finished&&netHost.isLost(g.seat))netHost.reattach(g.seat,link,g.resumeToken);};
      onlineOff=onlineRoom.on('peer',tryRestore);
      onlineStatusOff=onlineRoom.on('status',()=>{if(!finished)toast('방장 서버 연결 종료 · 온라인 재접속 불가');});
      netHost.checkLinks();for(const g of reconnectGuests){const current=onlineRoom.getPeer(g.slot);if(current?.ready&&current!==g.link)tryRestore(g.slot,current);}
    }else netHost.checkLinks();
  }
  const auto = !!mod.meta.autosave && !netHost;   // Wi-Fi 판은 이어하기 저장 안 함(손님이 다시 없을 수 있음)
  const exitBtn = h('button', { class: 'btn small', onclick: () => {
    if (!confirmExit) { confirmExit = true; exitBtn.textContent = auto ? '정말 나갈까요? (이어하기 가능)' : '정말 나갈까요? (기록 안 남음)'; setTimeout(() => { confirmExit = false; exitBtn.textContent = '나가기'; }, 3000); return; }
    leave();
  } }, '나가기');
  const bgmBtn = h('button', { class: 'btn small', id: 'barBgm', hidden: true, onclick: () => { bgmBtn.textContent = bgm.toggle() ? '♪ 켜짐' : '♪ 꺼짐'; } }, '♪');
  root.append(h('div', { class: 'gamebar' }, h('div', { class: 'brand', style: 'font-size:28px' }, entry.name.replace(/\s*\(.*\)\s*$/, ''), h('small', {}, `${players.length}인 · v${entry.version}${cup?' · 클럽컵 R'+cup.round:''}`)), h('div', { class: 'row', style: 'gap:6px' }, bgmBtn, exitBtn)), gameRoot);

  layoutMenuMount=root.querySelector('.gamebar .row');
  const bgm = makeBgm(app, entry.id);
  loadScope(app, entry.id).catch(() => {});   // 이 게임의 소리 파일을 미리 풀어 둔다(공용은 앱 시작 때 풀어 둠)
  const cleanup = (keepRoom=false) => { if(leaving)return;leaving=true;finished=true;resultSheet?.close();if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;playMenu?.dispose();stopReconnect();bgm.destroy(); if (!keepRoom&&netHost) netHost.close(); if(!keepRoom&&onlineRoom){try{if(onlineRoom.ready)onlineRoom.end();}catch{}onlineRoom.close();} try { if (instance && instance.destroy) instance.destroy(); } finally { disposePresentation(ctx); } document.body.classList.remove('playing'); };
  const leave=()=>{cleanup();return app.goHome()};
  async function nextMatch(){
    if(!recordReady||leaving||rematchStarting||!netHost)return;
    const status=netHost.rematchStatus;if(!status.supported||!status.hostReady||!status.seats.every(x=>x.ready))return;
    rematchStarting=true;
    const linked=netHost.commitRematch();if(!linked){rematchStarting=false;return;}
    try{
      if(!linked.length)throw Error('재대결 참가자가 연결되어 있지 않아요.');
      const live=new Set(linked.map(g=>g.seat));
      const nextSeats=seats.map(s=>{if(!s.remote||live.has(s.seat))return {...s};const ai=players.find(p=>p.seat===s.seat);if(!ai?.characterId)replacements.take(s.seat);if(!ai?.characterId)throw Error('대타 AI를 배정하지 못했어요.');return {seat:s.seat,human:false,remote:false,characterId:ai.characterId};});
      const nextGuests=linked.map(g=>({...reconnectGuests.find(x=>x.seat===g.seat),...g}));
      cleanup(true);
      await launchGame(app,entry,nextSeats,difficulty,null,{guests:nextGuests,onlineRoom,round:netHost.round+1,options:nextOptions,diceSpeed});
    }catch(error){for(const g of linked)try{g.link.close()}catch{}if(onlineRoom){try{if(onlineRoom.ready)onlineRoom.end()}catch{}onlineRoom.close();}cleanup();toast('재대결 시작 실패: '+error.message);app.goHome();}
  }
  netHost?.on('rematch',()=>{void nextMatch();});

  let strings = {}; try { strings = await loadText(app.storage, entry.id); } catch { /* 없으면 대체 문장 */ }
  const dialoguePack = await loadDialoguePack(entry, app.characters.map(c => c.id));
  const dialogue = makeDialogue({ gameId: entry.id, players, lookup: id => app.lookup(id), pack: dialoguePack });
  const ctx = {
    gameId: entry.id,
    ...(entry.id==='splendor'&&Number.isInteger(entry.splendorExpansionMask)?{splendorExpansionMask:entry.splendorExpansionMask&15}:{}),
    diceSpeed,
    compat: compatInfo(entry),                // 대전 호환 정보 {gameId, version, compatVersion, protocolVersion} — 멀티플레이 세션에 그대로 넘긴다
    players,
    delay: ms => (app.fast ? 5 : ms),         // 자동 테스트(?fast=1)에서만 빠르게
    // 대사를 읽을 시간: 글자 수에 비례(짧은 대사 약 3.5초, 긴 대사 최대 7.5초). 진행 속도와는 별개.
    readMs: text => dialogueReadMs(text,{fast:app.fast,speed:fxPrefs.dialogueSpeed}),
    theme: entry.theme || null,               // games/index.json의 theme (포인트 색 등)
    kit: { dieSvg, ornament, bubbles },
    bgm,                                      // BGM 재생기(실행기가 알아서 틀어 주므로 게임은 보통 쓰지 않는다)
    fx: makeFx({ fast: app.fast, game: entry.id }),           // 공통 이펙트(움직임·소리·진동). 게임에서 ctx.fx.scope(게임루트)로 사용
    rng: makeRng(),
    avatar: (seat, size) => trackedAvatar(app,players,seat,size),
    rematchOptions: net?.options||null,
    rememberRematchOptions: options=>{if(netHost&&!finished&&!leaving)nextOptions=JSON.parse(JSON.stringify(options));},
    net: netHost,                             // Wi-Fi 방장일 때만(core/netplay.js makeNetHost). 혼자 하는 판은 null
    art: group => artList(app, entry.id, group),   // 사용자가 올린 일러스트 주소 배열(없으면 [])
    artAt: group => artSlots(app, entry.id, group),   // 번호 그대로(빈 칸 null): artAt('cards')[n-1] = n번 그림. 100장 넘는 그룹·일부만 넣은 경우용
    text: textFor(strings),                   // 원작 문구(자산 JSON): ctx.text('키', '직접 쓴 요약') — 없으면 요약을 그대로
    say: dialogue.legacy,                      // 기존 게임의 호출 방식 유지
    dialogue: { say: dialogue.say, createDisplay: dialogue.createDisplay, dispose: dialogue.dispose },           // v2: 공개 이벤트 + 대상 + 발언 정책
    // 이어하기: 게임이 수를 둘 때마다 상태를 저장하고(autosave), 다음에 '이어하기'로 열면 resumeState로 돌려준다
    resumeState: resume && resume.data ? resume.data.state : null,
    autosave: auto ? (state => { if (!finished) saveCampaign(app.storage, { gameId: entry.id, slot: autoSlot, gameVersion: mod.meta.version, compatVersion, saveSchema: mod.meta.autosave.schema || 1, data: { state, seats, difficulty, ...(cup?{clubCup:cup}:{}) } }).catch(() => {}); }) : null,
    // Legacy game finish hooks call clearAutosave before the result is persisted.
    // Defer that deletion to finish; explicit discard is only for a rejected save.
    clearAutosave: auto ? (({discard = false} = {}) => discard ? deleteCampaign(app.storage, entry.id, autoSlot).catch(() => {}) : Promise.resolve()) : null,
    campaign: {
      load: slot => loadCampaign(app.storage, entry.id, slot),
      save: (slot, data, saveSchema = 1) => saveCampaign(app.storage, { gameId: entry.id, slot, gameVersion: mod.meta.version, compatVersion, saveSchema, data })
    },
    async finish(result) {
      if (finished) return; finished = true;stopReconnect();
      if (netHost) netHost.end(result);         // 손님도 결과 화면으로(게임이 먼저 보냈으면 그대로)
      let rec;
      try {
        rec = buildRecord({ game: mod.meta, seats, result, difficulty, takeovers: replacements?.history||[] });
        if(cup)rec.clubCup={rule:cup.rule,season:cup.season,round:cup.round};
        const {cleanupError} = await saveRecordAndClearCampaign(app.storage, rec, auto ? autoSlot : null);
        if (cleanupError) toast('기록은 저장됐지만 이어하기 정리에 실패했어요.');
      } catch (error) {
        toast('기록 저장 실패: '+error.message+' · 기존 저장은 유지됩니다.');
        return;
      }
      if(identity&&familyMatch){try{await saveFamilyEntry(app.storage,{identity,match:familyMatch,end:netHost?.familyEnd||{id:familyMatch.id,at:rec.at,assistedSeats:[]},result,seat:seats.find(s=>s.human).seat,gameId:entry.id,gameVersion:mod.meta.version,network:!!netHost});}catch(error){toast('개인 전적 저장 실패: '+error.message);}}
      let fresh = [];
      try { fresh = await unlockNew(app); } catch (error) { toast('업적 갱신 실패: '+error.message); }
      if(leaving)return;
      { const me = rec.players.find(p => p.human), won = rec.mode === 'coop' ? rec.outcome === 'win' : !!me && me.rank === 1; bgm.play(won ? 'win' : 'lose').catch(() => {}); }   // 승리·패배 곡이 있으면 한 번 들려준다(없으면 BGM 그대로)
      ctx.layout?.dispose();
      recordReady=true;
      resultSheet=showResult(app, entry, seats, rec, fresh, { again: async () => { await leave(); if(cup)location.hash='#/records/club-league';else app.startSetup(entry, seats.length); }, home: leave, session:netHost });
    }
  };
  app.activeGameCleanup?.();app.activeGameCleanup=cleanup;
  app.view.replaceChildren(root);
  document.body.classList.add('playing');
  if (entry.wide) document.body.classList.add('wide');            // games/index.json의 wide:true — 앱 폭 제한(600px)을 풀고 화면 전체를 쓴다
  ctx.immersive = !!entry.immersive;
  if (entry.immersive) document.body.classList.add('immersive');
  playMenu=mountArchivePlayMenu({exitBtn,bgmBtn});
  ctx.toggleFullscreen=playMenu.toggleFullscreen;
  if(entry.immersive)layoutMenuMount=playMenu.panel;
  // Stage 5: mutually exclusive, offline-only Flip7 trial (default AUTO, URL off escape).
  const pilotV3 = !netHost && !cup && await attachFlip7V3Pilot({app,entry,root:gameRoot,ctx,isCurrent:()=>!leaving&&app.activeGameCleanup===cleanup,
    motionOptions:{enabled:()=>!app.fast&&fxPrefs.motion&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,speed:()=>fxPrefs.speed}});
  if(leaving||app.activeGameCleanup!==cleanup)return;
  if(!pilotV3){
    applySkins(app, entry.id, gameRoot);   // 사용자 UI 틀(없으면 기본)
    await applyFonts(app, entry.id, gameRoot);   // 사용자가 고른 폰트(없으면 기본)
    if(leaving||app.activeGameCleanup!==cleanup)return;
    ctx.ui = createUiKit(app, entry.id, gameRoot);
    ctx.numbers = numbers = createNumberKit(app, entry.id);
    await attachThemePilot({app,entry,root:gameRoot,ctx,isCurrent:()=>!leaving&&app.activeGameCleanup===cleanup});
    if(leaving||app.activeGameCleanup!==cleanup)return;
    numbers=ctx.numbers;
    ctx.numberMotion = numberMotion = createNumberMotion(numbers, { root:gameRoot, enabled:()=>!app.fast && fxPrefs.motion && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches, speed:()=>fxPrefs.speed });
  }
  ctx.tokens = createTokenHost({app,ctx,root:gameRoot,preferences:()=>({motion:!app.fast&&fxPrefs.motion,quality:fxPrefs.level<2?'low':'normal',speed:1})});
  try { instance = mod.mount(gameRoot, ctx); try{ctx.themePilot?.afterMount()}catch(error){console.warn('Theme V2 background skipped',error)} } catch (error) { leaving=true;finished=true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;playMenu?.dispose();stopReconnect();bgm.destroy();netHost?.close('mount-failed');if(onlineRoom){try{if(onlineRoom.ready)onlineRoom.end()}catch{}onlineRoom.close()}disposePresentation(ctx);document.body.classList.remove('playing','wide','immersive');throw error; }
  if(!leaving&&!finished&&app.activeGameCleanup===cleanup){try{ctx.layout=attachArchiveLayout({entry,host:gameRoot,menuMount:layoutMenuMount,network:!!netHost});}catch(error){console.warn('Layout integration skipped',error)}}
  (mod.meta.managesBgm ? bgm.hasAny() : bgm.has()).then(has => { if (has) { bgmBtn.hidden = false; bgmBtn.textContent = bgmPrefs.on ? '♪ 켜짐' : '♪ 꺼짐'; } }).catch(() => {});
  if(!mod.meta.managesBgm) bgm.play('main').catch(() => {});   // 'main' 칸에 파일이 있을 때만 반복 재생
}

// Result controls are shared by host and guests. A vote never closes the room.
function rematchControls(session,players){
  if(!session)return null;
  const initial=session.rematchStatus;
  if(session.role==='host'&&!initial?.supported)return null;
  if(session.role==='guest'&&!session.rematchSupported)return null;
  const caption=h('div',{class:'muted',style:'margin-top:10px','aria-live':'polite'});
  const button=h('button',{class:'btn go grow',id:'btnRematch'},'한 판 더');
  let requested=false;
  const render=()=>{const state=session.rematchStatus;const local=state&&(session.role==='host'?state.hostReady:state.seats.find(x=>x.seat===session.seat)?.ready);requested=!!local;const total=state?state.seats.length+1:0,ready=state?(state.hostReady?1:0)+state.seats.filter(x=>x.ready).length:0;button.disabled=!!session.lost||!state?.supported;button.textContent=requested?'준비 취소':'한 판 더';
    const names=state?.seats.map(x=>(players.find(p=>p.seat===x.seat)?.name||'참가자')+' '+(x.ready?'준비':'대기')).join(' · ');
    caption.textContent=session.lost?'방장과 연결이 끊겼어요.':!state?'재대결 준비 상태 확인 중…':!state.supported?'재대결 불가 · 참가자 연결 또는 앱 버전을 확인하세요.':`재대결 준비 ${ready}/${total} · 방장 ${state.hostReady?'준비':'대기'}${names?' · '+names:''} · 전원 준비 시 자동 시작`;};
  button.onclick=()=>{if(!session.setRematchReady(!requested))toast('재대결 준비를 변경하지 못했어요.');};
  const off=[session.on('rematch',render),session.on('lost',render)];render();
  return {button,caption,dispose:()=>off.forEach(f=>f())};
}
function protectResult(m,controls){if(!controls)return;const close=m.close;m.close=()=>{controls.dispose();close();};m.el.addEventListener('click',e=>{if(e.target===m.el)e.stopImmediatePropagation();},true);}
function showResult(app, entry, seats, rec, fresh, { again, home, session=null }) {
  const sorted = rec.players.slice().sort((a, b) => a.rank - b.rank || a.seat - b.seat);
  const me = rec.players.find(p => p.human);
  const badgeOf=p=>profileBadge(seats.find(s=>s.seat===p.seat)?.profileBadge);
  const coop = rec.mode === 'coop', won = rec.outcome === 'win';
  const controls=rematchControls(session,rec.players);
  const body = [
    coop
      ? h('div', { class: 'brand', style: 'font-size:34px' }, won ? 'Cleared' : 'Defeat', h('small', {}, `${won ? '함께 클리어했습니다' : '이번엔 쓰러졌어요'}${rec.score != null ? ` · ${rec.score}점` : ''}${rec.summary ? ` · ${rec.summary}` : ''}`))
      : h('div', { class: 'brand', style: 'font-size:34px' }, me.rank === 1 ? 'Victory' : `Rank ${me.rank}`, h('small', {}, me.rank === 1 ? '승리했습니다' : `${me.rank}위로 마무리 · ${rec.summary}`)),
    ...sorted.map(p => h('div', { class: 'rank-row' + (coop ? (won ? ' first' : '') : p.rank === 1 ? ' first' : '') },
      h('div', { class: 'r' }, coop ? '·' : p.rank), p.remote ? (p.substituteId?avatar(app,p.substituteId,38):avatar(app, null, 38, badgeOf(p)||{ color: REMOTE_COLOR, initial: String(p.name || '손').slice(0, 1) })) : avatar(app, p.characterId, 38, badgeOf(p)),
      h('div', { class: 'grow' }, p.human ? (badgeOf(p)?.name||'나') : p.remote ? `${p.name || '손님'} (참가자)${p.substituteName?' → '+p.substituteName+' 대타':''}` : app.lookup(p.characterId).name),
      h('div', { style: 'font-family:var(--fd);font-size:18px' }, !coop && p.score != null ? `${p.score}` : ''))),
    rec.clubCup ? h('div',{class:'paper',style:'margin-top:12px'},'클럽컵 '+rec.clubCup.season+' · '+rec.clubCup.round+'라운드 기록 저장') : null,
    fresh.length ? h('div', { class: 'paper taped', style: 'margin-top:16px;--r:-1deg;background:#efece4' }, '업적 달성 · ' + fresh.map(a => app.achievementDefs.find(d => d.id === a.id).name).join(', ')) : null,
    controls?.caption,
    h('div', { class: 'row', style: 'margin-top:16px' },
      controls?.button||h('button', { class: 'btn go grow', onclick: () => { m.close(); again(); } }, rec.clubCup?'컵 대회로':session?'새 방에서 한 판 더':'한 판 더', h('small', {}, rec.clubCup?'CLUB CUP':'AGAIN')),
      h('button', { class: 'btn grow', onclick: () => { m.close(); home(); } }, '홈으로', h('small', {}, 'HOME')))
  ];
  const m = modal(body);protectResult(m,controls);
  if (entry.theme && entry.theme.accent) m.el.firstChild.style.borderTop = `5px solid ${entry.theme.accent}`;
  toast('기록이 저장되었습니다');return m;
}

// 멀티플레이 참가자으로 게임 열기(아카이브 쪽). session: makeNetGuest(시작 정보 받은 뒤), link: 연결(나갈 때 닫음).
// 손님은 기록·업적을 남기지 않는다(방장 쪽에 남음). 결과는 방장이 보낸 순위로 보여 준다.
export async function launchGuestGame(app, entry, session, link = null, identity = localFamilyIdentity(app.familyProfiles)) {
  const mod = (await import(`../games/${entry.file}`)).default;
  if (mod.meta.id !== entry.id) throw new Error('게임 파일의 id가 목록과 다릅니다');
  if (!netReady(mod)) throw new Error('이 앱의 게임 파일은 멀티플레이을 지원하지 않아요. 앱을 업데이트해 주세요.');
  if(app.loadGameArt&&!await app.loadGameArt(entry.id))throw Error('게임 그림 불러오기가 취소됐어요');
  const players = guestPlayers(session.start,profileBadge(identity));
  const root = h('div', {}), gameRoot = h('div', {});
  let resultSheet=null,rematchStarting=false;
  let instance = null, done = false, confirmExit = false, reconnectCtl=null, guestMenu=null, numbers=null, numberMotion=null;
  const cleanup = (keepLink=false) => { if(done)return;done = true;resultSheet?.close();if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;reconnectCtl?.abort();guestMenu?.dispose(); try { if(keepLink)session.detach();else session.close(); } catch {} try { if(!keepLink&&link)link.close(); } catch {} try { if (instance && instance.destroy) instance.destroy(); } finally { disposePresentation(ctx); } document.body.classList.remove('playing'); };
  const leave=()=>{cleanup();return app.goHome()};
  const exitBtn = h('button', { class: 'btn small', onclick: () => {
    if (!confirmExit) { confirmExit = true; exitBtn.textContent = '정말 나갈까요?'; setTimeout(() => { confirmExit = false; exitBtn.textContent = '나가기'; }, 3000); return; }
    leave();
  } }, '나가기');
  root.append(h('div', { class: 'gamebar' }, h('div', { class: 'brand', style: 'font-size:28px' }, entry.name.replace(/\s*\(.*\)\s*$/, ''), h('small', {}, `${players.length}인 · ${link?.transport==='online'?'온라인':'로컬'} 참가자`)), h('div', { class: 'row', style: 'gap:6px' }, exitBtn)), gameRoot);
  const ctx = guestCtx({
    session, entry, players, fast: app.fast,dialogueSpeed:fxPrefs.dialogueSpeed,
    fx: makeFx({ fast: app.fast, game: entry.id }),
    avatar: (seat, size) => trackedAvatar(app,players,seat,size),
    art: group => artList(app, entry.id, group),
    artAt: group => artSlots(app, entry.id, group),
    onFinish: result => {if(!done&&!resultSheet)resultSheet=showGuestResult(app, entry, players, result, leave,session)}
  });
  ctx.immersive = !!entry.immersive;
  session.on('takeover',info=>{if(done)return;applyGuestTakeover(players,info);refreshPortraits(app,players,gameRoot,info.seat);toast((info.originalName||'손님')+' 연결 끊김 · '+info.name+' 대타 참전');});
  session.on('restored',info=>{if(done)return;applyGuestRestore(players,info);refreshPortraits(app,players,gameRoot,info.seat);toast(info.name+' 재접속 · 조작권 반환');});
  const reconnectBtn=h('button',{class:'btn go',hidden:true,style:'position:fixed;z-index:10000;top:8px;left:50%;transform:translateX(-50%);max-width:90vw;'},'재접속');
  root.append(reconnectBtn);
  reconnectBtn.onclick=async()=>{
    if(done||reconnectCtl||!session.start?.resumeToken)return;
    const ctl=new AbortController();reconnectCtl=ctl;reconnectBtn.disabled=true;let fresh=null,newLink=null;
    try{
      const joined=link?.transport==='online'?{link:await link.resume(ctl.signal),compat:compatInfo(entry)}:await joinReconnect({entry,token:session.start.resumeToken,signal:ctl.signal,onStatus:t=>{reconnectBtn.textContent=t;}});
      newLink=joined.link;fresh=makeNetGuest({link:newLink,compat:joined.compat,rematch:true,round:session.round});
      await new Promise((resolve,reject)=>{
        const offs=[];let settled=false;
        const finish=err=>{if(settled)return;settled=true;clearTimeout(timer);offs.forEach(f=>f());ctl.signal.removeEventListener('abort',abort);err?reject(err):resolve();};
        const abort=()=>finish(Error('취소했어요.'));
        const timer=setTimeout(()=>finish(Error('방장 상태를 받지 못했어요.')),20000);
        const check=()=>{if(fresh.start&&fresh.view){if(fresh.seat!==session.seat||fresh.start.resumeToken!==session.start.resumeToken)finish(Error('원래 좌석이 아니에요.'));else finish();}};
        offs.push(fresh.on('start',check),fresh.on('view',check),fresh.on('lost',()=>finish(Error('연결이 끊겼어요.'))),fresh.on('compat',c=>{if(!c.ok)finish(Error(c.message));}));
        ctl.signal.addEventListener('abort',abort,{once:true});if(ctl.signal.aborted)abort();else check();
      });
      if(done||ctl.signal.aborted)throw Error('취소했어요.');
      done=true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;session.close('reconnect');try{link?.close();}catch{}try{instance?.destroy?.();}finally{disposePresentation(ctx);guestMenu?.dispose();}
      document.body.classList.remove('playing','wide','immersive');
      await launchGuestGame(app,entry,fresh,newLink,identity);
      toast('원래 좌석으로 복귀했어요.');
    }catch(e){fresh?.close();newLink?.close();if(!done){reconnectBtn.textContent='재접속 다시 시도';toast(e.message||'재접속 실패');}else app.goHome();}
    finally{if(reconnectCtl===ctl)reconnectCtl=null;reconnectBtn.disabled=false;}
  };
  const showLost=why=>{if(done||ctx._ended)return;const can=why!=='bye'&&!!session.start?.resumeToken;reconnectBtn.hidden=!can;toast(can?'연결 끊김 · AI가 대신 진행 중. 재접속을 누르세요.':'방장과 연결이 끊겼어요.');};
  session.on('lost',showLost);
  if(session.lost)showLost('closed');
  const recordGuestEnd=result=>{ctx._ended=true;reconnectBtn.hidden=true;reconnectCtl?.abort();if(identity&&session.start?.familyMatch&&session.familyEnd)saveFamilyEntry(app.storage,{identity,match:session.start.familyMatch,end:session.familyEnd,result,seat:session.seat,gameId:entry.id,gameVersion:mod.meta.version,network:true}).catch(e=>toast('개인 전적 저장 실패: '+e.message));};
  session.on('end',recordGuestEnd);
  if(session.result)recordGuestEnd(session.result);
  session.on('rematch-start',async round=>{
    if(done||rematchStarting)return;rematchStarting=true;
    let fresh=null;try{
      cleanup(true);
      fresh=makeNetGuest({link,compat:compatInfo(entry),rematch:true,round});
      await new Promise((resolve,reject)=>{let settled=false;const offs=[];const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);offs.forEach(f=>f());error?reject(error):resolve();};const timer=setTimeout(()=>finish(Error('재대결 시작 정보를 받지 못했어요.')),20000);const check=()=>{if(fresh.start&&fresh.view){if(fresh.seat!==session.seat)finish(Error('재대결 좌석 불일치'));else finish();}};offs.push(fresh.on('start',check),fresh.on('view',check),fresh.on('lost',()=>finish(Error('연결이 끊겼어요.'))),fresh.on('compat',c=>{if(!c.ok)finish(Error(c.message));}));check();});
      await launchGuestGame(app,entry,fresh,link,identity);
    }catch(error){fresh?.close();try{link?.close()}catch{}toast('재대결 시작 실패: '+error.message);app.goHome();}
  });
  loadScope(app, entry.id).catch(() => {});
  app.activeGameCleanup?.();app.activeGameCleanup=cleanup;
  app.view.replaceChildren(root);
  document.body.classList.add('playing');
  if (entry.wide) document.body.classList.add('wide');
  if(entry.immersive)document.body.classList.add('immersive');
  guestMenu=mountArchivePlayMenu({exitBtn});
  ctx.toggleFullscreen=guestMenu.toggleFullscreen;
  applySkins(app, entry.id, gameRoot);
  await applyFonts(app, entry.id, gameRoot);
  if(done||app.activeGameCleanup!==cleanup)return;
  ctx.ui = createUiKit(app, entry.id, gameRoot);
  ctx.numbers = numbers = createNumberKit(app, entry.id);
  await attachThemePilot({app,entry,root:gameRoot,ctx,isCurrent:()=>!done&&app.activeGameCleanup===cleanup});
  if(done||app.activeGameCleanup!==cleanup)return;
  numbers=ctx.numbers;
  ctx.numberMotion = numberMotion = createNumberMotion(numbers, { root:gameRoot, enabled:()=>!app.fast && fxPrefs.motion && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches, speed:()=>fxPrefs.speed });
  ctx.tokens = createTokenHost({app,ctx,root:gameRoot,preferences:()=>({motion:!app.fast&&fxPrefs.motion,quality:fxPrefs.level<2?'low':'normal',speed:1})});
  try { instance = mod.mount(gameRoot, ctx); try{ctx.themePilot?.afterMount()}catch(error){console.warn('Theme V2 background skipped',error)} } catch (error) { done=true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;reconnectCtl?.abort();guestMenu?.dispose();try{session.close('mount-failed')}catch{}try{link?.close()}catch{}disposePresentation(ctx);document.body.classList.remove('playing','wide','immersive');throw error; }
  return instance;
}

function showGuestResult(app, entry, players, result, home,session=null) {
  const controls=rematchControls(session,players);
  const coop = result?.coop || null;
  const rows = (coop ? players.map(p => ({ seat: p.seat, rank: coop.won ? 1 : 2, score: null })) : result && Array.isArray(result.ranking) ? result.ranking : []).slice().sort((a, b) => a.rank - b.rank || a.seat - b.seat);
  const me = rows.find(r => players[r.seat] && players[r.seat].human);
  const m = modal([
    h('div', { class: 'brand', style: 'font-size:34px' }, coop ? (coop.won ? 'Cleared' : 'Defeat') : me && me.rank === 1 ? 'Victory' : me ? `Rank ${me.rank}` : 'Finish', h('small', {}, `${coop ? (coop.won ? '함께 클리어했습니다' : '함께 도전했어요') : me && me.rank === 1 ? '승리했습니다' : me ? `${me.rank}위` : '판이 끝났어요'}${result && result.summary ? ' · ' + result.summary : ''}`)),
    ...rows.map(r => { const p = players[r.seat] || { name: '?' }; return h('div', { class: 'rank-row' + (r.rank === 1 ? ' first' : '') },
      h('div', { class: 'r' }, coop ? '·' : r.rank), p.characterId ? avatar(app, p.characterId, 38) : avatar(app, null, 38, p.human&&!p.profileBadge ? null : p),
      h('div', { class: 'grow' }, p.human ? (p.profileBadge?.name||'나') : p.name), h('div', { style: 'font-family:var(--fd);font-size:18px' }, r.score != null ? `${r.score}` : '')); }),
    h('div', { class: 'muted', style: 'margin-top:10px' }, '기존 통합 기록은 방장 기기에 남고, 지원되는 연결에서는 개인 전적도 저장됩니다.'),
    controls?.caption,
    h('div', { class: 'row', style: 'margin-top:16px' }, controls?.button,h('button', { class: 'btn grow'+(controls?'':' go'), id: 'btnGuestHome', onclick: () => { m.close(); home(); } }, '홈으로', h('small', {}, 'HOME')))
  ]);protectResult(m,controls);
  if (entry.theme && entry.theme.accent) m.el.firstChild.style.borderTop = `5px solid ${entry.theme.accent}`;
  return m;
}
