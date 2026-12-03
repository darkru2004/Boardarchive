// 아카이브 화면: Wi-Fi 방 만들기(자리 뽑기 안) · Wi-Fi 참가(홈). 연결은 src/netroom.js, 판 진행은 src/host.js.
import { h, modal, toast } from './ui.js';
import { applyUiKit, uiRole } from './ui-kit.js';
import { hostRoom, joinRoom } from './netroom.js';
import { makeNetGuest } from '../core/netplay.js';
import { drawSeats } from '../core/seating.js';
import { makeRng } from '../core/rng.js';
import { launchGame, launchGuestGame } from './host.js';

// games/index.json에 net이 있는 게임만 Wi-Fi 방을 만들 수 있다(게임 모듈의 meta.net·viewFor와 함께).
export const netGame = entry => !!(entry && entry.net && entry.net.guests >= 1);

function sheet(app, gameId, title, sub) {
  const msg = h('div', { class: 'muted', id: 'netMsg', style: 'margin:8px 0;min-height:20px' }, sub || '');
  const body = h('div', { id: 'netBody' });
  const cancel = h('button', { class: 'btn grow', id: 'netCancel' }, '취소', h('small', {}, 'CANCEL'));
  const m = modal([h('div', { class: 'brand', style: 'font-size:28px' }, title, h('small', {}, 'Wi-Fi')), body, msg, h('div', { class: 'row', style: 'margin-top:12px' }, cancel)]);
  m.el.id = 'netSheet';
  applyUiKit(app,gameId,m.el);
  uiRole(m.el.querySelector('.sheetm'),'panel-modal');
  uiRole(cancel,'button-secondary');
  return { m, msg, body, cancel };
}

// 방장: 자리(손님 1명 포함)를 뽑고 방 번호를 띄운다 → 손님이 들어오면 바로 시작.
export function openHostRoom(app, entry, count, difficulty) {
  if (!netGame(entry) || count < 2) return toast('Wi-Fi는 2인 이상부터 가능해요.');
  const ctl = new AbortController();
  const seats = drawSeats({ characters: app.characters, count, rng: makeRng(), difficulty: difficulty || 'random', gameId: entry.id, guests: 1 });
  const s = sheet(app,entry.id,'방 만들기', '방을 준비하고 있어요…');
  let closed = false;
  const stop = () => { if (closed) return; closed = true; ctl.abort(); s.m.close(); };
  s.cancel.onclick = stop;
  hostRoom({ win: window, entry, signal: ctl.signal, onStatus: t => { s.msg.textContent = t; },
    onRoom: room => s.body.replaceChildren(
      h('div', { style: 'font-family:var(--fd);font-size:44px;letter-spacing:6px;text-align:center;margin:12px 0', id: 'netRoom' }, room),
      h('div', { class: 'muted' }, `상대 기기에서 아카이브 홈 > Wi-Fi 참가(또는 리본 보드게임 탭)에 이 번호를 넣어요. ${count}인 · 손님 1명 · 나머지는 캐릭터 봇. 두 기기가 같은 Wi-Fi여야 해요.`)) })
    .then(({ link }) => {
      if (closed) { link.close(); return; }
      closed = true; s.m.close();
      const g = seats.find(x => x.remote);
      return launchGame(app, entry, seats, entry.mode === 'coop' ? null : difficulty, null, { guests: [{ seat: g.seat, link }] });
    })
    .catch(e => { if (closed) return; s.msg.textContent = e.message; s.cancel.textContent = '닫기'; });
}

// 손님: 방 번호 → 연결 → 방장이 보낸 자리·첫 화면을 받으면 게임 화면.
export function openJoin(app) {
  const ctl = new AbortController();
  const s = sheet(app,'all','Wi-Fi 참가', '방장 기기에 보이는 6자리 번호를 넣어요.');
  const input = h('input', { id: 'netRoomInput', inputmode: 'numeric', maxlength: 6, placeholder: '000000', style: 'font-family:var(--fd);font-size:36px;letter-spacing:6px;text-align:center;width:100%;box-sizing:border-box;padding:8px' });
  const go = h('button', { class: 'btn go grow', id: 'netJoinGo' }, '참가', h('small', {}, 'JOIN'));
  uiRole(go,'button-primary');
  s.body.replaceChildren(input, h('div', { class: 'row', style: 'margin-top:10px' }, go));
  let closed = false, busy = false;
  const stop = () => { if (closed) return; closed = true; ctl.abort(); s.m.close(); };
  s.cancel.onclick = stop;
  input.oninput = () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); };
  go.onclick = async () => {
    if (busy) return; busy = true; go.disabled = true;
    try {
      const { link, entry, compat } = await joinRoom({ win: window, room: input.value, games: app.games, signal: ctl.signal, onStatus: t => { s.msg.textContent = t; } });
      s.msg.textContent = '방장 화면을 받는 중…';
      const session = makeNetGuest({ link, compat });
      await new Promise((resolve, reject) => {
        const to = setTimeout(() => reject(Error('방장 화면을 받지 못했어요. 다시 시도해 주세요.')), 15000);
        const check = () => { if (session.start && session.view) { clearTimeout(to); resolve(); } };
        session.on('start', check); session.on('view', check);
        session.on('compat', c => { if (!c.ok) { clearTimeout(to); reject(Error(c.message)); } });
        session.on('lost', () => { clearTimeout(to); reject(Error('방장과 연결이 끊겼어요.')); });
      }).catch(e => { session.close(); link.close(); throw e; });
      if (closed) { session.close(); link.close(); return; }
      closed = true; s.m.close();
      await launchGuestGame(app, entry, session, link);
    } catch (e) {
      if (closed) return;
      s.msg.textContent = e.message; busy = false; go.disabled = false;
    }
  };
  setTimeout(() => input.focus(), 50);
}

export { toast };
