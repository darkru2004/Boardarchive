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

// 다인 방: 기존 1:1 신호 교환을 손님별로 재사용한다. 방 번호는 각 초대마다 별도 발급.
function openMultiHostRoom(app,entry,count,difficulty){
  const max=Math.min(count-1,entry.net.guests,3);
  const s=sheet(app,entry.id,'Wi-Fi 방 만들기','연결할 손님 수를 선택하세요. 남는 자리는 캐릭터 AI가 맡아요.');
  const ctl=new AbortController(),connected=[];let closed=false,busy=false;
  const stop=()=>{if(closed)return;closed=true;ctl.abort();for(const g of connected)g.link.close();s.m.close();};
  s.cancel.onclick=stop;
  const setup=h('div',{class:'row',style:'flex-wrap:wrap;gap:8px'});
  for(let n=1;n<=max;n++)setup.append(h('button',{class:'btn grow',onclick:()=>begin(n)},'사람 '+(n+1)+'명',h('small',{},'AI '+(count-1-n)+'명')));
  s.body.replaceChildren(setup);
  async function begin(n){
    if(busy||closed)return;busy=true;
    try{
      const seats=drawSeats({characters:app.characters,count,rng:makeRng(),difficulty:difficulty||'random',gameId:entry.id,guests:n});
      const guestSeats=seats.filter(x=>x.remote).sort((a,b)=>a.guest-b.guest);
      const code=h('div',{id:'netRoom',style:'font-family:var(--fd);font-size:44px;letter-spacing:6px;text-align:center;margin:12px 0'});
      const progress=h('div',{class:'muted',style:'text-align:center'});
      const guide=h('div',{class:'muted'},'각 손님에게 표시되는 새 방 번호를 하나씩 전달하세요. 모든 손님이 연결되면 시작됩니다. 동일 Wi-Fi 필요.');
      s.body.replaceChildren(progress,code,guide);
      for(let i=0;i<n;i++){
        if(closed)return;
        progress.textContent='손님 '+(i+1)+' / '+n+' · 연결 완료 '+connected.length+'명';
        code.textContent='······';
        const result=await hostRoom({win:window,entry,signal:ctl.signal,onRoom:room=>{if(!closed)code.textContent=room;},onStatus:t=>{if(!closed)s.msg.textContent=t;}});
        if(closed){result.link.close();return;}
        connected.push({seat:guestSeats[i].seat,link:result.link});
        if(connected.some(g=>!g.link.ready))throw Error('먼저 연결한 손님이 나갔어요. 다시 방을 만들어 주세요.');
      }
      closed=true;s.m.close();
      try{await launchGame(app,entry,seats,entry.mode==='coop'?null:difficulty,null,{guests:connected});}
      catch(e){for(const g of connected)g.link.close();toast('실행 오류: '+e.message);}
    }catch(e){if(closed)return;ctl.abort();for(const g of connected)g.link.close();s.msg.textContent=e.message;s.cancel.textContent='닫기';}
  }
}
// 방장: 자리(손님 1명 포함)를 뽑고 방 번호를 띄운다 → 손님이 들어오면 바로 시작.
export function openHostRoom(app, entry, count, difficulty) {
  if (!netGame(entry) || count < 2) return toast('Wi-Fi는 2인 이상부터 가능해요.');
  if(entry.net.guests>1&&count>2)return openMultiHostRoom(app,entry,count,difficulty);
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
      const multi=entry.net?.guests>1;
      if(multi)s.msg.textContent='연결 완료 · 다른 손님과 방장의 게임 시작을 기다리는 중…';
      await new Promise((resolve,reject)=>{
        let done=false;const off=[];
        const end=(err)=>{if(done)return;done=true;clearTimeout(to);off.forEach(f=>f());ctl.signal.removeEventListener('abort',abort);err?reject(err):resolve();};
        const abort=()=>end(Error('참가를 취소했어요.'));
        const to=setTimeout(()=>end(Error('방장 화면을 받지 못했어요. 다시 시도해 주세요.')),multi?1800000:15000);
        const check=()=>{if(session.start&&session.view)end();};
        off.push(session.on('start',check),session.on('view',check),session.on('compat',c=>{if(!c.ok)end(Error(c.message));}),session.on('lost',()=>end(Error('방장과 연결이 끊겼어요.'))));
        ctl.signal.addEventListener('abort',abort,{once:true});
        if(ctl.signal.aborted)abort();else if(session.lost)end(Error('방장과 연결이 끊겼어요.'));else check();
      }).catch(e=>{session.close();link.close();throw e;});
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
