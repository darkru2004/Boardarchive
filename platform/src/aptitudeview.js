import {h} from '../../sdk/src/ui.js';
import {aptitudeRows} from '../core/aptitude.js';
const STATUS={'pilot':'예비 측정','stale':'재검증 필요','role-pilot':'역할별 검사','native-ai-pilot':'협상 전용 검사','smoke-only':'작동 확인','needs-headless-adapter':'검사기 연결 필요','pending':'측정 예정'};
const percent=x=>(x*100).toFixed(1)+'%';
// No game modules imported or simulations run while opening the album.
export async function getAptitude(app,fetcher=globalThis.fetch){
 if(app.aptitudeSnapshot)return app.aptitudeSnapshot;
 if(app.aptitudeLoading)return app.aptitudeLoading;
 app.aptitudeLoading=(async()=>{try{
  const r=await fetcher(new URL('../data/aptitude.json',import.meta.url));if(!r.ok)return null;
  const j=await r.json();if(j?.schemaVersion!==1||j.method!=='rank-percentile'||!j.games||typeof j.games!=='object'||Array.isArray(j.games))return null;
  app.aptitudeSnapshot=j;return j;
 }catch{return null;}finally{app.aptitudeLoading=null;}})();
 return app.aptitudeLoading;
}
export function aptitudePanel(app,characterId,snapshot){
 const rows=aptitudeRows(snapshot,app.games,characterId,app.charactersVersion),ready=rows.filter(r=>r.status==='measured'),pending=rows.filter(r=>r.status!=='measured');
 const panel=h('section',{class:'paper dex-aptitude','aria-label':'게임별 실측 적성'},
  h('div',{class:'da-heading'},h('div',{},h('div',{class:'da-kicker'},'GAME APTITUDE'),h('h3',{},'게임별 실측 적성')),h('span',{class:'da-count'},ready.length+' / '+rows.length+'종')),
  h('p',{class:'da-note'},'AI끼리의 자동 대전 성과 · 실제 플레이 전적 및 기본 실력과 별개'),
  ready.length?h('div',{class:'da-results'},...ready.map((r,i)=>h('article',{class:'da-item','data-game':r.id},
   h('div',{class:'da-item-head'},h('b',{},r.name),h('span',{class:'da-num'},r.metric.score.toFixed(1))),
   h('div',{class:'da-track',role:'meter','aria-label':r.name+' 순위 백분위','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':r.metric.score},
    h('i',{style:'width:'+r.metric.score+'%'}),h('span',{class:'da-mid','aria-hidden':'true'})),
   h('div',{class:'da-meta'},r.count+'인 기본 모드 · '+r.metric.played+'전',h('span',{},'승률 '+percent(r.metric.winRate)+' · 평균 '+r.metric.meanRank.toFixed(2)+'위'))))):h('p',{class:'da-empty'},snapshot?'현재 표시할 정식 측정 데이터가 없습니다.':'적성 데이터를 불러오지 못했습니다. 게임 및 도감은 정상 이용할 수 있습니다.'),
  ready.length?h('p',{class:'da-note'},'0~100 순위 백분위 · 50은 균등 성과 기준 · 높을수록 상대적으로 좋은 성과'):null,
  pending.length?h('details',{class:'da-pending'},h('summary',{},'측정 예정 및 재검증 '+pending.length+'종'),h('div',{class:'da-pending-list'},...pending.map(r=>h('div',{class:'da-pending-row','data-game':r.id},h('span',{},r.name),h('span',{},STATUS[r.status]||'측정 예정',r.games>0?' · 보고서 '+r.games+'판':''))))):null,
  h('p',{class:'da-note da-footer'},snapshot?'측정 스냅샷 '+snapshot.asOf+' · 생성 시 소스 확인. 이후 같은 버전의 코드 변경은 자동 검출하지 않음. 협동·순수 솔로는 제외.':'데이터 없이도 플레이에 영향 없음.'));
 return panel;
}
