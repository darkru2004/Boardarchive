// 방 번호(6자리)로 연결: 연결 정보(수백 자)를 무료 공개 중계(ntfy)에 잠깐 맡기고 상대가 번호로 꺼내 간다.
// 게임 내용은 폰끼리 직접 오가고, 중계에는 연결 정보만 지나간다. 내용은 방 번호로 만든 열쇠로 암호화해서 올린다.
// 중계가 멈추거나 인터넷이 없으면 이 기능만 안 되고, QR·코드 붙여넣기 방식은 그대로 쓸 수 있다.
const DEFAULT_BASE = 'https://ntfy.sh';
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

export function createRelay(win) {
  const subtle = win.crypto && win.crypto.subtle;
  const keys = new Map();
  const base = () => String(win.__EK_RELAY || DEFAULT_BASE).replace(/\/+$/, '');
  const need = () => { if (!subtle) throw Error('보안 연결(HTTPS)에서만 방 번호를 쓸 수 있어요.'); };
  const okRoom = r => typeof r === 'string' && /^\d{6}$/.test(r);
  async function topic(room) { need(); return 'ba-ek1-' + hex(new Uint8Array(await subtle.digest('SHA-256', enc.encode('topic:' + room)))).slice(0, 32); }
  async function key(room) {
    need(); if (keys.has(room)) return keys.get(room);
    const raw = await subtle.importKey('raw', enc.encode('ek:' + room), 'PBKDF2', false, ['deriveKey']);
    const k = await subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('boardarchive-ek-relay-v1'), iterations: 100000, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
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
      const m = /^([oa])\.([A-Za-z0-9_-]+)$/.exec(String(msg).trim()); if (!m || m[2].length > 8000) return null;
      const all = unb64(m[2]); if (all.length < 29) return null;
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: enc.encode(m[1]) }, await key(room), all.slice(12));
      return { type: m[1], text: dec.decode(pt) };
    } catch { return null; }
  }
  const newRoom = () => { const a = win.crypto.getRandomValues(new Uint32Array(1))[0]; return String(100000 + (a % 900000)); };
  async function post(room, type, text) {
    const r = await win.fetch(base() + '/' + await topic(room), { method: 'POST', body: await seal(room, type, text) });
    if (!r.ok) throw Error('중계 서버에 올리지 못했어요. 인터넷 연결을 확인하세요.');
  }
  // 해당 방에서 type 메시지가 올 때까지 기다린다(이미 올라와 있으면 바로).
  function wait(room, type, ms, signal) {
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
                const o = await open(room, ev.message);
                if (o && o.type === type) return end(resolve, o.text);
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
