// 개인용 패키지 게임(폭발 고양이·우노 …)이 아카이브 정식 게임과 같은 모양으로 보이게 하는 공통 화면 조각.
// 카드는 gameCard와 같은 폴라로이드, 설치·실행 패널은 자리 뽑기 패널과 같은 테이프 붙은 종이, 버튼은 앱 공통 .btn을 쓴다.
export function pkgCard(h, no, meta, onOpen) {
  const t = meta.theme, n = meta.players;
  return h('button', { class: 'pol gcard', 'data-id': meta.id, 'aria-label': `${meta.name} 플레이`, onclick: onOpen },
    h('div', { class: 'no' }, String(no).padStart(2, '0')),
    h('div', { class: 'st' }, 'NEW', h('span', { class: 'tag test' }, 'Wi-Fi')),
    h('div', { class: 'pic', style: `background:radial-gradient(80% 70% at 40% 35%,${t.table},${t.table2 || t.table})` }, h('span', { class: 'big cover', style: `color:${t.accent}` }, t.glyph)),
    h('div', { class: 'ttl' }, meta.name),
    h('div', { class: 'meta' }, `${n.min}~${n.max}인`));
}

// 설치·실행 패널의 뼈대. 반환: { box, status, input, load, play }
export function pkgShell(doc, { title, note }) {
  const $ = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const box = $('section', 'paper taped'); box.style.setProperty('--r', '.5deg');
  const h3 = $('h3', '', title);
  const n = $('div', 'muted', note); n.style.margin = '6px 0';
  const status = $('small', 'muted', '게임 패키지 확인 중…'); status.setAttribute('role', 'status'); status.style.display = 'block'; status.style.margin = '6px 0 10px';
  const input = $('input'); input.type = 'file'; input.accept = 'application/json,.json'; input.hidden = true;
  const row = $('div', 'row');
  const btn = (cls, text, sub) => { const b = $('button', cls); b.type = 'button'; b.append(text); if (sub) b.append($('small', '', sub)); return b; };
  const load = btn('btn', '게임 패키지 가져오기');
  const play = btn('btn go grow', '게임 실행');
  play.disabled = true; row.append(load, play);
  box.append(h3, n, status, input, row);
  return { box, status, input, load, play, btn };
}

// 게임 실행 화면 위쪽 막대(공통). onExit은 확인 뒤에 호출된다.
export function pkgBar(doc, { label, onExit }) {
  const bar = doc.createElement('div'); bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;background:#242937';
  const l = doc.createElement('strong'); l.textContent = label; l.style.fontSize = '12px';
  const b = doc.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = '게임 나가기';
  b.onclick = () => { if (confirm('게임을 종료할까요? 연결 중인 방도 종료됩니다.')) onExit(); };
  bar.append(l, b); return bar;
}
