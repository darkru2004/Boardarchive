import {h,avatar,modal,toast,fmtDate,downloadJson} from './ui.js';
import {uuid} from '../core/schema.js';
import {seasonClasses} from '../core/career.js';
import {eligibleGames,SL_GAMES,HUMAN,createSeason,createMixedSeason,matchGameId,validateSeasonBackup,restoreSeasonBackup,listSeasons,putSeason,seasonSession,checkSeasonGame,loadLeagueGame,loadSeason,makeLeagueRng,leagueSeats,stageOf,standings,semifinalRows,finalRows,humanFixture,pendingFixtures,currentFixtures,labelOf} from '../core/super-league.js';
import {launchGame} from './host.js';
const stageName={league:'정규리그',semi:'준결승',final:'결승',complete:'시즌 종료'};
const route='#/records/super-league';
const head=(title,value)=>h('div',{class:'cl-stat'},h('small',{},title),h('strong',{},value));
const point=x=>Number.isInteger(x)?String(x):x.toFixed(1);
function roundName(r){return r<=10?'MD '+r:r<=12?'준결승 '+(r-10)+'차전':r<=14?'결승 '+(r-12)+'차전':'완료';}
function matchRows(s,round,progress={},liveMatchId=null){
 return s.matches.filter(m=>m.round===round).map(m=>h('article',{class:'cl-fixture'+(m.result?' done':m.ids.includes(HUMAN)?' next':'')},
  h('div',{class:'cl-heading'},h('b',{},'테이블 '+m.table+(m.gameId?' · '+(s.disciplines?.find(g=>g.id===m.gameId)?.name||m.gameId):'')+(m.ids.includes(HUMAN)?' · 내 경기':'')),h('span',{},m.result?'종료':(m.id===liveMatchId||progress[m.id]!=null)?'진행 중':'대기')),
  ...m.ids.map((id,seat)=>{const r=m.result?.ranking.find(p=>p.seat===seat);return h('div',{style:'display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 0;'+(id===HUMAN?'font-weight:800;':'')},h('span',{},(seat+1)+' · '+labelOf(s,id)),h('b',{},r?r.rank+'위'+(r.score==null?'':' · '+r.score+'점'):'—'));}),
  h('small',{},m.result?.summary||(progress[m.id]!=null?progress[m.id]+'행동 처리':'결과 확정 전'))));
}
function table(app,s,rows,regular=false){
 return h('div',{class:'cl-scroll'},h('table',{class:'cl-table','aria-label':regular?'정규리그 50인 순위':'결선 순위'},
  h('thead',{},h('tr',{},...['순위','선수','포트','경기','승','승점'].map(t=>h('th',{},t)))),
  h('tbody',{},...rows.map(r=>h('tr',{class:r.id===HUMAN?'cl-me':'',style:regular&&r.rank===16?'border-bottom:2px solid #507a69':null},h('td',{},r.rank),h('td',{},h('div',{class:'cl-member'},avatar(app,r.id===HUMAN?null:r.id,26),h('span',{},labelOf(s,r.id)))),h('td',{},s.pots.findIndex(p=>p.includes(r.id))+1),h('td',{},r.played),h('td',{},point(r.wins)),h('td',{},h('b',{},point(r.points))))))));
}
// One background worker per active round, independent of rendering. Results persist individually.
// If the page is left, unfinished jobs restart from their original seeds; finished tables never reroll.
function runBots(session,entries,onProgress){
 const jobs=pendingFixtures(session.state).filter(m=>!m.ids.includes(HUMAN));
 if(!jobs.length)return {promise:Promise.resolve(true),stop(){}};
 let worker,closed=false,chain=Promise.resolve(),resolve,reject;
 const promise=new Promise((res,rej)=>{resolve=res;reject=rej;});
 const finish=(ok,error)=>{if(closed)return;closed=true;worker?.terminate();chain.then(()=>error?reject(error):resolve(ok),reject);};
 try{
  worker=new Worker(new URL('../core/super-league-worker.js',import.meta.url),{type:'module'});
  worker.onerror=e=>{e.preventDefault?.();finish(false,new Error(e.message||'시뮬레이션 Worker 오류'));};
  worker.onmessage=({data:m})=>{
   if(closed)return;
   if(m.type==='result'){chain=chain.then(()=>session.settle(m.id,m.result,{source:'bot',steps:m.steps}));chain.catch(e=>finish(false,e));}
   else if(m.type==='progress')onProgress(m.jobs);
   else if(m.type==='done')finish(true);
   else if(m.type==='error')finish(false,new Error(m.message));
  };
  worker.postMessage({entries:entries.map(({id,file,version,compatVersion,players,mode})=>({id,file,version,compatVersion,players,mode})),season:session.state,matches:jobs});
 }catch(e){finish(false,e);}
 return {promise,stop(){finish(false);}};
}
export async function superLeagueView(app,root){
 const games=eligibleGames(app.games),content=h('div',{class:'cl-content super-league'}),roundPanel=h('div',{});let history=await listSeasons(app.storage);
 let session=null,busy=false,ctl=null,liveModal=null,liveBody=null,liveButton=null,liveRound=0,progress={},selectedRound=0,notice='',stopped=false,drained=Promise.resolve(),liveMatchId=null;
 const setNotice=e=>{notice=String(e?.message||e);toast(notice);};
 const open=s=>{session=seasonSession(app.storage,s,changed);selectedRound=Math.min(14,s.round);progress={};notice='';render();};
 function changed(s){if(selectedRound===s.round-1)selectedRound=Math.min(14,s.round);history=[s,...history.filter(x=>x.id!==s.id)].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));if(root.isConnected)render();refreshLive();}
 function refreshLive(){
  const s=session?.state;if(!s||!liveRound)return;const ms=s.matches.filter(m=>m.round===liveRound),done=ms.filter(m=>m.result).length;
  if(liveButton)liveButton.textContent='슈퍼리그 · '+done+'/'+ms.length+' 완료';
  if(liveBody?.isConnected){const me=standings(s).find(r=>r.id===HUMAN);liveBody.replaceChildren(h('p',{},roundName(liveRound)+' · '+done+'/'+ms.length+' 경기 종료'+(me?' · 내 정규리그 '+me.rank+'위':'')),h('div',{class:'cl-fixtures'},...matchRows(s,liveRound,progress,liveMatchId)),notice?h('p',{class:'cl-note'},notice):null);}
 }
 function showLive(){if(liveModal)liveModal.close();liveBody=h('div',{});liveModal=modal([h('h3',{},'동시 경기 현황'),liveBody,h('button',{class:'btn go',onclick:()=>liveModal?.close()},'닫기')],{onClose:()=>{liveModal=null;liveBody=null;}});refreshLive();}
 function updateProgress(jobs){progress=Object.fromEntries(jobs.map(x=>[x.id,x.steps]));if(root.isConnected&&session){const s=session.state;roundPanel.replaceChildren(...matchRows(s,selectedRound,progress));}refreshLive();}
 function stop(){stopped=true;const old=ctl;old?.stop();ctl=null;liveModal?.close();liveButton=null;drained=Promise.resolve(old?.promise).catch(()=>{}).then(()=>session?.drain());return drained;}
 async function botsOnly(entries){
  const cleanup=()=>stop();app.activeGameCleanup=cleanup;stopped=false;busy=true;render();
  try{while(!stopped&&session.state.round<=14&&!humanFixture(session.state)){progress={};ctl=runBots(session,entries,updateProgress);if(!await ctl.promise)break;ctl=null;}}
  catch(e){setNotice(e);}finally{ctl=null;busy=false;if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;if(root.isConnected)render();}
 }
 async function play(entries){
  if(busy)return;const latest=await loadSeason(app.storage,session.state.id);if(!latest)throw Error('시즌 저장 없음');session=seasonSession(app.storage,latest,changed);for(const e of entries)checkSeasonGame(session.state,e);const m=humanFixture(session.state);
  if(!m)return botsOnly(entries);
  const entry=entries.find(e=>e.id===matchGameId(session.state,m));checkSeasonGame(session.state,entry,m);
  busy=true;stopped=false;notice='';progress={};liveRound=m.round;liveMatchId=m.id;render();
  try{
   const s=session.state,cp=s.checkpoint?.matchId===m.id?s.checkpoint:null;
   if(cp){const mod=await loadLeagueGame(entry);if(mod.isOver(cp.state)){await session.settle(m.id,mod.result(cp.state),{source:'human'});busy=false;render();return;}}
   const rng=makeLeagueRng(cp?cp.rngState:m.seed);
   const superMatch={season:s,match:m,rng,resumeState:cp?.state||null,
    save:(state,rngState)=>session.saveCheckpoint(m.id,state,rngState),
    settle:result=>session.settle(m.id,result,{source:'human'}),
    stop,drain:()=>drained,showStatus:showLive,bindStatus:el=>{liveButton=el;refreshLive();}};
   await launchGame(app,entry,leagueSeats(m),null,null,null,null,superMatch);
   if(stopped||!document.body.classList.contains('playing')||session.state.round!==m.round){busy=false;return;}
   ctl=runBots(session,entries,updateProgress);
   ctl.promise.catch(e=>{setNotice(e);refreshLive();});
  }catch(e){stop();setNotice(e);busy=false;if(root.isConnected)render();else app.render().catch(()=>{});}
 }
 async function importSeason(file){
  if(!file||busy)return;busy=true;
  try{
   const obj=JSON.parse(await file.text());
   const seasons=validateSeasonBackup(Array.isArray(obj)?obj:obj?.data?.superLeague||[obj]);
   const result=await restoreSeasonBackup(app.storage,seasons);
   history=await listSeasons(app.storage);busy=false;
   if(history.length)open(history.find(s=>s.id===seasons[0]?.id)||history[0]);else render();
   toast('시즌 가져오기 · 추가 '+result.added+' · 갱신 '+result.advanced+' · 보존 '+result.kept+' · 충돌 '+result.conflict);
  }catch(e){busy=false;setNotice(e);render();}
 }
 async function makeNew(gameId,secondId,human,recordClass){
  if(busy)return;busy=true;try{
   const entry=games.find(g=>g.id===gameId);if(!entry)throw Error('종목 선택 필요');
   const classes=seasonClasses(history),prior=history.find(s=>s.gameId===gameId&&s.round===15&&classes.get(s.id)==='official');
   const seed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0],args={id:uuid(),entry,characters:app.characters,human,seed,prior};
   const second=games.find(g=>g.id===secondId);const s=secondId?createMixedSeason({...args,entries:[entry,second]}):createSeason(args);
   s.recordClass=recordClass==='practice'?'practice':'official';
   await putSeason(app.storage,s);history.unshift(s);busy=false;open(s);
  }catch(e){busy=false;setNotice(e);render();}
 }
 function render(){
  const s=session?.state,gameSelect=h('select',{'aria-label':'4인 추천 종목'},...games.map(g=>h('option',{value:g.id},g.name))),humanSelect=h('select',{'aria-label':'참가 방식'},h('option',{value:'human'},'나 + 봇 49명'),h('option',{value:'bots'},'봇 50명'));
  const secondSelect=h('select',{'aria-label':'종합 리그 두 번째 종목'},h('option',{value:''},'단일 종목'),...games.map(g=>h('option',{value:g.id},'종합 + '+g.name)));
  const classes=seasonClasses(history),recordSelect=h('select',{'aria-label':'기록 구분'},h('option',{value:'official'},'공식 시즌'),h('option',{value:'practice'},'연습 시즌 (통산 제외)'));
  const historySelect=h('select',{'aria-label':'시즌 선택',onchange:e=>{const next=history.find(x=>x.id===e.target.value);if(next&&!busy)open(next);},disabled:busy},h('option',{value:'',selected:!s,disabled:true},'시즌 선택'),...history.map(x=>h('option',{value:x.id,selected:x.id===s?.id},x.gameName+' · '+({official:'공식',practice:'연습',preseason:'프리시즌'}[classes.get(x.id)]||'미분류')+' · '+fmtDate(x.createdAt)+(x.round===15?' · 완료':' · '+roundName(x.round)))));
  const setup=h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('h3',{},'새 시즌'),h('span',{},'50인 · 4인전')),h('div',{class:'row wrap'},gameSelect,secondSelect,humanSelect,recordSelect,h('button',{class:'btn go',disabled:busy||!games.length,onclick:()=>makeNew(gameSelect.value,secondSelect.value,humanSelect.value==='human',recordSelect.value)},'시즌 생성')),h('p',{class:'cl-note'},'단일 또는 2종목 종합. 종합 정규리그는 각 4판, 종목별 좌석 1회씩. 결선은 각 종목 1판. 인간 참가 시 중위 시드 1명을 대체합니다.'),h('label',{class:'btn small'},'시즌 JSON 가져오기',h('input',{type:'file',accept:'.json,application/json',disabled:busy,style:'max-width:180px',onchange:e=>importSeason(e.target.files[0])})),history.length?h('div',{class:'row'},historySelect,h('button',{class:'btn small',disabled:busy||!s,onclick:()=>downloadJson(session.state,'super-league-'+session.state.id+'.json')},'시즌 JSON')):null);
  if(!s){content.replaceChildren(setup,notice?h('p',{class:'cl-note'},notice):null);return;}
  const entries=(s.disciplines?.map(g=>g.id)||[s.gameId]).map(id=>games.find(g=>g.id===id));let compatible=true;try{for(const e of entries)checkSeasonGame(s,e);}catch{compatible=false;}
  const done=s.matches.filter(m=>m.result).length,regular=standings(s),me=regular.find(r=>r.id===HUMAN),m=humanFixture(s),stage=stageOf(s.round),final=finalRows(s),champ=s.round===15?final[0]:null;
  const action=s.round===15?h('p',{class:'cl-finish'},'시즌 챔피언 · '+labelOf(s,champ.id)):!compatible?h('p',{class:'cl-note'},'종목 버전 변경으로 열람만 가능합니다.'):
   h('button',{class:'btn go',disabled:busy,onclick:()=>play(entries).catch(e=>{setNotice(e);busy=false;render();})},busy?'자동 경기 진행 중':m?(s.checkpoint?'내 경기 이어하기':'내 경기 시작'):'자동 경기 진행');
  const finish=s.round>=11?h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('h3',{},'결선'),h('span',{},stageName[stage])),
    ...semifinalRows(s).map((rows,i)=>h('details',{open:s.round<=12},h('summary',{},'준결승 '+(i+1)+'조'+(s.round>=13?' · '+labelOf(s,rows[0].id)+' 진출':'')),table(app,s,rows))),
    final.length?h('div',{},h('h4',{},'결승'),table(app,s,final)):null):null;
  roundPanel.className='cl-fixtures';roundPanel.replaceChildren(...matchRows(s,selectedRound,progress));
  content.replaceChildren(setup,
   h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('div',{},h('small',{},'SUPER LEAGUE · V1'),h('h3',{},s.gameName)),h('b',{},stageName[stage])),
    h('div',{class:'cl-stats'},head('대회 진행',done+'/110'),head('현재 라운드',roundName(s.round)),head('내 순위',me?me.rank+'위':'봇 전용'),head('내 정규리그 경기',me?me.played+'/8':'—')),
    h('div',{class:'cl-progress',role:'progressbar','aria-valuemin':0,'aria-valuemax':110,'aria-valuenow':done},h('i',{style:'width:'+done/110*100+'%'})),
    s.round>=11?h('p',{},'정규리그 우승 · '+labelOf(s,regular[0].id)):null,action,
    m?h('p',{},'내 종목 · '+(s.disciplines?.find(g=>g.id===m.gameId)?.name||s.gameName)+' / 상대 · '+m.ids.filter(id=>id!==HUMAN).map(id=>labelOf(s,id)).join(' · ')):null,
    s.human&&s.omitted?h('small',{},'이번 시즌 제외 캐릭터 · '+labelOf(s,s.omitted)):null,
    m&&!SL_GAMES[matchGameId(s,m)]?.resume?h('small',{},'이 게임은 판 중 저장 미지원: 중단하면 내 경기만 처음부터 재개. 완료한 타 경기는 보존.'):null,
    notice?h('p',{class:'cl-note'},notice):null),
   h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('h3',{},'경기 일정 및 결과'),h('select',{'aria-label':'라운드 선택',onchange:e=>{selectedRound=Number(e.target.value);roundPanel.replaceChildren(...matchRows(s,selectedRound,progress));}},...Array.from({length:Math.min(14,Math.max(10,s.round))},(_,i)=>h('option',{value:i+1,selected:i+1===selectedRound},roundName(i+1))))),roundPanel),
   finish,
   h('section',{class:'paper cl-section'},h('div',{class:'cl-heading'},h('h3',{},'통합 순위 · 50명'),h('span',{},'상위 16명 진출')),table(app,s,regular,true),h('p',{class:'cl-note'},'정규리그 8경기, 서로 다른 상대 24명, 좌석별 2회. 승점 3·2·1·0 (동률 평균). 동점: 승리→상대 승점 합→2위→시드. 결선 동점은 정규리그 순위 우선. 결선 좌석은 2칸 교대.')),
   h('details',{class:'paper cl-section'},h('summary',{},'시드 / 포트 확인'),h('p',{},s.seedBasis==='previous'?'직전 완료 시즌 순위 우선':'첫 시즌 게임별 실력 시드'),...s.pots.map((p,i)=>h('p',{},'POT '+(i+1)+' · '+p.map(id=>labelOf(s,id)).join(' · ')))),
   h('p',{class:'cl-note'},'모든 AI 경기는 실제 게임 엔진을 사용합니다. 다른 화면으로 이동하면 진행 중인 자동 경기만 중단되며 동일 시드로 재개합니다. 공식 슈퍼리그 결과는 커리어에 집계됩니다. 연습·프리시즌 및 일반 업적은 별도 관리합니다.'));
 }
 root.append(h('div',{class:'top'},h('div',{class:'brand'},'슈퍼리그',h('small',{},'BOARD ARCHIVE SUPER LEAGUE'))),h('a',{class:'btn small',href:'#/records'},'← 기록'),content);
 if(history.length)open(history[0]);else render();
}
