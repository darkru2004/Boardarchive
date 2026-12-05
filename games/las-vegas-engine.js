// Las Vegas 2012 pure rules. No DOM, global RNG, or cash transactions.
function engine(){
 const meta={id:'las-vegas',name:'라스베가스',version:'0.1.0',compatVersion:1,players:[2,3,4,5]};
 const sum=a=>a.reduce((v,b)=>v+b.value,0);
 const dice=(n,neutral,rng)=>Array.from({length:n},()=>({face:1+rng.int(6),neutral}));
 function banknotes(){return [6,8,8,6,6,5,5,5,5].flatMap((n,i)=>Array.from({length:n},(_,j)=>({id:`bill-${i+1}-${j+1}`,value:(i+1)*10000})));}
 function startRound(s,rng){
  const n=s.players.length,neutral=s.mode==='classic-plus'?(n===2?4:2):0;
  s.casinos=Array.from({length:6},(_,i)=>({face:i+1,bills:[],counts:Array(n+1).fill(0)}));
  for(const c of s.casinos){while(sum(c.bills)<50000&&s.deck.length)c.bills.push(s.deck.shift());c.bills.sort((a,b)=>b.value-a.value);}
  s.remaining=Array.from({length:n},()=>({own:8,neutral}));
  if(neutral&&n===3)for(const d of dice(2,true,rng))s.casinos[d.face-1].counts[n]++;
  s.seat=s.starter;s.phase='roll';s.rolled=[];s.settlement=null;
 }
 function newGame({players,options={},rng}){
  const n=players.length,mode=options.mode??'classic';
  if(n<2||n>5||!['classic','classic-plus'].includes(mode)||mode==='classic-plus'&&n===5)throw Error('Unsupported mode/player count');
  const s={mode,players:players.map((p,i)=>({seat:i})),round:1,starter:rng.int(n),seat:0,phase:'roll',rolled:[],deck:rng.shuffle(banknotes()),wallets:players.map(()=>[]),serial:0,last:null};
  startRound(s,rng);return s;
 }
 function currentSeat(s){return s.seat;}
 function isOver(s){return s.phase==='over';}
 function legalMoves(s){if(isOver(s))return [];if(s.phase==='roll')return [{type:'roll'}];if(s.phase==='review')return [{type:'next'}];return [...new Set(s.rolled.map(d=>d.face))].sort((a,b)=>a-b).map(face=>({type:'place',face}));}
 function awardPlan(counts,bills){
  const freq={};for(const x of counts)if(x>0)freq[x]=(freq[x]??0)+1;
  const eliminated=counts.flatMap((x,i)=>x>0&&freq[x]>1?[i]:[]);
  const winners=counts.map((x,seat)=>({x,seat})).filter(z=>z.x>0&&freq[z.x]===1).sort((a,b)=>b.x-a.x);
  const notes=bills.slice().sort((a,b)=>b.value-a.value);
  return {eliminated,awards:winners.slice(0,notes.length).map((w,i)=>({seat:w.seat,bill:notes[i]})),left:notes.slice(winners.length)};
 }
 function settle(s){
  const n=s.players.length;
  s.settlement=s.casinos.map(c=>({face:c.face,...awardPlan(c.counts,c.bills)}));
  for(const c of s.settlement){for(const a of c.awards){if(a.seat===n)s.deck.push(a.bill);else s.wallets[a.seat].push(a.bill);}s.deck.push(...c.left);}
  for(const c of s.casinos)c.bills=[];
  s.phase='review';s.seat=s.starter;
 }
 function applyMove(s,move,rng){
  if(!move||!legalMoves(s).some(m=>m.type===move.type&&m.face===move.face))throw Error('Illegal move');
  const seat=s.seat,n=s.players.length;s.serial++;
  if(move.type==='roll'){const p=s.remaining[seat];s.rolled=[...dice(p.own,false,rng),...dice(p.neutral,true,rng)];s.phase='place';s.last={id:s.serial,type:'roll',seat,dice:s.rolled.map(d=>({...d}))};return;}
  if(move.type==='next'){s.last={id:s.serial,type:'next',seat};if(s.round===4){s.phase='over';return;}s.round++;s.starter=(s.starter+1)%n;startRound(s,rng);return;}
  const picked=s.rolled.filter(d=>d.face===move.face),c=s.casinos[move.face-1],p=s.remaining[seat];
  for(const d of picked){c.counts[d.neutral?n:seat]++;p[d.neutral?'neutral':'own']--;}
  s.last={id:s.serial,type:'place',seat,face:move.face,dice:picked.map(d=>({...d}))};s.rolled=[];
  for(let j=1;j<=n;j++){const k=(seat+j)%n;if(s.remaining[k].own+s.remaining[k].neutral){s.seat=k;s.phase='roll';return;}}
  settle(s);
 }
 function result(s){const ranking=s.wallets.map((w,seat)=>({seat,score:sum(w),notes:w.length})).sort((a,b)=>b.score-a.score||b.notes-a.notes);ranking.forEach((p,i)=>p.rank=i&&ranking[i-1].score===p.score&&ranking[i-1].notes===p.notes?ranking[i-1].rank:i+1);return {ranking};}
 function botChoose(s,traits={},rng){
  const moves=legalMoves(s);if(moves.length<2)return {move:moves[0],reason:'forced'};
  const seat=s.seat,n=s.players.length,skill=traits.skill??5,risk=traits.risk??5,aggression=traits.aggression??5;
  if(traits.random)return {move:rng.pick(moves),reason:'random'};
  let best=-Infinity,move=moves[0];
  for(const m of moves){
   const c=s.casinos[m.face-1],counts=c.counts.slice(),d=s.rolled.filter(x=>x.face===m.face);
   const before=awardPlan(counts,c.bills);for(const x of d)counts[x.neutral?n:seat]++;
   const after=awardPlan(counts,c.bills),value=(p,i)=>p.awards.find(a=>a.seat===i)?.bill.value??0;
   const gain=value(after,seat)-value(before,seat),deny=before.awards.reduce((v,a)=>a.seat!==seat&&a.seat!==n?v+Math.max(0,a.bill.value-value(after,a.seat)):v,0);
   const other=s.remaining.reduce((v,p,i)=>v+(i===seat?0:p.own+p.neutral),0);
   const margin=counts[seat]-Math.max(0,...counts.filter((_,i)=>i!==seat));
   const score=gain+deny*(.18+aggression*.045)+Math.max(0,margin)*Math.min(other,8)*350-d.length*(1600+(10-risk)*250)+rng.next()*(11-skill)*850;
   if(score>best){best=score;move=m;}
  }
  return {move,reason:'payout-and-denial'};
 }
 function viewFor(s,seat){const v=JSON.parse(JSON.stringify(s));v.deckCount=v.deck.length;delete v.deck;v.wallets=v.wallets.map((w,i)=>i===seat||isOver(s)?w:{count:w.length});return v;}
 return {meta,banknotes,newGame,currentSeat,isOver,legalMoves,awardPlan,applyMove,result,botChoose,viewFor};
}
const E=engine();
export const {meta,banknotes,newGame,currentSeat,isOver,legalMoves,awardPlan,applyMove,result,botChoose,viewFor}=E;
export default E;
