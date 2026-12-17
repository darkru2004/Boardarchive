// Super League V1: separate, local, deterministic competition. No game rules or regular records changed.
import {traitsFor} from './characters.js';
import {makeRng} from './rng.js';
import {buildPlayers,randomAware} from './runner.js';
export const SL_KEY='superLeague.v1.';
export const HUMAN='@human';
// BGG community recommended ranges verified 2026-12-16, not simply supported player counts.
// Explicit file allowlist: only default-mode, competitive engines with tested headless adapters.
export const SL_GAMES=Object.freeze({
 azul:{file:'azul.js',bgg:230802,recommended:[2,3,4],resume:true},
 skyjo:{file:'skyjo.js',bgg:204135,recommended:[2,3,4,5,6],resume:true},
 sushigo:{file:'sushigo.js',bgg:133473,recommended:[3,4,5],resume:false},
 'six-nimmt':{file:'6-nimmt.js',bgg:432,recommended:[3,4,5,6,7,8,9,10],resume:false},
 flip7:{file:'flip7.js',bgg:420087,recommended:[3,4,5,6,7,8,9],resume:true},
 lama:{file:'lama.js',bgg:266083,recommended:[3,4,5,6],resume:true},
 'point-salad':{file:'point-salad.js',bgg:274960,recommended:[2,3,4,5,6],resume:true},
 ohanami:{file:'ohanami.js',bgg:270314,recommended:[2,3,4],resume:false},
 nothanks:{file:'nothanks-revival.js',bgg:12942,recommended:[3,4,5,6,7],resume:false}
});
export const eligibleGames=games=>games.filter(g=>!g.retired&&!g.test&&g.mode!=='coop'&&g.players?.min<=4&&g.players?.max>=4&&SL_GAMES[g.id]?.file===g.file&&SL_GAMES[g.id].recommended.includes(4));
export async function loadLeagueGame(entry){
 const a=SL_GAMES[entry.id];if(!a||a.file!==entry.file)throw Error('슈퍼리그 미지원 종목');
 const m=(await import(new URL('../games/'+a.file,import.meta.url))).default;
 if(m.meta.id!==entry.id||m.meta.version!==entry.version||m.meta.players.min>4||m.meta.players.max<4||!['newGame','botChoose','legalMoves','applyMove','isOver','result','currentSeat','mount'].every(k=>typeof m[k]==='function'))throw Error('종목 버전 또는 엔진 불일치');
 return randomAware(m);
}
// One round base. Cyclic shifts within each pot make 100 tables; no opponent repeats.
const BASE=[[[4,0],[0,6],[1,4],[0,5]],[[0,8],[2,2],[0,2],[3,3]],[[1,3],[1,2],[0,9],[2,1]],[[3,9],[1,9],[4,4],[1,5]],[[1,7],[2,4],[2,8],[3,2]],[[0,0],[4,8],[2,5],[2,7]],[[2,0],[3,7],[3,6],[4,9]],[[3,1],[0,1],[3,4],[1,8]],[[4,6],[3,5],[4,3],[0,7]],[[2,3],[4,1],[1,1],[4,5]]];
const fixture=(seed,round,table,ids)=>({id:'R'+round+'T'+table,round,table,ids,seed:((seed+Math.imul(round*17+table,0x9e3779b9))>>>0),result:null});
export function leagueFixtures(pots,seed){
 if(pots.length!==5||pots.some(p=>p.length!==10)||new Set(pots.flat()).size!==50)throw Error('50명/5포트 필요');
 const out=[];for(let r=0;r<10;r++)BASE.forEach((a,i)=>out.push(fixture(seed,r+1,i+1,a.map(([p,j])=>pots[p][(j+r)%10]))));
 verifyFixtures(pots,out);return out;
}
export function verifyFixtures(pots,matches){
 const ids=pots.flat(),pot=new Map(ids.map((id,i)=>[id,Math.floor(i/10)])),rows=new Map(ids.map(id=>[id,{played:0,seats:[0,0,0,0],opponents:new Set(),byPot:[0,0,0,0,0]}]));
 if(matches.length!==100)throw Error('정규리그 100경기 필요');
 for(let r=1;r<=10;r++){
  const round=matches.filter(m=>m.round===r);if(round.length!==10||new Set(round.flatMap(m=>m.ids)).size!==40)throw Error('라운드 중복');
  for(const m of round){if(m.ids.length!==4)throw Error('4인 아님');m.ids.forEach((id,s)=>{const v=rows.get(id);if(!v)throw Error('미등록 선수');v.played++;v.seats[s]++;for(const other of m.ids)if(other!==id){if(v.opponents.has(other))throw Error('상대 중복');v.opponents.add(other);v.byPot[pot.get(other)]++;}});}
 }
 for(const [id,v] of rows)if(v.played!==8||v.seats.some(x=>x!==2)||v.opponents.size!==24||v.byPot.some((x,p)=>x!==(p===pot.get(id)?4:5)))throw Error('대진 불균형');
 return true;
}
export function makeLeagueRng(seed){
 let state=seed>>>0;const next=()=>{state=(state+0x6D2B79F5)>>>0;let t=Math.imul(state^(state>>>15),1|state);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
 const int=n=>Math.floor(next()*n);
 return {next,int,chance:p=>next()<p,pick:a=>a[int(a.length)],shuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=int(i+1);[r[i],r[j]]=[r[j],r[i]];}return r;},snapshot:()=>state};
}
export function createSeason({id,entry,characters,human=false,seed,prior=null,at=new Date().toISOString()}){
 if(!eligibleGames([entry]).length)throw Error('4인 추천·검증 종목이 아닙니다');
 const roster=characters.filter(c=>c.status!=='retired').map(c=>({id:c.id,name:c.name,color:c.color,initial:c.initial,status:'active',traits:traitsFor(c,entry.id),relations:structuredClone(c.relations||[]),gameTweaks:{}}));
 if(roster.length!==50||new Set(roster.map(c=>c.id)).size!==50)throw Error('V1은 활성 캐릭터 정확히 50명 필요');
 const rng=makeRng(seed),ordered=rng.shuffle(roster).sort((a,b)=>b.traits.skill-a.traits.skill);
 const base=new Map(ordered.map((c,i)=>[c.id,i])),previous=prior?.round===15&&prior.gameId===entry.id?new Map(standings(prior).map((x,i)=>[x.id,i])):null;
 if(previous)ordered.sort((a,b)=>(previous.get(a.id)??base.get(a.id))-(previous.get(b.id)??base.get(b.id)));
 const order=ordered.map(c=>c.id);let omitted=null;
 if(human){const i=20+rng.int(10);omitted=order[i];order[i]=HUMAN;}
 const pots=Array.from({length:5},(_,i)=>rng.shuffle(order.slice(i*10,i*10+10)));
 return {v:1,id,gameId:entry.id,gameFile:entry.file,gameName:entry.name,gameVersion:entry.version,compatVersion:entry.compatVersion??1,createdAt:at,seed:seed>>>0,human,omitted,roster,pots,seedOrder:order,seedBasis:previous?'previous':'skill',round:1,matches:leagueFixtures(pots,seed),checkpoint:null};
}
// Mixed V1: fixed table parity and seat permutations, each player plays each title four times,
 // once in each seat. Opponents and regular schedule retain all V1 invariants.
const MIX_SEATS=[[0,1,2,3],[0,1,2,3],[0,1,2,3],[0,1,2,3],[1,2,3,0],[1,0,2,3],[1,2,0,3],[3,0,2,1],[3,0,2,1],[0,1,2,3]];
export const matchGameId=(s,m)=>m?.gameId||s.gameId;
export const matchRoster=(s,m)=>s.disciplineRosters?.[matchGameId(s,m)]||s.roster;
export function mixedFixtures(pots,seed,ids){
 if(ids.length!==2||new Set(ids).size!==2)throw Error('서로 다른 두 종목 필요');
 const matches=leagueFixtures(pots,seed).map(m=>({...m,gameId:ids[(m.table-1)%2],ids:MIX_SEATS[m.table-1].map(i=>m.ids[i])}));
 verifyMixedFixtures(pots,matches,ids);return matches;
}
export function verifyMixedFixtures(pots,matches,ids){
 verifyFixtures(pots,matches);
 const rows=new Map(pots.flat().map(id=>[id,ids.map(()=>[0,0,0,0])]));
 for(const m of matches){const i=ids.indexOf(m.gameId);if(i<0)throw Error('혼합 종목 오류');m.ids.forEach((id,seat)=>rows.get(id)[i][seat]++);}
 if([...rows.values()].some(g=>g.some(seats=>seats.some(n=>n!==1))))throw Error('종목/좌석 불균형');return true;
}
export function createMixedSeason({id,entries,characters,human=false,seed,at=new Date().toISOString()}){
 if(entries.length!==2||new Set(entries.map(g=>g.id)).size!==2||eligibleGames(entries).length!==2)throw Error('서로 다른 검증 종목 2개 필요');
 const ordered=entries.slice().sort((a,b)=>a.id.localeCompare(b.id));
 const cards=characters.map(c=>({...c,traits:{...c.traits,skill:ordered.reduce((n,g)=>n+traitsFor(c,g.id).skill,0)/2},gameTweaks:{}}));
 const s=createSeason({id,entry:ordered[0],characters:cards,human,seed,at});
 s.gameId='mixed';s.gameName='종합 · '+ordered.map(g=>g.name).join(' / ');s.gameFile='';s.gameVersion='mixed-v1';s.compatVersion=1;
 s.disciplines=ordered.map(g=>({id:g.id,file:g.file,name:g.name,version:g.version,compatVersion:g.compatVersion??1}));
 s.disciplineRosters=Object.fromEntries(ordered.map(g=>[g.id,characters.filter(c=>c.status!=='retired').map(c=>({id:c.id,name:c.name,color:c.color,initial:c.initial,status:'active',traits:traitsFor(c,g.id),relations:structuredClone(c.relations||[]),gameTweaks:{}}))]));
 s.matches=mixedFixtures(s.pots,s.seed,s.disciplines.map(g=>g.id));return s;
}
export const stageOf=r=>r<=10?'league':r<=12?'semi':r<=14?'final':'complete';
export const currentFixtures=s=>s.matches.filter(m=>m.round===s.round);
export const pendingFixtures=s=>currentFixtures(s).filter(m=>!m.result);
export const humanFixture=s=>pendingFixtures(s).find(m=>m.ids.includes(HUMAN))||null;
export const leagueSeats=m=>m.ids.map((id,seat)=>({seat,human:id===HUMAN,characterId:id===HUMAN?null:id}));
export const labelOf=(s,id)=>id===HUMAN?'나':s.roster.find(c=>c.id===id)?.name||id;
export function checkSeasonGame(s,entry,m=null){
 const saved=s.disciplines?s.disciplines.find(g=>g.id===(m?matchGameId(s,m):entry?.id)):{id:s.gameId,file:s.gameFile,version:s.gameVersion,compatVersion:s.compatVersion};
 if(!entry||!saved||!eligibleGames([entry]).length||entry.id!==saved.id||entry.file!==saved.file||entry.version!==saved.version||(entry.compatVersion??1)!==saved.compatVersion)throw Error('종목 버전이 변경되었습니다. 기존 시즌은 열람만 가능');
 return true;
}
export function normalizeResult(result){
 const a=result?.ranking;if(result?.coop||!Array.isArray(a)||a.length!==4||new Set(a.map(x=>x.seat)).size!==4||a.some(x=>!Number.isInteger(x.seat)||x.seat<0||x.seat>3||!Number.isInteger(x.rank)||x.rank<1||x.rank>4||(x.score!=null&&!Number.isFinite(x.score))))throw Error('4인 경쟁 순위 결과 오류');
 const ranks=a.map(x=>x.rank).sort((x,y)=>x-y);if(ranks.some(x=>x!==ranks.indexOf(x)+1))throw Error('동률 순위 형식 오류');
 return {ranking:a.map(x=>({seat:x.seat,rank:x.rank,score:x.score??null})).sort((a,b)=>a.seat-b.seat),summary:String(result.summary||'').slice(0,300)};
}
export function standings(s,matches=s.matches.filter(m=>m.round<=10),ids=s.seedOrder,tieOrder=s.seedOrder){
 const rows=new Map(ids.map(id=>[id,{id,played:0,points2:0,wins:0,seconds:0,opponents:[],sos:0}]));
 for(const m of matches)if(m.result){const a=m.result.ranking;for(const x of a){const id=m.ids[x.seat],row=rows.get(id);if(!row)continue;const tie=a.filter(y=>y.rank===x.rank).length;row.played++;row.points2+=2*(4-x.rank)-(tie-1);if(x.rank===1)row.wins+=1/tie;if(x.rank<=2&&x.rank+tie-1>=2)row.seconds+=1/tie;row.opponents.push(...m.ids.filter(other=>other!==id));}}
 for(const row of rows.values())row.sos=row.opponents.reduce((v,id)=>v+(rows.get(id)?.points2||0),0);
 const tie=new Map(tieOrder.map((id,i)=>[id,i]));
 const regular=matches.every(m=>m.round<=10);
 return [...rows.values()].sort((a,b)=>b.points2-a.points2||b.wins-a.wins||(regular?(b.sos-a.sos||b.seconds-a.seconds):0)||(tie.get(a.id)??99)-(tie.get(b.id)??99)).map((r,i)=>({...r,rank:i+1,points:r.points2/2}));
}
export function semifinalGroups(s){
 const ids=standings(s).slice(0,16).map(x=>x.id);
 return [[0,7,8,15],[1,6,9,14],[2,5,10,13],[3,4,11,12]].map(g=>g.map(i=>ids[i]));
}
export function semifinalRows(s){const reg=standings(s).map(x=>x.id);return semifinalGroups(s).map(g=>standings(s,s.matches.filter(m=>m.round>=11&&m.round<=12&&m.ids.every(id=>g.includes(id))),g,reg));}
export function finalRows(s){const m=s.matches.filter(m=>m.round>=13);return m.length?standings(s,m,m[0].ids,standings(s).map(x=>x.id)):[];}
function addPair(s,groups,start){
 groups.forEach((g,i)=>{const offset=(s.seed+i)%4,ids=g.map((_,j)=>g[(j+offset)%4]);const a=fixture(s.seed,start,i+1,ids),b=fixture(s.seed,start+1,i+1,ids.map((_,j)=>ids[(j+2)%4]));if(s.disciplines){a.gameId=s.disciplines[0].id;b.gameId=s.disciplines[1].id;}s.matches.push(a,b);});
}
export function advanceSeason(s){
 if(s.round>14||currentFixtures(s).length===0||pendingFixtures(s).length)return false;
 if(s.round===10)addPair(s,semifinalGroups(s),11);
 if(s.round===12)addPair(s,[semifinalRows(s).map(g=>g[0].id)],13);
 s.round++;s.checkpoint=null;if(s.round===15)s.completedAt=new Date().toISOString();return true;
}
export function acceptResult(s,id,result,{steps=null,source='bot'}={}){
 const m=s.matches.find(m=>m.id===id);if(!m)throw Error('대진 없음');
 const normalized=normalizeResult(result);if(m.result){if(JSON.stringify(m.result.ranking)!==JSON.stringify(normalized.ranking))throw Error('이미 확정된 결과');return false;}
 if(m.round!==s.round||(m.ids.includes(HUMAN)!==(source==='human')))throw Error('현재 라운드/선수 불일치');
 m.result={...normalized,source,steps:Number.isSafeInteger(steps)&&steps>=0?steps:null};
 if(s.checkpoint?.matchId===id)s.checkpoint=null;
 advanceSeason(s);return true;
}
export async function listSeasons(storage){
 const keys=(await storage.keys('settings')).filter(k=>typeof k==='string'&&k.startsWith(SL_KEY));
 return (await storage.getMany('settings',keys)).map(x=>x.value).filter(s=>s?.v===1).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export const loadSeason=(storage,id)=>storage.get('settings',SL_KEY+id);
export async function putSeason(storage,s){await storage.put('settings',SL_KEY+s.id,s);return s;}
export function seasonSession(storage,initial,onChange=()=>{}){
 let state=initial,tail=Promise.resolve();
 const transact=fn=>{const work=async()=>{const latest=await loadSeason(storage,state.id);if(!latest)throw Error('시즌 저장 없음');const draft=structuredClone(latest);if(fn(draft)===false){state=latest;try{onChange(state);}catch(e){console.warn('슈퍼리그 화면 갱신 실패',e);}return state;}await putSeason(storage,draft);state=draft;try{onChange(state);}catch(e){console.warn('슈퍼리그 화면 갱신 실패',e);}return state;};
 const job=tail.then(()=>globalThis.navigator?.locks?.request?globalThis.navigator.locks.request(SL_KEY+state.id,work):work());tail=job.catch(()=>{});return job;};
 return {get state(){return state;},drain:()=>tail,settle:(id,result,opts)=>transact(s=>acceptResult(s,id,result,opts)),saveCheckpoint:(matchId,gameState,rngState)=>{const cp=structuredClone(gameState);return transact(s=>{const m=humanFixture(s);if(m?.id!==matchId)return false;s.checkpoint={matchId,state:cp,rngState:rngState>>>0};return true;});}};
}
// Reuse actual game module and common character/ally pipeline. Strict runner: no fallback/fake results.
export function createBotJob(mod,season,match){
 if(match.ids.includes(HUMAN)||match.result)throw Error('자동 처리 불가 대진');
 const players=buildPlayers(leagueSeats(match),matchRoster(season,match),matchGameId(season,match)),rng=makeLeagueRng(match.seed);
 const state=mod.newGame({players,options:{},rng,mode:'classic'});return {match,players,rng,state,steps:0};
}
export function stepBotJob(mod,job,limit=24){
 for(let i=0;i<limit&&!mod.isOver(job.state);i++){
  if(++job.steps>10000)throw Error(job.match.id+' 진행 상한 초과');
  const moves=mod.legalMoves(job.state),seat=mod.currentSeat(job.state),p=job.players[seat];if(!p||!moves?.length)throw Error('합법 수 없음');
  const a=mod.botChoose(job.state,p.traits,job.rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats}).move;
  if(!moves.some(m=>JSON.stringify(m)===JSON.stringify(a)))throw Error('불법 AI 행동 '+job.match.id);
  if(mod.applyMove(job.state,a,job.rng)===false)throw Error('행동 적용 실패 '+job.match.id);
 }
 return mod.isOver(job.state)?normalizeResult(mod.result(job.state)):null;
}

 // Validate imported seasons by replaying actual fixture construction and result acceptance.
export function validateSeasonBackup(input){
 if(!Array.isArray(input)||input.length>10000)throw Error('슈퍼리그 백업 형식 오류');
 const seen=new Set();return input.map(original=>{
  const s=structuredClone(original),bad=()=>{throw Error('슈퍼리그 시즌 백업 손상');};
  if(!s||s.v!==1||typeof s.id!=='string'||! /^[a-zA-Z0-9-]{8,100}$/.test(s.id)||seen.has(s.id)||!Number.isFinite(Date.parse(s.createdAt))||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isInteger(s.round)||s.round<1||s.round>15||!Array.isArray(s.matches)||!Array.isArray(s.roster)||s.roster.length!==50||new Set(s.roster.map(c=>c.id)).size!==50||!Array.isArray(s.seedOrder)||s.seedOrder.length!==50||!Array.isArray(s.pots)||s.pots.length!==5)bad();
  seen.add(s.id);
  const roster=new Set(s.roster.map(c=>c.id)),ids=s.pots.flat();
  if(ids.length!==50||new Set(ids).size!==50||s.seedOrder.some(id=>!ids.includes(id))||new Set(s.seedOrder).size!==50||ids.some(id=>id!==HUMAN&&!roster.has(id))||ids.includes(HUMAN)!==!!s.human)bad();
  if(s.disciplines){if(s.gameId!=='mixed'||!Array.isArray(s.disciplines)||s.disciplines.length!==2||new Set(s.disciplines.map(g=>g.id)).size!==2||s.disciplines.some(g=>!Object.hasOwn(SL_GAMES,g.id)||g.file!==SL_GAMES[g.id].file||!Array.isArray(s.disciplineRosters?.[g.id])||s.disciplineRosters[g.id].length!==50||new Set(s.disciplineRosters[g.id].map(c=>c.id)).size!==50||s.disciplineRosters[g.id].some(c=>!roster.has(c.id))))bad();}
  else if(!Object.hasOwn(SL_GAMES,s.gameId)||s.gameFile!==SL_GAMES[s.gameId].file)bad();
  if(typeof s.human!=='boolean'||s.human&&(!roster.has(s.omitted)||ids.includes(s.omitted))||!s.human&&s.omitted!=null)bad();
  const draft={...s,round:1,checkpoint:null,matches:s.disciplines?mixedFixtures(s.pots,s.seed,s.disciplines.map(g=>g.id)):leagueFixtures(s.pots,s.seed)};
  const supplied=new Map(s.matches.map(m=>[m.id,m]));if(supplied.size!==s.matches.length)bad();
  for(let round=1;round<=14;round++){
   const ms=draft.matches.filter(m=>m.round===round);if(!ms.length)break;
   for(const m of ms){const got=supplied.get(m.id);if(!got||got.round!==m.round||got.table!==m.table||got.seed!==m.seed||got.gameId!==m.gameId||JSON.stringify(got.ids)!==JSON.stringify(m.ids))bad();
    if(got.result){if(draft.round!==round||!['human','bot'].includes(got.result.source))bad();acceptResult(draft,m.id,got.result,{source:got.result.source,steps:got.result.steps});}}
   if(draft.round===round)break;
  }
  if(draft.round!==s.round||draft.matches.length!==s.matches.length||draft.matches.some(m=>!supplied.has(m.id)||!!m.result!==!!supplied.get(m.id).result))bad();
  if(s.round===15&&!Number.isFinite(Date.parse(s.completedAt)))bad();
  if(s.checkpoint&&(humanFixture(s)?.id!==s.checkpoint.matchId||!SL_GAMES[matchGameId(s,humanFixture(s))]?.resume||!s.checkpoint.state||!Number.isInteger(s.checkpoint.rngState)||s.checkpoint.rngState<0||s.checkpoint.rngState>4294967295))bad();
  return s;
 });
}
export async function restoreSeasonBackup(storage,seasons){
 const result={added:0,advanced:0,kept:0,conflict:0};
 for(const incoming of seasons){
  const work=async()=>{
   const current=await loadSeason(storage,incoming.id);
   if(!current){await putSeason(storage,incoming);result.added++;return;}
   const immutable=s=>JSON.stringify([s.gameId,s.gameFile,s.gameVersion,s.compatVersion,s.createdAt,s.seed,s.human,s.omitted,s.roster,s.pots,s.seedOrder,s.disciplines,s.disciplineRosters,s.recordClass]);
   if(immutable(current)!==immutable(incoming)){result.conflict++;return;}
   const old=current.matches.filter(m=>m.result),next=new Map(incoming.matches.filter(m=>m.result).map(m=>[m.id,m]));
   if(old.some(m=>next.has(m.id)&&JSON.stringify(m.result.ranking)!==JSON.stringify(next.get(m.id).result.ranking))){result.conflict++;return;}
   if(next.size>old.length&&old.every(m=>next.has(m.id))){
    const merged=structuredClone(incoming);
    if(current.checkpoint&&humanFixture(merged)?.id===current.checkpoint.matchId)merged.checkpoint=structuredClone(current.checkpoint);
    await putSeason(storage,merged);result.advanced++;
   }else if(next.size&&[...next.keys()].some(id=>!old.some(m=>m.id===id)))result.conflict++;
   else if(next.size===old.length&&!current.checkpoint&&incoming.checkpoint&&humanFixture(current)?.id===incoming.checkpoint.matchId){
    await putSeason(storage,{...current,checkpoint:structuredClone(incoming.checkpoint)});result.advanced++;
   }else result.kept++;
  };
  if(globalThis.navigator?.locks?.request)await globalThis.navigator.locks.request(SL_KEY+incoming.id,work);else await work();
 }
 return result;
}
