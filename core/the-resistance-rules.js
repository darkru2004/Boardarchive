// The Resistance base rules (5–10 players). Host-only state; project via viewFor.
// Source: https://www.ultraboardgames.com/the-resistance/game-rules.php
const RULES = {"5":[2,[2,3,2,3,3]],"6":[2,[2,3,4,3,4]],"7":[3,[2,3,3,4,4]],"8":[3,[3,4,4,5,5]],"9":[3,[3,4,4,5,5]],"10":[4,[3,4,4,5,5]]};

function newGame({players,rng}){
 const n=players.length;
 if(!Object.hasOwn(RULES,n)||players.some((p,i)=>p.seat!==i))throw Error('invalid seats');
 const spies=RULES[n][0];
 return {schemaVersion:1,n,roles:rng.shuffle(Array.from({length:n},(_,i)=>i<spies?'spy':'resistance')),leader:rng.int(n),round:0,rejections:0,phase:'team',team:[],pending:[],cursor:0,history:[],missions:[],winner:null,endReason:null,seq:0};
}

function currentSeat(s){if(s.phase==='team')return s.leader;if(s.phase==='vote')return (s.leader+s.cursor)%s.n;if(s.phase==='mission')return s.team[s.cursor];return -1;}

function isOver(s){return s.phase==='end';}

function teamSize(s){return RULES[s.n][1][s.round]??null;}

function failThreshold(s){return s.n>=7&&s.round===3?2:1;}

function combinations(n,k){const out=[];function walk(start,a){if(a.length===k){out.push(a);return;}for(let i=start;i<=n-(k-a.length);i++)walk(i+1,[...a,i]);}walk(0,[]);return out;}

function legalMoves(s){switch(s.phase){case 'team':return combinations(s.n,teamSize(s)).map(team=>({type:'team',team}));case 'vote':return [{type:'vote',approve:true},{type:'vote',approve:false}];case 'mission':return s.roles[currentSeat(s)]==='spy'?[{type:'mission',fail:false},{type:'mission',fail:true}]:[{type:'mission',fail:false}];default:return [];}}

function finish(s,winner,reason){s.winner=winner;s.endReason=reason;s.phase='end';s.pending=[];s.cursor=0;}

function advance(s){s.leader=(s.leader+1)%s.n;s.phase='team';s.team=[];s.pending=[];s.cursor=0;}

function applyMove(s,m,rng){
 if(!m||!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('illegal move');
 const seat=currentSeat(s);
 s.seq++;
 if(s.phase==='team'){s.team=m.team.slice();s.phase='vote';s.pending=Array(s.n).fill(null);s.cursor=0;return;}
 if(s.phase==='vote'){
  s.pending[seat]=m.approve;s.cursor++;
  if(s.cursor<s.n)return;
  const votes=s.pending.slice();const approved=votes.filter(Boolean).length>s.n/2;
  s.history.push({round:s.round,attempt:s.rejections+1,leader:s.leader,team:s.team.slice(),votes,approved});
  s.pending=[];s.cursor=0;
  if(approved){s.rejections=0;s.phase='mission';s.pending=Array(s.team.length).fill(null);}
  else if(++s.rejections===5)finish(s,'spy','five-rejections');
  else advance(s);
  return;
 }
 if(s.phase==='mission'){
  s.pending[s.cursor++]=m.fail;if(s.cursor<s.team.length)return;
  const fails=s.pending.filter(Boolean).length,threshold=failThreshold(s),success=fails<threshold;
  s.missions.push({round:s.round,leader:s.leader,team:s.team.slice(),fails,threshold,success});
  s.pending=[];s.cursor=0;
  const wins=s.missions.filter(x=>x.success).length,losses=s.missions.length-wins;
  if(wins===3)finish(s,'resistance','three-successes');
  else if(losses===3)finish(s,'spy','three-failures');
  else{s.round++;s.rejections=0;advance(s);}
 }
}

function viewFor(s,seat){
 if(!Number.isInteger(seat)||seat<0||seat>=s.n)throw Error('invalid viewer');
 const role=s.roles[seat],actor=currentSeat(s);
 // Pending ballots/cards never enter a remote view. Even after resolution only aggregate mission failures survive.
 return {schemaVersion:s.schemaVersion,n:s.n,seat,role,knownSpies:role==='spy'?s.roles.flatMap((r,i)=>r==='spy'?[i]:[]):[],revealedRoles:isOver(s)?s.roles.slice():null,leader:s.leader,round:s.round,rejections:s.rejections,phase:s.phase,team:s.team.slice(),teamSize:teamSize(s),failThreshold:failThreshold(s),currentSeat:actor,submitted:s.cursor,history:s.history.map(h=>({...h,team:h.team.slice(),votes:h.votes.slice()})),missions:s.missions.map(h=>({...h,team:h.team.slice()})),winner:s.winner,endReason:s.endReason,seq:s.seq,legalMoves:seat===actor?legalMoves(s):[]};
}

function result(s){if(!isOver(s))throw Error('game not finished');return {ranking:s.roles.map((role,seat)=>({seat,rank:role===s.winner?1:2,score:role===s.winner?1:0})).sort((a,b)=>a.rank-b.rank||a.seat-b.seat),winner:s.winner,endReason:s.endReason};}

export {newGame,currentSeat,isOver,teamSize,failThreshold,legalMoves,applyMove,viewFor,result};
