import {validateFamilyMatch,validateFamilyEnd} from './family-ledger.js';
// 정식 게임 Wi-Fi 대전 — 게임과 무관한 공통 엔진 (화면 없음 → Node 테스트 가능).
// 연결(link)은 core/multiplayer.js의 LanLink 또는 같은 모양(on/send/ready/close)의 시험용 연결.
//
// 역할
//   방장(host) = 아카이브. 게임 상태·rng를 혼자 가진다. 손님이 보낸 "수"를 게임이 검증해서 적용한다.
//   손님(guest) = 다른 아카이브 또는 리본. 그 자리에서 보이는 화면 정보(viewFor)만 받는다.
//
// 메시지 (LanLink.send(kind, payload), 통신 규격 v1에 추가된 종류 — 옛 손님은 모르는 종류라 무시한다)
//   hello   양쪽  호환 정보(core/compat.js compatInfo) — 모양 영구
//   start   방장→  { seat, players:[{seat,name,color,initial,remote,characterId}], options }  손님 자리·앉은 사람
//   view    방장→  { rev, view }        그 손님 자리에서 보이는 상태(게임의 viewFor). rev는 1씩 오른다
//   move    손님→  { rev, move }        손님이 둔 수. 방장 게임이 받아들이지 않으면 reject
//   reject  방장→  { rev }               받지 않은 수 → 손님은 다음 view로 다시 맞춘다
//   note    방장→  { type, data }        말풍선 등 화면용 알림(게임이 정한 type)
//   end     방장→  { result }            판 끝(순위 등) → 손님은 결과 화면
//   bye     양쪽  { reason }             나가기
//
// 게임이 Wi-Fi 대전을 하려면(게임 모듈 규격, docs/AI-GAME-RULES.md 12장):
//   meta.net = { guests: <최대 손님 수> }      표시만 있으면 홈·자리 뽑기에 "Wi-Fi 방 만들기"가 생긴다
//   viewFor(state, seat) → 그 자리에서 보이는 정보만 남긴 상태(남의 손패·덱 순서 등은 가린다). JSON 그대로 보낼 수 있어야 함
//   mount에서 ctx.net이 있으면: 방장은 손님 자리 차례에 봇 대신 ctx.net.onMove로 받은 수를 두고, 상태가 바뀔 때마다 ctx.net.publish(state)
//                              손님은 ctx.net.view로 화면을 그리고, 수는 ctx.net.move(m), 새 화면은 ctx.net.onView
import { checkCompat } from './compat.js';

const MAX_MOVE = 4000;
const clone = x => JSON.parse(JSON.stringify(x));
const okObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function sizeOk(x, max) { try { return JSON.stringify(x).length <= max; } catch { return false; } }

function emitter() {
  const m = new Map();
  return {
    on(k, fn) { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(fn); return () => m.get(k).delete(fn); },
    clear(){m.clear();},
    emit(k, ...a) { for (const fn of [...(m.get(k) || [])]) { try { fn(...a); } catch (e) { console.error(e); } } }
  };
}

// 방장 세션. guests: [{ seat, link }] (손님마다 연결 하나), viewFor: (state, seat) => 보이는 상태
// players: 손님에게 알려 줄 자리 정보(이름·색·머리글자), compat: 내 호환 정보
export function makeNetHost({ guests, viewFor, players, compat, options = null, familyMatch = null, rematch = false, round = 0 }) {
  if (!Array.isArray(guests) || !guests.length || guests.length > 3) throw Error('손님은 1~3명까지예요.');
  if (guests.some(g => !Number.isInteger(g.seat) || g.seat < 0 || !g.link) || new Set(guests.map(g => g.seat)).size !== guests.length || new Set(guests.map(g => g.link)).size !== guests.length) throw Error('손님 좌석 또는 연결이 중복되었어요.');
  if (typeof viewFor !== 'function') throw Error('이 게임은 Wi-Fi 대전을 지원하지 않아요(viewFor 없음)');
  const ev = emitter(), seats = new Map();   // seat → {link, ok, lost, off[]}
  ev.handlers = { move: new Set() };
  let rev = 0, last = null, active = true, ended = null, familyEnd=null;
  const match=validateFamilyMatch(familyMatch),assisted=new Set();
  const readySeats=new Set();let hostReady=false;
  const hello=compat&&rematch?{...compat,rematchVersion:1}:compat;
  const packet=p=>round?{...(p||{}),round}:p;
  const inRound=p=>round?p?.round===round:p?.round==null||p.round===0;
  const status=()=>{const live=[...seats].filter(([,g])=>!g.lost&&g.link.ready);return {round,supported:!!rematch&&live.length>0&&live.every(([,g])=>g.ok&&g.rematch),hostReady,seats:live.map(([seat])=>({seat,ready:readySeats.has(seat)}))};};
  function updateRematch(){if(!active||!ended||!rematch)return;const state=status();for(const g of seats.values())if(g.ok&&!g.lost&&g.rematch)send(g,'rematch-status',state);ev.emit('rematch',state);}
  const pub = (players || []).map(p => ({ seat: p.seat, name: String(p.name || ''), color: p.color || null, initial: p.initial || null, remote: !!p.remote, characterId: p.characterId || null }));
  const original = new Map(pub.map(p=>[p.seat,{...p}]));
  const tokens = new Map(guests.filter(g=>typeof g.resumeToken==='string'&&/^[a-f0-9]{32}$/.test(g.resumeToken)).map(g=>[g.seat,g.resumeToken]));
  const send = (g, kind, payload) => { if (g.link.ready) { try { g.link.send(kind, packet(payload)); return true; } catch (e) { ev.emit('error', e); } } return false; };
  const viewOf = seat => clone(viewFor(clone(last), seat));
  const cleanupLink=g=>{for(const f of g.off){try{f()}catch(e){ev.emit('error',e)}}g.off.length=0;try{g.link.close()}catch(e){ev.emit('error',e)}};
  function push(seat) {
    const g = seats.get(seat); if (!g || !g.ok || g.lost) return;
    if (!g.started) { if (!send(g, 'start', { seat, players: pub, options, ...(match?{familyMatch:match}:{}), ...(tokens.has(seat)?{resumeToken:tokens.get(seat)}:{}) })) return; g.started = true; }
    if(last!==null){try{const v=viewOf(seat);if(!okObj(v))throw Error('Invalid seat view');send(g,'view',{rev,view:v});}catch(e){ev.emit('error',e);}}
    if (ended) {send(g, 'end', { result: ended, ...(familyEnd?{familyEnd}:{}) });if(rematch&&g.rematch)send(g,'rematch-status',status());}
  }
  function attach(seat, link, deferHello=false) {
    const g = { link, ok: !compat, lost: false, started: false, rematch:false, off: [], generation:(seats.get(seat)?.generation||0)+1 };
    seats.set(seat, g);
    g.off.push(link.on('message', m => {
      if (!active || g.lost || seats.get(seat)!==g || !okObj(m)) return;
      const p = m.payload;
      if(!inRound(p))return;
      if (m.kind === 'hello') {
        if (!compat) return;
        const c = checkCompat(compat, p); g.ok = c.ok;g.rematch=p?.rematchVersion===1;
        send(g, 'hello', hello);
        ev.emit('compat', seat, c);
        if (c.ok) push(seat);
        if(ended)updateRematch();
        return;
      }
      if (!g.ok) return;
      if (m.kind === 'sync') { g.started=false; return push(seat); }
      if (m.kind === 'bye') { lose(seat, 'bye'); return; }
      if(m.kind==='rematch-ready'){if(rematch&&ended&&g.rematch&&p?.round===round&&typeof p.ready==='boolean'){if(p.ready)readySeats.add(seat);else readySeats.delete(seat);updateRematch();}return;}
      if (m.kind !== 'move' || !g.started || last===null) return;
      if (!okObj(p) || !Number.isSafeInteger(p.rev) || !okObj(p.move) || !sizeOk(p.move, MAX_MOVE)) { send(g, 'reject', { rev }); return push(seat); }
      if (p.rev !== rev || ended) { send(g, 'reject', { rev }); return push(seat); }
      let accepted = false;
      for (const fn of [...(ev.handlers?.move || [])]) { try { if (fn(seat, clone(p.move)) === true) {accepted=true;break;} } catch (e) { ev.emit('error',e); } }
      if (!accepted) { send(g, 'reject', { rev }); push(seat); }
    }));
    g.off.push(link.on('status', s => {
      if (!active || g.lost || seats.get(seat)!==g) return;
      if (s === 'open') { if (compat) send(g, 'hello', hello); else push(seat); }
      else if (s === 'closed' || s === 'failed' || s === 'disconnected' || s === 'error') lose(seat, s);
    }));
    if (!deferHello && link.ready && compat) send(g, 'hello', hello);
    return g;
  }
  for(const {seat,link} of guests)attach(seat,link);
  function lose(seat, why) {
    const g = seats.get(seat); if (!g || g.lost) return;
    g.lost = true;g.generation++; readySeats.delete(seat);ev.emit('lost', seat, why);cleanupLink(g);updateRematch();
  }
  const api = {
    role: 'host',
    remoteSeats: [...seats.keys()],
    isRemote: seat => { const g = seats.get(seat); return !!g && !g.lost; },   // 끊긴 자리는 더 이상 손님이 아님(게임은 봇으로 이어 가도 됨)
    ownershipVersion: seat => seats.get(seat)?.generation||0,
    isLost: seat => !!seats.get(seat)?.lost,
    connected: seat => { const g = seats.get(seat); return !!g && g.ok && !g.lost && g.link.ready; },
    get rev() { return rev; },
    get ended() { return ended !== null; },
    get familyEnd() { return familyEnd?clone(familyEnd):null; },
    get active() { return active; },
    get round(){return round;},
    get rematchStatus(){return status();},
    setRematchReady(value=true){if(!active||!ended||!status().supported)return false;hostReady=!!value;updateRematch();return true;},
    // Transfer only live, consenting links. Old match listeners and moves become inert before notification.
    commitRematch(){
      if(!active||!ended)return null;
      const s=status();if(!s.supported||!s.hostReady||!s.seats.every(x=>x.ready))return null;
      active=false;const next=[];
      for(const [seat,g] of seats){for(const f of g.off)try{f()}catch{}g.off.length=0;}
      for(const {seat} of s.seats){const g=seats.get(seat);if(send(g,'rematch-start',{round,nextRound:round+1}))next.push({seat,link:g.link});else try{g.link.close()}catch{}}
      last=null;tokens.clear();ev.handlers.move.clear();ev.clear();return next;
    },
    // Only a lost seat with the original private credential may bind a fresh link.
    reattach(seat,link,token) {
      if(!active||ended||!link?.ready||!seats.get(seat)?.lost||!tokens.has(seat)||tokens.get(seat)!==token||[...seats.values()].some(g=>g.link===link))return false;
      const p=pub.find(x=>x.seat===seat),prev=original.get(seat);
      if(!p||!prev)return false;
      const g=attach(seat,link,true);
      Object.assign(p,prev,{remote:true,takeover:false});delete p.originalName;
      // Runtime owner and game metadata must be restored synchronously before a snapshot is sent.
      ev.emit('restored',seat,clone(p));
      for(const other of seats.values())if(other!==g&&other.ok&&!other.lost&&other.started)send(other,'restored',clone(p));
      if(compat)send(g,'hello',hello);else push(seat);
      return true;
    },
    // A restored seat may need current game metadata without invalidating outstanding moves.
    refreshState(state) { if(active&&!ended)last=clone(state); },
    // Caller uses only after the lobby has connected every guest. Covers a drop during module import.
    checkLinks() { if (active) for (const [seat,g] of seats) if (!g.link.ready) lose(seat,'closed'); },
    // Public identity update, separate from game snapshots/revisions (simultaneous drafts stay intact).
    takeover(info) {
      if (!active || ended || !okObj(info) || !seats.get(info.seat)?.lost) return false;
      const p=pub.find(x=>x.seat===info.seat); if (!p || p.takeover) return false;
      assisted.add(info.seat);
      Object.assign(p,{name:String(info.name||'대타 AI').slice(0,40),characterId:typeof info.characterId==='string'?info.characterId:null,color:info.color||null,initial:info.initial||'AI',remote:false,takeover:true,originalName:String(info.originalName||p.name).slice(0,12)});
      for(const g of seats.values())if(g.ok&&!g.lost&&g.started)send(g,'takeover',clone(p));
      return true;
    },
    // 상태가 바뀔 때마다(수를 적용한 직후) 부른다 → 손님마다 자기 자리 화면을 보낸다
    publish(state) { if (!active||ended) return; last = clone(state); rev++; for (const seat of seats.keys()) push(seat); },
    // 손님이 둔 수: fn(seat, move) → 받아들이면 true(게임이 직접 적용하고 publish), 아니면 false(손님에게 reject)
    onMove(fn) { ev.handlers.move.add(fn); return () => ev.handlers.move.delete(fn); },
    note(type, data) { if(!active||ended)return;for (const g of seats.values()) if (g.ok && !g.lost && g.started) send(g, 'note', { type: String(type), data: data ?? null }); },
    end(result) { if(!active||ended||!okObj(result))return;ended=clone(result);if(match)familyEnd={id:match.id,at:new Date().toISOString(),assistedSeats:[...assisted]};for(const seat of seats.keys())push(seat);updateRematch(); },
    on: ev.on,                                   // 'lost'(seat, why) · 'compat'(seat, check) · 'error'(e)
    close(reason = 'leave') { if (!active) return; active = false; for (const g of seats.values()) { send(g, 'bye', { reason });cleanupLink(g); }last=null;tokens.clear();ev.handlers.move.clear();ev.clear(); }
  };
  return api;
}

// 손님 세션. link 하나. 화면 정보가 오면 onView. move(m)로 수를 보낸다.
export function makeNetGuest({ link, compat, rematch = false, round = 0 }) {
  const ev = emitter();
  let rev = -1, view = null, start = null, active = true, ok = !compat, peer = null, result = null, familyEnd=null, lost = false, answered = false, peerRematch=false, rematchState=null, transitioning=false;
  const hello=compat&&rematch?{...compat,rematchVersion:1}:compat;
  const inRound=p=>round?p?.round===round:p?.round==null||p.round===0;
  const packet=p=>round?{...(p||{}),round}:p;
  const send = (kind, payload) => { if (!link.ready) return false; try { link.send(kind, packet(payload)); return true; } catch (e) { ev.emit('error', e); return false; } };
  const off = [
    link.on('message', m => {
      if (!active||lost||!okObj(m)) return;
      const p = m.payload;
      if(!inRound(p))return;
      if (m.kind === 'hello') {
        if (!compat) return;
        peer = checkCompat(compat, p); ok = peer.ok;peerRematch=!!rematch&&p?.rematchVersion===1; ev.emit('compat', peer);
        // 방장 화면이 늦게 열려 내 첫 인사를 놓쳤을 수 있다 → 방장 인사를 처음 들으면 한 번 더 인사(방장은 답만 하므로 주고받기가 끝없이 돌지 않음)
        if (!answered) { answered = true; send('hello', hello); }
        if (ok) send('sync', null);
        return;
      }
      if (!ok) return;
      if (m.kind === 'start' && okObj(p) && Number.isInteger(p.seat) && Array.isArray(p.players)) { if (!start) { start = clone(p); ev.emit('start', clone(start)); } }
      else if (m.kind === 'view' && !result && okObj(p) && Number.isSafeInteger(p.rev) && p.rev >= rev && p.view != null) { rev = p.rev; view = p.view; ev.emit('view', clone(view), rev); }
      else if (m.kind === 'takeover' && start && !lost && okObj(p) && Number.isInteger(p.seat) && p.seat!==start.seat && p.remote===false && p.takeover===true && typeof p.name==='string') {
        const old=start.players.find(x=>x.seat===p.seat);
        if(old?.remote && !old.takeover){
          Object.assign(old,{name:p.name.slice(0,40),characterId:typeof p.characterId==='string'?p.characterId:null,color:p.color||null,initial:p.initial||'AI',remote:false,takeover:true,originalName:String(p.originalName||old.name).slice(0,12)});
          ev.emit('takeover',clone(old));
        }
      }
      else if (m.kind === 'restored' && start && !lost && okObj(p) && Number.isInteger(p.seat) && p.seat!==start.seat && p.remote===true && typeof p.name==='string') {
        const old=start.players.find(x=>x.seat===p.seat);
        if(old?.takeover){
          Object.assign(old,{name:p.name.slice(0,12),characterId:null,color:p.color||null,initial:p.initial||'손',remote:true,takeover:false});delete old.originalName;
          ev.emit('restored',clone(old));
        }
      }
      else if (m.kind === 'reject') ev.emit('reject');
      else if (m.kind === 'note' && !result && okObj(p) && typeof p.type === 'string') ev.emit('note', p.type, p.data);
      else if (m.kind === 'end' && okObj(p) && okObj(p.result)) { if (!result) { result = clone(p.result);familyEnd=validateFamilyEnd(p.familyEnd,validateFamilyMatch(start?.familyMatch)); ev.emit('end', clone(result)); } }
      else if(m.kind==='rematch-status'&&peerRematch&&result&&okObj(p)&&p.round===round&&Array.isArray(p.seats)&&typeof p.supported==='boolean'){rematchState=clone(p);ev.emit('rematch',clone(rematchState));}
      else if(m.kind==='rematch-start'&&peerRematch&&result&&!transitioning&&p?.round===round&&p.nextRound===round+1&&rematchState?.seats.some(x=>x.seat===start?.seat&&x.ready)){transitioning=true;ev.emit('rematch-start',p.nextRound);}
      else if (m.kind === 'bye') { if (!lost) { lost = true; ev.emit('lost', 'bye'); } }
    }),
    link.on('status', s => {
      if (!active||lost) return;
      if (s === 'open') { if (compat) send('hello', hello); else send('sync', null); }
      else if ((s === 'closed' || s === 'failed' || s === 'disconnected' || s === 'error') && !lost) { lost = true; ev.emit('lost', s); }
    })
  ];
  if (link.ready) { if (compat) send('hello', hello); else send('sync', null); }
  return {
    role: 'guest',
    get seat() { return start ? start.seat : null; },
    get start() { return start ? clone(start) : null; },
    get result() { return result?clone(result):null; },
    get familyEnd() { return familyEnd?clone(familyEnd):null; },
    get view() { return view == null ? null : clone(view); },
    get rev() { return rev; },
    get compat() { return peer; },
    get lost() { return lost; },
    get round(){return round;},
    get rematchSupported(){return peerRematch;},
    get rematchStatus(){return rematchState?clone(rematchState):null;},
    setRematchReady(value=true){return !!(active&&!lost&&result&&!transitioning&&peerRematch&&rematchState?.supported&&send('rematch-ready',{round,ready:!!value}));},
    detach(){if(!active||!transitioning)return false;active=false;for(const f of off)try{f()}catch{}ev.clear();return true;},
    move(m) { if (!active || !ok || lost || rev < 0 || result || !okObj(m) || !sizeOk(m, MAX_MOVE)) return false; return send('move', { rev, move: m }); },
    sync() { return active&&!lost&&ok?send('sync', null):false; },
    on: ev.on,                                   // 'start' · 'view'(view, rev) · 'reject' · 'note'(type, data) · 'end'(result) · 'lost'(why) · 'compat'(check)
    close(reason = 'leave') { if (!active) return; active = false;if(!lost)send('bye',{reason});for(const f of off){try{f()}catch(e){ev.emit('error',e)}}ev.clear(); }
  };
}

// 시험·같은 기기 연습용: 메모리 안에서 서로 이어진 연결 두 개(LanLink와 같은 모양).
export function memoryLinkPair({ async = true } = {}) {
  const mk = () => { const l = new Map(); return { l, on(k, f) { if (!l.has(k)) l.set(k, new Set()); l.get(k).add(f); return () => l.get(k).delete(f); }, emit(k, v) { for (const f of [...(l.get(k) || [])]) f(v); } }; };
  const A = mk(), B = mk();
  let open = true;
  const wire = (me, other) => ({
    on: me.on,
    get ready() { return open; },
    send(kind, payload) {
      if (!open) throw Error('상대와 연결되지 않았습니다.');
      const s = JSON.stringify({ v: 1, kind, payload });
      const go = () => { if (open) other.emit('message', JSON.parse(s)); };
      async ? queueMicrotask(go) : go();
    },
    close() { if (!open) return; open = false; me.emit('status', 'closed'); other.emit('status', 'closed'); }
  });
  return [wire(A, B), wire(B, A)];
}
