import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
// FLIP 7 — Boardarchive module, v0.2 playtest engine port; no embedded art or audio.
import { createFlip7V3View } from './flip7-v3-view.js';
import {reconcileVisibleCardNodes} from '../../sdk/src/card-hand.js';
const F7=(()=>{
const clone=o=>JSON.parse(JSON.stringify(o));
const names={freeze:'동결',three:'3장 강제',chance:'두 번째 기회',one:'마지막 한 장',four:'4장 강제',swap:'교환',steal:'훔치기',discard:'제거',zero:'THE ZERO',unlucky:'UNLUCKY 7',lucky:'LUCKY 13'};
const num=c=>c.k==='n', label=c=>c.k==='n'?(names[c.t]||String(c.v)):c.k==='m'?(c.t==='mul'?'×2':c.t==='div'?'÷2':(c.v>0?'+':'')+c.v):names[c.t];
function deck(mode){let d=[],i=0;const add=(k,t,v,n=1)=>{while(n--)d.push({id:i++,k,t,v})};let v=mode!=='base';for(let j=0;j<=(v?13:12);j++){if(v&&j===0)add('n','zero',0);else if(v&&j===7){add('n','normal',7,6);add('n','unlucky',7)}else if(v&&j===13){add('n','normal',13,12);add('n','lucky',13)}else add('n','normal',j,j||1)}for(let j=2;j<=10;j+=2)add('m','add',v?-j:j);add('m',v?'div':'mul',0);for(const a of v?['one','four','swap','steal','discard']:['freeze','three','chance'])add('a',a,0,v?2:3);return d}
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function shuffle(d,r){for(let i=d.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
function score(p,mode){let ns=p.cards.filter(num),ms=p.cards.filter(c=>c.k==='m'),n=ns.reduce((a,c)=>a+c.v,0);if(p.status==='bust')return mode==='brutal'?Math.min(0,ms.filter(c=>c.t==='add'&&!(p.bustIds||[]).includes(c.id)).reduce((a,c)=>a+c.v,0))+(p.bonus||0):0;if(ns.some(c=>c.t==='zero')&&ns.length<7)return 0;if(ms.some(c=>c.t==='mul'))n*=2;if(ms.some(c=>c.t==='div'))n=Math.floor(n/2);n+=ms.filter(c=>c.t==='add').reduce((a,c)=>a+c.v,0);return (mode==='brutal'?n:Math.max(0,n))+(p.bonus||0)}
const count=p=>p.cards.filter(num).length;
const has=(p,t)=>p.cards.some(c=>c.t===t);
function duplicate(p){let ns=p.cards.filter(num);return ns.some(c=>ns.filter(x=>x.v===c.v).length>(c.v===13&&has(p,'lucky')?2:1))}
function event(s,type,seat,msg,card,target){s.events.push({type,seat,msg,card:card?clone(card):null,target:target??null});s.log.unshift(msg);if(s.log.length>80)s.log.pop()}
function create(mode='base',n=4,r,profiles=[]){let d=deck(mode);let s={mode,players:Array.from({length:n},(_,i)=>({name:i?(profiles[i-1]?.name||'AI '+i):'나',characterId:i?profiles[i-1]?.id||null:null,traits:i?profiles[i-1]?.traits||null:null,relations:i?profiles[i-1]?.relations||[]:[],color:i?profiles[i-1]?.color||'#687d75':'#eaca7e',initial:i?profiles[i-1]?.initial||'AI':'나',total:0,cards:[],status:'active',bonus:0,style:[0,-.06,.09,0,.04,-.03][i]||0})),deck:shuffle(d.slice(),r),pool:d.slice(),discard:[],round:0,dealer:n-1,turn:0,queue:[],pending:null,events:[],log:[],over:false,between:false,flip:null};start(s);return s}
function start(s){s.round++;s.dealer=(s.dealer+1)%s.players.length;s.turn=(s.dealer+1)%s.players.length;s.between=false;s.flip=null;s.pending=null;s.queue=[];for(let p of s.players){s.discard.push(...p.cards);p.cards=[];p.status='active';p.bonus=0;p.bustIds=[]}for(let j=0;j<s.players.length;j++)s.queue.push({t:'draw',i:(s.turn+j)%s.players.length});event(s,'round',s.turn,`${s.round} 라운드 시작`)}
function take(s,r){if(!s.deck.length){s.deck=shuffle(s.discard.splice(0),r);s.pool=s.deck.slice();event(s,'shuffle',-1,'덱 다시 섞기')}let c=s.deck.pop();if(c)s.pool=s.pool.filter(x=>x.id!==c.id);return c}
function bust(s,i){let p=s.players[i];p.status='bust';if(s.mode==='brutal')p.bustIds=p.cards.map(c=>c.id);event(s,'bust',i,`${p.name} 버스트!`)}
function check(s,i,card){let p=s.players[i];if(p.status==='bust')return;if(duplicate(p)){if(has(p,'chance')&&card){let j=p.cards.findIndex(c=>c.t==='chance');s.discard.push(...p.cards.splice(j,1));j=p.cards.findIndex(c=>c.id===card.id);if(j>=0)s.discard.push(...p.cards.splice(j,1));event(s,'block',i,`${p.name}, 두 번째 기회로 생존`)}else bust(s,i)} }
function received(s,i,c){let p=s.players[i];if(c.t==='unlucky'){s.discard.push(...p.cards.filter(x=>x.id!==c.id));p.cards=[c];event(s,'loss',i,`${p.name}, 불운의 7로 카드 초기화`)}check(s,i,c)}
function flipCheck(s){if(s.flip!==null)return true;let i=s.players.findIndex(p=>p.status!=='bust'&&count(p)>=7);if(i<0)return false;s.flip=i;event(s,'flip',i,`${s.players[i].name} FLIP 7!`);for(let t of s.queue){if(t.c)s.discard.push(t.c);if(t.deferred)s.discard.push(...t.deferred.map(x=>x.c))}s.queue=[];s.pending=null;if(s.mode==='brutal')s.pending={t:'bonus',i};else{s.players[i].bonus+=15;finish(s)}return true}
function finish(s){if(s.between||s.over)return;let pts=s.players.map(p=>score(p,s.mode));s.players.forEach((p,i)=>{p.total+=pts[i];p.last=pts[i]});let mx=Math.max(...s.players.map(p=>p.total));s.over=mx>=200&&s.players.filter(p=>p.total===mx).length===1;s.between=!s.over;s.queue=[];s.pending=null;event(s,s.over?'win':'score',-1,s.over?`${s.players.find(p=>p.total===mx).name} 승리 · ${mx}점`:`라운드 정산 · ${pts.join(' / ')}`)}
function targets(s,mod=false){return s.players.map((p,i)=>i).filter(i=>s.mode==='base'?s.players[i].status==='active':s.players[i].status!=='bust'||(mod&&s.mode==='brutal'))}
function draw(s,i,r,batch){let p=s.players[i];if(p.status==='bust')return;let c=take(s,r);if(!c)return;event(s,'draw',i,`${p.name} · ${label(c)}`,c);if(num(c)){p.cards.push(c);received(s,i,c)}else if(c.k==='m'&&s.mode==='base')p.cards.push(c);else if(c.t==='chance'&&!has(p,'chance'))p.cards.push(c);else if(batch&&c.t!=='chance')batch.deferred.push({t:'effect',i,c});else s.queue.unshift({t:'effect',i,c});flipCheck(s)}
function pump(s,r){if(s.pending||s.over||s.between)return;let t=s.queue.shift();if(!t){if(!s.players.some(p=>p.status==='active')){finish(s);return}let loops=0;while(s.players[s.turn].status!=='active'&&loops++<s.players.length)s.turn=(s.turn+1)%s.players.length;s.pending={t:'turn',i:s.turn};return}let p=s.players[t.i];if(t.t==='draw'){draw(s,t.i,r);return}if(t.t==='batch'){if(p.status==='bust'){for(let x of t.deferred)s.discard.push(x.c);return}if(t.left>0){t.left--;s.queue.unshift(t);draw(s,t.i,r,t);return}s.queue.unshift(...t.deferred);return}if(t.t==='stay'){if(p.status==='active'){p.status='stay';event(s,'stay',t.i,`${p.name} 강제 종료`)}return}if(t.t==='effect'){let c=t.c;if(c.t==='chance'){let eligible=targets(s).filter(i=>!has(s.players[i],'chance'));if(!eligible.length){s.discard.push(c);return}s.pending={t:'effect',i:t.i,c};return}if(!effectMoves(s,t.i,c).length){s.discard.push(c);event(s,'discard',t.i,`${label(c)} · 대상 없음`);return}s.pending={t:'effect',i:t.i,c}}}
function effectMoves(s,i,c){let ts=targets(s,c.k==='m');if(c.k==='m')return ts.map(j=>({t:'target',j}));if(c.t==='chance')return ts.filter(j=>!has(s.players[j],'chance')).map(j=>({t:'target',j}));if(['freeze','three','one','four'].includes(c.t))return ts.map(j=>({t:'target',j}));if(c.t==='steal')return ts.filter(j=>ts.some(k=>k!==j&&s.players[k].cards.length)).map(j=>({t:'target',j}));if(c.t==='discard')return ts.some(j=>s.players[j].cards.length)?ts.map(j=>({t:'target',j})):[];if(c.t==='swap')return ts.filter(j=>ts.filter(k=>s.players[k].cards.length).length>=2).map(j=>({t:'target',j}));return []}
function legal(s){let q=s.pending;if(!q)return [];let i=q.i,p=s.players[i];if(q.t==='turn')return has(p,'zero')?[{t:'hit'}]:[{t:'hit'},{t:'stay'}];if(q.t==='effect')return effectMoves(s,i,q.c);if(q.t==='bonus')return s.players.map((p,j)=>({t:'bonus',j}));let ts=targets(s),a=[];if(q.t==='steal'||q.t==='discard'){for(let j of ts)if(q.t!=='steal'||j!==i)for(let c of s.players[j].cards)a.push({t:'card',j,id:c.id})}if(q.t==='swap')for(let j of ts)for(let k of ts)if(j<k)for(let c of s.players[j].cards)for(let d of s.players[k].cards)a.push({t:'swap',j,k,id:c.id,id2:d.id});return a}
function remove(p,id){let j=p.cards.findIndex(c=>c.id===id);return p.cards.splice(j,1)[0]}
function apply(s,m){let q=s.pending;if(!q||!legal(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('illegal move');let i=q.i,p=s.players[i];s.pending=null;if(q.t==='turn'){s.turn=(i+1)%s.players.length;if(m.t==='stay'){p.status='stay';event(s,'stay',i,`${p.name} 멈춤 · ${score(p,s.mode)}점`)}else s.queue.unshift({t:'draw',i});return}if(q.t==='bonus'){s.players[m.j].bonus+=m.j===i?15:-15;finish(s);return}if(q.t==='effect'){let c=q.c,j=m.j,o=s.players[j];event(s,'action',i,`${p.name} → ${o.name} : ${label(c)}`,c,j);if(c.k==='m'||c.t==='chance'){o.cards.push(c);return}s.discard.push(c);if(c.t==='freeze'){o.status='stay';return}if(c.t==='one'){s.queue.unshift({t:'draw',i:j},{t:'stay',i:j});return}if(c.t==='three'||c.t==='four'){s.queue.unshift({t:'batch',i:j,left:c.t==='three'?3:4,deferred:[]});return}s.pending={t:c.t,i:j,source:i};return}if(q.t==='discard'){s.discard.push(remove(s.players[m.j],m.id));event(s,'discard',m.j,`${p.name}, ${s.players[m.j].name} 카드 제거`);check(s,m.j)}else if(q.t==='steal'){let c=remove(s.players[m.j],m.id);p.cards.push(c);received(s,i,c);event(s,'action',i,`${p.name}, ${label(c)} 훔침`);check(s,m.j)}else if(q.t==='swap'){let a=s.players[m.j],b=s.players[m.k],c=remove(a,m.id),d=remove(b,m.id);a.cards.push(d);b.cards.push(c);received(s,m.j,d);received(s,m.k,c);event(s,'action',i,`${a.name} ${label(c)} ↔ ${b.name} ${label(d)}`)}flipCheck(s)}
// Only public composition, never deck order. Opponent forecasts are estimated from exposed score, position and active status.
function forecast(s,i){let p=s.players[i],v=score(p,s.mode);return p.total+v+(p.status==='active'?Math.max(0,19-v*.48):0)}
function race(s,i){let p=s.players[i],op=s.players.map((o,j)=>j===i?-Infinity:forecast(s,j)),opp=Math.max(...op),locked=Math.max(...s.players.map((o,j)=>j!==i&&o.status!=='active'?o.total+score(o,s.mode):-Infinity)),threshold=Math.max(200,opp+1),gap=opp-(p.total+score(p,s.mode));return{opp,locked,threshold,gap,urgent:opp>=180&&gap>=0}}
function objective(s,i,v,raceInfo=race(s,i)){let p=s.players[i],mine=p.total+v,{opp,locked}=raceInfo;let future=Math.max(0,200-Math.max(mine,opp));let spread=8+Math.min(45,future*.32);let win=1/(1+Math.exp((opp-mine)/spread));if(locked>=200&&mine<=locked)win*=.035;return win+Math.min(mine,200)*.0006*(locked>=200?.08:1)+(mine>=200&&mine>opp?.19:0)}
function groupsOf(pool){let m=new Map();for(let c of pool){let k=c.k+c.t+c.v;if(!m.has(k))m.set(k,{c,n:0});m.get(k).n++}return [...m.values()]}
function estimate(s,i,pool,p,depth){let g=groupsOf(pool),info=race(s,i);const util=v=>objective(s,i,v,info);function walk(p,d,left){let stay=util(score(p,s.mode));if(!left||!d)return stay;let sum=0;for(let a of g){if(!a.n)continue;let c=a.c,q={...p,cards:p.cards.slice()},val,w=a.n;a.n--;if(c.k==='n'){q.cards=c.t==='unlucky'?[c]:[...q.cards,c];if(duplicate(q)){if(has(q,'chance')){q.cards=q.cards.slice(0,-1).filter(x=>x.t!=='chance')}else q.status='bust'}if(q.status==='bust')val=util(0);else if(count(q)>=7){q.bonus=15;val=util(score(q,s.mode))}else{val=util(score(q,s.mode));if(d>1)val=Math.max(val,walk(q,d-1,left-1))}}else if(c.k==='m'&&s.mode==='base'){q.cards.push(c);val=util(score(q,s.mode));if(d>1)val=Math.max(val,walk(q,d-1,left-1))}else{val=stay+(s.mode==='base'?.008:.018);if(c.t==='chance'&&!has(q,'chance')&&d>1){q.cards.push(c);val=Math.max(val,walk(q,d-1,left-1))}}a.n++;sum+=val*w}return sum/left}return walk(p,depth,pool.length)}
function traits(p){return {skill:5,risk:5,patience:5,aggression:5,bluff:5,targetMode:'none',...(p.traits||{})}}
function affinity(p,o){let rel=(p.relations||[]).find(x=>x.id===o.characterId);return rel?rel.type==='rival'?1:rel.type==='ally'?-(rel.strength||1):rel.type==='friend'?-.5:0:0}
function bustRisk(s,p){let pool=s.pool;if(!pool.length||has(p,'chance'))return 0;return pool.filter(c=>num(c)&&c.t!=='unlucky'&&p.cards.filter(x=>num(x)&&x.v===c.v).length>=(c.v===13&&(has(p,'lucky')||c.t==='lucky')?2:1)).length/pool.length}
function decide(s,r,style){let q=s.pending,ms=legal(s);if(!ms.length)throw Error('no legal');let i=q.i,p=s.players[i],me=score(p,s.mode),tr=traits(p),info=race(s,i);if(ms.length===1)return{move:ms[0],reason:q.t==='turn'?'forced':'action',info};if(q.t==='turn'&&tr.skill<=5){const n=count(p),risk=tr.risk??5,pat=tr.patience??5;
 // Approximate visible risk; low skill never evaluates the complete remaining card composition.
 const threshold=Math.max(2,Math.min(7,3.5+(risk-5)*.25-(pat-5)*.14+(tr.skill-2)*.16));
 const behind=tr.skill>=4&&info.urgent&&info.gap>me;
 const limit=threshold+(behind?.8:0)+(has(p,'chance')?.8:0)+(r()-.5)*1.5;
 const hit=n<limit&&(me<Math.max(10,20+(risk-5)*3+(pat-5)*-1.5+(behind?20:0))||n<=2);
 const move=ms.find(m=>m.t===(hit?'hit':'stay'));return {move,reason:hit?(behind?'chase':'hit'):'stay',info};
 }if(q.t==='turn'){let safe=objective(s,i,me,info),hit=estimate(s,i,s.pool,p,tr.skill>=6?2:1),bias=((tr.risk-5)*.006-(tr.patience-5)*.003)+(typeof style==='number'?style*.08:0);let risk=bustRisk(s,p),projected=p.total+me,urgent=info.urgent;let move=hit+.009+bias+(urgent?.025:0)>safe?'hit':'stay';// If a banked opponent can end the game, staying behind cannot win.
if(info.locked>=200&&projected<=info.locked&&s.pool.length)move='hit';else if(urgent&&info.gap>10&&count(p)<=4&&risk<.65)move='hit';else if(projected>=200&&info.gap<-Math.max(8,(10-tr.skill)*2)&&s.mode==='base')move='stay';else if(me<=7&&count(p)<=2)move='hit';return{move:ms.find(m=>m.t===move),reason:move==='hit'?(urgent?'chase':'hit'):'stay',info:{...info,risk,safe,hit,projected}}}
if(q.t==='bonus'){let best=-Infinity,bm=ms[0];for(let m of ms){let mine=p.total+me+(m.j===i?15:0),opp=Math.max(...s.players.map((o,j)=>j===i?-Infinity:o.total+score(o,s.mode)-(m.j===j?15:0))),v=(mine>=200&&mine>opp?1000:0)+(mine-opp)*2+mine*.15;if(v>best){best=v;bm=m}}return{move:bm,reason:'action',info}}
let best=-Infinity,bm=ms[0];for(let m of ms){let val=0;if(q.t==='effect'){let j=m.j,o=s.players[j],th=forecast(s,j),v=score(o,s.mode),risk=bustRisk(s,o),relationship=affinity(p,o),targetBias=((o.human||o.remote)&&tr.targetMode==='human'?8:0)+(tr.targetMode==='leader'&&th>=info.opp-1?8:0)+relationship*3;let harmful=true;if(q.c.t==='chance'){harmful=false;val=j===i?120: -th;}else if(q.c.k==='m')val=j===i?-120:th+v*.6;else if(q.c.t==='freeze')val=j===i?(info.gap<0&&me>24?100:-50):th+Math.max(0,35-v)*2-(th>=200?90:0);else if(['three','four','one'].includes(q.c.t)){let k=q.c.t==='three'?3:q.c.t==='four'?4:1,br=1-Math.pow(1-risk,k);val=j===i?(info.urgent||me<12?70:25)-br*(40+me):th*.65+br*(70+v)-Math.max(0,5-count(o))*7;}else if(q.c.t==='steal'){let others=targets(s).filter(k=>k!==j).flatMap(k=>s.players[k].cards);let possible=others.filter(c=>!num(c)||!o.cards.some(x=>num(x)&&x.v===c.v));val=j===i? (possible.length?150:-150):possible.length? -th:th+100}else {harmful=false;val=j===i?150:-th}if(j!==i)val+=(harmful?1:-1)*targetBias+(harmful?(tr.aggression-5)*1.2:0)}else{let x=clone(s);try{apply(x,m);let ownAfter=x.over||x.between?x.players[i].total-p.total:score(x.players[i],s.mode);let mine=ownAfter-me;let damage=s.players.reduce((a,o,j)=>j===i?a:a+(score(o,s.mode)-(x.over||x.between?x.players[j].total-o.total:score(x.players[j],s.mode)))*(.4+forecast(s,j)/200),0);val=mine*1.4+damage+(x.flip===i?100:0)-(x.players[i].status==='bust'&&p.status!=='bust'?110:0)}catch(e){val=-1e9}}val+=r()*.001;if(val>best){best=val;bm=m}}return{move:bm,reason:q.t==='effect'&&q.c.t==='chance'&&bm.j!==i?'assist':'attack',info}}
return{create,start,pump,apply,legal,decide,score,count,label,deck,rng,forecast,objective,estimate,clone,duplicate,check,race,bustRisk};})();

const MODES={base:"기본판",vengeance:"WITH A VENGEANCE",brutal:"BRUTAL"};
const meta={id:"flip7",name:"플립 7",version:"0.4.2",net:{guests:1,multiGuests:3},players:{min:3,max:6},minutes:20,campaign:null,autosave:{schema:1}};
function newGame({players,options={},rng}){
  const mode=Object.hasOwn(MODES,options.mode)?options.mode:"base";
  const s=F7.create(mode,players.length,()=>rng.next(),players.slice(1).map(p=>({id:p.characterId,name:p.name||p.characterId,color:p.color,initial:p.initial})));
  s.players.forEach((p,i)=>Object.assign(p,{seat:i,human:!!players[i].human,remote:!!players[i].remote,characterId:players[i].characterId||null,name:players[i].name||(players[i].human?"나":players[i].characterId||"AI "+i)}));
  s.lastCard=null;s.stats={flips:s.players.map(()=>0),busts:s.players.map(()=>0)};return s;
}
function currentSeat(s){return s.pending?.i??(s.between?(s.players.find(p=>p.human)?.seat??0):s.queue?.[0]?.i??s.turn)}
function isOver(s){return s.over}
function legalMoves(s){if(s.over)return [];if(s.between)return [{t:"next"}];return s.pending?F7.legal(s):[{t:"advance"}]}
function applyMove(s,m,rng){
  if(!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error("illegal move");
  s.events=[];if(m.t==="next")F7.start(s);else if(m.t==="advance")F7.pump(s,()=>rng.next());else F7.apply(s,m);
  for(const e of s.events){if(e.type==="draw")s.lastCard=e.card;if(e.type==="flip")s.stats.flips[e.seat]++;if(e.type==="bust")s.stats.busts[e.seat]++;}
}
function botChoose(s,traits,rng,info={}){
  const ms=legalMoves(s);if(ms.length===1)return {move:ms[0],reason:"forced"};
  if(traits?.random)return {move:rng.pick(ms),reason:"random"};
  const i=currentSeat(s),p=s.players[i];const projected={...s,players:s.players.map((o,j)=>j!==i?o:{...o,traits,relations:[...(info.rivalSeats||[]).map(k=>({id:s.players[k]?.characterId,type:"rival"})),...(info.allySeats||[]).map(a=>({id:s.players[a.seat]?.characterId,type:"ally",strength:a.strength}))]})};
  return F7.decide(projected,()=>rng.next());
}
function result(s){const totals=s.players.map(p=>p.total);return {ranking:s.players.map((p,seat)=>({seat,rank:1+totals.filter(v=>v>p.total).length,score:p.total})),summary:MODES[s.mode]+" · "+s.round+"라운드 · "+Math.max(...totals)+"점",detail:{mode:s.mode,rounds:s.round,flips:s.stats.flips,busts:s.stats.busts}}}

const CSS7="\n.g-flip7{--f7-gold:#eaca7e;--f7-panel:#142d2b;--f7-border:#547267;color:#f7ecd9;background:radial-gradient(ellipse at 50% 35%,#174739,#101d1e 90%);background-size:cover;background-position:center;box-sizing:border-box;min-height:calc(100dvh - 65px);padding:10px;font:14px var(--fk,sans-serif);width:100%}\n.g-flip7.f7-vengeance{--f7-panel:#382428;--f7-border:#83545a;background:radial-gradient(ellipse at 50% 35%,#542e33,#1b161c 90%);background-size:cover;background-position:center}\n.g-flip7 *{box-sizing:border-box}.g-flip7 .f7-panel{display:flex;flex-direction:column;gap:8px;min-width:0;max-width:1500px;margin:auto}.g-flip7 button{color:inherit;font:inherit;font-weight:700;min-height:44px;border:1px solid #687d75;background:#253e3d;border-radius:9px;padding:8px;cursor:pointer;touch-action:manipulation}.g-flip7 button:disabled{opacity:.4;cursor:default}.g-flip7 .f7-primary{background:var(--f7-gold);color:#292517;border-color:#f1d999}.g-flip7 .f7-top{display:flex;gap:6px;justify-content:space-between;align-items:center;flex-wrap:wrap;font-size:12px}.g-flip7 .f7-top b{color:var(--f7-gold);font-family:var(--fd,sans-serif)}.g-flip7 .f7-opponents{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.g-flip7 .f7-seat{background:var(--f7-panel);border:1px solid var(--f7-border);border-radius:11px;padding:6px;min-width:0;position:relative}.g-flip7 .f7-seat.f7-active{border-color:var(--f7-gold);box-shadow:0 0 0 1px var(--f7-gold),0 0 14px #d6b96035}.g-flip7 .f7-bust .f7-cards{opacity:.45;filter:saturate(.4)}.g-flip7 .f7-head{display:flex;gap:5px;align-items:center;min-width:0}.g-flip7 .f7-avatar{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none}.g-flip7 .f7-who{flex:1;min-width:0;line-height:1.2;font-size:11px;overflow-wrap:anywhere}.g-flip7 .f7-who small{display:block;font-size:9px;color:#c1c9bf}.g-flip7 .f7-total{font:800 14px var(--fd,sans-serif);color:var(--f7-gold);white-space:nowrap}.g-flip7 .f7-progress{height:4px;background:#0005;border-radius:4px;overflow:hidden;margin:5px 0}.g-flip7 .f7-progress i{display:block;background:var(--f7-gold);height:100%}.g-flip7 .f7-cards{display:flex;flex-wrap:wrap;align-items:center;gap:3px;min-height:36px}.g-flip7 .f7-card,.g-flip7 .f7-pile{display:inline-flex;position:relative;isolation:isolate;width:26px;aspect-ratio:5/7;flex:none;align-items:center;justify-content:center;border:1px solid #f7e9bd;border-radius:4px;background:#f9e9c2;color:#222b39;overflow:hidden;font:900 16px var(--fd,sans-serif)}.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"2\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"6\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"10\"]{background:#b9dce4}.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"3\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"7\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"11\"]{background:#e9b5a9}.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"4\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"8\"],.g-flip7 .f7-card:not(.f7-has-frame)[data-v=\"12\"]{background:#c6e4ca}.g-flip7 .f7-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;z-index:-1}.g-flip7 .f7-digits{display:flex;justify-content:center;align-items:center;max-width:90%;height:62%;line-height:1}.g-flip7 .f7-glyph{min-width:0;max-width:80%;height:100%;object-fit:contain;flex:1 1 0}.g-flip7 .f7-card.f7-special{flex-direction:column;font-size:8px;text-align:center;line-height:1.1;padding:2px}.g-flip7 .f7-special .f7-digits{height:40%;font-size:14px}.g-flip7 .f7-icon{width:78%;max-height:58%;object-fit:contain}.g-flip7 .f7-special small{font-size:6px}.g-flip7 .f7-mod{font-size:12px}.g-flip7 .f7-stat{font-size:10px;color:#e5d7ae;margin-top:5px}.g-flip7 .f7-speech{margin-top:5px;padding:5px;border-radius:6px;background:#f4e4c2;color:#312f2a;font-size:11px;overflow-wrap:anywhere;line-height:1.3}.g-flip7 .f7-middle{display:flex;align-items:center;gap:9px;min-height:88px;padding:7px;border-radius:12px;background:#10272585;text-align:center}.g-flip7 .f7-middle>div:first-child,.g-flip7 .f7-middle>div:nth-child(2){flex:none}.g-flip7 .f7-middle small{font-size:10px;color:#c1c9bf}.g-flip7 .f7-pile,.g-flip7 .f7-latest{width:48px;font-size:25px}.g-flip7 .f7-pile{background:#183a48;color:#f7db8c;border:2px solid #ad966a}.g-flip7 .f7-empty{opacity:.35}.g-flip7 .f7-message{flex:1;min-width:0;text-align:left;overflow-wrap:anywhere;font-size:12px;line-height:1.3}.g-flip7 .f7-speaker{color:var(--f7-gold)}.g-flip7 .f7-reaction{font-size:10px;color:#e3c27f}.g-flip7 .f7-mine .f7-card{width:39px;font-size:24px}.g-flip7 .f7-mine .f7-special{font-size:9px}.g-flip7 .f7-mine .f7-mod{font-size:15px}.g-flip7 .f7-actionwrap{padding:7px;border:1px solid var(--f7-border);background:#102725f0;border-radius:10px;position:sticky;bottom:0;z-index:4}.g-flip7 .f7-actionwrap>button{width:100%}.g-flip7 .f7-actions{display:flex;flex-wrap:wrap;gap:6px}.g-flip7 .f7-actions button{flex:1 1 43%;min-width:0;font-size:13px}.g-flip7 .f7-prompt,.g-flip7 .f7-banner{text-align:center;color:var(--f7-gold);font-weight:700;padding:6px}.g-flip7 .f7-endtable div{display:flex;justify-content:space-between;padding:4px;border-bottom:1px solid #fff2}.g-flip7 .f7-log{font-size:11px;max-height:65px;overflow:auto;line-height:1.45;background:#11232190;padding:6px;border-radius:7px}.g-flip7 .f7-setup{display:grid;gap:10px;width:min(100%,460px);margin:6vh auto;padding:18px;background:var(--f7-panel);border-radius:12px}.g-flip7 .f7-setup h2{font-family:var(--fd,sans-serif);margin:0;color:var(--f7-gold)}.g-flip7 .f7-setup p{line-height:1.5}\n@media(min-width:760px){.g-flip7{padding:18px}.g-flip7 .f7-panel{gap:14px}.g-flip7 .f7-opponents{grid-template-columns:repeat(3,minmax(0,1fr))}.g-flip7 .f7-seat{padding:12px}.g-flip7 .f7-card{width:43px;font-size:27px}.g-flip7 .f7-special{font-size:12px}.g-flip7 .f7-special small{font-size:8px}.g-flip7 .f7-mine,.g-flip7 .f7-actionwrap{width:min(100%,800px);margin:auto}.g-flip7 .f7-mine .f7-card{width:58px;font-size:34px}.g-flip7 .f7-mine .f7-special{font-size:13px}.g-flip7 .f7-pile,.g-flip7 .f7-latest{width:75px}.g-flip7 .f7-middle{min-height:150px;justify-content:center}.g-flip7 .f7-message{max-width:440px;font-size:16px}.g-flip7 .f7-who{font-size:15px}.g-flip7 .f7-total{font-size:22px}.g-flip7 .f7-stat,.g-flip7 .f7-speech{font-size:13px}}\n@media(max-width:390px){.g-flip7{padding:6px}.g-flip7 .f7-seat{padding:5px}.g-flip7 .f7-avatar{width:25px;height:25px}.g-flip7 .f7-total{font-size:12px}.g-flip7 .f7-who{font-size:10px}.g-flip7 .f7-card{width:23px}.g-flip7 .f7-mine .f7-card{width:37px}}\n";

// Public projection: dealt cards are face-up, but deck, pool, queue and internal traits never leave the host.
function viewFor(s,seat){
 if(!s||s.lobby)return {lobby:true};
 const card=c=>c?{id:c.id,k:c.k,t:c.t,v:c.v}:null;
 const q=s.pending;
 return {mode:s.mode,round:s.round,dealer:s.dealer,turn:s.turn,between:s.between,over:s.over,flip:s.flip,
  deckCount:s.deck.length,lastCard:card(s.lastCard),netStep:s.netStep||0,netBusy:!!s.netBusy,disconnected:s.disconnected??null,disconnectedSeats:(s.disconnectedSeats||[]).slice(),
  players:s.players.map(p=>({seat:p.seat,name:p.name,characterId:p.characterId,human:p.seat===seat,remote:!!p.remote,total:p.total,cards:p.cards.map(card),status:p.status,bonus:p.bonus,bustIds:(p.bustIds||[]).slice(),last:p.last??0})),
  pending:q?{t:q.t,i:q.i,...(q.c?{c:card(q.c)}:{}),...(q.source!==undefined?{source:q.source}:{})}:null,
  events:s.events.map(e=>({type:e.type,seat:e.seat,msg:e.msg,card:card(e.card),target:e.target??null})),
  log:s.log.slice(0,30),stats:F7.clone(s.stats)};
}
function validNetMove(s,seat,m){
 if(!s||s.lobby||s.over||s.between||s.netBusy||!s.pending||s.pending.i!==seat||!s.players[seat]?.remote||!m||typeof m!=="object")return false;
 return legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m));
}
function mount(container,ctx){
 const root=document.createElement("section");root.className="g-flip7";container.append(root);
 const style=document.createElement("style");style.textContent=CSS7+"\n/* UI-UPGRADE 3 — game show stage, with red revenge variant */\n.g-flip7{--f7-stage:#285747;--f7-edge:#c8a668;--f7-desk:#17362d;font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif))}\n.g-flip7.f7-vengeance{--f7-stage:#63373c;--f7-edge:#cf986a;--f7-desk:#39242c}\n.g-flip7 .f7-panel{max-width:none;gap:10px}\n.g-flip7 .f7-top{background:linear-gradient(105deg,var(--f7-stage),var(--f7-desk));border:1px solid var(--f7-edge);border-bottom:4px double var(--f7-edge);padding:8px 10px}\n.g-flip7 .f7-top b{font:900 clamp(22px,2.6vw,44px)/1 var(--ufd,var(--fd,Georgia,serif));letter-spacing:.045em;color:#ffe4a6;text-shadow:0 2px #181b1a}\n.g-flip7 .f7-round,.g-flip7 .f7-remain{background:#0f181a99;border:1px solid var(--f7-edge);padding:5px 8px;font-variant-numeric:tabular-nums}\n.g-flip7 .f7-seat{background:linear-gradient(140deg,var(--f7-stage),var(--f7-panel));border:1px solid var(--f7-border);border-top:3px solid var(--f7-edge);border-radius:5px;box-shadow:0 3px 0 #111b1a,0 5px 8px #0004}\n.g-flip7 .f7-seat.f7-active{border-color:#ffda87;box-shadow:0 0 0 2px #ffda87,0 3px 0 #101817}\n.g-flip7 .f7-avatar{border-radius:4px;border:1px solid var(--f7-edge)}.g-flip7 .f7-avatar .av{width:100%!important;height:100%!important}\n.g-flip7 .f7-total{font-family:var(--ufd,var(--fd,Georgia,serif));font-variant-numeric:tabular-nums;color:#ffe5a7}\n.g-flip7 .f7-progress{height:7px;border:1px solid var(--f7-edge);border-radius:2px;background:#101b18}\n.g-flip7 .f7-progress i{background:linear-gradient(90deg,#ba8e41,#ffe69a)}\n.g-flip7 .f7-middle{border:1px solid var(--f7-edge);border-bottom:5px solid #161c19;border-radius:5px;background:radial-gradient(ellipse at 30% 40%,var(--f7-stage),var(--f7-desk));box-shadow:inset 0 0 0 3px #0003,0 4px 10px #0006;padding:10px}\n.g-flip7 .f7-message{border-left:3px solid var(--f7-edge);padding:8px;background:#0003}.g-flip7 .f7-speaker{font-weight:900;letter-spacing:.06em}.g-flip7 .f7-decision,.g-flip7 .f7-reaction{color:#ffe4ae}\n.g-flip7 .f7-card,.g-flip7 .f7-pile{border-radius:4px;box-shadow:0 2px 0 #b9a37b,0 4px 4px #0005}\n.g-flip7 .f7-bust .f7-head{border-bottom:3px solid #d77462}.g-flip7 .f7-bust .f7-cards{opacity:.55}\n.g-flip7 .f7-mine{width:100%;margin:0;border:2px solid var(--f7-edge)}\n.g-flip7 .f7-actionwrap{border-radius:4px;border:1px solid var(--f7-edge);width:100%;margin:0;background:var(--f7-desk)}\n.g-flip7 button{border-radius:4px;border:1px solid #ac9c72;border-bottom:4px solid #343e32;background:linear-gradient(#536b55,#294538)}\n.g-flip7 .f7-primary{background:linear-gradient(#ffe39b,#d8a84f);border-color:#ffe5aa;border-bottom-color:#8d612b;color:#302519}\n.g-flip7 .f7-actionwrap button:focus-visible,.g-flip7 .f7-setup button:focus-visible{outline:3px solid #fff0ac;outline-offset:2px}\n.g-flip7 .f7-log{border:1px solid var(--f7-border);border-left:4px solid var(--f7-edge);border-radius:3px}\n.g-flip7 .f7-setup{border-radius:5px;border:1px solid var(--f7-edge);border-bottom:5px solid #101817}\n@media(min-width:1000px){.g-flip7 .f7-panel:not(:has(.f7-setup)){display:grid;grid-template-columns:minmax(250px,1fr) minmax(0,1.2fr);grid-template-areas:'top top' 'opp mid' 'opp mine' 'opp actions' 'log log';align-items:start}.g-flip7 .f7-top{grid-area:top}.g-flip7 .f7-opponents{grid-area:opp;grid-template-columns:repeat(2,minmax(0,1fr))}.g-flip7 .f7-middle{grid-area:mid;min-height:180px}.g-flip7 .f7-mine{grid-area:mine}.g-flip7 .f7-actionwrap{grid-area:actions;position:static}.g-flip7 .f7-log{grid-area:log}.g-flip7 .f7-pile,.g-flip7 .f7-latest{width:clamp(80px,10vw,145px)}.g-flip7 .f7-mine .f7-card{width:clamp(64px,5.4vw,106px);font-size:clamp(30px,3vw,56px)}.g-flip7 .f7-seat:not(.f7-mine) .f7-card{width:clamp(37px,3vw,58px)}.g-flip7 .f7-avatar{width:44px;height:44px}.g-flip7 .f7-total{font-size:clamp(22px,2vw,38px)}}\n@media(max-width:999px){.g-flip7 .f7-top{order:0}.g-flip7 .f7-middle{order:1}.g-flip7 .f7-mine{order:2}.g-flip7 .f7-actionwrap{order:3;position:static}.g-flip7 .f7-opponents{order:4}.g-flip7 .f7-log{order:5}.g-flip7 .f7-pile,.g-flip7 .f7-latest{width:clamp(52px,16vw,90px)}.g-flip7 .f7-mine .f7-card{width:clamp(40px,12vw,67px)}}\n";style.textContent+="\n/* CLASSIC stage 5: game-scoped layout guards; card artwork stays independent. */\n[data-ui-theme] .g-flip7 [data-ui-role][hidden]{display:none!important}\n[data-ui-theme] .g-flip7 .f7-avatar[data-ui-role]{position:relative;display:grid;place-items:center;box-sizing:border-box;flex:none;border-radius:50%;padding:4px;overflow:visible;aspect-ratio:1}\n[data-ui-theme] .g-flip7 .f7-avatar[data-ui-role]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;margin:0!important;border-radius:50%;overflow:hidden}\n[data-ui-theme] .g-flip7 .f7-middle[data-ui-role]:not(#_):not(#_){min-width:0;max-width:100%;isolation:auto}\n[data-ui-theme] .g-flip7 [data-ui-role=\"panel-player\"]:not(#_):not(#_){min-width:0;isolation:auto}\n[data-ui-theme] .g-flip7 [data-ui-role=\"counter-score\"]:not(#_):not(#_),[data-ui-theme] .g-flip7 [data-ui-role=\"counter-resource\"]:not(#_):not(#_){padding:3px 6px;min-height:24px;max-width:100%;font-variant-numeric:tabular-nums}\n[data-ui-theme] .g-flip7 [data-ui-role^=\"button-\"]:not(#_):not(#_){padding:5px 9px;min-height:44px;max-width:100%}\n[data-ui-theme] .g-flip7 [data-ui-role=\"panel-modal\"]:not(#_):not(#_){max-width:100%;overflow:auto}\n[data-ui-theme] .g-flip7 .f7-seat.f7-active[data-ui-role]{outline:2px solid var(--uik-accent);outline-offset:-2px}\n[data-ui-theme] .g-flip7 .f7-seat.f7-bust[data-ui-role]{outline:1px solid #d77462;outline-offset:-2px}\n[data-ui-theme] .g-flip7 .f7-total[data-ui-role]:not(#_):not(#_){flex:none}\n[data-ui-theme] .g-flip7 .f7-actionwrap{min-width:0}\n[data-ui-theme] .g-flip7 .f7-actions{flex-wrap:wrap}\n@media(max-width:650px){[data-ui-theme] .g-flip7 .f7-seat[data-ui-role]:not(#_):not(#_){padding:5px}[data-ui-theme] .g-flip7 .f7-avatar[data-ui-role]{width:32px;height:32px;padding:3px}[data-ui-theme] .g-flip7 .f7-total[data-ui-role]:not(#_):not(#_){font-size:18px}}\n";root.append(style);
 // Dialogue has no seat or board layout footprint. Reuse the center message area beside the cards.
 style.textContent+=`
.g-flip7 .f7-message{position:relative;flex:1;min-width:0;align-self:stretch;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden}
.g-flip7 .f7-message .f7-decision{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.3!important;block-size:2.6em;flex:none;overflow:hidden;overflow-wrap:anywhere}
.g-flip7 .f7-log.f7-dialogue-log{position:relative;box-sizing:border-box;block-size:65px;min-block-size:65px;max-block-size:65px;overflow:hidden!important;flex:none}
.g-flip7 .f7-history{height:100%;min-width:0;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}
.g-flip7 .f7-message .f7-floating-speech{position:absolute!important;inset:3px 4px auto;z-index:2;box-sizing:border-box;margin:0!important;min-width:0;min-height:0!important;max-width:calc(100% - 8px);max-height:calc(100% - 44px);padding:4px 6px!important;overflow:hidden;pointer-events:none;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow-wrap:anywhere;font-size:12px;line-height:1.3}
.g-flip7 .f7-message .f7-floating-speech[hidden]{display:none!important}
.g-flip7 .f7-floating-speech .f7-speaker{color:inherit!important;font-size:inherit;font-weight:800;letter-spacing:0;margin-right:.5em}
.g-flip7 .f7-floating-speech .f7-line{font-size:inherit;line-height:inherit}
@media(min-width:1000px){.g-flip7 .f7-log.f7-dialogue-log{block-size:100px;min-block-size:100px;max-block-size:100px}}
`;
 style.textContent+=MOBILE_FLIP7_CSS+FLIP7_TABLE_REFERENCE_CSS+FLIP7_OPEN_ART_CSS+FLIP7_VIEWPORT_CSS+FLIP7_ROUND_SURFACE_CSS+FLIP7_DECK_ART_CSS+FLIP7_PRESET_ONE_CSS+FLIP7_TABLET_CSS;
 const panel=document.createElement("div");panel.className="f7-panel";root.append(panel);
 const v3=ctx.themeV3?.numbers?createFlip7V3View(root,panel,ctx.themeV3):null;
 const fx=ctx.fx?ctx.fx.scope(root):new Proxy({}, {get:(_,k)=>k==="rect"?()=>null:k==="material"||k==="lock"?()=>()=>{}:()=>Promise.resolve()});
 const net=ctx.net||null,host=net?.role==="host",guest=net?.role==="guest",offs=[];
 const players=ctx.players,human=guest?net.seat:(players.find(p=>p.human)?.seat??0);
 const remote=i=>host&&net.isRemote(i),person=i=>i===human||remote(i)||(guest&&players[i]?.remote);
 let waiting=false,lost=false,guestRev=-1,guestStep=-1,guestEnd=null,guestPlaying=false,guestEvents=[],notice="";

 let s=guest?null:ctx.resumeState||null,busy=false,dead=false,done=false,tick=null,first=null,latestKey="",revealCard=null,actionsKey="",speech={},speechOrder=[],lastSpeech={},speechTimers={},speechLog=[],decision="",speaker="딜러",line="",reaction="",materialOff=()=>{};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const el=q=>panel.querySelector(q), delay=ms=>ctx.delay?.(ms)??ms;
 const artCache=new Map();function art(k){if(!artCache.has(k))artCache.set(k,ctx.art?.(k)?.[0]||"");return artCache.get(k)}
 const url=k=>art(k), image=(k,cls)=>url(k)?'<img class="'+cls+'" src="'+esc(url(k))+'" alt="" draggable="false">':"";
 const modeKey=(k)=>s.mode==="base"?k:k+"-vengeance";
 const name=i=>players[i]?.name||s?.players[i]?.name||"딜러";
 function save(){if(!s||guest)return;if(host){s.netBusy=busy;net.publish(s)}else if(!s.over)ctx.autosave?.(s)}
 function setText(q,t){const e=el(q);if(e&&e.textContent!==String(t))e.textContent=t}
 function card(c,big=false){
  if(!c)return '<span class="f7-card f7-latest f7-empty">?</span>';
  const special=c.k==="a"||c.k==="n"&&c.t!=="normal", frame=art(modeKey("frame"))||art("frame");
  const ic=special?image("icon-"+c.t,"f7-icon"):"";
  const text=F7.label(c), val=c.k==="n"?String(c.v):c.k==="m"?(c.t==="mul"?"×2":c.t==="div"?"÷2":(c.v>0?"+":"−")+Math.abs(c.v)):"";
  const op={"+":"plus","−":"minus","×":"multiply","÷":"divide"};
  const digits=val.split("").map(d=>image(op[d]?"op-"+op[d]:"digit-"+d,"f7-glyph")||esc(d)).join("");
  return '<span class="f7-card '+(big?'f7-latest ':'')+(special?'f7-special ':'')+(c.k==="m"?'f7-mod ':'')+(frame?'f7-has-frame ':'')+'" data-id="'+c.id+'" data-v="'+c.v+'" title="'+esc(text)+'" data-skin="card">'+(frame?'<img class="f7-frame" src="'+esc(frame)+'" alt="" draggable="false">':"")+(c.k==="a"?ic||'<b>'+esc(text)+'</b>':'<span class="f7-digits">'+digits+'</span>'+ (special?(ic||'<small>'+esc(text)+'</small>'):""))+'</span>';
 }
 function seatShell(i){const p=players[i];return '<section data-ui-role="panel-player" class="f7-seat '+(i===human?'f7-mine':'')+'" data-seat="'+i+'" data-skin="panel"><span class="f7-seat-watermark" aria-hidden="true"></span><div class="f7-head"><span data-ui-role="avatar-frame" class="f7-avatar" data-avatar="'+i+'"></span><div class="f7-who"><b>'+esc(name(i))+'</b><small class="f7-status"></small></div><strong data-ui-role="counter-score" class="f7-total"></strong></div><div class="f7-progress"><i></i></div><div class="f7-cards"></div><div class="f7-stat"></div><div class="f7-tablet-info" aria-label="공개 점수 현황"></div></section>'}
 function initBoard(){
  root.classList.toggle("f7-vengeance",s.mode!=="base");
  root.dataset.f7Opponents=String(players.length-1);
  const bg=art(modeKey("bg"))||art("bg");root.classList.toggle("f7-has-bg",!!bg);root.style.backgroundImage=bg?'url("'+bg.replace(/["\\\n\r]/g,"")+'")':'';
  const back=art(modeKey("back"))||art("back");
  panel.innerHTML='<div class="f7-top"><b>'+esc(MODES[s.mode])+'</b><span class="f7-round"></span><span class="f7-remain"></span></div><div class="f7-opponents">'+players.filter(p=>p.seat!==human).map(p=>seatShell(p.seat)).join("")+'</div><div data-ui-role="panel-standard" class="f7-middle"><div class="f7-deck-zone"><div class="f7-pile" data-skin="card">'+(back?'<img class="f7-frame" src="'+esc(back)+'" alt="" draggable="false">':"F7")+'</div><small>덱</small><div class="f7-reveal" hidden><div class="f7-last"></div></div></div><div class="f7-message"><div data-ui-role="bubble-speech" class="f7-speech f7-floating-speech" role="status" aria-live="polite" hidden><b class="f7-speaker"></b><span class="f7-line"></span></div><small class="f7-decision"></small></div></div><div class="f7-collection" role="status" aria-label="숫자 카드 수"><span>FLIP 7 · 숫자 카드</span><div class="f7-collection-track" aria-hidden="true">'+Array.from({length:7},()=>'<i></i>').join('')+'</div><b class="f7-collection-count">0 / 7</b></div>'+seatShell(human)+'<div class="f7-actionwrap"></div><details data-ui-role="panel-log" class="f7-log f7-dialogue-log" data-skin="panel" '+(matchMedia("(max-width:700px) and (orientation:portrait)").matches?"":"open")+'><summary>진행 기록</summary><div class="f7-history" tabindex="0" aria-label="플레이 기록"></div></details><section class="f7-tablet-log" aria-label="공개 진행 기록"><b>진행 기록</b><div class="f7-tablet-history" tabindex="0"></div></section>';
  for(const x of panel.querySelectorAll("[data-avatar]")){const i=+x.dataset.avatar,a=ctx.avatar?.(i,44);if(a)x.append(a);else{x.textContent=players[i]?.initial||"AI";x.style.background=players[i]?.color||"#536f62"}}
  v3?.board();latestKey="";revealCard=null;actionsKey="";
 }
 function desc(m){const q=s.pending;if(m.t==="target")return name(m.j)+" · "+F7.score(s.players[m.j],s.mode)+"점";if(m.t==="bonus")return m.j===q.i?"내게 +15점":name(m.j)+" −15점";if(m.t==="card")return name(m.j)+" · "+F7.label(s.players[m.j].cards.find(c=>c.id===m.id));if(m.t==="swap")return name(m.j)+" "+F7.label(s.players[m.j].cards.find(c=>c.id===m.id))+" ↔ "+name(m.k)+" "+F7.label(s.players[m.k].cards.find(c=>c.id===m.id2));return m.t}
 function actionHTML(){
  if(lost)return '<div class="f7-prompt">방장과 연결이 끊겼어.</div>';
  if(waiting)return '<div class="f7-prompt">방장 응답 기다리는 중…</div>';
  if(guest&&(s.netBusy||guestPlaying))return '<div class="f7-prompt">카드 처리 중…</div>';
  if(s.between&&guest)return '<div class="f7-round-summary"><div class="f7-banner">라운드 종료 · 방장이 다음 라운드를 시작해</div><div class="f7-endtable">'+s.players.slice().sort((a,b)=>b.total-a.total).map(p=>'<div data-settlement-seat="'+p.seat+'"><span class="f7-round-earned">'+esc(name(p.seat))+' · '+(p.last>=0?"+":"")+p.last+'</span><b>'+p.total+'점</b></div>') .join("")+'</div></div>';
  if(s.over||s.between)return '<div class="f7-round-summary"><div class="f7-banner">'+(s.over?"게임 종료":"라운드 종료")+'</div><div class="f7-endtable">'+s.players.slice().sort((a,b)=>b.total-a.total).map(p=>'<div data-settlement-seat="'+p.seat+'"><span class="f7-round-earned">'+esc(name(p.seat))+' · '+(p.last>=0?"+":"")+p.last+'</span><b>'+p.total+'점</b></div>').join("")+'</div></div>'+(s.over?"":'<button data-ui-role="button-primary" class="f7-primary f7-next-round" data-m="0" data-skin="button" '+(busy?"disabled":"")+'>'+(busy?"정산 중…":"다음 라운드")+'</button>');
  const q=s.pending;if(!q||q.i!==human||busy)return '<div class="f7-prompt">'+(q&&q.i!==human?esc(name(q.i))+" 생각 중…":"카드 처리 중…")+'</div>';
  const ms=legalMoves(s);if(q.t==="turn")return '<div class="f7-actions f7-turn-actions"><button data-ui-role="button-primary" class="f7-primary" data-m="0" data-skin="button">한 장 더 <small>HIT</small></button><button data-ui-role="button-secondary" data-m="1" data-skin="button" '+(ms.length<2?"disabled":"")+'>멈춤 <small>STAY</small></button></div>'+(ms.length<2?'<small>THE ZERO · 반드시 HIT</small>':"");
  if(q.t==="swap"&&first===null){const ids=[...new Set(ms.flatMap(m=>[m.id,m.id2]))];return '<div class="f7-prompt">교환할 첫 번째 카드 선택</div><div class="f7-actions">'+ids.map(id=>{const p=s.players.find(p=>p.cards.some(c=>c.id===id));return '<button data-ui-role="button-secondary" data-first="'+id+'">'+esc(name(p.seat)+" · "+F7.label(p.cards.find(c=>c.id===id)))+'</button>'}).join("")+'</div>'}
  return '<div class="f7-prompt">'+esc(q.t==="effect"?F7.label(q.c)+" · 받을 사람 선택":q.t==="bonus"?"FLIP 7 보너스 선택":q.t==="steal"?"훔칠 카드 선택":q.t==="swap"?"교환할 두 번째 카드 선택":"제거할 카드 선택")+'</div><div class="f7-actions">'+ms.map((m,i)=>q.t!=="swap"||m.id===first||m.id2===first?'<button data-ui-role="button-secondary" data-m="'+i+'">'+esc(desc(m))+'</button>':"").join("")+(q.t==="swap"?'<button data-ui-role="button-secondary" data-back>다시 선택</button>':"")+'</div>';
 }
 let standingTurn=null,standingRound=null;const standingStatuses=new Map();
 function renderReveal(){
  const wrap=el(".f7-reveal"),node=el(".f7-last");if(!wrap||!node||!s)return;
  const c=revealCard||(s.pending?.t==="effect"?s.pending.c:null),key=c?JSON.stringify([c.id,c.k,c.t,c.v]):"-";
  if(key!==latestKey){latestKey=key;node.innerHTML=c?card(c,true):"";}wrap.hidden=!c;
 }
 function syncSeatWatermark(seat){const mark=seat.querySelector(".f7-seat-watermark"),avatar=seat.querySelector(".f7-avatar>.av");if(!mark)return;const image=avatar?.style.backgroundImage||"";if(mark.style.backgroundImage!==image)mark.style.backgroundImage=image;mark.classList.toggle("f7-watermark-standing",!!avatar?.matches(".ba-profile-standing,[data-ba-standing]"));}
 function render(){
  if(!s||dead)return;if(!el(".f7-round"))initBoard();
  if(standingRound!==s.round){standingRound=s.round;standingStatuses.clear();standingTurn=null;players.forEach(p=>ctx.standingAvatars?.set(p.seat,0));}
  const turn=s.over||s.between?null:s.pending?.i??null;if(turn!==standingTurn){if(standingTurn!==null&&!speech[standingTurn])ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null&&!speech[turn])ctx.standingAvatars?.set(turn,2);}
  for(const p of s.players){const prev=standingStatuses.get(p.seat);if(prev!==p.status){standingStatuses.set(p.seat,p.status);if(p.status==='bust')ctx.standingAvatars?.set(p.seat,3);else if(p.status==='stay')ctx.standingAvatars?.set(p.seat,1);}}
  if(v3)v3.header(s.round,guest?s.deckCount:s.deck.length);else{setText(".f7-round","ROUND "+s.round+" · 200점");setText(".f7-remain",(guest?s.deckCount:s.deck.length)+"장 남음");}
  for(let i=0;i<s.players.length;i++){const p=s.players[i],x=el('[data-seat="'+i+'"]'),v=F7.score(p,s.mode),n=F7.count(p);
   syncSeatWatermark(x);const extra=x.querySelector('.f7-tablet-info');if(extra){const rank=1+s.players.filter(o=>o.total>p.total).length;const txt='현재 '+rank+'위 · '+(p.total>=200?'목표 달성':'목표까지 '+(200-p.total)+'점')+' · 공개 카드 '+p.cards.length+'장';if(extra.textContent!==txt)extra.textContent=txt;}
   x.querySelector(".f7-who b").textContent=name(i);x.classList.toggle("f7-active",s.pending?.i===i);x.querySelector(".f7-avatar").dataset.uiRole=s.pending?.i===i?"avatar-active":"avatar-inactive";x.classList.toggle("f7-bust",p.status==="bust");x.classList.toggle("f7-stayed",p.status==="stay");
   x.querySelector(".f7-status").textContent=(i===s.dealer?"D · ":"")+({active:"진행 중",stay:s.mode==="base"?"점수 확보":"멈춤 · 공격 가능",bust:"BUST"}[p.status])+((s.disconnectedSeats?.includes(i)||s.disconnected===i)?" · AI 인계":person(i)&&i!==human?" · 멀티플레이":"");
   const totalNode=x.querySelector(".f7-total");if(v3)v3.total(totalNode,i,p.total);else if(ctx.numberMotion)ctx.numberMotion.bind(totalNode,"f7-total-"+i,p.total,{tier:"hero",semanticRole:"score-total",minDigits:3,suffix:" / 200",duration:480});else totalNode.textContent=p.total+" / 200";x.querySelector(".f7-progress i").style.width=Math.max(0,Math.min(100,p.total/2))+"%";
   const cards=x.querySelector(".f7-cards");
   // Keep the reserved card area stable; scale the full public hand inside it.
   const cols=i===human?7:players.length===4||players.length===6?4:5;
   cards.style.setProperty("--f7-cols",String(cols));
   cards.style.setProperty("--f7-rows",String(Math.max(1,Math.ceil(p.cards.length/cols))));
   const faceKey=c=>JSON.stringify([c.id,c.k,c.t,c.v]),key=JSON.stringify(p.cards.map(faceKey));if(cards.dataset.key!==key){
    reconcileVisibleCardNodes(cards,p.cards,{key:faceKey,create:c=>{const t=document.createElement('template');t.innerHTML=card(c);return document.importNode(t.content.firstElementChild,true);},empty:()=>{const n=document.createElement('small');n.textContent='카드 없음';return n;}});cards.dataset.key=key;
   }
   if(i===human){const collect=el(".f7-collection");if(collect){collect.classList.toggle("f7-collection-bust",p.status==="bust");collect.querySelectorAll(".f7-collection-track i").forEach((bar,j)=>bar.classList.toggle("on",j<n));setText(".f7-collection-count",n+" / 7");}}
   const stat=x.querySelector(".f7-stat"),roundScore=s.between||s.over?p.last:v,tail="점 · "+n+"/7"+(s.between||s.over?"":" · 예상 "+(p.total+v)+"점");if(v3)v3.stats(stat,i,roundScore,n,s.between||s.over?null:p.total+v);else if(ctx.numberMotion){let slot=stat.querySelector(".f7-round-num");if(!slot){stat.replaceChildren(document.createTextNode("이번 판 "));slot=document.createElement("span");slot.className="f7-round-num";stat.append(slot,document.createTextNode(tail));}else stat.lastChild.textContent=tail;ctx.numberMotion.bind(slot,"f7-round-"+i,roundScore,{tier:"hero",semanticRole:"score-round",minDigits:2,duration:260,popup:i===human&&!s.between&&!s.over&&p.status!=="bust"});}else stat.textContent="이번 판 "+roundScore+tail;
  }
  renderReveal();
  const message=notice||decision||s.log[0]||"진행 중";root.classList.toggle("f7-local-turn",!s.over&&!s.between&&!busy&&!waiting&&!lost&&s.pending?.i===human);setText(".f7-decision",message);el(".f7-decision").title=message;
  const talking=speechOrder.findLast(i=>!!speech[i]),bubble=el(".f7-floating-speech");bubble.hidden=talking===undefined;
  if(talking!==undefined){setText(".f7-speaker",name(talking));setText(".f7-line",speech[talking]);bubble.title=name(talking)+" : "+speech[talking];}
  else{setText(".f7-speaker","");setText(".f7-line","");bubble.removeAttribute("title");}
  const a=actionHTML();if(a!==actionsKey){actionsKey=a;el(".f7-actionwrap").innerHTML=a}
  const log=[...speechLog.slice(0,4),...s.log.slice(0,12)].slice(0,12).map(t=>'<div>'+esc(t)+'</div>').join("");const extended=el('.f7-tablet-history');if(extended){const more=s.log.slice(0,30).map(t=>'<div>'+esc(t)+'</div>').join('');if(extended.innerHTML!==more)extended.innerHTML=more;}const history=el(".f7-history");if(history.innerHTML!==log)history.innerHTML=log;
   v3?.refresh();
 }
 // Dialogue selection and network notes are unchanged; the latest active line overlays the existing central message area.
 const fallback={hit:"good",stay:"good",secure:"good",nearflip:"hit",chase:"hit",bust:"bad",flip:"good",rescue:"good",unlucky:"bad","bust.other":"bustOther",watch:"watch",attack:"block",assist:"assist",forced:"hit","forced.stay":"stay"};
 const legacyKey={"bust.other":"bustOther"};
 let speechSeq=0;
 function say(i,key,target=null,force=false,eventId=null){
  if(guest||!players[i]||person(i)||players[i].remote)return false;
  const other=target===null?null:players[target]?.characterId,oldKey=legacyKey[key]||key;
  const opts={eventId:eventId??++speechSeq,...(target!==null&&target!==i?{targetSeat:target}:{}),...(fallback[key]?{fallback:fallback[key]}:{})};
  const now=Date.now();
  if(!ctx.dialogue?.say&&!force&&lastSpeech[i]&&now-lastSpeech[i].time<1800)return false;
  // Never bypass v2 suppression with a second legacy call.
  const t=ctx.dialogue?.say?ctx.dialogue.say(i,key,opts):((other&&target!==i?ctx.say?.(i,"flip7."+oldKey+"."+other):null)||ctx.say?.(i,oldKey)||(fallback[key]&&fallback[key]!==oldKey?ctx.say?.(i,fallback[key]):null));
  if(!t)return false;
  if(!ctx.dialogue?.say&&!force&&lastSpeech[i]?.text===t&&now-lastSpeech[i].time<8500)return false;
  lastSpeech[i]={text:t,time:now};speech[i]=t;speechOrder=speechOrder.filter(seat=>seat!==i);speechOrder.push(i);speaker=name(i);line=t;speechLog.unshift(speaker+" : "+t);speechLog=speechLog.slice(0,35);
  clearTimeout(speechTimers[i]);speechTimers[i]=setTimeout(()=>{delete speech[i];render()},ctx.readMs?.(t)||3500);if(host)net.note("say",{seat:i,t});return true;
 }
 function observe(i,key,eventId){if(guest)return;const others=players.filter(p=>!person(p.seat)&&!p.remote&&p.seat!==i),target=players[i]?.characterId;
  const related=others.filter(p=>target&&((p.allySeats||[]).some(a=>a.seat===i)||(p.rivalSeats||[]).includes(i)));
  const rest=others.filter(p=>!related.includes(p)),pool=related.length?related:rest;
  if(!pool.length)return;
  const p=pool[Math.floor(Math.random()*pool.length)],old=[speaker,line];if(say(p.seat,key,i,false,eventId)){reaction=speaker+" : "+line;[speaker,line]=old}
 }
 function greetingTarget(i){
  const p=players[i];const related=players.filter(o=>o.seat!==i&&!person(o.seat)&&!o.remote&&((p.allySeats||[]).some(a=>a.seat===o.seat)||(p.rivalSeats||[]).includes(o.seat)||["fern:frieren","fern:stark","stark:fern","hitori:ryo","hitori:kita","ryo:hitori","ryo:kita","kita:hitori","yukiteru:yuno","shinchan:yunseo","yunseo:shinchan","usagi:chiikawa","usagi:hachiware","hachiware:usagi","chiikawa:usagi","eren:levi","eren:mikasa"].includes(p.characterId+":"+o.characterId)));
  return related.length?related[Math.floor(Math.random()*related.length)].seat:null;
 }
 function actionSpeech(e,eventId){
  if(e.type!=="action"||!e.card||!Number.isInteger(e.target))return false;
  const t=e.card.t, key=e.card.k==="m"?"effect.modifier":t==="chance"?(e.target===e.seat?"effect.chance":"assist"):["one","three","four"].includes(t)?"effect.draw":["freeze","swap","steal","discard"].includes(t)?"effect."+t:null;
  const self=e.target===e.seat, eventKey=self&&["effect.freeze","effect.draw"].includes(key)?key+".self":key;
  return eventKey?say(e.seat,eventKey,self?null:e.target,false,eventId):false;
 }
 async function scene(n,o){try{await fx.play(n,o)}catch{}}
 async function animate(e){const i=e.seat;decision=e.msg;let voiced=false;const eventId=++speechSeq;
  revealCard=e.card&&(e.type==="action"||(e.type==="draw"&&!s.players[i]?.cards.some(c=>c.id===e.card.id)))?e.card:null;
  try{
  if(e.type==="bust"){voiced=say(i,"bust",null,true,eventId);observe(i,"bust.other",eventId)}
  else if(e.type==="flip")voiced=say(i,"flip",null,true,eventId);
  else if(e.type==="block")voiced=say(i,"rescue",null,true,eventId);
  else if(e.type==="loss")voiced=say(i,"unlucky",null,true,eventId);
  else if(e.type==="action")voiced=actionSpeech(e,eventId);
  else if(e.type==="stay"&&e.msg.includes("강제 종료"))voiced=say(i,"forced.stay",null,false,eventId);
  else if(e.type==="draw"&&s.players[i]?.status!=="bust"&&["zero","lucky"].includes(e.card?.t))voiced=say(i,e.card.t,null,false,eventId);
  if(!voiced&&!speech[i]){speaker=i>=0?name(i):"딜러";line=e.msg}render();
  const seat=el('[data-seat="'+i+'"]')||root,to=el('[data-seat="'+e.target+'"]')||seat,anchor=seat.querySelector('.f7-cards .f7-card:last-child')||seat.querySelector('.f7-head')||seat;
  const action=(kind,at,text,opts={})=>scene('cardAction',{kind,el:at,text,eventId:'f7:'+eventId+':'+kind,...opts});
  if(e.type==="draw"&&e.card){const dst=seat.querySelector('[data-id="'+e.card.id+'"]')||el('.f7-last [data-id="'+e.card.id+'"]');if(dst)await scene("draw",{from:el(".f7-pile"),to:dst,flip:true,power:1});else fx.sfx?.('card.draw');}
  else if(e.type==="bust"){
   // Actual public bust event only, including forced draws; second-chance blocks are separate.
   const av=seat.querySelector('.f7-avatar .av')||seat.querySelector('.f7-avatar');
   const portrait=ctx.standingAvatars?.reactionArt?.(i),bg=av?.style.backgroundImage;
   const fallback=bg?.startsWith('url(')?bg.slice(4,-1).replace(/^['"]|['"]$/g,''):null,img=portrait||fallback;
   await action('blast',anchor,'BUST!',{power:3});
   if(!dead)await scene('cutscene',{eventId:'f7:'+eventId+':bust-reaction',key:'flip7-bust',reaction:true,style:'fire',title:'BUST!',sub:name(i),line:voiced&&speech[i]?speech[i]:'앗, 터졌다!',...(img?{img}:{card:av||anchor})});
  }
  else if(e.type==="flip"){
   // Only a confirmed public FLIP 7 event celebrates; no replay on static reconnect.
   const p=players[i],id=p?.human?(p.profileBadge?.avatarCharacterId??p.avatarCharacterId):p?.characterId;
   const happy=!p?.remote&&id?ctx.standingArt?.(id)?.[1]:null;
   ctx.standingAvatars?.set(i,1);
   const av=seat.querySelector('.f7-avatar .av')||seat.querySelector('.f7-avatar'),bg=av?.style.backgroundImage;
   const fallback=bg?.startsWith('url(')?bg.slice(4,-1).replace(/^['"]|['"]$/g,''):null;
   const portrait=happy||fallback,spot=seat.querySelector('.f7-stat')||anchor;
   const eid='f7:'+eventId+':flip-success',gold=['#ffe187','#fff4d0','#e5a63b','#ffffff'];
   fx.sfx?.('win.sting',{eventId:eid,priority:'high'});
   if(fx.on){
    fx.ring?.(spot,{color:'#ffd76a',power:1.5});
    fx.burst?.(spot,{kind:'star',color:gold,n:18,spread:105,dur:720});
    if(fx.level>=2)fx.burst?.(seat,{kind:'confetti',color:gold,n:24,spread:150,dur:850});
   }
   await action('reward',spot,'FLIP 7!',{power:1.5,color:'#ffd76a',sound:false});
   if(!dead&&fx.on&&fx.level>=2){
    // Local art slot: compose the success emblem with the actual actor, not a fixed illustration.
    const badge=art('flip-success');let img=portrait;
    if(badge&&portrait){
     const load=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
     let timeout;try{
      const images=await Promise.race([Promise.all([load(portrait),load(badge)]),new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),600);})]);
      if(images&&!dead){const [person,mark]=images,cv=document.createElement('canvas');cv.width=640;cv.height=820;const g=cv.getContext('2d');
       const scale=Math.min(640/person.naturalWidth,650/person.naturalHeight),w=person.naturalWidth*scale,h=person.naturalHeight*scale;
       g.drawImage(person,(640-w)/2,Math.max(0,650-h),w,h);
       const mw=620,mh=mw*mark.naturalHeight/mark.naturalWidth;
       g.drawImage(mark,(640-mw)/2,820-mh,mw,mh);img=cv.toDataURL('image/webp',.90);
      }
     }catch{}finally{clearTimeout(timeout);}
    }
    if(!dead)await scene('cutscene',{eventId:eid+':cut',key:'flip7-success',reaction:true,style:'light',title:'FLIP 7!',sub:name(i),line:voiced&&speech[i]?speech[i]:'일곱 장 성공!',...(img?{img}:{card:av||anchor})});
   }
  }
  else if(e.type==="block")await action('shield',anchor,'두 번째 기회!',{color:'#8fd6ff'});
  else if(e.type==="action"){
   // The event card is public. Never use a later event's face as the flying card.
   if(Number.isInteger(e.target)&&e.card){const type=e.card.t;
    // Freeze the actual visible face at its rendered size. A detached card HTML
    // ghost misses the reveal container's responsive sizing and crops its art.
    const face=el(".f7-last .f7-card"),rect=face?.getBoundingClientRect();
    const src=face?.isConnected&&face.dataset.id===String(e.card.id)&&rect?.width>0&&rect?.height>0?face:null;
    if(type==="chance")await scene("heal",{el:to,power:2});
    else if(type==="freeze")await scene("block",{to,text:"동결",color:"#8fd6ff"});
    else if(["one","three","four"].includes(type))await scene("hit",{to,...(src?{from:src,node:src}:{}),power:1});
    else if(e.card.k==="m")await scene(e.card.v<0||type==="div"?"loss":"powerUp",{el:to,power:1});
    else if(src)await scene("play",{from:src,to,node:src,power:1});
    else await scene("reveal",{els:[to],power:1});
   }else await scene("reveal",{els:[seat.querySelector(".f7-cards .f7-card:last-child")||seat.querySelector(".f7-head")].filter(Boolean),power:1});
  }
  else if(e.type==="loss")await action('break',anchor,'카드 초기화',{power:2});
  else if(e.type==="discard")await action('break',anchor,null,{power:1});
  else if(e.type==="stay")await scene("score",{el:seat.querySelector(".f7-stat")||seat,amount:0,value:(ctx.numberMotion||v3)?undefined:F7.score(s.players[i],s.mode),power:1});
  else if(e.type==="shuffle")await scene("shuffle",{el:el(".f7-pile")});
  else if(e.type==="round")await scene("roundEnd",{text:e.msg});
  else if(e.type==="score"){for(const p of s.players.map((p,i)=>({p,i})).filter(x=>x.p.last!==0)){const anchor=el('[data-seat="'+p.i+'"] .f7-stat');ctx.numberMotion?.popup?.(anchor,p.p.last,{art:true,size:p.i===human?38:26});}await scene("roundEnd",{text:"라운드 정산"});}
  }finally{revealCard=null;if(!dead)renderReveal();}
 }
 async function complete(){if(done||dead||!s||guest&&(!guestEnd||guestPlaying))return;done=true;const res=guest?guestEnd:result(s),win=res.ranking.find(p=>p.rank===1)?.seat;ctx.standingAvatars?.finish(res);if(!guest){for(const p of players)if(!person(p.seat)&&!p.remote)say(p.seat,p.seat===win?"win":"lose",null,true);if(host)net.end(res)}render();await scene(win===human?"win":"lose",{el:root,text:name(win)+" 승리"});if(!dead)ctx.finish(res)}
 async function perform(m){
  if(dead||busy||lost||!s)return;
  if(guest){if(waiting||guestPlaying||s.netBusy||s.pending?.i!==human)return;waiting=true;notice="";first=null;if(!net.move(m)){waiting=false;notice="전송 실패 · 다시 눌러 줘."}render();return}
  busy=true;first=null;reaction="";notice="";applyMove(s,m,ctx.rng);s.netStep=(s.netStep||0)+1;save();render();
  try{for(const e of s.events.slice()){if(dead)return;try{await animate(e)}catch(error){console.warn("Flip7 presentation skipped",error)}}}finally{busy=false;if(!dead){if(host)save();render();if(s.over)complete();else schedule()}}
 }
 function schedule(){clearTimeout(tick);if(guest||dead||busy||!s||s.over||s.between)return;const ms=legalMoves(s),i=currentSeat(s);if(s.pending&&person(i))return;tick=setTimeout(()=>{
  if(guest||dead||busy||s.pending&&person(i))return;const p=players[i];const c=ms.length===1?{move:ms[0],reason:"forced"}:botChoose(s,p?.traits,ctx.rng,{seat:i,rivalSeats:p?.rivalSeats,allySeats:p?.allySeats});
  if(s.pending&&!person(i)){const turn=s.pending.t==="turn",eid=++speechSeq;
   // Use the actual move, not the AI's reason (e.g. random, forced, attack).
   if(turn){
    const k=c.move.t==="stay"?(s.players[i].total+F7.score(s.players[i],s.mode)>=200?"secure":"stay"):ms.length===1?"forced":F7.count(s.players[i])===6?"nearflip":c.info?.urgent?"chase":"hit";
    if(k!=="hit"||F7.count(s.players[i])>=4||Math.random()<.35)say(i,k,null,false,eid);
    if(c.move.t==="hit"&&F7.count(s.players[i])>=5)observe(i,"watch",eid);
   }else if(s.pending.t==="bonus"&&c.move.j!==i)say(i,"attack",c.move.j,false,eid);
   decision=turn?(c.move.t==="hit"?"HIT · 한 장 더":"STAY · 멈춤")+(c.info?.urgent?" · 역전 필요":""):"특수 카드 선택";render();
   tick=setTimeout(()=>perform(c.move),delay(250));
  }else perform(c.move);
 },delay(s.pending?220:65))}
 panel.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled||busy||dead||lost||waiting||guest&&(guestPlaying||s?.netBusy))return;
  if(b.dataset.mode){if(!guest)startGame(b.dataset.mode);return}if(!s)return;
  if(b.hasAttribute("data-back")){first=null;render();return}if(b.dataset.first!==undefined){first=+b.dataset.first;render();return}
  if(b.dataset.m!==undefined&&((s.between&&!guest)||s.pending?.i===human)){const m=legalMoves(s)[+b.dataset.m];if(m)perform(m)}
 });
 function startGame(mode){if(guest||s)return;s=newGame({players:players.map(p=>({...p,remote:host?remote(p.seat):!!p.remote})),options:{mode},rng:ctx.rng});if(host){s.netStep=0;s.disconnectedSeats=players.filter(p=>p.takeover||(p.remote&&!remote(p.seat))).map(p=>p.seat);s.disconnected=s.disconnectedSeats.at(-1)??null}initBoard();save();for(const p of players)if(!person(p.seat)&&!p.remote)say(p.seat,"start",greetingTarget(p.seat),true);render();schedule()}
 function guestSpeech(d){if(!d||!Number.isInteger(d.seat)||!players[d.seat]||typeof d.t!=="string")return;const i=d.seat,t=d.t.slice(0,200);speech[i]=t;speechOrder=speechOrder.filter(seat=>seat!==i);speechOrder.push(i);speaker=name(i);line=t;speechLog.unshift(speaker+" : "+t);speechLog=speechLog.slice(0,35);clearTimeout(speechTimers[i]);speechTimers[i]=setTimeout(()=>{delete speech[i];render()},ctx.readMs?.(t)||3500);render()}
 async function drainGuest(){if(guestPlaying||dead)return;guestPlaying=true;render();try{while(guestEvents.length&&!dead){const events=guestEvents.shift();for(const e of events){if(dead)return;await animate(e)}}}finally{guestPlaying=false;if(!dead){render();if(guestEnd)complete()}}}
 function guestView(v,rev){if(dead||lost||!v||rev<guestRev)return;if(rev>guestRev){waiting=false;notice="";}guestRev=rev;if(v.lobby){if(!s)panel.textContent="방장이 게임 모드를 고르는 중…";return}const old=s;s=v;if(!old||old.mode!==v.mode)initBoard();if(!old||old.pending?.t!==v.pending?.t||old.pending?.i!==v.pending?.i||old.netStep!==v.netStep)first=null;if(v.netStep>guestStep){guestStep=v.netStep;if(v.events?.length)guestEvents.push(v.events.slice());}render();drainGuest()}
 if(host){offs.push(net.onMove((seat,m)=>{if(dead||busy||!remote(seat)||!validNetMove(s,seat,m))return false;perform(m);return true}),net.on("lost",seat=>{if(dead||!s||s.over)return;Object.assign(s.players[seat],{remote:false,characterId:players[seat].characterId,name:players[seat].name,color:players[seat].color,initial:players[seat].initial});s.disconnected=seat;s.disconnectedSeats=[...new Set([...(s.disconnectedSeats||[]),seat])];s.log.unshift(name(seat)+" · 연결 끊김, AI 인계");save();render();schedule()}),net.on('restored',seat=>{if(dead||!s||s.over)return;Object.assign(s.players[seat],{remote:true,characterId:null,name:players[seat].name,color:players[seat].color,initial:players[seat].initial});s.disconnectedSeats=(s.disconnectedSeats||[]).filter(i=>i!==seat);s.disconnected=s.disconnectedSeats.at(-1)??null;net.refreshState(s);render();schedule()}));if(!s)net.publish({lobby:true})}
 if(guest){panel.textContent="방장이 게임 모드를 고르는 중…";offs.push(net.on("view",guestView),net.on("reject",()=>{waiting=false;first=null;notice="상태가 바뀌었어. 다시 눌러 줘.";render()}),net.on("note",(kind,d)=>{if(kind==="say")guestSpeech(d)}),net.on("restored",info=>{if(!s||dead)return;s.disconnectedSeats=(s.disconnectedSeats||[]).filter(i=>i!==info.seat);s.disconnected=s.disconnectedSeats.at(-1)??null;render()}),net.on("end",r=>{guestEnd=r;if(s)complete()}),net.on("lost",()=>{lost=true;waiting=false;guestEvents=[];if(s)render();else panel.textContent="방장과 연결이 끊겼어."}));if(net.view)guestView(net.view,net.rev)}

 if(!guest&&s){initBoard();render();if(s.over)complete();else schedule()}else if(!guest)panel.innerHTML='<div data-ui-role="panel-standard" class="f7-setup" data-skin="panel"><h2>FLIP 7</h2><p>모드를 선택하세요. 먼저 200점에 도달한 라운드의 최고 점수가 승리합니다.</p>'+Object.entries(MODES).map(([k,v])=>'<button data-ui-role="button-primary" data-mode="'+k+'" data-skin="button">'+v+'</button>').join("")+'</div>';
 v3?.refresh();
 const cardUi=attachCardUiPreset(root,'flip7',{defaultPreset:2,onChange:()=>v3?.refresh()});
 return {destroy(){dead=true;cardUi.dispose();offs.forEach(off=>off());guestEvents=[];clearTimeout(tick);Object.values(speechTimers).forEach(clearTimeout);materialOff();fx?.releaseScope?.();root.querySelectorAll(".fx-layer").forEach(x=>x.remove());root.remove()}}
}

export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,validNetMove};

// Mobile UI Reset stage 3: native portrait layout only.
const MOBILE_FLIP7_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-flip7:has(.f7-round){padding:5px;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));}
.g-flip7.g-flip7 .f7-panel:has(.f7-round){display:flex;flex-direction:column;gap:5px!important;min-height:calc(100dvh - 22px - env(safe-area-inset-top) - env(safe-area-inset-bottom))}
.g-flip7.g-flip7 .f7-top{order:0;padding:4px 43px 4px 5px!important;gap:4px;min-height:34px}
.g-flip7.g-flip7 .f7-top>b{font-size:14px!important;line-height:1.2}
.g-flip7.g-flip7 :is(.f7-round,.f7-remain){font-size:11px!important;padding:2px 4px}
.g-flip7.g-flip7 .f7-opponents{order:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px!important}
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd){grid-column:1/-1}
.g-flip7.g-flip7 .f7-seat{padding:4px!important;min-width:0}
.g-flip7.g-flip7 .f7-head{display:flex;gap:4px;flex-wrap:wrap}
.g-flip7.g-flip7 .f7-avatar{width:28px!important;height:28px!important;padding:2px}
.g-flip7.g-flip7 .f7-who{flex:1;min-width:40px}
.g-flip7.g-flip7 .f7-total{font-size:14px!important;min-height:0!important;padding:1px 2px!important}
.g-flip7.g-flip7 .f7-progress{height:4px;margin:3px 0}
.g-flip7.g-flip7 .f7-cards{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;min-height:34px;gap:2px;padding:2px 1px;scrollbar-width:thin}
.g-flip7.g-flip7 .f7-opponents .f7-card{width:clamp(21px,5.8vw,27px)}
.g-flip7.g-flip7 .f7-stat{margin-top:3px;gap:2px 4px;font-size:10px!important;line-height:1.2}
.g-flip7.g-flip7 .f7-v3-stat{gap:2px;font-size:10px}
.g-flip7.g-flip7 .f7-middle{order:2;position:relative;flex:1 0 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));justify-items:center;align-content:center;gap:4px;min-height:0;padding:6px!important;overflow:visible}
.g-flip7.g-flip7 :is(.f7-pile,.f7-latest){width:clamp(64px,min(25vw,12dvh),112px);font-size:32px}
.g-flip7.g-flip7 .f7-message{grid-column:1/-1;width:100%;max-width:none;position:relative;min-height:0;overflow:visible;padding:0!important;border:0!important;background:transparent!important}
.g-flip7.g-flip7 .f7-message .f7-decision{block-size:auto;min-height:1.3em;max-height:2.6em;font-size:11px}
.g-flip7.g-flip7 .f7-message .f7-floating-speech{inset:auto 4px calc(100% + 3px) 4px!important;max-height:54px!important;z-index:20!important;pointer-events:none!important;box-shadow:0 3px 10px #0007}
.g-flip7.g-flip7 .f7-mine{order:3}
.g-flip7.g-flip7 .f7-mine .f7-card{width:clamp(40px,12vw,54px);font-size:clamp(22px,6vw,29px)}
.g-flip7.g-flip7 .f7-mine .f7-card.f7-special{font-size:9px}
.g-flip7.g-flip7 .f7-actionwrap{order:4;padding:3px!important}
.g-flip7.g-flip7 .f7-actions{gap:4px}
.g-flip7.g-flip7 .f7-actions button{min-height:44px}
.g-flip7.g-flip7 .f7-log.f7-dialogue-log{order:5;block-size:auto;min-block-size:0;max-block-size:none;overflow:visible!important;padding:4px 6px!important}
.g-flip7.g-flip7 .f7-log summary{min-height:24px;cursor:pointer;font-size:12px}
.g-flip7.g-flip7 .f7-history{max-height:90px;height:auto;overflow:auto}
/* Portrait: use the wide odd seat efficiently and keep card sizes and public information. */
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child){display:grid;grid-template-columns:minmax(100px,.85fr) minmax(0,1.5fr);grid-template-areas:"head cards" "progress cards" "stat stat";gap:2px 5px;align-items:center}
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-head{grid-area:head}
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-progress{grid-area:progress;margin:0}
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-cards{grid-area:cards;min-width:0}
.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-stat{grid-area:stat;margin-top:0}
.g-flip7.g-flip7 .f7-top{min-height:30px;padding-block:2px!important}
.g-flip7.g-flip7 .f7-top>b{font-size:11px!important}
.g-flip7.g-flip7 .f7-opponents .f7-seat .f7-progress{margin-block:2px}
.g-flip7.g-flip7 .f7-opponents .f7-seat .f7-stat{margin-top:2px}
.g-flip7.g-flip7 .f7-middle{grid-template-columns:max-content max-content minmax(0,1fr);justify-items:center;align-items:center;align-content:center;justify-content:stretch}
.g-flip7.g-flip7 .f7-middle>.f7-message{grid-column:3;align-self:center;justify-content:center;min-width:0}
.g-flip7.g-flip7 .f7-message .f7-floating-speech{inset:auto 0 calc(100% + 4px) auto!important;width:min(240px,80vw);max-width:none!important}
.g-flip7.g-flip7 .f7-middle .f7-last{display:flex;align-items:center;justify-content:center}
.g-flip7.g-flip7 .f7-middle>div:nth-child(-n+2){display:flex;flex-direction:column;align-items:center}
.g-flip7.g-flip7 .f7-actionwrap:has(.f7-actions>button:nth-child(5)) .f7-actions{max-height:35dvh;overflow:auto;overscroll-behavior:contain}
}
`;

// Reference-table P0: responsive public presentation, no rules or new art.
const FLIP7_TABLE_REFERENCE_CSS=`
.g-flip7.g-flip7 .f7-collection{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 8px;color:#ffe1a0;font-size:11px;font-weight:700}
.g-flip7.g-flip7 .f7-collection-track{flex:1;min-width:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;height:9px}
.g-flip7.g-flip7 .f7-collection-track i{border-radius:3px;background:#ffffff20;box-shadow:inset 0 1px 3px #0004}
.g-flip7.g-flip7 .f7-collection-track i.on{background:linear-gradient(#ffe5a1,#c9953f)}
.g-flip7.g-flip7 .f7-collection-bust{opacity:.55}
.g-flip7.g-flip7 .f7-collection-count{white-space:nowrap;font-variant-numeric:tabular-nums}
.g-flip7.g-flip7 .f7-turn-actions button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;line-height:1.15}
.g-flip7.g-flip7 .f7-turn-actions button small{font-size:10px;opacity:.85;font-weight:500;color:inherit}
.g-flip7.g-flip7 .f7-turn-actions button[data-m="1"]{order:-1}
.g-flip7.g-flip7 .f7-stayed .f7-status{color:#a8e9bf!important}
.g-flip7.g-flip7 .f7-bust .f7-status{color:#ffb0a1!important}
.g-flip7.g-flip7 .f7-local-turn .f7-decision{color:#ffe5ac!important;font-weight:700}
.g-flip7.g-flip7 :is(.f7-top,.f7-middle,.f7-actionwrap,.f7-log,.f7-seat,.f7-total):not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_){border-color:transparent!important;border-image:none!important}
.g-flip7.g-flip7 :is(.f7-top,.f7-middle,.f7-actionwrap,.f7-log,.f7-total):not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_){background:transparent!important;box-shadow:none!important}
.g-flip7.g-flip7 .f7-seat:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_){box-shadow:inset 0 1px 1px #ffffff14,0 3px 6px #0004!important;border-radius:8px!important}
.g-flip7.g-flip7 .f7-seat.f7-active:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_){outline:none!important;box-shadow:0 0 0 1px #ffe1a088,0 0 10px #ffe1a044!important}
.g-flip7.g-flip7 .f7-seat.f7-bust:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_){outline:none!important;filter:saturate(.65)}
.g-flip7.g-flip7 .f7-bust .f7-head{border-bottom:0!important}
.g-flip7.g-flip7 .f7-round,.g-flip7.g-flip7 .f7-remain{background:transparent;border:0}
.g-flip7.g-flip7 .f7-progress{border:0;background:#0004}
.g-flip7.g-flip7 .f7-message{border:0!important}
@media(min-width:1000px){.g-flip7.g-flip7 .f7-panel:not(:has(.f7-setup)){grid-template-areas:'top top' 'opp mid' 'opp collection' 'opp mine' 'opp actions' 'log log'}.g-flip7.g-flip7 .f7-collection{grid-area:collection}}
@media(max-width:999px){.g-flip7.g-flip7 .f7-collection{order:2}}
@media(max-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7 .f7-panel:has(.f7-round){display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"top top" "o1 o2" "mid mid" "o3 o4" "o5 o5" "collection collection" "mine mine" "actions actions" "log log";grid-template-rows:auto auto minmax(92px,1fr) auto auto auto auto auto auto;gap:5px!important;align-items:stretch}
 .g-flip7[data-f7-opponents="2"] .f7-panel:has(.f7-round){grid-template-areas:"top top" "o1 o2" "mid mid" "collection collection" "mine mine" "actions actions" "log log";grid-template-rows:auto auto minmax(112px,1fr) auto auto auto auto}
 .g-flip7[data-f7-opponents="3"] .f7-panel:has(.f7-round){grid-template-areas:"top top" "o1 o2" "mid mid" "o3 o3" "collection collection" "mine mine" "actions actions" "log log";grid-template-rows:auto auto minmax(100px,1fr) auto auto auto auto auto}
 .g-flip7[data-f7-opponents="4"] .f7-panel:has(.f7-round){grid-template-areas:"top top" "o1 o2" "mid mid" "o3 o4" "collection collection" "mine mine" "actions actions" "log log";grid-template-rows:auto auto minmax(92px,1fr) auto auto auto auto auto}
 .g-flip7.g-flip7 .f7-top{grid-area:top;min-height:28px;padding:2px 40px 2px 4px!important}
 .g-flip7.g-flip7 .f7-top>b{font-size:10px!important}
 .g-flip7.g-flip7 .f7-opponents{display:contents!important}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:nth-child(1){grid-area:o1}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:nth-child(2){grid-area:o2}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:nth-child(3){grid-area:o3}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:nth-child(4){grid-area:o4}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:nth-child(5){grid-area:o5}
 .g-flip7.g-flip7 .f7-middle{grid-area:mid;display:grid!important;grid-template-columns:max-content max-content minmax(0,1fr);justify-content:stretch;align-content:center;gap:8px;min-height:92px;padding:4px 8px!important}
 .g-flip7.g-flip7 :is(.f7-pile,.f7-latest){width:clamp(54px,min(19vw,10dvh),83px)}
 .g-flip7.g-flip7 .f7-middle>.f7-message{grid-column:3;min-height:42px}
 .g-flip7.g-flip7 .f7-middle .f7-decision{font-size:12px;block-size:2.6em;min-height:2.6em;max-height:2.6em}
 .g-flip7.g-flip7 .f7-mine{grid-area:mine;width:100%;margin:0;padding:5px!important}
 .g-flip7.g-flip7 .f7-collection{grid-area:collection;padding:3px 5px}
 .g-flip7.g-flip7 .f7-actionwrap{grid-area:actions;position:static;min-height:60px;padding:3px 3px 9px!important}
 .g-flip7.g-flip7 .f7-log.f7-dialogue-log{grid-area:log;padding:1px 5px!important}
 .g-flip7.g-flip7 .f7-seat .f7-head{display:flex;flex-wrap:nowrap;gap:4px}
 .g-flip7.g-flip7 .f7-seat .f7-who{min-width:0;flex:1}
 .g-flip7.g-flip7 .f7-seat .f7-total{flex:none;font-size:13px!important;padding:0!important;white-space:nowrap}
 .g-flip7.g-flip7 .f7-seat .f7-progress{height:3px;margin:2px 0}
 .g-flip7.g-flip7 .f7-opponents .f7-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;overflow:visible;min-height:32px;align-items:start}
 .g-flip7.g-flip7 .f7-opponents .f7-card{width:100%;font-size:clamp(13px,4.4vw,20px);min-width:0}
 .g-flip7.g-flip7 .f7-opponents .f7-card.f7-special{font-size:7px}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child){display:grid;grid-template-columns:minmax(100px,.9fr) minmax(0,1.5fr);gap:3px 6px}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-cards{grid-template-columns:repeat(6,minmax(0,1fr))}
 .g-flip7.g-flip7 .f7-mine .f7-cards{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;overflow:visible;min-height:64px}
 .g-flip7.g-flip7 .f7-mine .f7-card{width:100%;font-size:clamp(24px,7vw,32px);min-width:0}
 .g-flip7.g-flip7 .f7-mine .f7-stat{font-size:12px!important}
 .g-flip7.g-flip7 .f7-turn-actions{gap:9px}
 .g-flip7.g-flip7 .f7-turn-actions button{min-height:54px;font-size:17px!important}
 .g-flip7.g-flip7 .f7-actionwrap:has(.f7-actions>button:nth-child(5)) .f7-actions{max-height:26dvh}
}
`;

/* P2: open background and fixed character/card footprints. Existing art only. */
const FLIP7_OPEN_ART_CSS=`
.g-flip7.g-flip7.f7-has-bg{background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important}
.g-flip7.g-flip7 .f7-panel:has(.f7-round){--f7-portrait-w:48px;--f7-portrait-h:62px;--f7-label-shadow:0 1px 2px #000,0 0 5px #0009}
.g-flip7.g-flip7 .f7-seat:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_):not(#_):not(#_){
 background:transparent!important;border-color:transparent!important;border-image:none!important;box-shadow:none!important;outline:none!important
}
.g-flip7.g-flip7 .f7-seat.f7-active:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_):not(#_):not(#_){box-shadow:none!important;outline:none!important}
.g-flip7.g-flip7 .f7-seat .f7-head{display:grid!important;grid-template-columns:var(--f7-portrait-w) minmax(0,1fr) auto;align-items:center;gap:4px;min-height:var(--f7-portrait-h);padding:0 1px;background:none!important;border:0!important}
.g-flip7.g-flip7 .f7-seat .f7-avatar{grid-column:1;grid-row:1;align-self:end;width:var(--f7-portrait-w)!important;height:var(--f7-portrait-h)!important;min-width:var(--f7-portrait-w);aspect-ratio:auto!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent;box-shadow:none!important;overflow:visible!important}
.g-flip7.g-flip7 .f7-seat .f7-avatar:has(>.av:is(.ba-profile-standing,[data-ba-standing])):not(#_):not(#_):not(#_){background:none!important;outline:none!important;border-image:none!important}
.g-flip7.g-flip7 .f7-seat .f7-avatar:has(>.av:is(.ba-profile-standing,[data-ba-standing]))::before,.g-flip7.g-flip7 .f7-seat .f7-avatar:has(>.av:is(.ba-profile-standing,[data-ba-standing]))::after{content:none!important;display:none!important}
.g-flip7.g-flip7 .f7-seat .f7-avatar>.av:is(.ba-profile-standing,[data-ba-standing]){width:100%!important;height:100%!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;background-color:transparent!important;border-radius:0!important;border:0!important;box-shadow:none!important;filter:drop-shadow(0 2px 3px #0008)}
.g-flip7.g-flip7 .f7-seat .f7-avatar>.av:not(.ba-profile-standing):not([data-ba-standing]){width:80%!important;height:auto!important;aspect-ratio:1;border-radius:50%!important;align-self:center}
.g-flip7.g-flip7 .f7-active .f7-avatar>.av{filter:drop-shadow(0 0 4px #ffd778) drop-shadow(0 0 8px #ffd77888)!important}
.g-flip7.g-flip7 .f7-seat .f7-who{grid-column:2;grid-row:1;min-width:0;line-height:1.2}
.g-flip7.g-flip7 .f7-seat .f7-total{grid-column:3;grid-row:1;justify-self:end;white-space:nowrap;background:none!important;box-shadow:none!important;border:0!important;padding:0!important;color:#ffe5a7!important}
.g-flip7.g-flip7 :is(.f7-who,.f7-total,.f7-stat,.f7-collection,.f7-top,.f7-decision,.f7-middle>div>small,.f7-log summary,.f7-prompt){color:#fff1d5;text-shadow:var(--f7-label-shadow)}
.g-flip7.g-flip7 .f7-who :is(b,small),.g-flip7.g-flip7 .f7-stat :is(span,.ba-number){color:inherit;text-shadow:var(--f7-label-shadow)}
.g-flip7.g-flip7 .f7-who .f7-status{font-size:10px;color:#d6e0df}
.g-flip7.g-flip7 .f7-active .f7-who b{color:#ffdf92}
.g-flip7.g-flip7 .f7-seat.f7-stayed .f7-status{color:#a8e9bf!important}
.g-flip7.g-flip7 .f7-seat.f7-bust .f7-status{color:#ffb0a1!important}
.g-flip7.g-flip7 .f7-seat .f7-progress{display:none} /* score is already printed beside the name */
.g-flip7.g-flip7 .f7-seat .f7-stat{margin-top:3px;line-height:1.2;gap:3px 6px}
.g-flip7.g-flip7 .f7-seat .f7-cards{padding:2px 0 4px;align-content:start}
.g-flip7.g-flip7 .f7-card.f7-has-frame{border:0!important;background:transparent!important;box-shadow:0 2px 4px #0008;border-radius:4px}
.g-flip7.g-flip7 .f7-card .f7-frame{object-fit:fill}
.g-flip7.g-flip7 .f7-card .f7-digits{height:66%;max-width:90%;align-items:center;line-height:1}
.g-flip7.g-flip7 .f7-card .f7-glyph{object-fit:contain;max-width:100%;min-width:0}
.g-flip7.g-flip7 .f7-card.f7-special .f7-digits{height:39%}
.g-flip7.g-flip7 .f7-card.f7-special .f7-icon{object-fit:contain}
.g-flip7.g-flip7 .f7-card.f7-special b{overflow-wrap:anywhere;max-width:100%}
.g-flip7.g-flip7 .f7-pile:has(>.f7-frame){border:0!important;background:none!important}
.g-flip7.g-flip7 .f7-collection{background:transparent!important;border:0!important;box-shadow:none!important}
.g-flip7.g-flip7 .f7-mine .f7-stat .f7-v3-stat:nth-child(2){display:none} /* collection track directly above */
@media(max-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7 .f7-panel:has(.f7-round){--f7-portrait-w:36px;--f7-portrait-h:48px;gap:4px!important}
 .g-flip7.g-flip7 .f7-seat{padding:2px 3px!important}
 .g-flip7.g-flip7 .f7-seat .f7-head{grid-template-columns:var(--f7-portrait-w) minmax(0,1fr);grid-template-rows:1fr auto;gap:0 4px;min-height:var(--f7-portrait-h)}
 .g-flip7.g-flip7 .f7-seat .f7-avatar{grid-column:1;grid-row:1/3}
 .g-flip7.g-flip7 .f7-seat .f7-who{grid-column:2;grid-row:1;align-self:end}
 .g-flip7.g-flip7 .f7-seat .f7-total{grid-column:2;grid-row:2;justify-self:start;align-self:start;font-size:13px!important}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child){grid-template-areas:"head cards" "stat cards";grid-template-columns:minmax(90px,.9fr) minmax(0,1.5fr);align-items:center}
 .g-flip7.g-flip7 .f7-opponents .f7-cards{display:flex;flex-wrap:wrap;gap:2px;min-height:34px}
 .g-flip7.g-flip7 .f7-opponents .f7-card{width:calc((100% - 8px)/5);max-width:36px;aspect-ratio:5/7}
 .g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-card{width:calc((100% - 10px)/6)}
 .g-flip7.g-flip7 .f7-mine{--f7-portrait-w:42px;--f7-portrait-h:56px}
 .g-flip7.g-flip7 .f7-mine .f7-head{grid-template-columns:var(--f7-portrait-w) minmax(0,1fr) auto;grid-template-rows:auto;min-height:var(--f7-portrait-h)}
 .g-flip7.g-flip7 .f7-mine .f7-avatar{grid-row:1}
 .g-flip7.g-flip7 .f7-mine .f7-who{align-self:center}
 .g-flip7.g-flip7 .f7-mine .f7-total{grid-column:3;grid-row:1;align-self:center;justify-self:end;font-size:18px!important}
 .g-flip7.g-flip7 .f7-mine .f7-cards{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;min-height:60px}
 .g-flip7.g-flip7 .f7-mine .f7-card{width:100%;max-width:100%;font-size:clamp(22px,7vw,34px)}
}
@media(min-width:1000px){.g-flip7.g-flip7 .f7-panel:has(.f7-round){--f7-portrait-w:62px;--f7-portrait-h:80px}}
@media(orientation:landscape) and (max-height:560px){.g-flip7.g-flip7 .f7-panel:has(.f7-round){--f7-portrait-w:35px;--f7-portrait-h:46px}}
`;

/* P2.1: one portrait viewport. 6 players = three across, two flanking the central deck.
   No page clipping: only genuinely long action lists and history use local scrolling. */
const FLIP7_VIEWPORT_CSS=`
@media(max-width:700px) and (orientation:portrait){
 body.playing:has(.g-flip7 .f7-round) #app{min-height:0!important;padding: max(4px,env(safe-area-inset-top)) 4px calc(6px + env(safe-area-inset-bottom))!important}
 .g-flip7.g-flip7:has(.f7-round){height:calc(100dvh - max(4px,env(safe-area-inset-top)) - 6px - env(safe-area-inset-bottom));min-height:0!important;padding:4px!important}
 .g-flip7.g-flip7 .f7-panel:has(.f7-round){height:100%;min-height:0!important;max-height:100%;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px!important;align-items:stretch;--f7-portrait-w:32px;--f7-portrait-h:42px}
 .g-flip7.g-flip7[data-f7-opponents="2"] .f7-panel:has(.f7-round){grid-template-areas:"top top top top top top" "o1 o1 o1 o2 o2 o2" "mid mid mid mid mid mid" "collection collection collection collection collection collection" "mine mine mine mine mine mine" "actions actions actions actions actions actions" "log log log log log log";grid-template-rows:30px minmax(0,1fr) minmax(0,.64fr) 22px minmax(126px,1.05fr) 66px 26px}
 .g-flip7.g-flip7[data-f7-opponents="3"] .f7-panel:has(.f7-round){grid-template-areas:"top top top top top top" "o1 o1 o2 o2 o3 o3" "mid mid mid mid mid mid" "collection collection collection collection collection collection" "mine mine mine mine mine mine" "actions actions actions actions actions actions" "log log log log log log";grid-template-rows:30px minmax(0,1fr) minmax(0,.64fr) 22px minmax(126px,1.05fr) 66px 26px}
 .g-flip7.g-flip7[data-f7-opponents="4"] .f7-panel:has(.f7-round){grid-template-areas:"top top top top top top" "o1 o1 o1 o2 o2 o2" "mid mid mid mid mid mid" "o3 o3 o3 o4 o4 o4" "collection collection collection collection collection collection" "mine mine mine mine mine mine" "actions actions actions actions actions actions" "log log log log log log";grid-template-rows:30px minmax(0,1fr) minmax(0,.58fr) minmax(0,1fr) 22px minmax(126px,1.1fr) 66px 26px}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-panel:has(.f7-round){grid-template-areas:"top top top top top top" "o1 o1 o2 o2 o3 o3" "o4 o4 mid mid o5 o5" "collection collection collection collection collection collection" "mine mine mine mine mine mine" "actions actions actions actions actions actions" "log log log log log log";grid-template-rows:30px minmax(0,1fr) minmax(0,1fr) 22px minmax(126px,1fr) 66px 26px}
 .g-flip7.g-flip7 .f7-top{min-height:0!important;flex-wrap:nowrap;padding:1px 40px 1px 3px!important}
 .g-flip7.g-flip7 .f7-top>b{display:none}
 .g-flip7.g-flip7 .f7-top :is(.f7-round,.f7-remain){white-space:nowrap;flex-wrap:nowrap;font-size:10px!important}
 .g-flip7.g-flip7 .f7-seat,.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child){display:grid!important;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"head" "cards" "stat";gap:2px;min-height:0;min-width:0;align-items:stretch;padding:2px!important}
 .g-flip7.g-flip7[data-f7-opponents] .f7-opponents>.f7-seat:nth-child(1){grid-area:o1}
 .g-flip7.g-flip7[data-f7-opponents] .f7-opponents>.f7-seat:nth-child(2){grid-area:o2}
 .g-flip7.g-flip7[data-f7-opponents] .f7-opponents>.f7-seat:nth-child(3){grid-area:o3}
 .g-flip7.g-flip7[data-f7-opponents] .f7-opponents>.f7-seat:nth-child(4){grid-area:o4}
 .g-flip7.g-flip7[data-f7-opponents] .f7-opponents>.f7-seat:nth-child(5){grid-area:o5}
 .g-flip7.g-flip7 .f7-seat .f7-head{grid-area:head;min-height:var(--f7-portrait-h);align-content:center}
 .g-flip7.g-flip7 .f7-seat .f7-stat{grid-area:stat;min-width:0;font-size:10px!important;line-height:1.1!important;margin:0!important;gap:1px 4px!important;justify-content:space-between;align-content:center}
 .g-flip7.g-flip7 .f7-opponents .f7-stat .f7-v3-stat:nth-child(3){display:none} /* projected = total + current, both retained */
 .g-flip7.g-flip7 .f7-seat .f7-who b{font-size:11px!important;line-height:1.15!important}
 .g-flip7.g-flip7 .f7-seat .f7-who small{font-size:9px!important;line-height:1.1!important}
 .g-flip7.g-flip7 .f7-seat .f7-total{line-height:1!important}
 .g-flip7.g-flip7 .f7-seat .f7-cards,.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-cards{
 grid-area:cards;display:grid!important;container-type:size;grid-template-columns:repeat(var(--f7-cols,5),minmax(0,1fr));grid-template-rows:repeat(var(--f7-rows,1),minmax(0,1fr));gap:2px;min-height:0!important;min-width:0;padding:1px 0!important;overflow:visible!important;align-items:center;justify-items:center
 }
 .g-flip7.g-flip7 .f7-seat .f7-cards>small{grid-column:1/-1;align-self:center;justify-self:center;font-size:10px}
 .g-flip7.g-flip7 .f7-seat .f7-cards>.f7-card,.g-flip7.g-flip7 .f7-opponents>.f7-seat:last-child:nth-child(odd):not(:only-child) .f7-card{width:min(100%,calc((100cqh - (var(--f7-rows,1) - 1)*2px)/var(--f7-rows,1)/1.4))!important;max-width:100%;min-width:0;aspect-ratio:5/7;height:auto;align-self:center;font-size:clamp(10px,3.7vw,18px)}
 .g-flip7.g-flip7 .f7-mine .f7-cards>.f7-card{font-size:clamp(16px,6vw,28px)}
 .g-flip7.g-flip7 .f7-seat .f7-cards>.f7-special{font-size:8px}
 .g-flip7.g-flip7 .f7-mine{--f7-portrait-w:36px;--f7-portrait-h:48px}
 .g-flip7.g-flip7 .f7-mine .f7-head{min-height:var(--f7-portrait-h)}
 .g-flip7.g-flip7 .f7-middle{min-height:0!important;min-width:0;gap:5px;padding:2px!important;align-items:center;align-content:center}
 .g-flip7.g-flip7 .f7-middle :is(.f7-pile,.f7-latest){width:clamp(34px,10vw,60px);font-size:18px}
 .g-flip7.g-flip7 .f7-middle>.f7-message{min-height:0}
 .g-flip7.g-flip7 .f7-middle .f7-decision{font-size:11px!important;line-height:1.15!important;block-size:2.3em!important;min-height:0!important;max-height:2.3em!important}
 .g-flip7.g-flip7 .f7-middle .f7-message{position:static!important}
 .g-flip7.g-flip7 .f7-middle .f7-floating-speech{max-height:26px!important;inset:3px 4px auto auto!important;width:min(240px,calc(100% - 8px));max-width:calc(100% - 8px)!important;-webkit-line-clamp:1}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:minmax(0,1fr) auto;justify-items:center;gap:2px}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle>.f7-message{grid-column:1/-1;width:100%;text-align:center}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle :is(.f7-pile,.f7-latest){width:clamp(30px,8vw,48px)}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle>div:nth-child(-n+2)>small{font-size:9px;line-height:1.1}
 .g-flip7.g-flip7 .f7-collection{padding:0 3px;min-height:0}
 .g-flip7.g-flip7 .f7-actionwrap{min-height:0!important;max-height:100%;padding:2px 3px 8px!important;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
 .g-flip7.g-flip7 .f7-turn-actions{height:100%;align-items:stretch}
 .g-flip7.g-flip7 .f7-turn-actions button{min-height:44px!important;height:auto;flex:1 1 43%;font-size:16px!important;padding:3px 5px!important}
 .g-flip7.g-flip7 .f7-actionwrap:has(.f7-actions>button:nth-child(5)) .f7-actions{max-height:none;overflow:visible}
 .g-flip7.g-flip7 .f7-log.f7-dialogue-log{position:relative;min-height:0!important;max-height:26px!important;overflow:visible!important;padding:0 5px!important;z-index:8}
 .g-flip7.g-flip7 .f7-log summary{min-height:24px;line-height:24px}
 .g-flip7.g-flip7 .f7-log[open] .f7-history{position:absolute;bottom:100%;left:0;right:0;max-height:34dvh;height:auto;overflow:auto;background:#142637f5;color:#fff2dc;padding:9px;border-radius:6px;box-shadow:0 4px 12px #0008}
}
@media(max-width:700px) and (orientation:portrait) and (max-height:700px){
 .g-flip7.g-flip7 .f7-panel:has(.f7-round){--f7-portrait-w:26px;--f7-portrait-h:34px;gap:3px!important}
 .g-flip7.g-flip7 .f7-mine{--f7-portrait-w:30px;--f7-portrait-h:40px}
}
`;

/* P2.2: a shallow translucent seat surface; end-of-round summary is separate from the action. */
const FLIP7_ROUND_SURFACE_CSS=`
.g-flip7.g-flip7 .f7-seat:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_):not(#_):not(#_){
 background:linear-gradient(155deg,#ffffff16,#13273424 56%,#07162048)!important;
 border-color:transparent!important;border-image:none!important;border-radius:8px!important;
 box-shadow:inset 0 1px 1px #ffffff26,inset 0 -1px 2px #0002,0 2px 0 #101d272e,0 4px 6px #0003!important;
}
.g-flip7.g-flip7 .f7-seat.f7-active:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_):not(#_):not(#_){
 background:linear-gradient(155deg,#ffe0a41c,#13273424 56%,#07162048)!important;
 box-shadow:inset 0 1px 1px #ffe4aa45,0 2px 0 #101d272e,0 4px 7px #0003!important;
}
.g-flip7.g-flip7 .f7-seat.f7-bust:not([data-v3-paint="image"]):not([data-te-paint="image"]):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(155deg,#6b444230,#07162040)!important}
.g-flip7.g-flip7 .f7-next-round{min-height:44px!important;touch-action:manipulation;position:relative;z-index:2}
@media(max-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7 .f7-actionwrap:has(.f7-round-summary){position:relative;display:flex;align-items:stretch;justify-content:center;overflow:visible!important;z-index:10;min-height:0!important}
 .g-flip7.g-flip7 .f7-actionwrap .f7-round-summary{position:absolute;bottom:calc(100% + 4px);left:3px;right:3px;max-height:34dvh;overflow:auto;overscroll-behavior:contain;padding:6px 9px;background:linear-gradient(150deg,#263c4aee,#142430f5);border-radius:8px;box-shadow:inset 0 1px 1px #ffffff25,0 4px 12px #0007;color:#fff1d5}
 .g-flip7.g-flip7 .f7-round-summary .f7-banner{padding:2px 0 4px;font-size:12px;color:#ffe2a7!important}
 .g-flip7.g-flip7 .f7-round-summary .f7-endtable{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 8px;font-size:11px}
 .g-flip7.g-flip7 .f7-round-summary .f7-endtable>div{display:flex;flex-wrap:wrap;gap:2px 4px;border-bottom:1px solid #ffffff18;padding:3px 0}
 .g-flip7.g-flip7 .f7-actionwrap .f7-next-round{flex:1;width:100%;height:100%;min-height:44px!important;margin:0!important;pointer-events:auto!important}
}
`;

/* P2.3: deck-first public presentation and a low-opacity participant watermark. */
const FLIP7_DECK_ART_CSS=`
.g-flip7.g-flip7 .f7-seat .f7-seat-watermark{position:absolute;inset:1px 1px 1px auto;width:68%;border-radius:inherit;background-position:center;background-size:contain;background-repeat:no-repeat;opacity:.20;pointer-events:none;mask-image:linear-gradient(90deg,transparent 0%,#000 34%,#000 100%);z-index:0}
/* Flip7-only watermark framing: lift eyes into the upper-middle of the panel.
   The common 3:4 frame has eye y=.34, with up to .11 downward nudge.
   At 130% height and 35% vertical alignment, eyes sit at 34–48% of the panel.
   Keep the same horizontal anchor for wide, narrow and local seats. */
.g-flip7.g-flip7 .f7-seat .f7-seat-watermark.f7-watermark-standing{background-size:auto 130%;background-position:50% 35%}
.g-flip7.g-flip7 .f7-mine .f7-seat-watermark{width:56%}
@media(max-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7:is([data-f7-opponents="3"],[data-f7-opponents="5"]) .f7-opponents .f7-seat .f7-seat-watermark{width:100%;mask-image:linear-gradient(90deg,transparent 0%,#000 30%,#000 100%)}
}
.g-flip7.g-flip7 .f7-seat>:is(.f7-head,.f7-cards,.f7-stat){position:relative;z-index:1}
.g-flip7.g-flip7 .f7-seat.f7-active .f7-seat-watermark{opacity:.26}
.g-flip7.g-flip7 .f7-seat:is([data-v3-paint="image"],[data-te-paint="image"]) .f7-seat-watermark{display:none}
.g-flip7.g-flip7 .f7-deck-zone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;flex:none}
.g-flip7.g-flip7 .f7-middle .f7-deck-zone>.f7-pile{width:clamp(76px,12vw,140px)}
.g-flip7.g-flip7 .f7-reveal{position:absolute;right:-5px;top:0;z-index:3;pointer-events:none}
.g-flip7.g-flip7 .f7-reveal[hidden]{display:none!important}
.g-flip7.g-flip7 .f7-reveal .f7-latest{width:clamp(42px,7vw,82px);transform:rotate(6deg);box-shadow:0 3px 9px #0009,0 0 5px #ffe2a788}
@media(max-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7 .f7-middle{container-type:size;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr);gap:6px;align-items:center;justify-items:center}
 .g-flip7.g-flip7 .f7-middle>.f7-deck-zone{grid-column:1;grid-row:1;width:100%;height:100%;min-height:0}
 .g-flip7.g-flip7 .f7-middle>.f7-message{grid-column:2!important;grid-row:1;min-width:0;text-align:left;align-items:stretch}
 .g-flip7.g-flip7 .f7-middle .f7-deck-zone>.f7-pile{width:min(120px,42cqw,max(30px,calc((100cqh - 16px)/1.4)))!important;flex:none}
 .g-flip7.g-flip7 .f7-middle .f7-reveal{top:4px;right:0}
 .g-flip7.g-flip7 .f7-middle .f7-reveal .f7-latest{width:min(58px,25cqw,max(22px,calc((100cqh - 14px)/1.8)))!important}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) auto;gap:2px}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle>.f7-message{grid-column:1!important;grid-row:2;text-align:center}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle .f7-deck-zone>.f7-pile{width:min(88px,84cqw,max(28px,calc((100cqh - 42px)/1.4)))!important}
 .g-flip7.g-flip7[data-f7-opponents="5"] .f7-middle .f7-reveal .f7-latest{width:min(45px,44cqw,max(22px,calc((100cqh - 42px)/1.8)))!important}
}
`;

const FLIP7_PRESET_ONE_CSS=`
/* UI 1: conventional framed opponent grid; all public cards and scores remain visible. */
.g-flip7.g-flip7[data-card-ui-preset="1"] .f7-seat:not([data-v3-paint="image"]):not([data-te-paint="image"]){background:#142b30bd!important;border:1px solid #ffffff35!important;border-radius:10px;box-shadow:0 2px 5px #0005!important}
.g-flip7.g-flip7[data-card-ui-preset="1"] .f7-seat.f7-active{outline:2px solid #ffda87;outline-offset:-2px}
.g-flip7.g-flip7[data-card-ui-preset="1"] .f7-seat-watermark{display:none}
.g-flip7.g-flip7[data-card-ui-preset="1"] .f7-middle{background:#142b3045!important;border:1px solid #ffffff2a!important;border-radius:20px;box-shadow:inset 0 1px 8px #0003!important}
@media(orientation:portrait){
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents] .f7-panel:has(.f7-round){grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "opp" "mid" "collection" "mine" "actions" "log";grid-template-rows:30px minmax(0,1.1fr) minmax(0,.65fr) 22px minmax(100px,1fr) 66px 26px}
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents] .f7-opponents{grid-area:opp;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:4px;min-height:0}
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents] .f7-opponents>.f7-seat:nth-child(n){grid-area:auto;min-height:0;grid-template-areas:"head" "cards" "stat";grid-template-columns:minmax(0,1fr)}
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents="1"] .f7-opponents{grid-template-columns:1fr}
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents="5"] .f7-opponents{grid-template-columns:repeat(3,minmax(0,1fr))}
 .g-flip7.g-flip7[data-card-ui-preset="1"][data-f7-opponents="5"] .f7-middle{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)}
}
`;

// User-authorized S1 tablet layout; public cards retain the same nodes and art.
const FLIP7_TABLET_CSS=`
.g-flip7 .f7-tablet-info,.g-flip7 .f7-tablet-log{display:none}
@media (min-width:700px) and (orientation:portrait), (min-width:760px) and (min-height:520px) and (orientation:landscape){
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-tablet-info{display:block;color:#fff2d6;font-size:clamp(10px,1.12vw,15px);line-height:1.25;padding:2px 0;overflow-wrap:anywhere}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-panel:has(.f7-round){display:grid!important;gap:7px!important;min-width:0;align-items:stretch}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-opponents{display:grid!important;grid-area:opp;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-height:0;min-width:0;overflow:auto;align-content:start}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_)[data-f7-opponents="1"] .f7-opponents{grid-template-columns:minmax(0,1fr)}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-opponents>.f7-seat:nth-child(n){display:grid!important;grid-area:auto;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto auto;grid-template-areas:"head" "cards" "stat" "extra";min-width:0;min-height:0;gap:3px;padding:5px!important;align-items:start}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-seat .f7-tablet-info{grid-area:extra;min-width:0}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-seat .f7-head{grid-area:head}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-seat .f7-stat{grid-area:stat;display:flex;flex-wrap:wrap;gap:3px 7px;font-size:clamp(11px,1.25vw,16px)!important}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-opponents .f7-stat .f7-v3-stat:nth-child(3){display:flex}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-seat .f7-cards{grid-area:cards;display:grid!important;grid-template-columns:repeat(var(--f7-cols,5),minmax(0,1fr));gap:3px;min-height:0;align-content:start;overflow:visible}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-opponents .f7-cards>.f7-card{width:100%!important;max-width:58px;min-width:0;aspect-ratio:5/7;height:auto;font-size:clamp(13px,2vw,24px)}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-mine{display:grid;grid-area:mine;grid-template-columns:minmax(0,1fr);grid-template-areas:"head" "cards" "stat" "extra";gap:4px;min-height:0}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-mine .f7-cards>.f7-card{width:100%!important;max-width:104px;min-width:0;height:auto;aspect-ratio:5/7}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-seat .f7-progress{display:none}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-top{grid-area:top}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-middle{grid-area:mid;min-height:0!important;min-width:0;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;justify-items:center;gap:6px}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-middle>.f7-message{grid-column:2;min-width:0}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-middle .f7-deck-zone{grid-column:1;min-height:0}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-collection{grid-area:collection}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-actionwrap{grid-area:actions;position:relative;min-height:48px;max-height:100%;overflow:auto;overscroll-behavior:contain}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-log.f7-dialogue-log{grid-area:log;min-height:0;min-block-size:0;max-block-size:100%;block-size:100%}
}
@media (min-width:700px) and (orientation:portrait){
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-panel:has(.f7-round){grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "opp" "mid" "collection" "mine" "actions" "log";grid-template-rows:auto minmax(0,1.1fr) minmax(84px,.55fr) auto auto auto minmax(54px,.35fr);min-height:calc(100dvh - 30px)}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_):is([data-f7-opponents="3"],[data-f7-opponents="5"]) .f7-opponents{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (min-width:760px) and (min-height:520px) and (orientation:landscape){
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-panel:has(.f7-round){grid-template-columns:minmax(280px,1.15fr) minmax(0,1.45fr) minmax(130px,.52fr);grid-template-areas:"top top top" "opp mid log" "opp collection log" "opp mine log" "opp actions log";grid-template-rows:auto minmax(100px,1fr) auto minmax(0,1fr) minmax(50px,auto);height:calc(100dvh - 25px);min-height:0!important;max-height:none}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-log.f7-dialogue-log{display:none}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-tablet-log{display:flex;grid-area:log;flex-direction:column;gap:6px;min-width:0;min-height:0;padding:8px;border-radius:9px;background:#10283490;color:#fff2d6;overflow:hidden}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-tablet-log>b{font-size:clamp(12px,1.25vw,17px)}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-tablet-history{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;font-size:clamp(11px,1.1vw,15px);line-height:1.45;overflow-wrap:anywhere}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-tablet-history>div{padding:3px 0;border-bottom:1px solid #ffffff17}
 .g-flip7.g-flip7:not(#_):not(#_):not(#_):not(#_):not(#_) .f7-mine .f7-cards{overflow:auto;overscroll-behavior:contain}
}
`;
