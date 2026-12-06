// Yahtzee classic rules; no DOM, global randomness, or assets.
const CATS=["ones","twos","threes","fours","fives","sixes","three","four","house","small","large","yahtzee","chance"];
const BASE=[2,5,8,11,14,17,19,12,16,20,22,17,18];
const outcomeCache=new Map();
function counts(d){const c=Array(6).fill(0);for(const v of d)c[v-1]++;return c}
function score(d,k,joker=false){const c=counts(d),sum=d.reduce((a,b)=>a+b,0),n=CATS.indexOf(k),max=Math.max(...c),run=c.map(v=>v?1:0).join("");if(n<0)throw Error("Unknown category");if(n<6)return c[n]*(n+1);switch(k){case"three":return max>=3?sum:0;case"four":return max>=4?sum:0;case"house":return joker||(c.includes(3)&&c.includes(2))?25:0;case"small":return joker||run.includes("1111")?30:0;case"large":return joker||run.includes("11111")?40:0;case"yahtzee":return max===5?50:0;case"chance":return sum}}
function offers(d,sheet){const empty=CATS.filter(k=>sheet[k]===null),five=d.every(v=>v===d[0]),joker=five&&sheet.yahtzee!==null,extra=five&&sheet.yahtzee===50?100:0;if(joker){const upper=CATS[d[0]-1];if(empty.includes(upper))return [{type:"score",key:upper,points:d[0]*5,extra}];const lower=empty.filter(k=>CATS.indexOf(k)>=6);if(lower.length)return lower.map(key=>({type:"score",key,points:score(d,key,true),extra}));return empty.map(key=>({type:"score",key,points:0,extra}))}return empty.map(key=>({type:"score",key,points:score(d,key),extra}))}
function totals(p){const upper=CATS.slice(0,6).reduce((s,k)=>s+(p.sheet[k]??0),0),lower=CATS.slice(6).reduce((s,k)=>s+(p.sheet[k]??0),0),bonus=upper>=63?35:0;return {upper,lower,bonus,extra:p.extra,total:upper+lower+bonus+p.extra}}
function newGame({players}){if(players.length<1||players.length>4)throw Error("1–4 players");return {players:players.map(p=>({seat:p.seat,sheet:Object.fromEntries(CATS.map(k=>[k,null])),extra:0})),turn:0,rolls:0,dice:[],last:null}}
function isOver(s){return s.turn>=13*s.players.length}
function currentSeat(s){return isOver(s)?null:s.players[s.turn%s.players.length].seat}
function legalMoves(s){if(isOver(s))return [];if(!s.rolls)return [{type:"roll",mask:0}];const p=s.players[s.turn%s.players.length];const a=offers(s.dice,p.sheet);if(s.rolls<3)for(let mask=0;mask<31;mask++)a.push({type:"roll",mask});return a}
function applyMove(s,m,rng){const a=legalMoves(s).find(x=>x.type===m?.type&&(x.type==="roll"?x.mask===m.mask:x.key===m.key));if(!a)throw Error("Illegal Yahtzee move");if(a.type==="roll"){s.dice=Array.from({length:5},(_,i)=>a.mask&(1<<i)?s.dice[i]:1+rng.int(6));s.rolls++;s.last={type:"roll",mask:a.mask,turn:s.turn,roll:s.rolls};return}const p=s.players[s.turn%s.players.length];p.sheet[a.key]=a.points;p.extra+=a.extra;s.last={...a,seat:p.seat,turn:s.turn};s.turn++;s.rolls=0;s.dice=[]}
function result(s){const ranking=s.players.map(p=>({seat:p.seat,score:totals(p).total})).sort((a,b)=>b.score-a.score);ranking.forEach((p,i)=>p.rank=i&&p.score===ranking[i-1].score?ranking[i-1].rank:i+1);return {ranking,summary:ranking.map(p=>p.score).join(" / "),detail:{players:s.players.map(p=>({seat:p.seat,sheet:p.sheet,...totals(p)}))}}}
function utility(a,p){const i=CATS.indexOf(a.key);let u=a.points+a.extra-BASE[i];if(i<6){const upper=totals(p).upper,remaining=CATS.slice(0,6).reduce((n,k,j)=>n+(p.sheet[k]===null&&j!==i?5*(j+1):0),0);if(upper<63&&upper+a.points+remaining>=63)u+=Math.min(a.points,63-upper)*.45;if(upper<63&&upper+a.points>=63)u+=20}if(a.key==="yahtzee"&&a.points===50)u+=12;return u}
function distributions(n){if(outcomeCache.has(n))return outcomeCache.get(n);const out=[];function rec(left,min,a,ways){if(!left){const c=counts(a);let w=1;for(let j=2;j<=n;j++)w*=j;for(const x of c)for(let j=2;j<=x;j++)w/=j;out.push([a,w/6**n]);return}for(let v=min;v<=6;v++)rec(left-1,v,[...a,v],ways)}rec(n,1,[],1);outcomeCache.set(n,out);return out}
function simpleChoose(s,p,legal,traits,rng,skill){
 const risk=traits.risk??5,pat=traits.patience??5,scores=legal.filter(a=>a.type==='score'),c=counts(s.dice);
 let best=null,bv=-Infinity;
 for(const a of scores){let v=a.points+a.extra-(skill>=4?BASE[CATS.indexOf(a.key)]*.4:0)+(rng.next()-.5)*(6-skill)*2;if(v>bv){bv=v;best=a;}}
 const rolls=legal.filter(a=>a.type==='roll');
 if(!rolls.length||best.extra>0||best.points>=40||best.points>=Math.max(12,22+(risk-5)*1.6-(pat-5)*.65+(s.rolls===1?3:0)))return {move:best,reason:'bank-score'};
 const focus=c.map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n||b.i-a.i)[0].i+1;
 let mask=0;for(let i=0;i<5;i++)if(s.dice[i]===focus)mask|=1<<i;
 if(skill>=4&&(p.sheet.small===null||p.sheet.large===null)){
  let runMask=0,bestLen=0;for(let start=1;start<=3;start++){let seen=new Set(),m=0;for(let i=0;i<5;i++){let d=s.dice[i];if(d>=start&&d<=start+3&&!seen.has(d)){seen.add(d);m|=1<<i;}}if(seen.size>bestLen){bestLen=seen.size;runMask=m;}}
  if(bestLen>=3&&bestLen>c[focus-1])mask=runMask;
 }
 const move=rolls.find(a=>a.mask===mask)??best;return {move,reason:move.type==='roll'?'expected-value':'bank-score',search:{examined:scores.length,depth:0}};
}
function botChoose(s,traits={},rng){const legal=legalMoves(s);if(!s.rolls)return {move:legal[0],reason:"first-roll"};const p=s.players[s.turn%s.players.length];let best=null,bestValue=-Infinity;const skill=Math.max(1,Math.min(10,Math.round(Number(traits.skill)||5)));if(traits.random||skill===1)return {move:rng.pick(legal),reason:"random"};if(skill<=5)return simpleChoose(s,p,legal,traits,rng,skill);const noise=(10-skill)*.19;const jitter=()=>noise?(rng.next()-.5)*noise:0;for(const a of legal.filter(x=>x.type==="score")){const v=utility(a,p)+jitter();if(v>bestValue){best=a;bestValue=v}}if(s.rolls<3){const unique=new Set(),memo=new Map();for(const a of (skill>=9?legal.filter(x=>x.type==="roll"):rng.shuffle(legal.filter(x=>x.type==="roll")).slice(0,8+(skill-6)*8))){const kept=s.dice.filter((_,i)=>a.mask&(1<<i)).sort((x,y)=>x-y),sig=kept.join("");if(unique.has(sig))continue;unique.add(sig);let ev=0;for(const [fresh,prob] of distributions(5-kept.length)){const d=[...kept,...fresh].sort((x,y)=>x-y),key=d.join("");let v=memo.get(key);if(v===undefined){v=Math.max(...offers(d,p.sheet).map(o=>utility(o,p)));memo.set(key,v)}ev+=prob*v}ev+=(s.rolls===1?1.2:0)+((traits.risk??5)-5)*.22+((traits.patience??5)-5)*.1+jitter();if(ev>bestValue){bestValue=ev;best=a}}}return {move:best,reason:best.type==="roll"?"expected-value":"bank-score"}}
function viewFor(s,seat){return JSON.parse(JSON.stringify(s))}
export {CATS,score,offers,totals,newGame,isOver,currentSeat,legalMoves,applyMove,result,botChoose,viewFor};
