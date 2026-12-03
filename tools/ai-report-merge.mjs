// Merge independent, complete balanced competitive reports; never merge pilot failures or special games.
const check=(x,msg)=>{if(!x)throw Error(msg)};
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
export function mergeReports(inputs){
 check(Array.isArray(inputs)&&inputs.length>=2,'at least two independent batches required');
 const first=inputs[0],r=first.report,source=first.source;
 check(source&&source.dataVersion!=null&&([ 'gameSha','charactersSha','qualitySha' ].every(k=>typeof source[k]==='string'&&source[k])||['gameHash','charactersHash','qualityHash','runnerHash'].every(k=>typeof source[k]==='string'&&source[k])),'missing source fingerprint');
 check(r?.kind==='competitive'&&r.perCharacter,'ordinary competitive reports only');
 const ids=Object.keys(r.perCharacter).sort(),seeds=new Set();
 for(const x of inputs){
  const p=x.report;
  check(canonical(x.source)===canonical(source),'source fingerprint mismatch');
  check(p?.kind==='competitive'&&p.gameId===r.gameId&&p.gameVersion===r.gameVersion&&p.count===r.count&&canonical(p.options)===canonical(r.options),'incompatible report');
  check(Number.isInteger(p.seed)&&!seeds.has(p.seed),'duplicate or invalid seed');seeds.add(p.seed);
  check(Number.isInteger(p.blocks)&&p.blocks>0&&p.planned===ids.length*p.blocks&&p.completed===p.planned&&Array.isArray(p.failures)&&!p.failures.length,'incomplete or failed batch');
  check(canonical(Object.keys(p.perCharacter).sort())===canonical(ids),'roster mismatch');
  for(const id of ids){
   const s=p.perCharacter[id];
   check(s.played===p.count*p.blocks&&s.seatCounts?.length===p.count&&s.seatCounts.every(n=>n===p.blocks),'unbalanced appearances');
   check(Number.isFinite(s.wins)&&s.wins>=0&&s.wins<=s.played&&Number.isFinite(s.meanRank)&&s.meanRank>=1&&s.meanRank<=p.count&&Number.isFinite(s.rankPercentile)&&s.rankPercentile>=0&&s.rankPercentile<=100,'invalid metrics');
   check(Number.isInteger(s.scoreSamples)&&s.scoreSamples>=0&&s.scoreSamples<=s.played&&(s.scoreSamples===0||Number.isFinite(s.meanScore)),'invalid score samples');
  }
  check(Math.abs(sum(Object.values(p.perCharacter),s=>s.wins)-p.completed)<1e-6,'win mass mismatch');
  check(p.seatWinRate?.length===p.count&&p.seatWinRate.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'seat rates invalid');
 }
 const reports=inputs.map(x=>x.report),blocks=sum(reports,p=>p.blocks),completed=sum(reports,p=>p.completed);
 const perCharacter=Object.fromEntries(ids.map(id=>{
  const a=reports.map(p=>p.perCharacter[id]),played=sum(a,s=>s.played),wins=sum(a,s=>s.wins),scored=sum(a,s=>s.scoreSamples);
  return [id,{played,wins,winRate:wins/played,expectedWinRate:1/r.count,winLift:wins/played*r.count,meanRank:sum(a,s=>s.meanRank*s.played)/played,rankPercentile:sum(a,s=>s.rankPercentile*s.played)/played,meanScore:scored?sum(a,s=>s.scoreSamples?(s.meanScore*s.scoreSamples):0)/scored:null,scoreSamples:scored,seatCounts:Array.from({length:r.count},(_,i)=>sum(a,s=>s.seatCounts[i])),sampleStatus:played>=200&&blocks>=20?'measured':'pilot'}];
 }));
 const reasons={};for(const p of reports)for(const [k,v] of Object.entries(p.reasons))reasons[k]=(reasons[k]||0)+v;
 return {schemaVersion:1,source,report:{schemaVersion:1,gameId:r.gameId,gameVersion:r.gameVersion,kind:r.kind,count:r.count,seeds:[...seeds],blocks,options:r.options,planned:completed,completed,failures:[],steps:sum(reports,p=>p.steps),forced:sum(reports,p=>p.forced),reasons,perCharacter,seatWinRate:Array.from({length:r.count},(_,i)=>sum(reports,p=>p.seatWinRate[i]*p.completed)/completed),teamClearRate:null,policy:'display-only; independent seed batches; no trait changes; same-count comparisons only'},batchCount:inputs.length};
}
