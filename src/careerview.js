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
     h('tbody',{},...Object.entries(r.byGame).map(([id,g])=>h('tr',{},h('td',{},names.get(id)||id),...cells(g).map(x=>h('td',{class:'n'},x))))))),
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
