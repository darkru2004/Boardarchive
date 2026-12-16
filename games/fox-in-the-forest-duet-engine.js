// Fox in the Forest: Duet (2020), Side A validation build. No shared engine or existing game mutation.
// Rules: https://cdn.1j1ju.com/medias/4e/30/28-the-fox-in-the-forest-duet-rulebook.pdf
// Movement values: https://kuribodo.com/bga_thefoxintheforestduet/
// Blocked plus locations replenish at nearest uncovered space (explicit implementation interpretation).
function makeEngine(){
const meta={id:"fox-in-the-forest-duet",name:"숲속의 여우 듀엣",version:"0.1.2",players:{min:2,max:2},minutes:30,autosave:{schema:1}};
const ERWIN="erwin", SUITS=["비둘기","장미","별"], PAWS=[0,0,3,2,1,1,2,0,2,0,3], ALL=Array.from({length:30},(_,i)=>i);
const rank=c=>c%10+1,suit=c=>Math.floor(c/10),paws=c=>PAWS[rank(c)], label=c=>`${SUITS[suit(c)]} ${rank(c)}`;
const sum=a=>a.reduce((x,y)=>x+y,0), copy=x=>JSON.parse(JSON.stringify(x));
function shuffle(rng){const a=ALL.slice();for(let i=a.length-1;i>0;i--){const j=rng.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(s,rng){const d=shuffle(rng);s.hands=[d.splice(0,11),d.splice(0,11)];s.decree=d.shift();s.deck=d;s.discard=[];s.trick=[];s.phase="play";s.actor=1-s.dealer;s.leader=s.actor;s.tricks=0;s.gifts=null;s.last=null}
function newGame({rng,options={}}){const s={round:1,dealer:options.dealer===0||options.dealer===1?options.dealer:rng.int(2),difficulty:1,center:5,pos:5,lo:0,hi:10,gems:[1,1,2,1,1,0,1,1,2,1,1],forest:4,plus:[1,3,5,7,9],status:"playing",reason:null,collected:0,serial:0};deal(s,rng);return s}
const isOver=s=>s.status!=="playing",currentSeat=s=>s.actor;
function winner(trick,decree){const [a,b]=trick,t=suit(decree),sa=suit(a.card),sb=suit(b.card);return (sa===sb?rank(b.card)>rank(a.card):sb===t)?b.seat:a.seat}
function playMoves(hand,trick){const lead=trick[0]?.card,matching=lead===undefined||rank(lead)===9?[]:hand.filter(c=>suit(c)===suit(lead));return (matching.length?matching:hand).map(card=>({type:"play",card}))}
function moveOptions(trick,w){const cards=trick.map(t=>t.card),g=cards.filter(c=>rank(c)===5).length,reverse=cards.some(c=>rank(c)===1),dir=w===0?-1:1,steps=new Set();for(let mask=0;mask<4;mask++){if((mask&1)+((mask>>1)&1)>g)continue;const n=cards.reduce((a,c,i)=>a+((mask>>i)&1?0:paws(c)),0);steps.add(n*dir||0);if(reverse)steps.add(-n*dir||0)}return [...steps].sort((a,b)=>a-b).map(step=>({type:"move",step}))}
function legalMoves(s){if(isOver(s))return [];const h=s.hands[s.actor];switch(s.phase){case"play":return playMoves(h,s.trick);case"fox-target":return [0,1].map(seat=>({type:"fox-target",seat}));case"fox-swap":return [{type:"fox-pass"},...h.map(card=>({type:"fox-swap",card}))];case"gift":return h.map(card=>({type:"gift",card}));case"move":return moveOptions(s.trick,s.actor);case"round-end":return [...(s.pos!==s.lo?[{type:"forest",side:-1}]:[]),...(s.pos!==s.hi?[{type:"forest",side:1}]:[])];default:throw Error("unknown phase "+s.phase)}}
function afterAbility(s){if(s.trick.length===1){s.phase="play";s.actor=1-s.trick[0].seat}else{s.phase="move";s.actor=winner(s.trick,s.decree)}}
function cover(s,side){const from=side<0?s.lo:s.hi,to=from-side;s.gems[to]+=s.gems[from];s.gems[from]=0;if(side<0)s.lo++;else s.hi--;s.forest--}
function end(s,status,reason){s.status=status;s.reason=reason;s.phase="done"}
function finishTrick(s,step,rng){const w=s.actor,from=s.pos,target=from+step;let collected=0,overflow=false;if(target<s.lo||target>s.hi){overflow=true;if(!s.forest){end(s,"lost","forest");return}cover(s,target<s.lo?-1:1);s.pos=s.center}else{s.pos=target;if(s.gems[target]){s.gems[target]--;s.collected++;collected=1}}
s.last={type:"trick",winner:w,from,to:s.pos,step,collected,overflow,cards:s.trick.map(t=>({...t}))};s.discard.push(...s.trick.map(t=>t.card));s.trick=[];s.tricks++;
if(!sum(s.gems)){end(s,"won","gems");return}
if(s.tricks<11){s.phase="play";s.actor=w;s.leader=w;return}
if(s.round===3){end(s,"lost","time");return}
for(const i of s.plus){s.gems[Math.max(s.lo,Math.min(s.hi,i))]++}
if(s.forest){s.phase="round-end";s.actor=0}else nextRound(s,rng)}
function nextRound(s,rng){s.round++;s.dealer=1-s.dealer;deal(s,rng)}
function applyMove(s,m,rng){if(!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error("illegal move "+JSON.stringify(m));s.serial++;let actor=s.actor,h=s.hands[actor];switch(m.type){
case"play":h.splice(h.indexOf(m.card),1);s.trick.push({seat:actor,card:m.card});if(rank(m.card)===3){s.phase="fox-target";break}if(rank(m.card)===7&&s.hands.every(x=>x.length>0)){s.phase="gift";s.gifts={first:actor,picks:[null,null]};break}afterAbility(s);break;
case"fox-target":s.actor=m.seat;s.phase="fox-swap";break;
case"fox-pass":afterAbility(s);break;
case"fox-swap":h[h.indexOf(m.card)]=s.decree;s.decree=m.card;afterAbility(s);break;
case"gift":s.gifts.picks[actor]=m.card;if(s.gifts.picks[1-actor]===null){s.actor=1-actor;break}for(let i=0;i<2;i++){const own=s.gifts.picks[i],other=s.gifts.picks[1-i];s.hands[i][s.hands[i].indexOf(own)]=other}s.gifts=null;afterAbility(s);break;
case"move":finishTrick(s,m.step,rng);break;
case"forest":cover(s,m.side);nextRound(s,rng);break;
}return s}
function viewFor(s,seat){return {seat,round:s.round,phase:s.phase,actor:s.actor,leader:s.leader,pos:s.pos,center:s.center,lo:s.lo,hi:s.hi,gems:s.gems.slice(),forest:s.forest,decree:s.decree,trick:copy(s.trick),hand:s.hands[seat].slice(),counts:s.hands.map(h=>h.length),remembered:s.discard.slice(),tricks:s.tricks,collected:s.collected,status:s.status,moves:seat===s.actor?copy(legalMoves(s)):[]}}
function posValue(v,step){const t=v.pos+step;if(t<v.lo||t>v.hi){if(!v.forest)return -1000;const edge=t<v.lo?v.lo:v.hi;return -6+(v.gems[edge]>0?1.5:0)-.5*(4-v.forest)}
const rem=sum(v.gems),n=v.gems[t];if(n&&rem===1)return 1000;let distance=99;for(let i=v.lo;i<=v.hi;i++)if(v.gems[i]-(i===t&&n?1:0)>0)distance=Math.min(distance,Math.abs(i-t));if(distance===99)distance=0;return (n?10:0)-distance*1.35-.16*Math.abs(t-v.center)+(n>1?.7:0)}
function trickValue(v,trick,decree=v.decree){const w=winner(trick,decree),opts=moveOptions(trick,w);return Math.max(...opts.map(m=>posValue(v,m.step)))}
function unknownCards(v){const used=new Set([...v.hand,...v.remembered,...v.trick.map(t=>t.card),v.decree]);return ALL.filter(c=>!used.has(c))}
function evalPlay(v,card,decree=v.decree){const mine={seat:v.seat,card};if(v.trick.length)return trickValue(v,[...v.trick,mine],decree);const unknown=unknownCards(v);if(!unknown.length)return 0;const values=unknown.map(c=>trickValue(v,[mine,{seat:1-v.seat,card:c}],decree));const same=unknown.map((c,i)=>suit(c)===suit(card)?values[i]:null).filter(x=>x!==null);const pool=rank(card)!==9&&same.length?same:values;const avg=a=>sum(a)/a.length;const top=a=>{const b=a.slice().sort((x,y)=>y-x);return avg(b.slice(0,Math.max(1,Math.ceil(b.length/3))))};return .58*avg(pool)+.42*top(pool)}
function chooseFromView(v,rng,random=false){const a=v.moves;if(!a.length)throw Error("no legal action");if(random)return {move:a[rng.int(a.length)],reason:"random"};let best=-Infinity,choices=[];for(const m of a){let score=0;switch(m.type){case"play":score=evalPlay(v,m.card)+.16*paws(m.card);if(rank(m.card)===7)score+=.12;break;case"move":score=posValue(v,m.step);break;case"fox-target":score=m.seat===v.seat?.2:0;break;case"fox-pass":case"fox-swap":{const d=m.type==="fox-pass"?v.decree:m.card;if(v.trick.length===2)score=trickValue(v,v.trick,d);else{const other=v.trick[0]?.seat===v.seat;const pool=other?unknownCards(v):v.hand.filter(c=>c!==m.card).concat(m.type==="fox-swap"?[v.decree]:[]);const responses=rank(v.trick[0].card)===9?pool:pool.filter(c=>suit(c)===suit(v.trick[0].card));const list=responses.length?responses:pool;const vals=list.map(c=>trickValue(v,[v.trick[0],{seat:1-v.trick[0].seat,card:c}],d));score=vals.length?(other?sum(vals)/vals.length:Math.max(...vals)):0}if(m.type==="fox-pass")score+=.01;break}
case"gift":score=paws(m.card)*.25+(rank(m.card)===1||rank(m.card)===5?-1:0);break;case"forest":{const i=m.side<0?v.lo:v.hi;score=1.2*v.gems[i]-.45*Math.abs(i-v.center)-.15*Math.abs(i-v.pos);break}}
if(score>best+1e-9){best=score;choices=[m]}else if(Math.abs(score-best)<1e-9)choices.push(m)}
return {move:choices[rng.int(choices.length)],reason:"cooperate"}}
function botChoose(s,traits,rng){return chooseFromView(viewFor(s,s.actor),rng,!!traits?.random)}
function result(s){const score=s.status==="won"?10+sum(s.hands.map(h=>h.length))+(s.round===2?10:0)+3*s.forest:0;return {coop:{won:s.status==="won",score},summary:s.status==="won"?"보석을 모두 수집했다.":s.reason==="forest"?"숲에서 길을 잃었다.":"시간이 부족했다.",status:s.status,won:s.status==="won",reason:s.reason,score,scores:[score,score],winners:s.status==="won"?[0,1]:[],remaining:sum(s.gems),round:s.round,collected:s.collected}}
function assertState(s){const cards=[...s.hands.flat(),...s.deck,s.decree,...s.discard,...s.trick.map(t=>t.card)];if(cards.length!==30||new Set(cards).size!==30)throw Error("card conservation");if(s.pos<s.lo||s.pos>s.hi||s.center<s.lo||s.center>s.hi)throw Error("position");if(s.gems.some((g,i)=>g<0||!Number.isInteger(g)||((i<s.lo||i>s.hi)&&g)))throw Error("gems");if(s.forest!==4-(s.lo+10-s.hi))throw Error("forest conservation");if(s.collected+sum(s.gems)!==12+5*(s.round-1)+(s.phase==="round-end"?5:0))throw Error("gem conservation");if(!isOver(s)&&!legalMoves(s).length)throw Error("deadlock");return true}
const LINES={start:"함께 길을 찾자.",gem:"보석을 확보했다.",overflow:"길이 좁아졌다.",round:"다음 구간으로 가자.",win:"임무를 완수했다.",lose:"이번에는 여기까지다."};
return {meta,ERWIN,SUITS,PAWS,rank,suit,paws,label,newGame,legalMoves,applyMove,currentSeat,isOver,viewFor,chooseFromView,botChoose,result,assertState,winner,moveOptions,LINES}
}
const engine=makeEngine();
export default engine;
export const {meta,ERWIN,SUITS,PAWS,rank,suit,paws,label,newGame,legalMoves,applyMove,currentSeat,isOver,viewFor,chooseFromView,botChoose,result,assertState,winner,moveOptions,LINES}=engine;
