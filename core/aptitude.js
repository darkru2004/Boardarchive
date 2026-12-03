// Read-only simulation snapshot. Never used by seating, AI or records.
const VALID=new Set(['measured','pilot','stale','role-pilot','native-ai-pilot','smoke-only','needs-headless-adapter','pending']);
const validNumber=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
export function aptitudeRows(snapshot,catalog,characterId,charactersVersion){
 const valid=snapshot?.schemaVersion===1&&snapshot.method==='rank-percentile'&&snapshot.games&&typeof snapshot.games==='object'&&!Array.isArray(snapshot.games);
 const rosterOK=valid&&snapshot.dataVersion===charactersVersion;
 return catalog.filter(g=>!g.retired&&g.mode!=='coop'&&g.players?.max>1).map(g=>{
  const row=valid?own(snapshot.games,g.id):null;
  let status=VALID.has(row?.status)?row.status:'pending';
  const metric=own(row?.characters,characterId);
  const count=Number.isInteger(row?.count)&&row.count>=2?row.count:null;
  const games=Number.isInteger(row?.games)&&row.games>=0?row.games:null;
  if(status==='measured'&&(!rosterOK||row.gameVersion!==g.version||!count||count<g.players.min||count>g.players.max||!games||!row.gameSha||!metric||!Number.isInteger(metric.played)||metric.played<200||!validNumber(metric.score,0,100)||!validNumber(metric.winRate,0,1)||!validNumber(metric.meanRank,1,count)))status='stale';
  return {id:g.id,name:g.name,count,games,status,metric:status==='measured'?metric:null};
 }).sort((a,b)=>(a.status==='measured'?0:1)-(b.status==='measured'?0:1)||(a.status==='measured'&&b.status==='measured'?b.metric.score-a.metric.score:0));
}
