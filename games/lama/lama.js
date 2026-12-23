import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
const meta={id:'lama',name:'라마',version:'0.4.1',compatVersion:1,net:{guests:1},autosave:{schema:1},players:{min:2,max:6},minutes:20,campaign:null};
const vals=[1,2,3,4,5,6,7], label=v=>v===7?'라마':String(v), weight=v=>v===7?10:v;
const penalty=h=>[...new Set(h)].reduce((a,v)=>a+weight(v),0), refund=p=>p>=10?10:p>0?1:0;
const next=v=>v%7+1, fits=(v,t)=>v===t||v===next(t);
const live=s=>s.out.filter(v=>!v).length, top=s=>s.discard.at(-1);
function round(s,first,rng){let d=rng.shuffle(vals.flatMap(v=>Array(8).fill(v)));s.hands=Array.from({length:s.n},()=>d.splice(0,6));s.discard=[d.pop()];s.deck=d;s.out=Array(s.n).fill(false);s.turn=first;s.lastPlay=first;s.round++;s.phase='play';s.settlement=null;s.last={type:'deal',seat:first};}
function newGame({players,options={},rng}){const n=players.length;if(n<2||n>6)throw Error('인원 범위');let s={n,round:0,points:Array(n).fill(0),humanSeat:players.findIndex(p=>p.human),phase:'play'};round(s,Number.isInteger(options.firstSeat)&&options.firstSeat>=0&&options.firstSeat<n?options.firstSeat:rng.int(n),rng);return s;}
function legalMoves(s){if(s.phase==='end')return [];if(s.phase==='round')return [{type:'next'}];let m=[...new Set(s.hands[s.turn])].filter(v=>fits(v,top(s))).sort((a,b)=>a-b).map(v=>({type:'play',v}));if(live(s)>1&&s.deck.length)m.push({type:'draw'});m.push({type:'quit'});return m;}
function settle(s,winner){let before=s.points.slice();let delta=s.hands.map((h,i)=>i===winner?(0-refund(before[i])):penalty(h));s.points=s.points.map((p,i)=>p+delta[i]);s.settlement={before,delta,winner,hands:s.hands.map(h=>h.slice())};s.turn=s.lastPlay;s.phase=Math.max(...s.points)>=40?'end':'round';}
function applyMove(s,m,rng){if(!legalMoves(s).some(x=>x.type===m.type&&x.v===m.v))throw Error('불법 행동');if(m.type==='next'){round(s,s.turn,rng);return;}const i=s.turn;s.last={...m,seat:i};if(m.type==='play'){s.hands[i].splice(s.hands[i].indexOf(m.v),1);s.discard.push(m.v);s.lastPlay=i;if(!s.hands[i].length){settle(s,i);return;}}else if(m.type==='draw'){s.hands[i].push(s.deck.pop());}else{s.out[i]=true;if(live(s)===0){settle(s,-1);return;}}do{s.turn=(s.turn+1)%s.n;}while(s.out[s.turn]);}
function result(s){let sorted=s.points.slice().sort((a,b)=>a-b);return {ranking:s.points.map((score,seat)=>({seat,score,rank:sorted.indexOf(score)+1})).sort((a,b)=>a.rank-b.rank),summary:`${s.round}라운드 · 최저 벌점 ${sorted[0]}점`,detail:{rounds:s.round,points:s.points.slice()}};}
// Public observations only. Hidden hands are reconstructed independently for each trial.
function observation(s,i){return {i,n:s.n,hand:s.hands[i].slice(),sizes:s.hands.map(h=>h.length),out:s.out.slice(),points:s.points.slice(),discard:s.discard.slice(),deckCount:s.deck.length};}
function remain(o){let c=Array(8).fill(8);for(const v of o.hand)c[v]--;for(const v of o.discard)c[v]--;return vals.flatMap(v=>Array(Math.max(0,c[v])).fill(v));}
function sample(o,rng){let pool=rng.shuffle(remain(o)),hands=o.sizes.map((n,j)=>j===o.i?o.hand.slice():pool.splice(0,n));return {n:o.n,points:o.points.slice(),hands,out:o.out.slice(),deck:pool,discard:o.discard.slice(),turn:o.i,lastPlay:o.i,round:1,phase:'play'};}
const cloneTrial=a=>({...a,points:a.points.slice(),hands:a.hands.map(h=>h.slice()),out:a.out.slice(),deck:a.deck.slice(),discard:a.discard.slice()});
function routeValue(h,t){ // maximum chain playable alone, including duplicate cards
 let c=Array(8).fill(0);for(const v of h)c[v]++;let count=c[t];for(let k=1;k<7;k++){let v=(t+k-1)%7+1;if(!c[v])break;count+=c[v];}return count;
}
function pressure(o){let a=o.sizes.filter((_,j)=>j!==o.i&&!o.out[j]);return {active:a.length,short:a.filter(n=>n<=1).length,near:a.filter(n=>n===2).length};}
function projected(o){return o.points.map((p,j)=>j===o.i?p+penalty(o.hand):p);}
function quick(s,i,traits){let h=s.hands[i],t=top(s),ms=legalMoves(s),ps=ms.filter(m=>m.type==='play');if(s.phase!=='play')return ms[0];
 if(ps.length){return ps.sort((a,b)=>{const score=m=>{let rest=h.slice();rest.splice(rest.indexOf(m.v),1);return (h.length===1?100:0)+.8*(penalty(h)-penalty(rest))+2.1*routeValue(rest,m.v)+(m.v===t?.75:0);};return score(b)-score(a);})[0];}
 if(!ms.some(m=>m.type==='draw'))return {type:'quit'};
 const o=observation(s,i),r=remain(o),p=penalty(h),risk=traits.risk??5,{active,short,near}=pressure(o),best=Math.min(...o.points.filter((_,j)=>j!==i));
 let quitTotal=o.points[i]+p,behind=quitTotal-best,refundValue=refund(o.points[i]);
 let duplicate=0,bridge=0,cost=0;for(const v of r){if(h.includes(v))duplicate++;else cost+=weight(v);if(fits(v,t)&&h.some(x=>fits(x,v)))bridge++;}
 let den=Math.max(1,r.length);duplicate/=den;bridge/=den;cost/=den;
 let urgency=Math.max(0,behind)*.045+(quitTotal>=40&&behind>0?1.2:0);
 let gain=.24*p+.13*refundValue+1.9*duplicate+3.0*bridge+urgency+.30*(risk-5)-.14*((traits.patience??5)-5);
 let hazard=cost*.65+1.1+short*1.65+near*.35+(active===1?.55:0)+Math.max(0,best-quitTotal)*.08;
 return gain>hazard?{type:'draw'}:{type:'quit'};
}
function utility(s,i){const p=s.points[i],best=Math.min(...s.points),ties=s.points.filter(x=>x===best).length;
 if(s.phase==='end')return p===best?100/ties:0;
 // Approximate future win probability. As the table approaches 40, a lead becomes harder to overturn.
 const horizon=Math.max(5,11+(40-Math.max(...s.points))*.30),w=s.points.map(x=>Math.exp(-(x-best)/horizon));
 return 100*w[i]/w.reduce((a,b)=>a+b,0);
}
function botChoose(s,traits={},rng,{seat=s.turn}={}){const ms=legalMoves(s);if(ms.length===1)return {move:ms[0],reason:'forced'};if(s.phase!=='play')return {move:ms[0],reason:'next'};
 const o=observation(s,seat),h=o.hand,ps=ms.filter(m=>m.type==='play'),skill=Math.max(1,Math.min(10,Math.round(traits.skill??5))),risk=traits.risk??5,ag=traits.aggression??5,pat=traits.patience??5;
 if(traits.random||skill===1)return {move:rng.pick(ms),reason:'random'};
 if(skill<=5){
  const p=penalty(h),pressureNow=pressure(o),draw=ms.find(m=>m.type==='draw');
  if(ps.length){const a=ps.map(m=>{let rest=h.slice();rest.splice(rest.indexOf(m.v),1);return {m,v:penalty(h)-penalty(rest)+(skill>=4?routeValue(rest,m.v)*.8:0)+(rng.next()-.5)*(6-skill)};}).sort((a,b)=>b.v-a.v);return {move:a[0].m,reason:h.length===1?'clear':'shed'};}
  if(!draw)return {move:{type:'quit'},reason:'bank'};
  const margin=p*.22+(risk-5)*.5+(ag-5)*.12+(pat-5)*.16-pressureNow.short*(skill>=4?2:1)-pressureNow.near*.4+(rng.next()-.5)*2.5;
  return margin>2.8?{move:draw,reason:'chase'}:{move:{type:'quit'},reason:'bank'};
 }
 // Solo play: save the same-valued card before advancing. No hidden information is needed.
 if(live(s)===1&&ps.length)return {move:ps.find(m=>m.v===top(s))||ps[0],reason:'solo'};
 const quitTotal=o.points[seat]+penalty(h),otherMin=Math.min(...o.points.filter((_,j)=>j!==seat));
 const assuredLoss=quitTotal>=40&&quitTotal>otherMin+31; // conservative bound, not a peek
 const urgent=quitTotal>=40&&quitTotal>otherMin;
 if(h.length===1&&ps.length){ // finishing is normally best; evaluate only when finishing might end a losing game
   const finalOwn=o.points[seat]-refund(o.points[seat]);if(finalOwn<=otherMin||Math.max(...o.points)+31<40)return {move:ps[0],reason:'clear'};
 }
 const candidates=ps.length&&!urgent?ms.filter(m=>m.type!=='draw'):ms, sums=candidates.map(()=>0),sq=candidates.map(()=>0),win=candidates.map(()=>0),terminalLoss=candidates.map(()=>0),clear=candidates.map(()=>0);
 const samples=8+skill*2+(urgent?8:0)+(ps.length>1?4:0);
 for(let k=0;k<samples;k++){let base=sample(o,rng);for(let j=0;j<candidates.length;j++){let a=cloneTrial(base);applyMove(a,candidates[j],rng);let guard=0;
 while(a.phase==='play'&&guard++<110){let t=a.turn;applyMove(a,quick(a,t,t===seat?traits:{risk:5,patience:5}),rng);}
 if(a.phase==='play')throw Error('rollout bound');let u=utility(a,seat);sums[j]+=u;sq[j]+=u*u;win[j]+=a.phase==='end'&&u>0?1:0;terminalLoss[j]+=a.phase==='end'&&u===0?1:0;clear[j]+=a.settlement.winner===seat?1:0;}}
 let best=-Infinity,idx=0;for(let j=0;j<candidates.length;j++){let m=candidates[j],mean=sums[j]/samples,sd=Math.sqrt(Math.max(0,sq[j]/samples-mean*mean));let v=mean+(risk-5)*.016*sd;
 // Character preference is small relative to the game objective; skill changes search precision.
 if(m.type==='draw'){v+=(risk-5)*.22+(ag-5)*.09-(pat-5)*.10-(ps.length?2.4:0);}
 if(m.type==='play')v+=1.8;
 if(m.type==='quit'&&urgent&&terminalLoss[j]<samples)v-=1.0;
 if(m.type==='quit'&&assuredLoss&&candidates.some((x,k)=>x.type!=='quit'&&terminalLoss[k]<samples))v-=100;
 if(terminalLoss[j]===samples&&candidates.some((_,k)=>terminalLoss[k]<samples))v-=100;
 if(terminalLoss[j]===samples){if(m.type==='play')v+=.8;if(m.type==='draw')v-=1.2;}
 v+=(rng.next()-.5)*(10-skill)*.15;
 if(v>best){best=v;idx=j;}}
 let m=candidates[idx],reason=m.type==='draw'?(urgent?'comeback':o.points[seat]>=10&&clear[idx]/samples>=.15?'refund':'chase'):m.type==='quit'?'bank':h.length===1?'clear':'shed';
 return {move:m,reason};}
const UI_CHIPS="\n/* UI-UPGRADE phase 1: family tabletop and penalty chips */\n.g-lama{font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif));border-radius:4px;--lm-paper:#f3e7c7}\n.g-lama .lm-header{border-bottom:3px double #dac08a;padding-bottom:7px}\n.g-lama .lm-brand{font-family:var(--ufd,var(--fd,system-ui));letter-spacing:.025em;color:#ffe29b;text-shadow:0 3px #172c20}\n.g-lama .lm-tag{letter-spacing:.14em;font-weight:750;color:#e5d7ad}\n.g-lama .lm-seat,.g-lama .lm-me{background:linear-gradient(145deg,#365747ed,#1d382df5);border:1px solid #9aaa82;border-top:3px solid #c4b17c;border-radius:5px;box-shadow:0 4px 0 #152d24,0 5px 10px #0005}\n.g-lama .lm-seat.active{border-color:#ffe08c;box-shadow:0 0 0 1px #ffe08c,0 4px 0 #11271e}\n.g-lama .lm-avatar{border-radius:4px;border:1px solid #d6c696}\n.g-lama .lm-score{font-family:var(--ufd,var(--fd,system-ui));color:#ffe4a3;font-variant-numeric:tabular-nums}\n.g-lama .lm-table{border-radius:7px;border:1px solid #c3b080;background:radial-gradient(ellipse at 50% 45%,#53775477,#1d392aab 90%);box-shadow:inset 0 0 0 3px #203a2b,0 4px 0 #122b21}\n.g-lama .lm-pile>span{border-top:1px solid #d7c79b88;padding:4px 5px;text-align:center;color:#eee2bf;font-weight:750}\n.g-lama .lm-status{border-left:4px solid #e4c277;border-top:1px solid #b5ae80;border-bottom:1px solid #b5ae80;background:#142d23;color:#ffebbd;padding:5px 14px;max-width:100%;font-weight:850}\n.g-lama .lm-mybar{border-bottom:1px solid #b9bf9488;padding-bottom:5px;flex-wrap:wrap}\n.g-lama .lm-chip{box-shadow:0 2px 0 #8c8061,0 4px 3px #0006}\n.g-lama .lm-btn{background:linear-gradient(#fff0ca,#d1bb83);color:#273c2c;border-radius:4px;border:1px solid #f5e3b2;border-bottom:4px solid #88713e;box-shadow:0 2px 3px #0005;font-weight:850}\n.g-lama .lm-btn.quit{background:linear-gradient(#cf8066,#98503f);border-color:#f1b39e;border-bottom-color:#62372e;color:#fff2d9}\n.g-lama .lm-btn:disabled{opacity:.44;box-shadow:none}\n.g-lama .lm-btn:focus-visible,.g-lama .lm-card:focus-visible{outline:3px solid #fff0ae;outline-offset:2px}\n.g-lama .lm-log{border:1px solid #869b7c;border-left:4px solid #c0ab78;border-radius:3px;background:#142e24ed}\n.g-lama .lm-settle{border:2px solid #bfa76e;border-radius:5px;box-shadow:0 4px 0 #4d4027}\n@media(min-width:900px){.g-lama{border-radius:4px}.g-lama .lm-seat,.g-lama .lm-me,.g-lama .lm-table,.g-lama .lm-log{border-radius:5px}.g-lama .lm-content{grid-template-columns:minmax(0,1fr) minmax(200px,21%)}.g-lama .lm-seat .lm-mini{overflow:hidden}.g-lama .lm-table{min-height:min(220px,28dvh)}}\n@media(max-width:899px){.g-lama .lm-content{display:flex;flex-direction:column;gap:8px;min-width:0}.g-lama .lm-header{order:0}.g-lama .lm-table{order:1}.g-lama .lm-me,.g-lama .lm-settle{order:2}.g-lama .lm-seats{order:3}.g-lama .lm-log{order:4}.g-lama .lm-rules{order:5}.g-lama .lm-hand .lm-card{width:clamp(54px,16vw,100px)}.g-lama .lm-pile .lm-card,.g-lama .lm-pile .lm-back{width:clamp(82px,23vw,145px)}.g-lama .lm-seats{grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}.g-lama .lm-seat{min-height:98px}}\n";
const CSS=`
.g-lama{--lm-ink:#f9f2dd;position:relative;isolation:isolate;box-sizing:border-box;color:var(--lm-ink);background:radial-gradient(ellipse at 50% 42%,var(--felt,#285f50),var(--felt2,#13372f) 85%);border-radius:18px;padding:clamp(10px,2vw,26px);font-family:var(--fk,system-ui,sans-serif);min-height: min(820px,calc(100dvh - 70px));display:flex;flex-direction:column;gap:12px;overflow:hidden}.g-lama *{box-sizing:border-box}.g-lama button{font:inherit;cursor:pointer;touch-action:manipulation}.g-lama button:disabled{cursor:default}.g-lama .lm-header{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;letter-spacing:.04em}.g-lama .lm-brand{font:900 clamp(25px,4vw,42px)/1 var(--fd,system-ui);letter-spacing:-.045em;color:#ffde94}.g-lama .lm-tag{font-size:10px;color:#dbd9b9}.g-lama .lm-seats{display:grid;grid-template-columns:repeat(var(--num),minmax(0,1fr));gap:8px}.g-lama .lm-seat{position:relative;min-width:0;padding:9px;border:1px solid #ffffff24;background:#102f29a8;border-radius:12px;min-height:112px;display:grid;gap:5px;align-content:start}.g-lama .lm-seat.active{border-color:#ffe192;box-shadow:0 0 0 2px #ffe19225}.g-lama .lm-seat.out{opacity:.65}.g-lama .lm-ident{display:flex;align-items:center;gap:7px;min-width:0}.g-lama .lm-avatar{width:34px;height:34px;flex:none;display:grid;place-items:center;border-radius:50%;font-weight:bold;background:#967b65;color:white;overflow:hidden}.g-lama .lm-avatar img{width:100%;height:100%;object-fit:cover}.g-lama .lm-name{font-size:12px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.g-lama .lm-score{font:900 22px/1 var(--fd,system-ui);display:flex;align-items:baseline;gap:4px}.g-lama .lm-score small{font-size:10px;font-weight:400}.g-lama .lm-chips{display:flex;gap:5px;align-items:center;font-size:10px}.g-lama .lm-chip{width:18px;height:18px;border:2px dashed #aaa;background:#efead9;color:#333;border-radius:50%;display:inline-grid;place-items:center;font-weight:800;font-size:8px;box-shadow:0 2px 2px #0008}.g-lama .lm-chip.black{background:#27292c;border-color:#858585;color:#fff}.g-lama .lm-mini{display:flex;align-items:center;gap:0;min-height:21px;font-size:10px;color:#c9d8c7}.g-lama .lm-mini .lm-back{width:14px;height:20px;margin-right:-4px;border-width:1px;border-radius:3px}.g-lama .lm-mini span{margin-left:8px;white-space:nowrap}.g-lama .lm-speech{font-size:11px;line-height:1.4;color:#ffe3a6;min-height:29px;overflow-wrap:anywhere}.g-lama .lm-table{flex:1;min-height:215px;display:grid;align-content:center;justify-items:center;gap:11px;position:relative;border:1px solid #b8c49b35;border-radius:45%;background:radial-gradient(ellipse,#ffffff0a,transparent 75%);padding:18px 8px}.g-lama .lm-piles{display:flex;align-items:center;gap:clamp(25px,6vw,70px)}.g-lama .lm-pile{display:grid;justify-items:center;gap:9px;font-size:11px;color:#d1dece}.g-lama .lm-card,.g-lama .lm-back{position:relative;flex:none;aspect-ratio:5/7;border-radius:9px;border:3px solid #fff1d3;background:var(--c,#8263a0);box-shadow:0 3px 0 #0005,0 7px 10px #0004;overflow:hidden;color:#fff}.g-lama .lm-back{background:repeating-linear-gradient(135deg,#de846c 0 10px,#e7c17a 10px 20px,#75ab94 20px 30px,#7292b9 30px 40px,#a08cb6 40px 50px);display:grid;place-items:center}.g-lama .lm-back:after{content:'LAMA';background:#f5eedb;color:#314a40;border-radius:4px;font:900 13px var(--fd,system-ui);padding:5px;transform:rotate(-12deg)}.g-lama .lm-mini .lm-back:after{content:'';padding:0}.g-lama .lm-card{display:grid;place-items:center}.g-lama .lm-card:before{content:'';position:absolute;inset:5px;border:1px solid #fff8;border-radius:5px;pointer-events:none;background:radial-gradient(ellipse,#ffffff24,transparent 70%)}.g-lama .lm-card b{font:900 clamp(26px,6vw,74px)/1 var(--fd,system-ui);z-index:1;text-shadow:0 3px 0 #0003}.g-lama .lm-card[data-v='7'] b{font-size:clamp(23px,5vw,57px)}.g-lama .lm-corner{position:absolute;left:7px;top:5px;font:800 12px var(--fd,system-ui)}.g-lama .lm-corner:last-child{left:auto;top:auto;right:7px;bottom:5px;transform:rotate(180deg)}.g-lama .lm-pile .lm-card,.g-lama .lm-pile .lm-back{width:clamp(90px,14vw,155px)}.g-lama .lm-pile .lm-back{box-shadow:3px 4px 0 #e4d9b9,6px 8px 0 #918b77,0 12px 18px #0005}.g-lama .lm-pile .lm-back.empty{opacity:.3;box-shadow:none}.g-lama .lm-status{font-size:15px;font-weight:800;color:#ffe3a6;text-align:center;min-height:20px}.g-lama .lm-last{font-size:12px;text-align:center;min-height:18px;color:#d9e5d4}.g-lama .lm-me{display:grid;gap:9px;padding:12px;background:#102f2990;border:1px solid #ffffff2b;border-radius:13px}.g-lama .lm-mybar{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.g-lama .lm-hand{display:flex;justify-content:safe center;gap:7px;overflow-x:auto;padding:6px 4px 12px;min-height:92px}.g-lama .lm-hand .lm-card{width:clamp(49px,9vw,100px);padding:0}.g-lama .lm-hand .lm-card b{font-size:clamp(26px,4.5vw,53px)}.g-lama .lm-hand .lm-card:disabled{filter:saturate(.63) brightness(.77)}.g-lama .lm-hand .lm-card.ready{outline:2px solid #ffe59a;outline-offset:2px;transform:translateY(-3px)}.g-lama .lm-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.g-lama .lm-btn{min-height:46px;border:1px solid #c3d5a868;border-radius:9px;background:#e7e0bc;color:#233b2e;font-weight:800;padding:8px}.g-lama .lm-btn.quit{background:#a15d4c;color:#fff4e4;border-color:#dd9f8b}.g-lama .lm-btn:disabled{opacity:.42}.g-lama .lm-log{max-height:76px;overflow:auto;background:#142c26a0;padding:8px 10px;border-radius:8px;font-size:11px;line-height:1.55;color:#cbd9cc}.g-lama .lm-log div:first-child{color:#ffe6ad}.g-lama .lm-settle{padding:12px;background:#f5edda;color:#243e32;border-radius:12px;display:grid;gap:8px}.g-lama .lm-settle h3{margin:0;font-size:17px}.g-lama .lm-line{display:flex;align-items:center;gap:7px;font-size:12px;border-bottom:1px solid #c8c9b4;padding:6px 0}.g-lama .lm-line strong{margin-left:auto;white-space:nowrap}.g-lama .lm-line .lm-reveal{color:#6c6658;font-size:11px;overflow-wrap:anywhere}.g-lama .lm-rules{font-size:11px;color:#d4d9c5}.g-lama .lm-rules p{line-height:1.6;margin:5px 0}.g-lama .lm-rules summary{cursor:pointer}.g-lama .lm-card.hasart:before{display:none}.g-lama .lm-card.hasart{background-origin:border-box;background-clip:border-box;border-color:transparent}.g-lama .lm-card.hasart,.g-lama .lm-back.hasart{background-size:cover;background-position:center}.g-lama .lm-back.hasart:after{display:none}@media(max-width:600px){.g-lama{gap:8px;min-height:calc(100dvh - 92px);border-radius:12px;padding:9px}.g-lama .lm-seats{grid-template-columns:repeat(min(var(--num),3),minmax(0,1fr));gap:5px}.g-lama .lm-seat{min-height:93px;padding:6px;gap:3px}.g-lama .lm-avatar{width:24px;height:24px}.g-lama .lm-name{font-size:10px}.g-lama .lm-score{font-size:18px}.g-lama .lm-speech{font-size:10px;min-height:25px}.g-lama .lm-table{min-height:184px;gap:8px;padding:9px 5px}.g-lama .lm-pile .lm-card,.g-lama .lm-pile .lm-back{width:83px}.g-lama .lm-pile .lm-card b{font-size:47px}.g-lama .lm-me{padding:8px;gap:6px}.g-lama .lm-hand{gap:5px;padding-bottom:9px}.g-lama .lm-hand .lm-card{width:49px;border-width:2px}.g-lama .lm-corner{font-size:9px;left:4px;top:3px}.g-lama .lm-corner:last-child{right:4px;bottom:3px}.g-lama .lm-log{max-height:55px}.g-lama .lm-status{font-size:13px}.g-lama .lm-last{font-size:11px}}
`;
const colors=['','#8253a1','#387eab','#41885c','#bd942e','#d68140','#bf5052','#397f78'];
// Local static transparent 64x64 PNG glyphs, 1–6 and L. No runtime corner text or font dependency.
const LAMA_CORNER_PNG=Object.freeze([
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAJpJREFUeNrdkTEKwkAQRd9KFgQbm2Br6TEWTyBC0uYoXsgziMewzAFS2Ag25ltk3WSnttopZuDN/zMDA+WEi7UOugKwiiCkVhR2emXA6wei5ZxaE3BrA6q9WV7LzDiSW9zBOLysBfr8zou6TKF+NHe8HwlUANw+m1wxDMaiuwFQMPAN0IQZbBcZgJ0k6fSvtdMbxtYonotcUHwBid4qHa+cFqoAAAAASUVORK5CYII=",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAO1JREFUeNrdkbGKAjEQhr8JEbeUg8V2fZNgZWmjrb6JPo/YXr+PcMVhbSkIcs2J4LljsUk2WbC50mkCH///T2YG3qekfUqH7gEwLXAgLtENNqqPeQJKVdXvxDIFmCSgAChcBFJ1bt+F6xozArAAdss6KKx/75/pd4f6cLLRr5gx4lZnoZdtv8thBZBgcYjqvFNoHduZTtb8ZOCjv7qV/mYWqThmwIJmjtJ3jYqpbxKAFMk4AIOw41DjEBEssxDhgVSvI9pjj08s4VxHy4wG6M4gFWYHizQiXtv0d2H6e/kHsADNsj1GVPi5/nizegIz80eB7D84CAAAAABJRU5ErkJggg==",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAQdJREFUeNrdkj1Ow0AQhT8vtmSlSsFPmzpXoHFJaQkc0YWb2AUHcQ8FR/AhIKQjPQi5IbIUx4/CgZ3sEbLF7urTG82+Nwuns6LxSHJ4AuBsBLfA5cbrkqWkO1N4IUlvADi/zwy4AUizfxDNANzUK2B4OFwcQFyx3trXJVKelMpNydD2tsQZtQMY6Jo/EAOwgLgyYNdcFzC0vvzzhXkQSyn9EDRYhiAKQZ0FILUKrarAPqtwHkmpV69IMnrrJcp3yLo9nzxy5NbV2+M8UsgiCzrSaWxbXklFIRPyN9STYAyS9t5cXwWpawMckh+f3gF8BB9mn5s8vu5h3ZpBaVigxv7C9znPnNz6BZsnUs0HXpGtAAAAAElFTkSuQmCC",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAALlJREFUeNrdkrEOwiAQhn9ITToakqYrj8LY0cHU0UfxdRycnX0T+whdNB1Mz4Fe4c6mi1uZyHc/H3AAbGcYnlSBbgBgGYRUi8kLvZAnCu3akUo4rjBoFEg7cML/OqXU6SUBgwQlOgHMgvMkpA6jlCbnBErgkQPj8dTOQ51L98kZgQV6ARoMVQCODIyPBzdZx4n4/lZ3exFQt5YoAODeAvb6Ps+J6VQfEa3VU65v+y+Yv9LYkkz02N74Am9GM/bpohVgAAAAAElFTkSuQmCC",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAOZJREFUeNrdkTFOw0AQRd+uWAlRpcBKSeg4ho/gInabW6SNixyII+QQBLlMTwo3IKQQfwpb2dlVREGZqUZff+b/mQ+3Uw6AUAF87AB/nRck6VxyjeHJ4LGd5by5JH0CcDdB720yAsDJjDzpLV1a5irg6jIFWh6t7ErSvjSMBfAyi4AD8Nvcx3MO3JvzO5rEuoaGDm9udjWFVKXf3oyAfWH7x0//AYS4dKy6IsjIuodwiWaMYbHGM/Q26/1mCjsGNyVnZA+xLSRJy8joW2D4icCpA75747dY6by0Po5fDUd7i17RjpurX3LDSm1nu5u1AAAAAElFTkSuQmCC",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAOJJREFUeNrdkjEKwkAQRV+WBMQqCGKbo2xpmSKp4030KPZaeAQPoZAyvSBphIAxY5FNmN3O1m0WHjt/5v9Z+J8TTXcBJwDjQBy+TETuHtiIFOiSLUOvQQS03ouM7hpo3kLNHF1iGVoPLOjQIMpoQs3S01gxkFi/iXxyBSqRyZxxmkBm9ejAwmsiMs86glfl3MSuboeeNGV4Xw6eF9q+IVNpd9dpJSaM/zcgIWh0hHY06MAT0jhMsHTmDEB/4LgMuiyPbjMGQJp5fBWyt9xkP6c+avQ11K3+hWuLnHWXB5z5u/MFFf1ZCOuIDJIAAAAASUVORK5CYII=",
 "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEUAAAAsKB8sKB//+ecmBCxmAAAABHRSTlMA////sy1AiAAAAElJREFUeNpjYBg+gJGBgYGBQdSB4fUBiAATdnXi//86MOBQMSowVAVYYAzRUIb/a/DF/v////9/obE7/oUxMDAw/Eeo+MAwLAEAvhAQAYYVoOQAAAAASUVORK5CYII="
]);
function lamaCornerImage(v){const img=document.createElement('img');img.className='lm-corner lm-corner-art';img.src=LAMA_CORNER_PNG[v-1];img.alt='';img.setAttribute('aria-hidden','true');img.draggable=false;return img;}

function viewFor(s,seat){
 const v=JSON.parse(JSON.stringify(s));v.humanSeat=seat;v.deck=Array(s.deck.length).fill(null);
 if(!s.settlement)v.hands=s.hands.map((h,i)=>i===seat?h.slice():Array(h.length).fill(null));
 return v;
}
function remoteMoveOK(s,seat,m){return !!m&&s.phase==='play'&&s.turn===seat&&m.seq===(s.seq||0)&&legalMoves(s).some(x=>x.type===m.type&&x.v===m.v);}
function mount(container,ctx){const rng=ctx.rng,net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[];
let s=guest?net.view:(!net&&ctx.resumeState)||newGame({players:ctx.players,options:ctx.options||{},rng}),H=guest?net.seat:s.humanSeat;
let dead=false,locked=false,finished=false,botTimer=null,paused=false,materialOff=()=>{},waiting=false,lost=!!(guest&&net.lost),lastRev=guest?net.rev:-1,endRes=null,queued=null,pumping=false;const inbox=[];const speech={},logs=[],timers=new Set();const later=(f,ms)=>{let t=setTimeout(()=>{timers.delete(t);if(!dead)f();},ms);timers.add(t);return t;};const delay=ms=>ctx.delay?ctx.delay(ms):ms;const e=(tag,cls,t)=>{let n=document.createElement(tag);n.className=cls||'';const role=({'lm-seat':'panel-player','lm-me':'panel-player','lm-table':'panel-standard','lm-log':'panel-log','lm-settle':'panel-standard','lm-score':'counter-score','lm-speech':'bubble-speech'})[(cls||'').split(' ')[0]];if(role)n.dataset.uiRole=role;if(t!=null)n.textContent=t;return n;};const root=e('div','g-lama');const style=e('style');style.textContent=CSS+EXTRA+PC_LAYOUT+UI_CHIPS+"\n/* CLASSIC stage 4: role-based framing, preserve artwork and card hit targets. */\n[data-ui-theme] .g-lama :is(.lm-seat,.lm-me,.lm-table,.lm-log,.lm-settle)[data-ui-role]:not(#_):not(#_){min-width:0;padding:6px;border-width:5px;isolation:auto}\n[data-ui-theme] .g-lama .lm-seat.active[data-ui-role]{outline:2px solid var(--uik-accent);outline-offset:-3px}\n[data-ui-theme] .g-lama .lm-avatar[data-ui-role]{display:grid;place-items:center;box-sizing:border-box;flex:none;position:relative;width:38px;height:38px;aspect-ratio:1;padding:4px;border-radius:50%;overflow:visible;background:transparent!important}\n[data-ui-theme] .g-lama .lm-avatar[data-ui-role]>:is(.av,img){width:100%!important;height:100%!important;min-width:0;min-height:0;object-fit:cover;border-radius:50%;overflow:hidden;box-shadow:none}\n[data-ui-theme][data-ui-assets~=\"avatar-active\"] .g-lama .lm-avatar[data-ui-role=\"avatar-active\"],[data-ui-theme][data-ui-assets~=\"avatar-inactive\"] .g-lama .lm-avatar[data-ui-role=\"avatar-inactive\"],[data-ui-theme][data-ui-assets~=\"avatar-frame\"] .g-lama .lm-avatar[data-ui-role=\"avatar-frame\"]{border-color:transparent;box-shadow:none}\n[data-ui-theme] .g-lama .lm-score[data-ui-role]:not(#_):not(#_){padding:2px 5px;border-width:3px;min-height:22px;line-height:1.1;white-space:nowrap;flex:none;font-family:var(--fd,system-ui)}\n[data-ui-theme] .g-lama .lm-speech[data-ui-role]:not(#_):not(#_){background:#ead9b6;color:#2a2016;padding:3px 5px;border-width:4px;min-width:0;overflow-wrap:anywhere}\n[data-ui-theme] .g-lama .lm-speech[data-ui-role]:empty{visibility:hidden}\n[data-ui-theme] .g-lama .lm-btn[data-ui-role]:not(#_):not(#_){padding:4px 7px;border-width:5px;min-height:44px}\n@media(max-width:760px){[data-ui-theme] .g-lama :is(.lm-seat,.lm-me,.lm-table,.lm-log,.lm-settle)[data-ui-role]:not(#_):not(#_){padding:3px;border-width:3px}[data-ui-theme] .g-lama .lm-avatar[data-ui-role]{width:28px;height:28px;padding:3px}[data-ui-theme] .g-lama .lm-score[data-ui-role]:not(#_):not(#_){min-height:19px;padding:1px 3px;border-width:2px}}\n\n[data-ui-theme] .g-lama .lm-header{min-width:0}\n[data-ui-theme] .g-lama .lm-hand .lm-card{flex-shrink:0}\n@media(min-width:900px){[data-ui-theme] .g-lama{--lm-hand-size:clamp(100px,min(13vw,16dvh),340px)}[data-ui-theme] .g-lama .lm-seat .lm-avatar[data-ui-role]{width:clamp(38px,4.7dvh,80px);height:clamp(38px,4.7dvh,80px)}}\n";style.textContent+=MOBILE_PORTRAIT_CSS+LAMA_PARTY_CSS+LAMA_FINISH_CSS;container.replaceChildren(style,root);const panel=e('div','lm-content');root.append(panel);root.style.setProperty('--felt',ctx.theme?.table||'#285f50');root.style.setProperty('--felt2',ctx.theme?.table2||'#13372f');root.style.setProperty('--num',Math.max(1,s.n-1));root.dataset.opponents=String(s.n-1);const fx=ctx.fx?ctx.fx.scope(root):new Proxy({}, {get:(_,k)=>k==='rect'?()=>null:k==='material'?()=>()=>{}:()=>Promise.resolve()});const q=x=>root.querySelector(x);const nm=i=>ctx.players[i]?.human?'나':ctx.players[i]?.name||`좌석 ${i+1}`;const artCache=new Map();const art=id=>{if(!artCache.has(id))artCache.set(id,ctx.art?.(id)?.[0]||'');return artCache.get(id);};function applyArt(n,id){let a=art(id);if(a){n.classList.add('hasart');n.style.backgroundImage=`url(${JSON.stringify(a)})`;}}const bg=art('table');if(bg)root.style.backgroundImage=`linear-gradient(#132e2c66,#132e2c99),url(${JSON.stringify(bg)})`;function card(v,button=false){let n=e(button?'button':'div','lm-card');n.dataset.v=v;n.dataset.skin='card';n.style.setProperty('--c',colors[v]);applyArt(n,`face-${v}`);if(!n.classList.contains('hasart'))n.append(lamaCornerImage(v),e('b','',v===7?'🦙':v),lamaCornerImage(v));n.setAttribute('aria-label',button?`${label(v)} 내기`:label(v));return n;}function back(){let n=e('div','lm-back');applyArt(n,'back');return n;}function chips(p){let n=e('div','lm-chips');const c10=e('i','lm-chip black','10'),c1=e('i','lm-chip','1');applyArt(c10,'chip-10');applyArt(c1,'chip-1');n.append(c10,e('span','',`×${Math.floor(p/10)}`),c1,e('span','',`×${p%10}`));return n;}function log(t){logs.unshift(t);if(logs.length>70)logs.pop();}function say(i,key,fallback,relayed=null){if(i===H||ctx.players[i]?.remote)return;const t=relayed||(!guest&&(ctx.say?.(i,key)||fallback||({'lama.comeback':'이대로는 불리해. 더 해 보겠어.','lama.refund':'10점 칩을 돌려줄 기회야.','lama.quit':'여기까지.','lama.draw':'한 장 더.','lama.clear':'다 냈어.'}[key])));if(!t)return;if(host)net.note('say',{seat:i,t});speech[i]=t;log(`${nm(i)}: ${t}`);later(()=>{if(speech[i]===t){delete speech[i];if(!locked)draw();}},ctx.readMs?.(t)??4500);}function seat(i){let p=ctx.players[i],n=e('div','lm-seat'+(s.turn===i&&s.phase==='play'?' active':'')+(s.out[i]?' out':''));n.dataset.seat=i;n.dataset.skin='panel';let id=e('div','lm-ident'),av=e('div','lm-avatar',p.name?.[0]);if(p.color)av.style.background=p.color;av.dataset.uiRole=s.turn===i&&s.phase==='play'?'avatar-active':'avatar-inactive';let avatar=ctx.avatar?.(i,ctx.ui?.theme?'css':34);if(avatar instanceof Node){av.replaceChildren(avatar);}else if(typeof avatar==='string'&&/^(data:|blob:|https?:)/.test(avatar)){let img=e('img');img.src=avatar;av.replaceChildren(img);}id.append(av,e('span','lm-name',nm(i)));if(avatar instanceof Node){const mark=e('span','lm-party-mark');mark.setAttribute('aria-hidden','true');mark.style.backgroundImage=avatar.style.backgroundImage||'';mark.classList.toggle('standing',avatar.matches('.ba-profile-standing,[data-ba-standing]'));n.append(mark);}let sc=(()=>{const x=e('div','lm-score',s.points[i]);x.dataset.baMajor='score-total';x.dataset.baValue=String(s.points[i]);return x})();sc.append(e('small','','점'));n.append(id,sc,chips(s.points[i]));let mini=e('div','lm-mini');for(let j=0;j<Math.min(6,s.hands[i].length);j++)mini.append(back());mini.append(e('span','',`${s.hands[i].length}장${s.out[i]?' · 포기':''}`));n.append(mini,e('div','lm-speech',speech[i]||''));return n;}
function button(t,fn,cls=''){let b=e('button','lm-btn '+cls,t);b.dataset.skin='button';b.dataset.uiRole=cls==='quit'?'button-danger':cls==='lm-pause'?'button-secondary':'button-primary';b.onclick=fn;return b;}let standingTurn=null;function draw(){if(dead)return;const turn=s.phase==='play'?s.turn:null;if(turn!==standingTurn){if(standingTurn!==null&&!speech[standingTurn])ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null&&!speech[turn])ctx.standingAvatars?.set(turn,2);}let header=e('div','lm-header');let br=e('div','lm-round-label',`라운드 ${s.round}`);const controls=e('div','lm-controls');controls.append(e('span','','40점 종료'));if(!guest)controls.append(button(paused?'▶ 재개':'Ⅱ 정지',()=>{paused=!paused;if(paused&&botTimer){clearTimeout(botTimer);timers.delete(botTimer);botTimer=null;}if(!locked)draw();if(!paused)schedule();},'lm-pause'));header.append(br,controls);let seats=e('div','lm-seats');for(let i=0;i<s.n;i++)if(i!==H)seats.append(seat(i));let table=e('div','lm-table');let piles=e('div','lm-piles'),dp=e('div','lm-pile'),dc=back();dc.classList.add('lm-deck');if(!s.deck.length)dc.classList.add('empty');dp.append(dc,e('span','',`뽑기 더미 · ${s.deck.length}장`));let pp=e('div','lm-pile'),pc=card(top(s));pc.classList.add('lm-top');pp.append(pc,e('span','',`같은 값 또는 ${label(next(top(s)))}`));piles.append(dp,pp);let status=lost&&s.phase!=='end'?'방장과 연결 끊김':waiting?'방장 응답 대기 중…':s.phase==='play'?(s.turn===H?'내 차례':`${nm(s.turn)}의 차례`)+(live(s)===1?' · 마지막 생존자':''):s.phase==='end'?'게임 종료':'라운드 정산';let last=s.last.type==='deal'?`라운드 ${s.round} · ${nm(s.last.seat)}부터`: `${nm(s.last.seat)} · ${s.last.type==='play'?label(s.last.v)+' 제출':s.last.type==='draw'?'카드 1장 뽑기':'라운드 포기'}`;table.append(e('div','lm-status',status),piles,e('div','lm-last',last));let me=e('div','lm-me');me.dataset.skin='panel';let can=!locked&&!waiting&&!lost&&s.phase==='play'&&s.turn===H,legal=can?legalMoves(s):[];if(H>=0){let bar=e('div','lm-mybar');const ownAvatar=ctx.avatar?.(H,44);if(ownAvatar instanceof Node){const frame=e('span','lm-own-avatar');frame.append(ownAvatar);bar.append(frame);const mark=e('span','lm-party-mark');mark.setAttribute('aria-hidden','true');mark.style.backgroundImage=ownAvatar.style.backgroundImage||'';mark.classList.toggle('standing',ownAvatar.matches('.ba-profile-standing,[data-ba-standing]'));me.append(mark);}bar.append((()=>{const x=e('strong','lm-score'),n=e('span','',s.points[H]);n.dataset.baMajor='score-total';n.dataset.baValue=String(s.points[H]);x.append(document.createTextNode('내 벌점 '),n,document.createTextNode('점'));return x})(),chips(s.points[H]),e('span','',`손패 ${penalty(s.hands[H])}점`));let hand=e('div','lm-hand');hand.style.setProperty('--lm-cols',String(Math.max(6,Math.min(8,s.hands[H].length))));hand.style.setProperty('--lm-rows',String(Math.max(1,Math.ceil(s.hands[H].length/8))));for(const v of s.hands[H].slice().sort((a,b)=>a-b)){let c=card(v,true);c.disabled=!legal.some(m=>m.type==='play'&&m.v===v);if(!c.disabled)c.classList.add('ready');c.onclick=()=>act({type:'play',v},c);hand.append(c);}let acts=e('div','lm-actions'),d=button('카드 뽑기',()=>act({type:'draw'},q('.lm-deck'))),qu=button(`포기 · +${penalty(s.hands[H])}점`,()=>act({type:'quit'}),'quit');d.disabled=!legal.some(m=>m.type==='draw');qu.disabled=!legal.some(m=>m.type==='quit');acts.append(d,qu);me.append(bar,hand,acts);}let logbox=e('div','lm-log');for(let t of logs)logbox.append(e('div','',t));let rule=e('details','lm-rules');rule.append(e('summary','','규칙 보기'),e('p','','같은 숫자 또는 다음 숫자를 1장 내거나, 1장 뽑거나, 포기한다. 라마 다음은 1. 마지막 생존자는 뽑을 수 없다. 남은 카드의 서로 다른 값만 벌점으로 계산(라마 10점). 손패를 모두 비우면 칩 하나 반환. 라운드 종료 후 40점 이상이 있으면 최저점 승리.'));root.classList.toggle('lm-settling',!!s.settlement);let nodes=[header,seats,table];if(s.settlement){if(s.phase==='end')ctx.standingAvatars?.finish(guest&&endRes?endRes:result(s));let st=e('div','lm-settle');st.append(e('h3','',s.phase==='end'?`최종 승자 · ${result(s).ranking.filter(x=>x.rank===1).map(x=>nm(x.seat)).join(', ')}`:`${s.round}라운드 결과`));for(let i=0;i<s.n;i++){let l=e('div','lm-line'+(i===H?' lm-local-line':''));const delta=s.settlement.delta[i],values=[...new Set(s.settlement.hands[i])].sort((a,b)=>a-b);const who=e('span','lm-settle-name',nm(i));const reveal=e('div','lm-reveal');if(values.length){for(const v of values){const c=card(v);c.title=label(v)+' · '+weight(v)+'점';reveal.append(c);}}else reveal.append(e('span','',i===s.settlement.winner?'손패 소진':'없음'));const calculation=e('div','lm-calculation');calculation.append(e('span','lm-before',`${s.settlement.before[i]}`),e('span','lm-delta '+(delta<0?'refund':'penalty'),`${delta<0?'−':'+'}${Math.abs(delta)}`),e('strong','lm-after',`= ${s.points[i]}점`));const coins=chips(s.points[i]);coins.classList.add('lm-settle-chips');calculation.append(coins);l.append(who,reveal,calculation);st.append(l);}if(s.phase==='round'){if(guest)st.append(e('p','','방장이 다음 라운드를 시작하면 이어집니다.'));else{let b=button('다음 라운드',()=>act({type:'next'}));b.disabled=locked;st.append(b);}}else st.append(button('최종 결과 확인',()=>finish()));nodes.push(st);}else nodes.push(me);nodes.push(logbox,rule);materialOff();panel.replaceChildren(...nodes);ctx.numberMotion?.paintSlots?.(panel);materialOff=fx.material?.(Array.from(panel.querySelectorAll('.lm-hand .lm-card')),{kind:'glare'})||(()=>{});}
function finish(){if(finished||locked)return;finished=true;ctx.finish?.(guest&&endRes?endRes:result(s));}
function schedule(){
 if(dead||guest||locked||paused||s.phase!=='play'||s.turn===H||botTimer||(host&&net.isRemote(s.turn)))return;
 const seat=s.turn;botTimer=later(()=>{botTimer=null;if(paused||dead||locked||s.phase!=='play'||s.turn!==seat||(host&&net.isRemote(seat)))return;
 let p=ctx.players[seat],ch=botChoose(s,p.traits,rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});act(ch.move,null,ch.reason);},delay(780));
}
async function present(m,i,old,from){
 let plate=q(`[data-seat="${i}"]`)||q('.lm-mybar');
 try{
 if(m.type==='play'){const face=q('.lm-top');if(face)await fx.play('play',{from,to:face,node:face,power:1});}
 else if(m.type==='draw'){const dest=i===H?q('.lm-hand')?.lastElementChild:plate?.querySelector('.lm-mini .lm-back:last-of-type'),deck=q('.lm-deck');if(deck)await fx.play('draw',{from:deck,to:dest||plate||q('.lm-table'),node:deck,flip:false,power:1});}
 else if(m.type==='quit')await fx.play('cardAction',{kind:'skip',el:plate||q('.lm-table'),text:'포기 · 점수 확정',color:'#b9b6a5',power:1});
 else await fx.play('deal',{from:q('.lm-deck'),els:[...root.querySelectorAll('.lm-hand .lm-card')]});
 }catch{}
 if(dead)return;
 if(s.settlement){
 log(`라운드 ${s.round} 정산`);
 try{await fx.play('roundEnd',{text:`ROUND ${s.round} 종료`});let w=s.settlement.winner;
 for(const [seat,n] of s.settlement.delta.entries()){if(!n)continue;const el=q('.lm-settle')?.querySelectorAll('.lm-line')[seat];if(!el)continue;const amount=el.querySelector('.lm-delta')||el,chip=el.querySelector(n<0&&n===-10?'.lm-chip.black':Math.abs(n)>=10?'.lm-chip.black':'.lm-chip:not(.black)');if(fx.on&&chip){fx.burst?.(chip,{kind:'coin',color:n<0?['#f8edbb','#bdeba5']:['#fff2cd','#e2b77d'],n:Math.min(12,Math.max(3,Math.abs(n))),spread:48,dur:450});}const popup=ctx.numberMotion?.popup?.(amount,n,{art:true,size:seat===H?38:28});if(!popup)fx.float(el,(n>0?'+':'')+n,{color:n<0?'#bdeba5':'#ff8a7a',size:26});await fx.play('cardAction',{kind:n<0?'reward':'penalty',el,power:n>=10||n<=-10?2:1,eventId:'lm:'+s.round+':settle:'+seat});}
 if(w>=0&&s.points[w]<old[w]){const at=q('.lm-settle')?.querySelectorAll('.lm-line')[w];if(at)fx.ring?.(at,{color:'#bdeba5',power:1.2});}
 if(s.phase==='end')await fx.play(result(s).ranking.some(x=>x.seat===H&&x.rank===1)?'win':'lose',{el:q('.lm-settle'),text:'게임 종료'});
 }catch{}
 }
}
function logMove(m,i){if(m.type==='next')log(`라운드 ${s.round} 시작`);else log(`${nm(i)}: ${m.type==='play'?label(m.v)+' 제출':m.type==='draw'?'카드 1장 뽑기':'포기'}`);}
async function act(m,source,reason){
 if(dead||locked||!legalMoves(s).some(x=>x.type===m.type&&x.v===m.v))return;
 if(guest){if(waiting||lost||s.turn!==H||s.phase!=='play')return;waiting=true;if(!net.move({...m,seq:s.seq||0}))waiting=false;draw();return;}
 locked=true;let i=s.turn,old=s.points.slice(),from=fx.rect(source||q(`[data-seat="${i}"]`)||q('.lm-me')),before=s.hands[i].length;
 applyMove(s,m,rng);s.seq=(s.seq||0)+1;
 if(host){net.publish(s);if(s.phase==='end')net.end(result(s));}
 if(!net)ctx.autosave?.(JSON.parse(JSON.stringify(s)));
 logMove(m,i);
 if(m.type!=='next'&&i!==H&&!ctx.players[i]?.remote){if(m.type==='quit')say(i,'lama.quit',null);else if(m.type==='draw')say(i,reason==='comeback'?'lama.comeback':reason==='refund'?'lama.refund':'lama.draw',null);else if(before===1)say(i,'lama.clear',null);}
 draw();await present(m,i,old,from);if(dead)return;
 locked=false;draw();if(s.phase==='play'&&s.turn===H)fx.play('turnStart',{mine:true});
 if(queued){let a=queued;queued=null;if(net.isRemote(a.seat)&&remoteMoveOK(s,a.seat,a.m)){act({type:a.m.type,v:a.m.v});return;}}
 schedule();
}
if(host)offs.push(net.onMove((seat,m)=>{
 if(dead||!net.isRemote(seat)||queued||!remoteMoveOK(s,seat,m))return false;
 if(locked){queued={seat,m};return true;}
 act({type:m.type,v:m.v});return true;
}),net.on('lost',seat=>{if(queued?.seat===seat)queued=null;schedule();}));
async function pump(){
 if(pumping||dead)return;pumping=true;
 while(inbox.length&&!dead){const {v,rev}=inbox.shift();if(rev<=lastRev)continue;
 const old=s.points.slice(),consecutive=v.seq===(s.seq||0)+1;
 const from=fx.rect(q(`[data-seat="${v.last.seat}"]`)||q('.lm-me'));
 s=v;lastRev=rev;waiting=false;locked=true;draw();
 if(consecutive){const m=v.last.type==='deal'?{type:'next'}:v.last;logMove(m,v.last.seat);await present(m,v.last.seat,old,from);}
 }
 pumping=false;locked=false;if(!dead)draw();
}
if(guest)offs.push(net.on('view',(v,rev)=>{if(v&&rev>lastRev){inbox.push({v,rev});pump();}}),
 net.on('reject',()=>{waiting=false;draw();}),net.on('lost',()=>{waiting=false;lost=true;draw();}),
 net.on('note',(type,d)=>{if(type==='say'&&d&&Number.isInteger(d.seat)&&ctx.players[d.seat]){say(d.seat,null,null,String(d.t||'').slice(0,200));draw();}}),
 net.on('end',r=>{endRes=r;}));
log(!net&&ctx.resumeState?'이어하기':'게임 시작');if(!net)ctx.autosave?.(JSON.parse(JSON.stringify(s)));
draw();if(host)net.publish(s);fx.play('deal',{from:q('.lm-deck'),els:[...root.querySelectorAll('.lm-hand .lm-card')]});schedule();
const dragStyle=document.createElement('style');dragStyle.textContent=".g-lama .lm-hand .lm-card.ready{touch-action:none;cursor:grab} .ba-stage-drop{outline:3px solid #f2d788!important;outline-offset:-3px}";root.append(dragStyle);
const dragAllowed=()=>!dead&&!locked&&!waiting&&!lost&&s.phase==='play'&&s.turn===H;
const dragLegal=t=>dragAllowed()&&(legalMoves(s).some(m=>m.type==='play'&&m.v===t.v));
const dragMaster=BoardDrag.mount(root,{
 selector:".lm-hand button[data-v]",keyboard:false,enabled:dragAllowed,revision:()=>s.seq||0,anchor:'center',touchLift:24,
 source:n=>{const t={v:+n.dataset.v};return dragLegal(t)?t:null},
 ghost:(t,n)=>BoardDrag.visualClone(n),
 target:p=>BoardDrag.hitDOM(root,p,".lm-top")?{zone:'submit'}:null,
 targets:()=>[{zone:'submit'}],key:a=>a.zone,validate:(t,a)=>a.zone==='submit'&&dragLegal(t),
 preview:(t,a,v)=>root.querySelector(".lm-top")?.classList.toggle('ba-stage-drop',!!a&&v.ok),
 ...BoardDrag.recoveryOptions(net),
 commit:(t,a,{signal})=>{if(a.zone!=='submit'||!dragLegal(t))return false;const before=s.seq||0,send=()=>act({type:'play',v:t.v},q('.lm-hand [data-v="'+t.v+'"]')).catch(console.error);if(guest)return BoardDrag.confirmView(net,()=>{send();return waiting;},v=>v.seq===before+1&&v.last?.type==='play'&&v.last.seat===H&&v.last.v===t.v,signal);send();return (s.seq||0)!==before;}
});
 if(guest)offs.push(BoardDrag.watchRecovery(net,dragMaster));
const cardUi=attachCardUiPreset(root,'lama',{defaultPreset:2});
return {destroy(){dead=true;cardUi.dispose();dragMaster.destroy();offs.forEach(f=>{try{f()}catch{}});materialOff();fx?.releaseScope?.();for(const t of timers)clearTimeout(t);root.querySelectorAll('.fx-layer').forEach(e=>e.remove());container.replaceChildren();}};}

const game={meta,newGame,currentSeat:s=>s.turn,isOver:s=>s.phase==='end',legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
const lines={rapi:['손실을 여기서 확정하겠습니다.','한 장 더 확인하겠습니다.','계산대로입니다.'],edel:['이 손실은 감수하겠습니다.','아직 물러설 때가 아닙니다.','순조롭군요.'],yuno:['이번엔 그만할래♡','한 장만 더 뽑아 볼까♡','해냈다♡'],yukiteru:['으... 이 정도에서 그만할래.','한 장만 더 뽑아도 괜찮겠지?','다행이다... 다 냈어.'],scarlet:['이쯤에서 잔을 내려놓겠소.','허허, 한 장 더 보겠소.','깔끔하게 끝났구려.'],frieren:['음, 여기까지 할게.','한 장 더 뽑아 볼까.','음, 다 냈네.'],fern:['여기서 마무리하겠습니다.','아직 기회가 있습니다.','다 냈습니다.'],stark:['으... 더 뽑는 건 무섭다.','한 장 더! 할 수 있겠지?','해, 해냈다!'],levi:['여기서 끊는다.','한 장 더 확인하지.','정리는 끝났다.'],eren:['쳇, 이번 라운드는 접는다.','아직 안 끝났어!','좋았어, 다 냈다!'],mikasa:['여기까지 할게요.','한 장 더 확인할게요.','됐어요.'],erwin:['이번 손실은 받아들이지.','걸어 볼 가치가 있네.','계산대로다.']};
const strategicLines={rapi:['포기하면 패배할 가능성이 큽니다. 계속하겠습니다.','10점 칩을 반환할 기회입니다.'],edel:['이대로 물러서면 끝입니다. 승부하죠.','10점을 되찾을 기회군요.'],yuno:['이대로 지는 건 싫어♡ 더 뽑을래.','10점이나 돌려줄 수 있잖아♡'],yukiteru:['이대로 포기하면 질 수도 있어... 한 장만 더.','10점 없앨 수 있다면 해볼 만하겠지?'],scarlet:['이대로 잔을 놓으면 지겠구려. 한 장 더.','검은 칩 하나는 돌려주고 싶소.'],frieren:['여기서 끝내면 지겠네. 더 해 볼게.','10점이나 줄일 수 있네.'],fern:['지금 포기는 불리합니다. 계속하겠습니다.','검은 칩을 반환할 기회입니다.'],stark:['지, 지금 포기하면 지잖아!','10점이라면... 해 볼 만해!'],levi:['여기서 접으면 진다. 계속한다.','검은 칩부터 치운다.'],eren:['이대로 질 순 없어! 한 장 더!','10점은 반드시 되찾는다!'],mikasa:['지금 물러서면 불리해요.','10점을 줄일 기회예요.'],erwin:['물러서면 패배다. 걸어 보지.','10점 반환에 걸어 볼 만하군.']};
const EXTRA=`.g-lama .lm-content{display:contents}.g-lama .lm-controls{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px}.g-lama .lm-controls .lm-pause{min-height:44px;min-width:70px;padding:6px 9px;font-size:12px}.g-lama .lm-chip.hasart{background-size:cover;background-position:center;color:transparent;border:none}.g-lama .lm-avatar .av{flex:none}.g-lama .lm-settle .lm-btn:disabled{opacity:.5}`;
const PC_LAYOUT=`
@media (min-width: 900px){
.g-lama{--lm-big:clamp(128px,min(16vw,20.5dvh),460px);--lm-hand-size:clamp(100px,min(12vw,15dvh),330px);height:calc(100dvh - 20px);min-height:700px;max-width:none;display:block;padding:clamp(12px,1.15vw,42px);overflow:visible;border-radius:16px;background-size:cover;background-position:center}
.g-lama .lm-content{display:grid;height:100%;min-width:0;grid-template-columns:minmax(0,1fr) minmax(230px,23%);grid-template-rows:auto auto minmax(min-content,1fr) auto auto;grid-template-areas:'header header' 'seats seats' 'table log' 'me me' 'rules rules';gap:clamp(8px,1.05dvh,22px)}
.g-lama .lm-header{grid-area:header;font-size:clamp(14px,1.8dvh,30px);padding-right:40px}.g-lama .lm-brand{font-size:clamp(30px,4.2dvh,82px)}.g-lama .lm-tag{font-size:clamp(10px,1.15dvh,22px)}.g-lama .lm-controls .lm-pause{font-size:clamp(13px,1.5dvh,28px);min-height:44px}
.g-lama .lm-seats{grid-area:seats;gap:clamp(8px,1vw,22px);grid-template-columns:repeat(var(--num),minmax(0,1fr))}
.g-lama .lm-seat{min-height:0;padding:clamp(9px,1dvh,23px);grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'ident score' 'mini chips' 'speech speech';gap:clamp(5px,.65dvh,15px);align-items:center;align-content:center;border-radius:14px}
.g-lama .lm-ident{grid-area:ident;gap:clamp(7px,.8vw,20px)}.g-lama .lm-avatar{width:clamp(36px,5dvh,100px);height:clamp(36px,5dvh,100px);font-size:clamp(19px,2.5dvh,48px)}.g-lama .lm-avatar .av{width:100%!important;height:100%!important;font-size:inherit!important}.g-lama .lm-name{font-size:clamp(14px,1.8dvh,34px)}.g-lama .lm-score{grid-area:score;justify-self:end;font-size:clamp(26px,3.6dvh,72px)}.g-lama .lm-score small{font-size:clamp(11px,1.5dvh,28px)}
.g-lama .lm-seat .lm-chips{grid-area:chips;justify-self:end}.g-lama .lm-chips{font-size:clamp(12px,1.55dvh,30px);gap:clamp(4px,.4vw,11px)}.g-lama .lm-chip{width:clamp(22px,2.8dvh,58px);height:clamp(22px,2.8dvh,58px);font-size:clamp(10px,1.2dvh,24px)}
.g-lama .lm-mini{grid-area:mini;font-size:clamp(11px,1.35dvh,26px);min-width:0}.g-lama .lm-mini .lm-back{width:clamp(16px,2.4dvh,45px);height:auto;aspect-ratio:5/7;margin-right:clamp(-12px,-.65vw,-4px)}.g-lama .lm-mini span{margin-left:clamp(9px,1vw,24px)}.g-lama .lm-speech{grid-area:speech;font-size:clamp(12px,1.5dvh,28px);min-height:2.5em;line-height:1.35}
.g-lama .lm-table{grid-area:table;min-height:0;border-radius:30px;padding:clamp(8px,1dvh,24px);gap:clamp(5px,.65dvh,15px);background:radial-gradient(ellipse,#ffffff12,transparent 85%)}.g-lama .lm-piles{gap:clamp(36px,6vw,220px)}.g-lama .lm-pile{gap:clamp(5px,.65dvh,15px);font-size:clamp(14px,1.65dvh,32px)}.g-lama .lm-pile .lm-card,.g-lama .lm-pile .lm-back{width:var(--lm-big);border-radius:clamp(9px,1dvh,20px)}.g-lama .lm-pile .lm-card b{font-size:calc(var(--lm-big)*.57)}.g-lama .lm-pile .lm-card[data-v='7'] b{font-size:calc(var(--lm-big)*.46)}.g-lama .lm-deck:after{font-size:clamp(16px,2.4dvh,48px)}.g-lama .lm-status{font-size:clamp(17px,2.35dvh,46px)}.g-lama .lm-last{font-size:clamp(13px,1.6dvh,30px)}
.g-lama .lm-me{grid-area:me;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,20%);grid-template-rows:auto auto;grid-template-areas:'mybar mybar' 'hand actions';gap:clamp(8px,1vw,22px);padding:clamp(10px,1.1dvh,26px);border-radius:16px}.g-lama .lm-mybar{grid-area:mybar;font-size:clamp(15px,1.9dvh,36px);justify-content:flex-start;gap:clamp(14px,2vw,48px)}.g-lama .lm-mybar>span:last-child{margin-left:auto}.g-lama .lm-hand{grid-area:hand;min-width:0;min-height:0;gap:clamp(9px,1vw,24px);padding:8px 7px 12px;align-items:center;justify-content:safe center;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}.g-lama .lm-hand .lm-card{width:var(--lm-hand-size);border-radius:clamp(8px,.9dvh,18px)}.g-lama .lm-hand .lm-card b{font-size:calc(var(--lm-hand-size)*.57)}.g-lama .lm-hand .lm-card[data-v='7'] b{font-size:calc(var(--lm-hand-size)*.46)}.g-lama .lm-corner{font-size:clamp(12px,1.6dvh,30px)}.g-lama .lm-actions{grid-area:actions;grid-template-columns:1fr;grid-template-rows:1fr 1fr;gap:clamp(8px,1dvh,20px);padding:8px 0 12px}.g-lama .lm-btn{font-size:clamp(16px,2dvh,38px);min-height:48px}
.g-lama .lm-log{grid-area:log;align-self:stretch;max-height:none;height:0;min-height:100%;overflow:auto;scrollbar-width:thin;line-height:1.65;font-size:clamp(13px,1.5dvh,30px);padding:0 clamp(10px,1vw,22px) 10px;border:1px solid #ffffff26;border-radius:14px}.g-lama .lm-log:before{content:'행동 기록';display:block;position:sticky;top:0;z-index:1;background:#17382f;padding:clamp(8px,1dvh,20px) 0;border-bottom:1px solid #ffffff26;margin-bottom:7px;color:#ffe3a6;font-size:clamp(16px,1.9dvh,38px);font-weight:800}.g-lama .lm-log>div{padding:.35em 0;border-bottom:1px solid #ffffff12}
.g-lama .lm-settle{grid-area:me;padding:clamp(12px,1.2dvh,26px);gap:6px}.g-lama .lm-settle h3{font-size:clamp(20px,2.2dvh,44px)}.g-lama .lm-line{font-size:clamp(14px,1.6dvh,32px)}.g-lama .lm-line .lm-reveal{font-size:inherit}.g-lama .lm-rules{grid-area:rules;font-size:clamp(12px,1.3dvh,26px)}
}
@media(min-width:900px) and (max-height:850px){.g-lama{--lm-big:clamp(114px,19dvh,170px);--lm-hand-size:clamp(95px,13.4dvh,120px);min-height:650px;padding:10px}.g-lama .lm-content{gap:7px}.g-lama .lm-seat{padding:7px;gap:4px}.g-lama .lm-speech{min-height:2.5em}.g-lama .lm-table{padding:8px;gap:4px}.g-lama .lm-me{padding:8px;gap:6px}.g-lama .lm-hand{padding:6px 6px 8px}.g-lama .lm-actions{padding:6px 0 8px}}
@media(min-width:900px) and (max-width:1350px){.g-lama .lm-seat{grid-template-areas:'ident score' 'mini mini' 'chips chips' 'speech speech'}.g-lama .lm-seat .lm-chips{justify-self:start}.g-lama .lm-mini .lm-back{width:18px}.g-lama .lm-name{font-size:13px}}
`;
export default game;
export {newGame,legalMoves,applyMove,botChoose,result,penalty};

// MOBILE UI RESET stage 4: native portrait layout only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-lama.g-lama{box-sizing:border-box;padding:5px;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom) - env(safe-area-inset-top))}
.g-lama.g-lama .lm-content{display:flex;flex-direction:column;min-height:calc(100dvh - 22px - env(safe-area-inset-bottom) - env(safe-area-inset-top));gap:5px}
.g-lama.g-lama .lm-header{padding-right:43px;min-height:36px}
.g-lama.g-lama .lm-seats{order:1;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.g-lama.g-lama .lm-seat{min-height:0;padding:3px!important;gap:3px;overflow:visible}
.g-lama.g-lama .lm-speech{position:absolute!important;inset:calc(100% - 4px) 2px auto 2px!important;z-index:20!important;min-height:0!important;max-height:4.2em;overflow:hidden;pointer-events:none!important;background:#f3e3bd;color:#30281b;border-radius:5px}
.g-lama.g-lama .lm-speech:empty{display:none!important}
.g-lama.g-lama .lm-table{order:2;flex:1 0 auto;min-height:0;gap:5px;padding:5px!important}
.g-lama.g-lama .lm-pile .lm-card,.g-lama.g-lama .lm-pile .lm-back{width:clamp(82px,min(29vw,14dvh),132px)}
.g-lama.g-lama :is(.lm-me,.lm-settle){order:3;padding:4px!important}
.g-lama.g-lama .lm-hand{min-height:0;gap:4px;padding:5px 2px}
.g-lama.g-lama .lm-hand .lm-card{width:clamp(60px,18vw,86px);flex-shrink:0}
.g-lama.g-lama .lm-actions{gap:4px}
.g-lama.g-lama .lm-actions button{min-height:44px}
.g-lama.g-lama .lm-log{max-height:45px;padding:4px!important}
}
`;

const LAMA_PARTY_CSS=`
.g-lama .lm-party-mark{display:none}

.g-lama.g-lama[data-card-ui-preset="2"] :is(.lm-seat,.lm-me):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){position:relative;isolation:isolate;background:linear-gradient(155deg,#ffffff18,#142b3029 54%,#09171c50)!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-seat.active:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(155deg,#ffdb8f26,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffe7aa55,0 2px 0 #071b2230,0 3px 5px #0003!important}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-table:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;border-image:none!important;box-shadow:none!important}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-party-mark{display:block;position:absolute;inset:1px 1px 1px auto;width:70%;background-size:contain;background-position:center top;background-repeat:no-repeat;opacity:.2;mask-image:linear-gradient(90deg,transparent,#000 35%);z-index:-1;pointer-events:none}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-party-mark.standing{background-size:auto 145%}

.g-lama.g-lama[data-card-ui-preset="2"] .lm-status{color:#fff0d2;text-shadow:0 1px 3px #000}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-pile>span{border:0}
@media(max-width:700px) and (orientation:portrait){
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-seats{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-seat{grid-column:span 2;min-height:0}
 .g-lama.g-lama[data-card-ui-preset="2"][data-opponents="1"] .lm-seat{grid-column:2/6}
 .g-lama.g-lama[data-card-ui-preset="2"]:is([data-opponents="2"],[data-opponents="4"]) .lm-seat{grid-column:span 3}
 .g-lama.g-lama[data-card-ui-preset="2"][data-opponents="5"] .lm-seat:nth-child(n+4){grid-column:span 3}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-avatar:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:34px!important;height:42px!important;border:0!important;padding:0!important;background:none!important;box-shadow:none!important}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-avatar>.av:is(.ba-profile-standing,[data-ba-standing]){background-size:contain!important;background-position:center bottom!important;border-radius:0!important}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-table{flex:1 1 auto;min-height:0}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-pile :is(.lm-card,.lm-back){width:clamp(72px,min(32vw,18dvh),146px)}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-me{padding:4px!important}
 .g-lama.g-lama[data-card-ui-preset="2"] .lm-log{max-height:40px}
}
`;

/* S1 candidate polish, scoped to LAMA; no shared/frozen game changes. */
const LAMA_FINISH_CSS=`
.g-lama.g-lama .lm-card>.lm-corner-art{position:absolute;display:block;left:5%;top:3%;width:23%;height:16.4%;object-fit:contain;pointer-events:none;z-index:2}
.g-lama.g-lama .lm-card>.lm-corner-art:last-child{left:auto;top:auto;right:5%;bottom:3%;transform:rotate(180deg)}
.g-lama.g-lama .lm-reveal .lm-card>.lm-corner-art{display:none}

.g-lama.g-lama .lm-round-label{font-weight:800;color:#ffe6b2}
.g-lama.g-lama .lm-header{border:0;padding-bottom:0}
.g-lama.g-lama .lm-own-avatar{display:grid;place-items:center;width:38px;height:48px;flex:none}
.g-lama.g-lama .lm-own-avatar>.av{width:100%!important;height:100%!important;background-size:contain!important;background-position:center bottom!important;border-radius:0!important}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-party-mark.standing{background-size:auto 130%;background-position:50% 35%}
.g-lama.g-lama[data-card-ui-preset="2"] .lm-party-mark{opacity:.24}
.g-lama.g-lama .lm-mybar,.g-lama.g-lama .lm-hand,.g-lama.g-lama .lm-actions{position:relative;z-index:1}
.g-lama.g-lama .lm-line{display:grid;grid-template-columns:minmax(50px,.8fr) minmax(0,1.2fr) minmax(100px,1.5fr);gap:5px;align-items:center}
.g-lama.g-lama .lm-line.lm-local-line{background:#b6c6a52e;border-radius:6px}
.g-lama.g-lama .lm-settle-name{font-weight:800;overflow-wrap:anywhere}
.g-lama.g-lama .lm-reveal{display:flex;flex-wrap:wrap;gap:2px;align-items:center;min-width:0}
.g-lama.g-lama .lm-reveal .lm-card{width:clamp(19px,3vw,34px);border-width:1px;border-radius:3px;box-shadow:none}
.g-lama.g-lama .lm-reveal .lm-card b{font:900 12px/1 var(--fd,system-ui)}
.g-lama.g-lama .lm-reveal .lm-corner{display:none}
.g-lama.g-lama .lm-calculation{display:flex;align-items:center;justify-content:flex-end;gap:4px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
.g-lama.g-lama .lm-calculation .lm-after{margin:0}
.g-lama.g-lama .lm-delta.penalty{color:#923c2d;font-weight:800}
.g-lama.g-lama .lm-delta.refund{color:#22613c;font-weight:800}
.g-lama.g-lama .lm-settle-chips{flex-basis:100%;justify-content:flex-end;gap:3px}
.g-lama.g-lama .lm-settle-chips .lm-chip{width:15px;height:15px}
.g-lama.g-lama.lm-settling .lm-table{display:none}
@media(min-width:900px){.g-lama.g-lama.lm-settling .lm-settle{grid-area:table;align-self:start}.g-lama.g-lama.lm-settling .lm-content{grid-template-rows:auto auto minmax(0,1fr) auto}}
@media(max-width:700px) and (orientation:portrait){
 body.playing:has(.g-lama) #app{min-height:0!important;padding:max(4px,env(safe-area-inset-top)) 4px calc(6px + env(safe-area-inset-bottom))!important}
 .g-lama.g-lama{height:calc(100dvh - max(4px,env(safe-area-inset-top)) - 6px - env(safe-area-inset-bottom));min-height:0!important;max-height:100%;padding:4px!important;gap:0;overflow:hidden}
 .g-lama.g-lama .lm-content{height:100%;min-height:0!important;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:44px auto minmax(0,1fr) auto 28px 20px;gap:4px}
 .g-lama.g-lama .lm-header{order:0;min-height:0;padding:0 44px 0 2px}
 .g-lama.g-lama .lm-controls{gap:4px;flex-wrap:nowrap;font-size:10px}
 .g-lama.g-lama .lm-controls .lm-pause{min-width:52px;padding:2px 4px}
 .g-lama.g-lama .lm-seats{order:1;min-height:0}
 .g-lama.g-lama .lm-seat{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'ident score' 'mini mini' 'chips chips';gap:2px;align-items:center;min-height:0}
 .g-lama.g-lama .lm-ident{grid-area:ident;gap:3px}
 .g-lama.g-lama .lm-seat .lm-score{grid-area:score;font-size:16px;justify-self:end}
 .g-lama.g-lama .lm-seat .lm-chips{grid-area:chips;gap:3px;justify-content:center}
 .g-lama.g-lama .lm-seat .lm-chip{width:15px;height:15px}
 .g-lama.g-lama .lm-mini{grid-area:mini;min-width:0;justify-content:center;min-height:17px;gap:0;overflow:hidden}
 .g-lama.g-lama .lm-mini .lm-back{width:10px;height:14px;margin-right:-3px}
 .g-lama.g-lama .lm-mini span{margin-left:4px;font-size:10px}
 .g-lama.g-lama .lm-table{order:2;min-height:0!important;container-type:size;align-content:center;gap:4px!important;padding:3px!important}
 .g-lama.g-lama .lm-piles{gap:clamp(12px,6vw,32px)}
 .g-lama.g-lama .lm-pile{gap:4px;min-width:0}
 .g-lama.g-lama .lm-pile :is(.lm-card,.lm-back){width:min(31vw,132px,max(24px,calc((100cqh - 60px)/1.4)))!important}
 .g-lama.g-lama .lm-pile .lm-card b{font-size:clamp(18px,7vw,44px)}
 .g-lama.g-lama .lm-pile>span{font-size:10px;padding:0}
 .g-lama.g-lama .lm-status,.g-lama.g-lama .lm-last{min-height:0;font-size:11px;padding:2px 4px;line-height:1.2}
 .g-lama.g-lama .lm-me{order:3;min-width:0;gap:4px;padding:4px!important}
 .g-lama.g-lama .lm-mybar{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;padding:0;border:0;font-size:11px}
 .g-lama.g-lama .lm-mybar .lm-score{font-size:16px}
 .g-lama.g-lama .lm-own-avatar{width:30px;height:38px}
 .g-lama.g-lama .lm-hand{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:3px;overflow:visible;padding:3px 0;min-height:0}
 .g-lama.g-lama .lm-hand .lm-card{width:calc((100% - (var(--lm-cols,6) - 1)*3px)/var(--lm-cols,6))!important;max-width:86px;min-width:0;flex:0 0 auto;aspect-ratio:5/7;border-width:1px}
 .g-lama.g-lama .lm-hand .lm-card b{font-size:clamp(12px,5vw,30px)}
 .g-lama.g-lama .lm-hand .lm-card.ready{transform:none;outline-offset:0}
 .g-lama.g-lama .lm-log{order:4;height:28px;max-height:28px;min-height:0;overflow:auto;padding:2px 4px!important}
 .g-lama.g-lama .lm-rules{order:5;position:relative;min-height:0}
 .g-lama.g-lama .lm-rules[open] p{position:absolute;bottom:100%;left:0;right:0;background:#18372e;padding:10px;border-radius:8px;z-index:30}
 .g-lama.g-lama.lm-settling .lm-content{grid-template-rows:44px auto minmax(0,1fr) 28px 20px}
 .g-lama.g-lama .lm-settle{order:3;min-height:0;align-content:start;gap:4px;padding:5px!important;overflow:auto}
 .g-lama.g-lama .lm-settle h3{font-size:15px}
 .g-lama.g-lama .lm-line{grid-template-columns:minmax(38px,.65fr) minmax(0,1fr) minmax(94px,1.1fr);font-size:11px;padding:4px 0}
 .g-lama.g-lama .lm-reveal .lm-card{width:19px}
 .g-lama.g-lama .lm-settle>.lm-btn{position:sticky;bottom:0;min-height:44px;z-index:2}
 .g-lama.g-lama[data-opponents="5"] .lm-settling .lm-seat{gap:1px}
}
`;
