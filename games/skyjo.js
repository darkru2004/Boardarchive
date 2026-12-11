import {attachCardUiPreset,paintCardUiPortrait} from '../src/card-ui-presets.js';
import {BoardDrag} from '../src/board-drag.js';
// Boardarchive SKYJO classic, phase 1. All game randomness uses supplied rng.
const meta={id:'skyjo',name:'스카이조',version:'0.4.1',compatVersion:1,net:{guests:1},players:{min:2,max:8},minutes:30,campaign:null,autosave:{schema:1}};
const distribution=Array.from({length:15},(_,i)=>({v:i-2,n:i===0?5:i===2?15:10}));
const fullDeck=()=>distribution.flatMap(({v,n})=>Array(n).fill(v));
const sum=a=>a.reduce((s,v)=>s+v,0), countHidden=b=>b.filter(c=>c&&!c.up).length;
const top=a=>a[a.length-1]; const colIds=i=>[i%4,i%4+4,i%4+8];
function setup(s,rng,starter){const deck=rng.shuffle(fullDeck());s.round++;s.boards=Array.from({length:s.n},()=>Array.from({length:12},()=>({v:deck.pop(),up:false})));s.discard=[deck.pop()];s.deck=deck;s.held=null;s.source=null;s.phase='setup';s.seat=0;s.starter=starter;s.finisher=null;s.remaining=0;s.last=null;s.roundTurns=0;s.scoring=null;}
function newGame({players,rng}){if(players.length<2||players.length>8)throw Error('2–8인');const s={n:players.length,round:0,totals:players.map(()=>0),history:[],over:false};setup(s,rng,null);return s;}
const currentSeat=s=>s.seat,isOver=s=>s.over;
function legalMoves(s){if(s.over)return [];const b=s.boards[s.seat];if(s.phase==='setup')return b.flatMap((c,i)=>c&&!c.up?[{type:'initial',i}]:[]);if(s.phase==='summary')return [{type:'next'}];if(s.phase==='source'){return [...(s.deck.length||s.discard.length>1?[{type:'deck'}]:[]),...(s.discard.length?[{type:'discard'}]:[])];}if(s.phase==='held')return [...b.flatMap((c,i)=>c?[{type:'swap',i}]:[]),...(s.source==='deck'?b.flatMap((c,i)=>c&&!c.up?[{type:'flip',i}]:[]):[])];return [];}
function clearCols(s,seat){const b=s.boards[seat],out=[];for(let j=0;j<4;j++){const ids=colIds(j),a=ids.map(i=>b[i]);if(a.every(c=>c?.up&&c.v===a[0]?.v)){out.push({col:j,value:a[0].v});for(const i of ids){s.discard.push(b[i].v);b[i]=null;}}}return out;}
function scoreRound(s){const finalClears=[];for(let p=0;p<s.n;p++){s.boards[p].forEach(c=>{if(c)c.up=true;});for(const c of clearCols(s,p))finalClears.push({seat:p,...c});}const raw=s.boards.map(b=>sum(b.filter(Boolean).map(c=>c.v))),f=s.finisher,penalty=raw[f]>0&&raw.some((v,i)=>i!==f&&v<=raw[f]);const points=raw.map((v,i)=>i===f&&penalty?v*2:v);s.totals=s.totals.map((v,i)=>v+points[i]);s.scoring={round:s.round,raw,points,penalty,finisher:f,totals:s.totals.slice(),finalClears};s.history.push(s.scoring);s.phase='summary';s.over=s.totals.some(v=>v>=100);}
function endTurn(s,seat){s.roundTurns++;if(s.finisher!==null){s.remaining--;if(!s.remaining){scoreRound(s);return;}}else if(countHidden(s.boards[seat])===0){s.finisher=seat;s.remaining=s.n-1;}s.seat=(seat+1)%s.n;s.phase='source';}
function applyMove(s,m,rng){if(!legalMoves(s).some(a=>a.type===m.type&&a.i===m.i))throw Error('illegal '+JSON.stringify(m));const seat=s.seat,b=s.boards[seat];if(m.type==='next'){setup(s,rng,s.finisher);return;}if(m.type==='initial'){b[m.i].up=true;s.last={seat,type:'initial',i:m.i,value:b[m.i].v};if(b.filter(c=>c.up).length===2){if(seat<s.n-1)s.seat++;else{const scores=s.boards.map(a=>sum(a.filter(c=>c.up).map(c=>c.v)));s.seat=s.starter??rng.pick(scores.flatMap((v,i)=>v===Math.max(...scores)?[i]:[]));s.phase='source';}}return;}
if(m.type==='deck'||m.type==='discard'){let shuffled=false;if(m.type==='deck'&&!s.deck.length){const keep=s.discard.pop();s.deck=rng.shuffle(s.discard);s.discard=[keep];shuffled=true;}s.held=(m.type==='deck'?s.deck:s.discard).pop();s.source=m.type;s.phase='held';s.last={seat,type:m.type,value:m.type==='discard'?s.held:null,shuffled};return;}
const drawn=s.held,old=b[m.i].v;let value;if(m.type==='swap'){b[m.i]={v:drawn,up:true};s.discard.push(old);value=drawn;}else{s.discard.push(drawn);b[m.i].up=true;value=old;}s.held=null;s.source=null;const cleared=clearCols(s,seat);s.last={seat,type:m.type,i:m.i,value,drawn,old,cleared};endTurn(s,seat);}
// Explicit observation: no concealed card values or deck ordering enter the policy.
function observation(s,seat){return {seat,n:s.n,phase:s.phase,boards:s.boards.map(b=>b.map(c=>c?{up:c.up,v:c.up?c.v:null}:null)),discard:s.discard.slice(),deckCount:s.deck.length,held:s.phase==='held'&&s.seat===seat?s.held:null,source:s.source,finisher:s.finisher,totals:s.totals.slice(),remaining:s.remaining,roundTurns:s.roundTurns};}
function unseen(o){const a=distribution.map(x=>x.n);for(const b of o.boards)for(const c of b)if(c?.up)a[c.v+2]--;for(const v of o.discard)a[v+2]--;if(o.held!==null)a[o.held+2]--;const total=sum(a);return a.map(n=>Math.max(0,n)/Math.max(1,total));}
const trait=(t,k)=>Number.isFinite(t?.[k])?t[k]:5;
// SKYJO public-information policy v0.2. All probability calculations use observation only.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function normalCDF(x){const t=1/(1+.2316419*Math.abs(x)),d=.3989422804*Math.exp(-x*x/2),p=1-d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?p:1-p;}
function above(threshold,mean,sd){return sd<.001?+(mean>threshold):1-normalCDF((threshold+.5-mean)/sd);}
function modelPolicy(o,t,relations={}){
 const prob=unseen(o),mu=sum(prob.map((p,j)=>p*(j-2))),variance=sum(prob.map((p,j)=>p*(j-2-mu)**2));
 const skill=trait(t,'skill'),risk=trait(t,'risk'),ag=trait(t,'aggression'),pat=trait(t,'patience');
 const own=o.seat,b=o.boards[own],next=(own+1)%o.n,hasLast=o.finisher!==null;
 const rivals=o.boards.map((a,k)=>k===own?null:a);const minH=Math.min(...rivals.filter(Boolean).map(countHidden));
 const tempo=Math.max(0,(o.roundTurns??0)/o.n-15);
 const remainTurns=hasLast?0:clamp(minH*1.6-tempo*.10,1,10),near=Math.max(...o.totals)>=70;
 const col=(a)=>{if(!a[0])return {m:0,v:0,h:0,pot:0};let h=0,known=0,visible=[];for(const c of a){if(c.up){known+=c.v;visible.push(c.v);}else h++;}if(!h&&visible.every(v=>v===visible[0]))return {m:0,v:0,h:0,pot:0};let m=known+h*mu,second=m*m+h*variance;
 // In final scoring, all concealed cards are revealed and matching columns are removed.
 if(!visible.length){for(let j=0;j<15;j++){const q=prob[j]**3,v=j-2;m-=3*v*q;second-=9*v*v*q;}}
 else if(visible.every(v=>v===visible[0])){const v=visible[0],q=prob[v+2]**h;m-=3*v*q;second-=9*v*v*q;}
 let pot=0;if(!hasLast&&visible.length>=2){for(const v of new Set(visible)){if(visible.filter(w=>w===v).length!==2||v<=0)continue;const other=a.find(c=>!c.up||c.v!==v),old=other.up?other.v:mu;const advantage=Math.max(0,2*v+Math.min(old,1));const chance=1-(1-prob[v+2])**(remainTurns*(1.05+.035*risk));pot=Math.max(pot,advantage*chance*(.65+.035*skill));}}
 return {m,v:Math.max(0,second-m*m),h,pot};};
 const cols=a=>Array.from({length:4},(_,j)=>col(colIds(j).map(i=>a[i])));
 const combine=a=>({m:sum(a.map(x=>x.m)),v:sum(a.map(x=>x.v)),h:sum(a.map(x=>x.h)),pot:sum(a.map(x=>x.pot))});
 const baseCols=cols(b),base=combine(baseCols);
 // Expected value of the next turn of each opponent, using visible boards only.
 function rivalModel(a){const c=cols(a),base=combine(c),gains=prob.map((_,j)=>{let best=0;for(let i=0;i<12;i++){if(!a[i])continue;const ids=colIds(i),cc=col(ids.map(k=>k===i?{up:true,v:j-2}:a[k]));best=Math.max(best,c[i%4].m-cc.m);}return best;});return {base,gains,avg:sum(gains.map((g,j)=>g*prob[j]))};}
 const rm=rivals.map(a=>a?rivalModel(a):null),rr=rm.map((r,k)=>r?{m:r.base.m-r.avg*.88,v:r.base.v*.85+Math.max(2,r.avg*.6)**2,score:o.totals[k]}:null);
 const currentGap=o.totals[own]+base.m-Math.min(...rm.flatMap((r,k)=>r?[o.totals[k]+r.base.m]:[]));
 const riskBias=clamp((risk-5)*.07+(near?clamp(currentGap/65,-.22,.30):0),-.42,.42);
 const threat=rm[next],leader=Math.min(...o.totals),rivalWeight=(relations.rivalSeats||[]).includes(next)?1.2:(relations.allySeats||[]).includes(next)?.55:1;
 function feed(v){if(!threat||hasLast&&o.remaining<=1)return 0;return Math.max(0,threat.gains[v+2]-threat.avg*.85)*(.18+.12*(o.n===2)+.018*skill)*rivalWeight;}
 const averageFeed=sum(prob.map((p,j)=>p*feed(j-2)));
 const cache=new Map();
 function evalPosition(i,v){const key=i*15+v+2;if(cache.has(key))return cache.get(key);const ids=colIds(i),c=col(ids.map(k=>k===i?{up:true,v}:b[k]));const a={m:base.m-baseCols[i%4].m+c.m,v:base.v-baseCols[i%4].v+c.v,h:base.h-baseCols[i%4].h+c.h,pot:base.pot-baseCols[i%4].pot+c.pot};
 let score=a.m,penalty=0,closing=!hasLast&&a.h===0;
 if(closing&&score>0){let safe=1;for(const r of rr)if(r)safe*=above(score,r.m,Math.sqrt(r.v));penalty=score*(1-safe);}
 let utility=score+penalty-a.pot*(closing?0:1);
 // Information and tempo. When rivals are close to finishing, progress matters less than immediate score.
 if(!hasLast)utility+=a.h*(.65+.10*ag-.035*pat+Math.min(1.2,Math.max(0,base.m-a.m)*.012)+Math.min(90,tempo*.65));
 if(closing){const ownTotal=o.totals[own]+score+penalty;let endProb=ownTotal>=100?1:1-rr.filter(Boolean).reduce((p,r)=>p*(1-above(99.5,r.score+r.m,Math.sqrt(r.v))),1);let beat=1;for(const r of rr)if(r)beat*=above(ownTotal,r.score+r.m,Math.sqrt(r.v));
 // Winning at 100 is more valuable than shaving an extra point. Losing is a reason to delay, not stall forever.
 if(near){utility+=endProb*(1-beat)*clamp(currentGap*.35+4,0,16);utility-=endProb*beat*(5+ag*.7);}
 utility-=Math.max(0,Math.min(...rr.filter(Boolean).map(r=>r.m))-score)*.12;
 }else if(!hasLast&&near&&currentGap>0){utility-=Math.min(4,currentGap*.055)*Math.min(1,a.h/2);}
 // Favor low uncertainty when ahead; permit it when a comeback is needed.
 if(!closing)utility-=riskBias*Math.sqrt(Math.max(0,a.v));
 const combo=ids.every(k=>k===i||b[k]?.up&&b[k].v===v);const out={utility,combo,closing,penalty,m:a.m,h:a.h};cache.set(key,out);return out;}
 function swap(i,v){const x=evalPosition(i,v);return {...x,u:x.utility+(b[i].up?feed(b[i].v):averageFeed)};}
 const flipCache=new Map();
 function flip(i,v){if(flipCache.has(i)){const r=flipCache.get(i);return {...r,u:r.u+feed(v)};}let u=0,m=0,second=0,finish=0,penalty=0;for(let j=0;j<15;j++){if(!prob[j])continue;const r=evalPosition(i,j-2);u+=prob[j]*r.utility;m+=prob[j]*r.m;second+=prob[j]*r.utility*r.utility;finish+=prob[j]*+r.closing;penalty+=prob[j]*r.penalty;}const out={u:u-riskBias*Math.sqrt(Math.max(0,second-u*u)),m,closing:finish>.99,penalty,combo:false};flipCache.set(i,out);return {...out,u:out.u+feed(v)};}
 const slots=b.flatMap((c,i)=>c?[i]:[]),hidden=slots.filter(i=>!b[i].up);
 function best(v,allowFlip){let out={u:Infinity};for(const i of slots){const r=swap(i,v);if(r.u<out.u)out={...r,move:{type:'swap',i}};}if(allowFlip)for(const i of hidden){const r=flip(i,v);if(r.u<out.u)out={...r,move:{type:'flip',i}};}return out;}
 return {prob,b,base,swap,flip,best,feed,near,currentGap,skill,risk,ag,hasLast};
}
function simplePolicy(o,t,rng,moves,skill){
 const b=o.boards[o.seat],risk=trait(t,'risk'),pat=trait(t,'patience'),unknown=4.5+(risk-5)*.18,cap=[0,0,3,5,8,12][skill]??12;
 const candidates=rng.shuffle(moves).slice(0,cap);
 function value(i,v){
  const old=b[i].up?b[i].v:unknown;
  let gain=old-v+(b[i].up?0:.4+(5-pat)*.08);
  if(skill>=4&&colIds(i).every(k=>k===i||b[k]?.up&&b[k].v===v))gain+=v*3;
  return gain;
 }
 if(o.phase==='source'){
  if(moves.length===1)return {move:moves[0],reason:'forced'};
  const v=top(o.discard),slots=rng.shuffle(b.flatMap((c,i)=>c?[i]:[])).slice(0,cap);
  const gain=Math.max(...slots.map(i=>value(i,v)));
  const take=gain>=1.5+(risk-5)*.23+(rng.next()-.5)*2;
  return {move:moves.find(m=>m.type===(take?'discard':'deck')),reason:take?'take':'draw',search:{examined:slots.length,depth:0}};
 }
 let best=null;
 for(const m of candidates){const gain=m.type==='flip'?.6+(5-pat)*.12:value(m.i,o.held);const v=gain+(rng.next()-.5)*(6-skill)*.8;if(!best||v>best.v)best={m,v};}
 return {move:best.m,reason:best.m.type==='flip'?'reveal':b[best.m.i].up?'replace':'progress',search:{examined:candidates.length,depth:0}};
}
function botChoose(s,t,rng,relations={}){const seat=relations.seat??s.seat,o=observation(s,seat),moves=legalMoves(s);if(s.phase==='setup'){const first=o.boards[seat].findIndex(c=>c?.up);const same=first>=0&&o.boards[seat][first].v>0?moves.filter(m=>m.i%4===first%4):[];return {move:rng.pick(same.length?same:moves),reason:'setup'};}if(s.phase==='summary')return {move:moves[0],reason:'setup'};const skill=Math.max(1,Math.min(10,Math.round(trait(t,'skill'))));if(t?.random||skill===1)return {move:rng.pick(moves),reason:'random'};if(skill<=5)return simplePolicy(o,t,rng,moves,skill);const p=modelPolicy(o,t,relations),noise=(10-p.skill)*.12;
 if(s.phase==='source'){if(moves.length===1)return {move:moves[0],reason:moves[0].type==='discard'?'take':'draw'};const d=top(o.discard),take=p.best(d,false),drawProb=o.deckCount?p.prob:Array.from({length:15},(_,j)=>o.discard.slice(0,-1).filter(v=>v===j-2).length/(o.discard.length-1)),ev=sum(drawProb.map((q,j)=>q?q*p.best(j-2,true).u:0));const choose=take.u<=ev+(5-p.risk)*.10+(rng.next()-.5)*noise;return {move:{type:choose?'discard':'deck'},reason:choose?(take.combo?'combo_take':'take'):'draw'};}
 const ranks=moves.map(m=>{const r=m.type==='swap'?p.swap(m.i,o.held):p.flip(m.i,o.held);return {m,r,u:r.u+(rng.next()-.5)*noise};}).sort((a,b)=>a.u-b.u);const {m,r}=ranks[0];let reason=r.combo?'combo':r.closing&&!p.hasLast?'finish':m.type==='flip'?'reveal':p.b[m.i].up?'replace':'progress';if(!p.hasLast&&!r.closing&&p.base.h===1&&ranks.some(x=>x.r.closing&&x.r.penalty>3))reason='delay';if(r.combo&&o.held>=5)reason='high_combo';else if(p.hasLast&&reason!=='combo'&&reason!=='high_combo')reason='last_turn';return {move:m,reason};}
function result(s){return {ranking:s.totals.map((score,seat)=>({seat,score,rank:1+s.totals.filter(x=>x<score).length})),summary:`${s.round}라운드 · 최저 ${Math.min(...s.totals)}점`};}
const strategyLines={
 rapi:{high_combo:'고점 세 장 제거. 계획대로입니다.',combo:'세로열 제거 완료.',delay:'종료 조건이 불리합니다. 한 턴 더 확보합니다.',finish:'종료 조건 충족. 정산으로 넘어갑니다.',last_turn:'남은 기회는 한 번. 손실을 줄이겠습니다.'},
 edel:{high_combo:'높은 숫자라고 모두 짐은 아니지요.',combo:'불필요한 열은 제거하겠습니다.',delay:'아직 승부를 결정할 때가 아닙니다.',finish:'더 이상 기회를 줄 이유는 없습니다.',last_turn:'마지막 한 수로 결과를 바꾸겠습니다.'},
 yuno:{high_combo:'높은 거라고? 봐, 세 장 다 사라졌잖아♡',combo:'헤헤, 한 줄 통째로 없어졌어!',delay:'아직 끝내면 안 되겠네. 조금만 더!',finish:'자, 이제 마지막이야♡',last_turn:'이번 한 장에 달렸네!'},
 scarlet:{high_combo:'무거운 짐일수록 한 번에 베는 법이오.',combo:'한 줄을 깨끗이 비웠구려.',delay:'서둘러 칼집에 넣을 때는 아니오.',finish:'이쯤에서 마무리하겠소.',last_turn:'마지막 일격을 신중히 고르겠소.'},
 frieren:{high_combo:'높은 숫자도 셋이면 쓸모가 있네.',combo:'세 장이 없어졌네. 편하네.',delay:'조금 더 기다려도 되겠어.',finish:'이 정도면 이제 끝내도 되겠네.',last_turn:'한 번 남았네. 낮은 점수면 좋겠어.'},
 fern:{high_combo:'높은 숫자라도 제거할 수 있다면 유용합니다.',combo:'세로줄을 정리했습니다.',delay:'아직 정산하기에는 위험합니다.',finish:'지금 마치는 편이 좋겠습니다.',last_turn:'마지막 기회입니다. 신중하게 고르겠습니다.'},
 stark:{high_combo:'큰 숫자 세 장이 다 없어졌어! 됐다!',combo:'한 줄 날렸어! 괜찮은데?',delay:'잠깐, 지금 끝내면 큰일 나겠는데?',finish:'이제 끝내도 되겠지? 가자!',last_turn:'한 번밖에 안 남았다고? 집중하자.'}
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UI_MATS="\n/* UI-UPGRADE phase 1: numbered-card player mats */\n.g-skyjo{font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif));background-color:#1b393b;--sk-paper:#eee5c9}\n.g-skyjo .sk-header{border-bottom:3px double #c6b88a;padding-bottom:7px;background:linear-gradient(90deg,#153331c9,#244b4a55)}\n.g-skyjo .sk-title{font:900 clamp(26px,3.2vw,58px)/1 var(--ufd,var(--fd,system-ui));color:#f6dd8f;text-shadow:0 3px #132927;letter-spacing:.06em}\n.g-skyjo .sk-board,.g-skyjo .sk-rivals .sk-board{border:1px solid #8baba0;border-top:3px solid #8eb5a2;border-radius:5px;background:linear-gradient(150deg,#2f5a53ed,#183c39f2);box-shadow:0 4px 0 #132c2a,0 5px 12px #0005}\n.g-skyjo .sk-board.sk-me{border-color:#d9c48a;background:linear-gradient(155deg,#3d6457f5,#23463df5)}\n.g-skyjo .sk-board.sk-active{border-color:#ffe09a;box-shadow:0 0 0 1px #ffe09a,0 4px 0 #142d2a}\n.g-skyjo .sk-person{border-bottom:1px solid #b9d0b85e;padding-bottom:3px}\n.g-skyjo .sk-person .sk-avatar{border-radius:4px;border:1px solid #cbd1af;background-color:#314e45}\n.g-skyjo .sk-points{font-family:var(--ufd,var(--fd,system-ui));font-variant-numeric:tabular-nums;color:#ffdb8b;text-shadow:0 1px #17322f}\n.g-skyjo .sk-card:not(.sk-empty){box-shadow:0 2px 0 #d3c9aa,0 4px 0 #213936,0 5px 7px #0005}\n.g-skyjo .sk-card.sk-select,.g-skyjo .sk-pile.sk-click .sk-card{outline:3px solid #ffe191;outline-offset:-2px}\n.g-skyjo .sk-card:focus-visible,.g-skyjo .sk-button:focus-visible,.g-skyjo .sk-pile:focus-visible{outline:3px solid #fff0ad;outline-offset:2px}\n.g-skyjo .sk-center{border-radius:5px;border:1px solid #9eb9ab;background:linear-gradient(135deg,#264c49f5,#142e31f5);box-shadow:inset 0 0 0 3px #173631,0 4px 0 #112825;padding:8px}\n.g-skyjo .sk-info{border-left:4px solid #e3bf72;background:#112e2e;color:#ffe5aa;padding:5px 8px;width:100%;font-weight:800}\n.g-skyjo .sk-pile>span{padding:3px 5px;border-top:1px solid #a5ba9a99;text-align:center;width:100%;font-weight:700}\n.g-skyjo .sk-button{background:linear-gradient(#f1e6ca,#c6b58b);color:#243c35;border-radius:4px;border:1px solid #fff0cc;border-bottom:4px solid #807352;box-shadow:0 2px 3px #0005}\n.g-skyjo .sk-button.sk-on{background:linear-gradient(#ffe4a1,#d0a856);border-bottom-color:#926629;color:#253729}\n.g-skyjo .sk-log{border:1px solid #819b8b77;border-radius:3px;background:#142e2edb}\n.g-skyjo .sk-scorebox{background:linear-gradient(#e9dfc5,#cfc0a0);color:#263b35;border:2px solid #b8a275;border-radius:5px}\n.g-skyjo .sk-scorebox h3,.g-skyjo .sk-scorebox .sk-penalty{color:#4d402f}\n.g-skyjo .sk-scoreline{border-bottom-color:#6b705044}\n@media(max-width:799px),(orientation:portrait){.g-skyjo .sk-header{order:0}.g-skyjo .sk-center{order:1}.g-skyjo .sk-me{order:2}.g-skyjo .sk-rivals{order:3}.g-skyjo .sk-scorebox{order:4}.g-skyjo .sk-me .sk-grid{width:min(100%,300px);max-width:none}.g-skyjo .sk-me .sk-card{aspect-ratio:5/7}.g-skyjo .sk-pile{width:clamp(55px,19vw,82px)}.g-skyjo .sk-rivals.sk-many{max-height:230px}.g-skyjo .sk-rivals .sk-board{padding:5px}.g-skyjo .sk-rivals .sk-avatar{width:22px;height:22px}}\n@media(min-width:800px) and (orientation:landscape){.g-skyjo .sk-board,.g-skyjo .sk-rivals .sk-board,.g-skyjo .sk-me,.g-skyjo .sk-center{border-radius:5px}.g-skyjo[data-count='8']{grid-template-areas:'header header header header header' 'r1 r2 center r3 r4' 'r5 r6 center r7 me'}.g-skyjo .sk-center{overflow:auto}.g-skyjo .sk-board .sk-person{padding-bottom:3px}}\n";
const css=`.g-skyjo{--sk-ink:#f8f4df;--sk-accent:#ffd07d;box-sizing:border-box;color:var(--sk-ink);font-family:var(--fk,system-ui,sans-serif);background:radial-gradient(ellipse at 50% 45%,#295b58,#153736 72%,#102626);min-height:calc(100dvh - 50px);padding:10px;display:flex;flex-direction:column;gap:8px;position:relative;max-width:100%;overflow:hidden}.g-skyjo *{box-sizing:border-box}.g-skyjo .sk-header{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.g-skyjo .sk-header .sk-button{font-size:11px;padding:6px 8px;min-height:44px;white-space:nowrap}.g-skyjo .sk-title{font:bold 25px var(--fd,system-ui);letter-spacing:1px;color:var(--sk-accent)}.g-skyjo .sk-rivals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.g-skyjo .sk-board{padding:6px;border:1px solid #ffffff26;border-radius:12px;background:#102a2ab5;min-width:0}.g-skyjo .sk-board.sk-active{border-color:#ffd07d;box-shadow:0 0 12px #ffd07d35}.g-skyjo .sk-person{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;margin-bottom:5px}.g-skyjo .sk-avatar{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:white;font-weight:bold;overflow:hidden;flex:none;background:#516c7e}.g-skyjo .sk-person b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.g-skyjo .sk-points{margin-left:auto;color:#ffdc94;font-weight:bold;white-space:nowrap}.g-skyjo .sk-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;max-width:100%;margin:auto}.g-skyjo .sk-card{position:relative;aspect-ratio:5/7;min-width:0;padding:0;border:1px solid #fff9;border-radius:5px;background:var(--sk-card);color:#fff;box-shadow:0 2px 3px #0004;font:bold clamp(10px,3vw,20px) var(--fd,system-ui);display:grid;place-items:center;text-shadow:0 1px 2px #0008;overflow:hidden}.g-skyjo .sk-card:before{content:'';position:absolute;inset:3px;border:1px solid #ffffff4b;border-radius:3px;pointer-events:none}.g-skyjo .sk-card.sk-back{background:repeating-linear-gradient(135deg,#34465e 0 7px,#405975 7px 14px);color:#dce9f1;font-size:14px}.g-skyjo .sk-card.sk-empty{background:#10292844;border:1px dashed #ffffff22;box-shadow:none;color:#ffffff45;text-shadow:none}.g-skyjo .sk-card.sk-empty:before{display:none}.g-skyjo button{font-family:inherit;cursor:pointer;touch-action:manipulation}.g-skyjo button:disabled{cursor:default;opacity:1}.g-skyjo .sk-card.sk-select{outline:2px solid #f9d481;outline-offset:-2px;cursor:pointer}.g-skyjo .sk-card.sk-select:active{filter:brightness(1.3)}.g-skyjo .sk-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px 0;flex:1}.g-skyjo .sk-piles{display:flex;align-items:flex-start;justify-content:center;gap:18px;width:100%;max-width:420px}.g-skyjo .sk-pile{width:66px;min-width:0;display:flex;flex-direction:column;gap:5px;align-items:center;background:none;border:0;color:var(--sk-ink);font-size:11px;padding:0}.g-skyjo .sk-pile .sk-card{width:100%;font-size:26px;min-height:44px}.g-skyjo .sk-pile .sk-back{box-shadow:2px 2px #b1bfd7,4px 4px #263953,6px 6px #9aabc1}.g-skyjo .sk-pile.sk-click .sk-card{outline:2px solid #ffd07d;outline-offset:2px}.g-skyjo .sk-info{font-size:12px;text-align:center;min-height:20px;color:#ffdda0}.g-skyjo .sk-log{width:100%;max-width:480px;min-height:34px;padding:6px 8px;background:#102727aa;border-radius:7px;text-align:center;font-size:12px;line-height:1.45;color:#dbe8db}.g-skyjo .sk-me{width:min(100%,380px);align-self:center;padding:8px;background:#163a38;border-color:#89ae9c}.g-skyjo .sk-me .sk-person{font-size:14px;margin-bottom:6px}.g-skyjo .sk-me .sk-avatar{width:26px;height:26px}.g-skyjo .sk-me .sk-grid{max-width:300px;gap:5px}.g-skyjo .sk-me .sk-card{font-size:clamp(23px,7vw,37px);min-height:44px;aspect-ratio:5/7}.g-skyjo .sk-mode{display:flex;gap:6px;justify-content:center}.g-skyjo .sk-button{padding:8px 13px;border:1px solid #b5d0b8;border-radius:8px;background:#2e6055;color:#fff;min-height:44px;font-weight:bold}.g-skyjo .sk-button.sk-on{background:#f4d082;color:#26332d;border-color:#ffeab6}.g-skyjo .sk-scorebox{max-width:420px;width:100%;align-self:center;background:#102a2a;border:1px solid #f4d082;border-radius:12px;padding:10px}.g-skyjo .sk-scorebox h3{margin:0 0 8px;color:#ffda95}.g-skyjo .sk-scoreline{display:grid;grid-template-columns:1fr 65px 65px;gap:5px;padding:5px 0;border-bottom:1px solid #fff2;font-size:13px}.g-skyjo .sk-scorebox .sk-button{width:100%;margin-top:8px}.g-skyjo .sk-penalty{color:#ffb1a2;font-size:12px}.g-skyjo .sk-rivals.sk-many{grid-template-columns:repeat(3,minmax(0,1fr));max-height:220px;overflow:auto}.g-skyjo .sk-bubble{font-size:11px;color:#ffdca7;min-height:15px}.g-skyjo .sk-last{outline:2px solid #fff;outline-offset:-2px}.g-skyjo .sk-art{position:absolute;inset:0;background-size:100% 100%;opacity:1;pointer-events:none}.g-skyjo .sk-number-art{position:relative;width:65%;height:70%;object-fit:contain;z-index:1;pointer-events:none}.g-skyjo .sk-num{z-index:1}.g-skyjo .sk-corner{position:absolute;left:5px;top:3px;font-size:.35em;z-index:1}.g-skyjo .sk-me .sk-card.sk-back{font-size:22px}.g-skyjo .sk-rivals .sk-grid{max-width:180px}.g-skyjo .sk-rivals .sk-card{aspect-ratio:5/7}.g-skyjo .sk-rivals .sk-board{padding:5px}.g-skyjo .sk-rivals .sk-person{flex-wrap:wrap;gap:3px}.g-skyjo .sk-rivals .sk-person b{max-width:calc(100% - 28px)}.g-skyjo .sk-rivals .sk-points{font-size:10px}.g-skyjo .sk-rivals .sk-avatar{width:18px;height:18px}.g-skyjo .sk-me .sk-grid .sk-card{min-width:44px}.g-skyjo .sk-rivals .sk-card .sk-corner{display:none}@media(min-width:800px) and (orientation:landscape){.g-skyjo{padding:16px 28px;min-height:calc(100dvh - 45px);gap:12px}.g-skyjo .sk-rivals{width:100%;max-width:1100px;margin:0 auto;gap:16px}.g-skyjo .sk-rivals .sk-grid{max-width:240px;gap:5px}.g-skyjo .sk-rivals .sk-card{font-size:clamp(16px,2vw,30px)}.g-skyjo .sk-rivals .sk-person{font-size:15px;flex-wrap:nowrap}.g-skyjo .sk-rivals .sk-points{font-size:14px}.g-skyjo .sk-rivals .sk-board{padding:10px}.g-skyjo .sk-rivals.sk-many{grid-template-columns:repeat(7,minmax(0,1fr));max-width:none;max-height:none}.g-skyjo .sk-me{width:380px}.g-skyjo .sk-me .sk-grid{max-width:320px}.g-skyjo .sk-center{min-height:120px}.g-skyjo .sk-pile{width:85px}.g-skyjo .sk-header{max-width:1200px;width:100%;align-self:center}}@media(max-width:430px){.g-skyjo{padding:7px;gap:6px}.g-skyjo .sk-rivals{gap:4px}.g-skyjo .sk-rivals .sk-card{font-size:13px}.g-skyjo .sk-rivals .sk-card:before{inset:2px}.g-skyjo .sk-rivals .sk-person{min-height:19px}.g-skyjo .sk-me .sk-grid{max-width:244px}.g-skyjo .sk-me .sk-card{aspect-ratio:5/6.3}.g-skyjo .sk-pile{width:55px}.g-skyjo .sk-piles{gap:17px}.g-skyjo .sk-center{gap:4px}.g-skyjo .sk-info{font-size:12px}.g-skyjo .sk-me{padding:6px}.g-skyjo .sk-rivals.sk-many{max-height:180px}}
.g-skyjo .sk-visible,.g-skyjo .sk-standings,.g-skyjo .sk-placeholder{display:none}
@media(min-width:800px) and (orientation:landscape){
.g-skyjo{--sk-gap:clamp(5px,.55vw,16px);--sk-card-gap:clamp(4px,.38vw,10px);--sk-head:clamp(36px,4.2vh,88px);height:max(660px,calc(100dvh - 62px));min-height:0;padding:clamp(8px,.65vw,20px);gap:var(--sk-gap);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto minmax(0,1fr) minmax(0,1.12fr);grid-template-areas:'header header' 'r1 r2' 'me center';isolation:isolate}
.g-skyjo.sk-immersive{height:max(660px,calc(100dvh - 16px))}
.g-skyjo[data-count='2']{grid-template-columns:minmax(0,1fr) minmax(0,.9fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:'header header header' 'r1 center me'}
.g-skyjo[data-count='4']{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(0,1fr);grid-template-areas:'header header header' 'r1 center r2' 'r3 center me'}
.g-skyjo[data-count='5']{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-areas:'header header header' 'r1 r2 r3' 'r4 center me'}
.g-skyjo[data-count='6']{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.12fr) minmax(0,1fr);grid-template-areas:'header header header header' 'r1 r2 center r3' 'r4 r5 center me'}
.g-skyjo[data-count='7']{grid-template-columns:repeat(4,minmax(0,1fr));grid-template-areas:'header header header header' 'r1 r2 r3 r4' 'r5 r6 center me'}
.g-skyjo[data-count='8']{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,1fr);grid-template-areas:'header header header header header' 'r1 r2 center r3 r4' 'r5 r6 center r7 me'}
.g-skyjo .sk-header{grid-area:header;width:100%;max-width:none;align-self:stretch;padding:0 36px 0 4px;font-size:clamp(14px,1.5vw,30px);min-height:44px;line-height:1.15}
.g-skyjo .sk-title{font-size:clamp(26px,2.3vw,64px);line-height:1}
.g-skyjo .sk-header .sk-button{font-size:clamp(13px,1.1vw,24px);padding:8px 16px}
.g-skyjo .sk-rivals,.g-skyjo .sk-rivals.sk-many{display:contents}
.g-skyjo .sk-rivals>.sk-board:nth-child(1){grid-area:r1}.g-skyjo .sk-rivals>.sk-board:nth-child(2){grid-area:r2}.g-skyjo .sk-rivals>.sk-board:nth-child(3){grid-area:r3}.g-skyjo .sk-rivals>.sk-board:nth-child(4){grid-area:r4}.g-skyjo .sk-rivals>.sk-board:nth-child(5){grid-area:r5}.g-skyjo .sk-rivals>.sk-board:nth-child(6){grid-area:r6}.g-skyjo .sk-rivals>.sk-board:nth-child(7){grid-area:r7}
.g-skyjo .sk-board,.g-skyjo .sk-rivals .sk-board,.g-skyjo .sk-me{container-type:size;display:grid;grid-template-rows:var(--sk-head) minmax(0,1fr);gap:var(--sk-card-gap);width:auto;max-width:none;min-height:0;align-self:stretch;justify-self:stretch;padding:clamp(7px,.55vw,16px);border-radius:clamp(10px,1vw,24px)}
.g-skyjo .sk-me{grid-area:me;border:2px solid #9fceb8;background:#163a38ed}
.g-skyjo .sk-board.sk-active{border-color:#ffd07d;box-shadow:inset 0 0 0 1px #ffd07d,0 0 14px #ffd07d40}
.g-skyjo .sk-board .sk-person,.g-skyjo .sk-rivals .sk-person{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:1fr 1fr;gap:0 8px;margin:0;min-height:0;font-size:clamp(13px,3.6cqw,32px);align-items:center;white-space:nowrap}
.g-skyjo .sk-person .sk-avatar,.g-skyjo .sk-rivals .sk-avatar{grid-row:1/3;width:min(var(--sk-head),clamp(28px,9cqw,72px));height:min(var(--sk-head),clamp(28px,9cqw,72px));font-size:clamp(12px,4cqw,34px)}
.g-skyjo .sk-avatar .av{width:100%!important;height:100%!important;font-size:inherit!important}
.g-skyjo .sk-rivals .sk-person b,.g-skyjo .sk-person b{max-width:none;align-self:end;grid-column:2;grid-row:1}
.g-skyjo .sk-visible{display:block;grid-column:2;grid-row:2;color:#c1d8cf;overflow:hidden;text-overflow:ellipsis;font-size:clamp(11px,2.7cqw,24px);align-self:start}
.g-skyjo .sk-person .sk-points,.g-skyjo .sk-rivals .sk-points{grid-column:3;grid-row:1/3;align-self:center;font-size:clamp(16px,5cqw,45px);margin-left:0}
.g-skyjo .sk-grid,.g-skyjo .sk-rivals .sk-grid,.g-skyjo .sk-me .sk-grid{width:min(100%,calc((100cqh - var(--sk-head) - 3 * var(--sk-card-gap)) * .95238 + 3 * var(--sk-card-gap)));max-width:none;min-width:0;gap:var(--sk-card-gap);margin:auto;align-self:center;justify-self:center}
.g-skyjo .sk-grid .sk-card,.g-skyjo .sk-rivals .sk-card,.g-skyjo .sk-me .sk-card{width:100%;min-width:0;min-height:0;aspect-ratio:5/7;font-size:clamp(16px,min(6.7cqw,8.5cqh),100px);border-radius:clamp(5px,.55vw,14px)}
.g-skyjo .sk-grid .sk-card.sk-back,.g-skyjo .sk-me .sk-card.sk-back{font-size:clamp(14px,min(5.5cqw,7cqh),80px)}
.g-skyjo .sk-rivals .sk-card .sk-corner{display:block}
.g-skyjo .sk-center{grid-area:center;container-type:size;min-height:0;min-width:0;padding:clamp(8px,1vw,24px);gap:clamp(6px,1.3vh,28px);border:1px solid #c2d8cb44;border-radius:clamp(10px,1vw,24px);background:#102a2acb;justify-content:center;overflow:hidden}
.g-skyjo .sk-info{font-size:clamp(14px,3.5cqw,34px);font-weight:750;line-height:1.4;min-height:2.8em;display:grid;place-items:center;text-wrap:balance}
.g-skyjo .sk-piles{max-width:none;gap:clamp(6px,2.8cqw,30px);align-items:flex-start}
.g-skyjo .sk-pile,.g-skyjo .sk-pile.sk-placeholder{display:flex;width:min(28cqw,27cqh,260px);font-size:clamp(11px,3cqw,26px);gap:8px;flex:none}
.g-skyjo .sk-pile .sk-card{font-size:clamp(20px,min(9cqw,10cqh),100px);min-height:0;aspect-ratio:5/7}
.g-skyjo .sk-pile.sk-placeholder{opacity:.5}
.g-skyjo .sk-mode{width:100%;gap:8px;min-height:44px}
.g-skyjo .sk-mode .sk-button{font-size:clamp(12px,3.2cqw,26px);flex:1;padding:8px 6px}
.g-skyjo .sk-log{width:100%;max-width:none;min-height:4em;font-size:clamp(12px,3cqw,28px);padding:10px;overflow-wrap:anywhere;display:grid;align-content:center}
.g-skyjo .sk-bubble{font-size:inherit;min-height:1em}
.g-skyjo .sk-standings{display:grid;width:100%;gap:clamp(3px,.5vh,10px);font-size:clamp(12px,2.8cqw,26px);padding:8px 0;border-top:1px solid #ffffff30}
.g-skyjo .sk-standing{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 3.5em;gap:8px;align-items:center}
.g-skyjo .sk-standing span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.g-skyjo .sk-standing b{text-align:right;color:#ffdc94;font-variant-numeric:tabular-nums}
.g-skyjo .sk-standing-track{height:clamp(4px,.8vh,12px);background:#ffffff15;border-radius:20px;overflow:hidden}.g-skyjo .sk-standing-fill{display:block;height:100%;width:var(--sk-progress);background:#e5bd75;border-radius:20px}
.g-skyjo[data-count='3'] .sk-standings,.g-skyjo[data-count='5'] .sk-standings,.g-skyjo[data-count='7'] .sk-standings{display:none}
.g-skyjo[data-count='3'] .sk-center,.g-skyjo[data-count='5'] .sk-center,.g-skyjo[data-count='7'] .sk-center{gap:clamp(4px,.65vh,12px)}
.g-skyjo[data-count='3'] .sk-pile,.g-skyjo[data-count='5'] .sk-pile,.g-skyjo[data-count='7'] .sk-pile{width:min(28cqw,23cqh,220px)}
.g-skyjo .sk-scorebox{position:absolute;z-index:15;top:50%;left:50%;transform:translate(-50%,-50%);width:min(620px,85%);max-width:none;max-height:90%;overflow:auto;box-shadow:0 0 0 200vmax #0008,0 18px 70px #000a;padding:20px}
.g-skyjo .sk-scoreline{font-size:clamp(15px,1.25vw,24px);grid-template-columns:1fr 5em 5em}.g-skyjo .sk-scorebox .sk-button{font-size:clamp(15px,1.2vw,24px)}
}
@media(min-width:800px) and (orientation:landscape) and (max-height:780px){.g-skyjo .sk-standings{display:none}.g-skyjo .sk-center{gap:5px}.g-skyjo .sk-info{min-height:1.6em}.g-skyjo .sk-log{min-height:3em}}
`;
const cardColor=v=>v<0?'#5266a8':v===0?'#3d95b6':v<=4?'#4b9160':v<=8?'#b68c31':'#b74b4a';

/* Asset preparation and incremental rendering: never put a base64 data URL in a per-card template. */
function skDataBlob(url){
  const comma=url.indexOf(','),head=url.slice(5,comma);
  if(comma<0||!head.endsWith(';base64'))return null;
  const raw=atob(url.slice(comma+1)),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes],{type:head.slice(0,-7)});
}
async function skRenderBlob(blob,key){
  // Card frames are displayed at a fraction of their original resolution.
  // Keep the import data intact; scale only this session's display copy.
  const frame=key==='back'||key.startsWith('frame-'),max=frame?672:key==='bg'?1280:450;
  if(typeof createImageBitmap!=='function')return blob;
  let bmp;
  try{
    bmp=await createImageBitmap(blob);
    if(Math.max(bmp.width,bmp.height)<=max)return blob;
    const scale=max/Math.max(bmp.width,bmp.height),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
    const c=canvas.getContext('2d');if(!c)return blob;
    c.drawImage(bmp,0,0,canvas.width,canvas.height);
    const out=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.94));
    canvas.width=canvas.height=1;
    return out||blob;
  }catch{return blob;}finally{bmp?.close?.();}
}
function skNodeKey(n){
  if(n.nodeType!==1)return '';
  return [n.localName,...['data-board','data-i','data-seat','data-pile','data-avatar','data-mode'].map(k=>n.getAttribute(k)??''),n.classList.contains('sk-card')?'card':n.classList[0]??''].join('|');
}
function skPatchChildren(oldParent,newParent){
  let i=0;
  while(i<newParent.childNodes.length){
    const fresh=newParent.childNodes[i],cur=oldParent.childNodes[i];
    if(!cur){oldParent.append(fresh.cloneNode(true));i++;continue;}
    if(cur.nodeType!==fresh.nodeType||skNodeKey(cur)!==skNodeKey(fresh)){
      oldParent.replaceChild(fresh.cloneNode(true),cur);i++;continue;
    }
    if(cur.nodeType!==1){if(cur.nodeValue!==fresh.nodeValue)cur.nodeValue=fresh.nodeValue;i++;continue;}
    for(const attr of [...cur.attributes])if(!fresh.hasAttribute(attr.name))cur.removeAttribute(attr.name);
    for(const attr of [...fresh.attributes])if(cur.getAttribute(attr.name)!==attr.value)cur.setAttribute(attr.name,attr.value);
    if(!cur.hasAttribute('data-avatar'))skPatchChildren(cur,fresh);
    i++;
  }
  while(oldParent.childNodes.length>newParent.childNodes.length)oldParent.lastChild.remove();
}

// The owner does not know their own face-down cards either.
function viewFor(s,seat){
 const v=JSON.parse(JSON.stringify(s));
 v.boards=s.boards.map(b=>b.map(c=>c?{v:c.up?c.v:null,up:c.up}:null));
 v.deck=Array(s.deck.length).fill(null);
 if(s.source==='deck'&&s.seat!==seat)v.held=null;
 return v;
}
function remoteMoveOK(s,seat,m){return !!m&&!s.over&&s.phase!=='summary'&&s.seat===seat&&m.seq===(s.seq||0)&&legalMoves(s).some(a=>a.type===m.type&&a.i===m.i);}
function mount(container,ctx){
 const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[],inbox=[];
 let waiting=false,lost=!!(guest&&net.lost),lastRev=guest?net.rev:-1,pumping=false,queued=null,endRes=null;
 let s=guest?net.view:(!net&&ctx.resumeState)||newGame({players:ctx.players,rng:ctx.rng});const root=document.createElement('div');root.className='g-skyjo'+(ctx.immersive?' sk-immersive':'');root.dataset.count=String(s.n);container.replaceChildren(root);const style=document.createElement('style');style.textContent=css+UI_MATS+"\n/* CLASSIC stage 4: role-based framing, preserve artwork and card hit targets. */\n[data-ui-theme] .g-skyjo :is(.sk-board,.sk-center,.sk-scorebox)[data-ui-role]:not(#_):not(#_){min-width:0;padding:6px;border-width:5px;isolation:auto}\n[data-ui-theme] .g-skyjo .sk-board.sk-active[data-ui-role]{outline:2px solid var(--uik-accent);outline-offset:-3px}\n[data-ui-theme] .g-skyjo .sk-avatar[data-ui-role]{display:grid;place-items:center;box-sizing:border-box;flex:none;position:relative;width:38px;height:38px;aspect-ratio:1;padding:4px;border-radius:50%;overflow:visible;background:transparent!important}\n[data-ui-theme] .g-skyjo .sk-avatar[data-ui-role]>:is(.av,img){width:100%!important;height:100%!important;min-width:0;min-height:0;object-fit:cover;border-radius:50%;overflow:hidden;box-shadow:none}\n[data-ui-theme][data-ui-assets~=\"avatar-active\"] .g-skyjo .sk-avatar[data-ui-role=\"avatar-active\"],[data-ui-theme][data-ui-assets~=\"avatar-inactive\"] .g-skyjo .sk-avatar[data-ui-role=\"avatar-inactive\"],[data-ui-theme][data-ui-assets~=\"avatar-frame\"] .g-skyjo .sk-avatar[data-ui-role=\"avatar-frame\"]{border-color:transparent;box-shadow:none}\n[data-ui-theme] .g-skyjo .sk-points[data-ui-role]:not(#_):not(#_){padding:2px 5px;border-width:3px;min-height:22px;line-height:1.1;white-space:nowrap;flex:none;font-family:var(--fd,system-ui)}\n[data-ui-theme] .g-skyjo .sk-bubble[data-ui-role]:not(#_):not(#_){background:#ead9b6;color:#2a2016;padding:3px 5px;border-width:4px;min-width:0;overflow-wrap:anywhere}\n[data-ui-theme] .g-skyjo .sk-bubble[data-ui-role]:empty{visibility:hidden}\n[data-ui-theme] .g-skyjo .sk-button[data-ui-role]:not(#_):not(#_){padding:4px 7px;border-width:5px;min-height:44px}\n@media(max-width:760px){[data-ui-theme] .g-skyjo :is(.sk-board,.sk-center,.sk-scorebox)[data-ui-role]:not(#_):not(#_){padding:3px;border-width:3px}[data-ui-theme] .g-skyjo .sk-avatar[data-ui-role]{width:28px;height:28px;padding:3px}[data-ui-theme] .g-skyjo .sk-points[data-ui-role]:not(#_):not(#_){min-height:19px;padding:1px 3px;border-width:2px}}\n\n[data-ui-theme] .g-skyjo .sk-points[data-ui-role]:not(#_):not(#_){font-size:clamp(11px,2.2vw,24px)}\n[data-ui-theme] .g-skyjo .sk-person{min-width:0}\n@media(min-width:800px) and (orientation:landscape){[data-ui-theme] .g-skyjo .sk-board .sk-avatar[data-ui-role]{width:min(var(--sk-head),clamp(28px,9cqw,72px));height:min(var(--sk-head),clamp(28px,9cqw,72px))}[data-ui-theme] .g-skyjo .sk-me .sk-grid{width:min(100%,calc((100cqh - var(--sk-head) - 3 * var(--sk-card-gap)) * .95238 + 3 * var(--sk-card-gap)))}}\n";style.textContent+=MOBILE_PORTRAIT_CSS;root.append(style);const body=document.createElement('div');body.style.display='contents';root.append(body);const fx=ctx.fx?ctx.fx.scope(root):new Proxy({}, {get:(t,k)=>k==='on'?false:k==='rect'||k==='union'?()=>null:k==='lock'||k==='material'?()=>()=>{}:()=>Promise.resolve()});const players=ctx.players,me=guest?net.seat:(players.find(p=>p.human)?.seat??0);let dead=false,busy=false,paused=false,timer=null,flip=false,log='처음에 카드 두 장을 공개하세요.',bubble='',bubbleUntil=0,ended=false;const q=x=>root.querySelector(x);const name=i=>players[i]?.human?'나':players[i]?.name??`AI ${i}`;const artCache=new Map(),ownedUrls=new Set(),avatarNodes=new WeakSet(),template=document.createElement('template');const art=k=>artCache.get(k)||null;
async function prepareArt(){
  const keys=['bg','back','frame-negative','frame-zero','frame-low','frame-mid','frame-high',...Array.from({length:15},(_,i)=>'number-'+(i<2?'m'+(2-i):i-2))];
  for(const key of keys){
    if(dead)return;
    const src=ctx.art?.(key)?.[0];if(!src)continue;
    try{
      if(!src.startsWith('data:')){artCache.set(key,src);continue;}
      const raw=skDataBlob(src);if(!raw)continue;
      const blob=await skRenderBlob(raw,key);if(dead)return;
      const url=URL.createObjectURL(blob);ownedUrls.add(url);artCache.set(key,url);
    }catch{/* invalid art: retain numeric/CSS fallback */}
  }
  if(dead)return;
  const bg=art('bg');if(bg){root.style.backgroundImage='url('+JSON.stringify(bg)+')';root.style.backgroundSize='cover';}
  if(!busy)show();
}
function card(c,{select=false,last=false,button=false,idx=-1,seat=-1}={}){const v=c?.up?c.v:null,empty=!c,back=c&&!c.up,asset=empty?null:back?art('back'):art(v<0?'frame-negative':v===0?'frame-zero':v<=4?'frame-low':v<=8?'frame-mid':'frame-high'),num=empty||back?null:art('number-'+(v<0?'m'+(-v):v));const cl=`sk-card${empty?' sk-empty':back?' sk-back':''}${select?' sk-select':''}${last?' sk-last':''}`;const content=empty?'·':back?(asset?'':'✦'):`${num?`<img class="sk-corner sk-corner-art" src="${esc(num)}" alt="" aria-hidden="true" draggable="false"><img class="sk-number-art" src="${esc(num)}" alt="${v}" draggable="false">`:`<span class="sk-num">${v}</span>`}`;return `<${button?'button':'div'} class="${cl}" data-skin="card" style="--sk-card:${cardColor(v)}" ${idx>=0?`data-i="${idx}" data-seat="${seat}"`:''} ${button&&!select?'disabled':''} ${button?`aria-label="${empty?'제거됨':back?'미공개':v} 카드 ${idx+1}"`:''}>${asset?`<span class="sk-art" style="background-image:url(&quot;${esc(asset)}&quot;)"></span>`:''}${content}</${button?'button':'div'}>`;}
function board(i){const own=i===me,b=s.boards[i],active=s.seat===i&&!s.over&&s.phase!=='summary',select=own&&active&&!busy&&!waiting&&!lost,legal=select?legalMoves(s):[];return `<section data-ui-role="panel-player" class="sk-board ${own?'sk-me':''} ${active?'sk-active':''}" data-skin="panel" data-board="${i}"><span class="sk-watermark" aria-hidden="true"></span><div class="sk-person"><span data-ui-role="${active?'avatar-active':'avatar-inactive'}" class="sk-avatar" data-avatar="${i}" style="background:${esc(players[i].color||'#516c7e')}">${esc(players[i].initial||name(i).slice(0,1))}</span><b>${esc(name(i))}${active?' · 차례':''}</b><span data-ui-role="counter-score" class="sk-points"><span data-ba-major="score-total" data-ba-value="${s.totals[i]}">${s.totals[i]}</span>점</span><span class="sk-visible">공개 ${sum(b.filter(c=>c?.up).map(c=>c.v))}점 · 미공개 ${countHidden(b)}장</span></div><div class="sk-grid">${b.map((c,j)=>card(c,{idx:j,seat:i,button:own,select:legal.some(m=>m.i===j&&(s.phase==='setup'||m.type===(flip?'flip':'swap'))),last:s.last?.seat===i&&s.last?.i===j&&!busy})).join('')}</div></section>`;}
let standingTurn=null;function show(){if(dead)return;const turn=s.over||s.phase==='summary'?null:s.seat;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}if(s.over&&(!guest||endRes))ctx.standingAvatars?.finish(guest?endRes:result(s));const own=s.seat===me,allow=own&&!busy&&!waiting&&!lost&&!s.over,summary=s.phase==='summary',held=s.phase==='held',source=s.phase==='source';const moves=legalMoves(s);let info=summary?'라운드 정산':s.phase==='setup'?`${name(s.seat)} · 처음 두 장 공개`:held?own?(s.source==='discard'?'가져온 카드를 교체할 자리를 선택':flip?'뒤집을 미공개 카드를 선택':'교체할 카드 선택 또는 버리고 공개'):`${name(s.seat)} · 카드 선택 중`:`${name(s.seat)} · ${own?'카드 더미를 선택':'카드 뽑는 중'}`;if(s.finisher!==null&&!summary)info+=` · 마지막 턴 ${s.remaining}명`;if(paused)info+=' · AI 정지 중';if(lost&&!s.over)info='방장과 연결이 끊겼어요.';else if(waiting)info='방장 응답 대기 중…';
const pile=(id,c,label,enabled)=>`<button class="sk-pile ${id==='held'&&!held?'sk-placeholder':''} ${enabled?'sk-click':''}" data-pile="${id}" ${enabled?'':'disabled'} aria-label="${esc(label)}">${card(c)}<span>${esc(label)}</span></button>`;
root.classList.toggle('sk-settling',summary&&busy);const final=s.scoring;template.innerHTML=`<div class="sk-header"><span class="sk-round-label">라운드 ${s.round}</span><span>100점 종료</span>${guest?'':`<button data-ui-role="button-secondary" class="sk-button" data-pause aria-pressed="${paused}">${paused?'AI 재개':'AI 정지'}</button>`}</div><div class="sk-rivals ${s.n>4?'sk-many':''}">${players.filter(p=>p.seat!==me).map(p=>board(p.seat)).join('')}</div><div data-ui-role="panel-standard" class="sk-center"><div class="sk-info" role="status">${esc(info)}</div><div class="sk-piles">${pile('deck',s.deck.length||s.discard.length>1?{up:false}:null,`뽑기 ${s.deck.length}장`,allow&&source&&moves.some(m=>m.type==='deck'))}${pile('held',held?{up:own||s.source==='discard',v:own||s.source==='discard'?s.held:null}:null,'가져온 카드',allow&&held)}${pile('discard',s.discard.length?{up:true,v:top(s.discard)}:null,'버린 카드',allow&&source&&moves.some(m=>m.type==='discard'))}</div>${held&&allow&&s.source==='deck'?`<div class="sk-mode"><button data-ui-role="button-secondary" data-mode="swap" class="sk-button ${!flip?'sk-on':''}">카드 교체</button><button data-ui-role="button-secondary" data-mode="flip" class="sk-button ${flip?'sk-on':''}">버리고 공개</button></div>`:''}<div class="sk-log">${esc(log)}${bubble&&Date.now()<bubbleUntil?`<div data-ui-role="bubble-speech" class="sk-bubble">${esc(bubble)}</div>`:''}</div><div class="sk-standings" aria-label="누적 점수">${players.slice().sort((a,b)=>s.totals[a.seat]-s.totals[b.seat]||a.seat-b.seat).map(p=>`<div class="sk-standing"><span>${esc(name(p.seat))}</span><span class="sk-standing-track"><i class="sk-standing-fill" style="--sk-progress:${Math.max(0,Math.min(100,s.totals[p.seat]))}%"></i></span><b><span data-ba-major="score-total" data-ba-value="${s.totals[p.seat]}">${s.totals[p.seat]}</span>점</b></div>`).join('')}</div></div>${board(me)}${summary&&final?`<section data-ui-role="panel-standard" class="sk-scorebox" data-skin="panel"><h3>${s.over?'최종 결과':`ROUND ${s.round} 종료`}</h3><div class="sk-scoreline"><b>플레이어</b><b>이번 벌점</b><b>누적</b></div>${players.map(p=>`<div class="sk-scoreline"><span>${esc(name(p.seat))}${final.finisher===p.seat?' ★':''}</span><span class="sk-round-score">${final.penalty&&final.finisher===p.seat?`<small class="sk-double">${final.raw[p.seat]} × 2 = </small>`:'' }<span data-ba-major="score-round" data-ba-value="${final.points[p.seat]}">${final.points[p.seat]}</span></span><b data-ba-major="score-final" data-ba-value="${s.totals[p.seat]}">${s.totals[p.seat]}</b></div>`).join('')}${final.penalty?`<p class="sk-penalty">${esc(name(final.finisher))}: 최저점 실패, 양수 점수 두 배</p>`:''}${guest&&!s.over?'<p>방장이 다음 라운드를 시작하면 이어집니다.</p>':`<button data-ui-role="button-primary" class="sk-button" data-next ${busy?'disabled':''}>${s.over?'최종 결과 확인':'다음 라운드'}</button>`}</section>`:''}`;
skPatchChildren(body,template.content);ctx.numberMotion?.paintSlots?.(body);
if(ctx.avatar)for(const el of body.querySelectorAll('[data-avatar]')){if(!avatarNodes.has(el)){avatarNodes.add(el);try{const a=ctx.avatar(Number(el.dataset.avatar),ctx.ui?.theme?'css':34);if(a?.nodeType)el.replaceChildren(a);}catch{}}syncPortrait(el);}
}
function syncPortrait(el){
 const a=el?.querySelector('.av')||el?.firstElementChild,b=el?.closest('.sk-board');if(!b||!a)return;
 paintCardUiPortrait(b,a);b.style.setProperty('--ba-card-ui-portrait-size',a.matches('.ba-profile-standing,[data-ba-standing]')?'auto 115%':'auto 95%');
}
// Host standing refresh can replace or repaint the existing avatar without a turn.
const portraitObserver=new MutationObserver(records=>{const seats=new Set();for(const r of records){const el=r.target.nodeType===1?r.target.closest('[data-avatar]'):null;if(el)seats.add(el);}for(const el of seats)if(el.isConnected)syncPortrait(el);});
portraitObserver.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['style','data-ba-standing']});
function makeFace(c){const t=document.createElement('template');t.innerHTML=card(c);return t.content.firstElementChild;}
async function flyFace(scene,opts,c){
 const a=fx.rect(opts.from),b=fx.rect(opts.to);if(!a||!b||a.w<=0||a.h<=0||b.w<=0||b.h<=0)return;
 // Stage the exact face at the same 5:7 size used by cardTravel. No clipped
 // detached HTML ghost or stale face after incremental DOM reconciliation.
 const w=Math.floor(Math.min(100,b.w,b.h/1.4,window.innerWidth*.36,window.innerHeight*.34/1.4));
 if(w<8)return;const h=w*1.4,stage=document.createElement('div'),face=makeFace(c);
 stage.setAttribute('aria-hidden','true');stage.inert=true;stage.style.cssText='position:fixed;left:-10000px;top:0;opacity:0;pointer-events:none;width:'+w+'px;height:'+h+'px';
 face.style.setProperty('width',w+'px','important');face.style.setProperty('height',h+'px','important');face.style.fontSize=Math.max(10,w*.52)+'px';stage.append(face);root.append(stage);
 try{await fx.play(scene,{...opts,node:face,size:{w,h}});}finally{stage.remove();}
}
async function celebrateColumn(seat,c,final=false){
 const slots=colIds(c.col).map(i=>q(`[data-board="${seat}"] [data-i="${i}"]`)).filter(Boolean);if(slots.length!==3)return;
 const eventId='sk:'+s.seq+':column:'+seat+':'+c.col+(final?':final':'');
 if(!fx.on){await fx.play('cardAction',{el:slots[1],kind:'seal',power:1.5,eventId});return;}
 const faces=slots.map(slot=>{const face=makeFace({up:true,v:c.value});face.classList.add('sk-clear-face');face.setAttribute('aria-hidden','true');face.inert=true;slot.append(face);return face;});
 try{
  ctx.standingAvatars?.set(seat,1);
  const middle=faces[1];fx.burst?.(middle,{kind:'star',color:['#fff4cf','#ffd76a','#f0b747'],n:18,spread:80,dur:520});
  await Promise.all(faces.map((face,k)=>fx.play('cardAction',{el:face,kind:'seal',text:k===1?'3장 제거!':null,sound:k===1,power:1.5,color:'#ffdb83',eventId,subject:'column-'+k})));
  if(!dead)await Promise.all(faces.map((face,k)=>fx.anim(face,[{opacity:1,transform:'scale(1)'},{opacity:1,transform:'translateY('+((1-k)*8)+'px) scale(1.08)',offset:.3},{opacity:0,transform:'translateY('+((1-k)*16)+'px) scale(.12)'}],{duration:280})));
 }finally{faces.forEach(face=>face.remove());}

}
function schedule(){clearTimeout(timer);if(dead||guest||paused||busy||s.over||s.phase==='summary'||s.seat===me||(host&&net.isRemote(s.seat)))return;const seat=s.seat;timer=setTimeout(()=>{if(dead||paused||busy||s.seat!==seat||s.phase==='summary'||s.over||(host&&net.isRemote(seat)))return;const p=players[seat];const {move,reason}=botChoose(s,p.traits,ctx.rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});perform(move,reason);},ctx.delay?.(s.phase==='setup'?220:s.phase==='held'?650:470)??470);}
function describe(l){const n=name(l.seat);if(l.type==='initial')return `${n}: ${l.value} 공개`;if(l.type==='deck')return `${n}: 뽑기 더미에서 한 장`;if(l.type==='discard')return `${n}: 버린 카드 ${l.value} 획득`;let x=l.type==='swap'?`${n}: ${l.old} → ${l.value} 교체`:`${n}: ${l.drawn} 버리고 ${l.value} 공개`;if(l.cleared?.length)x+=` · ${l.cleared.map(c=>`${c.value} 세 장 제거`).join(', ')}`;return x;}
function say(seat,line){if(!line)return;bubble=`${name(seat)}: ${line}`;bubbleUntil=Date.now()+(ctx.readMs?.(line)??3500);if(host)net.note('say',{seat,t:line});}
async function present(m,seat,prevPhase,prevFin,from,heldRect){
 const slot=q(`[data-board="${seat}"] [data-i="${m.i}"]`),held=q('[data-pile="held"] .sk-card'),discard=q('[data-pile="discard"] .sk-card'),last=s.last;
 try{
  if(m.type==='deck'||m.type==='discard'){
   const c=m.type==='deck'?{up:false}:{up:true,v:last?.value};
   await flyFace('draw',{from,to:held,flip:m.type==='deck'&&!held?.classList.contains('sk-back'),power:1},c);
  }else if(m.type==='initial'||m.type==='flip'){
   if(m.type==='flip'&&Number.isFinite(last?.drawn)&&heldRect)await flyFace('discard',{from:heldRect,to:discard},{up:true,v:last.drawn});
   if(slot&&!slot.classList.contains('sk-empty'))await fx.play('reveal',{els:[slot],power:1});
  }else if(m.type==='swap'){
   if(Number.isFinite(last?.old)&&from)await flyFace('discard',{from,to:discard},{up:true,v:last.old});
   if(heldRect&&slot)await flyFace('play',{from:heldRect,to:slot,power:1},{up:true,v:last?.value});
  }else if(m.type==='next'){
   await fx.play('deal',{from:q('[data-pile="deck"] .sk-card'),els:[...root.querySelectorAll('.sk-me .sk-grid .sk-card:not(.sk-empty)')],flip:false,power:1});
  }
  if(dead)return;
  if(last?.cleared?.length&&prevPhase==='held')for(const c of last.cleared){await celebrateColumn(seat,c);if(dead)return;}
  if(s.finisher!==null&&prevFin===null)await fx.play('alert',{el:q(`[data-board="${s.finisher}"]`),text:'마지막 턴'});
  if(s.phase==='summary'){
   const finalClears=s.scoring?.finalClears||[];
   for(let j=0;j<finalClears.length&&!dead;j+=3)await Promise.all(finalClears.slice(j,j+3).map(c=>celebrateColumn(c.seat,c,true)));
   if(dead)return;
   await fx.play('roundEnd',{text:`ROUND ${s.round} 종료`});
   for(let i=0;i<s.n;i++){const n=s.scoring?.points?.[i];if(n){const at=q(`[data-board="${i}"] .sk-points [data-ba-major]`);const popup=ctx.numberMotion?.popup?.(at,n,{art:true,size:i===me?38:26});if(!popup)fx.float?.(at,(n>0?'+':'')+n,{size:i===me?30:22,color:n>0?'#ffb1a2':'#bdeba5'});void fx.play('cardAction',{el:at,kind:n>0?'penalty':'reward',sound:false,power:1,eventId:'sk:'+s.seq+':score:'+i});}}
  }
 }catch{}
}
function sourceRect(m,seat){return fx.rect(q(m.type==='deck'?'[data-pile="deck"] .sk-card':m.type==='discard'?'[data-pile="discard"] .sk-card':`[data-board="${seat}"] [data-i="${m.i}"]`));}
async function perform(m,reason=''){
 if(dead||busy||s.over||!legalMoves(s).some(a=>a.type===m.type&&a.i===m.i))return;
 if(guest){if(waiting||lost||s.seat!==me||s.phase==='summary')return;waiting=true;if(!net.move({...m,seq:s.seq||0}))waiting=false;show();return;}
 busy=true;const seat=s.seat,prevPhase=s.phase,prevFin=s.finisher,from=sourceRect(m,seat),heldRect=fx.rect(q('[data-pile="held"] .sk-card'));
 applyMove(s,m,ctx.rng);s.seq=(s.seq||0)+1;s.event={type:m.type,seat,...(m.i==null?{}:{i:m.i})};
 if(host){net.publish(s);if(s.over)net.end(result(s));}
 if(!net)ctx.autosave?.(s);
 flip=false;log=s.last?describe(s.last):'새 라운드 · 카드 두 장을 공개하세요.';
 if(!players[seat]?.human&&!players[seat]?.remote&&prevPhase==='held'){
 const cleared=s.last?.cleared||[],event=cleared.length?(cleared.some(c=>c.value>=5)?'high_combo':'combo'):s.finisher===seat&&prevFin===null?'finish':reason==='delay'?'delay':prevFin!==null?'last_turn':null;
 const good=m.type==='swap'&&s.last.old>s.last.value,key=event?(event==='delay'?'block':'good'):good?'good':m.type==='flip'&&s.last.value>=9?'bad':null;
 say(seat,event&&(ctx.say?.(seat,event)||strategyLines[players[seat].characterId]?.[event])||key&&ctx.say?.(seat,key));}
 show();await present(m,seat,prevPhase,prevFin,from,heldRect);if(dead)return;
 busy=false;show();if(s.seat!==seat&&s.phase!=='summary')fx.play('turnStart',{el:q(`[data-board="${s.seat}"]`),mine:s.seat===me});
 if(queued){const x=queued;queued=null;if(net.isRemote(x.seat)&&remoteMoveOK(s,x.seat,x.m)){perform({type:x.m.type,i:x.m.i});return;}}
 schedule();
}
if(host)offs.push(net.onMove((seat,m)=>{if(dead||!net.isRemote(seat)||queued||!remoteMoveOK(s,seat,m))return false;
 if(busy){queued={seat,m};return true;}perform({type:m.type,i:m.i});return true;
}),net.on('lost',seat=>{if(queued?.seat===seat)queued=null;schedule();}));
async function pump(){
 if(pumping||dead)return;pumping=true;
 while(inbox.length&&!dead){const {v,rev}=inbox.shift();if(rev<=lastRev)continue;
 const consecutive=v.seq===(s.seq||0)+1,prevPhase=s.phase,prevFin=s.finisher,m=v.event,seat=m?.seat;
 const from=m?sourceRect(m,seat):null,heldRect=fx.rect(q('[data-pile="held"] .sk-card'));
 s=v;lastRev=rev;waiting=false;busy=true;flip=false;log=s.last?describe(s.last):'새 라운드 · 카드 두 장을 공개하세요.';show();
 if(consecutive&&m)await present(m,seat,prevPhase,prevFin,from,heldRect);
 }
 pumping=false;busy=false;if(!dead)show();
}
if(guest)offs.push(net.on('view',(v,rev)=>{if(v&&rev>lastRev){inbox.push({v,rev});pump();}}),
 net.on('reject',()=>{waiting=false;show();}),net.on('lost',()=>{waiting=false;lost=true;show();}),
 net.on('note',(type,d)=>{if(type==='say'&&d&&Number.isInteger(d.seat)&&players[d.seat]){say(d.seat,String(d.t||'').slice(0,200));show();}}),
 net.on('end',r=>{endRes=r;}));
const dragStyle=document.createElement('style');dragStyle.textContent='.g-skyjo [data-pile="held"]:not(:disabled){touch-action:none;cursor:grab}.g-skyjo .sk-drag-target{outline:3px solid #f1d27d!important;outline-offset:-2px}';root.append(dragStyle);
const dragAllowed=()=>!dead&&!busy&&!waiting&&!lost&&!flip&&!s.over&&s.seat===me&&s.phase==='held';
const dragTargets=()=>dragAllowed()?legalMoves(s).filter(m=>m.type==='swap'):[];
const dragMaster=BoardDrag.mount(root,{
 selector:'[data-pile="held"]',enabled:dragAllowed,revision:()=>s.seq||0,anchor:'center',touchLift:26,
 source:n=>dragAllowed()?{id:s.held,label:'가져온 카드'}:null,
 ghost:(t,n)=>BoardDrag.visualClone(n.querySelector('.sk-card')||n),
 ghostSize:()=>{const a=q('[data-pile="held"] .sk-card')?.getBoundingClientRect();return a?{width:a.width,height:a.height}:null},
 target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-i][data-seat]');return n&&+n.dataset.seat===me?{type:'swap',i:+n.dataset.i}:null},
 targets:dragTargets,key:a=>String(a.i),validate:(t,a)=>t.id===s.held&&dragTargets().some(m=>m.i===a.i),
 preview:(t,a,v)=>{for(const n of root.querySelectorAll('.sk-me [data-i]'))n.classList.toggle('sk-drag-target',!!a&&v.ok&&+n.dataset.i===a.i)},
 ...BoardDrag.recoveryOptions(net),
 commit:(t,a,{signal})=>{if(t.id!==s.held||!dragTargets().some(m=>m.i===a.i))return false;const before=s.seq||0,send=()=>perform({type:'swap',i:a.i}).catch(e=>console.error('Skyjo drag',e));if(guest)return BoardDrag.confirmView(net,()=>{send();return waiting;},v=>v.seq===before+1&&v.event?.type==='swap'&&v.event.seat===me&&v.event.i===a.i,signal);send();return (s.seq||0)!==before}
});
 if(guest)offs.push(BoardDrag.watchRecovery(net,dragMaster));
body.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||dead)return;if(b.hasAttribute('data-pause')){if(guest)return;paused=!paused;clearTimeout(timer);if(busy){b.textContent=paused?'AI 재개':'AI 정지';b.setAttribute('aria-pressed',String(paused));}else{show();if(!paused)schedule();}return;}if(busy||waiting)return;if(b.hasAttribute('data-next')){if(s.over){if(!ended){ended=true;fx.play(result(s).ranking.find(p=>p.seat===me).rank===1?'win':'lose',{el:q('.sk-me')});ctx.finish(guest&&endRes?endRes:result(s));}}else if(!guest)perform({type:'next'});return;}if(lost||s.seat!==me)return;if(b.dataset.mode){flip=b.dataset.mode==='flip';show();return;}const m=b.dataset.pile?{type:b.dataset.pile}:{type:s.phase==='setup'?'initial':flip?'flip':'swap',i:Number(b.dataset.i)};if(legalMoves(s).some(a=>a.type===m.type&&a.i===m.i))perform(m);});show();if(host)net.publish(s);schedule();prepareArt().catch(()=>{});const cardUi=attachCardUiPreset(root,'skyjo',{defaultPreset:2,css:SK_PARTY_CSS+SK_FINISH_CSS+SK_COMPACT_BOARDS_CSS+SK_CARD_SCALE_CSS+SK_OWN_BOARD_CSS+SK_RIVAL_READABLE_CSS});return {destroy(){dead=true;portraitObserver.disconnect();fx.releaseScope?.();cardUi.dispose();dragMaster.destroy();offs.forEach(f=>{try{f()}catch{}});clearTimeout(timer);container.replaceChildren();for(const url of ownedUrls)URL.revokeObjectURL(url);ownedUrls.clear();artCache.clear();}};}

export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};

// MOBILE UI RESET stage 4: native portrait layout only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-skyjo.g-skyjo{position:relative;box-sizing:border-box;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom) - env(safe-area-inset-top));padding:5px;gap:5px}
.g-skyjo.g-skyjo .sk-header{padding-right:43px;min-height:36px;gap:4px}
.g-skyjo.g-skyjo .sk-center{position:relative;order:1;gap:4px;padding:4px!important;overflow:visible}
.g-skyjo.g-skyjo .sk-pile{width:clamp(55px,18vw,78px)}
.g-skyjo.g-skyjo .sk-log{position:relative;min-height:0;padding:3px 5px;font-size:11px}
.g-skyjo.g-skyjo .sk-bubble{position:absolute!important;inset:auto 4px calc(100% + 3px) 4px!important;z-index:20!important;min-height:0!important;max-height:4.2em;overflow:hidden;pointer-events:none!important;background:#f3e3bd;color:#30281b;border-radius:5px}
.g-skyjo.g-skyjo .sk-me{order:2;flex:1 0 auto;width:100%;padding:4px!important;display:flex;flex-direction:column;justify-content:center}
.g-skyjo.g-skyjo .sk-me .sk-grid{width:min(100%,calc(100vw - 38px),calc(35dvh * .95238));max-width:none;gap:4px;margin:auto}
.g-skyjo.g-skyjo .sk-rivals,.g-skyjo.g-skyjo .sk-rivals.sk-many{order:3;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(110px,32%);grid-template-columns:none;gap:4px;max-height:none;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;justify-content:start;padding:2px}
.g-skyjo.g-skyjo .sk-rivals .sk-board{scroll-snap-align:start;padding:3px!important}
.g-skyjo.g-skyjo .sk-rivals .sk-grid{width:100%;max-width:none;gap:2px}
.g-skyjo.g-skyjo .sk-rivals .sk-person{gap:2px;min-width:0}
.g-skyjo.g-skyjo .sk-scorebox{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(94vw,420px);max-height:85dvh;overflow:auto;z-index:120;box-shadow:0 0 0 200vmax #0008}
}
`;

const SK_PARTY_CSS=`

.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-board:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(155deg,#ffffff18,#142b3040 54%,#09171c60)!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-board.sk-active:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){outline:2px solid #ffd989;outline-offset:-2px}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-center:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border-color:transparent!important;box-shadow:none!important}

.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-person{border-bottom:0}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-person .sk-avatar{border:0;background:transparent}
@media(max-width:700px) and (orientation:portrait){
 .g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals.sk-many{order:1;grid-auto-columns:minmax(112px,36%);gap:4px}
 .g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-center{order:2}
 .g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-me{order:3}
 .g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals .sk-board:only-child{min-width:135px}
 .g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-pile{width:clamp(58px,20vw,90px)}
}

`;

/* SKYJO S1 candidate: independent portrait layout and readable score arithmetic. */
const SK_FINISH_CSS=`
.g-skyjo.g-skyjo .sk-header{border:0;padding-bottom:0}
.g-skyjo.g-skyjo .sk-round-label{font-weight:800;color:#ffe6ac}
.g-skyjo.g-skyjo .sk-avatar:has(>.av:is(.ba-profile-standing,[data-ba-standing])){background:none!important;border:0!important;padding:0!important;border-radius:0!important;overflow:visible!important}
.g-skyjo.g-skyjo .sk-avatar>.av:is(.ba-profile-standing,[data-ba-standing]){width:100%!important;height:100%!important;border-radius:0!important;background-size:contain!important;background-position:center bottom!important;background-color:transparent!important;box-shadow:none!important}
.g-skyjo.g-skyjo .sk-card>.sk-corner-art{display:block;position:absolute;left:5%;top:3%;width:24%;height:21%;object-fit:contain;pointer-events:none;z-index:2}
.g-skyjo.g-skyjo .sk-card>.sk-clear-face{position:absolute;inset:0;width:100%!important;height:100%!important;z-index:5;pointer-events:none;box-shadow:0 0 10px #ffdc87}
.g-skyjo.g-skyjo .sk-scoreline{grid-template-columns:minmax(0,1fr) minmax(88px,1fr) minmax(45px,.6fr);align-items:center}
.g-skyjo.g-skyjo .sk-round-score{font-variant-numeric:tabular-nums;white-space:nowrap}
.g-skyjo.g-skyjo .sk-double{color:#903d29;font-weight:800;font-size:.85em}
.g-skyjo.g-skyjo.sk-settling .sk-scorebox{visibility:hidden;pointer-events:none}
@media(max-width:700px) and (orientation:portrait){
 body.playing:has(.g-skyjo) #app{min-height:0!important;padding:max(4px,env(safe-area-inset-top)) 4px calc(6px + env(safe-area-inset-bottom))!important}
 .g-skyjo.g-skyjo{height:calc(100dvh - max(4px,env(safe-area-inset-top)) - 6px - env(safe-area-inset-bottom));min-height:0!important;padding:4px!important;gap:4px;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:44px minmax(0,1fr) minmax(0,.85fr) minmax(0,1.35fr);--sk-rcols:3;--sk-rrows:1}
 .g-skyjo.g-skyjo[data-count="2"]{--sk-rcols:1}
 .g-skyjo.g-skyjo[data-count="3"]{--sk-rcols:2}
 .g-skyjo.g-skyjo[data-count="5"]{--sk-rcols:2;--sk-rrows:2;grid-template-rows:44px minmax(0,1.35fr) minmax(0,.85fr) minmax(0,1.35fr)}
 .g-skyjo.g-skyjo:is([data-count="6"],[data-count="7"]){--sk-rrows:2;grid-template-rows:44px minmax(0,1.4fr) minmax(0,.85fr) minmax(0,1.3fr)}
 .g-skyjo.g-skyjo[data-count="8"]{--sk-rcols:4;--sk-rrows:2;grid-template-rows:44px minmax(0,1.4fr) minmax(0,.85fr) minmax(0,1.3fr)}
 .g-skyjo.g-skyjo .sk-header{grid-row:1;min-height:0;padding:0 44px 0 3px;gap:4px;font-size:11px}
 .g-skyjo.g-skyjo .sk-header .sk-button{min-height:44px;white-space:nowrap;padding:2px 5px}
 .g-skyjo.g-skyjo .sk-rivals,.g-skyjo.g-skyjo .sk-rivals.sk-many,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals.sk-many{grid-row:2;order:1;display:grid;grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(var(--sk-rcols),minmax(0,1fr));grid-template-rows:repeat(var(--sk-rrows),minmax(0,1fr));max-height:none;min-height:0;overflow:visible;gap:3px;padding:0}
 .g-skyjo.g-skyjo .sk-rivals .sk-board,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals .sk-board:only-child{min-width:0;max-width:none;width:100%;height:100%;min-height:0;container-type:size;display:grid;grid-template-rows:30px minmax(0,1fr);gap:2px;padding:3px!important}
 .g-skyjo.g-skyjo .sk-rivals .sk-board:only-child{width:min(100%,220px);justify-self:center}
 .g-skyjo.g-skyjo .sk-rivals .sk-person{display:grid;grid-template-columns:20px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;align-items:center;gap:0 2px;margin:0;padding:0;min-height:0}
 .g-skyjo.g-skyjo .sk-rivals .sk-avatar{grid-row:1/3;width:20px!important;height:28px!important;font-size:10px}
 .g-skyjo.g-skyjo .sk-rivals .sk-person b{grid-column:2;grid-row:1;max-width:none;font-size:10px;white-space:nowrap}
 .g-skyjo.g-skyjo .sk-rivals .sk-points{grid-column:3;grid-row:1/3;font-size:10px;margin:0}
 .g-skyjo.g-skyjo .sk-rivals .sk-visible{display:block;grid-column:2;grid-row:2;font-size:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .g-skyjo.g-skyjo .sk-rivals .sk-grid{width:min(100%,max(0px,calc((100cqh - 36px)*.95238 + 1px)));max-width:none;min-width:0;gap:1px;margin:auto}
 .g-skyjo.g-skyjo .sk-rivals .sk-card{min-width:0;min-height:0;width:100%;aspect-ratio:5/7;border-radius:3px;font-size:clamp(8px,10cqw,18px)}
 .g-skyjo.g-skyjo .sk-rivals .sk-corner-art{display:none}
 .g-skyjo.g-skyjo .sk-center,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-center{grid-row:3;order:2;min-height:0;min-width:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;align-items:center;gap:2px;padding:2px!important}
 .g-skyjo.g-skyjo .sk-info{font-size:11px;line-height:1.15;min-height:0;padding:2px 4px}
 .g-skyjo.g-skyjo .sk-piles{container-type:size;height:100%;min-height:0;max-width:none;gap:clamp(8px,4vw,22px);align-items:center}
 .g-skyjo.g-skyjo .sk-pile,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-pile{width:min(25cqw,86px,max(16px,calc((100cqh - 17px)/1.4)));gap:1px;flex:none;font-size:9px}
 .g-skyjo.g-skyjo .sk-pile .sk-card{width:100%;min-height:0;aspect-ratio:5/7;font-size:clamp(10px,5vw,27px)}
 .g-skyjo.g-skyjo .sk-pile>span{padding:0;border:0;line-height:1.1;white-space:nowrap}
 .g-skyjo.g-skyjo .sk-pile.sk-placeholder{display:flex;opacity:.3}
 .g-skyjo.g-skyjo .sk-mode{grid-row:3;width:100%;gap:4px}
 .g-skyjo.g-skyjo .sk-mode .sk-button{flex:1;min-height:44px;font-size:12px;padding:3px}
 .g-skyjo.g-skyjo .sk-log{grid-row:4;font-size:10px;line-height:1.15;min-height:0;max-width:100%;padding:2px 4px;overflow:visible}
 .g-skyjo.g-skyjo .sk-standings{display:none}
 .g-skyjo.g-skyjo .sk-me,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-me{grid-row:4;order:3;container-type:size;display:grid;grid-template-rows:36px minmax(0,1fr);min-height:0;height:100%;width:100%;max-width:none;gap:3px;padding:4px!important}
 .g-skyjo.g-skyjo .sk-me .sk-person{display:grid;grid-template-columns:30px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;gap:0 4px;margin:0;padding:0}
 .g-skyjo.g-skyjo .sk-me .sk-avatar{grid-row:1/3;width:30px!important;height:36px!important}
 .g-skyjo.g-skyjo .sk-me .sk-person b{grid-column:2;grid-row:1}
 .g-skyjo.g-skyjo .sk-me .sk-points{grid-column:3;grid-row:1/3;margin:0;font-size:15px}
 .g-skyjo.g-skyjo .sk-me .sk-visible{display:block;grid-column:2;grid-row:2;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .g-skyjo.g-skyjo .sk-me .sk-grid{width:min(100%,max(0px,calc((100cqh - 45px)*.95238 + 2px)));max-width:none;min-width:0;gap:3px;margin:auto}
 .g-skyjo.g-skyjo .sk-me .sk-grid .sk-card{width:100%;min-width:0;min-height:0;aspect-ratio:5/7;font-size:clamp(12px,5vw,32px)}
 .g-skyjo.g-skyjo .sk-scorebox{width:min(94vw,420px);max-height:88dvh;overflow:auto;padding:10px}
}
`;

/* Local board density pass: dedicate height to cards, not empty rival panels.
   All 12 physical positions remain in the original 4-column / 3-row order. */
const SK_COMPACT_BOARDS_CSS=`
.g-skyjo .sk-watermark{display:none}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-board{position:relative;isolation:isolate}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-watermark{display:block;position:absolute;inset:2px;z-index:-1;pointer-events:none;border-radius:inherit;background-image:var(--ba-card-ui-portrait,none);background-repeat:no-repeat;background-position:right 35%;background-size:var(--ba-card-ui-portrait-size,auto 95%);opacity:.17}
.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-board>.sk-person,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-board>.sk-grid{position:relative;z-index:1}
@media(max-width:700px) and (orientation:portrait){
 .g-skyjo.g-skyjo{
  --sk-center-h:clamp(166px,28dvh,252px);
  --sk-rival-h:min(190px,calc((100vw - 28px)/var(--sk-rcols)*1.05 + 22px),max(72px,calc((100dvh - 44px - var(--sk-center-h) - 190px - 34px)/var(--sk-rrows))));
 }
 .g-skyjo.g-skyjo[data-count]{grid-template-rows:44px calc(var(--sk-rival-h)*var(--sk-rrows) + (var(--sk-rrows) - 1)*3px) var(--sk-center-h) minmax(0,1fr)}
 .g-skyjo.g-skyjo[data-count="2"]{--sk-rcols:2;--sk-rrows:1}
 .g-skyjo.g-skyjo[data-count="5"]{--sk-rcols:3;--sk-rrows:2}
 .g-skyjo.g-skyjo .sk-rivals,.g-skyjo.g-skyjo .sk-rivals.sk-many,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals.sk-many{grid-template-columns:repeat(calc(var(--sk-rcols)*2),minmax(0,1fr));grid-template-rows:repeat(var(--sk-rrows),minmax(0,1fr));align-items:stretch;gap:3px}
 .g-skyjo.g-skyjo .sk-rivals>.sk-board,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-rivals>.sk-board:only-child{grid-column:span 2;grid-row:auto;width:100%;min-width:0;max-width:none;grid-template-rows:22px minmax(0,1fr);padding:2px!important;gap:1px}
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals>.sk-board{grid-column:2/4}
 .g-skyjo.g-skyjo[data-count="5"] .sk-rivals>.sk-board:nth-child(4){grid-column:3/5}
 .g-skyjo.g-skyjo[data-count="6"] .sk-rivals>.sk-board:nth-child(4){grid-column:2/4}
 .g-skyjo.g-skyjo[data-count="8"] .sk-rivals>.sk-board:nth-child(5){grid-column:2/4}
 .g-skyjo.g-skyjo .sk-rivals .sk-person{grid-template-columns:17px minmax(0,1fr) auto;grid-template-rows:22px;gap:0 2px;min-height:0;white-space:nowrap}
 .g-skyjo.g-skyjo .sk-rivals .sk-avatar{grid-row:1;width:17px!important;height:22px!important}
 .g-skyjo.g-skyjo .sk-rivals .sk-person b{grid-column:2;grid-row:1;font-size:10px;max-width:none;align-self:center}
 .g-skyjo.g-skyjo .sk-rivals .sk-points{grid-column:3;grid-row:1;font-size:11px;min-height:0;padding:0 1px}
 .g-skyjo.g-skyjo .sk-rivals .sk-visible{display:none}
 .g-skyjo.g-skyjo .sk-rivals .sk-grid{grid-template-columns:repeat(4,minmax(0,1fr));width:min(100%,max(0px,calc((100cqh - 25px)*.95238 - 1px)));gap:1px;margin:0 auto;align-self:center}
 .g-skyjo.g-skyjo .sk-rivals .sk-card{box-shadow:0 1px 2px #0005;font-size:clamp(9px,10cqw,20px)}
 .g-skyjo.g-skyjo .sk-center,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-center{grid-template-rows:18px minmax(0,1fr) 44px 16px;gap:2px;padding:1px!important}
 .g-skyjo.g-skyjo .sk-info{grid-row:1;min-height:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:1px 3px;font-size:11px}
 .g-skyjo.g-skyjo .sk-piles{grid-row:2;gap:clamp(8px,3vw,18px);padding:1px 0;align-items:center}
 .g-skyjo.g-skyjo .sk-pile,.g-skyjo.g-skyjo[data-card-ui-preset="2"] .sk-pile{width:min(28cqw,110px,max(16px,calc((100cqh - 13px)/1.4)));gap:1px;font-size:10px}
 .g-skyjo.g-skyjo .sk-pile .sk-card{font-size:clamp(15px,6vw,35px)}
 .g-skyjo.g-skyjo .sk-log{grid-row:4;min-height:0;height:16px;padding:1px 3px;line-height:14px;white-space:nowrap;text-overflow:ellipsis}
 .g-skyjo.g-skyjo .sk-mode{grid-row:3}
 .g-skyjo.g-skyjo .sk-me .sk-grid{width:min(100%,max(0px,calc((100cqh - 45px)*.95238 + 2px)))}
 .g-skyjo.g-skyjo .sk-bubble{white-space:normal}
}
@media(min-width:800px) and (orientation:landscape){
 .g-skyjo.g-skyjo .sk-center .sk-pile{width:min(29cqw,33cqh,260px)}
 .g-skyjo.g-skyjo .sk-center .sk-info{min-height:1.6em}
 .g-skyjo.g-skyjo .sk-center .sk-log{min-height:2em}
}
`;

/* Explicit tracks prevent size-contained children from collapsing their grid's
   intrinsic width. Scale by the available region, not by text-label width. */
const SK_CARD_SCALE_CSS=`
@media(max-width:700px) and (orientation:portrait){
 .g-skyjo.g-skyjo[data-count]{
  --sk-center-h:clamp(182px,29dvh,270px);
  --sk-rival-h:min(210px,calc((100vw - 28px)/var(--sk-rcols)*1.05 + 40px),max(84px,calc((100dvh - 44px - var(--sk-center-h) - 228px - 34px)/var(--sk-rrows))));
  --sk-rival-head:38px;--sk-own-head:58px;
  justify-items:stretch;align-items:stretch;
 }
 .g-skyjo.g-skyjo[data-count="2"]{--sk-rcols:2}
 .g-skyjo.g-skyjo[data-count="5"]{--sk-rcols:2}
 .g-skyjo.g-skyjo[data-count="5"] .sk-rivals>.sk-board:nth-child(4){grid-column:span 2}
 .g-skyjo.g-skyjo[data-count]:is([data-count="6"],[data-count="7"],[data-count="8"]){--sk-rival-head:30px}
 .g-skyjo.g-skyjo[data-count] .sk-rivals>.sk-board{
  grid-template-columns:minmax(0,1fr);grid-template-rows:var(--sk-rival-head) minmax(0,1fr);justify-items:stretch;align-items:stretch;justify-content:stretch;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-person{
  width:100%;grid-template-columns:calc(var(--sk-rival-head)*.78) minmax(0,1fr) auto;grid-template-rows:1fr;gap:2px;align-items:center;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-avatar{
  width:calc(var(--sk-rival-head)*.78)!important;height:var(--sk-rival-head)!important;min-width:0;max-width:none;
 }
 .g-skyjo.g-skyjo[data-count] .sk-avatar>.av,.g-skyjo.g-skyjo[data-count] .sk-avatar>img{
  width:100%!important;height:100%!important;min-width:0;min-height:0;object-fit:contain;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid{
  width:min(100%,max(0px,calc((100cqh - var(--sk-rival-head) - 3px)*.95238 - 1px)))!important;max-width:none!important;justify-self:center;align-self:center;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center{
  width:100%;grid-template-columns:minmax(0,1fr)!important;justify-content:stretch!important;justify-items:stretch!important;align-items:stretch;grid-template-rows:20px minmax(0,1fr) 44px 18px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-info,.g-skyjo.g-skyjo[data-count] .sk-log{
  width:100%;max-width:none;justify-self:stretch;text-align:center;
 }
 .g-skyjo.g-skyjo[data-count] .sk-piles{
  width:100%!important;max-width:none!important;min-width:0;justify-self:stretch;justify-content:center;container-type:normal;gap:clamp(9px,4vw,22px);
 }
 .g-skyjo.g-skyjo[data-count] .sk-pile{
  width:min(27vw,120px,max(30px,calc((var(--sk-center-h) - 104px)/1.4)))!important;max-width:none!important;flex:0 0 auto;gap:2px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-pile .sk-card{
  width:100%!important;height:auto!important;max-width:none!important;aspect-ratio:5/7;flex:none;
 }
 .g-skyjo.g-skyjo[data-count] .sk-pile>span{width:100%;font-size:11px}
 .g-skyjo.g-skyjo[data-count] .sk-me{
  width:100%!important;max-width:none!important;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--sk-own-head) minmax(0,1fr);justify-content:stretch;justify-items:stretch;align-items:stretch;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-person{
  width:100%;grid-template-columns:46px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;gap:0 5px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-avatar{
  width:46px!important;height:58px!important;grid-row:1/3;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-grid{
  width:min(100%,max(0px,calc((100cqh - var(--sk-own-head) - 5px)*.95238 - 1px)))!important;max-width:none!important;min-width:0;justify-self:center;align-self:center;gap:3px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-grid .sk-card{
  width:100%!important;max-width:none!important;min-height:0;min-width:0;aspect-ratio:5/7;
 }
}
`;

/* Own board first: keep physical 4x3 order and 5:7 faces; use the remaining
   viewport for rivals and the shared piles instead of shrinking own cards. */
const SK_OWN_BOARD_CSS=`
@media(max-width:700px) and (orientation:portrait){
 .g-skyjo.g-skyjo[data-count]{
  --sk-center-h:clamp(142px,19dvh,174px);
  --sk-own-head:40px;
  --sk-own-target:min(calc((100vw - 30px)*1.05 + 52px),58dvh);
  --sk-rival-h:clamp(74px,calc((100dvh - 76px - var(--sk-center-h) - var(--sk-own-target) - (var(--sk-rrows) - 1)*3px)/var(--sk-rrows)),168px);
  --sk-rival-head:clamp(22px,4dvh,34px);
  grid-template-rows:44px calc(var(--sk-rival-h)*var(--sk-rrows) + (var(--sk-rrows) - 1)*3px) var(--sk-center-h) minmax(0,1fr);
 }
 .g-skyjo.g-skyjo[data-count]:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]){--sk-rival-head:24px}
 .g-skyjo.g-skyjo[data-count] .sk-me.sk-board{
  padding:3px!important;gap:2px;grid-template-rows:var(--sk-own-head) minmax(0,1fr);
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-person{
  grid-template-columns:32px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;min-height:0;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-avatar{
  width:32px!important;height:40px!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-grid{
  grid-template-columns:repeat(4,minmax(0,1fr));
  width:min(100%,max(0px,calc((100cqh - var(--sk-own-head) - 2px - 6px)*.95238 + 9px)))!important;
  gap:3px;margin:0 auto;align-self:center;justify-self:center;
 }
 .g-skyjo.g-skyjo[data-count] .sk-me .sk-grid .sk-card{
  height:auto!important;aspect-ratio:5/7;font-size:clamp(18px,7.5vw,38px);
 }
 .g-skyjo.g-skyjo[data-count] .sk-center{
  grid-template-rows:18px minmax(0,1fr) 16px;gap:2px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center:has(>.sk-mode){
  grid-template-columns:minmax(0,1fr) clamp(92px,26vw,122px)!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-info{grid-row:1;grid-column:1/-1}
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-log{grid-row:3;grid-column:1/-1}
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-piles{
  grid-row:2;grid-column:1;container-type:size;gap:4px;padding:0;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-pile{
  width:min(30cqw,max(18px,calc((100cqh - 17px)/1.4)),92px)!important;gap:1px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-pile>span{font-size:10px}
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-mode{
  grid-row:2;grid-column:2;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:3px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-center .sk-mode .sk-button{
  flex:0 0 auto;min-height:44px;width:100%;padding:2px!important;font-size:11px;
 }
}
`;

/* Rivals are observation boards, not playable hands. Compact score tiles retain
   the 4x3 slot order and original numeral art; own and center cards stay 5:7. */
const SK_RIVAL_READABLE_CSS=`
@media(max-width:700px) and (orientation:portrait){
 .g-skyjo.g-skyjo[data-count]{
  --sk-own-target:min(calc((100vw - 30px)*1.05 + 52px),54dvh);
  --sk-rival-h:clamp(122px,calc((100dvh - 76px - var(--sk-center-h) - var(--sk-own-target))/var(--sk-rrows)),168px);
  --sk-rival-head:42px;
 }
 .g-skyjo.g-skyjo[data-count="2"]{--sk-rcols:1}
 .g-skyjo.g-skyjo[data-count]:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]){
  --sk-own-target:min(calc((100vw - 30px)*1.05 + 52px),48dvh);
  --sk-rival-h:clamp(90px,calc((100dvh - 76px - var(--sk-center-h) - var(--sk-own-target) - 3px)/2),114px);
  --sk-rival-head:29px;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals>.sk-board{
  grid-column:span 2!important;min-width:0;min-height:0;gap:2px;
  border-width:1px!important;padding:3px!important;border-radius:5px;
 }
 .g-skyjo.g-skyjo[data-count="6"] .sk-rivals>.sk-board:nth-child(4){grid-column:2/4!important}
 .g-skyjo.g-skyjo[data-count="8"] .sk-rivals>.sk-board:nth-child(5){grid-column:2/4!important}
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-person{
  grid-template-columns:calc(var(--sk-rival-head)*.8) minmax(0,1fr);
  grid-template-rows:1fr 1fr;gap:0 3px;border:0;margin:0;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-avatar{
  grid-row:1/3;grid-column:1;width:calc(var(--sk-rival-head)*.8)!important;
  height:var(--sk-rival-head)!important;min-width:0;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-person b{
  grid-row:1;grid-column:2;font-size:12px;line-height:1;max-width:none;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-person .sk-points{
  grid-row:2;grid-column:2;justify-self:start;align-self:center;
  font-size:13px!important;line-height:1;min-height:0!important;margin:0;
  padding:0 2px!important;border:0!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid{
  width:100%!important;height:100%;max-width:none!important;
  min-height:0;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));
  gap:2px;margin:0;align-self:stretch;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-card{
  width:100%!important;height:100%!important;max-height:none;aspect-ratio:auto;
  min-width:0;min-height:0;border-radius:3px;border:1px solid #ffffff50!important;
  box-shadow:none;text-shadow:0 1px 2px #000a;
  background:var(--sk-card)!important;font-size:clamp(12px,5vw,21px)!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-card:before,
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-art,
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-corner-art{display:none}
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-number-art{
  width:94%;height:94%;object-fit:contain;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-back{
  background:#34465e!important;color:#c7d5df;font-size:0!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-back:before{
  display:grid;place-items:center;content:'◆';position:absolute;inset:0;border:0;
  font-size:10px;color:#a9bfd5;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-empty{
  background:#10292844!important;border:1px dashed #ffffff35!important;
 }
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-grid .sk-last{outline:2px solid #fff;outline-offset:-2px}
 .g-skyjo.g-skyjo[data-count] .sk-rivals .sk-active{outline:2px solid #ffdb8a!important;outline-offset:-2px}
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals>.sk-board:only-child{
  grid-template-columns:minmax(88px,.8fr) minmax(0,1.2fr);grid-template-rows:minmax(0,1fr);
  width:100%;max-width:none;gap:7px;
 }
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals .sk-person{
  grid-template-columns: minmax(0,1fr);grid-template-rows:minmax(0,1fr) 16px 18px;justify-items:center;
 }
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals .sk-avatar{
  grid-row:1;grid-column:1;width:100%!important;height:100%!important;max-width:74px;
 }
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals .sk-person b{grid-row:2;grid-column:1}
 .g-skyjo.g-skyjo[data-count="2"] .sk-rivals .sk-person .sk-points{grid-row:3;grid-column:1;justify-self:center}
 .g-skyjo.g-skyjo[data-count]:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]) .sk-rivals .sk-person b{font-size:10px}
 .g-skyjo.g-skyjo[data-count]:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]) .sk-rivals .sk-person .sk-points{font-size:11px!important}
}
`;
