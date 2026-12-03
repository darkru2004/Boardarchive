// Sushi Go base game. Rules, AI, and Archive-compatible mount. No embedded assets.
export const meta={id:'sushigo',name:'스시고!',version:'0.4.0',compatVersion:1,net:{guests:1},players:{min:2,max:5},minutes:15,campaign:null};
export const C={tempura:{n:14,name:'튀김',icon:'🍤',color:'#f2c47a',hint:'2장 = 5점'},sashimi:{n:14,name:'사시미',icon:'🐟',color:'#e99491',hint:'3장 = 10점'},dumpling:{n:14,name:'만두',icon:'🥟',color:'#ecd8a7',hint:'1·3·6·10·15점'},maki1:{n:6,name:'마키',icon:'🍙',color:'#a3c5a4',hint:'1개 · 다수 경쟁'},maki2:{n:12,name:'마키',icon:'🍙',color:'#a3c5a4',hint:'2개 · 다수 경쟁'},maki3:{n:8,name:'마키',icon:'🍙',color:'#a3c5a4',hint:'3개 · 다수 경쟁'},egg:{n:5,name:'계란 초밥',icon:'🍳',color:'#f5d66b',hint:'1점'},salmon:{n:10,name:'연어 초밥',icon:'🍣',color:'#f5a98e',hint:'2점'},squid:{n:5,name:'오징어 초밥',icon:'🍣',color:'#d6d9e5',hint:'3점'},wasabi:{n:6,name:'와사비',icon:'🌿',color:'#b1d48c',hint:'다음 초밥 ×3'},chop:{n:4,name:'젓가락',icon:'🥢',color:'#b7b7db',hint:'다음 턴부터 2장 선택'},pudding:{n:10,name:'푸딩',icon:'🍮',color:'#eac1d4',hint:'최종 다수 +6 / 최소 −6'}};
const K=Object.keys(C), NIG={egg:1,salmon:2,squid:3}; const cnt=(a,k)=>a.filter(x=>x===k).length;const sum=a=>a.reduce((x,y)=>x+y,0); const cp=x=>JSON.parse(JSON.stringify(x)); const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const maki=a=>sum(a.map(x=>x.startsWith('maki')?+x.slice(-1):0));const dum=n=>[0,1,3,6,10,15][Math.min(5,n)];
function plate(){return {cards:[],unused:0,bonus:0,pairs:[],pudding:0};}
function add(p,k){p.cards.push(k); if(k==='pudding')p.pudding++;if(k==='wasabi')p.unused++;if(NIG[k]&&p.unused){p.unused--;p.bonus+=2*NIG[k];p.pairs.push({wasabi:p.cards.findIndex((x,i)=>x==='wasabi'&&!p.pairs.some(q=>q.wasabi===i)),nigiri:p.cards.length-1});}}
function removeChop(p){let i=p.cards.indexOf('chop');if(i<0)throw Error('no chop');p.cards.splice(i,1);p.pairs=p.pairs.map(q=>({wasabi:q.wasabi-(q.wasabi>i),nigiri:q.nigiri-(q.nigiri>i)}));}
function points(p){return {tempura:Math.floor(cnt(p.cards,'tempura')/2)*5,sashimi:Math.floor(cnt(p.cards,'sashimi')/3)*10,dumpling:dum(cnt(p.cards,'dumpling')),nigiri:sum(p.cards.map(k=>NIG[k]||0))+p.bonus};}
export function makiScore(vals){let out=vals.map(()=>0),max=Math.max(...vals);if(!max)return out;let top=vals.map((v,i)=>v===max?i:-1).filter(i=>i>=0);top.forEach(i=>out[i]=Math.floor(6/top.length));if(top.length===1){let next=Math.max(0,...vals.filter(v=>v<max));if(next>0){let second=vals.map((v,i)=>v===next?i:-1).filter(i=>i>=0);second.forEach(i=>out[i]=Math.floor(3/second.length));}}return out;}
export function puddingScore(vals){let out=vals.map(()=>0),hi=Math.max(...vals),lo=Math.min(...vals);if(hi===lo)return out;let a=vals.filter(v=>v===hi).length,b=vals.filter(v=>v===lo).length;return vals.map(v=>v===hi?Math.floor(6/a):v===lo&&vals.length>2?-Math.floor(6/b):0);}
function startRound(s){s.turn=0;s.next=0;s.pending=s.players.map(()=>null);s.plates=s.players.map((_,i)=>({...plate(),pudding:s.plates?.[i]?.pudding||0}));s.packets=s.players.map((_,i)=>i);s.hands=s.players.map(()=>s.deck.splice(0,s.handSize));s.memory=s.players.map(()=>s.players.map(()=>null));}
export function newGame({players,options={},rng}){let deck=K.flatMap(k=>Array(C[k].n).fill(k));for(let i=deck.length-1;i>0;i--){let j=Math.floor(rng.next()* (i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}let s={players:players.map(p=>({seat:p.seat,human:!!p.human,characterId:p.characterId??null})),round:1,handSize:12-players.length,deck,discard:[],scores:players.map(()=>0),history:[],last:null,over:false};startRound(s);return s;}
export const currentSeat=s=>s.next;export const isOver=s=>s.over;
function movesFor(s,i){let h=s.hands[i],out=h.map((_,a)=>({pick:[a]}));if(h.length>1&&s.plates[i].cards.includes('chop'))for(let a=0;a<h.length;a++)for(let b=0;b<h.length;b++)if(a!==b)out.push({pick:[a,b]});return out;}
export const legalMoves=s=>s.over?[]:movesFor(s,s.next);
export function applyMove(s,m){if(s.over||!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('illegal move');let i=s.next;s.pending[i]=m.pick.slice();s.memory[i][s.packets[i]]=s.hands[i].slice();s.next++;if(s.next<s.players.length)return;
 let round=s.round,turn=s.turn,n=s.players.length,plays=s.pending.map((pick,j)=>pick.map(k=>s.hands[j][k])),before=s.plates.map(p=>cp(p));
 for(let j=0;j<n;j++){let pick=s.pending[j],cards=plays[j];if(pick.length===2)removeChop(s.plates[j]);for(const k of cards)add(s.plates[j],k);s.hands[j]=s.hands[j].filter((_,k)=>!pick.includes(k));if(pick.length===2)s.hands[j].push('chop');for(let viewer=0;viewer<n;viewer++){let known=s.memory[viewer][s.packets[j]];if(!known)continue;for(const k of cards){let pos=known.indexOf(k);if(pos<0)throw Error('memory inconsistent');known.splice(pos,1);}if(pick.length===2)known.push('chop');}}
 s.last={round,turn,plays,before,plates:cp(s.plates),settlement:null};s.turn++;s.next=0;s.pending=s.players.map(()=>null);
 if(s.hands[0].length){s.hands=[s.hands[n-1],...s.hands.slice(0,-1)];s.packets=[s.packets[n-1],...s.packets.slice(0,-1)];return;}
 let rolls=makiScore(s.plates.map(p=>maki(p.cards)));let breakdown=s.plates.map((p,j)=>({...points(p),maki:rolls[j]}));let totals=breakdown.map(b=>sum(Object.values(b)));s.scores=s.scores.map((v,j)=>v+totals[j]);let pd=s.plates.map(p=>p.pudding), dessert=s.round===3?puddingScore(pd):null;if(dessert)s.scores=s.scores.map((v,j)=>v+dessert[j]);s.last.settlement={round,breakdown,totals,dessert,scores:s.scores.slice(),puddings:pd};s.history.push(cp(s.last.settlement));
 if(s.round===3){s.over=true;return;}
 for(const p of s.plates)s.discard.push(...p.cards.filter(k=>k!=='pudding'));s.round++;startRound(s);
}
export function result(s){let a=s.scores.map((score,seat)=>({seat,score,pudding:s.plates[seat].pudding})).sort((x,y)=>y.score-x.score||y.pudding-x.pudding||x.seat-y.seat);let rank=1;return {ranking:a.map((x,i)=>{if(i&&(x.score!==a[i-1].score||x.pudding!==a[i-1].pudding))rank=i+1;return {seat:x.seat,score:x.score,rank};}),summary:'3라운드 · 푸딩 정산',detail:{rounds:s.history}};}
// AI observes only own hand, past observed packets, public table/discards and score. No pending choices.
function distribution(s,i,kind,handAfter){let n=s.players.length, h=s.hands[i], remaining=h.length-1;let known=s.memory[i].map(a=>a&&a.slice());known[s.packets[i]]=handAfter;let publicCounts=K.map(k=>cnt(s.discard,k)+sum(s.plates.map(p=>cnt(p.cards,k))));publicCounts[K.indexOf('pudding')]=sum(s.plates.map(p=>p.pudding));let seen=known.filter(Boolean).flat();let unseen=K.map((k,j)=>Math.max(0,C[k].n-publicCounts[j]-cnt(seen,k)));let all=sum(unseen);let density=all?sum(K.map((k,j)=>kind(k)?unseen[j]:0))/all:0;let probs=[];for(let d=1;d<=remaining;d++){let packet=s.packets[(i-d%n+n)%n],a=known[packet],length=h.length-d;if(a){let count=a.filter(kind).length,other=Math.max(0,a.length-length);let survive=clamp(length/Math.max(1,a.length),0,1);probs.push(1-Math.pow(1-survive*.78, count));}else probs.push(1-Math.pow(1-density,Math.max(0,length))*.999);}return probs;}
function dist(probs){let d=[1];for(let p of probs){let a=Array(d.length+1).fill(0);d.forEach((v,j)=>{a[j]+=v*(1-p);a[j+1]+=v*p;});d=a;}return d;}
function expected(n,d,f){return sum(d.map((v,i)=>v*f(n+i)));}
function assess(s,i,traits,context,m,forecasts){let p=cp(s.plates[i]),h=s.hands[i],picked=m.pick.map(j=>h[j]);let before=points(p), remaining=h.length-1;let oldCh=cnt(p.cards,'chop');if(picked.length===2)removeChop(p);for(let k of picked)add(p,k);let after=points(p), immediate=sum(Object.values(after))-sum(Object.values(before));let risk=(traits.risk??5)/10,skill=(traits.skill??5)/10,agg=(traits.aggression??5)/10,pat=(traits.patience??5)/10;
 let v=immediate, strategic=0, denial=0;for(let [k,f] of [['tempura',n=>Math.floor(n/2)*5],['sashimi',n=>Math.floor(n/3)*10],['dumpling',dum]]){let a=cnt(s.plates[i].cards,k),b=cnt(p.cards,k);if(a===b)continue;let d=forecasts[k];let delta=expected(b,d,f)-expected(a,d,f)-(f(b)-f(a));strategic+=delta*(k==='sashimi'?.75+risk*.5:.9+pat*.2);}
 // Unused wasabi is a future bonus; spend opportunity cost when it is consumed.
 let nig=forecasts.nig, chance=1-nig[0];let wasValue=remaining?chance*(3.5+risk*.6):0;strategic+=(p.unused-s.plates[i].unused)*wasValue/(1+.4*Math.max(0,p.unused-1));
 // Maki race: sample expected remaining icon counts deterministically, score marginal position.
 let oldM=maki(s.plates[i].cards),newM=maki(p.cards);if(newM!==oldM){let vals=s.plates.map(x=>maki(x.cards));if(!remaining){let old=makiScore(vals)[i];vals[i]=newM;strategic+=makiScore(vals)[i]-old;}else{let weight=0,delta=0;for(let a=0;a<5;a++){let future=vals.map((x,j)=>x+Math.round(remaining*(.15+.1*a)*(j===i?.8:1)+(j===i?0:((j+a)%3-1))));future[i]=oldM+Math.round(remaining*(.15+.1*a)*.8);let old=makiScore(future)[i];future[i]+=newM-oldM;delta+=makiScore(future)[i]-old;weight++;}strategic+=delta/weight+.18*(newM-oldM);}}
 if(p.pudding!==s.plates[i].pudding){let a=s.plates.map(x=>x.pudding),b=a.slice();b[i]=p.pudding;let left=(3-s.round)*s.handSize+remaining;let ds=puddingScore(b)[i]-puddingScore(a)[i];let max=Math.max(...a),min=Math.min(...a);strategic+=left?clamp(1.05+ds/(1+left*.6)+(a[i]===min?.55:0)+(a[i]+1>=max?.3:0)-Math.max(0,a[i]-max+2)*.14,.25,4):ds; if(s.round===3&&left)strategic+=ds*.22;}
 let newCh=cnt(p.cards,'chop');let chopValue=remaining?Math.min(2.5,remaining*.48)*(1+.2*skill):0;strategic+=(newCh-oldCh)*chopValue/(1+.7*Math.max(0,newCh-1));
 // Deny only the next recipient, and only if another equally useful card is not passed.
 let j=(i+1)%s.players.length,opp=s.plates[j],rest=h.filter((_,k)=>!m.pick.includes(k));const urgency=k=>k==='sashimi'&&cnt(opp.cards,k)%3===2?10:k==='tempura'&&cnt(opp.cards,k)%2===1?5:NIG[k]&&opp.unused?NIG[k]*3:k==='dumpling'?Math.min(5,cnt(opp.cards,k)+1):0;let threats=picked.map(k=>rest.includes(k)?0:urgency(k));let relative=(s.scores[j]>=Math.max(...s.scores)?1.2:1);let target=traits.targetMode==='human'&&s.players[j].human||traits.targetMode==='leader'&&relative>1||(context.rivalSeats||[]).includes(j);let ally=(context.allySeats||[]).includes(j);denial=Math.max(0,...threats)*(.08+agg*.13+(target?.12:0))*relative*(ally?.3:1);
 let gap=Math.max(...s.scores)-s.scores[i];if(gap>8&&s.round>1)strategic*=1+Math.min(.22,gap/100)*risk;
 v+=strategic+denial;return {v,reason:denial>1.25&&denial>Math.max(0,immediate)*.35?'block':immediate>=5?'good':picked.includes('pudding')?'pudding':picked.includes('wasabi')?'plan':picked.length===2?'combo':'pick'};}
export function baselineChoose(s,traits,rng,context={}){let i=context.seat??s.next,h=s.hands[i],forecasts={};for(let k of ['tempura','sashimi','dumpling'])forecasts[k]=dist(distribution(s,i,x=>x===k,h));forecasts.nig=dist(distribution(s,i,x=>!!NIG[x],h));let best=null;for(let m of movesFor(s,i)){let a=assess(s,i,traits,context,m,forecasts);let noise=(1-(traits.skill??5)/10)*1.4+.05;let val=a.v+(rng.next()-.5)*noise;if(!best||val>best.val)best={move:m,reason:a.reason,val};}return {move:best.move,reason:best.reason};}
// Information-set rollout: only sample unseen card types from public totals and remembered packets.
// Never inspect other hands, deck contents, or pending selections.
export function sampleHands(s,i,rng){
 const n=s.players.length,h=s.hands[i],known=s.memory[i];
 const hands=s.packets.map((p,j)=>j===i?h.slice():known[p]?.slice()??null);
 const counts=Object.fromEntries(K.map(k=>[k,C[k].n]));
 for(const k of s.discard)counts[k]--;
 for(const p of s.plates){for(const k of p.cards)if(k!=='pudding')counts[k]--;counts.pudding-=p.pudding;}
 for(const a of hands)if(a)for(const k of a)counts[k]--;
 if(K.some(k=>counts[k]<0))throw Error('public card counts inconsistent');
 let pool=K.flatMap(k=>Array(counts[k]).fill(k));
 for(let j=pool.length-1;j>0;j--){let q=Math.floor(rng.next()*(j+1));[pool[j],pool[q]]=[pool[q],pool[j]];}
 for(let j=0;j<n;j++)if(!hands[j])hands[j]=pool.splice(0,h.length);
 return hands;
}
function quickValue(p,k,remaining,rolls,ps,j,noise){
 let n=cnt(p.cards,k),v=0;
 if(NIG[k])v=NIG[k]*(p.unused?3:1)-(p.unused&&remaining?1.8:0);
 else if(k==='tempura')v=n%2?5:remaining?2.5*Math.min(1,remaining*.42):0;
 else if(k==='sashimi')v=n%3===2?10:n%3===1?remaining?4.8*Math.min(1,remaining*.6):0:remaining>=2?2.7*Math.min(1,remaining*.32):0;
 else if(k==='dumpling')v=Math.min(5,n+1)*(n<5?1:0)+(n<4?Math.min(1.4,remaining*.22):0);
 else if(k==='wasabi')v=remaining?Math.min(3.4,remaining*.86)/(1+p.unused):0;
 else if(k==='chop')v=remaining?Math.min(2.6,remaining*.75)/(1+n):0;
 else if(k==='pudding'){let a=ps.slice();a[j]++;let delta=puddingScore(a)[j]-puddingScore(ps)[j];v=1.6+delta*.25+(ps[j]===Math.min(...ps)?.45:0);}
 else if(k.startsWith('maki')){let a=rolls.slice();a[j]+=+k.slice(-1);v=(makiScore(a)[j]-makiScore(rolls)[j])/(1+remaining*.23)+(+k.slice(-1))*(remaining?.45:.02);}
 return v+noise;
}
function rolloutPick(p,h,plates,j,noise){
 let rolls=plates.map(x=>maki(x.cards)),ps=plates.map(x=>x.pudding),r=h.length-1;
 let a=h.map((k,i)=>({i,v:quickValue(p,k,r,rolls,ps,j,noise[K.indexOf(k)])})).sort((a,b)=>b.v-a.v||a.i-b.i);
 if(h.length>1&&p.cards.includes('chop')){let first=a[0].i,copy=cp(p);removeChop(copy);add(copy,h[first]);let b=a.filter(x=>x.i!==first).map(x=>({i:x.i,v:quickValue(copy,h[x.i],r,rolls,ps,j,noise[K.indexOf(h[x.i])])})).sort((a,b)=>b.v-a.v||a.i-b.i)[0];if(b.v>Math.min(2.6,r*.75)+.12)return [first,b.i];}
 return [a[0].i];
}
function simulateChoice(s,i,m,scenario){
 let n=s.players.length,hands=scenario.hands.map(a=>a.slice()),plates=cp(s.plates),t=0;
 while(hands[0].length){
  let picks=hands.map((h,j)=>t===0&&j===i?m.pick:rolloutPick(plates[j],h,plates,j,scenario.noise[t][j]));
  for(let j=0;j<n;j++){let a=picks[j],p=plates[j];if(a.length===2)removeChop(p);for(let k of a)add(p,hands[j][k]);hands[j]=hands[j].filter((_,k)=>!a.includes(k));if(a.length===2)hands[j].push('chop');}
  hands=[hands[n-1],...hands.slice(0,-1)];t++;
 }
 let rolls=makiScore(plates.map(p=>maki(p.cards))),ps=plates.map(p=>p.pudding),future=ps.slice();
 // Future dessert acquisitions are sampled from the remaining count, not the actual deck.
 let remaining=10-sum(ps),futureDeals=(3-s.round)*s.handSize*n,unseen=108-s.handSize*n*s.round;
 for(let a=0;a<remaining&&s.round<3;a++){let [u,j]=scenario.dessert[a];if(u<futureDeals/Math.max(1,unseen))future[j]++;}
 let dessert=puddingScore(future),scores=plates.map((p,j)=>sum(Object.values(points(p)))+rolls[j]+dessert[j]);
 return scores;
}
export function botChoose(s,traits,rng,context={}){
 let i=context.seat??s.next,h=s.hands[i],forecasts={};
 for(let k of ['tempura','sashimi','dumpling'])forecasts[k]=dist(distribution(s,i,x=>x===k,h));
 forecasts.nig=dist(distribution(s,i,x=>!!NIG[x],h));
 let skill=(traits.skill??5)/10,risk=(traits.risk??5)/10,agg=(traits.aggression??5)/10;
 let candidates=[],seen=new Set();
 for(let m of movesFor(s,i)){let key=m.pick.map(j=>h[j]).join('|');if(seen.has(key))continue;seen.add(key);let a=assess(s,i,traits,context,m,forecasts);candidates.push({move:m,...a});}
 candidates.sort((a,b)=>b.v-a.v);if(candidates.length===1)return {move:candidates[0].move,reason:candidates[0].reason};
 let shortlist=candidates.slice(0,skill>=.8?5:skill>=.6?4:3);
 // Preserve a few alternatives, including immediate completion and strong nigiri, even if baseline undervalues them.
 let n=s.players.length, trials=skill>=.8?8:skill>=.6?5:3;
 let scenarios=Array.from({length:trials},()=>({hands:sampleHands(s,i,rng),noise:Array.from({length:h.length},()=>Array.from({length:n},()=>K.map(()=> (rng.next()-.5)*1.6))),dessert:Array.from({length:10},()=>[rng.next(),Math.floor(rng.next()*n)])}));
 let gap=Math.max(...s.scores)-s.scores[i], late=s.round===3;
 let best=null;
 for(let a of shortlist){let values=scenarios.map(sc=>{let scores=simulateChoice(s,i,a.move,sc),other=scores.filter((_,j)=>j!==i),avg=sum(other)/other.length;let leading=Math.max(...scores.map((x,j)=>j===i?-Infinity:x+s.scores[j]));let lead=scores[i]+s.scores[i]-leading;let next=(i+1)%n;let target=(traits.targetMode==='human'&&s.players[next].human)||(context.rivalSeats||[]).includes(next)||(traits.targetMode==='leader'&&s.scores[next]===Math.max(...s.scores));let ally=(context.allySeats||[]).includes(next);return scores[i]-(.25+agg*.20)*avg-(target&&!ally?.12:0)*scores[next]+(late?(lead>=0?1.5:0)+clamp(lead,-15,15)*.12:0);});
 let mean=sum(values)/trials,sd=Math.sqrt(sum(values.map(v=>(v-mean)**2))/trials),mix=.35+.40*skill;
 // High-risk characters value upside when behind; cautious characters prefer less volatile outcomes.
 let v=(1-mix)*a.v+mix*(mean+(risk-.5)*.42*sd+(late&&gap>6?risk*.16*sd:0))+(rng.next()-.5)*(1-skill)*1.5;
 if(!best||v>best.v)best={...a,v};}
 let picked=best.move.pick.map(j=>h[j]),p=s.plates[i],reason=best.reason;
 if(picked.length===2)reason='combo';else if(picked[0]==='sashimi'&&cnt(p.cards,'sashimi')%3===2)reason='good';else if(picked[0]==='sashimi'&&reason!=='block')reason='sashimi';
 return {move:best.move,reason};
}
// A guest receives only its own packet and memory; no uncommitted picks or other hands.
export function viewFor(s,seat){
 let v=cp(s);v.players=v.players.map((p,i)=>({...p,human:i===seat}));
 v.deck=Array(s.deck.length).fill(null);
 v.hands=s.hands.map((h,i)=>i===seat?h.slice():Array(h.length).fill(null));
 v.memory=s.memory.map((m,i)=>i===seat?cp(m):m.map(()=>null));
 v.pending=s.pending.map(()=>null);v.netPicked=!!s.netPicked?.[seat];return v;
}
// Collect independent picks against the same pre-reveal state, then apply in engine seat order.
export function makeDraft(s){
 const picks=s.players.map(()=>null);
 return {has:i=>!!picks[i],submit(i,m){
  if(s.over||!Number.isInteger(i)||i<0||i>=picks.length||picks[i]||!m||!movesFor(s,i).some(x=>JSON.stringify(x)===JSON.stringify(m)))return false;
  picks[i]={pick:m.pick.slice()};return true;
 },ready:()=>picks.every(Boolean),resolve(){
  if(!picks.every(Boolean)||s.over||s.next!==0)return false;
  for(const m of picks)applyMove(s,m);picks.fill(null);return true;
 }};
}
const ESC=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eventText={rapi:{pudding:'최종 점수까지 고려하겠습니다.',plan:'초밥이 들어올 때까지 기다리죠.',combo:'두 장을 동시에 확보하겠습니다.'},edel:{pudding:'마지막 승부까지 내다봐야죠.',plan:'이 정도의 투자는 필요합니다.',combo:'좋아요. 두 장 모두 가져가겠습니다.'},yuno:{pudding:'디저트도 내 거야♡',plan:'맛있는 초밥이 오면 좋겠다♡',combo:'두 개 다 가져갈래♡'},frieren:{pudding:'디저트는 나중에 먹는 거야.',plan:'음. 초밥을 기다려 볼까.',combo:'두 장이면 더 좋겠네.'},levi:{pudding:'마지막까지 계산해 둔다.',plan:'초밥이 오면 처리하지.',combo:'두 장 다 치운다.'},erwin:{pudding:'마지막 승부를 위한 투자다.',plan:'다음 패에 걸어 보지.',combo:'지금이 기회다.'},fern:{pudding:'마지막 정산도 중요합니다.',plan:'다음 초밥을 기다리겠습니다.',combo:'두 장 모두 받겠습니다.'},eren:{pudding:'마지막까지 이길 거야!',plan:'더 큰 점수를 노린다!',combo:'둘 다 가져간다!'},stark:{pudding:'디저트는 챙겨 두자...',plan:'초밥... 오겠지?',combo:'어, 두 장 다 가져갈게!'},scarlet:{pudding:'후식도 챙겨야지 않겠소.',plan:'기다리는 맛도 있구려.',combo:'두 점 모두 가져가겠소.'},mikasa:{pudding:'마지막 점수까지 챙길게요.',plan:'다음 초밥을 기다리겠어요.',combo:'둘 다 가져갈게요.'},yukiteru:{pudding:'나중에 도움이 되겠지?',plan:'초밥이 나오면 좋겠다...',combo:'두 장이나 가져가도 되는 거지?'}};
export function mount(container,ctx){let root=document.createElement('div');root.className='g-sushigo';container.append(root);
// One object URL per art slot per game. Never reparse Base64 in repeated card markup.
const artCache=new Map(),owned=[];
function artUrl(group){if(artCache.has(group))return artCache.get(group);let url=ctx.art?.(group)?.[0]||'';const m=/^data:(image\/[a-z0-9.+-]+);base64,(.*)$/i.exec(url);if(m){try{const bin=atob(m[2]),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));url=URL.createObjectURL(new Blob([bytes],{type:m[1]}));owned.push(url);}catch{url='';}}artCache.set(group,url);return url;}
const bg=artUrl('bg'),back=artUrl('back');if(bg){root.style.backgroundImage='linear-gradient(#fff5df80,#b78b6260),url("'+bg+'")';root.style.backgroundSize='cover';root.style.backgroundPosition='center';}
let fx=ctx.fx?ctx.fx.scope(root):new Proxy({}, {get:(t,k)=>k==='on'?false:k==='rect'||k==='union'?()=>null:k==='lock'||k==='material'?()=>()=>{}:()=>Promise.resolve()});let net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[],waiting=false,lost=!!(guest&&net.lost),lastRev=guest?net.rev:-1,endRes=null;
let state=guest?net.view:newGame({players:ctx.players,rng:ctx.rng}),me=guest?net.seat:(ctx.players.find(p=>p.human)?.seat??0),selected=[],busy=false,dead=false,review=null,shown=[],logs=[],speech={},timer=0,material=()=>{};const q=x=>root.querySelector(x),qa=x=>[...root.querySelectorAll(x)],play=(...a)=>{try{return Promise.resolve(fx.play(...a)).catch(()=>{})}catch{return Promise.resolve()}};let style=document.createElement('style');style.textContent=`
.g-sushigo{--sg-ink:#312e29;--sg-red:#aa483d;--sg-paper:#fff6e5;--sg-green:#416b5b;color:var(--sg-ink);font-family:var(--fk,system-ui);background:radial-gradient(ellipse at 50% 25%,#f6e4c3,#ddbc91 75%,#b78b62);min-height:calc(100dvh - 55px);padding:12px;box-sizing:border-box;position:relative;border-radius:16px;overflow:hidden;isolation:isolate}.g-sushigo *{box-sizing:border-box}.g-sushigo button{font:inherit;cursor:pointer;min-height:44px;color:inherit}.g-sushigo button:disabled{opacity:.55;cursor:default}.g-sushigo .sg-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;background:#fff8e9d9;border:1px solid #bca68a;border-radius:12px}.g-sushigo .sg-brand{font-family:var(--fd,system-ui);font-weight:900;font-size:24px;letter-spacing:-1px;color:#a24736}.g-sushigo .sg-sub{font-size:11px;color:#74624b;letter-spacing:1px}.g-sushigo .sg-board{display:grid;grid-template-columns:repeat(var(--sg-cols),minmax(0,1fr));gap:10px;margin:12px auto;max-width:1450px}.g-sushigo .sg-seat{background:#fff9eddc;border:1px solid #a98767;border-radius:14px;padding:9px;min-width:0;box-shadow:0 3px 8px #6146241a;position:relative}.g-sushigo .sg-head{display:flex;gap:8px;align-items:center;min-width:0}.g-sushigo .sg-face{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--sg-color);color:white;font-weight:bold;flex:none;overflow:hidden}.g-sushigo .sg-name{font-weight:800;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.g-sushigo .sg-stat{font-size:11px;color:#74624b}.g-sushigo .sg-score{margin-left:auto;text-align:right;white-space:nowrap;font-weight:900;font-size:22px;font-family:var(--fd,system-ui)}.g-sushigo .sg-score small{display:block;font:10px var(--fk,system-ui);color:#74624b}.g-sushigo .sg-plate{display:flex;gap:5px;flex-wrap:wrap;min-height:66px;padding:7px 0 2px;align-content:flex-start}.g-sushigo .sg-empty{font-size:11px;color:#917b63;align-self:center;margin:auto}.g-sushigo .sg-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border:1px solid #54453588;border-radius:9px;background:linear-gradient(145deg,#fffaf0,var(--sg-card));box-shadow:0 3px 4px #58422325;color:#302c28;overflow:hidden;padding:5px 3px;text-align:center;aspect-ratio:5/7;flex:none}.g-sushigo .sg-card .sg-icon{font-size:clamp(20px,3vw,45px);line-height:1.1;margin:auto 0;filter:drop-shadow(0 3px 2px #0002)}.g-sushigo .sg-card img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0;z-index:0}.g-sushigo .sg-card:has(img) .sg-label,.g-sushigo .sg-card:has(img) .sg-hint{background:#fff9e9e8;padding:2px 3px;border-radius:4px;position:relative;z-index:1}.g-sushigo .sg-label{font-size:11px;font-weight:900;line-height:1.1}.g-sushigo .sg-hint{font-size:10px;line-height:1.1}.g-sushigo .sg-mini{width:45px;border-radius:5px;padding:3px 1px;aspect-ratio:5/7}.g-sushigo .sg-mini .sg-icon{font-size:21px}.g-sushigo .sg-mini .sg-label{font-size:8px}.g-sushigo .sg-mini .sg-hint{font-size:8px}.g-sushigo .sg-badge{position:absolute;right:1px;top:1px;background:#2c5245;color:white;border-radius:9px;padding:1px 4px;font-size:10px;z-index:2}.g-sushigo .sg-speech{font-size:12px;background:#f4e6ce;color:#5b4b39;padding:4px 7px;border-radius:7px;line-height:1.35;min-height:23px;overflow-wrap:anywhere}.g-sushigo .sg-belt{max-width:1450px;margin:0 auto 10px;border:3px solid #887563;border-radius:28px;background:repeating-linear-gradient(100deg,#c1b6a2 0 14px,#b3a691 15px 17px);padding:9px 12px;display:flex;gap:9px;align-items:center;justify-content:center;min-height:49px;color:#473b31;box-shadow:inset 0 2px 5px #59493766}.g-sushigo .sg-deck{width:27px;height:38px;background:repeating-linear-gradient(45deg,#884d40 0 3px,#a55b48 3px 5px);border:2px solid #fdf4de;border-radius:5px;box-shadow:3px 2px #6c4d3b,5px 4px #5d4334;flex:none}.g-sushigo .sg-me{max-width:1450px;margin:auto;border:2px solid #6c8b69;background:#fff9ecf0}.g-sushigo .sg-me .sg-plate{min-height:69px}.g-sushigo .sg-handarea{max-width:1450px;margin:12px auto 0;padding:10px;background:#f9efdbe8;border-radius:14px;border:1px solid #ad9170}.g-sushigo .sg-handtitle{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;gap:4px}.g-sushigo .sg-hand{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;align-items:center;padding:12px 0 8px}.g-sushigo .sg-pick{width:clamp(74px,9vw,126px);outline:none;transition:box-shadow .15s,border .15s}.g-sushigo .sg-pick.sg-sel{border:3px solid #b94b35;box-shadow:0 0 0 2px #f6c36d,0 5px 8px #823e2c55;transform:translateY(-3px)}.g-sushigo .sg-num{background:#a24736;color:#fff;position:absolute;top:2px;right:3px;border-radius:50%;width:19px;height:19px;font-size:11px;line-height:19px;z-index:3}.g-sushigo .sg-actions{display:flex;gap:8px;justify-content:center}.g-sushigo .sg-go,.g-sushigo .sg-secondary{border:1px solid #925648;border-radius:9px;padding:8px 17px;font-weight:800;background:#a24736;color:white}.g-sushigo .sg-secondary{background:#f4e7d2;color:#5a4835;border-color:#c6a987}.g-sushigo .sg-go{flex:1;max-width:390px}.g-sushigo .sg-log{font-size:11px;color:#6d5a43;max-width:1450px;margin:9px auto 0}.g-sushigo .sg-log summary{cursor:pointer}.g-sushigo .sg-log div{padding:4px 0}.g-sushigo .sg-overlay{position:absolute;inset:0;background:#3025189c;z-index:10;display:grid;place-items:center;padding:12px;backdrop-filter:blur(3px)}.g-sushigo .sg-dialog{background:#fff7e5;border:1px solid #b6926a;border-radius:15px;padding:18px;width:min(100%,560px);box-shadow:0 15px 40px #2a1b1666;max-height:90%;overflow:auto}.g-sushigo .sg-dialog h2{margin:0 0 12px;font-size:22px;color:#a24736}.g-sushigo .sg-dialog table{width:100%;border-collapse:collapse;font-size:12px;text-align:center}.g-sushigo .sg-dialog td,.g-sushigo .sg-dialog th{border-bottom:1px solid #e3d2b6;padding:8px 2px}.g-sushigo .sg-dialog td:first-child,.g-sushigo .sg-dialog th:first-child{text-align:left}.g-sushigo .sg-dialog .sg-go{max-width:none;width:100%;margin-top:14px}.g-sushigo .sg-last{outline:2px solid #e8a45e;outline-offset:1px}.g-sushigo .sg-dot{background:#416b5b;color:#fff;border-radius:12px;padding:3px 8px;font-size:11px;white-space:nowrap}.g-sushigo .sg-reveal{font-weight:900;color:#a24736}.g-sushigo .sg-pudding{font-size:12px;background:#f3dce2;border-radius:8px;padding:3px 6px;white-space:nowrap}.g-sushigo .sg-note{font-size:12px;color:#665640}.g-sushigo .sg-pair{display:flex;gap:0;align-items:flex-start}.g-sushigo .sg-pair .sg-card+ .sg-card{margin-left:-12px;margin-top:7px}.g-sushigo .sg-portrait{width:100%;height:100%;object-fit:cover}.g-sushigo .sg-seat .sg-card.sg-mini{width:43px}.g-sushigo .sg-me .sg-card.sg-mini{width:48px}.g-sushigo .sg-arrival{font-size:12px;font-weight:bold}.g-sushigo .sg-pass{animation:sgPass .35s ease-out}@keyframes sgPass{from{opacity:.3;translate:-12px 0}to{opacity:1;translate:0 0}}
@media(min-width:1000px){.g-sushigo{padding:18px 26px}.g-sushigo .sg-seat{padding:13px}.g-sushigo .sg-board{margin:20px auto;gap:14px}.g-sushigo .sg-plate{min-height:105px}.g-sushigo .sg-seat .sg-card.sg-mini{width:57px}.g-sushigo .sg-me .sg-card.sg-mini{width:65px}.g-sushigo .sg-mini .sg-icon{font-size:30px}.g-sushigo .sg-mini .sg-label,.g-sushigo .sg-mini .sg-hint{font-size:10px}.g-sushigo .sg-hand{gap:12px}.g-sushigo .sg-handarea{padding:15px}.g-sushigo .sg-belt{min-height:65px}.g-sushigo .sg-speech{font-size:13px;min-height:29px}.g-sushigo .sg-me .sg-plate{min-height:96px}}
@media(max-width:650px){.g-sushigo{padding:7px;border-radius:8px}.g-sushigo .sg-top{padding:5px 8px}.g-sushigo .sg-brand{font-size:20px}.g-sushigo .sg-board{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:6px 0}.g-sushigo .sg-seat{padding:5px 6px;border-radius:9px}.g-sushigo .sg-face{width:27px;height:27px;font-size:12px}.g-sushigo .sg-head{gap:4px}.g-sushigo .sg-name{font-size:11px}.g-sushigo .sg-score{font-size:17px}.g-sushigo .sg-stat{font-size:10px}.g-sushigo .sg-seat .sg-card.sg-mini{width:34px}.g-sushigo .sg-mini .sg-icon{font-size:16px}.g-sushigo .sg-mini .sg-label,.g-sushigo .sg-mini .sg-hint{font-size:7px}.g-sushigo .sg-plate{gap:3px;min-height:50px;padding:4px 0}.g-sushigo .sg-speech{font-size:10px;min-height:18px;padding:2px 4px}.g-sushigo .sg-belt{min-height:40px;padding:4px;margin-bottom:6px}.g-sushigo .sg-deck{width:20px;height:29px}.g-sushigo .sg-me .sg-card.sg-mini{width:39px}.g-sushigo .sg-me .sg-plate{min-height:55px}.g-sushigo .sg-handarea{padding:6px;margin-top:7px}.g-sushigo .sg-hand{gap:5px;padding:8px 0;justify-content:center}.g-sushigo .sg-pick{width:calc((100% - 20px)/5);max-width:80px;min-height:82px}.g-sushigo .sg-pick .sg-icon{font-size:29px}.g-sushigo .sg-pick .sg-label{font-size:10px}.g-sushigo .sg-pick .sg-hint{font-size:8px}.g-sushigo .sg-note{font-size:10px}.g-sushigo .sg-top .sg-dot{font-size:10px}.g-sushigo .sg-log{margin-top:5px}.g-sushigo .sg-actions button{font-size:12px;padding:6px 10px}.g-sushigo .sg-dialog{padding:12px}.g-sushigo .sg-dialog table{font-size:10px}}

.g-sushigo .sg-lastline{font-size:11px;color:#81583d;font-weight:700;margin:1px 0 4px;line-height:1.35;min-height:15px}.g-sushigo .sg-passnames{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}.g-sushigo .sg-passnames small{font-size:10px;font-weight:normal}.g-sushigo .sg-speech:empty{display:none}.g-sushigo .sg-hand .sg-card{touch-action:manipulation}.g-sushigo .sg-hudscore{font-size:10px;color:#6f604d}.g-sushigo .sg-newpick{color:#a24736}.g-sushigo .sg-dialog th{overflow-wrap:anywhere}.g-sushigo .sg-card:has(img) .sg-icon{visibility:hidden}
@media(max-width:650px){.g-sushigo .sg-board{grid-template-columns:repeat(2,minmax(0,1fr))}.g-sushigo .sg-board>.sg-seat:last-child:nth-child(odd){grid-column:1/-1}.g-sushigo .sg-board>.sg-seat:last-child:nth-child(odd) .sg-plate{min-height:32px}.g-sushigo .sg-board .sg-seat .sg-stat{font-size:9px}.g-sushigo .sg-board .sg-name{font-size:11px}.g-sushigo .sg-lastline{font-size:10px;min-height:0}.g-sushigo .sg-board .sg-speech{min-height:0}.g-sushigo .sg-belt{gap:5px}.g-sushigo .sg-passnames small{font-size:9px}.g-sushigo .sg-board .sg-plate{min-height:38px}}
`;root.append(style);let content=document.createElement('div');root.append(content);
function card(k,{mini=false,index=null,badge='',last=false}={}){let c=C[k],art=artUrl('card-'+k),tag=index===null?'div':'button',sel=index!==null&&selected.includes(index);return `<${tag} ${index!==null?`type="button" data-pick="${index}" aria-pressed="${sel}"`:' '} data-skin="card" class="sg-card ${mini?'sg-mini':'sg-pick'} ${sel?'sg-sel':''} ${last?'sg-last':''}" style="--sg-card:${c.color}" title="${ESC(c.name+' · '+c.hint)}">${art?`<img src="${ESC(art)}" alt="" decoding="async">`:''}<span class="sg-label">${c.name}</span><span class="sg-icon">${k.startsWith('maki')?'🍙'.repeat(+k.slice(-1)):c.icon}</span><span class="sg-hint">${mini?(k.startsWith('maki')?k.slice(-1):NIG[k]||({tempura:'2=5',sashimi:'3=10',dumpling:'＋',wasabi:'×3',chop:'2장',pudding:'끝'})[k]):c.hint}</span>${badge?`<span class="sg-badge">${ESC(badge)}</span>`:''}${sel?`<span class="sg-num">${selected.indexOf(index)+1}</span>`:''}</${tag}>`;}
function plateHtml(p,latest=[]){let out=[],used=new Set();for(const pair of p.pairs){let k=p.cards[pair.nigiri];out.push(`<div class="sg-pair">${card('wasabi',{mini:true})}${card(k,{mini:true,badge:'×3',last:latest.includes(k)})}</div>`);used.add(pair.wasabi);used.add(pair.nigiri);}for(const k of K){if(k==='pudding')continue;let num=p.cards.filter((x,j)=>x===k&&!used.has(j)).length;if(num)out.push(card(k,{mini:true,badge:num>1?'×'+num:'',last:latest.includes(k)}));}return out.join('')||'<span class="sg-empty">아직 빈 접시</span>';}
function seatHtml(p,seat,plates,latest,settled=false){let pl=plates[seat],score=state.scores[seat],base=sum(Object.values(points(pl))),isMe=seat===me;return `<section class="sg-seat ${isMe?'sg-me':''}" data-seat="${seat}" data-skin="panel"><div class="sg-head"><span class="sg-face" style="--sg-color:${ESC(p.color||'#537966')}">${ESC(p.initial||p.name?.slice(0,1)||'나')}</span><div style="min-width:0"><div class="sg-name">${ESC(p.name||'나')}</div><div class="sg-stat">${settled?'라운드 종료':`확정 ${base}점 · 마키 ${maki(pl.cards)}`}</div></div><span class="sg-pudding">🍮 ${pl.pudding}</span><div class="sg-score">${score}<small>누적 점수</small></div></div>${latest.length?`<div class="sg-lastline">${busy?'공개':'직전'}: ${latest.map(k=>ESC(C[k].name)+(k.startsWith('maki')?' '+k.slice(-1):'')).join(' + ')}</div>`:''}<div class="sg-plate">${plateHtml(pl,busy?latest:[])}</div>${!isMe?`<div class="sg-speech">${ESC((speech[seat]?.until>Date.now()?speech[seat].text:'')||'카드를 고르는 중…')}</div>`:''}</section>`;}
function summaryHtml(set){let cols=['tempura','sashimi','dumpling','nigiri','maki'],labels=['튀김','사시미','만두','초밥','마키'];let names=ctx.players.map(p=>ESC(p.human?'나':p.name));return `<div class="sg-overlay"><div class="sg-dialog" role="dialog" aria-label="라운드 정산"><h2>${set.round===3?'최종 정산':`${set.round}라운드 정산`}</h2><table><thead><tr><th>점수</th>${names.map(n=>`<th>${n}</th>`).join('')}</tr></thead><tbody>${cols.map((k,j)=>`<tr><td>${labels[j]}</td>${set.breakdown.map(b=>`<td>${b[k]}</td>`).join('')}</tr>`).join('')}<tr><th>라운드</th>${set.totals.map(v=>`<th>+${v}</th>`).join('')}</tr>${set.dessert?`<tr><td>푸딩</td>${set.dessert.map(v=>`<td>${v>0?'+':''}${v}</td>`).join('')}</tr>`:''}<tr><th>누적</th>${set.scores.map(v=>`<th>${v}</th>`).join('')}</tr></tbody></table>${set.round===3?`<p>최종 ${result(state).ranking.find(x=>x.seat===me).rank}위 · ${state.scores[me]}점</p>`:''}<button class="sg-go" data-next>${set.round===3?'최종 결과 보기':'다음 라운드'}</button></div></div>`;}
function render(){if(dead)return;material();let last=shown.length?state.last:null,prev=state.last?.round===state.round||last?state.last:null,plates=last?.plates||state.plates,round=last?.round||state.round,turn=last?last.turn+1:state.turn+1,hand=state.hands[me],can=state.plates[me].cards.includes('chop')&&hand.length>1;content.innerHTML=`<header class="sg-top" data-skin="bar"><div><div class="sg-brand">SUSHI GO!</div><div class="sg-sub">스시고 · PICK & PASS</div></div><span class="sg-dot">ROUND ${round} / 3</span><span class="sg-dot">${Math.min(turn,state.handSize)} / ${state.handSize}</span></header><div class="sg-board" style="--sg-cols:${Math.max(1,ctx.players.length-1)}">${ctx.players.filter(p=>p.seat!==me).map(p=>seatHtml(p,p.seat,plates,prev?.plays[p.seat]||[],!!review)).join('')}</div><div class="sg-belt"><div class="sg-deck" aria-label="덱"></div><span class="sg-note">덱 ${state.deck.length}장</span><span class="sg-arrival ${busy?'sg-reveal':''}"><span class="sg-passnames">${busy?'✦ 모든 카드 동시 공개 ✦':waiting?'선택 완료 · 다른 사람 기다리는 중':lost?'방장과 연결이 끊겼어요.':`<span>${ESC(ctx.players[(me+ctx.players.length-1)%ctx.players.length].name)} → 나 → ${ESC(ctx.players[(me+1)%ctx.players.length].name)}</span><small>${state.turn===0?'새 손패 분배':`이전 자리에서 받은 카드 ${hand.length}장`}</small>`}</span></span><span class="sg-note">${ctx.players.length}인</span></div>${seatHtml(ctx.players[me],me,plates,prev?.plays[me]||[],!!review)}<section class="sg-handarea" data-skin="panel"><div class="sg-handtitle"><span>내 손패 · ${busy||waiting?'선택 확정':hand.length+'장'}</span><span class="sg-note">${can?'🥢 2장까지 순서대로 선택':'카드 1장 선택'}</span></div><div class="sg-hand ${busy?'':'sg-pass'}">${lost?'<span class="sg-note">연결이 끊겼어요. 나가기를 눌러 주세요.</span>':waiting?'<span class="sg-note">선택을 확정했어요. 모두 고르면 공개돼요.</span>':busy?'<span class="sg-note">모두의 카드가 공개됐어. 접시를 확인해.</span>':hand.map((k,i)=>card(k,{index:i})).join('')}</div><div class="sg-actions"><button class="sg-secondary" data-clear ${busy||waiting||lost||!selected.length?'disabled':''}>선택 취소</button><button class="sg-go" data-confirm ${busy||waiting||lost||!selected.length?'disabled':''}>${waiting?'상대 선택 대기 중…':busy?'공개 중…':selected.length===2?'🥢 스시고! 2장 확정':selected.length?'카드 확정':'카드를 골라줘'}</button></div></section><details class="sg-log"><summary>플레이 기록 · ${logs.length}개</summary>${logs.slice(-18).reverse().map(x=>`<div>${ESC(x)}</div>`).join('')}</details>${review?summaryHtml(review):''}`;for(const p of ctx.players){if(p.human||!ctx.avatar)continue;try{const el=ctx.avatar(p.seat,36);if(el instanceof Node){q(`[data-seat="${p.seat}"] .sg-face`).replaceChildren(el);}}catch{}}if(back){const deckEl=q('.sg-deck');deckEl.style.backgroundImage='url("'+back+'")';deckEl.style.backgroundSize='cover';deckEl.style.backgroundPosition='center';}material=fx.material(qa('.sg-pick'),{kind:'glare'})||(()=>{});}
const sashimiLines={rapi:'세 장을 모을 가능성이 있습니다.',edel:'세 장을 모아 승부를 보죠.',yuno:'사시미 더 줘♡',frieren:'음. 세 장이면 맛있겠네.',levi:'세 장까지 모은다.',erwin:'세 장에 걸어 보지.',fern:'세 장을 목표로 하겠습니다.',eren:'사시미 세 장으로 간다!',stark:'세 장... 모을 수 있겠지?',scarlet:'세 점을 모아 보겠소.',mikasa:'세 장까지 모을게요.',yukiteru:'세 장만 모으면 되는데...'};
function say(seat,reason,relayed=null){let p=ctx.players[seat];if(p.human||p.remote)return;let special=reason==='sashimi'?sashimiLines[p.characterId]:eventText[p.characterId]?.[reason];let text=relayed||(!guest&&(special||(reason==='good'||reason==='block'?ctx.say?.(seat,reason):null)));if(text){if(host)net.note('say',{seat,t:text});speech[seat]={text,until:Date.now()+(ctx.readMs?.(text)||4000)};logs.push(`${p.name}: ${text}`);}}
function botStep(){let seat=currentSeat(state),p=ctx.players[seat],a=botChoose(state,p.traits,ctx.rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});return a;}
// Precommit bots before humans reveal their choices. A lost guest becomes a bot.
let draft=null,decisions={},from=null;
function updatePicks(){if(host&&draft){state.netPicked=ctx.players.map(p=>draft.has(p.seat));net.refreshState(state);}}
function chooseBot(p){let a=botChoose(state,p.traits,ctx.rng,{seat:p.seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});decisions[p.seat]=a;draft.submit(p.seat,a.move);}
function precommit(){
 if(guest||state.over)return;
 draft=makeDraft(state);decisions={};
 for(const p of ctx.players){if(p.human||(host&&net.isRemote(p.seat)))continue;chooseBot(p);}
 updatePicks();
}
precommit();if(guest&&state.netPicked)waiting=true;
async function reveal(){
 if(dead)return;
 busy=true;waiting=guest&&!!state.netPicked;shown=state.last.plays;selected=[];
 logs.push(`R${state.last.round} · ${state.last.turn+1}턴 | `+shown.map((a,i)=>`${ctx.players[i].name}: ${a.map(k=>C[k].name).join('+')}`).join(' / '));
 render();await play('reveal',{els:qa('.sg-last')});play('play',{from,to:q('.sg-me .sg-plate'),power:1});from=null;
 if(dead)return;
 timer=setTimeout(()=>{
  if(dead)return;
  if(state.last.settlement){review=state.last.settlement;render();play('roundEnd',{text:`ROUND ${state.last.round}`,sub:'점수 정산'});for(let p of ctx.players){let n=review.totals[p.seat];play('score',{el:q(`[data-seat="${p.seat}"] .sg-score`),amount:n,value:state.scores[p.seat]});}return;}
  shown=[];busy=false;for(const k of Object.keys(speech))if(speech[k].until<Date.now())delete speech[k];render();play('move',{from:q('.sg-belt'),to:q('.sg-hand')});if(host)tryReveal();
 },ctx.delay?.(750)??750);
}
function tryReveal(){
 if(guest||busy||dead||state.over||!draft?.ready())return;
 if(!draft.resolve())return;
 waiting=false;
 const spoken=decisions;precommit();if(state.over)state.netPicked=[];if(host)net.publish(state);
 for(const p of ctx.players)if(spoken[p.seat])say(p.seat,spoken[p.seat].reason);
 if(host&&state.over)net.end(result(state));
 reveal();
}
function confirm(){
 if(busy||waiting||lost||dead||state.over||!selected.length)return;
 let move={pick:selected.slice()};if(!movesFor(state,me).some(x=>JSON.stringify(x)===JSON.stringify(move)))return;
 from=fx.rect(q('.sg-sel'));waiting=true;
 if(guest){if(!net.move(move)){waiting=false;from=null;}render();return;}
 if(!draft.submit(me,move)){waiting=false;return;}
 updatePicks();render();tryReveal();
}
if(host)offs.push(net.onMove((seat,move)=>{
 if(dead||state.over||!net.isRemote(seat)||!draft?.submit(seat,move))return false;
 updatePicks();tryReveal();return true;
}),net.on('lost',seat=>{
 if(dead||state.over||!draft)return;
 state.players[seat].characterId=ctx.players[seat].characterId||null;
 if(!draft.has(seat))chooseBot(ctx.players[seat]);
 updatePicks();tryReveal();
}),net.on('restored',seat=>{if(dead||state.over)return;state.players[seat].characterId=null;updatePicks();render();tryReveal();}));
if(guest)offs.push(net.on('view',(v,rev)=>{
 if(dead||!v||rev<=lastRev)return;
 lastRev=rev;state=v;waiting=false;review=null;reveal();
}),net.on('reject',()=>{waiting=!!net.view?.netPicked;selected=[];from=null;render();}),
 net.on('note',(type,d)=>{if(type==='say'&&d&&Number.isInteger(d.seat)&&ctx.players[d.seat]){say(d.seat,null,String(d.t||'').slice(0,200));render();}}),
 net.on('end',r=>{endRes=r;}),
 net.on('lost',()=>{lost=true;waiting=false;selected=[];if(!state.over)render();}));
root.addEventListener('click',e=>{let el=e.target.closest('button');if(!el)return;if(el.hasAttribute('data-next')&&review){let end=state.over;review=null;shown=[];if(end){busy=true;render();let res=guest&&endRes?endRes:result(state),won=res.ranking.some(x=>x.seat===me&&x.rank===1);play(won?'win':'lose',{el:q('.sg-me'),text:won?'승리!':'게임 종료'});ctx.finish(res);}else{busy=false;speech={};render();play('deal',{from:q('.sg-deck'),els:qa('.sg-pick')});if(host)tryReveal();}return;}if(busy||waiting||lost||state.over)return;if(el.hasAttribute('data-pick')){let i=+el.dataset.pick;if(selected.includes(i))selected=selected.filter(j=>j!==i);else if(state.plates[me].cards.includes('chop')&&state.hands[me].length>1){if(selected.length<2)selected.push(i);else selected=[selected[1],i];}else selected=[i];render();}else if(el.hasAttribute('data-clear')){selected=[];render();}else if(el.hasAttribute('data-confirm'))confirm();});
render();if(host)net.publish(state);if(guest&&state.over&&state.last?.settlement){busy=true;review=state.last.settlement;render();}else play('deal',{from:q('.sg-deck'),els:qa('.sg-pick')});return {destroy(){dead=true;offs.forEach(f=>{try{f();}catch{}});clearTimeout(timer);material();root.remove();owned.forEach(url=>URL.revokeObjectURL(url));container.querySelectorAll('.fx-layer').forEach(e=>e.remove());}};}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,makeDraft,movesFor};
