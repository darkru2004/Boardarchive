import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
import {fxPrefs} from '../../sdk/src/fx.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import {reconcileVisibleCardNodes} from '../../sdk/src/card-hand.js';
// 젝스님트(6 nimmt!) — 기본 규칙 2~10인 + 멀티플레이 대전(사람 2명 + 봇).
// 규칙·봇은 엔진 함수(아래), 화면은 mount. 모든 규칙 난수는 전달받은 rng. 원작 그림·문구는 저장소에 없음(그림 칸 cards 1~104 · back · bg).
// 멀티플레이(손님 1명): 공용 sdk/core/netplay.js 위에서 — 방장이 규칙을 돌리고 viewFor()로 자리별 화면 정보만 보내며, 손님은 수만 보낸다(AI-GAME-RULES 12장).
function bulls(n){return n===55?7:n%11===0?5:n%10===0?3:n%10===5?2:1}

function penalty(row){return row.reduce((a,n)=>a+bulls(n),0)}

function target(rows,n){let best=-1,tail=-1;for(let i=0;i<4;i++){const t=rows[i][rows[i].length-1];if(t<n&&t>tail){best=i;tail=t}}return best}

function cheapest(rows){return rows.reduce((best,r,i)=>penalty(r)<penalty(rows[best])?i:best,0)}

function deal(s,rng){const deck=rng.shuffle(Array.from({length:104},(_,i)=>i+1));s.hands=Array.from({length:s.n},(_,i)=>deck.slice(i*10,i*10+10).sort((a,b)=>a-b));s.rows=deck.slice(s.n*10,s.n*10+4).map(n=>[n]);s.seen=s.rows.flat();s.chosen=Array(s.n).fill(null);s.queue=[];s.piles=Array.from({length:s.n},()=>[]);s.phase='choose';s.turn=0;s.trick=1;s.last=null;s.round++}

function newGame({players,rng}){if(players.length<2||players.length>10)throw Error('2~10명 필요');const s={n:players.length,round:0,humanSeat:players.findIndex(p=>p.human),scores:players.map(()=>0),history:[],phase:'choose'};deal(s,rng);return s}

function currentSeat(s){return s.phase==='resolve'?s.queue[0].seat:s.phase==='round'?0:s.turn}

function isOver(s){return s.phase==='over'}

function legalMoves(s){if(s.phase==='over')return [];if(s.phase==='round')return [{type:'next'}];if(s.phase==='choose')return s.hands[s.turn].map(card=>({type:'choose',card}));const row=target(s.rows,s.queue[0].card);return (row<0?[0,1,2,3]:[row]).map(row=>({type:'place',row}))}

function applyMove(s,m,rng){if(!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('불법 수');if(m.type==='next'){deal(s,rng);return}if(m.type==='choose'){s.chosen[s.turn]=m.card;s.hands[s.turn].splice(s.hands[s.turn].indexOf(m.card),1);if(s.turn===s.n-1){s.queue=s.chosen.map((card,seat)=>({card,seat})).sort((a,b)=>a.card-b.card);s.seen.push(...s.chosen);s.phase='resolve'}else s.turn++;return}const {seat,card}=s.queue.shift(),r=s.rows[m.row],low=target(s.rows,card)<0,taken=low||r.length===5?r.splice(0):[];r.push(card);s.piles[seat].push(...taken);s.last={seat,card,row:m.row,taken,points:penalty(taken),low};if(s.queue.length)return;if(s.trick===10){const points=s.piles.map(penalty);s.scores=s.scores.map((v,i)=>v+points[i]);s.history.push(points);s.phase=s.scores.some(v=>v>=66)?'over':'round'}else{s.trick++;s.phase='choose';s.turn=0;s.chosen=Array(s.n).fill(null)}}

function estimate(rows,card){const i=target(rows,card);if(i<0)return penalty(rows[cheapest(rows)])+0.15;const r=rows[i];return r.length===5?penalty(r):0.12*(card-r[r.length-1])*r.length/5+0.12*r.length}

function simPlace(rows,n){let i=target(rows,n);if(i<0)i=cheapest(rows);if(rows[i].length===5||target(rows,n)<0)rows[i]=[];rows[i].push(n)}

function aiPlace(rows,card,forced){
 let i=target(rows,card),low=i<0;if(low)i=forced??cheapest(rows);
 const p=low||rows[i].length===5?penalty(rows[i]):0;
 if(low||rows[i].length===5)rows[i]=[];rows[i].push(card);return p;
}

function aiDanger(rows,card,unseen,n){
 const i=target(rows,card);if(i<0)return penalty(rows[cheapest(rows)])*.92;
 const r=rows[i],tail=r[r.length-1];let gaps=0;for(let v=tail+1;v<card;v++)if(unseen.has(v))gaps++;
 const crowd=gaps*(n-1)/Math.max(1,unseen.size),need=6-r.length;
 // 공백 속 상대 카드가 먼저 들어갈 위험. 5장 줄도 상대가 먼저 먹을 수 있다.
 if(need===1)return penalty(r)/(1+crowd*1.3);
 return (penalty(r)+need-1)*Math.min(.85,Math.pow(crowd/(need-1),need-1)*.65)+.035*gaps;
}

function aiParams(s,traits,env,rng){
 const seat=env.seat??currentSeat(s),skill=Math.max(1,Math.min(10,traits?.skill??5)),aggression=(traits?.aggression??5)/10,risk=(traits?.risk??5)/10,patience=(traits?.patience??5)/10,bluff=(traits?.bluff??5)/10;
 const scores=s.scores.map((v,i)=>v+penalty(s.piles[i])),others=scores.map((_,i)=>i).filter(i=>i!==seat),leader=others.reduce((a,b)=>scores[a]<=scores[b]?a:b),gap=scores[seat]-scores[leader],closing=Math.min(1,Math.max(0,(Math.max(...scores)-42)/24)),left=11-s.trick;
 const allies=new Map((env.allySeats||[]).filter(a=>a.seat!==seat).map(a=>[a.seat,Math.min(3,a.strength||1)])),rivals=new Set(env.rivalSeats||[]),mode=traits?.targetMode||'none',targetSeat=mode==='human'?s.humanSeat:mode==='leader'?leader:mode==='random'?others[Math.floor(rng.next()*others.length)]:-1;
 const weights=scores.map((v,i)=>i===seat?0:(.19+.2*aggression+.17*Math.exp(-Math.abs(v-scores[seat])/15)+(i===leader?.16:0))/(Math.max(1,s.n-1)**.45));
 const rel=scores.map((v,i)=>i===seat?0:((rivals.has(i)?.09:0)+(i===targetSeat||mode==='rival'&&rivals.has(i)?.12:0)-(allies.get(i)||0)*.06));
 return {seat,skill,aggression,risk,patience,bluff,scores,others,leader,gap,closing,left,weights,rel};
}

function aiEvaluate(rows,added,remaining,unseen,p){
 const {seat,scores,others,gap,closing,left,weights,rel,patience,risk}=p,own=added[seat],now=scores.map((v,i)=>v+added[i]),end=Math.max(...now)>=66,lead=Math.min(...others.map(i=>now[i])),afterGap=now[seat]-lead;
 let core=own;for(const i of others)core-=weights[i]*added[i];
 // 마감이 가까우면 절대 점수보다 순위 격차가 중요. 선두는 마감을, 뒤처진 쪽은 역전을 노린다.
 const rank=x=>Math.tanh(x/10);
 core+=(end?.85:closing*.48)*(6*(rank(afterGap)-rank(gap))+.5*(afterGap-gap));
 if(end)core+=(afterGap>0?1:-1)*(2.2/(Math.max(1,left)*.42+.58));
 // 남은 손에서 유난히 위험한 패를 털어냈는지, 안전패를 비축했는지 함께 평가.
 if(remaining.length){let sum=0,worst=0,best=Infinity;for(const v of remaining){const d=aiDanger(rows,v,unseen,scores.length);sum+=d;worst=Math.max(worst,d);best=Math.min(best,d)}
 core+=(.10+.12*patience)*(sum/remaining.length)+(.09+.08*patience)*worst+(.12+.12*patience)*best;}
 let relation=0;for(const i of others)relation-=rel[i]*added[i];return {core,relation,own};
}

function botChoose(s,traits,rng,env={}){
 const moves=legalMoves(s);if(moves.length===1)return {move:moves[0],reason:'forced'};
 const skill=Math.max(1,Math.min(10,Math.round(traits?.skill??5))),risk=(traits?.risk??5)/10,pat=(traits?.patience??5)/10;
 if(traits?.random||skill===1)return {move:rng.pick(moves),reason:'random'};
 if(skill<=5){
  const pool=rng.shuffle(moves).slice(0,skill*2),seen=skill>=4?new Set(s.seen):null;let best=null;
  for(const m of pool){let v;if(s.phase==='resolve')v=penalty(s.rows[m.row]);else{let row=target(s.rows,m.card);v=estimate(s.rows,m.card);if(row>=0&&s.rows[row].length<5){const r=s.rows[row],tail=r.at(-1),gap=seen?Array.from({length:m.card-tail-1},(_,k)=>tail+k+1).filter(n=>!seen.has(n)).length:m.card-tail-1;v+=gap*(.03+.08*(1-risk))*r.length/4;}if(row<0)v-=(risk-.5)*1.3;}
   v+=(rng.next()-.5)*(6-skill)*(.55+.4*(1-pat));if(!best||v<best.v)best={m,v};
  }
  return {move:best.m,reason:s.phase==='resolve'?'minimize':'risk',search:{examined:pool.length,trials:0}};
 }
 const p=aiParams(s,traits,env,rng),seat=p.seat,hand=s.hands[seat],known=new Set([...s.seen,...hand]),pool=Array.from({length:104},(_,i)=>i+1).filter(v=>!known.has(v)),unseen=new Set(pool);
 const stats=moves.map(()=>({core:0,rel:0,own:0,sq:0,hit:0}));let samples;
 if(s.phase==='resolve'){
 samples=1;for(let j=0;j<moves.length;j++){const rows=s.rows.map(r=>r.slice()),added=Array(s.n).fill(0);for(let k=0;k<s.queue.length;k++){const q=s.queue[k];added[q.seat]+=aiPlace(rows,q.card,k===0?moves[j].row:undefined)}const v=aiEvaluate(rows,added,hand,unseen,p);stats[j]={core:v.core,rel:v.relation,own:v.own,sq:v.own*v.own,hit:v.own>0?1:0};}
 }else{
 samples=5+Math.floor(p.skill*1.7);
 const remaining=moves.map(m=>hand.filter(v=>v!==m.card));
 for(let k=0;k<samples;k++){
 const shuffled=rng.shuffle(pool),guesses=[];let offset=0;
 for(const i of p.others){const h=shuffled.slice(offset,offset+hand.length);offset+=hand.length;if(!h.length)continue;let best=Infinity,pick=h[0];for(const v of h){const d=aiDanger(s.rows,v,unseen,s.n)+rng.next()*3.4;if(d<best){best=d;pick=v}}guesses.push({seat:i,card:pick});}
 guesses.sort((a,b)=>a.card-b.card);
 for(let j=0;j<moves.length;j++){const card=moves[j].card,rows=s.rows.map(r=>r.slice()),added=Array(s.n).fill(0);let placed=false;for(const q of guesses){if(!placed&&card<q.card){added[seat]+=aiPlace(rows,card);placed=true}added[q.seat]+=aiPlace(rows,q.card);}if(!placed)added[seat]+=aiPlace(rows,card);const v=aiEvaluate(rows,added,remaining[j],unseen,p),z=stats[j];z.core+=v.core;z.rel+=v.relation;z.own+=v.own;z.sq+=v.own*v.own;z.hit+=v.own>0?1:0;}
 }
 }
 const behind=Math.min(1,Math.max(0,p.gap/20))*p.closing, aversion=(.48-.7*p.risk-.27*behind),values=stats.map(z=>{const own=z.own/samples,sd=Math.sqrt(Math.max(0,z.sq/samples-own*own));return z.core/samples+aversion*sd+(.18+.45*p.patience)*(z.hit/samples)+(10-p.skill)*.10*(rng.next()-.5)+p.bluff*.18*(rng.next()-.5)});
 const neutral=values.indexOf(Math.min(...values));let best=neutral;
 // 관계는 제한된 취향: 스스로 평균 벌점 1.25 이상 희생하거나 큰 기대효용을 버리지는 않는다.
 for(let j=0;j<moves.length;j++){if(stats[j].own/samples>stats[neutral].own/samples+1.25||values[j]>values[neutral]+.75)continue;if(values[j]+stats[j].rel/samples<values[best]+stats[best].rel/samples)best=j}
 const reason=s.phase==='resolve'?(best===neutral?'minimize':'relation'):best!==neutral?'relation':p.closing>.5&&p.gap<=0?'close':p.closing>.5&&p.gap>0?'chase':target(s.rows,moves[best].card)<0?'sacrifice':'risk';
 return {move:moves[best],reason};
}

function result(s){const order=s.scores.map((score,seat)=>({score,seat})).sort((a,b)=>a.score-b.score||a.seat-b.seat);let rank=0,prev=null;return {ranking:order.map((o,i)=>{if(o.score!==prev)rank=i+1;prev=o.score;return {...o,rank}}),summary:`${s.round}라운드 · 최저 벌점 ${order[0].score}`,detail:{rounds:s.history}}}


// ---------- 좌석별 화면 정보 ----------
// 내 화면과 멀티플레이 손님 화면이 같은 모양을 쓴다(손님에게는 이것만 보낸다).
// 비공개로 지키는 것: 남의 손패, 선택 단계에서 남이 고른 카드(고른 여부만), 덱 순서·rng.
// x: { pending(사람이 미리 고른 카드, 좌석별), events, speech, log, gone }
function view(s, seat, x = {}) {
  const pend = x.pending || [], open = s.phase !== 'choose';
  const mine = s.chosen[seat] != null ? s.chosen[seat] : pend[seat] != null ? pend[seat] : null;
  return {
    v: 1, you: seat,
    n: s.n, round: s.round, trick: s.trick, phase: s.phase, rows: s.rows,
    hand: s.hands[seat].filter(c => c !== pend[seat]),
    handCounts: s.hands.map((h, i) => h.length - (pend[i] != null && s.chosen[i] == null ? 1 : 0)),
    chose: s.chosen.map((c, i) => c != null || pend[i] != null),
    cards: open ? s.chosen.slice() : null,
    myChoice: mine,
    queue: s.phase === 'resolve' ? s.queue.slice() : [],
    scores: s.scores.slice(), pile: s.piles.map(p => [p.length, penalty(p)]),
    last: s.last, events: x.events || [], speech: x.speech || {}, log: x.log || [], gone: !!x.gone, lostSeats: (x.lostSeats || []).slice(),
    over: s.phase === 'over', result: s.phase === 'over' ? result(s) : null
  };
}

// 멀티플레이 공용 규격: viewFor(방장이 publish한 것, 자리). 방장은 { s: 상태, x: 화면용 덧붙임 }을 publish한다(맨 상태를 줘도 됨).
function viewFor(st, seat) { const w = st && st.s && st.s.rows ? st : { s: st, x: {} }; return view(w.s, seat, w.x || {}); }
// A round/trick token prevents a late input from being applied to the next trick.
function remoteMoveOK(s, seat, a, pending, pendPlace) {
  if (!a || !Number.isInteger(seat) || seat < 0 || seat >= s.n || a.round !== s.round || a.trick !== s.trick) return false;
  if (a.type === 'choose') return s.phase === 'choose' && Number.isInteger(a.card) && s.chosen[seat] == null && pending[seat] == null && s.hands[seat].includes(a.card);
  return a.type === 'place' && s.phase === 'resolve' && s.queue[0]?.seat === seat && a.card === s.queue[0].card && pendPlace[seat] == null && Number.isInteger(a.row) && legalMoves(s).some(x => x.row === a.row);
}

// ---------- 화면 ----------
// 혼자(봇과) · 멀티플레이 방장 · 멀티플레이 손님 세 가지가 같은 그리기 코드를 쓴다.
//  - 혼자/방장: 이 기기가 규칙을 돌린다(state s). 사람(나·손님)은 선택 단계에서 언제든 카드를 "미리" 낼 수 있고, 차례가 오면 적용된다.
//  - 손님: 방장이 보낸 view(ctx.net.view / on('view'))만 그리고, 수는 ctx.net.move()로 보낸다.
function mount(container, ctx) {
  const self = this, net = ctx.net || null, guest = !!net && net.role === 'guest', host = !!net && net.role === 'host';
  const players = ctx.players, me = guest ? net.seat : players.findIndex(p => p.human), th = ctx.theme || {};
  const timers = new Set();
  let dead = false, finished = false, busy = true, selected = null, material = () => {}, tick = false;
  const offs = [];

  const root = document.createElement('div'); root.className = 'g-six-nimmt';
  root.style.setProperty('--sn-accent', th.accent || '#f0bc65'); root.style.setProperty('--sn-table', th.table || '#24463d'); root.style.setProperty('--sn-table2', th.table2 || '#112923');
  const style = document.createElement('style'); style.textContent = CSS + UI_CSS + UI_RACKS + "\n/* CLASSIC stage 4: role-based framing, preserve artwork and card hit targets. */\n[data-ui-theme] .g-six-nimmt :is(.sn-seat,.sn-board,.sn-log)[data-ui-role]:not(#_):not(#_){min-width:0;padding:6px;border-width:5px;isolation:auto}\n[data-ui-theme] .g-six-nimmt .sn-seat.sn-active[data-ui-role]{outline:2px solid var(--uik-accent);outline-offset:-3px}\n[data-ui-theme] .g-six-nimmt .sn-avatar[data-ui-role]{display:grid;place-items:center;box-sizing:border-box;flex:none;position:relative;width:38px;height:38px;aspect-ratio:1;padding:4px;border-radius:50%;overflow:visible;background:transparent!important}\n[data-ui-theme] .g-six-nimmt .sn-avatar[data-ui-role]>:is(.av,img){width:100%!important;height:100%!important;min-width:0;min-height:0;object-fit:cover;border-radius:50%;overflow:hidden;box-shadow:none}\n[data-ui-theme][data-ui-assets~=\"avatar-active\"] .g-six-nimmt .sn-avatar[data-ui-role=\"avatar-active\"],[data-ui-theme][data-ui-assets~=\"avatar-inactive\"] .g-six-nimmt .sn-avatar[data-ui-role=\"avatar-inactive\"],[data-ui-theme][data-ui-assets~=\"avatar-frame\"] .g-six-nimmt .sn-avatar[data-ui-role=\"avatar-frame\"]{border-color:transparent;box-shadow:none}\n[data-ui-theme] .g-six-nimmt .sn-score[data-ui-role]:not(#_):not(#_){padding:2px 5px;border-width:3px;min-height:22px;line-height:1.1;white-space:nowrap;flex:none;font-family:var(--fd,system-ui)}\n[data-ui-theme] .g-six-nimmt .sn-speech[data-ui-role]:not(#_):not(#_){background:#ead9b6;color:#2a2016;padding:3px 5px;border-width:4px;min-width:0;overflow-wrap:anywhere}\n[data-ui-theme] .g-six-nimmt .sn-speech[data-ui-role]:empty{visibility:hidden}\n[data-ui-theme] .g-six-nimmt :is(.sn-confirm,.sn-rowtake)[data-ui-role]:not(#_):not(#_){padding:4px 7px;border-width:5px;min-height:44px}\n@media(max-width:760px){[data-ui-theme] .g-six-nimmt :is(.sn-seat,.sn-board,.sn-log)[data-ui-role]:not(#_):not(#_){padding:3px;border-width:3px}[data-ui-theme] .g-six-nimmt .sn-avatar[data-ui-role]{width:28px;height:28px;padding:3px}[data-ui-theme] .g-six-nimmt .sn-score[data-ui-role]:not(#_):not(#_){min-height:19px;padding:1px 3px;border-width:2px}}\n\n[data-ui-theme] .g-six-nimmt .sn-speech[data-ui-role]:not(#_):not(#_){position:absolute;z-index:12}\n[data-ui-theme] .g-six-nimmt .sn-rowtake[hidden]{display:none!important}\n[data-ui-theme] .g-six-nimmt .sn-seat{min-width:0}\n[data-ui-theme] .g-six-nimmt .sn-cards>.sn-card,[data-ui-theme] .g-six-nimmt .sn-cards>.sn-empty{width:100%;height:auto;aspect-ratio:5/7}\n@media(min-width:900px){[data-ui-theme] .g-six-nimmt .sn-cards{max-width:min(100%,calc(5 * min(8.4dvh,12vw) + 32px))}}\n@media(max-width:760px){[data-ui-theme] .g-six-nimmt .sn-seat .sn-avatar[data-ui-role]{width:24px;height:24px;padding:2px}}\n"; style.textContent+=MOBILE_PORTRAIT_CSS+SN_FLIGHT_CSS+SN_BULL_CSS; container.replaceChildren(style, root);
  const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'scenes' ? [] : k === 'rect' || k === 'union' ? () => null : k === 'lock' || k === 'material' ? () => () => {} : () => Promise.resolve()) });
  const flightHost=document.createElement('div');flightHost.className='sn-flight-portal';flightHost.setAttribute('aria-hidden','true');document.body.append(flightHost);
  const flight=ctx.fx?.scope(flightHost)||fx;
  const arts = (ctx.artAt && ctx.artAt('cards')) || [], back = ctx.art && ctx.art('back')[0], bg = ctx.art && ctx.art('bg')[0];
  if (bg) root.style.backgroundImage = `linear-gradient(#10201b99,#10201bce),url("${bg}")`;
  const e = (tag, cls, t) => { const n = document.createElement(tag); if (cls) n.className = cls; const role=({'sn-seat':'panel-player','sn-board':'panel-standard','sn-log':'panel-log','sn-score':'counter-score','sn-speech':'bubble-speech','sn-confirm':'button-primary','sn-rowtake':'button-primary'})[(cls||'').split(' ')[0]]; if(role)n.dataset.uiRole=role; if (t != null) n.textContent = t; return n; };
  const q = sel => root.querySelector(sel);
  const name = i => (players[i].human ? '나' : players[i].name || '손님');
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ctx.delay ? ctx.delay(ms) : ms); timers.add(id); };
  const scene = (k, o) => { try {
    if(k==='play')return cardFlight(o.from,o.to,o.node||backCard(),{kind:'play'});
    if(k==='deal')return dealFlight(o);
    return fx.play(k,o);
  } catch { return Promise.resolve(); } };
  let stopBull=null,bullShown=false;
  async function bullCut(seat,points){
    if(dead||!fx.on||fx.level<2||fxPrefs.cutscene==='off'||(fxPrefs.cutscene==='first'&&bullShown)||!Element.prototype.animate||document.hidden)return false;
    stopBull?.();
    const avatar=ctx.avatar?.(seat,140);if(!avatar)return false;
    const overlay=e('div','sn-bull-overlay'),stage=e('div','sn-bull-stage'),bull=e('div','sn-bull-charger'),person=e('div','sn-bull-victim'),impact=e('div','sn-bull-impact'),dust=e('div','sn-bull-dust'),streak=e('div','sn-bull-streak');
    const art=ctx.artAt?.('bull-charge')?.[0]||ctx.art?.('bull-charge')?.[0];
    if(art){const img=e('img');img.src=art;img.alt='';bull.append(img);}else bull.append(e('span','','🐂'));
    // Extract only the portrait source; never animate the themed .av background, frame or panel.
    const src=avatar.style.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
    const reaction=ctx.standingAvatars?.reactionArt?.(seat);
    let picture=null;
    if(src||reaction){picture=e('img');picture.src=src||reaction;picture.alt='';person.append(picture);}
    else person.append(e('span','sn-bull-initial',avatar.textContent||name(seat).slice(0,1)));
    for(let i=0;i<9;i++){const p=e('i');p.style.setProperty('--i',i);impact.append(p);}
    const star=e('span','sn-bull-star','✦');impact.append(star);
    const label=e('div','sn-bull-label',name(seat)+' · 황소 돌진!');
    stage.append(streak,dust,bull,person,impact,label);overlay.append(stage);overlay.setAttribute('aria-hidden','true');(document.fullscreenElement||document.body).append(overlay);
    const release=fx.ownPortal?.(overlay),anims=[];let stopped=false,hitTimer=0;
    const cleanup=()=>{if(stopped)return;stopped=true;clearTimeout(hitTimer);for(const a of anims)try{a.cancel()}catch{};release?.();overlay.remove();document.removeEventListener('visibilitychange',hidden);document.removeEventListener('keydown',key);if(stopBull===cleanup)stopBull=null;};
    const hidden=()=>{if(document.hidden)cleanup()},key=ev=>{if(ev.key==='Escape')cleanup()};stopBull=cleanup;overlay.addEventListener('pointerdown',ev=>{ev.stopPropagation();cleanup()},{once:true});document.addEventListener('visibilitychange',hidden);document.addEventListener('keydown',key);
    bullShown=true;
    const duration=Math.max(1450,(seat===me?(points>=8?2400:2100):1900)/fx.speed),turns=points>=8?720:360;
    const run=(node,frames)=>{const a=node.animate(frames,{duration,fill:'both',easing:'linear'});anims.push(a);return a.finished.catch(()=>{});};
    let struck=false;
    hitTimer=setTimeout(()=>{if(stopped||dead)return;struck=true;if(picture&&reaction)picture.src=reaction;ctx.standingAvatars?.set(seat,3);fx.sfx?.('hit.heavy');fx.buzz?.(32);},duration*.44);
    try{await Promise.all([
      run(bull,[{transform:'translateX(-100%) scale(.9)',opacity:0,offset:0},{transform:'translateX(-28%) scale(.94)',opacity:1,offset:.14},{transform:'translateX(-32%) scale(.88)',offset:.29},{transform:'translateX(5%) scale(1.1)',offset:.44},{transform:'translateX(22%) scale(1.02)',offset:.52},{transform:'translateX(30%) scale(.98)',opacity:1,offset:.73},{transform:'translateX(48%) scale(.95)',opacity:0,offset:1}]),
      run(person,[{transform:'translate(0,0) rotate(0deg)',offset:0},{transform:'translate(0,0) rotate(0deg)',offset:.43},{transform:'translate(15%,-30%) rotate(100deg)',offset:.55},{transform:'translate(39%,5%) rotate('+turns*.55+'deg)',offset:.69},{transform:'translate(45%,-8%) rotate('+turns*.82+'deg)',offset:.79},{transform:'translate(49%,20%) rotate('+turns+'deg)',offset:.87},{transform:'translate(49%,20%) rotate('+turns+'deg)',offset:1}]),
      run(impact,[{opacity:0,transform:'scale(.2)',offset:0},{opacity:0,offset:.42},{opacity:1,transform:'scale(1.1)',offset:.46},{opacity:.8,transform:'scale(1.5)',offset:.55},{opacity:0,transform:'scale(2)',offset:.74},{opacity:0,offset:1}]),
      run(dust,[{opacity:0,transform:'scale(.3)',offset:0},{opacity:0,offset:.38},{opacity:.9,transform:'scale(1)',offset:.49},{opacity:.65,transform:'translateX(15%) scale(1.25)',offset:.72},{opacity:0,transform:'translateX(28%) scale(1.55)',offset:1}]),
      run(streak,[{opacity:0,offset:0},{opacity:0,offset:.29},{opacity:.8,offset:.39},{opacity:0,offset:.56},{opacity:0,offset:1}]),
      run(stage,[{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:.43},{transform:fxPrefs.screenShake?'translateX(-9px)':'translateX(0)',offset:.45},{transform:fxPrefs.screenShake?'translateX(7px)':'translateX(0)',offset:.47},{transform:'translateX(0)',offset:.52},{transform:'translateX(0)',offset:1}]),
      run(overlay,[{opacity:0,offset:0},{opacity:1,offset:.09},{opacity:1,offset:.94},{opacity:0,offset:1}])
    ]);}finally{cleanup();}
    return struck;
  }
  async function penaltyFx(el,points,struck=false){
    if(dead)return;
    // Use a stable central viewport anchor: the bottom seat can be clipped or replaced during draw().
    const r=board.getBoundingClientRect(),w=Math.max(1,document.documentElement.clientWidth),h=Math.max(1,window.innerHeight);
    const x=Math.max(40,Math.min(w-40,r.left+r.width/2)),y=Math.max(90,Math.min(h-90,r.top+r.height*.48));
    const anchor={left:x-12,top:y-12,width:24,height:24};
    const popup=ctx.numberMotion?.popup?.(anchor,points,{art:true,size:points>=8?62:50,suffix:' 벌점',color:'#ff8175',popupDuration:1450,dy:-38,largeThreshold:8});
    const fxResult=scene('cardAction',{el,kind:'penalty',power:points>=10?3:1,sound:!struck});
    if(popup){await Promise.all([Promise.resolve(fxResult),...popup.getAnimations().map(a=>a.finished.catch(()=>{}))]);}
    else{await Promise.all([Promise.resolve(fxResult),Promise.resolve(fx.float(anchor,'+'+points+' 벌점',{color:'#ff8a7a',size:42,dur:1250,dy:-38}))]);}
  }

  // ----- 상태(혼자·방장) -----
  let s = null, V = null, gone = false, seq = 0, lastSeq = 0, guestPend = null, turnShown = '';
  const pending = Array(players.length).fill(null), pendPlace = Array(players.length).fill(null);
  const events = [], speech = {}, logs = [];
  const lostSeats = new Set(host?net.remoteSeats.filter(i=>net.isLost(i)):[]); if(lostSeats.size)gone=true;
  const isBot = i => !players[i].human && !(players[i].remote && !(host && !net.isRemote(i)));   // 방장 쪽: 끊긴 손님 자리는 봇이 대신 둔다
  let resend = null;   // 손님: 전송 시점 rev와 라운드/트릭을 함께 기록한다.
  const log = t => { logs.push(t); if (logs.length > 40) logs.shift(); };
  const ev = o => { events.push({ seq: ++seq, ...o }); if (events.length > 12) events.shift(); };
  const extras = () => ({ pending, events: events.slice(), speech: { ...speech }, log: logs.slice(-16), gone, lostSeats: [...lostSeats] });
  const localView = () => (guest ? V : view(s, me, extras()));
  const publish = () => { if (host) net.publish({ s, x: extras() }); };
  const refresh = () => { if (dead) return; draw(localView()); publish(); };

  function say(i, key, fallback) {
    if (guest || players[i].human || players[i].remote) return;
    const t = (ctx.say && ctx.say(i, key)) || fallback; if (!t) return;
    speech[i] = t; log(`${name(i)}: ${t}`);
    const id = setTimeout(() => { timers.delete(id); if (!dead && speech[i] === t) { delete speech[i]; refresh(); } }, ctx.readMs ? ctx.readMs(t) : 3500); timers.add(id);
  }

  // ----- 카드 -----
  function card(n, interactive = false) {
    const el = e(interactive ? 'button' : 'div', 'sn-card sn-tone-' + bulls(n));
    el.dataset.card = n; el.setAttribute('data-skin', 'card'); el.setAttribute('aria-label', `${n}번, 벌점 ${bulls(n)}`);
    if (arts[n - 1]) { el.classList.add('sn-art'); const im = e('img'); im.src = arts[n - 1]; im.alt = ''; el.append(im); }
    else el.append(e('span', 'sn-corner', n), e('strong', 'sn-num', n), e('span', 'sn-bulls', '◆'.repeat(bulls(n))));
    return el;
  }
  function backCard() { const el = e('div', 'sn-card sn-back', '6'); if (back) { el.textContent = ''; const im = e('img'); im.src = back; im.alt = '카드 뒷면'; el.append(im); } return el; }

  // Explicit card-sized ghosts, never a percent-width card or cloned seat.
  function visibleRect(el){
    if(!el||el.nodeType===1&&!el.isConnected)return null;
    const r=flight.rect(el);if(!r||![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)return null;
    let left=Math.max(0,r.x),right=Math.min(innerWidth,r.x+r.w),top=Math.max(0,r.y),bottom=Math.min(innerHeight,r.y+r.h);
    const sc=el.nodeType===1?el.closest('.sn-hand,.sn-reveal'):null;
    if(sc){const b=sc.getBoundingClientRect();left=Math.max(left,b.left);right=Math.min(right,b.right);top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);}
    return right>left&&bottom>top?{x:left,y:top,w:right-left,h:bottom-top}:null;
  }
  async function cardFlight(from,to,node,{kind='play',delay=0,dur=300}={}){
    if(dead)return;
    const a=visibleRect(from),b=visibleRect(to);
    if(!a||!b)return;
    if(delay)await flight.wait(delay);
    if(dead)return;
    flight.sfx(kind==='deal'?'card.deal':'card.slide');
    if(!flight.on)return;
    const cap=innerWidth<760?54:76;
    const w=Math.max(16,Math.min(cap,innerWidth*.14,innerHeight*.10*5/7,kind==='collect'?38:b.w,b.h*5/7));
    node.removeAttribute('data-skin');node.removeAttribute('data-card');node.removeAttribute('aria-label');
    try{await flight.fly({from:a,to:b,node,size:{w,h:w*7/5},dur,arc:.08,spin:0,hide:false,flip:false,land:false,trail:false});}catch(err){if(!dead)console.warn('SN flight',err);}
    if(!dead&&kind==='play'){flight.sfx('card.slam');if(to?.nodeType===1&&to.closest('.sn-row'))void fx.play('cardAction',{el:to,kind:'chain',sound:false,power:1});}
  }
  async function dealFlight(o){
    if(!flight.on||dead)return;
    // The actual cards are already rendered. Use a few representative flights
    // rather than fourteen simultaneous overlays across the whole screen.
    const boardTargets=(o.els||[]).filter(el=>el.closest('.sn-board')&&visibleRect(el)).slice(0,2);
    const handTargets=(o.els||[]).filter(el=>el.closest('.sn-hand')&&visibleRect(el)).slice(0,2);
    const targets=[...boardTargets,...handTargets];
    for(let i=0;i<targets.length;i+=2){
      if(dead)return;
      await Promise.all(targets.slice(i,i+2).map((el,j)=>cardFlight(q('.sn-deck .sn-card')||o.from,el,backCard(),{kind:'deal',delay:j*80,dur:260})));
    }
  }

  // ----- 판 그리기 -----
  const header = e('header', 'sn-header'), seatBox = e('section', 'sn-seats'), reveal = e('section', 'sn-reveal'), board = e('section', 'sn-board'),
    status = e('div', 'sn-status'), hand = e('section', 'sn-hand'), actions = e('div', 'sn-actions'), logbox = e('details', 'sn-log');
  root.append(header, seatBox, reveal, board, status, hand, actions, logbox);

  let handHintActive=false;
  function updateHandHint(){if(!handHintActive)return;const cards=[...hand.children].filter(el=>el.classList.contains('sn-card')),rect=hand.getBoundingClientRect();const visible=cards.filter(el=>{const r=el.getBoundingClientRect();return Math.min(r.right,rect.right)-Math.max(r.left,rect.left)>r.width*.5;});const first=cards.indexOf(visible[0])+1,last=cards.indexOf(visible.at(-1))+1;const more=hand.scrollWidth>hand.clientWidth+2;const hint=status.querySelector('.sn-handhint');if(hint)hint.textContent='내 카드 '+cards.length+'장'+(more?' · '+(first>0?first+'–'+last+'번째 · ':'')+'↔':'');}
  hand.addEventListener('scroll',updateHandHint,{passive:true});
  let standingSeat=null;
  function draw(v) {
    if (!v) return;
    // Only public resolution and the local decision phase; never expose another seat's hidden choice.
    const shownSeat=v.phase==='resolve'?v.queue[0]?.seat??null:v.phase==='choose'&&!v.chose[v.you]?v.you:null;
    if(shownSeat!==standingSeat){if(standingSeat!==null)ctx.standingAvatars?.set(standingSeat,0);standingSeat=shownSeat;if(shownSeat!==null)ctx.standingAvatars?.set(shownSeat,2);}
    material();
    const head = v.queue[0], low = v.phase === 'resolve' && head && target(v.rows, head.card) < 0;
    const myPick = guest ? (v.myChoice != null ? v.myChoice : guestPend) : v.myChoice;
    const deck = e('div', 'sn-deck'); deck.append(backCard(), e('small', '', '104장'));
    const tags = e('span', 'sn-hdrinfo', `턴 ${Math.min(v.trick, 10)}/10 · 66점 종료`);
    if (net) tags.append(e('b', 'sn-tag' + (v.gone || (guest && net.lost) ? ' sn-off' : ''), guest ? (net.lost ? '멀티플레이 끊김' : '멀티플레이 손님') : v.gone ? '멀티플레이 끊김' : '멀티플레이 방장'));
    header.replaceChildren(e('strong', '', `ROUND ${v.round}`), tags, deck);

    seatBox.replaceChildren(...players.map((pl, i) => {
      const isMe = i === v.you, rem = players[i] && players[i].remote;
      const n = e('div', 'sn-seat' + (isMe ? ' sn-me' : '') + (v.phase === 'resolve' && head && head.seat === i ? ' sn-active' : '') + (v.phase === 'choose' && !v.chose[i] && !players[i].human && !isBot(i) ? ' sn-waiting' : ''));
      n.dataset.seat = i; n.setAttribute('data-skin', 'panel');
      const av = ctx.avatar && ctx.avatar(i, ctx.ui?.theme?'css':32); if (av) {const frame=e('span','sn-avatar');frame.dataset.uiRole=v.phase==='resolve'&&head&&head.seat===i?'avatar-active':'avatar-inactive';frame.append(av);n.append(frame);}
      const txt = e('div', 'sn-seattext'), nm = e('b', '', name(i));
      if (rem) n.classList.add('sn-remote');
      const info = e('small', 'sn-seatdetail', `손패 ${v.handCounts[i]} · 회수 ${v.pile[i][0]}장 · +${v.pile[i][1]}`);
      const compact = e('small', 'sn-seatcompact', `${rem ? 'W·' : ''}${v.handCounts[i]}장 · +${v.pile[i][1]}`);
      compact.title = `손패 ${v.handCounts[i]} · 회수 ${v.pile[i][0]}장 · 벌점 +${v.pile[i][1]}`;
      n.title = `${name(i)} · ${compact.title}`;
      if (rem || v.lostSeats?.includes(i) || players[i]?.takeover) info.prepend(e('i', 'sn-wifi', v.lostSeats?.includes(i) || players[i]?.takeover ? '봇 대신 · ' : '멀티플레이 · '));
      txt.append(nm, info, compact);
      const sc = e('strong', 'sn-score', String(v.scores[i] + (v.phase === 'round' || v.phase === 'over' ? 0 : v.pile[i][1])));
      ctx.numberMotion?.bind(sc,'sn-score-'+i,v.scores[i]+(v.phase==='round'||v.phase==='over'?0:v.pile[i][1]),{tier:'hero',semanticRole:'score-total',minDigits:2,animate:false});n.append(txt, sc);
      if (v.speech[i]) n.append(e('div', 'sn-speech', v.speech[i]));
      return n;
    }));

    const revealScroll = reveal.scrollLeft;
    reveal.replaceChildren();
    if (v.phase === 'choose') {
      for (let i = 0; i < v.n; i++) {
        const box = e('div', 'sn-revealitem'); box.dataset.seat = i;
        const shown = i === v.you && myPick != null ? card(myPick) : v.chose[i] ? backCard() : e('div', 'sn-wait', '···');
        if (i === v.you && myPick != null) shown.classList.add('sn-mine');
        box.append(shown, e('small', '', name(i))); reveal.append(box);
      }
    } else if (v.cards) {
      for (const a of v.cards.map((c, seat) => ({ c, seat })).filter(a => a.c != null).sort((a, b) => a.c - b.c)) {
        const box = e('div', 'sn-revealitem'); box.dataset.seat = a.seat;
        if (!v.queue.some(x => x.seat === a.seat)) box.classList.add('sn-done');
        box.append(card(a.c), e('small', '', name(a.seat))); reveal.append(box);
      }
    }

    reveal.scrollLeft = revealScroll;
    const canTake = low && head.seat === v.you && (guest ? !net.lost && !resend : !busy);
    board.replaceChildren(...v.rows.map((r, i) => {
      const row = e('div', 'sn-row' + (r.length === 5 ? ' sn-full' : '') + (canTake ? ' sn-pickable' : '')); row.dataset.row = i;
      const info = e('div', 'sn-rowinfo'); info.append(e('b', '', `${i + 1}열`), e('small', '', `+${penalty(r)}`)); row.append(info);
      const cs = e('div', 'sn-cards'); r.forEach(n => cs.append(card(n))); for (let j = r.length; j < 5; j++) cs.append(e('div', 'sn-empty', j + 1)); row.append(cs);
      const take = e('button', 'sn-rowtake', `가져오기 +${penalty(r)}`); take.hidden = !canTake; take.onclick = () => place(i); row.append(take);
      return row;
    }));

    const canPick = v.phase === 'choose' && myPick == null && !finished && !(guest && net.lost);
    if (selected != null && !v.hand.includes(selected)) selected = null;
    const handScroll = hand.scrollLeft;
    reconcileVisibleCardNodes(hand,v.hand,{key:n=>n,create:n=>card(n,true),update:(c,n)=>{
      c.disabled = !canPick; c.classList.toggle('sn-selected', n === selected);
      c.onclick = () => { if (!canPick) return; if (selected === n) submit(n); else { selected = n; draw(localView()); } };
    }});
    hand.scrollLeft = handScroll;
    material = fx.material([...hand.children], { kind: 'glare' });

    const waitHuman = v.phase === 'choose' ? players.map((x, i) => i).filter(i => i !== v.you && !v.chose[i] && players[i] && (players[i].remote || players[i].human) && !(host && !net.isRemote(i) && players[i].remote)) : [];
    status.textContent = guest && net.lost && !v.over ? '방장과 연결이 끊겼어요.' : v.phase === 'over' ? '게임 종료'
      : v.phase === 'round' ? (guest ? `ROUND ${v.round} 정산 · 방장이 다음 라운드를 시작해요` : `ROUND ${v.round} 정산 — 다음 라운드를 시작하세요`)
      : low && head.seat === v.you ? `${head.card}번이 모든 줄보다 작아요. 가져갈 줄을 고르세요.`
      : low ? `${name(head.seat)}이(가) 가져갈 줄을 고르는 중…`
      : v.phase === 'resolve' ? `${name(head.seat)} · ${head.card}번 놓는 중`
      : myPick == null ? (selected != null ? `${selected}번 — 한 번 더 누르거나 제출을 누르세요` : '낼 카드 한 장을 고르세요')
      : waitHuman.length ? `${waitHuman.map(name).join(', ')} 고르는 중…`
      : `공개를 기다리는 중… (${v.chose.filter(Boolean).length}/${v.n})`;
    status.classList.toggle('sn-alert', !!(low && head.seat === v.you));
    handHintActive=canPick;
    status.classList.toggle('sn-inline-choice',canPick);
    actions.replaceChildren();
    if (canPick) {
      const hint=e('span','sn-handhint');
      hint.title='손패는 좌우로 밀어서 확인할 수 있어요.';
      if(selected==null){status.replaceChildren(e('span','sn-pickprompt','낼 카드 한 장을 고르세요'),hint);}
      else{const b=e('button','sn-confirm sn-inline-submit',`${selected}번 제출`);b.setAttribute('data-skin','button');b.onclick=()=>submit(selected);status.replaceChildren(b,hint);}
      updateHandHint();
    } else if (v.phase === 'round' && !guest) {
      const b = e('button', 'sn-confirm', '다음 라운드'); b.setAttribute('data-skin', 'button'); b.disabled = busy; b.onclick = () => act({ type: 'next' }); actions.append(b);
    }

    const summary = e('summary', '', '진행 기록 · 규칙');
    const rule = e('p', '', '모두 비공개로 카드 한 장을 고른 뒤 동시에 공개하고, 작은 수부터 놓아요. 끝 카드가 자기보다 작은 줄 중 가장 가까운 줄 뒤에 놓고, 그 줄의 여섯 번째가 되면 앞의 다섯 장을 가져와요. 모든 줄의 끝보다 작으면 원하는 줄 하나를 가져와요. 누군가 66점 이상이 되면 그 라운드가 끝날 때 벌점이 가장 적은 사람이 이겨요. ◆ 하나 = 벌점 1.');
    logbox.replaceChildren(summary, rule, ...v.log.slice(-16).reverse().map(t => e('div', 'sn-logline', t)));
  }

  // ----- 사람 입력 -----
const dragStyle=document.createElement('style');dragStyle.textContent=".g-six-nimmt .sn-hand button:not(:disabled){touch-action:pan-x;cursor:grab} .ba-stage-drop{outline:3px solid #f2d788!important;outline-offset:-3px}";root.append(dragStyle);
const dragAllowed=()=>!dead&&!finished&&localView()?.phase==='choose'&&localView()?.myChoice==null&&!(guest&&(net.lost||guestPend!=null));
const dragLegal=t=>dragAllowed()&&(localView().hand.includes(t.card));
const dragMaster=BoardDrag.mount(root,{
 selector:".sn-hand button[data-card]",keyboard:false,enabled:dragAllowed,revision:()=>[localView()?.round,localView()?.trick,localView()?.phase,localView()?.myChoice].join(':'),anchor:'center',touchLift:24,
 source:n=>{const t={card:+n.dataset.card};return dragLegal(t)?t:null},
 ghost:(t,n)=>BoardDrag.visualClone(n),
 target:p=>BoardDrag.hitDOM(root,p,".sn-reveal")?{zone:'submit'}:null,
 targets:()=>[{zone:'submit'}],key:a=>a.zone,validate:(t,a)=>a.zone==='submit'&&dragLegal(t),
 preview:(t,a,v)=>root.querySelector(".sn-reveal")?.classList.toggle('ba-stage-drop',!!a&&v.ok),
 commit:(t,a)=>{if(a.zone!=='submit'||!dragLegal(t))return false;selected=t.card;draw(localView());return true;}
});
  function submit(card) {
    if (dead || finished || card == null) return;
    selected = null;
    if (guest) {
      if (!V || V.phase !== 'choose' || V.myChoice != null || guestPend != null || !V.hand.includes(card)) return;
      const from = fx.rect(q(`.sn-hand [data-card="${card}"]`));
      if (net.lost) return;
      guestPend = card;
      sendGuest({ type: 'choose', card, round: V.round, trick: V.trick });
      draw(V); scene('play', { from, to: q(`.sn-revealitem[data-seat="${V.you}"] .sn-card`), power: 1, mine: true });
      return;
    }
    if (s.phase !== 'choose' || s.chosen[me] != null || pending[me] != null || !s.hands[me].includes(card)) return;
    const from = fx.rect(q(`.sn-hand [data-card="${card}"]`));
    pending[me] = card; refresh();
    scene('play', { from, to: q(`.sn-revealitem[data-seat="${me}"] .sn-card`), power: 1, mine: true });
    pump();
  }
  function place(row) {
    if (dead || finished) return;
    if (guest) {
      if (net.lost || resend || V?.phase !== 'resolve' || V.queue[0]?.seat !== V.you || target(V.rows,V.queue[0].card)>=0 || !Number.isInteger(row) || row<0 || row>3) return;
      sendGuest({ type: 'place', row, card: V.queue[0].card, round: V.round, trick: V.trick }); draw(V); return;
    }
    act({ type: 'place', row });
  }

  // ----- 규칙 적용 (혼자·방장) -----
  function act(m) {
    if (guest || dead || busy || finished || !legalMoves(s).some(x => JSON.stringify(x) === JSON.stringify(m))) return false;
    busy = true;
    const phase = s.phase, seat = currentSeat(s), was = phase === 'resolve' ? s.queue[0].card : null;
    const from = phase === 'resolve' ? fx.rect(q(`.sn-revealitem[data-seat="${seat}"] .sn-card`))
      : phase === 'choose' ? fx.rect(q(`.sn-seat[data-seat="${seat}"]`)) : null;
    const capturedFrom = phase === 'resolve' && (target(s.rows, was) < 0 || s.rows[m.row].length === 5) ? fx.rect(q(`.sn-row[data-row="${m.row}"] .sn-cards`)) : null;
    const capturedCards=capturedFrom?s.rows[m.row].map(v=>({v,from:fx.rect(q(`.sn-row[data-row="${m.row}"] [data-card="${v}"]`))})):[];
    self.applyMove(s, m, ctx.rng);
    if (m.type === 'choose') { ev({ t: 'choose', seat }); if (s.phase === 'resolve') { ev({ t: 'reveal' }); log(`공개: ${s.queue.map(x => `${name(x.seat)} ${x.card}`).join(' · ')}`); } }
    if (m.type === 'place') {
      const l = s.last; ev({ t: 'place', seat, card: was, row: l.row, taken: l.taken.length, points: l.points, low: l.low });
      log(`${name(seat)} · ${was} → ${l.row + 1}열${l.taken.length ? ` · ${l.low ? '가장 작은 카드' : '여섯 번째'} / 벌점 +${l.points}` : ''}`);
      if (l.taken.length && l.points >= 4) say(seat, 'bad', l.low ? '이 줄로 정리하지.' : '하필 여섯 번째라니.');
    }
    if (m.type === 'next') { ev({ t: 'next', round: s.round }); log(`라운드 ${s.round} 시작`); turnShown = ''; }
    refresh();
    let anim = Promise.resolve();
    if (m.type === 'choose') {
      if (s.phase === 'resolve') anim = scene('reveal', { els: [...reveal.querySelectorAll('.sn-card')] });
      else if (seat !== me) anim = scene('play', { from, to: q(`.sn-revealitem[data-seat="${seat}"] .sn-card`), node: backCard(), power: 1 });
    }
    if (m.type === 'place') {
      const l = s.last;
      anim = scene('play', { from, to: q(`.sn-row[data-row="${l.row}"] [data-card="${was}"]`), node: card(was), power: l.taken.length ? 2 : 1 });
      if (l.taken.length) {
        const sc = q(`.sn-seat[data-seat="${seat}"] .sn-score`);
        anim = Promise.resolve(anim).then(() => !dead && Promise.all(capturedCards.slice(0,5).map(({v,from},i)=>cardFlight(from||capturedFrom,sc,card(v),{kind:'collect',dur:240,delay:i*65}))))
          .then(() => !dead && bullCut(seat,l.points)).then(struck => !dead && penaltyFx(q(`.sn-seat[data-seat="${seat}"] .sn-score`),l.points,struck));
      }
    }
    if (m.type === 'next') anim = scene('deal', { from: q('.sn-deck .sn-card'), els: [...board.querySelectorAll('.sn-card'), ...hand.children], flip: true });
    Promise.resolve(anim).catch(() => {}).then(() => {
      if (dead) return;
      later(() => {
        busy = false; refresh();
        if (s.phase === 'round') { scene('roundEnd', { text: `ROUND ${s.round} 정산`, sub: s.scores.map((v, i) => `${name(i)} ${v}`).join(' · ') }); return; }
        if (s.phase === 'over') { finish(); return; }
        pump();
      }, m.type === 'place' ? 320 : 160);
    });
    return true;
  }

  // 다음에 둘 사람을 찾는다: 봇은 바로 두고, 사람(나·손님)은 미리 낸 카드가 있으면 그것을, 없으면 기다린다.
  function pump() {
    if (guest || dead || busy || finished || tick) return;
    if (s.phase === 'over') { finish(); return; }
    if (s.phase === 'round') return;
    const seat = currentSeat(s), moves = legalMoves(s);
    const go = (fn, ms) => { tick = true; later(() => { tick = false; if (!busy && !finished) fn(); }, ms); };
    const generation=host?net.ownershipVersion?.(seat):null;
    const bot = () => { if(currentSeat(s)!==seat||!isBot(seat)||(host&&generation!==net.ownershipVersion?.(seat))){pump();return;} const p = players[seat]; const ch = self.botChoose(s, p.traits, ctx.rng, { seat, rivalSeats: p.rivalSeats, allySeats: p.allySeats }); act(ch.move); };
    if (s.phase === 'choose') {
      if (pending[seat] != null) { const card = pending[seat]; pending[seat] = null; act({ type: 'choose', card }); return; }
      if (isBot(seat)) { go(bot, 230); return; }
      const key = `${s.round}.${s.trick}`;
      if (seat === me && turnShown !== key && s.chosen[me] == null) { turnShown = key; scene('turnStart', { mine: true, el: hand }); }
      return;   // 사람 차례: 카드를 낼 때까지 기다린다
    }
    if (moves.length === 1) { go(() => act(moves[0]), 260); return; }
    if (pendPlace[seat] != null) { const row = pendPlace[seat]; pendPlace[seat] = null; if (!act({ type: 'place', row })) refresh(); return; }
    if (isBot(seat)) { go(bot, 420); return; }
    if (seat === me) scene('alert', { el: board, text: '가져갈 줄 선택' });
  }

  function finish() {
    if (finished) return; finished = true;
    const r = self.result(s), won = r.ranking.find(x => x.seat === me)?.rank === 1;ctx.standingAvatars?.finish(r);
    const top = r.ranking.find(x => x.rank === 1 && !players[x.seat].human && !players[x.seat].remote); if (top) say(top.seat, 'win', null);
    publish(); if (host) net.end(r); draw(localView());
    scene('roundEnd', { text: `ROUND ${s.round} 정산` });
    later(() => { scene(won ? 'win' : 'lose', { el: q(`.sn-seat[data-seat="${me}"]`) }); later(() => ctx.finish(r), 1300); }, 700);
  }

  // ----- 손님 -----
  function playEvents(v, prev) {
    const fresh = (v.events || []).filter(x => x.seq > lastSeq);
    if (fresh.length) lastSeq = fresh[fresh.length - 1].seq;
    if (!fresh.length || !prev) return;
    const x = fresh[fresh.length - 1];       // 한꺼번에 여러 개가 오면 마지막 것만(장면을 겹치지 않는다)
    if (x.t === 'choose' && x.seat !== v.you) scene('play', { from: q(`.sn-seat[data-seat="${x.seat}"]`), to: q(`.sn-revealitem[data-seat="${x.seat}"] .sn-card`), node: backCard(), power: 1 });
    else if (x.t === 'reveal') scene('reveal', { els: [...reveal.querySelectorAll('.sn-card')] });
    else if (x.t === 'place') {
      const p = scene('play', { from: q(`.sn-revealitem[data-seat="${x.seat}"] .sn-card`), to: q(`.sn-row[data-row="${x.row}"] [data-card="${x.card}"]`), node: card(x.card), power: x.taken ? 2 : 1 });
      if (x.taken) { const sc = q(`.sn-seat[data-seat="${x.seat}"] .sn-score`); Promise.resolve(p).then(() => !dead && bullCut(x.seat,x.points)).then(struck => !dead && penaltyFx(q(`.sn-seat[data-seat="${x.seat}"] .sn-score`),x.points,struck)); }
    } else if (x.t === 'next') scene('deal', { from: q('.sn-deck .sn-card'), els: [...board.querySelectorAll('.sn-card'), ...hand.children], flip: true });
    if (v.phase === 'round' && x.t === 'place') scene('roundEnd', { text: `ROUND ${v.round} 정산` });
  }
  function sendGuest(m) {
    resend = { m, rev: net.rev, retry: false };
    if (!net.move(m)) { resend = null; guestPend = null; }
  }
  function onView(v, rev) {
    if (dead || !v) return;
    const prev = V; V = v;
    if (resend) {
      const {m, rev: sent, retry} = resend;
      const sameTrick = m.round === v.round && m.trick === v.trick;
      const legal = sameTrick && (m.type === 'choose' ? v.phase === 'choose' && v.myChoice == null && v.hand.includes(m.card) : v.phase === 'resolve' && v.queue[0]?.seat === v.you && v.queue[0]?.card === m.card);
      if (!legal) { resend = null; guestPend = null; }
      else if (retry) {
        resend = null;
        if (rev > sent && !net.lost) { sendGuest(m); return; }
        guestPend = null;
      }
    }
    if (guestPend != null && (v.myChoice != null || v.phase !== 'choose' || (prev && (v.trick !== prev.trick || v.round !== prev.round)))) guestPend = null;
    if (!prev) { draw(V); return; }
    draw(V); playEvents(V, prev);
    const key = `${v.round}.${v.trick}`;
    if (v.phase === 'choose' && v.myChoice == null && guestPend == null && turnShown !== key) { turnShown = key; scene('turnStart', { mine: true, el: hand }); }
    if (v.phase === 'resolve' && v.queue[0] && v.queue[0].seat === v.you && target(v.rows, v.queue[0].card) < 0) scene('alert', { el: board, text: '가져갈 줄 선택' });
    if (v.over && !finished) {
      finished = true; draw(V);
      const won = v.result.ranking.find(x => x.seat === v.you)?.rank === 1;ctx.standingAvatars?.finish(v.result);
      later(() => { scene(won ? 'win' : 'lose', { el: q(`.sn-seat[data-seat="${v.you}"]`) }); later(() => ctx.finish(v.result), 1300); }, 900);
    }
  }

  // ----- 시작 -----
  if (guest) {
    V = net.view; lastSeq = Math.max(0, ...(V?.events || []).map(x => x.seq));
    offs.push(net.on('view', onView), net.on('reject', () => { if (resend) resend.retry = true; }), net.on('lost', () => { resend = null; guestPend = null; if (!dead) draw(V); }),net.on('restored',info=>{if(dead||!V)return;V.lostSeats=(V.lostSeats||[]).filter(i=>i!==info.seat);V.gone=V.lostSeats.length>0;draw(V);}),
      net.on('end', r => { if (!finished && !dead) { finished = true; draw(V); later(() => ctx.finish(r), 900); } }));
    busy = false; if (V) draw(V); else status.textContent = '방장 화면을 기다리는 중…';
    if (V) scene('deal', { from: q('.sn-deck .sn-card'), els: [...board.querySelectorAll('.sn-card'), ...hand.children], flip: true });
  } else {
    s = self.newGame({ players, rng: ctx.rng });
    if (host) {
      // 손님 행동: 방장 게임이 합법 여부를 검사한다(자리 = 손님 자리로 고정, 다른 자리 행동은 받지 않는다)
      offs.push(net.onMove((seat, a) => {
        if (dead || finished || !net.isRemote(seat) || !remoteMoveOK(s, seat, a, pending, pendPlace)) return false;
        if (a.type === 'choose') { pending[seat] = a.card; refresh(); pump(); return true; }
        if (a.type === 'place') { pendPlace[seat] = a.row; pump(); return true; }
        return false;   // 맞지 않는 수(늦게 온 것 등) → 손님에게 reject + 최신 화면
      }), net.on('lost', seat => { if (dead) return; gone = true; lostSeats.add(seat); refresh(); pump(); }),net.on('restored',seat=>{if(dead)return;lostSeats.delete(seat);gone=lostSeats.size>0;net.refreshState({s,x:extras()});draw(localView());pump();}));
      log(`멀티플레이 대전 · ${net.remoteSeats.map(name).join(', ')} 참가`);
    }
    { const bots = players.filter(p => !p.human && !p.remote); if (bots.length) say(bots[Math.floor(Math.random() * bots.length)].seat, 'start', null); }   // 대사 고르기는 규칙과 무관(rng 아님)
    draw(localView()); publish();
    Promise.resolve(scene('deal', { from: q('.sn-deck .sn-card'), els: [...board.querySelectorAll('.sn-card'), ...hand.children], flip: true })).catch(() => {})
      .then(() => { if (!dead) { busy = false; refresh(); pump(); } });
  }
  const cardUi=attachCardUiPreset(root,'six-nimmt',{defaultPreset:1,css:SN_PARTY_CSS+SN_FINAL_CSS+SN_INLINE_SUBMIT_CSS});
  return {
    destroy() {
      dead = true; stopBull?.(); cardUi.dispose(); flight?.releaseScope?.(); fx?.releaseScope?.(); flightHost.remove(); dragMaster.destroy(); timers.forEach(clearTimeout); material();
      offs.forEach(f => { try { f(); } catch {} });
      root.querySelectorAll('.fx-layer').forEach(x => x.remove()); container.replaceChildren();
    }
  };
}

const CSS=".g-six-nimmt{box-sizing:border-box;color:#f7ead1;font-family:var(--fk);background:radial-gradient(ellipse at top,var(--sn-table),var(--sn-table2));background-size:cover;background-position:center;border-radius:14px;padding:clamp(8px,1.4vw,24px);min-height:calc(100dvh - 36px);display:flex;flex-direction:column;gap:10px;align-items:stretch}.g-six-nimmt *{box-sizing:border-box}.g-six-nimmt .sn-header{display:flex;align-items:center;justify-content:space-between;font-size:12px;padding:4px 0 4px 38px;color:#e6c68e}.g-six-nimmt .sn-deck{display:flex;align-items:center;gap:5px}.g-six-nimmt .sn-deck .sn-card{width:26px;height:36px;font-size:14px}.g-six-nimmt .sn-header strong{font:700 20px var(--fd);color:var(--sn-accent)}.g-six-nimmt .sn-seats{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:6px}.g-six-nimmt .sn-seat{position:relative;display:flex;gap:6px;align-items:center;padding:7px;border:1px solid #ffffff25;background:#081a17aa;border-radius:9px;min-width:0}.g-six-nimmt .sn-seat.sn-me,.g-six-nimmt .sn-seat.sn-active{border-color:var(--sn-accent)}.g-six-nimmt .sn-seattext{display:flex;flex-direction:column;min-width:0;flex:1}.g-six-nimmt .sn-seattext b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.g-six-nimmt small{font-size:10px;color:#dfd0b4}.g-six-nimmt .sn-pile{font-size:10px;color:#e7c68e;white-space:nowrap}.g-six-nimmt .sn-score{font:700 23px var(--fd);color:#f4b66e}.g-six-nimmt .sn-speech{position:absolute;top:100%;left:0;z-index:6;background:#f7e5b7;color:#30271a;padding:6px;border-radius:7px;font-size:12px;max-width:160px;box-shadow:0 3px 12px #0007}.g-six-nimmt .sn-reveal{display:flex;justify-content:center;gap:8px;overflow-x:auto;padding:4px 0;min-height:78px}.g-six-nimmt .sn-revealitem{display:flex;flex-direction:column;align-items:center;flex:0 0 43px;gap:2px;min-width:0}.g-six-nimmt .sn-revealitem small{white-space:nowrap;max-width:54px;overflow:hidden;text-overflow:ellipsis}.g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:42px;aspect-ratio:5/7}.g-six-nimmt .sn-wait{display:grid;place-items:center;border:1px dashed #b7c4ab55;border-radius:6px}.g-six-nimmt .sn-done{opacity:.45}.g-six-nimmt .sn-board{display:grid;gap:clamp(4px,1vh,12px);width:min(100%,850px);margin:auto;flex:1;align-content:center}.g-six-nimmt .sn-row{position:relative;display:flex;align-items:center;gap:8px;padding:5px 8px;border:1px solid #d8c69a35;background:#071e194f;border-radius:10px}.g-six-nimmt .sn-row.sn-full{border-color:#e99854;background:#77412b55}.g-six-nimmt .sn-rowinfo{display:flex;flex-direction:column;align-items:center;flex:0 0 34px}.g-six-nimmt .sn-rowinfo b{font:700 16px var(--fd)}.g-six-nimmt .sn-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,1vw,12px);flex:1;max-width:650px}.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{position:relative;aspect-ratio:5/7;width:100%;min-width:0;max-height:clamp(52px,12vh,145px);border-radius:7px}.g-six-nimmt .sn-card{display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#fff8e1,#e7d4a7);border:2px solid #a99a76;color:#242c31;box-shadow:0 3px 6px #0006;overflow:hidden;padding:2px;container-type:inline-size;line-height:1}.g-six-nimmt .sn-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.g-six-nimmt .sn-num{font:900 clamp(14px,42cqw,48px) var(--fd)}.g-six-nimmt .sn-corner{position:absolute;left:4px;top:4px;font:700 clamp(8px,18cqw,15px) var(--fd)}.g-six-nimmt .sn-bulls{color:#86452c;font-size:clamp(6px,10cqw,12px);letter-spacing:-1px;margin-top:5px}.g-six-nimmt .sn-tone-2{background:#d4eaf0;border-color:#70a5b0}.g-six-nimmt .sn-tone-3{background:#e6efd0;border-color:#87a65f}.g-six-nimmt .sn-tone-5{background:#f5d0c3;border-color:#cb7253}.g-six-nimmt .sn-tone-7{background:#f5cd75;border-color:#e58a37}.g-six-nimmt .sn-back{background:repeating-linear-gradient(45deg,#802c2b,#802c2b 5px,#542c35 5px,#542c35 10px);color:#fff1ca;font:900 22px var(--fd)}.g-six-nimmt .sn-empty{display:grid;place-items:center;border:1px dashed #ddd0a73b;color:#e8dbb944;font:700 20px var(--fd)}.g-six-nimmt button{font-family:var(--fk);cursor:pointer}.g-six-nimmt button:disabled{cursor:default}.g-six-nimmt .sn-rowtake,.g-six-nimmt .sn-confirm{min-height:44px;border:1px solid #f2cb78;background:#f4c877;color:#322315;font-weight:800;border-radius:8px;padding:7px 12px}.g-six-nimmt .sn-rowtake{position:absolute;right:8px;z-index:2}.g-six-nimmt .sn-rowtake[hidden]{display:none}.g-six-nimmt .sn-status{text-align:center;font-weight:700;font-size:14px;min-height:20px;color:var(--sn-accent)}.g-six-nimmt .sn-hand{display:flex;justify-content:center;gap:clamp(3px,.7vw,10px);overflow-x:auto;padding:6px 2px;min-height:50px}.g-six-nimmt .sn-hand .sn-card{flex:0 0 clamp(48px,7vw,100px);width:clamp(48px,7vw,100px);min-height:44px}.g-six-nimmt .sn-hand .sn-selected{border-color:#fff5a7;outline:3px solid var(--sn-accent);box-shadow:0 0 12px #ffca64}.g-six-nimmt .sn-actions{display:flex;justify-content:center}.g-six-nimmt .sn-confirm{min-width:160px}.g-six-nimmt .sn-confirm:disabled{opacity:.45}.g-six-nimmt .sn-log{font-size:12px;background:#122b24aa;padding:6px 9px;border-radius:8px;color:#e4d5b9}.g-six-nimmt .sn-logline{padding:2px 0}.g-six-nimmt .sn-log summary{cursor:pointer}.g-six-nimmt .sn-art{background:#f7ead1}.g-six-nimmt .sn-reveal:has(.sn-revealitem:nth-child(7)),.g-six-nimmt .sn-hand:has(.sn-card:nth-child(8)){justify-content:safe center}.g-six-nimmt .sn-hdrinfo{display:flex;gap:6px;align-items:center}.g-six-nimmt .sn-tag{font-size:10px;padding:2px 7px;border-radius:99px;background:#2f7d63;color:#eafff6;font-weight:800}.g-six-nimmt .sn-tag.sn-off{background:#8a3b2b}.g-six-nimmt .sn-wifi{font-style:normal;font-size:9px;color:#9fe3c6;margin-left:3px}.g-six-nimmt .sn-seat.sn-waiting{animation:snWait 1.4s ease-in-out infinite}@keyframes snWait{50%{box-shadow:0 0 0 2px #9fe3c6aa,0 0 14px #9fe3c655}}.g-six-nimmt .sn-mine{outline:2px solid var(--sn-accent)}.g-six-nimmt .sn-row.sn-pickable{border-color:var(--sn-accent);box-shadow:0 0 12px #f0bc6555}.g-six-nimmt .sn-status.sn-alert{color:#ffd38a;text-shadow:0 0 8px #f0bc6588}.g-six-nimmt .sn-hand .sn-card:not(:disabled):hover{border-color:#fff5a7}@media(min-width:1600px){.g-six-nimmt .sn-hand .sn-card{flex-basis:clamp(80px,6vw,140px);width:clamp(80px,6vw,140px)}.g-six-nimmt .sn-board{width:min(100%,1100px)}.g-six-nimmt .sn-cards{max-width:900px}.g-six-nimmt .sn-revealitem{flex-basis:64px}.g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:62px}}@media(max-width:600px){.g-six-nimmt{gap:6px;min-height:calc(100dvh - 24px);padding:8px}.g-six-nimmt .sn-seats{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.g-six-nimmt .sn-seat{padding:4px;gap:3px}.g-six-nimmt .sn-seat img{max-width:24px}.g-six-nimmt .sn-seattext b{font-size:10px}.g-six-nimmt .sn-seattext small{font-size:9px}.g-six-nimmt .sn-pile{display:none}.g-six-nimmt .sn-score{font-size:17px}.g-six-nimmt .sn-row{padding:4px;gap:4px}.g-six-nimmt .sn-rowinfo{flex-basis:25px}.g-six-nimmt .sn-cards{gap:4px}.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{max-height:76px}.g-six-nimmt .sn-hand{justify-content:safe center}.g-six-nimmt .sn-hand .sn-card{flex-basis:48px;width:48px}.g-six-nimmt .sn-reveal{justify-content:safe center}.g-six-nimmt .sn-deck small{display:none}}.g-six-nimmt .sn-seat.sn-remote{border-left:3px solid #d0703a}@media(max-width:600px){.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{max-height:62px}.g-six-nimmt .sn-reveal{min-height:64px}.g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:36px}.g-six-nimmt .sn-revealitem{flex-basis:38px}.g-six-nimmt .sn-empty{font-size:14px}.g-six-nimmt .sn-log{order:9}}@media(min-width:1000px) and (min-height:600px){.g-six-nimmt{display:grid;grid-template-columns:minmax(230px,17vw) 1fr auto;grid-template-rows:auto auto 1fr auto auto;grid-template-areas:'head head head' 'seats reveal reveal' 'seats board board' 'seats status actions' 'log hand hand';column-gap:clamp(12px,1.6vw,40px);row-gap:clamp(4px,.8vh,16px);min-height:calc(100dvh - 76px)}.g-six-nimmt .sn-header{grid-area:head;font-size:clamp(12px,.75vw,22px)}.g-six-nimmt .sn-header strong{font-size:clamp(20px,1.4vw,40px)}.g-six-nimmt .sn-seats{grid-area:seats;grid-template-columns:1fr;align-content:start;gap:clamp(5px,.6vh,12px)}.g-six-nimmt .sn-seat{padding:clamp(6px,.6vw,14px)}.g-six-nimmt .sn-seattext b{font-size:clamp(13px,.8vw,24px)}.g-six-nimmt .sn-seattext small{font-size:clamp(10px,.6vw,18px)}.g-six-nimmt .sn-score{font-size:clamp(23px,1.5vw,44px)}.g-six-nimmt .sn-speech{left:auto;right:-8px;top:50%;transform:translate(100%,-50%);max-width:240px;font-size:clamp(12px,.75vw,20px)}.g-six-nimmt .sn-reveal{grid-area:reveal;min-height:calc(min(8vh,170px) + 20px)}.g-six-nimmt .sn-revealitem{flex-basis:auto}.g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:auto;height:min(8vh,170px);max-height:none}.g-six-nimmt .sn-revealitem small{max-width:9em;font-size:clamp(10px,.6vw,18px)}.g-six-nimmt .sn-board{grid-area:board;width:auto;margin:0;justify-content:center;align-content:center}.g-six-nimmt .sn-row{padding:clamp(4px,.4vw,12px) clamp(8px,.7vw,18px)}.g-six-nimmt .sn-rowinfo{flex-basis:clamp(34px,2.6vw,80px)}.g-six-nimmt .sn-rowinfo b{font-size:clamp(16px,1vw,30px)}.g-six-nimmt .sn-cards{display:flex;max-width:none;gap:clamp(6px,.6vw,16px)}.g-six-nimmt .sn-cards .sn-card,.g-six-nimmt .sn-cards .sn-empty{width:auto;height:min(10.5vh,230px);max-height:none}.g-six-nimmt .sn-rowtake{font-size:clamp(14px,.8vw,24px)}.g-six-nimmt .sn-status{grid-area:status;font-size:clamp(14px,.9vw,26px);align-self:center;text-align:right}.g-six-nimmt .sn-hand{grid-area:hand;min-height:auto}.g-six-nimmt .sn-hand .sn-card{flex:0 0 auto;width:auto;height:min(13vh,290px);max-height:none}.g-six-nimmt .sn-actions{grid-area:actions;min-width:clamp(160px,10vw,320px)}.g-six-nimmt .sn-confirm{font-size:clamp(14px,.8vw,24px);min-width:clamp(160px,10vw,320px)}.g-six-nimmt .sn-log{grid-area:log;align-self:end;max-height:30vh;overflow:auto}}";
const UI_CSS = "\n/* Card artwork is 300x420. Never independently cap width and height. */\n.g-six-nimmt .sn-seatcompact{display:none}\n.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{max-height:none;min-height:0;min-width:0}\n.g-six-nimmt .sn-card.sn-art,.g-six-nimmt .sn-card.sn-back:has(img){padding:0;border-width:1px;background:transparent}\n.g-six-nimmt .sn-card img{display:block;object-fit:contain;pointer-events:none}\n.g-six-nimmt .sn-cards{align-items:start;min-width:0}\n.g-six-nimmt .sn-cards>.sn-card,.g-six-nimmt .sn-cards>.sn-empty{align-self:start;aspect-ratio:5/7}\n.g-six-nimmt .sn-hand{align-items:flex-start;min-width:0}\n.g-six-nimmt .sn-reveal{align-items:flex-start;min-width:0}\n.g-six-nimmt .sn-deck .sn-card{width:26px;height:auto;aspect-ratio:5/7;flex-shrink:0}\n@media(max-width:999px), (max-height:599px){\n  .g-six-nimmt .sn-cards{max-width:min(650px,64vh)}\n  .g-six-nimmt .sn-cards>.sn-card,.g-six-nimmt .sn-cards>.sn-empty{width:100%;height:auto}\n  .g-six-nimmt .sn-hand .sn-card{height:auto;min-height:0}\n}\n@media(max-width:600px){\n  .g-six-nimmt{gap:5px;padding:6px;min-height:calc(100dvh - 24px)}\n  .g-six-nimmt .sn-header{padding:2px 0 2px 30px;gap:4px;font-size:10px}\n  .g-six-nimmt .sn-header strong{font-size:17px;white-space:nowrap}\n  .g-six-nimmt .sn-hdrinfo{flex-wrap:wrap;justify-content:center;gap:3px}\n  .g-six-nimmt .sn-deck .sn-card{width:24px}\n  .g-six-nimmt .sn-seats{grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}\n  .g-six-nimmt .sn-seats:has(.sn-seat:nth-child(7)){grid-template-columns:repeat(5,minmax(0,1fr))}\n  .g-six-nimmt .sn-seat{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'avatar score' 'text text';padding:3px 4px;gap:1px;align-items:center;min-height:0}\n  .g-six-nimmt .sn-seat>.av{grid-area:avatar;width:21px!important;height:21px!important;font-size:10px!important;max-width:100%;border-radius:4px}\n  .g-six-nimmt .sn-seattext{grid-area:text;min-width:0}\n  .g-six-nimmt .sn-seattext b{font-size:10px;line-height:1.25}\n  .g-six-nimmt .sn-seattext .sn-seatdetail{display:none}\n  .g-six-nimmt .sn-seattext .sn-seatcompact{display:block;font-size:9px;line-height:1.15;white-space:nowrap}\n  .g-six-nimmt .sn-score{grid-area:score;font-size:18px;line-height:1}\n  .g-six-nimmt .sn-speech{max-width:min(160px,40vw);width:max-content;z-index:10}\n  .g-six-nimmt .sn-seat:nth-child(5n) .sn-speech{left:auto;right:0}\n  .g-six-nimmt .sn-reveal{min-height:0;gap:3px;padding:2px 0;justify-content:center}\n  .g-six-nimmt .sn-reveal:has(.sn-revealitem:nth-child(7)){justify-content:center}\n  .g-six-nimmt .sn-revealitem{flex:1 1 0;min-width:0;max-width:43px}\n  .g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:100%;height:auto;aspect-ratio:5/7;max-height:none}\n  .g-six-nimmt .sn-revealitem small{font-size:9px;width:100%;max-width:100%;text-align:center}\n  .g-six-nimmt .sn-board{width:100%;margin:0;flex:none;gap:4px;align-content:start}\n  .g-six-nimmt .sn-row{gap:3px;padding:3px;min-width:0}\n  .g-six-nimmt .sn-rowinfo{flex:0 0 24px}\n  .g-six-nimmt .sn-rowinfo b{font-size:13px}\n  .g-six-nimmt .sn-rowinfo small{font-size:10px}\n  .g-six-nimmt .sn-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));flex:1;gap:3px;max-width:none;min-width:0}\n  .g-six-nimmt .sn-cards>.sn-card,.g-six-nimmt .sn-cards>.sn-empty{width:100%;height:auto;aspect-ratio:5/7;max-height:none;min-height:0}\n  .g-six-nimmt .sn-status{font-size:12px;min-height:16px}\n  .g-six-nimmt .sn-hand{gap:4px;padding:4px 3px;min-height:0;justify-content:safe center;overflow-x:auto}\n  .g-six-nimmt .sn-hand .sn-card{flex:0 0 clamp(49px,14vw,66px);width:clamp(49px,14vw,66px);height:auto;aspect-ratio:5/7;max-height:none;min-height:0}\n  .g-six-nimmt .sn-confirm{min-height:40px;padding:5px 12px}\n}\n@media(min-width:1000px) and (min-height:600px){\n  .g-six-nimmt .sn-cards>.sn-card,.g-six-nimmt .sn-cards>.sn-empty{flex:0 0 auto;width:auto;height:min(10.5vh,230px);max-height:none}\n}\n";
const UI_RACKS="\n/* UI-UPGRADE: cattle auction card racks */\n.g-six-nimmt{font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif));border-radius:4px;color:#f6e7c4}\n.g-six-nimmt .sn-header{border-bottom:3px double #b7a16d;background:linear-gradient(90deg,#263d2b99,#152e2455);padding-bottom:7px}\n.g-six-nimmt .sn-header strong{font:900 clamp(20px,2vw,38px)/1 var(--ufd,var(--fd,Georgia,serif));letter-spacing:.035em;text-shadow:0 2px #122419}\n.g-six-nimmt .sn-seat{border:1px solid #8f9568;border-top:3px solid #a88b52;border-radius:4px;background:linear-gradient(135deg,#3c5037f2,#23392cef);box-shadow:0 3px 0 #14251c}\n.g-six-nimmt .sn-seat.sn-me,.g-six-nimmt .sn-seat.sn-active{border-color:#f0cf83;box-shadow:0 0 0 1px #edc77b,0 3px 0 #14251c}\n.g-six-nimmt .sn-score{font-family:var(--ufd,var(--fd,Georgia,serif));font-variant-numeric:tabular-nums;color:#ffe1a0}\n.g-six-nimmt .sn-board{border:1px solid #b49a64;border-bottom:5px solid #473721;background:linear-gradient(135deg,#695236a6,#362d20b8);box-shadow:inset 0 0 0 3px #59472d,0 4px 10px #0005;padding:7px;min-width:0}\n.g-six-nimmt .sn-row{border-radius:4px;border:1px solid #9c9365;background:linear-gradient(90deg,#1b3427ee,#284635dd);box-shadow:0 2px 0 #18281c}\n.g-six-nimmt .sn-row.sn-full{border-color:#e6a269;background:linear-gradient(90deg,#65422c,#3c3123)}\n.g-six-nimmt .sn-rowinfo{align-self:stretch;justify-content:center;border-right:1px solid #d1bc8259;background:#182b2188;color:#f4de9c}\n.g-six-nimmt .sn-rowinfo small{font-weight:800;color:#ffc982;font-variant-numeric:tabular-nums}\n.g-six-nimmt .sn-empty{border-radius:4px;border:1px dashed #cab47f77;background:#0d21194d;color:#cbbd8e80;box-shadow:inset 0 1px 3px #0004}\n.g-six-nimmt .sn-card{border-radius:5px;box-shadow:0 2px 0 #b6a27b,0 4px 0 #4e432c,0 5px 6px #0005}\n.g-six-nimmt .sn-reveal{background:#132a2199;border:1px solid #8f966166;padding:5px;border-radius:4px}\n.g-six-nimmt .sn-status{border-left:4px solid #d6b26b;background:#162d22e6;padding:6px 8px;text-wrap:balance;text-align:center}\n.g-six-nimmt .sn-hand{background:linear-gradient(0deg,#132a22e8,#284536aa);border-top:2px solid #b39b65;padding:7px 6px 10px}\n.g-six-nimmt .sn-rowtake,.g-six-nimmt .sn-confirm{background:linear-gradient(#f7df9f,#d8aa55);border:1px solid #f9e4ac;border-bottom:4px solid #8a642c;border-radius:4px;color:#332618;box-shadow:0 2px 3px #0004}\n.g-six-nimmt .sn-rowtake:focus-visible,.g-six-nimmt .sn-confirm:focus-visible,.g-six-nimmt .sn-hand .sn-card:focus-visible{outline:3px solid #fff4b3;outline-offset:2px}\n.g-six-nimmt .sn-log{border:1px solid #8c9669;border-left:4px solid #bca26e;border-radius:3px}\n@media(min-width:1000px) and (min-height:600px){.g-six-nimmt{grid-template-columns:minmax(200px,19vw) minmax(0,1fr) auto;column-gap:12px}.g-six-nimmt .sn-board{justify-content:stretch;align-content:center}.g-six-nimmt .sn-row{width:100%;padding:5px 8px;gap:8px}.g-six-nimmt .sn-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));flex:1;max-width:min(100%,calc(5 * min(8dvh,11vw) + 32px));gap:8px;margin:0 auto}.g-six-nimmt .sn-cards>.sn-card,.g-six-nimmt .sn-cards>.sn-empty{width:100%;height:auto;aspect-ratio:5/7}.g-six-nimmt .sn-hand .sn-card{width:auto;height:min(14dvh,170px)}.g-six-nimmt .sn-row.sn-pickable .sn-rowtake{position:static;flex:0 0 auto;max-width:8em}.g-six-nimmt .sn-status{text-align:center}.g-six-nimmt .sn-reveal{justify-content:safe center}}\n@media(max-width:999px), (max-height:599px){.g-six-nimmt .sn-header{order:0}.g-six-nimmt .sn-reveal{order:1}.g-six-nimmt .sn-board{order:2}.g-six-nimmt .sn-status{order:3}.g-six-nimmt .sn-hand{order:4}.g-six-nimmt .sn-actions{order:5}.g-six-nimmt .sn-seats{order:6}.g-six-nimmt .sn-log{order:9}.g-six-nimmt .sn-board{width:100%;margin:0}.g-six-nimmt .sn-row.sn-pickable{flex-wrap:wrap}.g-six-nimmt .sn-row.sn-pickable .sn-rowtake{position:static;width:100%;min-height:44px}.g-six-nimmt .sn-row.sn-pickable .sn-cards{flex:1 1 calc(100% - 40px)}.g-six-nimmt .sn-confirm{min-height:44px}}\n@media(prefers-reduced-motion:reduce){.g-six-nimmt .sn-seat.sn-waiting{animation:none}}\n";
export default { meta: { id: "six-nimmt", name: "젝스님트", version: "1.1.1", net: { guests: 1 }, players: { min: 2, max: 10 }, minutes: 45, campaign: null }, newGame, currentSeat, isOver, legalMoves, applyMove, botChoose, result, mount, viewFor, _t: { remoteMoveOK, target, penalty } };

// MOBILE UI RESET stage 4: native portrait layout only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-six-nimmt.g-six-nimmt{box-sizing:border-box;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom) - env(safe-area-inset-top));padding:5px;gap:4px}
.g-six-nimmt.g-six-nimmt .sn-header{padding:2px 43px 2px 4px;min-height:32px}
.g-six-nimmt.g-six-nimmt .sn-board{width:100%;flex:1 0 auto;align-content:center;gap:5px;margin:0}
.g-six-nimmt.g-six-nimmt .sn-row{gap:3px;padding:3px;min-width:0}
.g-six-nimmt.g-six-nimmt .sn-rowinfo{flex:0 0 24px}
.g-six-nimmt.g-six-nimmt .sn-hand{justify-content:safe center;padding:4px 1px;gap:4px}
.g-six-nimmt.g-six-nimmt .sn-hand .sn-card{width:clamp(52px,15vw,70px);flex:0 0 clamp(52px,15vw,70px)}
.g-six-nimmt.g-six-nimmt .sn-seats{grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
.g-six-nimmt.g-six-nimmt .sn-seats:has(.sn-seat:nth-child(7)){grid-template-columns:repeat(5,minmax(0,1fr))}
.g-six-nimmt.g-six-nimmt .sn-seat{padding:3px!important;gap:2px;overflow:visible}
.g-six-nimmt.g-six-nimmt .sn-speech{position:absolute!important;max-height:4.2em;overflow:hidden;pointer-events:none!important;z-index:25!important}
.g-six-nimmt.g-six-nimmt .sn-actions button,.g-six-nimmt.g-six-nimmt .sn-rowtake{min-height:44px}
.g-six-nimmt.g-six-nimmt .sn-log{max-height:85px;overflow:auto}
}
`;

const SN_FLIGHT_CSS=`
.sn-flight-portal{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:12000!important;overflow:hidden!important;pointer-events:none!important;transform:none!important;filter:none!important;contain:none!important}
.sn-flight-portal .fx-layer,.g-six-nimmt>.fx-layer{position:fixed!important;inset:0!important;pointer-events:none!important;overflow:hidden!important}
.sn-flight-portal .fx-ghost.sn-card{position:fixed!important;left:0!important;top:0!important;margin:0!important;padding:2px;box-sizing:border-box;min-width:0!important;min-height:0!important;max-width:76px!important;max-height:107px!important;aspect-ratio:5/7;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;border:1px solid #a99a76;border-radius:5px;background:#fff4d8;color:#242c31;box-shadow:0 2px 4px #0006;container-type:inline-size;pointer-events:none!important;line-height:1}
.sn-flight-portal .sn-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.sn-flight-portal .sn-num{font:900 clamp(12px,42cqw,32px) var(--fd,serif)}
.sn-flight-portal .sn-corner{position:absolute;left:3px;top:3px;font:700 clamp(7px,18cqw,12px) var(--fd,serif)}
.sn-flight-portal .sn-bulls{font-size:clamp(5px,10cqw,9px);color:#86452c;letter-spacing:-1px;margin-top:3px}
.sn-flight-portal .sn-card.sn-tone-2{background:#d4eaf0;border-color:#70a5b0}
.sn-flight-portal .sn-card.sn-tone-3{background:#e6efd0;border-color:#87a65f}
.sn-flight-portal .sn-card.sn-tone-5{background:#f5d0c3;border-color:#cb7253}
.sn-flight-portal .sn-card.sn-tone-7{background:#f5cd75;border-color:#e58a37}
.sn-flight-portal .sn-card.sn-back{background:repeating-linear-gradient(45deg,#802c2b,#802c2b 5px,#542c35 5px,#542c35 10px);color:#fff1ca;font:900 20px var(--fd,serif)}
@media(max-width:759px){.sn-flight-portal .fx-ghost.sn-card{max-width:54px!important;max-height:76px!important}}
`;

const SN_PARTY_CSS=`

.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-seat:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(155deg,#ffffff18,#142b3040 54%,#09171c60)!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-seat.sn-active:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){outline:2px solid #ffd989;outline-offset:-2px}
.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-board:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border-color:transparent!important;box-shadow:none!important}

.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-row:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#16352d75!important;border:1px solid #ffffff22!important;border-radius:9px!important;box-shadow:none!important}
.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-row.sn-full{border-color:#f7a874!important}
.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-reveal{background:#ffffff08;border:0}
.g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-rowinfo{background:transparent}
@media(max-width:700px) and (orientation:portrait){
 .g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-seats{grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
 .g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-seats:has(.sn-seat:nth-child(7)){grid-template-columns:repeat(4,minmax(0,1fr))}
 .g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-seat{padding:3px!important}
 .g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-board{gap:3px;padding:3px!important}
 .g-six-nimmt.g-six-nimmt[data-card-ui-preset="2"] .sn-row{gap:3px}
}

`;

/* Final mobile polish: one visible portrait per seat; score never covers a face.
   Keep the established row and hand card dimensions intact. */
const SN_FINAL_CSS=`
@media(max-width:700px) and (orientation:portrait){
 .g-six-nimmt.g-six-nimmt .sn-header strong{font-size:clamp(15px,4.1vw,20px)}
 .g-six-nimmt.g-six-nimmt .sn-seat[data-ui-role]:not(#_):not(#_){
  display:grid;grid-template-columns:clamp(30px,10vw,48px) minmax(0,1fr);
  grid-template-rows:auto auto;grid-template-areas:'avatar text' 'avatar score';
  align-items:center;column-gap:3px;row-gap:1px;
  min-height:54px;padding:3px!important;
 }
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-avatar[data-ui-role]:not(#_):not(#_){
  grid-area:avatar;display:grid;place-items:center;width:100%!important;height:100%!important;
  min-height:48px;max-height:60px;aspect-ratio:auto;align-self:stretch;padding:0!important;
  background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:hidden!important;
 }
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-avatar[data-ui-role]>.av,
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-avatar[data-ui-role]>img{
  width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;
  border-radius:0!important;background-size:contain!important;background-position:center bottom!important;
  object-fit:contain!important;box-shadow:none!important;
 }
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-seattext{grid-area:text;min-width:0;align-self:end}
 .g-six-nimmt.g-six-nimmt .sn-seattext b{font-size:11px;line-height:1.15}
 .g-six-nimmt.g-six-nimmt .sn-seattext .sn-seatcompact{display:block;font-size:9px;line-height:1.1}
 .g-six-nimmt.g-six-nimmt .sn-seattext .sn-seatdetail{display:none}
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-score[data-ui-role]:not(#_):not(#_){
  grid-area:score;align-self:start;justify-self:start;position:relative!important;inset:auto!important;
  font-size:17px!important;min-height:0!important;padding:0 3px!important;line-height:1.1;
 }
 .g-six-nimmt.g-six-nimmt .sn-seat .sn-score[data-ui-role]:not(#_):not(#_){max-width:100%}
 .g-six-nimmt.g-six-nimmt .sn-seats:has(.sn-seat:nth-child(7)){grid-template-columns:repeat(4,minmax(0,1fr))}
 .g-six-nimmt.g-six-nimmt .sn-seats:has(.sn-seat:nth-child(7)) .sn-seat[data-ui-role]:not(#_):not(#_){grid-template-columns:25px minmax(0,1fr);column-gap:2px}
 .g-six-nimmt.g-six-nimmt .sn-status{font-size:11px;line-height:1.2;min-height:0;padding:2px 4px;border-left:0}
 .g-six-nimmt.g-six-nimmt .sn-actions .sn-confirm[data-ui-role]:not(#_):not(#_){
  min-width:0!important;width:min(100%,220px);min-height:44px!important;padding:3px 7px!important;font-size:13px;
 }
 .g-six-nimmt.g-six-nimmt .sn-actions:empty{display:none}
 .g-six-nimmt.g-six-nimmt .sn-hand{scrollbar-width:thin;scrollbar-color:#c7a971 #342921;touch-action:pan-x}
}
`;

const SN_INLINE_SUBMIT_CSS=`
.g-six-nimmt.g-six-nimmt .sn-actions:empty{display:none!important}
.g-six-nimmt.g-six-nimmt .sn-status.sn-inline-choice{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;padding:0 4px}
.g-six-nimmt.g-six-nimmt .sn-pickprompt{flex:1;min-width:0;text-align:left}
.g-six-nimmt.g-six-nimmt .sn-handhint{flex:0 0 auto;white-space:nowrap;font-size:11px;color:#e4d5b9;font-weight:500}
.g-six-nimmt.g-six-nimmt .sn-inline-submit[data-ui-role]:not(#_):not(#_){flex:1;min-width:0!important;min-height:44px!important;max-width:260px;padding:2px 8px!important;font-size:13px;line-height:1.1}
@media(max-width:700px) and (orientation:portrait){
 .g-six-nimmt.g-six-nimmt .sn-status.sn-inline-choice{min-height:44px;gap:4px}
 .g-six-nimmt.g-six-nimmt .sn-handhint{font-size:10px}
}
`;

const SN_BULL_CSS=`
.sn-bull-overlay{position:fixed;inset:0;z-index:13000;display:grid;place-items:center;background:#170d0bee;overflow:hidden;touch-action:none;pointer-events:auto}
.sn-bull-stage{position:relative;width:min(98vw,820px);height:min(62dvh,510px);overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at 43% 74%,#c17a435e,transparent 68%);border-radius:16px}
.sn-bull-charger{position:absolute;left:-7%;top:4%;width:78%;height:84%;display:grid;place-items:center;z-index:2}
.sn-bull-charger img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 8px #0009)}
.sn-bull-charger>span{font-size:clamp(90px,28vw,220px);transform:scaleX(-1)}
.sn-bull-victim{position:absolute;left:64%;top:18%;width:23%;height:56%;display:grid;place-items:center;z-index:3;transform-origin:50% 65%;background:none!important;border:0!important;box-shadow:none!important}
.sn-bull-victim>img{width:100%;height:100%;object-fit:contain;object-position:center bottom;background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important}
.sn-bull-initial{font-size:clamp(40px,12vw,100px);color:#ffe7ab;font-weight:900;text-shadow:0 2px 7px #000}
.sn-bull-impact{position:absolute;left:60%;top:30%;width:24%;height:28%;z-index:4;display:grid;place-items:center;pointer-events:none}
.sn-bull-impact i{position:absolute;left:50%;top:50%;width:55%;height:4px;transform-origin:0 50%;transform:rotate(calc(var(--i)*40deg)) translateX(14%);background:linear-gradient(90deg,#fff6bd,#ff8c32,transparent);border-radius:100%;box-shadow:0 0 6px #ff8d49}
.sn-bull-star{color:#fff4b2;font-size:clamp(52px,15vw,116px);text-shadow:0 0 18px #ff681a,0 0 32px #ffb649}
.sn-bull-dust{position:absolute;left:35%;top:57%;width:56%;height:25%;z-index:1;background:radial-gradient(ellipse at 20% 68%,#d49b69a0,transparent 48%),radial-gradient(ellipse at 60% 50%,#c08a59aa,transparent 56%),radial-gradient(ellipse at 85% 80%,#f2c58880,transparent 48%);filter:blur(5px)}
.sn-bull-streak{position:absolute;inset:18% 4%;z-index:1;background:repeating-linear-gradient(0deg,transparent 0 18px,#ffc76c77 19px 21px,transparent 22px 32px);mask-image:linear-gradient(90deg,transparent,#000,transparent)}
.sn-bull-label{position:absolute;bottom:3%;left:0;right:0;text-align:center;color:#ffdf9a;font:bold clamp(18px,4.8vw,32px) var(--fd,serif);text-shadow:0 2px 6px #000}
`;
