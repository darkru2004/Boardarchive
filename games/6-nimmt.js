// 젝스님트 — 기본 규칙. 게임 데이터는 JSON, 모든 난수는 ctx.rng.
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

function mount(container,ctx){
 const self=this,s=self.newGame({players:ctx.players,rng:ctx.rng}),me=ctx.players.findIndex(p=>p.human),th=ctx.theme||{},timer=new Set(),logs=[],speech={};let dead=false,selected=null,busy=true,material=()=>{},finished=false;
 const root=document.createElement('div');root.className='g-six-nimmt';root.style.setProperty('--sn-accent',th.accent||'#f0bc65');root.style.setProperty('--sn-table',th.table||'#24463d');root.style.setProperty('--sn-table2',th.table2||'#112923');const style=document.createElement('style');style.textContent=CSS;container.replaceChildren(style,root);
 const fx=ctx.fx?ctx.fx.scope(root):new Proxy({},{get:(t,k)=>k==='on'?false:k==='rect'||k==='union'?()=>null:k==='lock'||k==='material'?()=>()=>{}:()=>Promise.resolve()});
 const arts=Array.from({length:104},(_,i)=>ctx.art?.('card-'+String(i+1).padStart(3,'0'))?.[0]),back=ctx.art?.('back')?.[0],bg=ctx.art?.('bg')?.[0];if(bg)root.style.backgroundImage=`linear-gradient(#10201b99,#10201bce),url("${bg}")`;
 const e=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!=null)n.textContent=t;return n},q=sel=>root.querySelector(sel),name=i=>ctx.players[i].human?'나':ctx.players[i].name;
 const later=(fn,ms)=>{const id=setTimeout(()=>{timer.delete(id);if(!dead)fn()},ctx.delay?ctx.delay(ms):ms);timer.add(id)},log=t=>{logs.push(t);if(logs.length>40)logs.shift()},scene=(k,o)=>fx.play(k,o);
 function card(n,interactive=false){const el=e(interactive?'button':'div','sn-card sn-tone-'+bulls(n));el.dataset.card=n;el.setAttribute('data-skin','card');el.setAttribute('aria-label',`${n}번, 벌점 ${bulls(n)}`);if(arts[n-1]){el.classList.add('sn-art');const im=e('img');im.src=arts[n-1];im.alt='';el.append(im)}else{el.append(e('span','sn-corner',n),e('strong','sn-num',n),e('span','sn-bulls','◆'.repeat(bulls(n))))}return el}
 function backCard(){const el=e('div','sn-card sn-back','6');if(back){el.textContent='';const im=e('img');im.src=back;im.alt='카드 뒷면';el.append(im)}return el}
 const header=e('header','sn-header'),seats=e('section','sn-seats'),reveal=e('section','sn-reveal'),board=e('section','sn-board'),status=e('div','sn-status'),hand=e('section','sn-hand'),actions=e('div','sn-actions'),logbox=e('details','sn-log');logbox.open=false;root.append(header,seats,reveal,board,status,hand,actions,logbox);
 function say(i,key,fallback){if(i===me)return;const t=ctx.say?.(i,key)||fallback;if(!t)return;speech[i]=t;log(`${name(i)}: ${t}`);const id=setTimeout(()=>{timer.delete(id);if(!dead&&speech[i]===t){delete speech[i];const b=q(`.sn-seat[data-seat="${i}"] .sn-speech`);if(b)b.remove()}},ctx.readMs?.(t)||3500);timer.add(id)}
 function draw(){material();const deck=e('div','sn-deck');deck.append(backCard(),e('small','',`104장 덱`));header.replaceChildren(e('strong','',`ROUND ${s.round}`),e('span','',`턴 ${s.trick}/10 · 66점 종료`),deck);
 seats.replaceChildren(...ctx.players.map((p,i)=>{const n=e('div','sn-seat'+(i===me?' sn-me':'')+(s.phase==='resolve'&&s.queue[0]?.seat===i?' sn-active':''));n.dataset.seat=i;n.setAttribute('data-skin','panel');const av=ctx.avatar?.(i,32);if(av)n.append(av);const txt=e('div','sn-seattext');txt.append(e('b','',name(i)),e('small','',`손패 ${s.hands[i].length} · 회수 ${s.piles[i].length}장 · +${penalty(s.piles[i])}`));const pile=e('span','sn-pile','▤');pile.title='이번 라운드 가져온 카드';const score=e('strong','sn-score',`${s.scores[i]+(s.phase==='round'||s.phase==='over'?0:penalty(s.piles[i]))}`);n.append(txt,pile,score);if(speech[i])n.append(e('div','sn-speech',speech[i]));return n}));
 reveal.replaceChildren();if(s.phase==='choose'){for(let i=0;i<s.n;i++){const box=e('div','sn-revealitem');box.dataset.seat=i;box.append(s.chosen[i]!=null?backCard():e('div','sn-wait','···'),e('small','',name(i)));reveal.append(box)}}else{for(const a of s.chosen.map((card,seat)=>({card,seat})).sort((a,b)=>a.card-b.card)){const box=e('div','sn-revealitem');box.dataset.seat=a.seat;if(!s.queue.some(x=>x.seat===a.seat))box.classList.add('sn-done');box.append(card(a.card),e('small','',name(a.seat)));reveal.append(box)}}
 board.replaceChildren(...s.rows.map((r,i)=>{const row=e('div','sn-row'+(r.length===5?' sn-full':''));row.dataset.row=i;const info=e('div','sn-rowinfo');info.append(e('b','',`${i+1}열`),e('small','',`+${penalty(r)}`));row.append(info);const cs=e('div','sn-cards');r.forEach(n=>cs.append(card(n)));for(let j=r.length;j<5;j++)cs.append(e('div','sn-empty',j+1));row.append(cs);const take=e('button','sn-rowtake',`가져오기 +${penalty(r)}`);take.hidden=!(s.phase==='resolve'&&s.queue[0].seat===me&&target(s.rows,s.queue[0].card)<0&&!busy);take.onclick=()=>act({type:'place',row:i});row.append(take);return row}));
 hand.replaceChildren(...s.hands[me].map(n=>{const c=card(n,true);c.disabled=busy||s.phase!=='choose'||s.turn!==me;c.classList.toggle('sn-selected',n===selected);c.onclick=()=>{selected=n;draw()};return c}));material=fx.material([...hand.children],{kind:'glare'});
 const mine=s.phase==='choose'&&s.turn===me&&!busy,low=s.phase==='resolve'&&s.queue[0].seat===me&&target(s.rows,s.queue[0].card)<0;
 status.textContent=s.phase==='over'?'게임 종료':s.phase==='round'?'라운드 정산':low?'가져갈 줄을 선택해.':s.phase==='resolve'?`${name(s.queue[0].seat)} · ${s.queue[0].card}번 처리 중`:mine?'낼 카드 한 장을 선택해.':'카드 선택 중…';
 actions.replaceChildren();if(mine){const b=e('button','sn-confirm',selected==null?'카드 선택':`${selected}번 제출`);b.setAttribute('data-skin','button');b.disabled=selected==null;b.onclick=()=>act({type:'choose',card:selected});actions.append(b)}else if(s.phase==='round'){const b=e('button','sn-confirm','다음 라운드');b.disabled=busy;b.onclick=()=>act({type:'next'});actions.append(b)}
 const summary=e('summary','','진행 기록 · 규칙');const rule=e('p','','카드를 비공개로 고른 뒤 작은 수부터 놓는다. 자신보다 작은 끝 카드 중 가장 가까운 줄에 놓는다. 여섯 번째 또는 모든 끝 카드보다 작으면 줄을 가져온다. 66점 이상이 나오면 라운드 종료 후 최저 벌점이 승리.');logbox.replaceChildren(summary,rule,...logs.slice(-16).reverse().map(t=>e('div','sn-logline',t)));
 }
 function act(m){if(dead||busy||finished||!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))return;busy=true;const phase=s.phase,seat=currentSeat(s),was=phase==='resolve'?s.queue[0].card:null,from=phase==='resolve'?fx.rect(q(`.sn-revealitem[data-seat="${seat}"] .sn-card`)):phase==='choose'?fx.rect(seat===me?q(`.sn-hand [data-card="${m.card}"]`):q(`.sn-seat[data-seat="${seat}"]`)):null;const captured=phase==='resolve'&&(target(s.rows,was)<0||s.rows[m.row].length===5)?s.rows[m.row].map(n=>({from:fx.rect(q(`.sn-row[data-row="${m.row}"] [data-card="${n}"]`)),node:card(n)})):[];const ghost=phase==='resolve'?card(was):phase==='choose'?backCard():null;self.applyMove(s,m,ctx.rng);selected=null;
 if(m.type==='place'){const l=s.last;log(`${name(seat)} · ${was} → ${l.row+1}열${l.taken.length?` · ${l.low?'낮은 카드':'여섯 번째'} / 벌점 +${l.points}`:''}`);if(l.taken.length)say(seat,'bad',l.low?'이 줄로 정리하지.':'하필 여섯 번째라니.')}
 if(m.type==='next')log(`라운드 ${s.round} 시작`);draw();
 let animation=Promise.resolve();if(m.type==='choose'){if(s.phase==='resolve'){log('모든 카드 공개');draw();animation=scene('reveal',{els:[...reveal.querySelectorAll('.sn-card')]})}else animation=scene('play',{from,to:q(`.sn-revealitem[data-seat="${seat}"] .sn-card`),node:ghost,power:1})}
 if(m.type==='place'){const l=s.last;const dest=q(`.sn-row[data-row="${l.row}"] [data-card="${was}"]`);animation=scene('play',{from,to:dest,node:ghost,power:1});if(l.taken.length)animation=Promise.resolve(animation).then(()=>!dead&&scene('discard',{from:captured[0]?.from,node:captured[0]?.node,to:q(`.sn-seat[data-seat="${seat}"] .sn-score`)})).then(()=>!dead&&scene('loss',{el:q(`.sn-seat[data-seat="${seat}"] .sn-score`),amount:`벌점 +${l.points}`,power:l.points>=10?3:1}));}
 if(m.type==='next')animation=scene('deal',{from:q('.sn-deck .sn-card'),els:[...board.querySelectorAll('.sn-card'),...hand.children],flip:true});
 Promise.resolve(animation).catch(()=>{}).then(()=>{if(dead)return;later(()=>{busy=false;draw();if(s.phase==='round'){scene('roundEnd',{text:`ROUND ${s.round} 정산`});return}if(s.phase==='over'){finish();return}loop()},m.type==='place'?350:180)});
 }
 function finish(){if(finished)return;finished=true;const r=self.result(s),won=r.ranking.find(x=>x.seat===me)?.rank===1;scene('roundEnd',{text:`ROUND ${s.round} 정산`});later(()=>{scene(won?'win':'lose',{el:q(`.sn-seat[data-seat="${me}"]`)});later(()=>ctx.finish(r),1300)},700)}
 function loop(){if(dead||busy||finished)return;if(s.phase==='round')return;if(s.phase==='over'){finish();return}const seat=currentSeat(s);if(s.phase==='choose'&&seat===me){scene('turnStart',{mine:true,el:hand});return}if(s.phase==='resolve'&&seat===me&&legalMoves(s).length>1){scene('alert',{el:board,text:'가져갈 줄 선택'});return}later(()=>{if(dead||busy)return;const p=ctx.players[seat];const ch=self.botChoose(s,p.traits,ctx.rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});act(ch.move)},s.phase==='choose'?260:300)}
 draw();Promise.resolve(scene('deal',{from:q('.sn-deck .sn-card'),els:[...board.querySelectorAll('.sn-card'),...hand.children],flip:true})).catch(()=>{}).then(()=>{if(!dead){busy=false;draw();loop()}});return {destroy(){dead=true;timer.forEach(clearTimeout);material();root.querySelectorAll('.fx-layer').forEach(x=>x.remove());container.replaceChildren()}}
}
const CSS=".g-six-nimmt{box-sizing:border-box;color:#f7ead1;font-family:var(--fk);background:radial-gradient(ellipse at top,var(--sn-table),var(--sn-table2));background-size:cover;background-position:center;border-radius:14px;padding:clamp(8px,1.4vw,24px);min-height:calc(100dvh - 36px);display:flex;flex-direction:column;gap:10px;align-items:stretch}.g-six-nimmt *{box-sizing:border-box}.g-six-nimmt .sn-header{display:flex;align-items:center;justify-content:space-between;font-size:12px;padding:4px 0 4px 38px;color:#e6c68e}.g-six-nimmt .sn-deck{display:flex;align-items:center;gap:5px}.g-six-nimmt .sn-deck .sn-card{width:26px;height:36px;font-size:14px}.g-six-nimmt .sn-header strong{font:700 20px var(--fd);color:var(--sn-accent)}.g-six-nimmt .sn-seats{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:6px}.g-six-nimmt .sn-seat{position:relative;display:flex;gap:6px;align-items:center;padding:7px;border:1px solid #ffffff25;background:#081a17aa;border-radius:9px;min-width:0}.g-six-nimmt .sn-seat.sn-me,.g-six-nimmt .sn-seat.sn-active{border-color:var(--sn-accent)}.g-six-nimmt .sn-seattext{display:flex;flex-direction:column;min-width:0;flex:1}.g-six-nimmt .sn-seattext b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.g-six-nimmt small{font-size:10px;color:#dfd0b4}.g-six-nimmt .sn-pile{font-size:10px;color:#e7c68e;white-space:nowrap}.g-six-nimmt .sn-score{font:700 23px var(--fd);color:#f4b66e}.g-six-nimmt .sn-speech{position:absolute;top:100%;left:0;z-index:6;background:#f7e5b7;color:#30271a;padding:6px;border-radius:7px;font-size:12px;max-width:160px;box-shadow:0 3px 12px #0007}.g-six-nimmt .sn-reveal{display:flex;justify-content:center;gap:8px;overflow-x:auto;padding:4px 0;min-height:78px}.g-six-nimmt .sn-revealitem{display:flex;flex-direction:column;align-items:center;flex:0 0 43px;gap:2px;min-width:0}.g-six-nimmt .sn-revealitem small{white-space:nowrap;max-width:54px;overflow:hidden;text-overflow:ellipsis}.g-six-nimmt .sn-revealitem .sn-card,.g-six-nimmt .sn-wait{width:42px;aspect-ratio:5/7}.g-six-nimmt .sn-wait{display:grid;place-items:center;border:1px dashed #b7c4ab55;border-radius:6px}.g-six-nimmt .sn-done{opacity:.45}.g-six-nimmt .sn-board{display:grid;gap:clamp(4px,1vh,12px);width:min(100%,850px);margin:auto;flex:1;align-content:center}.g-six-nimmt .sn-row{position:relative;display:flex;align-items:center;gap:8px;padding:5px 8px;border:1px solid #d8c69a35;background:#071e194f;border-radius:10px}.g-six-nimmt .sn-row.sn-full{border-color:#e99854;background:#77412b55}.g-six-nimmt .sn-rowinfo{display:flex;flex-direction:column;align-items:center;flex:0 0 34px}.g-six-nimmt .sn-rowinfo b{font:700 16px var(--fd)}.g-six-nimmt .sn-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,1vw,12px);flex:1;max-width:650px}.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{position:relative;aspect-ratio:5/7;width:100%;min-width:0;max-height:clamp(52px,12vh,145px);border-radius:7px}.g-six-nimmt .sn-card{display:flex;flex-direction:column;justify-content:center;align-items:center;background:linear-gradient(145deg,#fff8e1,#e7d4a7);border:2px solid #a99a76;color:#242c31;box-shadow:0 3px 6px #0006;overflow:hidden;padding:2px;container-type:inline-size;line-height:1}.g-six-nimmt .sn-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.g-six-nimmt .sn-num{font:900 clamp(14px,42cqw,48px) var(--fd)}.g-six-nimmt .sn-corner{position:absolute;left:4px;top:4px;font:700 clamp(8px,18cqw,15px) var(--fd)}.g-six-nimmt .sn-bulls{color:#86452c;font-size:clamp(6px,10cqw,12px);letter-spacing:-1px;margin-top:5px}.g-six-nimmt .sn-tone-2{background:#d4eaf0;border-color:#70a5b0}.g-six-nimmt .sn-tone-3{background:#e6efd0;border-color:#87a65f}.g-six-nimmt .sn-tone-5{background:#f5d0c3;border-color:#cb7253}.g-six-nimmt .sn-tone-7{background:#f5cd75;border-color:#e58a37}.g-six-nimmt .sn-back{background:repeating-linear-gradient(45deg,#802c2b,#802c2b 5px,#542c35 5px,#542c35 10px);color:#fff1ca;font:900 22px var(--fd)}.g-six-nimmt .sn-empty{display:grid;place-items:center;border:1px dashed #ddd0a73b;color:#e8dbb944;font:700 20px var(--fd)}.g-six-nimmt button{font-family:var(--fk);cursor:pointer}.g-six-nimmt button:disabled{cursor:default}.g-six-nimmt .sn-rowtake,.g-six-nimmt .sn-confirm{min-height:44px;border:1px solid #f2cb78;background:#f4c877;color:#322315;font-weight:800;border-radius:8px;padding:7px 12px}.g-six-nimmt .sn-rowtake{position:absolute;right:8px;z-index:2}.g-six-nimmt .sn-rowtake[hidden]{display:none}.g-six-nimmt .sn-status{text-align:center;font-weight:700;font-size:14px;min-height:20px;color:var(--sn-accent)}.g-six-nimmt .sn-hand{display:flex;justify-content:center;gap:clamp(3px,.7vw,10px);overflow-x:auto;padding:6px 2px;min-height:50px}.g-six-nimmt .sn-hand .sn-card{flex:0 0 clamp(48px,7vw,100px);width:clamp(48px,7vw,100px);min-height:44px}.g-six-nimmt .sn-hand .sn-selected{border-color:#fff5a7;outline:3px solid var(--sn-accent);box-shadow:0 0 12px #ffca64}.g-six-nimmt .sn-actions{display:flex;justify-content:center}.g-six-nimmt .sn-confirm{min-width:160px}.g-six-nimmt .sn-confirm:disabled{opacity:.45}.g-six-nimmt .sn-log{font-size:12px;background:#122b24aa;padding:6px 9px;border-radius:8px;color:#e4d5b9}.g-six-nimmt .sn-logline{padding:2px 0}.g-six-nimmt .sn-log summary{cursor:pointer}.g-six-nimmt .sn-art{background:#f7ead1}.g-six-nimmt .sn-reveal:has(.sn-revealitem:nth-child(7)),.g-six-nimmt .sn-hand:has(.sn-card:nth-child(8)){justify-content:safe center}@media(max-width:600px){.g-six-nimmt{gap:6px;min-height:calc(100dvh - 24px);padding:8px}.g-six-nimmt .sn-seats{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.g-six-nimmt .sn-seat{padding:4px;gap:3px}.g-six-nimmt .sn-seat img{max-width:24px}.g-six-nimmt .sn-seattext b{font-size:10px}.g-six-nimmt .sn-seattext small{font-size:9px}.g-six-nimmt .sn-pile{display:none}.g-six-nimmt .sn-score{font-size:17px}.g-six-nimmt .sn-row{padding:4px;gap:4px}.g-six-nimmt .sn-rowinfo{flex-basis:25px}.g-six-nimmt .sn-cards{gap:4px}.g-six-nimmt .sn-card,.g-six-nimmt .sn-empty{max-height:76px}.g-six-nimmt .sn-hand{justify-content:safe center}.g-six-nimmt .sn-hand .sn-card{flex-basis:48px;width:48px}.g-six-nimmt .sn-reveal{justify-content:safe center}.g-six-nimmt .sn-deck small{display:none}}";
export default {meta:{"id":"six-nimmt","name":"젝스님트","version":"0.2.0","players":{"min":2,"max":10},"minutes":45,"campaign":null},newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount};
