// 폭발 고양이 iframe(격리된 sandbox, 출처 없음)은 카메라·클립보드·공유 권한을 직접 받을 수 없다("Invalid security origin").
// 그래서 이런 기능은 앱(부모) 쪽에서 대신 처리하고 결과만 iframe에 돌려준다. 게임이 부탁할 수 있는 것은 아래 세 가지뿐이다.
//   scan  → 카메라로 QR을 읽어 'EK1:' 연결 코드 한 줄만 돌려준다(다른 내용은 돌려주지 않음)
//   share → 보낼 연결 코드를 공유창(없으면 복사)으로 내보낸다
//   paste → 클립보드의 글자를 돌려준다
import { createRelay } from './ek-relay.js';
const PREFIX = 'EK1:';

export async function scanQr(doc) {
  const win = doc.defaultView, BD = win.BarcodeDetector;
  const fmts = BD && BD.getSupportedFormats ? await BD.getSupportedFormats().catch(() => []) : [];
  if (!BD || !fmts.includes('qr_code')) throw Error('이 기기는 QR 읽기를 지원하지 않아요. 코드를 복사해서 붙여넣어 주세요.');
  let stream;
  try { stream = await win.navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); }
  catch (e) { throw Error(e && e.name === 'NotAllowedError' ? '카메라 권한이 필요해요. 허용한 뒤 다시 눌러 주세요.' : '카메라를 열지 못했어요.'); }
  return new Promise((resolve, reject) => {
    const mk = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
    const ov = mk('div', 'position:fixed;inset:0;z-index:2147483600;background:#000d;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:8px;padding:12px;box-sizing:border-box');
    ov.id = 'ekScan';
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
      try { const r = await det.detect(v); const hit = r.find(x => x.rawValue && x.rawValue.trim().startsWith(PREFIX)); if (hit) end(hit.rawValue.trim()); else if (r.length) msg.textContent = '이 QR은 연결 코드가 아니에요'; } catch {}
      busy = false;
    }, 160);
  });
}

// frame: 게임 iframe 요소. 돌려주는 함수를 부르면 연결을 끊는다.
export function attachBridge(frame, doc) {
  const win = doc.defaultView, relay = createRelay(win);
  let ctl = null;
  const stopWait = () => { if (ctl) { ctl.abort(); ctl = null; } };
  const okCode = c => typeof c === 'string' && c.startsWith(PREFIX) && c.length <= 4000;
  const reply = (id, o) => { try { frame.contentWindow && frame.contentWindow.postMessage({ ekBridgeReply: id, ...o }, '*'); } catch {} };
  const on = async e => {
    if (!frame.contentWindow || e.source !== frame.contentWindow) return;      // 이 게임 iframe이 보낸 것만
    const d = e.data; if (!d || typeof d.ekBridge !== 'string' || typeof d.id !== 'string' || d.id.length > 40) return;
    try {
      if (d.ekBridge === 'scan') reply(d.id, { value: await scanQr(doc) });
      else if (d.ekBridge === 'paste') { const t = await win.navigator.clipboard.readText(); reply(d.id, { value: String(t || '').slice(0, 20000) }); }
      else if (d.ekBridge === 'share') {
        const text = String(d.payload || ''); if (!text.startsWith(PREFIX) || text.length > 20000) throw Error('보낼 수 없는 내용이에요.');
        if (win.navigator.share) { try { await win.navigator.share({ title: '폭발 고양이 연결 코드', text }); reply(d.id, { value: 'shared' }); } catch (err) { if (err && err.name === 'AbortError') reply(d.id, { value: 'cancel' }); else throw err; } }
        else { await win.navigator.clipboard.writeText(text); reply(d.id, { value: 'copied' }); }
      } else if (d.ekBridge === 'relayPut') {
        if (!okCode(d.payload)) throw Error('보낼 수 없는 내용이에요.');
        const room = relay.newRoom(); await relay.post(room, 'o', d.payload); reply(d.id, { value: room });
      } else if (d.ekBridge === 'relayWait') {
        if (!relay.okRoom(d.payload)) throw Error('방 번호가 올바르지 않아요.');
        stopWait(); ctl = new win.AbortController(); const mine = ctl;
        try { reply(d.id, { value: await relay.wait(d.payload, 'a', 600000, mine.signal) }); } finally { if (ctl === mine) ctl = null; }
      } else if (d.ekBridge === 'relayGet') {
        if (!relay.okRoom(d.payload)) throw Error('방 번호는 숫자 6자리예요.');
        stopWait(); ctl = new win.AbortController(); const mine = ctl;
        try { reply(d.id, { value: await relay.wait(d.payload, 'o', 25000, mine.signal) }); } finally { if (ctl === mine) ctl = null; }
      } else if (d.ekBridge === 'relayAnswer') {
        const p = d.payload || {}; if (!relay.okRoom(p.room) || !okCode(p.code)) throw Error('보낼 수 없는 내용이에요.');
        await relay.post(p.room, 'a', p.code); reply(d.id, { value: 'ok' });
      } else if (d.ekBridge === 'relayStop') { stopWait(); reply(d.id, { value: 'ok' });
      } else return;
    } catch (err) { reply(d.id, { error: String((err && err.message) || err) }); }
  };
  win.addEventListener('message', on);
  return () => { stopWait(); win.removeEventListener('message', on); doc.getElementById('ekScan')?.remove(); };
}
