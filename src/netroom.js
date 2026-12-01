// 정식 게임 Wi-Fi 방 만들기·참가 (화면 없음). 아카이브와 리본이 같이 쓴다.
//   hostRoom: 방장 — 연결 코드(WebRTC offer)를 만들고 6자리 방 번호로 중계에 올린 뒤, 손님 응답을 기다려 연결한다.
//   joinRoom: 손님 — 방 번호로 방장 첫 인사(어떤 게임인지)와 연결 코드를 받고, 내 앱에 같은 게임·같은 규칙 버전이 있을 때만 응답한다.
// 중계(ntfy)에는 암호화한 연결 정보만 잠깐 지나가고, 게임 내용은 폰끼리 직접(WebRTC) 오간다.
// 시험: win.__BA_RELAY = 가짜 중계 주소.
import { LanLink } from '../core/multiplayer.js';
import { createRelay, helloCheck, LINKS } from './pkg-link.js';
import { compatInfo, checkCompat } from '../core/compat.js';

const LINK = LINKS.ba;
export const ROOM_WAIT_MS = 600000;   // 방장은 10분까지 손님을 기다린다
export const JOIN_WAIT_MS = 25000;

export function waitOpen(link, ms = 20000) {
  if (link.ready) return Promise.resolve(link);
  return new Promise((resolve, reject) => {
    const to = setTimeout(() => { off(); reject(Error('연결이 열리지 않았어요. 두 기기가 같은 Wi-Fi인지 확인해 주세요.')); }, ms);
    const off = link.on('status', s => {
      if (link.ready || s === 'open') { clearTimeout(to); off(); resolve(link); }
      else if (s === 'failed' || s === 'closed') { clearTimeout(to); off(); reject(Error('연결에 실패했어요. 두 기기가 같은 Wi-Fi인지 확인해 주세요.')); }
    });
  });
}

// 방장. entry: games/index.json 한 줄. onRoom(번호): 번호가 정해지면 바로 불림(화면에 보여 주기).
// 돌려주는 값: { link, room, guestHello }
export async function hostRoom({ win = globalThis, entry, app = 'boardarchive', onRoom = () => {}, onStatus = () => {}, signal = null, Peer, iceServers = [] }) {
  const relay = createRelay(win, LINK), compat = compatInfo(entry, app);
  const link = new LanLink({ Peer: Peer || win.RTCPeerConnection, iceServers });
  const abort = () => link.close();
  signal && signal.addEventListener('abort', abort);
  try {
    onStatus('방을 준비하고 있어요…');
    const offer = await link.offer();
    const room = relay.newRoom();
    await relay.post(room, 'h', JSON.stringify(compat));
    await relay.post(room, 'o', offer);
    onRoom(room); onStatus('상대가 방 번호를 넣기를 기다리는 중…');
    let guestHello = null;
    const answer = await relay.wait(room, 'a', ROOM_WAIT_MS, signal, { hello: 'g', onHello: t => { helloCheck(compat, t); guestHello = JSON.parse(t); } });
    onStatus('연결하는 중…');
    await link.accept(answer);
    await waitOpen(link);
    return { link, room, guestHello };
  } catch (e) { link.close(); throw e; }
  finally { signal && signal.removeEventListener('abort', abort); }
}

// 손님. games: 내 앱의 게임 목록(games/index.json). 돌려주는 값: { link, entry, compat, hostHello }
// has(entry): 이 앱이 그 게임 파일을 가졌는지(리본은 받아 둔 게임만). 기본은 목록에 있으면 가짐.
export async function joinRoom({ win = globalThis, room, games, app = 'boardarchive', has = () => true, onStatus = () => {}, signal = null, Peer, iceServers = [] }) {
  const relay = createRelay(win, LINK);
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
    await relay.post(room, 'g', JSON.stringify(compat));
    await relay.post(room, 'a', answer);
    await waitOpen(link);
    return { link, entry, compat, hostHello };
  } catch (e) { link.close(); throw e; }
  finally { signal && signal.removeEventListener('abort', abort); }
}
