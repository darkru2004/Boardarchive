import {h,avatar,toast,fmtDate} from '../../sdk/src/ui.js';
import {listRecords} from '../../sdk/core/records.js';
import {loadCampaign,deleteCampaign} from '../../sdk/core/storage.js';
import {canResume} from '../../sdk/core/compat.js';
import {leagueStandings,cupProgress,availableSeasons,seasonOf,cupSlot,cupTagValid} from '../core/league.js';
import {launchGame} from './host.js';
const tiers={gold:'골드',silver:'실버',bronze:'브론즈',completed:'완주'};
const label={all:'전체 난이도',easy:'쉬움',normal:'보통',hard:'어려움',random:'무작위'};
const points=n=>n==null?'—':n.toFixed(1);
const percent=n=>n==null?'—':(n*100).toFixed(1)+'%';
const gameName=(app,id)=>(app.allGames||app.games).find(g=>g.id===id)?.name||id;
const node=(label,value)=>h('div',{class:'cl-stat'},h('small',{},label),h('strong',{},value));
function leagueTable(app,rows,qualified){
 return h('div',{class:'cl-scroll'},h('table',{class:'cl-table'},h('thead',{},h('tr',{},...['순위','멤버','판','게임','평균점','승률'].map(t=>h('th',{},t)))),h('tbody',{},...rows.map(r=>h('tr',{class:r.id==='@human'?'cl-me':'','data-member':r.id},
 h('td',{},qualified?r.rank:'—'),h('td',{},h('div',{class:'cl-member'},avatar(app,r.id==='@human'?null:r.id,30),h('span',{},r.name))),h('td',{},r.played),h('td',{},r.titles),h('td',{},points(r.mean)),h('td',{},percent(r.winRate)))))));
}
export async function clubLeagueView(app,root){
 const records=await listRecords(app.storage),current=seasonOf(),seasons=availableSeasons(records),content=h('div',{class:'cl-content'});
 let season=seasons.includes(app.clubSeason)?app.clubSeason:current,difficulty=Object.hasOwn(label,app.clubDifficulty)?app.clubDifficulty:'all';
 let busy=false,renderId=0;
 const render=async()=>{
  const token=++renderId,league=leagueStandings(records,app.characters,season,{difficulty}),cup=cupProgress(records,season);
  const me=league.rows.find(r=>r.id==='@human'),next=cup.next,entry=next?app.games.find(g=>g.id===next.gameId&&!g.retired):null;
  let save=null,compatible=false;
  if(next&&entry&&season===current){
   save=await loadCampaign(app.storage,entry.id,cupSlot(next));
   compatible=!!save&&save.data?.state!=null&&canResume(save,entry).ok&&save.slot===cupSlot(next)&&cupTagValid(save.data?.clubCup,entry.id,save.data?.seats)&&save.data.clubCup.season===next.season&&save.data.clubCup.round===next.round;
  }
  if(token!==renderId)return;
  const unsupported=!!next&&!!entry&&(next.count<entry.players.min||next.count>entry.players.max);
  const missing=next?.seats.some(s=>!s.human&&!app.characters.some(c=>c.id===s.characterId&&c.status!=='retired'));
  const start=async(ev)=>{
   if(busy)return;busy=true;ev.currentTarget.disabled=true;
   try{await launchGame(app,entry,next.seats,'normal',compatible?save:null,null,next);}
   catch(e){toast('컵 실행 오류: '+e.message);busy=false;ev.currentTarget.disabled=false;}
  };
  const cupAction=season!==current?h('p',{class:'cl-note'},'지난 시즌은 기록 열람만 가능합니다.'):
   cup.complete?h('p',{class:'cl-finish'},'10라운드 완료 · '+tiers[cup.medal]+' 컵'):
   !entry||missing||unsupported?h('p',{class:'cl-note'},'필요한 게임 또는 캐릭터가 현재 비활성 상태입니다.'):
   save&&!compatible?h('div',{class:'cl-action'},h('p',{},'저장된 컵 라운드의 호환 버전이 달라졌습니다.'),h('button',{class:'btn small',onclick:async()=>{if(busy)return;busy=true;try{if(globalThis.confirm('이 컵 라운드 저장만 삭제하고 다시 시작할까요?')){await deleteCampaign(app.storage,entry.id,cupSlot(next));await render();}}catch(e){toast(e.message)}finally{busy=false;}}},'컵 저장 초기화')):
   h('div',{class:'cl-action'},h('div',{},h('b',{},'다음 R'+next.round+' · '+gameName(app,next.gameId)),h('small',{},next.count+'인 · 지정 상대 · 컵 전용 기록')),h('button',{class:'btn go',onclick:start},compatible?'컵 이어하기':'컵 라운드 시작'));
  content.replaceChildren(
   h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('div',{},h('small',{},'MONTHLY LEAGUE'),h('h3',{},'월간 클럽 리그')),h('span',{},season)),
    h('div',{class:'cl-stats'},node('실전 대전',league.matches+'판'),node('내 순위',me.rank===null?'미등록':me.rank+'위'),node('내 평균점',points(me.mean)),node('순위 등록',league.ranked.length+'명')),
    h('label',{class:'cl-filter'},'난이도 ',h('select',{onchange:e=>{difficulty=e.target.value;app.clubDifficulty=difficulty;render().catch(e=>toast(e.message));}},...Object.entries(label).map(([id,name])=>h('option',{value:id,selected:id===difficulty},name)))),
    league.ranked.length?leagueTable(app,league.ranked,true):h('p',{class:'cl-note'},'5판 이상, 2개 이상 타이틀에 참가하면 순위에 등록됩니다.'),
    h('details',{class:'cl-pending'},h('summary',{},'순위 미등록 · '+league.pending.length+'명'),leagueTable(app,league.pending,false)),
    h('p',{class:'cl-note'},'실제 로컬 경쟁 기록만 사용. 순위 백분위 평균(0~100), 동률 중간 순위, 공동 1위 승점 분할. 상대·모드·인원은 다를 수 있어 공인 실력 순위가 아닙니다.')),
   h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('div',{},h('small',{},'CLUB CUP · V1'),h('h3',{},'월간 종합 컵')),h('span',{},cup.completed+'/10 R')),
    h('div',{class:'cl-stats'},node('종합 점수',points(cup.points)+' / 1000'),node('완료 라운드',cup.completed+' / 10'),node('컵 등급',cup.medal?tiers[cup.medal]:'진행 전·중')),
    h('div',{class:'cl-progress',role:'progressbar','aria-valuemin':0,'aria-valuemax':10,'aria-valuenow':cup.completed},h('i',{style:'width:'+cup.completed*10+'%'})),
    cupAction,h('div',{class:'cl-fixtures'},...cup.fixtures.map(f=>h('article',{class:'cl-fixture'+(f.result?' done':f.round===next?.round?' next':''),'data-round':f.round},
     h('div',{class:'cl-heading'},h('b',{},'R'+f.round+' · '+gameName(app,f.gameId)),h('span',{},f.result?points(f.result.points)+'점':f.round===next?.round?'다음':'대기')),
     h('div',{class:'cl-cast'},...f.seats.map(s=>h('span',{},s.human?'나':app.characters.find(c=>c.id===s.characterId)?.name||s.characterId))),
     h('small',{},f.result?'기록 '+f.result.rank+'위 · '+fmtDate(f.result.at):f.count+'인 · 지정 좌석')))),
    h('p',{class:'cl-note'},'5종 게임 각 2판, 총 10라운드. 지정 상대·좌석, 순서 고정. 기록 난이도는 보통으로 분류(일반 난이도 추첨과 다름). 게임 내부 변형 모드는 별도 제한하지 않습니다. 골드 750점 / 실버 600점 / 브론즈 450점. 첫 유효 완료 기록만 인정. 일반 게임은 컵에 산입되지 않습니다. 컵은 개인 점수 도전이며 AI끼리 별도 대전을 만들지 않습니다. 중단 후 재도전 가능, 자동 저장 지원 게임은 컵 전용 슬롯 사용.'))
  );
 };
 root.append(h('div',{class:'top'},h('div',{class:'brand'},'클럽 리그',h('small',{},'BOARD GAME CLUB'))),h('div',{class:'row cl-nav'},h('a',{class:'btn small',href:'#/records'},'← 기록'),h('label',{class:'cl-filter'},'시즌 ',h('select',{onchange:e=>{season=e.target.value;app.clubSeason=season;render().catch(e=>toast(e.message));}},...seasons.map(s=>h('option',{value:s,selected:s===season},s))))),content);
 await render();
}
