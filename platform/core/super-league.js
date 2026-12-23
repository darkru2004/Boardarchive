// Super League V1: separate, local, deterministic competition. No game rules or regular records changed.
import {traitsFor} from '../../sdk/core/characters.js';
import {makeRng} from '../../sdk/core/rng.js';
import {buildPlayers,randomAware} from '../../sdk/core/runner.js';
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
 'point-salad':{file:'point-salad.js',bgg:274960,recommended:[2,3,4,5,6],resume:true}
});
const legacyGameFile=entry=>entry?.file?.split('/').pop();
export const eligibleGames=games=>games.filter(g=>!g.retired&&!g.test&&g.mode!=='coop'&&g.players?.min<=4&&g.players?.max>=4&&SL_GAMES[g.id]?.file===legacyGameFile(g)&&SL_GAMES[g.id].recommended.includes(4));
export async function loadLeagueGame(entry){
 const a=SL_GAMES[entry.id];if(!a||a.file!==legacyGameFile(entry))throw Error('슈퍼리그 미지원 종목');
 const m=(await import(new URL('../../games/'+entry.file,import.meta.url))).default;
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
 return {v:1,id,gameId:entry.id,gameFile:legacyGameFile(entry),gameName:entry.name,gameVersion:entry.version,compatVersion:entry.compatVersion??1,createdAt:at,seed:seed>>>0,human,omitted,roster,pots,seedOrder:order,seedBasis:previous?'previous':'skill',round:1,matches:leagueFixtures(pots,seed),checkpoint:null};
}
export const stageOf=r=>r<=10?'league':r<=12?'semi':r<=14?'final':'complete';
export const currentFixtures=s=>s.matches.filter(m=>m.round===s.round);
export const pendingFixtures=s=>currentFixtures(s).filter(m=>!m.result);
export const humanFixture=s=>pendingFixtures(s).find(m=>m.ids.includes(HUMAN))||null;
export const leagueSeats=m=>m.ids.map((id,seat)=>({seat,human:id===HUMAN,characterId:id===HUMAN?null:id}));
export const labelOf=(s,id)=>id===HUMAN?'나':s.roster.find(c=>c.id===id)?.name||id;
export function checkSeasonGame(s,entry){
 if(!entry||!eligibleGames([entry]).length||entry.id!==s.gameId||legacyGameFile(entry)!==s.gameFile||entry.version!==s.gameVersion||(entry.compatVersion??1)!==s.compatVersion)throw Error('종목 버전이 변경되었습니다. 기존 시즌은 열람만 가능');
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
 groups.forEach((g,i)=>{const offset=(s.seed+i)%4,ids=g.map((_,j)=>g[(j+offset)%4]);s.matches.push(fixture(s.seed,start,i+1,ids),fixture(s.seed,start+1,i+1,ids.map((_,j)=>ids[(j+2)%4])));});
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
 const players=buildPlayers(leagueSeats(match),season.roster,season.gameId),rng=makeLeagueRng(match.seed);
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
