import {h,fmtDate} from '../../sdk/src/ui.js';
const pct=x=>x==null?'—':(x*100).toFixed(1)+'%';
const activeKinds=[['competitive','경쟁 전적'],['coop','협동 전적'],['role','역할 게임 전적']];
const stat=(label,value,sub)=>h('div',{class:'dm-stat'},h('small',{},label),h('strong',{},value),sub?h('span',{},sub):null);
function tierBar(exp,played){
 return h('div',{class:'dm-tier'},h('div',{class:'dm-tier-head'},h('b',{},exp.label),h('span',{},exp.next===null?'최고 경험 등급':played+' / '+exp.next+'전')),
 h('div',{class:'dm-track',role:'progressbar','aria-label':'다음 경험 등급 진행률','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(exp.progress*100)},h('i',{style:'width:'+Math.round(exp.progress*100)+'%'})),
 h('small',{},exp.next===null?'누적 '+played+'전':'다음 등급까지 '+exp.remaining+'전'));
}
function recent(b){
 return h('div',{class:'dm-recent'},h('small',{},'최근 '+b.recent.length+'전 · 오래된 순'),...b.recent.map((v,i)=>h('span',{class:'dm-result '+v,'aria-label':(i+1)+'번째 '+(v==='win'?'승리':'패배')},v==='win'?'승':'패')));
}
function detail(kind,b){
 if(!b.played)return null;
 const common=[stat(kind==='coop'?'클리어율':'승률',pct(b.winRate),b.wins+(kind==='coop'?'회 클리어':'승')+' / '+b.played+'전'),stat('최고 연속 '+(kind==='coop'?'클리어':'승리'),b.bestStreak+'회','현재 '+b.currentStreak+'회')];
 if(kind==='competitive')common.push(stat('평균 순위',b.meanRank.toFixed(2)+'위','기대 승률 '+pct(b.expected)),stat('나와의 상대 전적',b.behind+'승 '+b.tied+'무 '+b.ahead+'패','내 순위 기준'));
 if(kind==='role')common.push(stat('역할별 성과',Object.keys(b.roles).length+'종','공동 승리 포함'));
 return h('div',{class:'dm-kind','data-kind':kind},h('h4',{},activeKinds.find(x=>x[0]===kind)[1]),h('div',{class:'dm-grid'},...common),recent(b),
 kind==='role'&&Object.keys(b.roles).length?h('details',{class:'dm-role'},h('summary',{},'역할 ID별 세부 전적'),...Object.entries(b.roles).map(([id,r])=>h('div',{class:'dm-role-row'},h('span',{},id),h('span',{},r.wins+'승 / '+r.played+'전')))):null);
}
export function masteryPanel(app,profile){
 const catalog=app.allGames||app.games;
 const rows=Object.entries(profile.byGame).sort((a,b)=>b[1].played-a[1].played||b[1].lastAt.localeCompare(a[1].lastAt)||a[0].localeCompare(b[0]));
 return h('section',{class:'paper dex-mastery','aria-label':'실전 전적 및 숙련도'},
 h('div',{class:'dm-heading'},h('div',{},h('div',{class:'dm-kicker'},'PLAY HISTORY'),h('h3',{},'실전 전적 및 숙련도')),h('span',{class:'dm-pill'},profile.experience.label)),
 h('p',{class:'dm-note'},'이 기기의 완료된 플레이 기록 기반 · 실측 적성 및 AI 실력과 별개'),
 h('div',{class:'dm-grid'},stat('함께한 게임',profile.played+'전'),stat('경험한 타이틀',profile.gamesPlayed+'종'),stat('최근 플레이',profile.lastAt?fmtDate(profile.lastAt):'기록 없음')),
 tierBar(profile.experience,profile.played),
 profile.played?h('div',{class:'dm-sections'},...activeKinds.map(([kind])=>detail(kind,profile[kind]))):h('p',{class:'dm-empty'},'아직 함께 완료한 게임이 없습니다. 첫 게임부터 경험이 쌓입니다.'),
 rows.length?h('details',{class:'dm-games'},h('summary',{},'게임별 숙련도 및 전적 · '+rows.length+'종'),h('div',{class:'dm-game-list'},...rows.map(([id,g])=>{
  const e=catalog.find(x=>x.id===id);
  return h('article',{class:'dm-game','data-game':id},h('div',{class:'dm-game-head'},h('b',{},e?.name||id),h('span',{},g.experience.label+' · '+g.played+'전'+(e?.retired?' · 개발 중단':''))),
   tierBar(g.experience,g.played),
   ...activeKinds.filter(([k])=>g[k].played).map(([k,label])=>h('div',{},h('div',{class:'dm-game-line'},h('span',{},label),h('span',{},g[k].wins+(k==='coop'?'회 클리어':'승')+' / '+g[k].played+'전 · '+pct(g[k].winRate))),k==='competitive'?h('div',{class:'dm-game-line'},h('span',{},'평균 '+g[k].meanRank.toFixed(2)+'위'),h('span',{},'내 전적 '+g[k].behind+'승 '+g[k].tied+'무 '+g[k].ahead+'패')):null,recent(g[k]))),
   h('small',{},'최근 '+fmtDate(g.lastAt)));
 }))):null,
 h('p',{class:'dm-note dm-footer'},'숙련도는 완료 판수에 따른 경험 등급이며 승률이나 능력 보정이 아닙니다. 중도 대타·멀티플레이 손님은 제외. 기존 백업 기록으로 자동 복원.'));
}
