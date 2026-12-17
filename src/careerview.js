import {h,modal,pct,downloadJson} from './ui.js';
import {listRecords} from '../core/records.js';
import {OFFICIAL_FROM,preseasonRecords,seasonClasses} from '../core/career.js';
import {careerFrom,combined} from '../core/career-projection.js';

export async function careerView(app,root,top,th){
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
     h('tbody',{},...Object.entries(r.byGame).map(([id,g])=>h('tr',{},h('td',{},names.get(id)||(id==='mixed'?'종합 대회':id)),...cells(g).map(x=>h('td',{class:'n'},x))))))),
   h('button',{class:'btn go',onclick:()=>m.close()},'닫기')));
 };
 root.append(top('공식 커리어','CAREER · GENERAL & SUPER LEAGUE',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),
  h('p',{class:'muted'},'일반 경쟁 '+data.counts.ordinary+'판 · 슈퍼리그 '+data.counts.league+'판 · 협력 '+data.counts.coop+'판 · 솔로/역할 '+data.counts.solo+'판 · 완료 시즌 '+data.counts.completeSeasons+'개'),
  h('div',{class:'paper cl-scroll'},h('table',{class:'cl-table'},h('thead',{},th('캐릭터','일반','리그','승','승률','우승')),
   h('tbody',{},...data.rows.map(r=>h('tr',{class:r.id==='@human'?'cl-me':'',onclick:()=>detail(r)},h('td',{},h('button',{class:'btn small',onclick:e=>{e.stopPropagation();detail(r);}},r.name)),...cells(r).map(x=>h('td',{class:'n'},x))))))),
  h('p',{class:'muted'},'기록 없는 캐릭터도 포함. 협력/솔로는 경쟁 승률에 섞지 않으며 동률 1위는 승리를 나눕니다. 정규리그·결선과 실제 일반 경기만 집계하고 공식 랭킹은 별도입니다.'));
}
export async function preseasonView(app,root,top){
 const {listSeasons}=await import('../core/super-league.js');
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

export async function rankingsView(app,root,top,th){
 const engine=await import('../core/super-league.js');
 const {competitionHistory}=await import('../core/career-projection.js');
 const data=competitionHistory(await engine.listSeasons(app.storage),app.characters,engine);
 const names=new Map(app.characters.map(c=>[c.id,c.name]));names.set('@human','나');
 const titles=new Map((app.allGames||app.games).map(g=>[g.id,g.name]));
 const panel=h('div',{}),sel=h('select',{'aria-label':'랭킹 종목',onchange:draw},h('option',{value:''},'종합 랭킹'),...[...data.disciplines.keys()].map(id=>h('option',{value:id},titles.get(id)||id)));
 const pct1=n=>n==null?'—':(n*100).toFixed(1)+'%',num=n=>n==null?'—':n.toFixed(1);
 function draw(){
  const total=!sel.value,rows=total?data.overall:data.disciplines.get(sel.value)||[];
  panel.replaceChildren(h('p',{class:'muted'},total?'종목별 점수의 동일 가중 평균. 2종 미만은 잠정 순위.':'해당 종목 공식 정규리그 8경기 이상부터 순위 등록.'),
   h('div',{class:'paper cl-scroll'},h('table',{class:'cl-table'},h('thead',{},th('순위','선수','경기',total?'종목':'승률','점수')),
    h('tbody',{},...rows.map(r=>h('tr',{class:r.id==='@human'?'cl-me':''},h('td',{},r.rank==null?'—':String(r.rank)+(total&&r.provisional?'*':'')),h('td',{},names.get(r.id)||r.id),h('td',{class:'n'},r.played),h('td',{class:'n'},total?r.titles:pct1(r.winRate)),h('td',{class:'n'},num(r.score))))))));
 }
 root.append(top('공식 랭킹','SUPER LEAGUE RANKINGS',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),sel,panel,h('p',{class:'muted'},'완료된 공식 시즌의 정규리그만 사용. 승점 3·2·1·0을 0~100으로 환산한 경기 평균이며 동률 평균 처리. 결선·일반·연습·프리시즌 제외. 동점은 승률, 이후 공동 순위. * 종합 잠정.'));
 draw();
}
export async function honorsView(app,root,top,th){
 const engine=await import('../core/super-league.js');
 const {competitionHistory}=await import('../core/career-projection.js');
 const data=competitionHistory(await engine.listSeasons(app.storage),app.characters,engine),names=new Map(app.characters.map(c=>[c.id,c.name]));names.set('@human','나');
 const name=id=>names.get(id)||id,titles=new Map((app.allGames||app.games).map(g=>[g.id,g.name])),counts=new Map();
 for(const x of data.honors)counts.set(x.champion,(counts.get(x.champion)||0)+1);
 const numbered=data.honors.slice().reverse(),no=new Map();for(const x of numbered){const n=(no.get(x.seriesId)||0)+1;no.set(x.seriesId,n);x.number=n;}
 root.append(top('명예의 전당','SUPER LEAGUE HALL OF FAME',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),
  h('section',{class:'paper cl-section'},h('h3',{},'최다 우승'),...([...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([id,n])=>h('div',{class:'row'},h('b',{class:'grow'},name(id)),h('span',{},n+'회'))))),
  h('h2',{},'역대 시즌'),...data.honors.map(x=>h('section',{class:'paper cl-section'},h('h3',{},(titles.get(x.gameId)||x.gameName||x.gameId)+' 시즌 '+x.number),h('small',{},String(x.completedAt).slice(0,10)),h('p',{},'챔피언 · '+name(x.champion)),h('p',{},'준우승 · '+name(x.runnerUp)+' / 3위 · '+name(x.third)),h('p',{},'정규리그 1위 · '+name(x.regularWinner)),h('div',{class:'cl-scroll'},h('table',{class:'cl-table'},h('thead',{},th('순위','선수','결선 승점')),h('tbody',{},...x.finalists.map(f=>h('tr',{},h('td',{},f.rank),h('td',{},name(f.id)),h('td',{class:'n'},f.points)))))))),
  data.honors.length?null:h('p',{class:'muted'},'완료된 공식 시즌이 없습니다.'));
}

export async function opponentsView(app,root,top,th){
 const {listSeasons}=await import('../core/super-league.js'),{headToHead}=await import('../core/career-projection.js');
 const [records,seasons]=await Promise.all([listRecords(app.storage),listSeasons(app.storage)]);
 const rows=headToHead(records,seasons,app.characters),names=new Map([['@human','나'],...app.characters.filter(c=>c.status!=='retired').map(c=>[c.id,c.name])]),games=new Map((app.allGames||app.games).map(g=>[g.id,g.name]));
 const a=h('select',{'aria-label':'기준 선수',onchange:draw},...[...names].map(([id,n])=>h('option',{value:id},n)));
 const gid=h('select',{'aria-label':'종목',onchange:draw},h('option',{value:''},'전체 종목'),...[...new Set(rows.map(r=>r.gameId))].map(id=>h('option',{value:id},games.get(id)||id)));
 const src=h('select',{'aria-label':'경기 유형',onchange:draw},h('option',{value:''},'전체 실전'),h('option',{value:'league'},'공식 슈퍼리그'),h('option',{value:'ordinary'},'일반 실전')),panel=h('div',{});
 function draw(){
  const sums=new Map();for(const r of rows)if(r.a===a.value&&(!gid.value||gid.value===r.gameId)&&(!src.value||src.value===r.source)){const v=sums.get(r.b)||{win:0,draw:0,loss:0};for(const k of ['win','draw','loss'])v[k]+=r[k];sums.set(r.b,v);}
  panel.replaceChildren(h('table',{class:'cl-table'},h('thead',{},th('상대','승','무','패','경기')),h('tbody',{},...[...names].filter(([id])=>id!==a.value).map(([id,n])=>{const v=sums.get(id)||{win:0,draw:0,loss:0};return h('tr',{},h('td',{},n),...['win','draw','loss'].map(k=>h('td',{class:'n'},v[k])),h('td',{class:'n'},v.win+v.draw+v.loss));}))));
 }
 root.append(top('상대 전적','HEAD TO HEAD',''),h('a',{class:'btn small',href:'#/records'},'← 기록'),h('div',{class:'row wrap'},a,gid,src),h('p',{class:'muted'},'같은 테이블에서 상대보다 높은 순위면 승, 동순위는 무. 협력·연습·프리시즌 제외.'),h('div',{class:'paper cl-scroll'},panel));draw();
}
