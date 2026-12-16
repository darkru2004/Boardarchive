// ================= 기록: 캐릭터별 통계 + 게임별 기록 페이지 =================
import { gameActivity, matchesGame, orderedGames } from '../core/archive-catalog.js';
import { h, avatar, modal, fmtDate, pct, downloadJson } from './ui.js';
import { OFFICIAL_FROM, OFFICIAL_UNLOCKS, officialRecords, preseasonRecords, careerFrom, combined } from '../core/career.js';
import { DIFFICULTIES, DIFF_LABEL } from '../core/seating.js';
import { listRecords } from '../core/records.js';
import { filterByDifficulty, overall, gameStats, characterStats, botStats, coopStats, isCoop, humanWon, computeAchievements } from '../core/stats.js';
import { achCtx } from './host.js';
import {persistUnlocks} from '../core/achievements-v2.js';
import {achievementPanel} from './achievementview.js';

const plainName = n => n.replace(/\s*\(.*\)\s*$/, '');
const top = (title, sub, recHtml) => {
  const r = h('div', { class: 'rec' }); r.innerHTML = recHtml || '';
  return h('div', { class: 'top' }, h('div', { class: 'brand' }, title, h('small', {}, sub)), r);
};
const getDiff = () => { try { const d = localStorage.getItem('ba_recdiff'); return d === 'all' || DIFFICULTIES.includes(d) ? d : 'all'; } catch { return 'all'; } };
const diffBar = (app, fdiff) => h('div', { class: 'row wrap', id: 'diffFilter', style: 'gap:6px;margin-bottom:8px;align-items:center' }, h('small', {}, '난이도'),
  ...['all', ...DIFFICULTIES].map(d => h('button', { class: 'btn small' + (d === fdiff ? ' on' : ''), 'data-f': d,
    onclick: () => { try { localStorage.setItem('ba_recdiff', d); } catch {} app.render(); } }, d === 'all' ? '전체' : DIFF_LABEL[d])));
const th = (...c) => h('tr', {}, ...c.map((t, i) => h('th', i ? { class: 'n' } : {}, t)));

// 캐릭터 상세: 그 캐릭터의 전체·게임별 전적 + 나와의 전적
export function charDetail(app, id, bs, cs, gname) {
  const c = app.lookup(id), b = bs[id], vs = cs[id];
  const rows = Object.entries(b.byGame).sort((x, y) => y[1].played - x[1].played);
  const m = modal(h('div', { class: 'charDetail', 'data-id': id },
    h('div', { class: 'row', style: 'gap:12px;align-items:center' }, avatar(app, id, 64),
      h('div', { class: 'grow' }, h('h3', { style: 'margin:0' }, c.name), h('div', { class: 'muted' }, `${b.played}판 · ${b.wins}승 · 승률 ${pct(b.winRate)}(기대 ${pct(b.expected)}) · 평균 ${b.avgRank.toFixed(1)}위`))),
    h('h4', { style: 'margin:14px 0 4px' }, '게임별'),
    h('table', {}, th('게임', '판', '승', '승률', '기대', '평균 순위'),
      ...rows.map(([gid, g]) => h('tr', {}, h('td', {}, gname(gid)), h('td', { class: 'n' }, g.played), h('td', { class: 'n' }, g.wins), h('td', { class: 'n' }, pct(g.winRate)), h('td', { class: 'n muted' }, pct(g.expected)), h('td', { class: 'n' }, g.avgRank.toFixed(1))))),
    vs ? h('div', { class: 'muted', style: 'margin-top:10px' }, `나와의 전적: 내가 ${vs.myWins}승 ${vs.myLosses}패${vs.ties ? ` ${vs.ties}무` : ''}`) : null,
    h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn go grow', onclick: () => m.close() }, '닫기'))));
}

// ---------- 기록 탭: 게임 목록 · 캐릭터별 통계 · 업적 ----------
export async function recordsView(app, root) {
  const raw = await listRecords(app.storage), recs = officialRecords(raw);
  const fdiff = getDiff(), frecs = filterByDifficulty(recs, fdiff);
  const ALL = app.allGames || app.games;
  const gname = id => plainName((ALL.find(g => g.id === id) || { name: `(없는 게임 ${id})` }).name);
  root.append(top('공식 플레이 기록', 'OFFICIAL ARCHIVE', `일반 <b>${recs.length}</b>판`));
  root.append(h('a',{class:'paper cl-entry',href:'#/records/super-league'},h('div',{},h('small',{},'SUPER LEAGUE'),h('b',{},'슈퍼리그'),h('span',{},'50인 통합 순위 · 동시 AI 경기 · 챔피언십')),h('strong',{},'›')));

  root.append(h('a',{class:'paper cl-entry',href:'#/records/career'},h('div',{},h('small',{},'CAREER'),h('b',{},'나와 캐릭터 50인 커리어'),h('span',{},'일반 실전 + 공식 슈퍼리그 · 협력/솔로 별도')),h('strong',{},'›')));
  root.append(h('a',{class:'paper cl-entry',href:'#/records/preseason'},h('div',{},h('small',{},'LEGACY'),h('b',{},'프리시즌 아카이브'),h('span',{},preseasonRecords(raw).length+'판 · 공식 통계에서 제외')),h('strong',{},'›')));
  root.append(h('p',{class:'muted'},'아래 게임별·캐릭터별·업적 통계는 공식 일반 경기 기준입니다. 슈퍼리그 통산 성적은 커리어에서 확인하세요.'));

  // 게임별 기록으로 가는 길
  const gs=gameStats(recs),cs0=coopStats(recs).byGame,activity=gameActivity(recs);
  const active=new Set(app.games.map(g=>g.id));
  const rows=ALL.filter(g=>active.has(g.id)||activity.has(g.id)).map((g,i)=>({g,i}));
  const grid=h('div',{class:'recgames',id:'recGames'});
  const search=h('input',{id:'recordSearch',type:'search',placeholder:'게임 기록 검색','aria-label':'게임 기록 검색',autocomplete:'off'});
  const filter=h('select',{id:'recordFilter','aria-label':'기록 필터'},...[
   ['all','전체 게임'],['played','기록 있는 게임'],['unplayed','기록 없는 게임']
  ].map(([value,label])=>h('option',{value},label)));
  const sort=h('select',{id:'recordSort','aria-label':'기록 정렬'},...[
   ['default','등록순'],['recent','최근 플레이 순'],['played','많이 플레이한 순'],['name','이름순']
  ].map(([value,label])=>h('option',{value},label)));
  const status=h('small',{id:'recordCount',class:'muted','aria-live':'polite'});
  const draw=()=>{
   const selected=orderedGames(rows.filter(({g})=>matchesGame(g,search.value)&&(filter.value==='all'||(filter.value==='played'?activity.has(g.id):!activity.has(g.id)))),sort.value,activity);
   status.textContent=selected.length+' / '+rows.length+'종';
   grid.replaceChildren(...selected.map(({g})=>{
    const n=activity.get(g.id)?.count||0;
    const sub=!n?'기록 없음':g.mode==='coop'&&cs0[g.id]?`${n}판 · 클리어 ${pct(cs0[g.id].clearRate)}`:gs[g.id]?`${n}판 · 승률 ${pct(gs[g.id].winRate)}`:`${n}판`;
    return h('a',{class:'paper recg'+(g.retired?' retired':''),'data-id':g.id,href:'#/records/'+g.id},h('b',{},plainName(g.name)),h('small',{},g.retired?'개발 중단 · '+sub:sub));
   }));
   if(!selected.length)grid.append(h('p',{class:'archive-empty'},'조건에 맞는 게임 기록이 없어요.'));
  };
  search.addEventListener('input',draw);filter.addEventListener('change',draw);sort.addEventListener('change',draw);
  root.append(h('h2',{},'Games',h('small',{},'게임별 기록 · 눌러서 보기')),h('div',{class:'archive-record-tools'},search,filter,sort,status),grid);
  draw();

  // 캐릭터별 통계
  const bs = botStats(frecs), cs = characterStats(frecs);
  const ids = Object.keys(bs).sort((a, b) => bs[b].winRate - bs[a].winRate || bs[b].played - bs[a].played);
  root.append(h('h2', {}, 'Characters', h('small', {}, '캐릭터별 전적 · 눌러서 게임별 보기')), h('div', { class: 'paper taped', id: 'overall', style: '--r:-.6deg' },
    diffBar(app, fdiff),
    h('div', { class: 'muted' }, `이 기준 경쟁 ${filterByDifficulty(recs, fdiff).filter(r => !isCoop(r)).length}판 · 내 승률 ${pct(overall(frecs).winRate)}(기대 ${pct(overall(frecs).expected)})`),
    fdiff !== 'all' ? h('div', { class: 'muted', style: 'margin-top:4px' }, `${DIFF_LABEL[fdiff]} 난이도로 한 판만 모아 본 숫자예요.`) : null));
  if (ids.length) root.append(h('div', { class: 'paper', id: 'charTable', style: '--r:-.5deg;margin-top:10px' },
    h('table', {}, th('캐릭터', '판', '승률', '기대', '평균 순위'),
      ...ids.map(id => h('tr', { class: 'crow', 'data-id': id, style: 'cursor:pointer', onclick: () => charDetail(app, id, bs, cs, gname) },
        h('td', {}, app.lookup(id).name), h('td', { class: 'n' }, bs[id].played), h('td', { class: 'n' }, pct(bs[id].winRate)), h('td', { class: 'n muted' }, pct(bs[id].expected)), h('td', { class: 'n' }, bs[id].avgRank.toFixed(1))))),
    h('div', { class: 'muted', style: 'margin-top:6px' }, '내가 함께 앉은 모든 경쟁 게임 기준이에요. "기대"는 모두 같은 실력일 때의 승률이고, 판 수가 적을 땐 숫자가 크게 흔들려요.')));
  const cp = coopStats(recs);
  if (cp.total.played) {
    const mates = Object.entries(cp.byChar).sort((a, b) => b[1].clearRate - a[1].clearRate || b[1].played - a[1].played);
    root.append(h('div', { class: 'paper', id: 'mateTable', style: '--r:-.4deg;margin-top:10px' }, h('b', {}, '협력 게임에서 같이 한 동료'),
      h('table', {}, th('동료', '함께한 판', '클리어율'),
        ...mates.map(([id, v]) => h('tr', {}, h('td', {}, app.lookup(id).name), h('td', { class: 'n' }, v.played), h('td', { class: 'n' }, pct(v.clearRate))))),
      h('div', { class: 'muted', style: 'margin-top:6px' }, '협력 기록은 경쟁 통계와 섞이지 않아요.')));
  }

  // Historical achievements are also permanently recorded when the collection is opened.
  const comp = computeAchievements(recs, app.achievementDefs, achCtx(app));
  const {sticky} = await persistUnlocks(app.storage,comp,OFFICIAL_UNLOCKS);
  root.append(h('h2', {}, 'Stamps', h('small', {}, '업적 시스템 2.0')),achievementPanel(app,comp,sticky));
}

// ---------- 게임별 기록 페이지 (#/records/<게임id>) ----------
export async function gameRecordsView(app, root, gameId) {
  if(gameId==='career')return careerView(app,root);
  if(gameId==='preseason')return preseasonView(app,root);
  if(gameId==='super-league')return (await import('./super-leagueview.js')).superLeagueView(app,root);
  // Retired competition: old bookmarks open the unified competition instead.
  if(gameId==='club-league')return (await import('./super-leagueview.js')).superLeagueView(app,root);
  const entry = (app.allGames || app.games).find(g => g.id === gameId);
  const back = h('button', { class: 'btn small', id: 'recBack', style: 'margin:6px 0', onclick: () => { location.hash = '#/records'; } }, '← 기록 목록');
  if (!entry) { root.append(top('Record', '기록', ''), back, h('div', { class: 'banner' }, '없는 게임이에요: ' + gameId)); return; }
  const recsAll = officialRecords(await listRecords(app.storage));
  const all = recsAll.filter(r => r.gameId === gameId);
  const comp = all.filter(r => !isCoop(r)), coop = all.filter(isCoop);
  const gname = id => plainName(((app.allGames || app.games).find(g => g.id === id) || { name: id }).name);
  root.append(top(plainName(entry.name), '게임 기록', `<b>${all.length}</b>판`), back);
  if (entry.retired) root.append(h('div', { class: 'muted', id: 'retiredNote', style: 'margin:4px 0 8px' }, '개발이 중단된 게임이에요. 지난 기록만 볼 수 있어요.'));
  if (!all.length) root.append(h('div', { class: 'paper', style: '--r:-.5deg' }, '아직 이 게임 기록이 없어요. 한 판 끝내면 여기에 쌓입니다.'));

  // 경쟁 기록
  if (comp.length || (!coop.length && entry.mode !== 'coop' && all.length)) {
    const fdiff = getDiff(), fr = filterByDifficulty(comp, fdiff), ov = overall(fr), g = gameStats(fr)[gameId];
    root.append(h('div', { class: 'paper taped', id: 'gOverall', style: '--r:-.8deg' }, diffBar(app, fdiff),
      h('div', { class: 'row' }, h('div', { class: 'big-num' }, ov.played), h('div', { class: 'grow' }, `${ov.played}판 · ${ov.wins}승 · 승률 ${pct(ov.winRate)}${ov.played ? `(기대 ${pct(ov.expected)}) · 평균 ${g.avgRank.toFixed(1)}위` : ''}`)),
      ov.played ? null : h('div', { class: 'muted', style: 'margin-top:6px' }, '이 난이도로 한 판이 아직 없어요.')));
    if (ov.played) {
      const byN = {};
      for (const r of fr) { const o = (byN[r.players.length] ||= { played: 0, wins: 0, exp: 0 }); o.played++; o.exp += 1 / r.players.length; if (humanWon(r)) o.wins++; }
      root.append(h('div', { class: 'paper', id: 'byPlayers', style: '--r:.4deg;margin-top:10px' }, h('b', {}, '인원별'),
        h('table', {}, th('인원', '판', '승', '승률', '기대'), ...Object.entries(byN).map(([n, o]) => h('tr', {}, h('td', {}, `${n}인`), h('td', { class: 'n' }, o.played), h('td', { class: 'n' }, o.wins), h('td', { class: 'n' }, pct(o.wins / o.played)), h('td', { class: 'n muted' }, pct(o.exp / o.played)))))));
      const bs = botStats(fr), cs = characterStats(fr), ids = Object.keys(bs).sort((a, b) => bs[b].winRate - bs[a].winRate || bs[b].played - bs[a].played);
      root.append(h('div', { class: 'paper', id: 'gCharTable', style: '--r:-.4deg;margin-top:10px' }, h('b', {}, '이 게임의 캐릭터별 전적'),
        h('table', {}, th('캐릭터', '판', '승률', '기대', '평균 순위'), ...ids.map(id => h('tr', { class: 'crow', 'data-id': id, style: 'cursor:pointer', onclick: () => charDetail(app, id, bs, cs, gname) },
          h('td', {}, app.lookup(id).name), h('td', { class: 'n' }, bs[id].played), h('td', { class: 'n' }, pct(bs[id].winRate)), h('td', { class: 'n muted' }, pct(bs[id].expected)), h('td', { class: 'n' }, bs[id].avgRank.toFixed(1)))))));
    }
  }

  // 협력 기록
  if (coop.length) {
    const cp = coopStats(coop), mates = Object.entries(cp.byChar).sort((a, b) => b[1].clearRate - a[1].clearRate || b[1].played - a[1].played);
    root.append(h('div', { class: 'paper taped', id: 'coopBox', style: '--r:.5deg' },
      h('div', { class: 'row' }, h('div', { class: 'big-num' }, cp.total.wins), h('div', { class: 'grow' }, `${cp.total.played}판 중 ${cp.total.wins}번 클리어 · 클리어율 ${pct(cp.total.clearRate)}${cp.total.best != null ? ` · 최고점 ${cp.total.best}` : ''}${cp.bestStreak > 1 ? ` · 최고 ${cp.bestStreak}연속 클리어` : ''}`)),
      Object.keys(cp.byPlayers).length ? h('div', { class: 'muted', style: 'margin-top:8px' }, '인원별 클리어율: ' + Object.entries(cp.byPlayers).map(([n, v]) => `${n}인 ${pct(v.clearRate)}(${v.played}판)`).join(' · ')) : null,
      Object.keys(cp.byDiff).length ? h('div', { class: 'muted', style: 'margin-top:4px' }, '난이도별: ' + Object.entries(cp.byDiff).map(([d, v]) => `${DIFF_LABEL[d] || d} ${pct(v.clearRate)}(${v.played}판)`).join(' · ')) : null));
    if (mates.length) root.append(h('div', { class: 'paper', id: 'mateTable', style: '--r:-.4deg;margin-top:10px' }, h('b', {}, '같이 한 동료'),
      h('table', {}, th('동료', '함께한 판', '클리어율'), ...mates.map(([id, v]) => h('tr', {}, h('td', {}, app.lookup(id).name), h('td', { class: 'n' }, v.played), h('td', { class: 'n' }, pct(v.clearRate)))))));
  }

  // 게임 전용 기록 보드 자리 (2단계)
  const boards = h('div', { id: 'gBoards' }); root.append(boards);
  try {   // 게임 파일이 recordBoards(records, kit)를 갖고 있으면 게임 전용 기록 보드를 그린다
    const mod = (await import(`../games/${entry.file}`)).default;
    if (mod && typeof mod.recordBoards === 'function') boards.append(...mod.recordBoards(all, { h, fmtDate, pct, modal, DIFF_LABEL }));
  } catch (e) { console.warn('게임 전용 기록 보드를 못 그림', e); }

  // Game-specific achievements (both legacy and v2).
  const comps = computeAchievements(recsAll, app.achievementDefs, achCtx(app));
  const {sticky} = await persistUnlocks(app.storage,comps,OFFICIAL_UNLOCKS);
  if(comps.some(a=>a.gameId===gameId))root.append(h('h2', {}, 'Stamps', h('small', {}, '이 게임 업적')),achievementPanel(app,comps,sticky,{gameId}));

  // 최근 20판
  if (all.length) root.append(h('h2', {}, 'Recent', h('small', {}, '최근 판')), h('div', { class: 'paper', id: 'gRecent', style: '--r:-.4deg' }, ...all.slice(-20).reverse().map(r => {
    const me = r.players.find(p => p.human);
    const res = isCoop(r) ? (r.outcome === 'win' ? '클리어' : '실패') : `${me.rank}위`;
    const win = isCoop(r) ? r.outcome === 'win' : me.rank === 1;
    const sc = isCoop(r) ? r.score : me.score;
    return h('div', { class: 'row', style: 'padding:6px 0;border-bottom:1px dashed #00000020;font-size:13px;gap:6px' },
      h('div', { class: 'grow' }, `${r.players.length}인${r.difficulty ? ' · ' + (DIFF_LABEL[r.difficulty] || r.difficulty) : ''}${sc != null ? ` · ${sc}점` : ''}`), h('div', { class: 'muted' }, fmtDate(r.at)),
      h('b', { style: `font-family:var(--fd);font-size:18px;${win ? 'color:var(--blue2)' : ''}` }, res));
  })));
}

async function careerView(app,root){
 const {listSeasons,finalRows}=await import('../core/super-league.js');
 const [records,seasons]=await Promise.all([listRecords(app.storage),listSeasons(app.storage)]);
 const data=careerFrom(records,seasons,app.characters,s=>finalRows(s)[0]?.id);
 const names=new Map((app.allGames||app.games).map(g=>[g.id,g.name]));
 const fmt=n=>Number.isInteger(n)?String(n):n.toFixed(1);
 const rate=n=>n==null?'—':pct(n);
 const cells=r=>{const v=combined(r);return [r.ordinary.played,r.league.played,fmt(v.wins),rate(v.winRate),r.championships];};
 const detail=r=>{
  const v=combined(r);
  const m=modal(h('div',{},
   h('h3',{},r.name+' · 공식 커리어'),
   h('p',{},v.played+'판 · '+fmt(v.wins)+'승(공동 1위 분할) · '+rate(v.winRate)),
   h('p',{},'협력 '+r.coop.wins+'/'+r.coop.played+' 클리어 · 솔로/역할 '+r.solo.played+'판 · 우승 '+r.championships+'회'),
   h('div',{class:'cl-scroll'},h('table',{class:'cl-table'},h('thead',{},th('종목','일반','리그','승','승률','우승')),
     h('tbody',{},...Object.entries(r.byGame).map(([id,g])=>h('tr',{},h('td',{},names.get(id)||id),...cells(g).map(x=>h('td',{class:'n'},x))))))),
   h('button',{class:'btn go',onclick:()=>m.close()},'닫기')));
 };
 root.append(top('공식 커리어','CAREER · GENERAL & SUPER LEAGUE',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),
  h('p',{class:'muted'},'일반 경쟁 '+data.counts.ordinary+'판 · 슈퍼리그 '+data.counts.league+'판 · 협력 '+data.counts.coop+'판 · 솔로/역할 '+data.counts.solo+'판 · 완료 시즌 '+data.counts.completeSeasons+'개'),
  h('div',{class:'paper cl-scroll'},h('table',{class:'cl-table'},h('thead',{},th('캐릭터','일반','리그','승','승률','우승')),
   h('tbody',{},...data.rows.map(r=>h('tr',{class:r.id==='@human'?'cl-me':'',onclick:()=>detail(r)},h('td',{},h('button',{class:'btn small',onclick:e=>{e.stopPropagation();detail(r);}},r.name)),...cells(r).map(x=>h('td',{class:'n'},x))))))),
  h('p',{class:'muted'},'기록 없는 캐릭터도 포함. 협력/솔로는 경쟁 승률에 섞지 않으며 동률 1위는 승리를 나눕니다. 정규리그·결선과 실제 일반 경기만 집계하고 공식 랭킹은 별도입니다.'));
}
async function preseasonView(app,root){
 const {listSeasons}=await import('../core/super-league.js');
 const {seasonClasses}=await import('../core/career.js');
 const raw=await listRecords(app.storage),records=preseasonRecords(raw),seasons=await listSeasons(app.storage),classes=seasonClasses(seasons);
 const legacySeasons=seasons.filter(s=>classes.get(s.id)!=='official');
 const allUnlocks=(await app.storage.get('settings','unlocked'))||{};
 const unlocked=Object.fromEntries(Object.entries(allUnlocks).filter(([,at])=>Date.parse(at)<Date.parse(OFFICIAL_FROM)));
 const counts=new Map();for(const r of records)counts.set(r.gameId,(counts.get(r.gameId)||0)+1);
 const names=new Map((app.allGames||app.games).map(g=>[g.id,g.name]));
 root.append(top('프리시즌 아카이브','READ-ONLY LEGACY',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),
  h('section',{class:'paper cl-section'},h('h3',{},'개발 기간 기록'),h('p',{},records.length+'판 · 이전 업적 '+Object.keys(unlocked).length+'개 · 비공식 시즌 '+legacySeasons.length+'개'),
   h('p',{class:'muted'},'공식 기준: 2026-12-16 14:19:01 KST. 이전 일반 기록 및 폐지된 컵은 보존하지만 공식 통계에 넣지 않습니다. 최초 완료 인간 참가 아줄 시즌은 공식으로 인정합니다.'),
   h('button',{class:'btn go',onclick:()=>downloadJson({format:'boardarchive-preseason',v:1,officialFrom:OFFICIAL_FROM,records,unlocked,seasons:legacySeasons},'boardarchive-preseason.json')},'프리시즌 JSON 내보내기'),
   ...[...counts.entries()].map(([id,n])=>h('p',{},(names.get(id)||id)+' · '+n+'판'))));
}
