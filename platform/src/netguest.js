import {diceSpeedFor} from '../../sdk/core/presentation-options.js';
import {profileBadge} from '../../sdk/core/family-profile.js';
// 멀티플레이 손님 쪽 게임 실행 도우미 — 아카이브와 리본이 같이 쓴다(아카이브의 app·저장소·캐릭터 목록 없이도 돈다).
// 손님은 방장이 보낸 화면 정보(ctx.net.view)로 같은 게임 화면(mount)을 그리고, 수는 ctx.net.move로 보낸다.
// 기록·업적·이어하기는 방장 쪽에만 남는다.
import { makeRng } from '../../sdk/core/rng.js';
import { dialogueReadMs } from '../../sdk/core/dialogue.js';
import { compatInfo } from '../../sdk/core/compat.js';

export const GUEST_ME = { color: '#2a7de1', initial: '나' };
export const REMOTE_COLOR = '#e0563a';

// start(방장이 보낸 자리 정보) → 손님 화면의 players. 내 자리는 human, 방장·다른 손님은 remote, 나머지는 봇.
export function guestPlayers(start, localProfile = null) {
  return start.players.map(p => {
    const base = { seat: p.seat, color: p.color || REMOTE_COLOR, initial: p.initial || String(p.name || '?').slice(0, 1), traits: null, rivalSeats: [], allySeats: [] };
    if (p.seat === start.seat) { const badge=profileBadge(localProfile);return { ...base, human: true, remote: false, characterId: null, name: '나', ...GUEST_ME, ...(badge?{...badge,profileBadge:badge}:{}) }; }
    if (p.remote) return { ...base, human: false, remote: true, characterId: null, name: String(p.name || '상대').slice(0, 12) };
    return { ...base, human: false, remote: false, characterId: p.characterId || null, name: String(p.name || '봇').slice(0, 40), ...(p.takeover?{takeover:true,originalName:p.originalName}: {}) };
  });
}

// Mutate existing runtime player so mounted games and cached references see the replacement.
export function applyGuestTakeover(players, info) {
  const p=players.find(x=>x.seat===info?.seat);
  if(!p||p.human||!p.remote||p.takeover||!info.takeover||info.remote!==false)return false;
  Object.assign(p,{remote:false,characterId:info.characterId||null,name:String(info.name||'대타 AI').slice(0,40),color:info.color||'#687d75',initial:info.initial||'AI',takeover:true,originalName:info.originalName||p.name});
  return true;
}

export function applyGuestRestore(players,info){
  const p=players.find(x=>x.seat===info?.seat);
  if(!p||p.human||!p.takeover||info.remote!==true)return false;
  Object.assign(p,{remote:true,takeover:false,characterId:null,name:String(info.name||'손님').slice(0,12),color:info.color||REMOTE_COLOR,initial:info.initial||'손'});delete p.originalName;return true;
}

// 손님 ctx. session: sdk/core/netplay.js makeNetGuest(시작 정보와 첫 화면을 받은 뒤). entry: games/index.json 한 줄.
// 고를 수 있는 것: fx(공용 연출, 없으면 조용한 대역), avatar(seat,size), art(group), artAt(group), fast, onFinish(result).
export function guestCtx({ session, entry, players, fx = null, avatar = null, art = null, artAt = null, fast = false, dialogueSpeed=1, onFinish = () => {}, app = 'boardarchive' }) {
  if (!session || session.role !== 'guest' || !session.start) throw Error('방장 정보를 아직 받지 못했어요');
  let finished = false;
  session.on('takeover', info=>applyGuestTakeover(players,info));
  session.on('restored', info=>applyGuestRestore(players,info));
  return {
    gameId: entry.id,
    diceSpeed:diceSpeedFor(null,session.start),
    compat: compatInfo(entry, app),
    players,
    guest: true,                               // 손님 화면(게임이 필요하면 확인)
    delay: ms => (fast ? 5 : ms),
    readMs: t => dialogueReadMs(t,{fast,speed:dialogueSpeed}),
    theme: entry.theme || null,
    kit: {},
    bgm: null,
    fx,
    rng: makeRng(),                            // 화면 연출용(규칙 진행은 방장 rng)
    avatar: avatar || ((seat) => { const d = document.createElement('div'); const p = players[seat]; d.className = 'av'; d.style.setProperty('--c', p.color); d.textContent = p.initial; return d; }),
    art: art || (() => []),
    artAt: artAt || (() => []),               // 번호 그대로의 그림 칸(빈 칸 null) — 없으면 기본 그래픽
    text: (k, d) => d,
    dialogue: { say: () => null },             // v2 역시 방장의 note('say')만 표시
    say: () => null,                           // 캐릭터 대사는 방장 쪽에서 정해 note('say')로 온다
    resumeState: null, autosave: null, clearAutosave: null, campaign: null,
    net: session,
    finish(result) { if (finished) return; finished = true; onFinish(result); }
  };
}
