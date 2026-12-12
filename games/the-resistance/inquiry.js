// One optional exchange per proposal. Both the question and the answer are public.
const codes = new Set(['trust', 'doubt', 'test', 'unsure']);
const seatOK = (n, i) => Number.isInteger(i) && i >= 0 && i < n;
export function exchanges(s) {
 return (s.psy?.exchanges || []).filter(q => q && seatOK(s.n,q.asker) && seatOK(s.n,q.player)
  && seatOK(s.n,q.target) && q.asker !== q.player && q.player !== q.target
  && Number.isInteger(q.round) && q.round >= 0 && q.round < 5
  && Number.isInteger(q.attempt) && q.attempt >= 1 && q.attempt <= 5)
  .map(q => ({round:q.round,attempt:q.attempt,asker:q.asker,player:q.player,target:q.target,
   reason:['vote','selection','opinion'].includes(q.reason)?q.reason:'opinion',
   ...(['defend','suspect'].includes(q.refKind)?{refKind:q.refKind}:{}),
   ...(Number.isInteger(q.refRound)&&Number.isInteger(q.refAttempt)?{refRound:q.refRound,refAttempt:q.refAttempt}:{}),
   ...(codes.has(q.answer)?{answer:q.answer}:{})}));
}
export function planQuestion(v, player, traits) {
 if(v.seat===player || traits?.random || v.phase!=='vote')return null;
 const past=(v.claims||[]).filter(c=>c.speaker===player && (c.round<v.round || c.attempt<v.rejections+1));
 for(const c of past.slice().reverse()){
  const h=v.history.find(h=>h.round===c.round && h.attempt===c.attempt);
  if(!h || !h.team.includes(c.target) || (c.kind==='suspect')!==h.votes[player])continue;
  if((v.exchanges||[]).some(q=>q.refRound===c.round && q.refAttempt===c.attempt && q.target===c.target))continue;
  return {asker:v.seat,player,target:c.target,reason:'vote',refRound:c.round,refAttempt:c.attempt,refKind:c.kind};
 }
 const target=v.team.filter(i=>i!==player).sort((a,b)=>
  v.missions.filter(m=>m.fails && m.team.includes(b)).length-v.missions.filter(m=>m.fails && m.team.includes(a)).length)[0];
 if(target===undefined)return null;
 return {asker:v.seat,player,target,reason:v.leader===player?'selection':'opinion'};
}
export function questionText(q,name,claims) {
 const t=name(q.target);
 if(q.reason==='vote'){
  const c=claims.find(c=>c.speaker===q.player && c.target===q.target && c.round===q.refRound && c.attempt===q.refAttempt && (!q.refKind||c.kind===q.refKind));
  if(c)return (q.refRound+1)+'차 '+q.refAttempt+'번째에 네가 '+(c.kind==='defend'?'믿는다고 한 사람은 ':'의심한 사람은 ')+t+'. 그런데 그 팀에는 '+(c.kind==='defend'?'반대했어.':'찬성했어.')+' 지금도 같은 생각이야?';
 }
 return q.reason==='selection'?'이번에 네가 고른 사람 중에 '+t+' 말이야. 믿어서 넣었어, 확인해 보고 싶어서 넣었어?':'이번 팀에 '+t+' 있잖아. 너는 믿고 보낼 수 있어?';
}
export function answers(q,name){
 const t=name(q.target);
 return {trust:'믿어. '+t+' 쪽에 한 표야.',doubt:t+' 쪽이 걱정돼. 이번에는 빼고 싶어.',test:t+' 말이야? 한번 보내서 결과를 보고 싶어.',unsure:'아직 판단할 근거가 부족해.'};
}
export function recordExchange(s, proposal, answer) {
 if(s.phase!=='vote'||s.cursor!==0||s.psy?.closed===s.round+':'+(s.rejections+1))return false;
 const list=exchanges(s), q=list.find(q=>q.round===s.round && q.attempt===s.rejections+1);
 if(answer===undefined){
  if(q || !proposal)return false;
  list.push({...proposal,round:s.round,attempt:s.rejections+1});
 }else{
  if(!q || q.answer || !codes.has(answer))return false;
  q.answer=answer;
 }
 s.psy={...s.psy,exchanges:list};return true;
}
