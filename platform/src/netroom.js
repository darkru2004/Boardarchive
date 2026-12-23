import {wireFamilyProfile} from '../../sdk/core/family-profile.js';
// 정식 게임 Wi-Fi 방 만들기·참가 (화면 없음). 아카이브와 리본이 같이 쓴다.
//   hostRoom: 방장 — 연결 코드(WebRTC offer)를 만들고 6자리 방 번호로 중계에 올린 뒤, 손님 응답을 기다려 연결한다.
//   joinRoom: 손님 — 방 번호로 방장 첫 인사(어떤 게임인지)와 연결 코드를 받고, 내 앱에 같은 게임·같은 규칙 버전이 있을 때만 응답한다.
// 중계(ntfy)에는 암호화한 연결 정보만 잠깐 지나가고, 게임 내용은 폰끼리 직접(WebRTC) 오간다.
// 시험: win.__BA_RELAY = 가짜 중계 주소.
import { LanLink } from '../../sdk/core/multiplayer.js';
import { createRelay, helloCheck, LINKS } from '../../sdk/src/pkg-link.js';
import { compatInfo, checkCompat } from '../../sdk/core/compat.js';

const LINK = LINKS.ba;
// Slot 1 keeps the original namespace for two-player and older clients.
// Other slots use separate signaling namespaces, never share SDP offers.
export function slotLink(slot = 1) {
  if (!Number.isInteger(slot) || slot < 1 || slot > 3) throw Error('손님 번호는 1~3이에요.');
  if (slot === 1) return LINK;
  return {...LINK, topic: LINK.topic + 's' + slot + '-', key: LINK.key + 's' + slot + ':', salt: LINK.salt + '-s' + slot};
}
export const ROOM_WAIT_MS = 600000;   // 방장은 10분까지 손님을 기다린다
export const JOIN_WAIT_MS = 25000;

export function waitOpen(link, ms = 20000, signal = null) {
  if (signal?.aborted) return Promise.reject(Error('취소했어요.'));
  if (link.ready) return Promise.resolve(link);
  return new Promise((resolve, reject) => {
    const done = (err) => { clearTimeout(to); off(); signal?.removeEventListener('abort', abort); err ? reject(err) : resolve(link); };
    const abort = () => done(Error('취소했어요.'));
    const to = setTimeout(() => done(Error('연결이 열리지 않았어요. 같은 네트워크인지 확인해 주세요.')), ms);
    const off = link.on('status', s => {
      if (link.ready || s === 'open') done();
      else if (s === 'failed' || s === 'closed') done(Error('연결에 실패했어요. 같은 네트워크인지 확인해 주세요.'));
    });
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
  });
}

// 방장. entry: games/index.json 한 줄. onRoom(번호): 번호가 정해지면 바로 불림(화면에 보여 주기).
// 돌려주는 값: { link, room, guestHello }
export async function hostRoom({ win = globalThis, entry, app = 'boardarchive', onRoom = () => {}, onStatus = () => {}, signal = null, Peer, iceServers = [], slot = 1, roomCode = null, relaySpec = null, waitMs = ROOM_WAIT_MS }) {
  if (signal?.aborted) throw Error('취소했어요.');
  const relay = createRelay(win, relaySpec || slotLink(slot)), compat = compatInfo(entry, app);
  const link = new LanLink({ Peer: Peer || win.RTCPeerConnection, iceServers });
  const abort = () => link.close();
  signal && signal.addEventListener('abort', abort);
  try {
    onStatus('방을 준비하고 있어요…');
    const offer = await link.offer();
    if (signal?.aborted) throw Error('취소했어요.');
    const room = roomCode || relay.newRoom();
    await relay.post(room, 'h', JSON.stringify(compat));
    await relay.post(room, 'o', offer);
    onRoom(room); onStatus('상대가 방 번호를 넣기를 기다리는 중…');
    let guestHello = null;
    const answer = await relay.wait(room, 'a', waitMs, signal, { hello: 'g', onHello: t => { helloCheck(compat, t); guestHello = JSON.parse(t); } });
    onStatus('연결하는 중…');
    await link.accept(answer);
    await waitOpen(link, 20000, signal);
    return { link, room, guestHello };
  } catch (e) { link.close(); throw e; }
  finally { signal && signal.removeEventListener('abort', abort); }
}

// 손님. games: 내 앱의 게임 목록(games/index.json). 돌려주는 값: { link, entry, compat, hostHello }
// has(entry): 이 앱이 그 게임 파일을 가졌는지(리본은 받아 둔 게임만). 기본은 목록에 있으면 가짐.
export async function joinRoom({ win = globalThis, room, games, app = 'boardarchive', has = () => true, onStatus = () => {}, signal = null, Peer, iceServers = [], slot = 1, relaySpec = null, profile = null }) {
  if (signal?.aborted) throw Error('취소했어요.');
  const relay = createRelay(win, relaySpec || slotLink(slot));
  room = String(room || '').trim();
  if (!relay.okRoom(room)) throw Error('방 번호는 숫자 6자리예요.');
  onStatus('방을 찾는 중…');
  let hostHello = null, entry = null, compat = null, bad = null;
  const onHello = t => {
    let h = null; try { h = JSON.parse(t); } catch {}
    hostHello = h;
    entry = h && (games || []).find(g => g.id === h.gameId && !g.test && has(g)) || null;
    if (!entry) { bad = Error(`이 앱에서는 아직 할 수 없는 게임의 방이에요${h && h.gameId ? `(${h.gameId})` : ''}. 앱을 업데이트해 주세요.`); compat = { app, gameId: '-', version: '', compatVersion: 0, protocolVersion: 0 }; throw bad; }   // 읽을 수 없는 인사 → 방장에게 '업데이트해 주세요'
    compat = compatInfo(entry, app);
    const c = checkCompat(compat, h);
    if (!c.ok) { bad = Error(c.message); throw bad; }
  };
  let offer;
  try { offer = await relay.wait(room, 'o', JOIN_WAIT_MS, signal, { hello: 'h', onHello }); }
  catch (e) { if (bad && compat) await relay.post(room, 'g', JSON.stringify(compat)).catch(() => {}); throw e; }   // 방장도 이유를 보도록 내 인사만 남긴다
  if (!hostHello) throw Error('방장 앱이 오래된 버전이에요. 방장 앱을 업데이트해 주세요.');
  const link = new LanLink({ Peer: Peer || win.RTCPeerConnection, iceServers });
  const abort = () => link.close();
  signal && signal.addEventListener('abort', abort);
  try {
    onStatus('연결하는 중…');
    const answer = await link.answer(offer);
    if (signal?.aborted) throw Error('취소했어요.');
    const badge=wireFamilyProfile(profile);
    await relay.post(room, 'g', JSON.stringify(badge?{...compat,profile:badge}:compat));
    await relay.post(room, 'a', answer);
    await waitOpen(link, 20000, signal);
    return { link, entry, compat, hostHello };
  } catch (e) { link.close(); throw e; }
  finally { signal && signal.removeEventListener('abort', abort); }
}


// All peers have their own ordered data channel; the host starts only after
// all selected slots are connected. No game state enters the signaling relay.
export async function hostGroup({ win = globalThis, entry, guestCount, onRoom = () => {}, onStatus = () => {}, signal = null, Peer, iceServers = [], connect = hostRoom }) {
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 3) throw Error('손님은 1~3명까지예요.');
  if (signal?.aborted) throw Error('취소했어요.');
  const ctl = new AbortController();
  const abort = () => ctl.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const room = createRelay(win, LINK).newRoom();
  const announced = new Set(), ready = new Map(), monitors = [];
  const statuses = Array(guestCount).fill('준비 중');
  const update = (slot, value) => { statuses[slot - 1] = value; onStatus([...statuses], ready.size); };
  let failure;
  const jobs = Array.from({length: guestCount}, (_, i) => {
    const slot = i + 1;
    return Promise.resolve().then(() => connect({
      win, entry, slot, roomCode: room, signal: ctl.signal, Peer, iceServers,
      onRoom: () => { announced.add(slot); if (announced.size === guestCount && !ctl.signal.aborted) onRoom(room); },
      onStatus: text => update(slot, text)
    })).then(result => {
      if (ctl.signal.aborted || !result.link.ready) { result.link.close(); throw Error('연결이 취소되었어요.'); }
      ready.set(slot, result.link);
      monitors.push(result.link.on('status', s => {
        if (['closed','failed','disconnected','error'].includes(s)) {
          failure = Error('손님 ' + slot + ' 연결이 끊겼어요. 방을 다시 만들어 주세요.');
          ctl.abort();
        }
      }));
      update(slot, '연결 완료');
      return {slot, ...result};
    }).catch(e => { failure ||= e; ctl.abort(); throw e; });
  });
  try {
    const results = await Promise.allSettled(jobs);
    if (failure || ctl.signal.aborted || results.some(x => x.status !== 'fulfilled') || [...ready.values()].some(l => !l.ready)) {
      for (const link of ready.values()) link.close();
      throw failure || Error('연결이 취소되었어요.');
    }
    return { room, guests: results.map(x => x.value) };
  } finally {
    monitors.forEach(off => off());
    signal?.removeEventListener('abort', abort);
  }
}


// Reconnect signaling is separate from six-digit lobby discovery. Each seat
// has a private 128-bit capability, each retry a fresh random attempt namespace.
const REJOIN_ROOM='000000';
const validSecret=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
export function reconnectSecret(win=globalThis){return Array.from(win.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');}
async function privateRelay(win,token,attempt='request'){
  if(!validSecret(token)||(attempt!=='request'&&!validSecret(attempt)))throw Error('재접속 인증 정보가 올바르지 않아요.');
  const data=new TextEncoder().encode('ba-reconnect:'+token+':'+attempt);
  const hash=Array.from(new Uint8Array(await win.crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  return {...LINK,topic:'ba-r1-'+hash.slice(0,32)+'-',key:'ba-r1:'+token+':'+attempt+':',salt:'ba-reconnect-v1'};
}
export async function hostReconnect({win=globalThis,entry,token,signal,onLink,Peer,iceServers=[],seen=new Set(),relayFactory=createRelay,connect=hostRoom}){
  const relay=relayFactory(win,await privateRelay(win,token));
  while(!signal?.aborted){
    let attempt;
    try{attempt=await relay.wait(REJOIN_ROOM,'g',600000,signal,{accept:t=>validSecret(t)&&!seen.has(t)});}
    catch(e){if(signal?.aborted)return;continue;}
    seen.add(attempt);
    let result;
    try{
      result=await connect({win,entry,roomCode:REJOIN_ROOM,relaySpec:await privateRelay(win,token,attempt),signal,waitMs:45000,Peer,iceServers});
      if(signal?.aborted){result.link.close();return;}
      if(onLink(result.link,token))return;
      result.link.close();
    }catch(e){result?.link?.close();if(signal?.aborted)return;}
  }
}
export async function joinReconnect({win=globalThis,entry,token,signal,onStatus=()=>{},Peer,iceServers=[],relayFactory=createRelay,join=joinRoom}){
  const attempt=reconnectSecret(win),relay=relayFactory(win,await privateRelay(win,token));
  if(signal?.aborted)throw Error('취소했어요.');
  onStatus('원래 좌석을 찾는 중…');
  await relay.post(REJOIN_ROOM,'g',attempt);
  return join({win,room:REJOIN_ROOM,games:[entry],relaySpec:await privateRelay(win,token,attempt),signal,onStatus,Peer,iceServers});
}
