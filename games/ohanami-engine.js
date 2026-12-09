const engine = function(){
const meta={id:'ohanami',name:'오하나미',version:'0.2.6',compatVersion:1,players:{min:2,max:4},minutes:20,campaign:null,net:{guests:1,multiGuests:3}};
const kind=n=>n%7===0?'stone':n%3===0?'plant':n%2===0?'water':'sakura';
const deck=()=>Array.from({length:120},(_,i)=>i+1);
const count=g=>g.flat().reduce((a,n)=>(a[kind(n)]++,a),{water:0,plant:0,stone:0,sakura:0});
const pink=n=>{n=Math.min(15,n);return n*(n+1)/2};
const points=(g,r)=>{const c=count(g);return 3*c.water+(r>=2?4*c.plant:0)+(r===3?7*c.stone+pink(c.sakura):0)};
const clone=g=>g.map(a=>a.slice());
const can=(g,n)=>!g.length||n<g[0]||n>g[g.length-1];
function put(g,n,d){if(d===-1)return true;if(!Number.isInteger(d)||d<0||d>2||!can(g[d],n))return false;const a=g[d];if(!a.length||n>a[a.length-1])a.push(n);else a.unshift(n);return true;}
function deal(s){s.hands=s.players.map(()=>s.deck.splice(0,10));s.turn=0;s.next=0;s.pending=s.players.map(()=>null);}
function newGame({players,rng}){if(players.length<2||players.length>4)throw Error('2-4 players');let a=deck();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng.next()*(i+1));[a[i],a[j]]=[a[j],a[i]];}const s={players:players.map((p,i)=>({seat:i,human:!!p.human,characterId:p.characterId??null})),deck:a,round:1,turn:0,next:0,over:false,gardens:players.map(()=>[[],[],[]]),scores:players.map(()=>0),discard:[],history:[],last:null};deal(s);return s;}
const currentSeat=s=>s.next, isOver=s=>s.over;
function plans(g,h){const out=[];for(const a of h)for(const b of h){if(a===b)continue;for(let x=-1;x<3;x++){const t=clone(g);if(!put(t,a,x))continue;for(let y=-1;y<3;y++){if(y===-1||can(t[y],b))out.push({cards:[a,b],dest:[x,y]});}}}return out;}
const legalMoves=s=>s.over?[]:plans(s.gardens[s.next],s.hands[s.next]);
function validate(s,i,m){if(!m||!Array.isArray(m.cards)||!Array.isArray(m.dest)||m.cards.length!==2||m.dest.length!==2||m.cards[0]===m.cards[1]||!m.cards.every(x=>s.hands[i].includes(x)))return false;const g=clone(s.gardens[i]);return m.cards.every((x,j)=>put(g,x,m.dest[j]));}
function applyMove(s,m){if(s.over||!validate(s,s.next,m))throw Error('illegal move');s.pending[s.next]={cards:m.cards.slice(),dest:m.dest.slice()};s.next++;if(s.next<s.players.length)return;
const n=s.players.length,dir=s.round===2?-1:1,plays=s.pending;for(let i=0;i<n;i++){const p=plays[i];p.cards.forEach((v,j)=>{if(p.dest[j]===-1)s.discard.push(v);else put(s.gardens[i],v,p.dest[j]);});s.hands[i]=s.hands[i].filter(v=>!p.cards.includes(v));}
s.last={round:s.round,turn:s.turn+1,placed:plays.map(p=>p.cards.filter((_,j)=>p.dest[j]!==-1)),discardCounts:plays.map(p=>p.dest.filter(d=>d===-1).length),settlement:null};s.next=0;s.pending=s.players.map(()=>null);s.turn++;
if(s.turn<5){const old=s.hands;s.hands=old.map((_,i)=>old[(i-dir+n)%n]);return;}
const gained=s.gardens.map(g=>points(g,s.round));s.scores=s.scores.map((v,i)=>v+gained[i]);const settlement={round:s.round,gained,scores:s.scores.slice()};s.history.push(settlement);s.last.settlement=settlement;if(s.round===3)s.over=true;else{s.round++;deal(s);}}
function result(s){const list=s.scores.map((score,seat)=>({seat,score,pink:count(s.gardens[seat]).sakura})).sort((a,b)=>b.score-a.score||b.pink-a.pink||a.seat-b.seat);let rank=1;return {ranking:list.map((p,i)=>{if(i&&(p.score!==list[i-1].score||p.pink!==list[i-1].pink))rank=i+1;return {seat:p.seat,score:p.score,rank};}),summary:'3라운드 정원 점수',detail:{rounds:s.history}};}
// Cards blocked by all three gardens are precisely the intersection of their closed ranges.
function coverage(g){return g.some(a=>!a.length)?120:120-Math.max(0,Math.min(...g.map(a=>a[a.length-1]))-Math.max(...g.map(a=>a[0]))+1);}
// Ohanami-local archetypes. Shared character traits remain unchanged.
const profiles={rapi:'stable',edel:'counter',yuno:'collector',yukiteru:'stable',scarlet:'balanced',frieren:'collector',fern:'stable',stark:'stable',levi:'counter',eren:'collector',mikasa:'counter',erwin:'balanced',shinchan:'collector',chiikawa:'stable',hachiware:'balanced',usagi:'collector',yunseo:'balanced',hitori:'balanced',ryo:'counter',kita:'counter'};
const botProfile=id=>Object.hasOwn(profiles,id)?profiles[id]:'balanced';
function botChoose(s,traits={},rng,context={}){
 // S4 competitive AI bands; character ratings and personality remain intact.
 const rawSkill=traits?.skill??5;if(rawSkill>1)traits={...traits,skill:rawSkill<=3?2:rawSkill<=6?5:rawSkill<=8?8:10};
const i=context.seat??s.next,g=s.gardens[i],h=s.hands[i],r=s.round,c=count(g),n=s.players.length,remaining=30-(r-1)*10-s.turn*2-2,opp=s.gardens[(i+(r===2?-1:1)+n)%n],oc=count(opp);const skill=Math.max(0,Math.min(1,(traits.skill??5)/10)),risk=(traits.risk??5)/10,ag=(traits.aggression??5)/10;
const profile=botProfile(s.players[i].characterId),params={stable:[.16,.20],balanced:[.27,.25],collector:[.43,.25],counter:[.25,.48]}[profile];
// Only public gardens are observed; no access to opponents' hands or pending moves.
const threats=s.gardens.map((a,j)=>j===i?0:count(a).sakura),next=(i+(r===2?-1:1)+n)%n;
const value=(x,p)=>{switch(kind(x)){case 'water':return 3*(4-r);case 'plant':return 4*(r===3?1:2);case 'stone':return 7;default:return p>=15?.05:Math.min(15,p+1+remaining*params[0]*(.85+risk*.3)*(n===2?.85:1));}};
const deny=x=>{if(kind(x)!=='sakura')return opp.some(a=>can(a,x))?Math.min(12,value(x,oc.sakura))*.055*ag:0;
 let best=0;for(let j=0;j<n;j++){if(j===i||!s.gardens[j].some(a=>can(a,x)))continue;const p=threats[j];if(p>=15)continue;
 const pace=(r-1)*10+s.turn*2,focus=p>=Math.max(2,pace*.40)?1.5:1;
 const distance=j===next?1:.48;best=Math.max(best,Math.min(15,p+1+remaining*.29)*params[1]*(.75+ag*.5)*focus*distance*(n===2?1.3:1));}
 return best;};
const denial=new Map(h.map(x=>[x,deny(x)]));
const before=coverage(g);let best=null;for(const m of plans(g,h)){let t=clone(g),v=0,p=c.sakura;for(let j=0;j<2;j++){const x=m.cards[j],d=m.dest[j];if(d!==-1){v+=value(x,p);if(kind(x)==='sakura')p++;put(t,x,d);}else v-=.7;v+=denial.get(x);}
if(remaining>0){const span=a=>a.length?a[a.length-1]-a[0]:0;v+=(coverage(t)-before)*remaining*(.017+.009*skill);v-=(t.reduce((q,a)=>q+span(a),0)-g.reduce((q,a)=>q+span(a),0))*remaining*.0018;v-= (t.filter(a=>a.length).length-g.filter(a=>a.length).length)*Math.min(2,remaining*.08);}
const patience=(traits.patience??5)/10;
v+=(patience-.5)*.16*(m.dest[0]===m.dest[1]&&m.dest[0]>=0?1:0);
v+=(rng.next()-.5)*(1-skill)*.65;if(!best||v>best.v)best={v,move:m};}return {move:best.move,reason:best.move.dest.includes(-1)?'discard':'plan'};}
// The entire draft selection stays host-private until every seat has committed.
function viewFor(s,seat){return {players:s.players.map(p=>({seat:p.seat})),hands:s.hands.map((h,i)=>i===seat?h.slice():h.map(()=>null)),deckCount:s.deck.length,round:s.round,turn:s.turn,next:s.next,over:s.over,gardens:JSON.parse(JSON.stringify(s.gardens)),scores:s.scores.slice(),history:JSON.parse(JSON.stringify(s.history)),last:s.last?JSON.parse(JSON.stringify(s.last)):null,pending:s.players.map(()=>null),submitted:!!s.netReadySeats?.includes(seat)};}
return {meta,kind,deck,count,pink,points,can,put,plans,newGame,currentSeat,isOver,legalMoves,validate,applyMove,result,botChoose,botProfile,viewFor};
};
export const {meta,kind,deck,count,pink,points,can,put,plans,newGame,currentSeat,isOver,legalMoves,validate,applyMove,result,botChoose,botProfile,viewFor}=engine();
