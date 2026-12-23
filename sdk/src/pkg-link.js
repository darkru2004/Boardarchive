// 패키지 게임(폭발 고양이·우노 …) 연결 도우미 — 하나뿐인 원본. 아카이브와 리본(손님 앱)이 같은 파일을 쓴다.
//   createRelay(win, link)            방 번호(6자리) 중계: 연결 정보를 무료 공개 중계(ntfy)에 암호화해서 잠깐 맡긴다.
//   scanQr(doc, link)                 카메라로 QR을 읽어 연결 코드 한 줄만 돌려준다.
//   attachBridge(frame, doc, link, {compat})
//                                     격리된 게임 iframe(sandbox, 출처 없음)이 못 하는 일(카메라·클립보드·공유·중계)을 앱이 대신 한다.
// 게임 내용은 폰끼리 직접(WebRTC) 오가고, 중계에는 연결 정보만 지나간다. 중계가 멈춰도 QR·코드 붙여넣기는 그대로 된다.
//
// 중계 메시지(모양 영구 — 옛 앱과도 서로 읽혀야 한다):  "<종류>.<base64url(iv 12바이트 + AES-GCM 암호문)>"
//   o  방장의 연결 코드(offer)        a  참가자의 응답 코드(answer)
//   h  방장의 첫 인사(호환 정보 JSON)  g  참가자의 첫 인사(호환 정보 JSON)   ← 2026-12-01 추가, 옛 앱은 모르는 종류라 그냥 건너뛴다
// 첫 인사는 sdk/core/compat.js compatInfo() 모양. 서로 맞지 않으면 연결 코드를 넘기지 않고 이유를 게임 화면에 보여 준다.
// 첫 인사가 없는 상대(이 파일 이전 버전)는 예전처럼 연결을 허용한다.
import { checkCompat } from '../core/compat.js';

// 게임별 이름표. 값은 이미 배포된 앱과 맞물려 있으므로 바꾸지 않는다(새 게임은 줄을 추가).
export const LINKS = {
  ek:  { id: 'ek',  prefix: 'EK1:',  topic: 'ba-ek1-',  key: 'ek:',  salt: 'boardarchive-ek-relay-v1',  relayVar: '__EK_RELAY',  msg: 'ekBridge',  reply: 'ekBridgeReply',  scanId: 'ekScan',  shareTitle: '폭발 고양이 연결 코드', strictPaste: false },
  uno: { id: 'uno', prefix: 'UNO1:', topic: 'ba-uno1-', key: 'uno:', salt: 'boardarchive-uno-relay-v1', relayVar: '__UNO_RELAY', msg: 'unoBridge', reply: 'unoBridgeReply', scanId: 'unoScan', shareTitle: '우노 연결 코드',     strictPaste: true },
  // 정식 게임 Wi-Fi 대전(platform/src/netroom.js) — 모든 정식 게임이 이 이름표 하나를 같이 쓴다. 어떤 게임인지는 첫 인사(h)의 gameId로 안다.
  ba:  { id: 'ba',  prefix: 'BA1:',  topic: 'ba-net1-', key: 'ba:',  salt: 'boardarchive-net-relay-v1', relayVar: '__BA_RELAY',  msg: 'baBridge',  reply: 'baBridgeReply',  scanId: 'baScan',  shareTitle: '보드 아카이브 연결 코드', strictPaste: true }
};

const DEFAULT_BASE = 'https://ntfy.sh';
const FRESH_SEC = 600;                     // 10분보다 오래된 중계 메시지는 지난 방의 것으로 보고 무시
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

export function createRelay(win, link = LINKS.ek) {
  const subtle = win.crypto && win.crypto.subtle;
  const keys = new Map(), roomSince = new Map();
  const base = () => String(win[link.relayVar] || DEFAULT_BASE).replace(/\/+$/, '');
  const need = () => { if (!subtle) throw Error('보안 연결(HTTPS)에서만 방 번호를 쓸 수 있어요.'); };
  const okRoom = r => typeof r === 'string' && /^\d{6}$/.test(r);
  const now = () => Math.floor(Date.now() / 1000);
  async function topic(room) { need(); return link.topic + hex(new Uint8Array(await subtle.digest('SHA-256', enc.encode('topic:' + room)))).slice(0, 32); }
  async function key(room) {
    need(); if (keys.has(room)) return keys.get(room);
    const raw = await subtle.importKey('raw', enc.encode(link.key + room), 'PBKDF2', false, ['deriveKey']);
    const k = await subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(link.salt), iterations: 100000, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    keys.set(room, k); return k;
  }
  async function seal(room, type, text) {
    const iv = win.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(type) }, await key(room), enc.encode(text)));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    return type + '.' + b64(all);
  }
  async function open(room, msg) {
    try {
      const m = /^([oahg])\.([A-Za-z0-9_-]+)$/.exec(String(msg).trim()); if (!m || m[2].length > 8000) return null;
      const all = unb64(m[2]); if (all.length < 29) return null;
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: enc.encode(m[1]) }, await key(room), all.slice(12));
      return { type: m[1], text: dec.decode(pt) };
    } catch { return null; }
  }
  const newRoom = () => { const a = win.crypto.getRandomValues(new Uint32Array(1))[0]; return String(100000 + (a % 900000)); };
  async function post(room, type, text) {
    if (!okRoom(room)) throw Error('방 번호가 올바르지 않아요.');
    if (type === 'h' || (type === 'o' && !roomSince.has(room))) roomSince.set(room, now() - 1);   // 방장: 이 시각 이후의 응답만 받는다
    const r = await win.fetch(base() + '/' + await topic(room), { method: 'POST', body: await seal(room, type, text) });
    if (!r.ok) throw Error('중계 서버에 올리지 못했어요. 인터넷 연결을 확인하세요.');
  }
  // 해당 방에서 type 메시지가 올 때까지 기다린다(이미 올라와 있으면 바로). 돌려주는 값: 그 메시지 글자.
  // opts.hello: 함께 모을 첫 인사 종류('h'|'g'). 오면 opts.onHello(글자)를 부르고, 그게 오류를 던지면 바로 실패로 끝낸다.
  function wait(room, type, ms, signal, opts = {}) {
    return new Promise((resolve, reject) => {
      const ctl = new win.AbortController(); let done = false;
      const end = (fn, v) => { if (done) return; done = true; clearTimeout(to); ctl.abort(); signal && signal.removeEventListener('abort', onAbort); fn(v); };
      const onAbort = () => end(reject, Error('취소했어요.'));
      const to = setTimeout(() => end(reject, Error(type === 'o' ? '그 번호의 방을 찾지 못했어요. 번호와 인터넷 연결을 확인하세요.' : '시간이 지나서 방이 닫혔어요. 다시 만들어 주세요.')), ms);
      if (signal) { if (signal.aborted) return onAbort(); signal.addEventListener('abort', onAbort); }
      (async () => {
        const t = await topic(room);
        while (!done) {
          try {
            const res = await win.fetch(base() + '/' + t + '/json?since=all', { signal: ctl.signal });
            if (!res.ok || !res.body) throw 0;
            const rd = res.body.getReader(), td = new TextDecoder(); let buf = '';
            for (;;) {
              const { value, done: eof } = await rd.read(); if (eof) break;
              buf += td.decode(value, { stream: true });
              let i; while ((i = buf.indexOf('\n')) >= 0) {
                const line = buf.slice(0, i); buf = buf.slice(i + 1);
                let ev; try { ev = JSON.parse(line); } catch { continue; }
                if (ev.event !== 'message' || typeof ev.message !== 'string') continue;
                const n = now(), since = (type === 'a' || type === 'g') ? (roomSince.get(room) || n - FRESH_SEC) : n - FRESH_SEC;
                if (Number.isFinite(ev.time) && (ev.time < since || ev.time > n + 60)) continue;   // 지난 방·이상한 시각
                const o = await open(room, ev.message); if (!o || done) continue;
                if (opts.hello && o.type === opts.hello) { try { opts.onHello && opts.onHello(o.text); } catch (e) { return end(reject, e); } continue; }
                if (o.type === type && (!opts.accept || opts.accept(o.text))) return end(resolve, o.text);
              }
            }
          } catch { if (done) return; }
          await new Promise(r => setTimeout(r, 2000));
        }
      })().catch(e => end(reject, e));
    });
  }
  return { newRoom, okRoom, post, wait };
}

// 첫 인사 글자(JSON) → 비교. 맞지 않으면 사람이 읽을 이유로 오류를 던진다.
export function helloCheck(mine, text) {
  if (!mine) return null;
  let theirs = null; try { theirs = JSON.parse(text); } catch {}
  const c = checkCompat(mine, theirs);
  if (!c.ok) throw Error(c.message);
  return c;
}

export async function scanQr(doc, link = LINKS.ek) {
  const win = doc.defaultView, BD = win.BarcodeDetector;
  const fmts = BD && BD.getSupportedFormats ? await BD.getSupportedFormats().catch(() => []) : [];
  if (!BD || !fmts.includes('qr_code')) throw Error('이 기기는 QR 읽기를 지원하지 않아요. 코드를 복사해서 붙여넣어 주세요.');
  let stream;
  try { stream = await win.navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); }
  catch (e) { throw Error(e && e.name === 'NotAllowedError' ? '카메라 권한이 필요해요. 허용한 뒤 다시 눌러 주세요.' : '카메라를 열지 못했어요.'); }
  return new Promise((resolve, reject) => {
    const mk = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
    const ov = mk('div', 'position:fixed;inset:0;z-index:2147483600;background:#000d;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px;padding:12px;box-sizing:border-box');
    ov.id = link.scanId;
    const v = mk('video', 'width:100%;height:100%;object-fit:cover;border-radius:14px;background:#000;min-height:0'); v.muted = true; v.playsInline = true; v.srcObject = stream;
    const bar = mk('div', 'display:flex;gap:10px;align-items:center;justify-content:space-between;color:#fff');
    const msg = mk('span', 'font:600 14px system-ui', '상대 폰의 QR을 화면 안에 맞춰 주세요');
    const close = mk('button', 'min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #fff8;background:#222;color:#fff;font:700 14px system-ui', '닫기'); close.type = 'button';
    bar.append(msg, close); ov.append(v, bar); doc.body.append(ov); v.play().catch(() => {});
    const det = new BD({ formats: ['qr_code'] }); let busy = false, done = false, t = 0;
    const end = val => { if (done) return; done = true; clearInterval(t); stream.getTracks().forEach(x => x.stop()); ov.remove(); val ? resolve(val) : reject(Error('스캔을 닫았어요.')); };
    close.onclick = () => end(null);
    t = setInterval(async () => {
      if (busy || done || v.readyState < 2) return; busy = true;
      try { const r = await det.detect(v); const hit = r.find(x => x.rawValue && x.rawValue.trim().startsWith(link.prefix)); if (hit) end(hit.rawValue.trim()); else if (r.length) msg.textContent = '이 QR은 연결 코드가 아니에요'; } catch {}
      busy = false;
    }, 160);
  });
}

// frame: 게임 iframe 요소. opts.compat: 이 앱의 호환 정보(compatInfo). 돌려주는 함수를 부르면 연결을 끊는다.
export function attachBridge(frame, doc, link = LINKS.ek, opts = {}) {
  const win = doc.defaultView, relay = createRelay(win, link), compat = opts.compat || null;
  let ctl = null, disposed = false;
  const stopWait = () => { if (ctl) { ctl.abort(); ctl = null; } };
  const okCode = c => typeof c === 'string' && c.startsWith(link.prefix) && c.length <= 4000;
  const reply = (id, o) => { if (disposed) return; try { frame.contentWindow && frame.contentWindow.postMessage({ [link.reply]: id, ...o }, '*'); } catch {} };
  const hello = async (room, type) => { if (compat) await relay.post(room, type, JSON.stringify(compat)); };
  const on = async e => {
    if (!frame.contentWindow || e.source !== frame.contentWindow) return;      // 이 게임 iframe이 보낸 것만
    const d = e.data; const op = d && d[link.msg];
    if (typeof op !== 'string' || typeof d.id !== 'string' || d.id.length > 40) return;
    try {
      if (op === 'scan') reply(d.id, { value: await scanQr(doc, link) });
      else if (op === 'paste') {
        const t = String(await win.navigator.clipboard.readText() || '');
        if (link.strictPaste) { const c = t.trim(); if (!okCode(c)) throw Error('클립보드에 연결 코드가 없어요.'); reply(d.id, { value: c }); }
        else reply(d.id, { value: t.slice(0, 20000) });
      } else if (op === 'share') {
        const text = String(d.payload || ''); if (!text.startsWith(link.prefix) || text.length > 20000) throw Error('보낼 수 없는 내용이에요.');
        if (win.navigator.share) { try { await win.navigator.share({ title: link.shareTitle, text }); reply(d.id, { value: 'shared' }); } catch (err) { if (err && err.name === 'AbortError') reply(d.id, { value: 'cancel' }); else throw err; } }
        else { await win.navigator.clipboard.writeText(text); reply(d.id, { value: 'copied' }); }
      } else if (op === 'relayPut') {                                           // 방장: 첫 인사 → 연결 코드
        if (!okCode(d.payload)) throw Error('보낼 수 없는 내용이에요.');
        const room = relay.newRoom(); await hello(room, 'h'); await relay.post(room, 'o', d.payload); reply(d.id, { value: room });
      } else if (op === 'relayWait') {                                          // 방장: 참가자 첫 인사가 맞지 않으면 응답을 받지 않고 이유를 보여 준다
        if (!relay.okRoom(d.payload)) throw Error('방 번호가 올바르지 않아요.');
        stopWait(); ctl = new win.AbortController(); const mine = ctl;
        try { reply(d.id, { value: await relay.wait(d.payload, 'a', 600000, mine.signal, { hello: 'g', onHello: t => helloCheck(compat, t) }) }); } finally { if (ctl === mine) ctl = null; }
      } else if (op === 'relayGet') {                                           // 참가자: 방장 첫 인사가 맞지 않으면 내 인사만 남기고(방장도 이유를 보도록) 멈춘다
        const room = d.payload;
        if (!relay.okRoom(room)) throw Error('방 번호는 숫자 6자리예요.');
        stopWait(); ctl = new win.AbortController(); const mine = ctl;
        try {
          let bad = null;
          const offer = await relay.wait(room, 'o', 25000, mine.signal, { hello: 'h', onHello: t => { try { helloCheck(compat, t); } catch (err) { bad = err; throw err; } } })
            .catch(async err => { if (bad) await hello(room, 'g').catch(() => {}); throw err; });
          reply(d.id, { value: offer });
        } finally { if (ctl === mine) ctl = null; }
      } else if (op === 'relayAnswer') {                                        // 참가자: 첫 인사 → 응답 코드
        const p = d.payload || {}; if (!relay.okRoom(p.room) || !okCode(p.code)) throw Error('보낼 수 없는 내용이에요.');
        await hello(p.room, 'g'); await relay.post(p.room, 'a', p.code); reply(d.id, { value: 'ok' });
      } else if (op === 'relayStop') { stopWait(); reply(d.id, { value: 'ok' });
      } else return;
    } catch (err) { reply(d.id, { error: String((err && err.message) || err) }); }
  };
  win.addEventListener('message', on);
  return () => { disposed = true; stopWait(); win.removeEventListener('message', on); doc.getElementById(link.scanId)?.querySelector('button')?.click(); };
}
