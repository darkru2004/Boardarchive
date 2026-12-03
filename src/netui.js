// 아카이브 화면: Wi-Fi 방 만들기(자리 뽑기 안) · Wi-Fi 참가(홈). 연결은 src/netroom.js, 판 진행은 src/host.js.
import { h, modal, toast } from './ui.js';
import {applyUiKit,uiRole} from './ui-kit.js';
import { hostGroup, joinRoom, ROOM_WAIT_MS } from './netroom.js';
import { makeNetGuest } from '../core/netplay.js';
import { drawSeats } from '../core/seating.js';
import { makeRng } from '../core/rng.js';
import { launchGame, launchGuestGame } from './host.js';

// games/index.json에 net이 있는 게임만 Wi-Fi 방을 만들 수 있다(게임 모듈의 meta.net·viewFor와 함께).
export const netGame = entry => !!(entry && entry.net && entry.net.guests >= 1);
// Opt-in separately from the historical one-guest contract.
export const maxNetGuests = (entry, count) => netGame(entry) && Number.isInteger(count) ? Math.max(0, Math.min(3, count - 1, entry.net.multiGuests || entry.net.guests)) : 0;

function sheet(app,game,title, sub, onClose) {
  const msg = h('div', { class: 'muted', id: 'netMsg', style: 'margin:8px 0;min-height:20px' }, sub || '');
  const body = h('div', { id: 'netBody' });
  const cancel = h('button', { class: 'btn grow', id: 'netCancel' }, '취소', h('small', {}, 'CANCEL'));
  const m = modal([h('div', { class: 'brand', style: 'font-size:28px' }, title, h('small', {}, 'Wi-Fi')), body, msg, h('div', { class: 'row', style: 'margin-top:12px' }, cancel)], { onClose });
  m.el.id = 'netSheet';
  applyUiKit(app,game,m.el);uiRole(m.el.querySelector('.sheetm'),'panel-modal');uiRole(cancel,'button-secondary');
  return { m, msg, body, cancel };
}

// 방장: 자리(손님 1명 포함)를 뽑고 방 번호를 띄운다 → 손님이 들어오면 바로 시작.
export function openHostRoom(app, entry, count, difficulty, guestCount = 1) {
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > maxNetGuests(entry, count)) return toast('이 게임에서 지원하는 Wi-Fi 인원을 확인해 주세요.');
  const ctl = new AbortController();
  const seats = drawSeats({ characters: app.characters, count, rng: makeRng(), difficulty: difficulty || 'random', gameId: entry.id, guests: guestCount });
  const s = sheet(app,entry.id,'방 만들기', '방을 준비하고 있어요…', () => stop());
  let closed = false, links = [];
  const stop = () => { if (closed) return; closed = true; ctl.abort(); links.forEach(l => l.close()); s.m.close(); };
  s.cancel.onclick = stop;
  const status = h('div', { id: 'netSlotStatus', class: 'muted' });
  hostGroup({ win: window, entry, guestCount, signal: ctl.signal,
    onStatus: (states, ready) => {
      status.replaceChildren(...states.map((t,i) => h('div', {}, '손님 ' + (i+1) + ' · ' + t)));
      s.msg.textContent = '연결 ' + ready + '/' + guestCount + ' · 모두 연결되면 시작해요.';
    },
    onRoom: room => s.body.replaceChildren(
      h('div', { style: 'font-family:var(--fd);font-size:44px;letter-spacing:6px;text-align:center;margin:12px 0', id: 'netRoom' }, room),
      h('div', { class: 'muted' }, count + '인 · 인간 ' + (guestCount+1) + '명 · AI ' + (count-guestCount-1) + '명. 같은 Wi-Fi에서 동일 방 번호와 서로 다른 손님 번호를 선택하세요.'), status) })
    .then(async ({ guests }) => {
      links = guests.map(g => g.link);
      if (closed || links.some(l => !l.ready)) { links.forEach(l => l.close()); if (!closed) throw Error('연결이 끊겼어요.'); return; }
      const mapping = guests.map(g => ({ seat: seats.find(x => x.remote && x.guest === g.slot - 1).seat, link: g.link }));
      closed = true; s.m.close();
      try { await launchGame(app, entry, seats, entry.mode === 'coop' ? null : difficulty, null, { guests: mapping }); }
      catch (e) { links.forEach(l => l.close()); toast(e.message || '게임을 시작하지 못했어요.'); }
    })
    .catch(e => { links.forEach(l => l.close()); if (closed) return; s.msg.textContent = e.message; s.cancel.textContent = '닫기'; });
}

// 손님: 방 번호 → 연결 → 방장이 보낸 자리·첫 화면을 받으면 게임 화면.
export function openJoin(app) {
  const ctl = new AbortController();
  const s = sheet(app,'all','Wi-Fi 참가', '방장 기기에 보이는 6자리 번호를 넣어요.', () => stop());
  const input = h('input', { id: 'netRoomInput', inputmode: 'numeric', maxlength: 6, placeholder: '000000', style: 'font-family:var(--fd);font-size:36px;letter-spacing:6px;text-align:center;width:100%;box-sizing:border-box;padding:8px' });
  const go = h('button', { class: 'btn go grow', id: 'netJoinGo' }, '참가', h('small', {}, 'JOIN'));
  const slot = h('select', { id: 'netJoinSlot', class: 'btn', style: 'width:100%;margin-top:8px' },
    ...[1,2,3].map(i => h('option', { value: String(i) }, '손님 ' + i)));
  s.body.replaceChildren(input, h('label', { class: 'muted', for: 'netJoinSlot' }, '방장이 알려 준 손님 번호 (2인 연결은 1번)'), slot, h('div', { class: 'row', style: 'margin-top:10px' }, go));
  let closed = false, busy = false;
  const stop = () => { if (closed) return; closed = true; ctl.abort(); s.m.close(); };
  s.cancel.onclick = stop;
  input.oninput = () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); };
  go.onclick = async () => {
    if (busy) return; busy = true; go.disabled = true; slot.disabled = true;
    try {
      const { link, entry, compat } = await joinRoom({ win: window, room: input.value, slot: Number(slot.value), games: app.games, signal: ctl.signal, onStatus: t => { s.msg.textContent = t; } });
      s.msg.textContent = '다른 손님과 방장 화면을 기다리는 중…';
      const session = makeNetGuest({ link, compat });
      await new Promise((resolve, reject) => {
        const offs = [];
        const done = err => { clearTimeout(to); offs.forEach(off => off()); ctl.signal.removeEventListener('abort', abort); err ? reject(err) : resolve(); };
        const abort = () => done(Error('취소했어요.'));
        const to = setTimeout(() => done(Error('방장 화면을 받지 못했어요. 다시 시도해 주세요.')), ROOM_WAIT_MS + 30000);
        const check = () => { if (session.start && session.view) done(); };
        offs.push(session.on('start', check), session.on('view', check));
        offs.push(session.on('compat', c => { if (!c.ok) done(Error(c.message)); }));
        offs.push(session.on('lost', () => done(Error('방장과 연결이 끊겼어요.'))));
        ctl.signal.addEventListener('abort', abort, { once: true });
        if (ctl.signal.aborted) abort(); else check();
      }).catch(e => { session.close(); link.close(); throw e; });
      if (closed) { session.close(); link.close(); return; }
      closed = true; s.m.close();
      try { await launchGuestGame(app, entry, session, link); } catch (e) { session.close(); link.close(); toast(e.message || '게임을 시작하지 못했어요.'); }
    } catch (e) {
      if (closed) return;
      s.msg.textContent = e.message; busy = false; go.disabled = false; slot.disabled = false;
    }
  };
  setTimeout(() => input.focus(), 50);
}

export { toast };
