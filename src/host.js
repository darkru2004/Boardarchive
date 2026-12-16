import {attachLiveBackground} from './live-background.js';
import {prepareCharacterFrames} from '../core/character-framing.js';
import {diceSpeedFor} from '../core/presentation-options.js';
import {newFamilyMatch,saveFamilyEntry} from '../core/family-ledger.js';
import {activeBadge,profileBadge,localFamilyIdentity} from '../core/family-profile.js';
// 게임 실행기: 게임 모듈을 불러와 ctx를 만들어 주고, 끝나면 기록 저장·업적 판정·결과 화면을 처리한다.
import { makeRng } from '../core/rng.js';
import { artList, artSlots } from './art.js';
import { commonStandingArt, createStandingAvatars } from '../core/character-standing.js';
import { loadText, textFor } from '../core/assets.js';
import { compatInfo, compatOf, canResume } from '../core/compat.js';
import { applyFonts } from './fontkit.js';
import { applySkins } from './skin.js';
import { createUiKit } from './ui-kit.js';
import { attachThemePilot } from './theme-host.js';
import { prepareMasterTrial } from './theme-master-bridge.js';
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
import {checkSeasonGame,humanFixture,leagueSeats,normalizeResult,SL_GAMES} from '../core/super-league.js';
import { campaignKey, saveCampaign, loadCampaign, deleteCampaign } from '../core/storage.js';

// 이어하기(자동 저장) 슬롯 이름. meta.autosave가 있는 게임만 쓴다. 판이 끝나면 지운다.
export const AUTO_SLOT = 'auto';
// Presentation lifetimes are separate from the rule engine and network session.
function disposePresentation(ctx){for(const item of [ctx?.liveBackground,ctx?.standingAvatars,ctx?.dialogue,ctx?.tokens,ctx?.layout,ctx?.fx,ctx?.numberMotion,ctx?.numbers,ctx?.ui,ctx?.themeV3]){try{item?.dispose?.();}catch(error){console.warn('Presentation cleanup failed',error);}}}

// One shared presentation intake for solo, host and guest. The legacy base kit
// remains the compatibility API for game-owned controls, installed skins and OFF.
async function attachGamePresentation({app,entry,root,ctx,isCurrent,allowSpecial=true}){
  const motionOptions={enabled:()=>!app.fast&&fxPrefs.motion&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,speed:()=>fxPrefs.speed};
  const master=await prepareMasterTrial({app,entry,root,network:!!ctx.net});
  if(!isCurrent())return false;
  const special=allowSpecial&&await attachFlip7V3Pilot({app,entry,root,ctx,isCurrent,motionOptions,master});
  if(!isCurrent())return false;
  if(!special){
    applySkins(app,entry.id,root);
    await applyFonts(app,entry.id,root);
    if(!isCurrent())return false;
    ctx.ui=createUiKit(app,entry.id,root);
    ctx.numbers=createNumberKit(app,entry.id);
    await attachThemePilot({app,entry,root,ctx,isCurrent,master});
    if(!isCurrent())return false;
    ctx.numberMotion=createNumberMotion(ctx.numbers,{root,...motionOptions});
  }
  ctx.fx?.useNumberMotion?.(special?special.numbers:ctx.numberMotion);
  return true;
}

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
function trackedAvatar(app,players,seat,size,standing=null){
  const p=players[seat];
  const node=p?.human?avatar(app,null,size,p.profileBadge||p.avatarCharacterId?p:null):p?.characterId?avatar(app,p.characterId,size):avatar(app,null,size,p);
  node.dataset.baSeat=String(seat);node.dataset.baSize=String(size??44);node.dataset.baTakeover=p?.takeover?'1':'0';if(p?.takeover){node.title=p.name+' · 대타 AI';node.setAttribute('aria-label',node.title);}
  return standing?standing.paint(node,seat):node;
}
function refreshPortraits(app,players,root,seat,standing=null){
  for(const node of root.querySelectorAll('[data-ba-seat="'+seat+'"]')){
    const size=node.dataset.baSize==='css'?'css':Number(node.dataset.baSize)||44;
    const fresh=trackedAvatar(app,players,seat,size,standing);
    node.style.setProperty('--c',fresh.style.getPropertyValue('--c'));node.style.backgroundImage=fresh.style.backgroundImage;
    node.textContent=fresh.textContent;
    node.classList.toggle('ba-profile-standing',fresh.classList.contains('ba-profile-standing'));
    node.classList.toggle('ba-framed-portrait',fresh.classList.contains('ba-framed-portrait'));
    if(fresh.dataset.baPortrait)node.dataset.baPortrait=fresh.dataset.baPortrait;else delete node.dataset.baPortrait;
    if(fresh.dataset.baStanding||node.dataset.baStanding){for(const prop of ['backgroundSize','backgroundPosition','backgroundRepeat'])node.style[prop]=fresh.style[prop];if(fresh.dataset.baStanding){node.dataset.baStanding='1';node.dataset.standingMood=fresh.dataset.standingMood;}else{delete node.dataset.baStanding;delete node.dataset.standingMood;}}
    for(const key of ['title','aria-label']){if(fresh.hasAttribute(key))node.setAttribute(key,fresh.getAttribute(key));else if(node.dataset.baTakeover==='1')node.removeAttribute(key)}
    node.dataset.baTakeover=players[seat]?.takeover?'1':'0';
  }
}
export const hasRemote = seats => Array.isArray(seats) && seats.some(s => s.remote);
// 게임 모듈이 멀티플레이을 지원하는지(meta.net + viewFor)
export const netReady = mod => !!(mod && mod.meta && mod.meta.net && typeof mod.viewFor === 'function');

// net: Wi-Fi 방장일 때 { guests:[{seat, link}] } (src/netroom.js가 연결해서 넘긴다)
export async function launchGame(app, entry, seats, difficulty = null, resume = null, net = null, cup = null, superMatch = null) {
  if(superMatch){
    if(cup||net||resume||difficulty!==null)throw Error('슈퍼리그 전용 실행 조건 불일치');
    checkSeasonGame(superMatch.season,entry);
    const m=humanFixture(superMatch.season);
    if(!m||m.id!==superMatch.match.id||JSON.stringify(seats)!==JSON.stringify(leagueSeats(m)))throw Error('슈퍼리그 대진 불일치');
  }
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
  const players = buildPlayers(seats, superMatch?superMatch.season.roster:app.characters, entry.id).map(p => {
    const badge=profileBadge(seats.find(s=>s.seat===p.seat)?.profileBadge)||(p.human?activeBadge(app.familyProfiles):null);
    if(badge&&(p.human||p.remote))return {...p,...badge,profileBadge:badge};
    const c = p.human ? { color: '#2a7de1', initial: '나' } : p.remote ? { color: REMOTE_COLOR, initial: String(p.name || '손').slice(0, 1) } : app.lookup(p.characterId);
    return { ...p, color: c.color, initial: c.initial };
  });
  // Wi-Fi 방장 세션: 손님에게는 그 자리에서 보이는 것만(viewFor) 보낸다. 방장 자신은 손님 화면에 '방장'으로 보인다.
  const diceSpeed=diceSpeedFor(app.presentationPrefs);
  const reconnectGuests=net?net.guests.map(g=>({...g,resumeToken:reconnectSecret()})):[];
  const netHost = net ? makeNetHost({ guests: reconnectGuests, viewFor: (st, seat) => mod.viewFor(st, seat), compat: compatInfo(entry),familyMatch,options:{diceSpeed},
    players: players.map(p => ({ seat: p.seat, name: p.human&&!p.profileBadge ? '방장' : p.name, color: p.human&&!p.profileBadge ? REMOTE_COLOR : p.color, initial: p.human&&!p.profileBadge ? '방' : p.initial, remote: p.human || !!p.remote, characterId: p.characterId })) }) : null;
  const root = h('div', {});
  const gameRoot = h('div', {});
  const standing=createStandingAvatars({players,commonArt:id=>commonStandingArt(app.portraits,id),refresh:seat=>refreshPortraits(app,players,gameRoot,seat,standing)});
  let instance = null, finished = false, leaving=false, confirmExit = false, layoutMenuMount=null, playMenu=null;
  const replacements=netHost?createTakeoverManager({players,seats,characters:app.characters,gameId:entry.id,rng:makeRng()}):null;
  const reconnectJobs=new Map(),reconnectSeen=new Map();
  const onlineRoom=net?.onlineRoom||null;let onlineOff=()=>{},onlineStatusOff=()=>{};
  const stopReconnect=()=>{for(const ctl of reconnectJobs.values())ctl.abort();reconnectJobs.clear();onlineOff();onlineStatusOff();};
  if(netHost){
    netHost.on('lost',seat=>{
      if(finished||netHost.ended)return;
      const info=replacements.take(seat);if(!info)return;
      netHost.takeover(info);
      standing.reset(seat);
      toast(info.originalName+' 연결 끊김 · '+info.name+' 대타 참전');
      const guest=reconnectGuests.find(g=>g.seat===seat);if(!guest||onlineRoom||reconnectJobs.has(seat))return;
      const ctl=new AbortController();reconnectJobs.set(seat,ctl);
      if(!reconnectSeen.has(seat))reconnectSeen.set(seat,new Set());
      hostReconnect({entry,token:guest.resumeToken,signal:ctl.signal,seen:reconnectSeen.get(seat),onLink:(link,token)=>{if(finished||!netHost.reattach(seat,link,token))return false;if(reconnectJobs.get(seat)===ctl)reconnectJobs.delete(seat);return true;}}).catch(()=>{}).finally(()=>{if(reconnectJobs.get(seat)===ctl)reconnectJobs.delete(seat);});
    });
    netHost.on('restored',seat=>{replacements.restore(seat);standing.reset(seat);toast(players[seat].name+' 재접속 · 조작권 반환');});
    if(onlineRoom){
      const tryRestore=(slot,link)=>{const g=reconnectGuests.find(x=>x.slot===slot);if(g&&!finished&&netHost.isLost(g.seat))netHost.reattach(g.seat,link,g.resumeToken);};
      onlineOff=onlineRoom.on('peer',tryRestore);
      onlineStatusOff=onlineRoom.on('status',()=>{if(!finished)toast('방장 서버 연결 종료 · 온라인 재접속 불가');});
      netHost.checkLinks();for(const g of reconnectGuests){const current=onlineRoom.getPeer(g.slot);if(current?.ready&&current!==g.link)tryRestore(g.slot,current);}
    }else netHost.checkLinks();
  }
  const auto = !!mod.meta.autosave && !netHost && (!superMatch||SL_GAMES[entry.id].resume);   // Wi-Fi 판은 이어하기 저장 안 함(손님이 다시 없을 수 있음)
  const exitBtn = h('button', { class: 'btn small', onclick: () => {
    if (!confirmExit) { confirmExit = true; exitBtn.textContent = auto ? '정말 나갈까요? (이어하기 가능)' : '정말 나갈까요? (기록 안 남음)'; setTimeout(() => { confirmExit = false; exitBtn.textContent = '나가기'; }, 3000); return; }
    leave();
  } }, '나가기');
  const bgmBtn = h('button', { class: 'btn small', id: 'barBgm', hidden: true, onclick: () => { bgmBtn.textContent = bgm.toggle() ? '♪ 켜짐' : '♪ 꺼짐'; } }, '♪');
  root.append(h('div', { class: 'gamebar' }, h('div', { class: 'brand', style: 'font-size:28px' }, entry.name.replace(/\s*\(.*\)\s*$/, ''), h('small', {}, `${players.length}인 · v${entry.version}${cup?' · 클럽컵 R'+cup.round:''}`)), h('div', { class: 'row', style: 'gap:6px' }, bgmBtn, exitBtn)), gameRoot);

  layoutMenuMount=root.querySelector('.gamebar .row');
  const bgm = makeBgm(app, entry.id);
  loadScope(app, entry.id).catch(() => {});   // 이 게임의 소리 파일을 미리 풀어 둔다(공용은 앱 시작 때 풀어 둠)
  const cleanup = () => { if(leaving)return;leaving=true;finished=true;superMatch?.stop();if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;playMenu?.dispose();stopReconnect();bgm.destroy(); if (netHost) netHost.close(); if(onlineRoom){try{if(onlineRoom.ready)onlineRoom.end();}catch{}onlineRoom.close();} try { if (instance && instance.destroy) instance.destroy(); } finally { disposePresentation(ctx); } document.body.classList.remove('playing'); };
  const leave=async()=>{cleanup();if(superMatch){await superMatch.drain();if(location.hash==='#/records/super-league')return app.render();location.hash='#/records/super-league';return;}return app.goHome()};

  let strings = {}; try { strings = await loadText(app.storage, entry.id); } catch { /* 없으면 대체 문장 */ }
  const dialoguePack = await loadDialoguePack(entry, app.characters.map(c => c.id));
  const dialogue = makeDialogue({ gameId: entry.id, players, lookup: id => app.lookup(id), pack: dialoguePack });
  // League-only seeded RNG and checkpoint. Normal games retain their original runtime.
  const matchRng=superMatch?.rng||makeRng();
  let matchState=superMatch?.resumeState||null,checkpointWarning=false;
  if(superMatch&&auto&&!matchState){
    matchState=mod.newGame({players,options:{},rng:matchRng,mode:'classic'});
    await superMatch.save(matchState,matchRng.snapshot());
  }
  const ctx = {
    gameId: entry.id,
    ...(['uno-expansion','uno-no-mercy','uno-spin'].includes(entry.id)&&entry.unoFamilyOptions?{unoFamilyOptions:JSON.parse(JSON.stringify(entry.unoFamilyOptions))}:{}),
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
    rng: matchRng,
    avatar: (seat, size) => trackedAvatar(app,players,seat,size,standing),
    net: netHost,                             // Wi-Fi 방장일 때만(core/netplay.js makeNetHost). 혼자 하는 판은 null
    standingAvatars:standing,
    standingArt: id => commonStandingArt(app.portraits,id),
    art: group => artList(app, entry.id, group),   // 사용자가 올린 일러스트 주소 배열(없으면 [])
    artAt: group => artSlots(app, entry.id, group),   // 번호 그대로(빈 칸 null): artAt('cards')[n-1] = n번 그림. 100장 넘는 그룹·일부만 넣은 경우용
    text: textFor(strings),                   // 원작 문구(자산 JSON): ctx.text('키', '직접 쓴 요약') — 없으면 요약을 그대로
    say: (seat,key)=>{const line=dialogue.legacy(seat,key);standing.event(seat,key);return line;},
    dialogue: { say: (seat,key,options)=>{const line=dialogue.say(seat,key,options);standing.event(seat,key);return line;}, render: dialogue.render, createDisplay: dialogue.createDisplay, dispose: dialogue.dispose },           // v2: 공개 이벤트 + 대상 + 발언 정책
    // 이어하기: 게임이 수를 둘 때마다 상태를 저장하고(autosave), 다음에 '이어하기'로 열면 resumeState로 돌려준다
    resumeState: superMatch?matchState:(resume && resume.data ? resume.data.state : null),
    autosave: superMatch?(auto?(state=>{if(!finished)superMatch.save(state,matchRng.snapshot()).catch(e=>{if(!checkpointWarning){checkpointWarning=true;toast('슈퍼리그 중간 저장 실패: '+e.message);}});}):null):auto ? (state => { if (!finished) saveCampaign(app.storage, { gameId: entry.id, slot: autoSlot, gameVersion: mod.meta.version, compatVersion, saveSchema: mod.meta.autosave.schema || 1, data: { state, seats, difficulty, ...(cup?{clubCup:cup}:{}) } }).catch(() => {}); }) : null,
    // Legacy game finish hooks call clearAutosave before the result is persisted.
    // Defer that deletion to finish; explicit discard is only for a rejected save.
    clearAutosave: superMatch?(auto?(()=>Promise.resolve()):null):auto ? (({discard = false} = {}) => discard ? deleteCampaign(app.storage, entry.id, autoSlot).catch(() => {}) : Promise.resolve()) : null,
    campaign: {
      load: slot => loadCampaign(app.storage, entry.id, slot),
      save: (slot, data, saveSchema = 1) => saveCampaign(app.storage, { gameId: entry.id, slot, gameVersion: mod.meta.version, compatVersion, saveSchema, data })
    },
    async finish(result) {
      if (finished) return; finished = true;stopReconnect();standing.finish(result);
      if (netHost) netHost.end(result);         // 손님도 결과 화면으로(게임이 먼저 보냈으면 그대로)
      if(superMatch){
        // The league owns its result transaction and does not pollute ordinary records/achievements.
        const complete=async()=>{
          try{
            const safe=normalizeResult(result);
            await superMatch.settle(safe);
            if(leaving)return;
            const rec={mode:'solo',players:seats.map(s=>({...s,...safe.ranking.find(r=>r.seat===s.seat)})),summary:safe.summary,detail:result.detail,superLeague:true};
            bgm.play(rec.players.find(p=>p.human)?.rank===1?'win':'lose').catch(()=>{});
            ctx.layout?.dispose();showResult(app,entry,seats,rec,[],{again:leave,home:leave});
          }catch(e){
            if(leaving)return;
            const retry=modal([h('h3',{},'슈퍼리그 결과 저장 실패'),h('p',{},String(e.message||e)),h('button',{class:'btn go',onclick:()=>{retry.close();void complete();}},'결과 저장 재시도'),h('button',{class:'btn',onclick:()=>{retry.close();leave();}},'리그로 돌아가기')]);
          }
        };
        await complete();return;
      }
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
      showResult(app, entry, seats, rec, fresh, { again: async () => { await leave(); if(cup)location.hash='#/records/club-league';else app.startSetup(entry, seats.length); }, home: leave });
    }
  };
  app.activeGameCleanup?.();app.activeGameCleanup=cleanup;
  app.view.replaceChildren(root);
  document.body.classList.add('playing');
  if (entry.wide) document.body.classList.add('wide');            // games/index.json의 wide:true — 앱 폭 제한(600px)을 풀고 화면 전체를 쓴다
  ctx.immersive = !!entry.immersive;
  if (entry.immersive) document.body.classList.add('immersive');
  playMenu=mountArchivePlayMenu({exitBtn,bgmBtn});
  if(superMatch){const status=h('button',{onclick:()=>superMatch.showStatus()},'슈퍼리그 동시 경기');playMenu.panel.append(status);superMatch.bindStatus(status);}
  ctx.toggleFullscreen=playMenu.toggleFullscreen;
  if(entry.immersive)layoutMenuMount=playMenu.panel;
  if(!await attachGamePresentation({app,entry,root:gameRoot,ctx,isCurrent:()=>!leaving&&app.activeGameCleanup===cleanup,allowSpecial:!cup}))return;
  await prepareCharacterFrames(app.portraits,players.filter(p=>!p.remote).map(p=>p.human?(p.profileBadge?.avatarCharacterId??p.avatarCharacterId):p.characterId));
  if(leaving||app.activeGameCleanup!==cleanup)return;
  ctx.tokens = createTokenHost({app,ctx,root:gameRoot,preferences:()=>({motion:!app.fast&&fxPrefs.motion,quality:fxPrefs.level<2?'low':'normal',speed:1})});
  try { instance = mod.mount(gameRoot, ctx); try{ctx.themePilot?.afterMount()}catch(error){console.warn('Theme V2 background skipped',error)} } catch (error) { leaving=true;finished=true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;playMenu?.dispose();stopReconnect();bgm.destroy();netHost?.close('mount-failed');if(onlineRoom){try{if(onlineRoom.ready)onlineRoom.end()}catch{}onlineRoom.close()}disposePresentation(ctx);document.body.classList.remove('playing','wide','immersive');throw error; }
  if(!leaving&&!finished&&app.activeGameCleanup===cleanup){try{ctx.liveBackground=attachLiveBackground({app,entry,host:gameRoot,menu:playMenu});}catch(error){console.warn('Live background skipped',error)}}
  if(!leaving&&!finished&&app.activeGameCleanup===cleanup){try{ctx.layout=attachArchiveLayout({entry,host:gameRoot,menuMount:layoutMenuMount,network:!!netHost});}catch(error){console.warn('Layout integration skipped',error)}}
  (mod.meta.managesBgm ? bgm.hasAny() : bgm.has()).then(has => { if (has) { bgmBtn.hidden = false; bgmBtn.textContent = bgmPrefs.on ? '♪ 켜짐' : '♪ 꺼짐'; } }).catch(() => {});
  if(!mod.meta.managesBgm) bgm.play('main').catch(() => {});   // 'main' 칸에 파일이 있을 때만 반복 재생
}

// Azul-only result presentation. The existing optional game detail is stored
// unchanged by the record and network layers; all other games keep their UI.
function azulResultLedger(entry,detail,players,localSeat){
  if(entry.id!=='azul'||!Array.isArray(detail?.scoreLedger))return null;
  const line=(label,value)=>h('div',{style:'display:flex;justify-content:space-between;gap:10px;font-size:12px;line-height:1.5;padding:2px 0'},h('span',{},label),h('b',{style:'font-variant-numeric:tabular-nums;white-space:nowrap'},value));
  const localFirst=detail.scoreLedger.map(l=>detail.ledgerVersion===1?{...l,rounds:(l.rounds||[]).map(([round,gain,loss,raw,tiles])=>({round,gain,loss,raw,tiles:tiles.map(([row,color,points])=>({row,color,points}))}))}:l).sort((a,b)=>Number(b.seat===localSeat)-Number(a.seat===localSeat)||a.seat-b.seat);
  return h('section',{style:'margin-top:12px;padding:10px;border:0;border-radius:10px;background:#80808012'},
    h('b',{style:'font-size:14px'},'최종 점수 구성'),
    ...localFirst.map(l=>{
      const p=players.find(x=>x.seat===l.seat),v=l.bonus||{},own=l.seat===localSeat;
      const label=own?'나':(p?.name||'상대 '+(l.seat+1));
      return h('details',{open:own,style:'padding:8px 0;border-bottom:1px solid #8883'},
        h('summary',{style:'cursor:pointer;font-weight:800;font-size:13px;line-height:1.5'},label+' · '+l.score+'점'),
        l.complete?line('벽면 배치 누적 득점','+'+l.gain):line('보너스 전 순득점',l.net+'점'),
        l.complete?line('실제 바닥 감점','−'+l.loss):null,
        l.complete&&l.raw!==l.loss?h('small',{style:'font-size:10px;opacity:.8'},'원래 감점 −'+l.raw+'점 (0점 하한 반영)'):null,
        line('가로 '+v.rows+'줄 × 2','+'+v.rows*2),
        line('세로 '+v.cols+'줄 × 7','+'+v.cols*7),
        line('같은 색 '+v.colors+'종 × 10','+'+v.colors*10),
        line('종료 보너스 합계','+'+v.applied),
        h('div',{style:'margin-top:4px;padding:4px 6px;background:#80808015;border-radius:5px'},line('최종 합계',l.score+'점')),
        l.complete&&l.rounds?.length?h('details',{style:'margin-top:5px'},h('summary',{style:'cursor:pointer;font-size:12px'},'라운드별 득점 내역'),...l.rounds.map(g=>h('div',{style:'padding:4px 0'},line('R'+g.round+' · 벽면 +'+g.gain+' / 바닥 −'+g.loss,(g.gain-g.loss>=0?'+':'')+(g.gain-g.loss)+'점'),...g.tiles.map(t=>line('  '+(t.row+1)+'행 · '+(['파랑','노랑','빨강','검정','흰색'][t.color]||'타일'),'+'+t.points))))):null,
        l.omittedRounds?h('small',{},'저장 용량 제한으로 초기 '+l.omittedRounds+'개 라운드 상세만 생략했습니다. 누적 득점·감점·보너스는 모두 포함됩니다.'):null,
        !l.complete?h('small',{},'일부 이전 득점 기록이 없어 순득점만 표시합니다.'):null);
    }));
}
function showResult(app, entry, seats, rec, fresh, { again, home }) {
  const sorted = rec.players.slice().sort((a, b) => a.rank - b.rank || a.seat - b.seat);
  const me = rec.players.find(p => p.human);
  const badgeOf=p=>profileBadge(seats.find(s=>s.seat===p.seat)?.profileBadge);
  const coop = rec.mode === 'coop', won = rec.outcome === 'win';
  const body = [
    coop
      ? h('div', { class: 'brand', style: 'font-size:34px' }, won ? 'Cleared' : 'Defeat', h('small', {}, `${won ? '함께 클리어했습니다' : '이번엔 쓰러졌어요'}${rec.score != null ? ` · ${rec.score}점` : ''}${rec.summary ? ` · ${rec.summary}` : ''}`))
      : h('div', { class: 'brand', style: 'font-size:34px' }, me.rank === 1 ? 'Victory' : `Rank ${me.rank}`, h('small', {}, me.rank === 1 ? '승리했습니다' : `${me.rank}위로 마무리 · ${rec.summary}`)),
    ...sorted.map(p => h('div', { class: 'rank-row' + (coop ? (won ? ' first' : '') : p.rank === 1 ? ' first' : '') },
      h('div', { class: 'r' }, coop ? '·' : p.rank), p.remote ? (p.substituteId?avatar(app,p.substituteId,38):avatar(app, null, 38, badgeOf(p)||{ color: REMOTE_COLOR, initial: String(p.name || '손').slice(0, 1) })) : avatar(app, p.characterId, 38, badgeOf(p)),
      h('div', { class: 'grow' }, p.human ? (badgeOf(p)?.name||'나') : p.remote ? `${p.name || '손님'} (참가자)${p.substituteName?' → '+p.substituteName+' 대타':''}` : app.lookup(p.characterId).name),
      h('div', { style: 'font-family:var(--fd);font-size:18px' }, !coop && p.score != null ? `${p.score}` : ''))),
    azulResultLedger(entry,rec.detail,seats,me?.seat),
    rec.clubCup ? h('div',{class:'paper',style:'margin-top:12px'},'클럽컵 '+rec.clubCup.season+' · '+rec.clubCup.round+'라운드 기록 저장') : null,
    fresh.length ? h('div', { class: 'paper taped', style: 'margin-top:16px;--r:-1deg;background:#efece4' }, '업적 달성 · ' + fresh.map(a => app.achievementDefs.find(d => d.id === a.id).name).join(', ')) : null,
    h('div', { class: 'row', style: 'margin-top:16px' },
      h('button', { class: 'btn go grow', onclick: () => { m.close(); again(); } }, rec.superLeague?'슈퍼리그로':rec.clubCup?'컵 대회로':'한 판 더', h('small', {}, rec.superLeague?'SUPER LEAGUE':rec.clubCup?'CLUB CUP':'AGAIN')),
      h('button', { class: 'btn grow', onclick: () => { m.close(); home(); } }, rec.superLeague?'리그 현황':'홈으로', h('small', {}, rec.superLeague?'LEAGUE':'HOME')))
  ];
  const m = modal(body);
  if (entry.theme && entry.theme.accent) m.el.firstChild.style.borderTop = `5px solid ${entry.theme.accent}`;
  toast('기록이 저장되었습니다');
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
  const standing=createStandingAvatars({players,commonArt:id=>commonStandingArt(app.portraits,id),refresh:seat=>refreshPortraits(app,players,gameRoot,seat,standing)});
  let instance = null, done = false, confirmExit = false, reconnectCtl=null, guestMenu=null;
  const cleanup = () => { if(done)return;done = true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;reconnectCtl?.abort();guestMenu?.dispose(); try { session.close(); } catch {} try { link && link.close(); } catch {} try { if (instance && instance.destroy) instance.destroy(); } finally { disposePresentation(ctx); } document.body.classList.remove('playing'); };
  const leave=()=>{cleanup();return app.goHome()};
  const exitBtn = h('button', { class: 'btn small', onclick: () => {
    if (!confirmExit) { confirmExit = true; exitBtn.textContent = '정말 나갈까요?'; setTimeout(() => { confirmExit = false; exitBtn.textContent = '나가기'; }, 3000); return; }
    leave();
  } }, '나가기');
  root.append(h('div', { class: 'gamebar' }, h('div', { class: 'brand', style: 'font-size:28px' }, entry.name.replace(/\s*\(.*\)\s*$/, ''), h('small', {}, `${players.length}인 · ${link?.transport==='online'?'온라인':'로컬'} 참가자`)), h('div', { class: 'row', style: 'gap:6px' }, exitBtn)), gameRoot);
  const ctx = guestCtx({
    session, entry, players, fast: app.fast,dialogueSpeed:fxPrefs.dialogueSpeed,
    fx: makeFx({ fast: app.fast, game: entry.id }),
    avatar: (seat, size) => trackedAvatar(app,players,seat,size,standing),
    standingArt: id => commonStandingArt(app.portraits,id),
    art: group => artList(app, entry.id, group),
    artAt: group => artSlots(app, entry.id, group),
    onFinish: result => {if(!done){standing.finish(result);showGuestResult(app, entry, players, result, leave)}}
  });
  ctx.standingAvatars=standing;
  ctx.standingArt=id=>commonStandingArt(app.portraits,id);
  ctx.immersive = !!entry.immersive;
  session.on('takeover',info=>{if(done)return;applyGuestTakeover(players,info);standing.reset(info.seat);toast((info.originalName||'손님')+' 연결 끊김 · '+info.name+' 대타 참전');});
  session.on('restored',info=>{if(done)return;applyGuestRestore(players,info);standing.reset(info.seat);toast(info.name+' 재접속 · 조작권 반환');});
  const reconnectBtn=h('button',{class:'btn go',hidden:true,style:'position:fixed;z-index:10000;top:8px;left:50%;transform:translateX(-50%);max-width:90vw;'},'재접속');
  root.append(reconnectBtn);
  reconnectBtn.onclick=async()=>{
    if(done||reconnectCtl||!session.start?.resumeToken)return;
    const ctl=new AbortController();reconnectCtl=ctl;reconnectBtn.disabled=true;let fresh=null,newLink=null;
    try{
      const joined=link?.transport==='online'?{link:await link.resume(ctl.signal),compat:compatInfo(entry)}:await joinReconnect({entry,token:session.start.resumeToken,signal:ctl.signal,onStatus:t=>{reconnectBtn.textContent=t;}});
      newLink=joined.link;fresh=makeNetGuest({link:newLink,compat:joined.compat});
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
  const recordGuestEnd=result=>{standing.finish(result);ctx._ended=true;reconnectBtn.hidden=true;reconnectCtl?.abort();if(identity&&session.start?.familyMatch&&session.familyEnd)saveFamilyEntry(app.storage,{identity,match:session.start.familyMatch,end:session.familyEnd,result,seat:session.seat,gameId:entry.id,gameVersion:mod.meta.version,network:true}).catch(e=>toast('개인 전적 저장 실패: '+e.message));};
  session.on('end',recordGuestEnd);
  if(session.result)recordGuestEnd(session.result);
  loadScope(app, entry.id).catch(() => {});
  app.activeGameCleanup?.();app.activeGameCleanup=cleanup;
  app.view.replaceChildren(root);
  document.body.classList.add('playing');
  if (entry.wide) document.body.classList.add('wide');
  if(entry.immersive)document.body.classList.add('immersive');
  guestMenu=mountArchivePlayMenu({exitBtn});
  ctx.toggleFullscreen=guestMenu.toggleFullscreen;
  if(!await attachGamePresentation({app,entry,root:gameRoot,ctx,isCurrent:()=>!done&&app.activeGameCleanup===cleanup}))return;
  await prepareCharacterFrames(app.portraits,players.filter(p=>!p.remote).map(p=>p.human?(p.profileBadge?.avatarCharacterId??p.avatarCharacterId):p.characterId));
  if(done||app.activeGameCleanup!==cleanup)return;
  ctx.tokens = createTokenHost({app,ctx,root:gameRoot,preferences:()=>({motion:!app.fast&&fxPrefs.motion,quality:fxPrefs.level<2?'low':'normal',speed:1})});
  try { instance = mod.mount(gameRoot, ctx); try{ctx.themePilot?.afterMount()}catch(error){console.warn('Theme V2 background skipped',error)} } catch (error) { done=true;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;reconnectCtl?.abort();guestMenu?.dispose();try{session.close('mount-failed')}catch{}try{link?.close()}catch{}disposePresentation(ctx);document.body.classList.remove('playing','wide','immersive');throw error; }
  if(!done&&app.activeGameCleanup===cleanup){try{ctx.liveBackground=attachLiveBackground({app,entry,host:gameRoot,menu:guestMenu});}catch(error){console.warn('Live background skipped',error)}}
  return instance;
}

function showGuestResult(app, entry, players, result, home) {
  const coop = result?.coop || null;
  const rows = (coop ? players.map(p => ({ seat: p.seat, rank: coop.won ? 1 : 2, score: null })) : result && Array.isArray(result.ranking) ? result.ranking : []).slice().sort((a, b) => a.rank - b.rank || a.seat - b.seat);
  const me = rows.find(r => players[r.seat] && players[r.seat].human);
  const m = modal([
    h('div', { class: 'brand', style: 'font-size:34px' }, coop ? (coop.won ? 'Cleared' : 'Defeat') : me && me.rank === 1 ? 'Victory' : me ? `Rank ${me.rank}` : 'Finish', h('small', {}, `${coop ? (coop.won ? '함께 클리어했습니다' : '함께 도전했어요') : me && me.rank === 1 ? '승리했습니다' : me ? `${me.rank}위` : '판이 끝났어요'}${result && result.summary ? ' · ' + result.summary : ''}`)),
    ...rows.map(r => { const p = players[r.seat] || { name: '?' }; return h('div', { class: 'rank-row' + (r.rank === 1 ? ' first' : '') },
      h('div', { class: 'r' }, coop ? '·' : r.rank), p.characterId ? avatar(app, p.characterId, 38) : avatar(app, null, 38, p.human&&!p.profileBadge ? null : p),
      h('div', { class: 'grow' }, p.human ? (p.profileBadge?.name||'나') : p.name), h('div', { style: 'font-family:var(--fd);font-size:18px' }, r.score != null ? `${r.score}` : '')); }),
    azulResultLedger(entry,result?.detail,players,me?.seat),
    h('div', { class: 'muted', style: 'margin-top:10px' }, '기존 통합 기록은 방장 기기에 남고, 지원되는 연결에서는 개인 전적도 저장됩니다.'),
    h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn go grow', id: 'btnGuestHome', onclick: () => { m.close(); home(); } }, '홈으로', h('small', {}, 'HOME')))
  ]);
  if (entry.theme && entry.theme.accent) m.el.firstChild.style.borderTop = `5px solid ${entry.theme.accent}`;
}
