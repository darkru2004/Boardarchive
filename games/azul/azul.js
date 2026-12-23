import {BoardDrag} from '../../sdk/src/board-drag.js';
const E=(function(){'use strict';
const COLORS=['blue','yellow','red','black','white'], P=[0,1,2,4,6,8,11,14], empty=()=>[0,0,0,0,0], sum=a=>a.reduce((x,y)=>x+y,0), range=n=>Array.from({length:n},(_,i)=>i), rowCount=a=>a.filter(x=>x>=0).length, target=(r,c)=>(r+c)%5;
function random(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function board(){return {score:0,wall:range(5).map(()=>Array(5).fill(-1)),lines:range(5).map(()=>({color:-1,n:0})),floor:[],penalties:0,overflow:0,placed:0,bonus:0};}
function refill(s){s.center=empty();s.marker=true;s.nextStart=null;s.factories=range(2*s.n+1).map(()=>{const a=empty();for(let i=0;i<4;i++){if(!s.bag.length&&s.discard.length){s.bag=shuffle(s,s.discard);s.discard=[];}if(!s.bag.length)break;a[s.bag.pop()]++;}return a;});s.turn=s.start;s.phase='draft';s.wallRow=0;s.wallIndex=0;if(!s.factories.some(a=>sum(a)))throw Error('No tiles available before game end');}
function create(n=2,mode='classic',seed=1,start=0){if(![2,3,4].includes(n)||!['classic','gray'].includes(mode)||!Number.isInteger(start)||start<0||start>=n)throw Error('Bad setup');const s={version:1,n,mode,rng:(seed>>>0)||1,round:1,start,turn:start,players:range(n).map(board),bag:[],discard:[],events:[],actions:0,winners:[]};for(let c=0;c<5;c++)for(let i=0;i<20;i++)s.bag.push(c);shuffle(s,s.bag);refill(s);return s;}
function columns(b,r,c,mode){if(b.wall[r].includes(c))return [];if(mode==='classic'){const k=target(r,c);return b.wall[r][k]===-1?[k]:[];}return range(5).filter(k=>b.wall[r][k]===-1&&!b.wall.some(a=>a[k]===c));}
function eligible(b,r,c){const l=b.lines[r];return l.n<r+1&&(l.n===0||l.color===c)&&!b.wall[r].includes(c);}
function legal(s){if(s.phase==='end')return [];const b=s.players[s.turn];if(s.phase==='wall'){const r=s.wallRow,c=b.lines[r].color,cs=columns(b,r,c,s.mode);return (cs.length?cs:[-1]).map(col=>({type:'wall',row:r,col}));}const out=[];for(let src=-1;src<s.factories.length;src++){const a=src===-1?s.center:s.factories[src];for(let c=0;c<5;c++)if(a[c]){for(let r=0;r<5;r++)if(eligible(b,r,c))out.push({type:'draft',src,color:c,row:r});out.push({type:'draft',src,color:c,row:-1});}}return out;}
function scoreAt(w,r,k){let h=1,v=1;for(let i=k-1;i>=0&&w[r][i]>=0;i--)h++;for(let i=k+1;i<5&&w[r][i]>=0;i++)h++;for(let i=r-1;i>=0&&w[i][k]>=0;i--)v++;for(let i=r+1;i<5&&w[i][k]>=0;i++)v++;return h===1&&v===1?1:(h>1?h:0)+(v>1?v:0);}
function bonuses(b){const rows=b.wall.filter(a=>rowCount(a)===5).length,cols=range(5).filter(k=>b.wall.every(a=>a[k]>=0)).length,colors=range(5).filter(c=>b.wall.every(a=>a.includes(c))).length;return {rows,cols,colors,total:rows*2+cols*7+colors*10};}
function floor(s,b,c,n=1){for(let i=0;i<n;i++){if(b.floor.length<7)b.floor.push(c);else if(c>=0){s.discard.push(c);b.overflow++;}}}
function event(s,e){if(s.events)s.events.push(e);}
function finishPlayer(s,b){const raw=P[b.floor.length],loss=Math.min(b.score,raw);b.penalties+=raw;b.score-=loss;for(const c of b.floor)if(c>=0)s.discard.push(c);b.floor=[];event(s,{type:'penalty',player:s.turn,raw,loss});}
function finishRound(s){if(s.players.some(b=>bonuses(b).rows)){for(const b of s.players){b.bonus=bonuses(b).total;b.score+=b.bonus;}const best=Math.max(...s.players.map(b=>b.score));const ids=range(s.n).filter(i=>s.players[i].score===best);const br=Math.max(...ids.map(i=>bonuses(s.players[i]).rows));s.winners=ids.filter(i=>bonuses(s.players[i]).rows===br);s.phase='end';event(s,{type:'end',winners:s.winners});return;}s.round++;s.start=s.nextStart??s.start;refill(s);event(s,{type:'round',round:s.round,start:s.start});}
function advanceWall(s){while(s.wallIndex<s.n){s.turn=(s.start+s.wallIndex)%s.n;const b=s.players[s.turn];while(s.wallRow<5){if(b.lines[s.wallRow].n===s.wallRow+1)return;s.wallRow++;}finishPlayer(s,b);s.wallIndex++;s.wallRow=0;}finishRound(s);}
function apply(s,a,check=true){if(s.phase==='end')throw Error('Game ended');const b=s.players[s.turn];if(s.phase==='draft'){const {src,color:c,row:r}=a,srcOK=Number.isInteger(src)&&src>=-1&&src<s.factories.length,arr=srcOK?(src===-1?s.center:s.factories[src]):null;if(check&&(!(a.type==='draft'&&arr&&Number.isInteger(c)&&c>=0&&c<5&&arr[c]>0&&Number.isInteger(r)&&r>=-1&&r<5&&(r===-1||eligible(b,r,c)))))throw Error('Illegal draft');const n=arr[c];arr[c]=0;if(src>=0){for(let k=0;k<5;k++){s.center[k]+=arr[k];arr[k]=0;}}else if(s.marker){s.marker=false;s.nextStart=s.turn;floor(s,b,-2);}let used=0;if(r>=0){const l=b.lines[r];used=Math.min(n,r+1-l.n);l.color=c;l.n+=used;}floor(s,b,c,n-used);event(s,{...a,player:s.turn,n,used});s.actions++;if(sum(s.center)===0&&!s.factories.some(x=>sum(x))){s.phase='wall';s.wallIndex=0;s.wallRow=0;advanceWall(s);}else s.turn=(s.turn+1)%s.n;
}else{const r=s.wallRow,l=b.lines[r],c=l.color,cs=columns(b,r,c,s.mode);if(check&&!(a.type==='wall'&&a.row===r&&(cs.includes(a.col)||(!cs.length&&a.col===-1))))throw Error('Illegal wall');if(a.col===-1){floor(s,b,c,l.n);event(s,{type:'blocked',player:s.turn,row:r,color:c,n:l.n});}else{b.wall[r][a.col]=c;const points=scoreAt(b.wall,r,a.col);b.score+=points;b.placed++;for(let i=1;i<l.n;i++)s.discard.push(c);event(s,{...a,player:s.turn,color:c,points});}l.n=0;l.color=-1;s.wallRow++;s.actions++;advanceWall(s);}return s;}
function clone(s){return {...s,players:s.players.map(b=>({...b,wall:b.wall.map(a=>a.slice()),lines:b.lines.map(l=>({...l})),floor:b.floor.slice()})),bag:s.bag.slice(),discard:s.discard.slice(),center:s.center.slice(),factories:s.factories.map(a=>a.slice()),events:null,winners:s.winners.slice()};}
function publicView(s){const {bag,discard,rng,events,...rest}=clone(s);return {...rest,bagCount:bag.length,discardCount:discard.length};}
function validate(s){const total=empty(),add=(c,n=1)=>{if(!Number.isInteger(c)||c<0||c>4)throw Error('Invalid color');total[c]+=n;};for(const c of [...s.bag,...s.discard])add(c);for(const a of [s.center,...s.factories])for(let c=0;c<5;c++){if(!Number.isInteger(a[c])||a[c]<0)throw Error('Bad supply');add(c,a[c]);}for(const b of s.players){if(b.score<0||b.floor.length>7)throw Error('Invalid board');for(let r=0;r<5;r++){const l=b.lines[r];if(l.n<0||l.n>r+1||(!l.n&&l.color!==-1)||(l.n&&b.wall[r].includes(l.color)))throw Error('Bad line');if(l.n)add(l.color,l.n);const seen=new Set();for(let k=0;k<5;k++){const c=b.wall[r][k];if(c<0)continue;if(seen.has(c)||(s.mode==='classic'&&target(r,c)!==k)||b.wall.filter(a=>a[k]===c).length>1)throw Error('Bad wall');seen.add(c);add(c);}}for(const c of b.floor)if(c!==-2)add(c);}if(total.some(n=>n!==20))throw Error('Tile conservation '+total);const markers=s.players.flatMap(b=>b.floor).filter(c=>c===-2).length;if(markers>1||(s.marker&&markers))throw Error('Duplicate marker');return true;}
return {COLORS,P,empty,sum,target,create,legal,apply,clone,publicView,validate,columns,eligible,scoreAt,bonuses};})();
const AI=(function(E){'use strict';
const {P,scoreAt,columns,eligible,sum}=E;
function supply(s){const a=s.center.slice();for(const f of s.factories)for(let c=0;c<5;c++)a[c]+=f[c];return a;}
function count(s,a){return (a.src===-1?s.center:s.factories[a.src])[a.color];}
function tileValue(b,r,c,mode){const cs=columns(b,r,c,mode);if(!cs.length)return -2;let best=-Infinity;for(const k of cs){let row=0,col=0,color=0,near=0;for(let i=0;i<5;i++){row+=b.wall[r][i]>=0;col+=b.wall[i][k]>=0;color+=b.wall[i].includes(c);}for(const [dr,dk] of [[1,0],[-1,0],[0,1],[0,-1]]){const y=r+dr,x=k+dk;if(y>=0&&y<5&&x>=0&&x<5&&b.wall[y][x]<0)near++;}const v=scoreAt(b.wall,r,k)+.19*near+.12*row*row+.23*col*col+.28*color*color;best=Math.max(best,v);}return best;}
function floorCost(b,extra){return P[Math.min(7,b.floor.length+extra)]-P[b.floor.length];}
function easy(s,a){const b=s.players[s.turn],n=count(s,a),m=a.src===-1&&s.marker?1:0;let used=0,v=0;if(a.row>=0){const l=b.lines[a.row],need=a.row+1-l.n;used=Math.min(need,n);v=used*.8+(used===need?3:0)+(l.n?0.45:0);}return v-floorCost(b,n-used+m)*1.35-(n-used)*.22;}
function normal(s,a,avail,hard=false){const b=s.players[s.turn],n=count(s,a),m=a.src===-1&&s.marker?1:0;let used=0,v=0;if(a.row>=0){const r=a.row,l=b.lines[r],need=r+1-l.n;used=Math.min(need,n);const val=tileValue(b,r,a.color,s.mode),left=need-used,remaining=avail[a.color]-n;const chance=left===0?1:Math.min(.78,.18+remaining/(left*(s.n+1)+1));v=(used/need)*Math.max(.3,val)*(.57+.43*chance)+used*.22+(left===0?1.7:0)+(l.n?.42:0)-(left>remaining?.9:0);if(hard&&left===0&&b.wall[r].filter(x=>x>=0).length===4){const best=Math.max(...s.players.filter((_,i)=>i!==s.turn).map(x=>x.score));v+=b.score>=best-2?2:-2;}}
const raw=floorCost(b,n-used+m),weight=b.score===0&&s.round===1?.90:1.18;v-=raw*weight+(n-used)*.26;if(m)v+=1.05;if(hard&&a.src>=0){let spill=0;for(let c=0;c<5;c++)if(c!==a.color)spill+=s.factories[a.src][c];v-=.035*spill;}return v;}
function sim(s,a){const players=s.players.slice(),old=players[s.turn],b={...old,lines:old.lines.slice(),floor:old.floor.slice()};players[s.turn]=b;const factories=s.factories.slice(),center=s.center.slice(),n=count(s,a);let marker=s.marker;if(a.src<0){center[a.color]=0;if(marker){marker=false;if(b.floor.length<7)b.floor.push(-2);}}else{const f=factories[a.src];for(let c=0;c<5;c++)if(c!==a.color)center[c]+=f[c];factories[a.src]=E.empty();}let used=0;if(a.row>=0){const l=b.lines[a.row];used=Math.min(n,a.row+1-l.n);b.lines[a.row]={color:a.color,n:l.n+used};}for(let i=used;i<n&&b.floor.length<7;i++)b.floor.push(a.color);return {...s,players,factories,center,marker,turn:(s.turn+1)%s.n};}
function ranked(s,hard=false){const avail=supply(s);return E.legal(s).map(a=>({a,v:normal(s,a,avail,hard)})).sort((a,b)=>b.v-a.v);}
function wall(s,level){const b=s.players[s.turn],r=s.wallRow,c=b.lines[r].color,actions=E.legal(s);if(actions.length===1)return actions[0];let best=actions[0],v=-Infinity;for(const a of actions){let q=scoreAt(b.wall,r,a.col);if(level!=='easy'){let col=0;for(let i=0;i<5;i++)col+=b.wall[i][a.col]>=0;q+=.35*col+.12*(2-Math.abs(2-a.col));if(level==='hard'){const w=b.wall.map(x=>x.slice());w[r][a.col]=c;const future={...b,wall:w};for(let j=r+1;j<5;j++){const l=b.lines[j];if(l.n){const cs=columns(future,j,l.color,s.mode);q+=cs.length?Math.max(...cs.map(k=>scoreAt(w,j,k)))*.28:-l.n*.9;}}}}if(q>v){v=q;best=a;}}return best;}
function choose(s,level='normal',rng=Math.random){if(s.phase==='wall')return wall(s,level);const acts=E.legal(s);if(!acts.length)throw Error('No legal action');if(level==='random')return acts[Math.floor(rng()*acts.length)];if(level==='easy'){let best=acts[0],v=-Infinity;for(const a of acts){const q=easy(s,a)+rng()*1.25;if(q>v){v=q;best=a;}}return best;}
const ranks=ranked(s,level==='hard');if(level!=='hard'||ranks.length===1)return ranks[0].a;
// Public-only beam: next opponents' likely moves, then own best response. No bag or RNG access.
const width=s.n===2?6:4,avail=supply(s),late=sum(avail)<=12;let best=ranks[0].a,bv=-Infinity;
for(const item of ranks.slice(0,width)){let t=sim(s,item.a),opp=0,own=0;for(let i=0;i<s.n-1;i++){const rr=ranked(t,true);if(!rr.length)break;opp+=rr[0].v;t=sim(t,rr[0].a);}if(t.turn===s.turn){const rr=ranked(t,true);if(rr.length)own=rr[0].v;}const q=item.v+(late?.63:.37)*own-(s.n===2?(late?.88:.53):(late?.58:.32))*opp/(s.n-1);if(q>bv){bv=q;best=item.a;}}return best;}
return {choose,sim,normal,easy};})(E);
function makeAzul(E,AI){
const meta={id:'azul',name:'아줄',version:'0.3.2',players:{min:2,max:4},minutes:35,autosave:{schema:1},net:{guests:3}};
const names=['파랑','노랑','빨강','검정','흰색'],glyph=['●','✿','◆','✦','✚'],colors=['#166d9e','#dba72c','#b94040','#30343c','#e5eee9'];
const rand=r=>typeof r==='function'?r():r?.next?.()??Math.random(),clone=s=>JSON.parse(JSON.stringify(s));
const newGame=({players,rng,mode='classic'})=>E.create(players.length,mode,Math.floor(rand(rng)*4294967296),0);
// Read-only score audit. Actual floor deductions are not the raw penalty total.
function scoreLedger(s,seat){
 const b=s.players[seat],events=s.events||[],bonus=E.bonuses(b),applied=b.bonus||0;
 let round=1,gain=0,loss=0,raw=0,placed=0,rows=[],group={round,gain:0,loss:0,raw:0,tiles:[]};
 const flush=()=>{if(group.tiles.length||group.raw||group.loss||group.settled)rows.push(group);};
 for(const e of events){
  if(e.type==='round'){flush();round=e.round;group={round,gain:0,loss:0,raw:0,tiles:[]};continue;}
  if(e.player!==seat)continue;
  if(e.type==='wall'){gain+=e.points;placed++;group.gain+=e.points;group.tiles.push({row:e.row,color:e.color,points:e.points});}
  if(e.type==='penalty'){raw+=e.raw;loss+=e.loss;group.raw+=e.raw;group.loss+=e.loss;group.settled=true;}
 }
 flush();
 const complete=(s.eventCount??events.length)===events.length&&placed===b.placed&&raw===b.penalties&&gain-loss+applied===b.score;
 return {seat,score:b.score,complete,gain:complete?gain:null,loss:complete?loss:null,raw:b.penalties,net:b.score-applied,bonus:{rows:bonus.rows,cols:bonus.cols,colors:bonus.colors,total:bonus.total,applied},pending:E.P[b.floor.length],ended:s.phase==='end',rounds:complete?rows:[]};
}
// Persist compact, versioned round tuples instead of repeating object keys for every tile.
// All aggregate values remain exact, even if an unusually long match needs history pruning.
function recordDetail(s){
 const scoreLedgerRows=s.players.map((b,i)=>{const l=scoreLedger(s,i);return {...l,rounds:l.rounds.map(g=>[g.round,g.gain,g.loss,g.raw,g.tiles.map(t=>[t.row,t.color,t.points])])};});
 const d={mode:s.mode,round:s.round,penalties:s.players.map(b=>b.penalties),bonuses:s.players.map(b=>b.bonus),ledgerVersion:1,scoreLedger:scoreLedgerRows};
 while(JSON.stringify(d).length>3900){
  const oldest=scoreLedgerRows.filter(l=>l.rounds.length).sort((a,b)=>a.rounds[0][0]-b.rounds[0][0]||a.seat-b.seat)[0];
  if(!oldest)break;
  oldest.rounds.shift();oldest.omittedRounds=(oldest.omittedRounds||0)+1;
 }
 return d;
}
const result=s=>({ranking:s.players.map((b,seat)=>({seat,score:b.score,rank:1+s.players.filter(o=>o.score>b.score||(o.score===b.score&&E.bonuses(o).rows>E.bonuses(b).rows)).length})),summary:s.players.map(b=>b.score).join(' : '),detail:recordDetail(s)});
const same=(a,b)=>a.type===b.type&&(a.type==='wall'?a.row===b.row&&a.col===b.col:a.src===b.src&&a.color===b.color&&a.row===b.row);
function botChoose(s,t={},rng,opts={}){
 const v=E.publicView(s),acts=E.legal(v),skill=Math.max(1,Math.min(10,t.skill??5)),agg=(t.aggression??5)/10,risk=(t.risk??5)/10,pat=(t.patience??5)/10;
 if(!acts.length)return {move:null,reason:'none'};
 if(t.random)return {move:acts[Math.floor(rand(rng)*acts.length)],reason:'random'};
 if(acts.length===1)return {move:acts[0],reason:v.phase==='wall'?'wall':'forced'};
 const blend=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
 const connect=blend(skill,2,6),plan=blend(skill,4,8),denyWeight=blend(skill,5,9),look=blend(skill,7,10);
 const supply=w=>{const a=w.center.slice();for(const f of w.factories)for(let c=0;c<5;c++)a[c]+=f[c];return a;};
 function wallQuality(b,r,c,k,mode){
  const wall=b.wall.map(row=>row.slice());wall[r][k]=c;
  const row=wall[r].filter(x=>x>=0).length,col=wall.filter(x=>x[k]>=0).length,color=wall.filter(x=>x.includes(c)).length;
  const near=([[0,1],[0,-1],[1,0],[-1,0]]).filter(([dr,dc])=>wall[r+dr]?.[k+dc]===-1).length;
  return E.scoreAt(wall,r,k)+plan*(.12*near+.13*(row*row-(row-1)**2)+.26*(col*col-(col-1)**2)+.30*(color*color-(color-1)**2));
 }
 const b=v.players[v.turn];
 if(v.phase==='wall'){
  let best=acts[0],bv=-Infinity;
  for(const a of acts){if(a.col<0)continue;const r=a.row,c=b.lines[r].color;let q=E.scoreAt(b.wall,r,a.col)*( .5+.5*connect)+plan*(wallQuality(b,r,c,a.col,v.mode)-E.scoreAt(b.wall,r,a.col));
   if(plan){const wall=b.wall.map(x=>x.slice());wall[r][a.col]=c;for(let j=r+1;j<5;j++){const l=b.lines[j];if(l.n){const cs=E.columns({...b,wall},j,l.color,v.mode);q+=plan*(cs.length?.22*Math.max(...cs.map(k=>E.scoreAt(wall,j,k))):-l.n*.8);}}}
   if(q>bv){bv=q;best=a;}
  }return {move:best,reason:'wall'};
 }
 function ranked(w,traits=false){const board=w.players[w.turn],avail=supply(w),total=E.sum(avail),opp=w.players.filter((_,i)=>i!==w.turn),leader=Math.max(...opp.map(o=>o.score)),cache=new Map(),demands=new Map();
  const value=(r,c)=>{const key=r*5+c;if(cache.has(key))return cache.get(key);let val=-2;const wall=board.wall.map(x=>x.slice());if(plan&&w.mode==='classic')for(let j=0;j<r;j++){const l=board.lines[j];if(l.n===j+1){const ks=E.columns({...board,wall},j,l.color,w.mode);if(ks.length)wall[j][ks[0]]=l.color;}}
   for(const k of E.columns({...board,wall},r,c,w.mode))val=Math.max(val,wallQuality({...board,wall},r,c,k,w.mode));cache.set(key,val);return val;};
  const denial=(c,n)=>{const key=c*101+n;if(demands.has(key))return demands.get(key);let best=0;for(let i=0;i<w.n;i++){if(i===w.turn)continue;const o=w.players[i];let q=0;for(let r=0;r<5;r++)if(E.eligible(o,r,c)){const need=r+1-o.lines[r].n;const ks=E.columns(o,r,c,w.mode);if(ks.length)q=Math.max(q,Math.min(n,need)/need*(1+Math.max(...ks.map(k=>E.scoreAt(o.wall,r,k))))*(n>=need?1:.5));}const weight=traits?(t.targetMode==='leader'&&o.score===leader?1.35:1)*(opts.rivalSeats?.includes(i)?1.15:1):1;best+=q*weight;}best/=w.n-1;demands.set(key,best);return best;};
  return E.legal(w).map(a=>{const n=(a.src<0?w.center:w.factories[a.src])[a.color],marker=a.src<0&&w.marker?1:0,r=a.row,c=a.color,need=r<0?0:r+1-board.lines[r].n,used=Math.min(n,need),spill=n-used,left=need-used;
   let q=0;if(r>=0){const l=board.lines[r],easy=used*.55+(left===0?3:0)+(l.n?.35:0),remaining=avail[c]-n,prob=left===0?1:Math.min(.84,.12+remaining/(left*(w.n+.5))),val=value(r,c),smart=(used/need)*Math.max(.2,val)*(.55+.45*prob)+used*.22+(left===0?1.6:0)+(l.n?.42:0)-(left>remaining?.8:0);
    q=easy*(1-connect)+smart*connect; // Beginners prefer a completed row over an uncertain investment.
    if(skill<4&&r>0&&left>0)q-=.75*(4-skill); if(skill>=8)q=q*.45+AI.normal(w,a,avail,true)*.55;
    if(plan&&left===0&&board.wall[r].filter(x=>x>=0).length===4){const ours=board.score+E.bonuses(board).total+Math.max(1,val)+2,others=Math.max(...opp.map(o=>o.score+E.bonuses(o).total));q+=plan*(ours>=others?1.7:-2.0);}
   }
   const raw=E.P[Math.min(7,board.floor.length+spill+marker)]-E.P[board.floor.length];q-=(raw*(1.4-.23*connect)+spill*.23)*(skill>=8&&r>=0?.45:1);q+=marker*(.15+.95*plan)*(skill>=8&&r>=0?.45:1);
   if(denyWeight)q+=denyWeight*(.08+.05*(traits?agg:.5))*denial(c,n);
   if(traits)q+=(risk-.5)*spill*.28+(pat-.5)*(left===0&&need>0?-.14:used*.15);
   return {a,v:q,used,need,spill};}).sort((a,b)=>b.v-a.v);
 }
 const ranks=ranked(v,true);let best=ranks[0],bestVal=-Infinity;
 if(look>0){const width=Math.min(ranks.length,Math.round(2+look*(v.n===2?5:3))),late=E.sum(supply(v))<=12;
  for(const item of ranks.slice(0,width)){let w=AI.sim(v,item.a),opp=0;for(let i=0;i<v.n-1;i++){const rr=ranked(w);if(!rr.length)break;opp+=rr[0].v;w=AI.sim(w,rr[0].a);}const own=w.turn===v.turn?(ranked(w)[0]?.v??0):0,q=item.v+look*((late?.62:.36)*own-(v.n===2?.65:.30)*opp/(v.n-1));if(q>bestVal){bestVal=q;best=item;}}
 }
 const equivalent=ranks.filter(x=>Math.abs(x.v-best.v)<1e-9);if(!look&&equivalent.length>1)best=equivalent[Math.floor(rand(rng)*equivalent.length)];
 return {move:best.a,reason:best.spill?'risk':denyWeight>.4&&agg>.65?'block':best.used===best.need?'complete':'plan'};
}
function viewFor(s,seat){return {...E.publicView(s),events:s.events.slice(-24),eventCount:s.events.length};}
function remoteMoveOK(s,seat,a){if(!s||s.phase==='end'||s.turn!==seat||!a||typeof a!=='object'||Array.isArray(a))return false;const keys=Object.keys(a).sort().join(',');if(a.type==='draft'){if(keys!=='color,row,src,type'||![a.src,a.color,a.row].every(Number.isInteger))return false;}else if(a.type==='wall'){if(keys!=='col,row,type'||![a.row,a.col].every(Number.isInteger))return false;}else return false;return E.legal(s).some(m=>same(m,a));}
function mount(container,ctx){
 const root=document.createElement('div');root.className='g-azul';container.append(root);
 const style=document.createElement('style');style.textContent=AZUL_TABLE_CSS;root.append(style);
 const q=sel=>root.querySelector(sel),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const duel=ctx.players.length===2;const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[],remote=seat=>host&&net.isRemote(seat);const me=ctx.players.findIndex(p=>p.human),humanSeat=guest?net.seat:me<0?0:me;
 let s=null,selection=null,timer=null,dead=false,finished=false,expanded=-1,speech='',waiting=false,disconnected=!!(guest&&net.lost),lastRev=-1,finishing=false,speechTimer=null,speechSeat=null,scoreSeat=null,detailSeat=null,publicHistory=[],presenting=false,skipPresentation=false;const fx=ctx.fx?.scope?.(root);function effect(scene,opts={}){try{return Promise.resolve(fx?.play?.(scene,opts)).catch(()=>{});}catch{return Promise.resolve();}}
 const art=(group,i=0)=>{const slots=ctx.artAt?.(group);return (Array.isArray(slots)?slots[i]:ctx.art?.(group)?.[i])??null;};
 const imgs=Array.from({length:5},(_,i)=>art('tile',i));
 function setImg(el,url){if(el&&url)el.style.backgroundImage='url('+JSON.stringify(url)+')';}
 setImg(root,art('bg'));
 const playerName=i=>ctx.players[i]?.name??(i===humanSeat?'나':'AI '+i);
 function showSpeech(seat,line){speechSeat=seat;speech=String(line||'');clearTimeout(speechTimer);syncSpeech();if(speech)speechTimer=setTimeout(()=>{if(dead)return;speech='';speechSeat=null;syncSpeech();},ctx.readMs?.(speech)??3500);}
 function syncSpeech(){for(const el of root.querySelectorAll('[data-speaker]')){const show=!!speech&&+el.dataset.speaker===speechSeat;el.textContent=show?speech:'';el.hidden=!show;}const strip=q('.az-market-speech');if(strip)strip.textContent=speech?playerName(speechSeat)+' · '+speech:'';}
 const human=()=>!!s&&!dead&&!finished&&!finishing&&!presenting&&!waiting&&!disconnected&&s.turn===humanSeat&&s.phase!=='end';
 function tile(c,extra='',attr='',button=false){const tag=button?'button':'span',cl=c===-1?'az-empty':c===-2?'az-marker':(c===1||c===4?'az-dark':'')+(imgs[c]?' az-art':'');return `<${tag} ${button?'type="button"':''} class="az-tile ${cl} ${extra}" ${c>=0?`style="--tilecolor:${colors[c]}" data-tile="${c}"`:''} ${attr} ${button?`aria-label="${c===-2?'선공 마커':names[c]??'빈 칸'}"`:''}>${c===-2?'1':c<0?'':glyph[c]}</${tag}>`;}
 function legalDraft(row){return human()&&selection&&E.legal(s).some(a=>a.type==='draft'&&a.src===selection.src&&a.color===selection.color&&a.row===row);}
 function marketTiles(src,arr){return arr.map((n,c)=>Array.from({length:n},()=>tile(c,selection?.src===src&&selection.color===c?'az-selected':'',`data-src="${src}" data-color="${c}" ${human()&&s.phase==='draft'?'':'disabled'}`,true)).join('')).join('');}
 function board(b,i){const own=i===humanSeat,acts=own&&human()?E.legal(s):[],isWall=s.phase==='wall';let left='',right='';
 for(let r=0;r<5;r++){const l=b.lines[r],ok=own&&legalDraft(r);left+=`<div class="az-line ${ok?'az-valid':''}" data-row="${r}" data-seat="${i}" role="button" tabindex="${ok?0:-1}" aria-label="${r+1}번째 패턴 줄">${Array.from({length:r+1},(_,j)=>tile(j>=r+1-l.n?l.color:-1)).join('')}</div>`;
 right+=`<div class="az-wallrow">${b.wall[r].map((c,k)=>{const ghost=c<0&&s.mode==='classic',ok=isWall&&acts.some(a=>a.row===r&&a.col===k);return tile(ghost?(k-r+5)%5:c,(ghost?'az-ghost ':'')+(ok?'az-valid':''),`data-wall="${r},${k}" data-seat="${i}" ${ok?'':'disabled'}`,true)}).join('')}</div>`;}
 const floor=Array.from({length:7},(_,k)=>`<div class="az-floorcell">-${E.P[k+1]-E.P[k]}${tile(b.floor[k]??-1)}</div>`).join('');
 const bonus=E.bonuses(b),isExpanded=expanded===i;
 const lastScore=duel?s.events.slice().reverse().find(e=>e.player===i&&(e.type==='wall'||e.type==='penalty'&&e.loss>0)):null;
 const delta=lastScore?(lastScore.type==='wall'?'+'+lastScore.points:'−'+lastScore.loss):'';
 const score=`<button type="button" class="az-score-open" data-score="${i}" aria-label="${esc(playerName(i))} 점수 구성 보기" title="점수 구성 보기"><span class="az-score">${b.score}</span><span class="az-score-caption">점수</span></button>`;
 const name=`<span class="az-name" title="${esc(playerName(i))}">${esc(playerName(i))}${s.nextStart===i?' · ①':''}</span>`;
 const person=`<span class="az-person">${name}<span class="az-seat-state">${s.phase!=='end'&&s.turn===i?'● 차례':own?'내 작업판':'−'+E.P[b.floor.length]}${delta?' · '+delta:''}</span>${own?'':`<span class="az-speech" data-speaker="${i}" aria-live="polite" hidden></span>`}</span>`;
 return `<section class="az-board ${s.turn===i?'az-active':''} ${isExpanded?'az-expanded':''}" data-board="${i}"><header class="az-head"><span class="az-watermark" aria-hidden="true"></span><span data-ui-role="${s.turn===i?'avatar-active':'avatar-inactive'}" data-avatar="${i}"></span>${person}${score}</header><div class="az-grid"><div class="az-col">${left}</div><div class="az-col">${right}</div></div> ${duel||own?'':`<button type="button" class="az-compact" data-expand="${i}" aria-label="${esc(playerName(i))} 작업판 상세"><span class="az-mini-wall">${b.wall.flatMap((row,r)=>row.map((c,k)=>tile(c<0&&s.mode==='classic'?(k-r+5)%5:c,c<0&&s.mode==='classic'?'az-ghost':'',`data-mini-wall="${r},${k}"`))).join('')}</span><span class="az-mini-lines">${b.lines.map((l,r)=>`<span class="az-mini-line" data-mini-line="${r}" style="--mini-color:${l.n?colors[l.color]:'#ffffff18'}" aria-label="${r+1}줄 ${l.n}개">${l.n}/${r+1}</span>`).join('')}</span><span class="az-detail-caption">작업판 보기 ›</span></button>`}<div class="az-foot"><div class="az-floor ${own&&legalDraft(-1)?'az-valid':''}" data-row="-1" data-seat="${i}" role="button" tabindex="${own&&legalDraft(-1)?0:-1}" aria-label="바닥 감점 줄">${floor}</div><div class="az-info"><span>가로 ${bonus.rows} · 세로 ${bonus.cols} · 색상 ${bonus.colors}</span><span>감점 −${E.P[b.floor.length]}</span></div></div>${own&&isWall&&acts.length===1&&acts[0].col===-1?'<button class="az-button" data-ui-role="button-primary" data-blocked>배치 불가 · 바닥으로</button>':''}</section>`;
 }
 let standingTurn=null;function render(){if(!s)return;const turn=s.phase==='end'?null:s.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}const market=q('.az-factories'),center=q('.az-center-tiles'),mine=q('.az-me-body'),opps=q('.az-opps');
 q('.az-status').textContent=s.phase==='end'?'게임 종료':`R${s.round} · ${s.turn===humanSeat?'내 차례':playerName(s.turn)} · ${s.phase==='wall'?'벽면 배치':'타일 선택'}`;
 const supply=q('.az-supply');supply.replaceChildren(document.createTextNode(s.mode==='classic'?'기본판':'회색 벽면'));
 const supplyItem=(group,label,count)=>{const item=document.createElement('span');item.style.whiteSpace='nowrap';item.append(document.createTextNode(' · '));const url=art(group);if(typeof url==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(url)){const image=document.createElement('img');image.src=url;image.alt='';image.draggable=false;image.style.cssText='width:1em;height:1em;object-fit:contain;vertical-align:-.1em;margin-right:2px';image.addEventListener('error',()=>image.remove(),{once:true});item.append(image);}item.append(document.createTextNode(label+' '+count));supply.append(item);};
 supplyItem('bag','주머니',s.bagCount??s.bag?.length??0);supplyItem('discard','폐기',s.discardCount??s.discard?.length??0);if(net)supply.append(document.createTextNode(' · 멀티플레이'));
 q('.az-hint').textContent=presenting?'라운드 정산 중':human()?(s.phase==='wall'?'벽면의 강조된 칸을 선택':selection?'강조된 패턴 줄 또는 바닥에 놓기':'같은 색 타일 묶음을 선택하거나 끌어 놓기'):disconnected?'연결 종료 · 메뉴에서 나가기':waiting?'방장 확인을 기다리는 중…':'상대의 차례';
 q('.az-market-count').textContent=s.factories.filter(f=>E.sum(f)).length+'/'+s.factories.length;market.innerHTML=s.factories.map((f,i)=>`<div class="az-factory ${E.sum(f)?'':'az-empty-factory'}"><div class="az-tiles">${marketTiles(i,f)}</div><small>${i+1}</small></div>`).join('');
 center.innerHTML=(s.marker?tile(-2):'')+marketTiles(-1,s.center);
 mine.innerHTML=board(s.players[humanSeat],humanSeat);
 opps.style.setProperty('--az-opponents',s.n-1);opps.innerHTML=s.players.map((b,i)=>i===humanSeat?'':board(b,i)).join('');
 syncSpeech();
 if(ctx.numberMotion)s.players.forEach((b,i)=>{const slot=root.querySelector('[data-board="'+i+'"] .az-score');if(slot)ctx.numberMotion.bind(slot,'az-score-'+i,b.score,{tier:'hero',semanticRole:'score-total',size:i===humanSeat||duel?22:17,minDigits:1,duration:360,animate:!botSeat(i)});});
 root.querySelectorAll('[data-avatar]').forEach(el=>{try{const a=ctx.avatar?.(+el.dataset.avatar,ctx.ui?.theme?'css':duel||+el.dataset.avatar===humanSeat?56:36);if(a?.nodeType){el.append(a);{const mark=el.closest('.az-head')?.querySelector('.az-watermark');if(mark&&a.style.backgroundImage){mark.style.backgroundImage=a.style.backgroundImage;mark.classList.toggle('az-standing-mark',a.matches('.ba-profile-standing,[data-ba-standing]'));}}}}catch{}});
 root.querySelectorAll('[data-tile]').forEach(el=>{const u=imgs[+el.dataset.tile];if(u)el.style.setProperty('--tileimg','url('+JSON.stringify(u)+')');});
 // Flat table: intentionally do not paint board/factory decorative backing images.
 root.querySelectorAll('.az-empty').forEach(el=>setImg(el,art('slot')));
 root.querySelectorAll('.az-marker').forEach(el=>setImg(el,art('first-player')));
 syncSelection();if(scoreSeat!==null)renderScore();if(detailSeat!==null)renderDetail();
 q('.az-log').textContent='';for(const ev of s.events.slice(-36).reverse()){const el=document.createElement('div');el.textContent=ev.type==='draft'?`${playerName(ev.player)} · ${names[ev.color]} ${ev.n}개 → ${ev.row<0?'바닥':ev.row+1+'줄'}`:ev.type==='wall'?`${playerName(ev.player)} · ${ev.row+1}행 ${names[ev.color]} 벽면 +${ev.points}점`:ev.type==='penalty'?`${playerName(ev.player)} · 바닥 −${ev.loss}점${ev.raw!==ev.loss?' (원래 −'+ev.raw+'점)':''}`:ev.type==='round'?`라운드 ${ev.round}`:ev.type==='blocked'?`${playerName(ev.player)} · 배치 불가`:'게임 종료';q('.az-log').append(el);}
 }
 function syncSelection(){if(!s)return;const hint=q('.az-hint'),cancel=q('[data-cancel-selection]'),skip=q('[data-skip-settlement]'),preview=q('.az-preview-line');const valid=human()&&s.phase==='draft'&&selection;root.classList.toggle('az-choosing',!!valid);if(cancel)cancel.hidden=!valid;if(skip)skip.hidden=guest||!(presenting||finishing&&fx?.on);if(preview)preview.textContent='';if(!valid)return;const n=(selection.src<0?s.center:s.factories[selection.src])?.[selection.color]||0,b=s.players[humanSeat],labels=[];if(hint)hint.textContent=names[selection.color]+' '+n+'개 · 놓을 줄 선택';for(const el of root.querySelectorAll('.az-me [data-row].az-valid')){const r=+el.dataset.row,used=r<0?0:Math.min(n,r+1-b.lines[r].n),extra=n-used;const label=r<0?'바닥 '+n:(r+1)+'줄 '+used+(extra?'(+'+extra+'↓)':'');labels.push(label);el.title=label;}if(preview)preview.textContent=labels.join(' · ');}
 function renderScore(){const b=s?.players[scoreSeat],dialog=q('.az-score-dialog');if(!b||!dialog)return;const audit=guest?{...s,events:publicHistory}:s,l=scoreLedger(audit,scoreSeat),v=l.bonus;
 const item=(label,value)=>`<div class="az-ledger-row"><span>${label}</span><b>${value}</b></div>`;
 const equation=l.complete?item('벽면 배치 누적 득점','+'+l.gain)+item('실제 바닥 감점','−'+l.loss):item('보너스 전 순득점',l.net+'점');
 dialog.querySelector('.az-score-title').textContent=playerName(scoreSeat)+' · 점수 구성';
 dialog.querySelector('.az-score-detail').innerHTML=`<div class="az-score-total"><span>${l.ended?'최종':'현재'} 점수</span><strong>${l.score}점</strong></div><section class="az-score-bonus">${equation}${item('반영된 종료 보너스','+'+v.applied)}${item('합계',l.score+'점')}${l.complete&&l.raw!==l.loss?'<small>바닥 원래 감점 −'+l.raw+'점 중 0점 하한으로 실제 −'+l.loss+'점 반영</small>':''}${l.complete?'':'<small>이전 득점 내역이 일부 누락되어 순득점만 표시합니다.</small>'}</section>${l.ended?'':`<div class="az-score-note">아직 반영되지 않은 바닥 감점: −${l.pending}점<br>라운드 정산 시 적용 (점수는 0점 미만 불가)</div>`}<section class="az-score-bonus"><b>${l.ended?'확정 종료 보너스':'현재 완성 기준 종료 보너스 · 미반영'}</b>${item('가로 '+v.rows+'줄 × 2','+'+v.rows*2)}${item('세로 '+v.cols+'줄 × 7','+'+v.cols*7)}${item('같은 색 '+v.colors+'종 × 10','+'+v.colors*10)}${item('합계','+'+v.total+'점')}</section>${l.rounds.slice().reverse().map(g=>`<section class="az-score-round"><h4>라운드 ${g.round} · 순득점 ${g.gain-g.loss>=0?'+':''}${g.gain-g.loss}점</h4>${g.tiles.map(t=>item((t.row+1)+'행 · '+names[t.color]+' 타일','+'+t.points)).join('')}${item('벽면 소계','+'+g.gain)}${item('바닥 실제 감점','−'+g.loss)}${g.raw!==g.loss?'<small>원래 감점 −'+g.raw+'점</small>':''}</section>`).join('')||'<p>표시할 라운드별 득점이 없습니다.</p>'}`;}
 function save(){if(!net&&s&&!finished&&s.phase!=='end')ctx.autosave?.(clone(s));}
 function target(seat){return q('[data-board="'+seat+'"]');}
 function sourceFor(a,seat){if(!a)return null;const sel=a.type==='draft'?'[data-src="'+a.src+'"][data-color="'+a.color+'"]':'[data-board="'+seat+'"] [data-row="'+a.row+'"] .az-tile:not(.az-empty)';const nodes=[...root.querySelectorAll(sel)].filter(el=>el.getBoundingClientRect().width);try{return nodes.map(el=>{const node=el.cloneNode(true),r=el.getBoundingClientRect();node.style.setProperty('--az-tile',r.width+'px');node.style.width=r.width+'px';node.style.height=r.height+'px';return {from:fx?.rect?.(el),node}}).filter(x=>x.from)}catch{return null}}
 const botSeat=i=>Number.isInteger(i)&&i!==humanSeat&&!ctx.players[i]?.human&&!ctx.players[i]?.remote&&!remote(i);
 const showSettlement=e=>!(['wall','penalty','blocked'].includes(e.type)&&botSeat(e.player));
 async function present(events,before,source){events=events.filter(showSettlement);if(!events.length||dead)return;const snapshot=s,live=()=>!dead&&!skipPresentation&&s===snapshot,visible=el=>el?.isConnected&&el.getBoundingClientRect().width>0;const main=events.find(e=>['draft','wall','blocked'].includes(e.type));
 async function land(el,kind,src,index){if(!live()||!visible(el))return;const hit=()=>live()&&visible(el)?effect('cardAction',{el,kind,sound:index===0,power:1}):Promise.resolve();if(src?.from&&src.node&&fx?.fly){const rect=fx.rect?.(el);if(rect?.w>0){try{await fx.fly({from:src.from,to:el,node:src.node,size:{w:rect.w,h:rect.h},dur:280,arc:.08,spin:0,hide:true,land:false,trail:false});}catch{}}}await hit();}
 if(main){const b=target(main.player),old=before?.players?.[main.player],now=s.players[main.player];if(main.type==='draft'&&b&&now){let placed=[];if(main.row>=0&&now.lines[main.row].color===main.color){const added=Math.max(0,now.lines[main.row].n-(old?.lines?.[main.row]?.n??0));placed=[...b.querySelectorAll('[data-row="'+main.row+'"] .az-tile:not(.az-empty)')].slice(0,Math.min(main.used,added));}
 const floor=b.querySelector('.az-floor'),start=old?.floor?.length??0,newFloor=[...(floor?.querySelectorAll('.az-floorcell .az-tile')||[])].slice(start,now.floor.length).filter(el=>+el.dataset.tile===main.color);
 const mini=main.row>=0?b.querySelector('[data-mini-line="'+main.row+'"]'):null;if(!placed.some(visible)&&visible(mini)&&main.used>0)fx?.glow?.(mini,'#a7e5bb');const limit=6;const motion=Promise.all([...placed.map((el,i)=>land(el,'tileJoin',i<limit?source?.[i]:null,i)),...newFloor.map((el,i)=>land(el,'ceramicCrack',i+placed.length<limit?source?.[main.used+i]:null,i+placed.length))]);if(!net&&presenting)await motion;
 if(live()&&main.n>main.used)try{fx?.float?.(visible(floor)?floor:b.querySelector('.az-score'),'초과 '+(main.n-main.used)+'개',{size:16,color:'#d8a494'});}catch{}
 }}
 for(const e of events){if(!live())break;const b=target(e.player),score=b?.querySelector('.az-score');if(e.type==='wall'){const at=(r,c)=>{const full=b?.querySelector('[data-wall="'+r+','+c+'"]');return visible(full)?full:b?.querySelector('[data-mini-wall="'+r+','+c+'"]');},el=at(e.row,e.col);await land(el,e.points>1?'scoreChain':'tileJoin',e===main?source?.[0]:null,0);if(!live())break;const wall=snapshot.players[e.player].wall;if(e.points>1){for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]])for(let r=e.row+dr,c=e.col+dc;r>=0&&r<5&&c>=0&&c<5&&wall[r][c]>=0;r+=dr,c+=dc){const near=at(r,c);if(visible(near))fx?.glow?.(near,'#ffe3a2');}}if(e.points>=4)ctx.standingAvatars?.event?.(e.player,'good');settleText(playerName(e.player)+' · '+(e.row+1)+'행 연결 +'+e.points+'점');await effect('score',{el:score,amount:e.points,power:1});if(!net)await fx?.wait?.(180);}else if(e.type==='blocked'){const floor=b?.querySelector('.az-floor');await effect('cardAction',{el:visible(floor)?floor:score,kind:'ceramicCrack',power:1});}else if(e.type==='penalty'&&e.raw>0){const floor=b?.querySelector('.az-floor');if(visible(floor))fx?.glow?.(floor,'#f19a82');if(e.raw>=4)ctx.standingAvatars?.event?.(e.player,'bad');settleText(playerName(e.player)+' · 바닥 −'+e.loss+'점'+(e.raw!==e.loss?' (0점 하한)':''));if(e.loss>0)await effect('loss',{el:score,amount:e.loss});if(!net)await fx?.wait?.(220);}else if(e.type==='round'){await effect('roundEnd',{text:'라운드 '+(e.round-1)+' 종료',sub:'ROUND '+e.round});}}
 if(live()&&s.phase!=='end'&&s.turn!==before?.turn&&s.turn===humanSeat)effect('turnStart',{el:target(humanSeat),mine:true});
 }
 function settleText(text){if(dead||skipPresentation||!(presenting||finishing))return;const el=q('.az-hint');if(el)el.textContent=text;}
 async function finishGame(r){if(dead||finished||finishing||!r)return;finishing=true;skipPresentation=false;clearTimeout(timer);selection=null;for(const d of root.querySelectorAll('dialog[open]'))d.close();if(s)render();/* Host deletes autosave only after record persistence succeeds. */if(host)net.end(r);const won=r.ranking.some(x=>x.seat===humanSeat&&x.rank===1),score=target(humanSeat)?.querySelector('.az-score'),ledger=r.detail?.scoreLedger?.find(l=>l.seat===humanSeat);
 try{if(!guest&&fx?.on&&ledger&&!skipPresentation){let subtotal=ledger.net;settleText('최종 정산 · 기본 '+subtotal+'점');await fx.wait?.(260);for(const [name,count,unit] of [['가로',ledger.bonus.rows,2],['세로',ledger.bonus.cols,7],['같은 색',ledger.bonus.colors,10]]){if(dead||skipPresentation)break;const amount=count*unit;if(!amount)continue;subtotal+=amount;settleText(name+' '+count+' × '+unit+' = +'+amount+' · '+subtotal+'점');await effect('score',{el:score,amount,power:1});await fx.wait?.(350);}if(!dead&&!skipPresentation){settleText('최종 '+ledger.score+'점');await fx.wait?.(220);}}if(!dead){ctx.standingAvatars?.finish(r);if(!skipPresentation)await effect(won?'win':'lose',{el:score,board:target(humanSeat)});}}finally{if(!dead&&!finished){finished=true;ctx.finish?.(r);}}}

 function apply(a,reason,fromRemote=false,ai=false,motionPresented=false){
 if(dead||finished||finishing||presenting||!s)return false;
 if(guest){if(!human()||!remoteMoveOK(s,humanSeat,a))return false;waiting=true;selection=null;render();if(!net.move(a)){waiting=false;render();q('.az-hint').textContent='행동 전송 실패 · 다시 선택하세요.';return false;}return true;}
 const seat=s.turn;if(fromRemote?!remote(seat):ai?(seat===humanSeat||remote(seat)):!human())return false;
 if(!remoteMoveOK(s,seat,a))return false;
 const prev=s.events.length,before=s,source=motionPresented?null:sourceFor(a,seat),next=clone(s);E.apply(next,a);E.validate(next);s=next;selection=null;const events=s.events.slice(prev);
 const reaction=events.find(e=>e.type==='penalty'&&e.raw>=4&&e.player!==humanSeat&&!ctx.players[e.player]?.remote);const ev=events.find(e=>e.type==='draft'||e.type==='wall');const speaker=reaction?.player??seat,key=reaction?'bad':ai&&!ctx.players[seat]?.remote?(reason==='block'?'block':ev?.type==='wall'&&ev.points>=4?'good':ev?.type==='draft'&&ev.n-ev.used>=2?'bad':null):null;if(key){const line=ctx.say?.(speaker,key);if(typeof line==='string'&&line){showSpeech(speaker,line);if(host)net.note('say',{seat:speaker,line});}}
 const settle=!net&&!!fx?.on&&events.some(e=>showSettlement(e)&&['wall','penalty','blocked','round'].includes(e.type));presenting=settle;skipPresentation=false;render();save();if(host)net.publish(s);const sequence=present(events,before,source);if(settle)Promise.resolve(sequence).catch(()=>{}).finally(()=>{if(dead)return;presenting=false;skipPresentation=false;render();schedule();});else{Promise.resolve(sequence).catch(()=>{});schedule();}return true;}
 function schedule(){clearTimeout(timer);if(dead||finished||finishing||presenting||!s||guest)return;if(s.phase==='end'){finishGame(result(s));return;}const acts=E.legal(s),seat=s.turn;if(remote(seat))return;if(human()&&!(s.phase==='wall'&&acts.length===1))return;timer=setTimeout(()=>{if(dead||finished||finishing||presenting||s.turn!==seat||remote(seat))return;if(human())apply(acts[0]);else{const p=ctx.players[seat]??{};const b=botChoose(s,p.traits??{},ctx.rng,p);apply(b.move,b.reason,false,true);}},s.phase==='wall'&&botSeat(seat)?0:(ctx.delay?.(human()?240:550)??550));}
 function choose(src,color){if(!human()||s.phase!=='draft'||!(src===-1?s.center:s.factories[src])?.[color])return false;selection=selection?.src===src&&selection?.color===color?null:{src,color};render();try{fx?.sfx?.('ui.tap');}catch{}return true;}
 function place(row,motionPresented=false){if(!legalDraft(row))return false;return apply({type:'draft',...selection,row},null,false,false,motionPresented);}
 function start(mode){if(guest||s)return;clearTimeout(timer);s=newGame({players:ctx.players,rng:ctx.rng,mode});speech='';selection=null;render();save();if(host)net.publish(s);if(human())effect('turnStart',{el:target(humanSeat),mine:true});schedule();}
 function renderDetail(){const b=s?.players[detailSeat],d=q('.az-detail-dialog');if(!b||!d)return;d.querySelector('.az-detail-title').textContent=playerName(detailSeat)+' · '+b.score+'점';const line=b.lines.map((l,r)=>'<div class="az-line">'+Array.from({length:r+1},(_,j)=>tile(j>=r+1-l.n?l.color:-1)).join('')+'</div>').join('');const wall=b.wall.map((row,r)=>'<div class="az-wallrow">'+row.map((c,k)=>tile(c<0&&s.mode==='classic'?(k-r+5)%5:c,c<0&&s.mode==='classic'?'az-ghost':'')).join('')+'</div>').join('');d.querySelector('.az-detail-body').innerHTML='<div class="az-grid"><div class="az-col">'+line+'</div><div class="az-col">'+wall+'</div></div><div class="az-foot"><div class="az-floor">'+Array.from({length:7},(_,k)=>'<span class="az-floorcell">−'+(E.P[k+1]-E.P[k])+tile(b.floor[k]??-1)+'</span>').join('')+'</div><div class="az-info">감점 −'+E.P[b.floor.length]+'</div></div>';d.querySelectorAll('[data-tile]').forEach(el=>{const u=imgs[+el.dataset.tile];if(u)el.style.setProperty('--tileimg','url('+JSON.stringify(u)+')');});d.querySelectorAll('.az-empty').forEach(el=>setImg(el,art('slot')));}
 const shell=()=>`<div class="az-top"><div class="az-status" role="status"></div><small class="az-supply"></small><button class="az-log-open" data-log-open aria-label="진행 기록">기록</button></div><div class="az-table"><section class="az-me"><div class="az-me-body"></div><div class="az-actionbar"><div class="az-actiontext"><div class="az-hint" aria-live="polite"></div><div class="az-preview-line" aria-live="polite"></div></div><button type="button" data-cancel-selection hidden>취소</button><button type="button" data-skip-settlement hidden>건너뛰기</button></div></section><section class="az-market"><div class="az-market-head"><b>타일 공장</b><span class="az-market-count"></span></div>${duel?'':'<div class="az-market-speech" aria-live="polite"></div>'}<div class="az-factories"></div><div class="az-center"><div class="az-label">중앙 시장</div><div class="az-tiles az-center-tiles"></div></div></section><div class="az-opps"></div></div><dialog class="az-log-dialog" data-ui-role="panel-modal" aria-label="진행 기록"><header><strong>진행 기록</strong><button class="az-button" data-ui-role="button-secondary" data-log-close>닫기</button></header><div class="az-log"></div></dialog><dialog class="az-score-dialog" data-ui-role="panel-modal" aria-label="점수 상세"><header><strong class="az-score-title"></strong><button class="az-button" data-ui-role="button-secondary" data-score-close>닫기</button></header><div class="az-score-detail"></div></dialog><dialog class="az-detail-dialog" aria-label="상대 작업판"><header><strong class="az-detail-title"></strong><button class="az-button" data-ui-role="button-secondary" data-detail-close>닫기</button></header><div class="az-detail-body"></div></dialog>`;
 const content=document.createElement('div');content.style.display='contents';root.append(content);
 let fitObserver=null,fitWidth=-1,fitHeight=-1;
 function fitTable(){if(dead)return;const win=root.ownerDocument?.defaultView;if(!win)return;const rect=root.getBoundingClientRect(),w=Math.floor(root.clientWidth||rect.width),h=Math.floor((win.visualViewport?.height||win.innerHeight)-Math.max(0,rect.top)-8);if(w>0&&h>0&&(w!==fitWidth||h!==fitHeight)){fitWidth=w;fitHeight=h;root.style.setProperty('--az-fit-w',w+'px');root.style.setProperty('--az-fit-h',h+'px');}}
 function setupShell(){root.classList.toggle('az-duel',duel);root.dataset.players=String(ctx.players.length);content.innerHTML=shell();{fitTable();const win=root.ownerDocument?.defaultView;if(win){win.addEventListener('resize',fitTable);win.visualViewport?.addEventListener('resize',fitTable);if(win.ResizeObserver){fitObserver?.disconnect();fitObserver=new win.ResizeObserver(fitTable);fitObserver.observe(root);}}}q('.az-score-dialog')?.addEventListener('close',()=>{scoreSeat=null;});q('.az-detail-dialog')?.addEventListener('close',()=>{detailSeat=null;});for(const el of root.querySelectorAll('.az-panel'))ctx.ui?.role?.(el,'panel-standard');}
 const click=e=>{if(dragMaster.dragging)return;if(e.target.closest('[data-log-open]')){q('.az-log-dialog')?.showModal();return;}if(e.target.closest('[data-log-close]')){q('.az-log-dialog')?.close();return;}const scoreButton=e.target.closest('[data-score]');if(scoreButton&&s){scoreSeat=+scoreButton.dataset.score;renderScore();q('.az-score-dialog')?.showModal();return;}if(e.target.closest('[data-score-close]')){q('.az-score-dialog')?.close();scoreSeat=null;return;}if(e.target.closest('[data-skip-settlement]')){if(presenting||finishing){skipPresentation=true;try{fx?.skip?.();}catch{}}return;}if(e.target.closest('[data-cancel-selection]')){if(human()){selection=null;render();}return;}const mode=e.target.closest('[data-mode]');if(mode){if(!guest&&!s){setupShell();start(mode.dataset.mode);}return;}const ex=e.target.closest('[data-expand]');if(ex&&s){detailSeat=+ex.dataset.expand;renderDetail();q('.az-detail-dialog')?.showModal();return;}if(e.target.closest('[data-detail-close]')){q('.az-detail-dialog')?.close();detailSeat=null;return;}if(!human())return;const t=e.target.closest('[data-src]');if(t&&!t.disabled){choose(+t.dataset.src,+t.dataset.color);return;}const w=e.target.closest('[data-wall]');if(w&&+w.dataset.seat===humanSeat&&!w.disabled){const [row,col]=w.dataset.wall.split(',').map(Number);apply({type:'wall',row,col});return;}const b=e.target.closest('[data-row]');if(b&&+b.dataset.seat===humanSeat)place(+b.dataset.row);if(e.target.closest('[data-blocked]'))apply(E.legal(s)[0]);};
 const key=e=>{if(e.key==='Escape'&&human()&&selection&&!root.querySelector('dialog[open]')&&!dragMaster.dragging){e.preventDefault();selection=null;render();return;}const b=e.target.closest('[data-row]');if(b&&+b.dataset.seat===humanSeat&&e.target===b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();place(+b.dataset.row);}};
 const dragAllowed=()=>human()&&s.phase==='draft';
 function draftTargets(t){return dragAllowed()?E.legal(s).filter(a=>a.type==='draft'&&a.src===t.src&&a.color===t.color).map(a=>({row:a.row})):[]}
 function selectForDrag(t){selection={src:t.src,color:t.color};for(const el of root.querySelectorAll('[data-src]'))el.classList.toggle('az-selected',+el.dataset.src===t.src&&+el.dataset.color===t.color);const legal=new Set(draftTargets(t).map(a=>a.row));for(const el of root.querySelectorAll('[data-row]')){const ok=+el.dataset.seat===humanSeat&&legal.has(+el.dataset.row);el.classList.toggle('az-valid',ok);el.tabIndex=ok?0:-1}q('.az-hint').textContent='강조된 패턴 줄 또는 바닥에 놓기';syncSelection();}
 const dragMaster=BoardDrag.mount(root,{
  selector:'[data-src][data-color]',enabled:dragAllowed,revision:()=>s,anchor:'center',touchLift:26,threshold:8,presentation:(t,a)=>({opacity:a?.ok ? .96 : .70,scale:1,tilt:0}),
  source:n=>{const src=+n.dataset.src,color=+n.dataset.color,count=(src<0?s.center:s.factories[src])?.[color];return count?{src,color,count,old:selection,label:names[color]+' '+count+'개'}:null},
  begin:t=>{if(!draftTargets(t).length)return false;selectForDrag(t);return true},
  ghost:t=>{const n=document.createElement('div');n.style.cssText='display:grid;grid-template-columns:repeat('+Math.min(t.count,4)+',1fr);gap:2px;width:100%;height:100%;align-content:center';for(let i=0;i<t.count;i++){const k=document.createElement('span');k.style.cssText='aspect-ratio:1;display:grid;place-items:center;border-radius:12%;border:1px solid #26342d;background:'+colors[t.color]+';box-shadow:inset 0 1px 2px #fff7;color:white;font-weight:bold';if(imgs[t.color]){k.style.backgroundImage='url('+JSON.stringify(imgs[t.color])+')';k.style.backgroundSize='100% 100%'}else k.textContent=glyph[t.color];n.append(k)}return n},
  ghostSize:(t,a,session)=>{const el=root.querySelector('[data-src="'+t.src+'"][data-color="'+t.color+'"]'),k=Math.min(40,Math.max(12,session?.rect?.width||el?.getBoundingClientRect().width||26));return {width:Math.min(t.count,4)*(k+2),height:Math.ceil(t.count/4)*(k+2)}},
  target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-row]');return n&&+n.dataset.seat===humanSeat?{row:+n.dataset.row}:null},
  targets:draftTargets,key:a=>String(a.row),validate:(t,a)=>draftTargets(t).some(m=>m.row===a.row),
  preview:(t,a,v)=>{for(const n of root.querySelectorAll('[data-row]'))n.classList.toggle('az-drop',!!a&&v.ok&&+n.dataset.seat===humanSeat&&+n.dataset.row===a.row)},
  commit:(t,a,info)=>{if(!draftTargets(t).some(m=>m.row===a.row))return false;selection={src:t.src,color:t.color};if(guest){render();root.querySelector('[data-seat="'+humanSeat+'"][data-row="'+a.row+'"]')?.classList.add('az-drop');q('.az-hint').textContent='놓을 줄을 다시 누르면 방장에게 전송합니다.';return true}return place(a.row,!!info?.motionPresented)},
  end:(t,res)=>{if(!dead&&!res.ok&&res.reason!=='stale'){selection=t.old;render()}}
 });
 root.addEventListener('click',click);root.addEventListener('keydown',key);
 if(!net&&ctx.resumeState){try{s=clone(ctx.resumeState);E.validate(s);if(s.n!==ctx.players.length||s.phase==='end')s=null;}catch{s=null;}}
 function cancelInteraction(){dragMaster.cancel();selection=null;}
 function receiveView(v,rev){if(dead||finished||finishing||!v||!Number.isInteger(rev)||rev<lastRev)return;if(rev===lastRev)return;const before=s,delta=before?Math.max(0,v.eventCount-before.eventCount):0,events=delta?v.events.slice(-delta):[],a=events.find(x=>x.type==='draft'||x.type==='wall'||x.type==='blocked'),source=a?sourceFor(a.type==='blocked'?{type:'wall',row:a.row}:a,a.player):null;cancelInteraction();lastRev=rev;const count=v.eventCount??v.events.length,start=count-v.events.length;if(start===0)publicHistory=v.events.slice();else if(start<=publicHistory.length&&publicHistory.length<=count)publicHistory=publicHistory.slice(0,start).concat(v.events);else publicHistory=[];s=v;waiting=false;render();if(before)void present(events,before,source).catch(()=>{});}
 if(host){offs.push(net.onMove((seat,a)=>remote(seat)&&remoteMoveOK(s,seat,a)&&apply(a,null,true)),net.on('lost',()=>{if(s&&!dead&&!finished){cancelInteraction();render();schedule();}}));}
 if(guest){setupShell();offs.push(net.on('view',receiveView),net.on('reject',()=>{waiting=false;cancelInteraction();if(s){render();q('.az-hint').textContent='행동이 거절됐어. 다시 선택하세요.';}net.sync?.();}),net.on('note',(type,d)=>{if(type==='say'&&d&&typeof d.line==='string'){showSpeech(d.seat,d.line);}}),net.on('end',finishGame),net.on('lost',()=>{disconnected=true;waiting=false;cancelInteraction();if(s)render();else q('.az-status').textContent='방장과 연결이 끊겼어요.';}));if(net.view)receiveView(net.view,net.rev);else q('.az-status').textContent='방장 화면을 기다리는 중…';}
 else if(s){setupShell();render();schedule();}else content.innerHTML='<section class="az-setup az-panel" data-ui-role="panel-standard"><div class="az-brand">AZUL</div><p>플레이할 벽면을 선택하세요.</p><button class="az-button" data-ui-role="button-primary" data-mode="classic">기본판</button><button class="az-button" data-ui-role="button-primary" data-mode="gray">회색 벽면</button><p>회색 벽면은 가로·세로 색상 중복이 금지됩니다.</p></section>';
 return {destroy(){dead=true;fitObserver?.disconnect();const win=root.ownerDocument?.defaultView;win?.removeEventListener('resize',fitTable);win?.visualViewport?.removeEventListener('resize',fitTable);offs.forEach(off=>off());clearTimeout(timer);clearTimeout(speechTimer);cancelInteraction();try{fx?.skip?.();fx?.destroy?.();}catch{}dragMaster.destroy();root.remove();}};
}
return {meta,newGame,currentSeat:s=>s.turn,isOver:s=>s.phase==='end',legalMoves:E.legal,applyMove:(s,a)=>{try{E.apply(s,a);E.validate(s);return true;}catch{return false;}},botChoose,result,mount,viewFor,remoteMoveOK,scoreLedger,engine:E};
}
const mod=makeAzul(E,AI); export default mod;


// S4 flat table. Only functional slots and the actual ceramic pieces are painted.
// No inherited board-frame or nested player-panel styling.
const AZUL_TABLE_CSS = `
.g-azul{
 --az-ink:#f7efe1;--az-muted:#e1e5dc;--az-gap:2px;--az-fit-w:100vw;--az-fit-h:100dvh;
 box-sizing:border-box;width:100%;min-width:0;min-height:calc(var(--az-fit-h) - env(safe-area-inset-top) - env(safe-area-inset-bottom));
 display:flex;flex-direction:column;gap:6px;padding:5px;
 background:radial-gradient(ellipse at top,#315e63,#14383f 75%);background-size:cover;background-position:center;
 color:var(--az-ink);font-family:var(--ufk,var(--fk,system-ui,sans-serif));
}
.g-azul *{box-sizing:border-box;min-width:0}
.g-azul button{font:inherit;cursor:pointer;touch-action:manipulation}
.g-azul button:disabled{cursor:default}
.g-azul [hidden]{display:none!important}
.g-azul .az-top{display:flex;align-items:center;flex-wrap:wrap;gap:3px 8px;padding:2px 44px 2px 3px;min-height:28px}
.g-azul .az-status{font-size:14px;font-weight:800;line-height:1.2}
.g-azul .az-supply{font-size:11px;line-height:1.2;color:var(--az-muted)}
.g-azul .az-table{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.8fr) minmax(0,1fr);gap:8px;align-items:start;flex:1}
.g-azul .az-me{grid-column:1;grid-row:1}
.g-azul .az-market{grid-column:2;grid-row:1;min-width:0;container-type:inline-size}
.g-azul .az-opps{grid-column:3;grid-row:1;display:grid;gap:12px}
.g-azul .az-board{container-type:inline-size;min-width:0;color:var(--az-ink);padding:0;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:none!important}
.g-azul .az-head{isolation:isolate;position:relative;display:flex;align-items:center;gap:7px;padding:2px 0;margin:0 0 4px;min-height:38px;background:none!important;border:0!important;box-shadow:none!important}
.g-azul .az-active .az-head .az-name{color:#ffe5a1}
.g-azul .az-active .az-head [data-avatar]{filter:drop-shadow(0 0 5px #ffd66b99)}
.g-azul .az-head [data-avatar][data-ui-role]{position:relative;display:grid;place-items:center;flex:0 0 auto;width:34px;height:36px;padding:0!important;border:0!important;box-shadow:none!important;background:none!important;border-radius:0!important}
.g-azul .az-head [data-avatar]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0}
.g-azul .az-head [data-avatar]>.av.ba-profile-standing,.g-azul .az-head [data-avatar]>.av[data-ba-standing]{border-radius:0!important;overflow:visible!important;background-position:center bottom!important;background-repeat:no-repeat!important}
.g-azul .az-name{font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;text-shadow:0 1px 3px #000}
.g-azul .az-score{font-size:24px;font-weight:800;color:var(--az-ink);flex:none}
.g-azul .az-grid,.g-azul .az-foot{--az-tile:min(48px,calc((100cqw - 29px)/10))}
.g-azul .az-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;justify-content:center}
.g-azul .az-col{display:grid;grid-template-rows:repeat(5,var(--az-tile));gap:2px;min-width:0}
.g-azul .az-line,.g-azul .az-wallrow{display:flex;align-items:center;gap:2px;height:var(--az-tile);min-width:0;padding:0;border:0;position:relative}
.g-azul .az-line{justify-content:flex-end}
.g-azul .az-wallrow{justify-content:flex-start}
.g-azul .az-tile{
 display:inline-grid;place-items:center;flex:0 0 var(--az-tile);width:var(--az-tile);height:var(--az-tile);padding:0!important;margin:0;line-height:1;
 border:0;border-radius:11%;font:800 calc(var(--az-tile)*.49) Georgia,serif;color:#fff5dc;
 background:linear-gradient(145deg,#ffffff36,#00000025),var(--tilecolor,#d1c2a5);background-size:100% 100%;
 box-shadow:inset 0 1px 2px #fff7,0 2px 2px #0005;position:relative
}
.g-azul .az-tile.az-dark{color:#343323}
.g-azul .az-tile.az-art{background-image:var(--tileimg);color:transparent}
.g-azul .az-tile.az-empty{background-color:#f4eed21b;background-image:none;box-shadow:inset 0 0 0 1px #f4eed234;color:transparent;opacity:.26;filter:saturate(.65)}
.g-azul .az-tile.az-ghost{opacity:.33;filter:saturate(.84);box-shadow:none}
.g-azul .az-tile.az-marker{background-color:#f1e7c8;color:#252b25}
.g-azul .az-tile.az-selected{outline:2px solid #ffdf8e;outline-offset:1px;z-index:1}
.g-azul .az-tile[data-src]{touch-action:none}
.g-azul .az-valid{outline:2px solid #82d6a0!important;outline-offset:0;border-radius:4px;background-color:#68ae8130;cursor:pointer}
.g-azul .az-drop{outline:2px solid #ffe29b!important;background-color:#ffe29b30!important}
.g-azul .az-foot{display:flex;align-items:end;justify-content:space-between;gap:5px;margin-top:5px}
.g-azul .az-floor{display:flex;align-items:end;gap:2px;padding:0;flex:none;position:relative}
.g-azul .az-floorcell{display:grid;justify-items:center;gap:1px;font:700 10px/1.1 system-ui;color:#ffd5bd;text-shadow:0 1px 3px #000}
.g-azul .az-info{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:1px;flex:1;font:700 10px/1.2 system-ui;text-align:right;color:var(--az-muted)}
.g-azul .az-info span:last-child{color:#ffcfb3}
.g-azul .az-compact{display:none}
.g-azul .az-factories{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;justify-items:center}
.g-azul .az-factory{--az-tile:clamp(10px,calc((100cqw - 30px)/6),35px);width:100%;display:grid;grid-template-rows:auto 12px;justify-content:center;justify-items:center;align-items:center;gap:2px;min-width:0;padding:2px 0;background:none!important;border:0!important;box-shadow:none!important}
.g-azul .az-factory .az-tiles{display:grid;grid-template-columns:repeat(2,var(--az-tile));grid-template-rows:repeat(2,var(--az-tile));gap:2px}
.g-azul .az-factory small{font:700 10px/1 system-ui;color:var(--az-muted)}
.g-azul .az-factory.az-empty-factory .az-tiles{opacity:.22}
.g-azul .az-factory.az-empty-factory .az-tiles::before{content:'';grid-column:1/-1;grid-row:1/-1;border-radius:5px;background:#e0e8e80d}
.g-azul .az-center{--az-tile:clamp(10px,calc((100cqw - 30px)/6),35px);margin-top:6px;padding:2px 0;background:none!important;border:0!important;box-shadow:none!important}
.g-azul .az-center .az-tiles{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:3px;min-height:calc(2*var(--az-tile) + 3px)}
.g-azul .az-label{font:700 11px/1.2 system-ui;color:var(--az-muted);margin:0 0 3px}
.g-azul .az-speech{font:12px/1.3 system-ui;color:var(--az-ink);overflow-wrap:anywhere}
.g-azul .az-hint{font:700 12px/1.3 system-ui;color:#ffe1a0;margin:3px 0}
.g-azul .az-log{font:12px/1.6 system-ui;max-height:75px;overflow:auto}
.g-azul .az-button,.g-azul .az-log-open,.g-azul .az-actionbar button{min-height:44px;min-width:44px;font-weight:800;border:0;border-radius:8px;padding:4px 8px}
.g-azul .az-button{background:#e7d1a5;color:#263b3f}
.g-azul .az-setup{max-width:500px;margin:8vh auto;padding:20px;text-align:center}
.g-azul .az-setup button{margin:8px}
.g-azul .az-brand{font-size:25px;font-weight:800}
.g-azul .az-expand{display:none}
.g-azul .az-panel:not(.az-setup){background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
.g-azul .az-duel-spacer{display:none}
.g-azul.az-duel{--az-unit:clamp(15px,min(calc((var(--az-fit-w) - 290px)/20),calc((var(--az-fit-h) - 160px)/6)),52px);--az-market-unit:clamp(13px,min(calc((var(--az-fit-w) - 70px)/31),calc((var(--az-fit-h) - 140px)/8)),40px)}
.g-azul.az-duel .az-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 5px;padding:0 44px 0 2px}
.g-azul.az-duel .az-status{grid-column:1;grid-row:1}
.g-azul.az-duel .az-supply{grid-column:1;grid-row:2}
.g-azul.az-duel .az-log-open{grid-column:2;grid-row:1/3;background:#315659;color:#fff3dd}
.g-azul.az-duel .az-actionbar{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:4px;align-items:center;min-height:44px}
.g-azul.az-duel .az-actiontext{display:grid;grid-template-rows:15px 27px;min-width:0;align-content:center}
.g-azul.az-duel .az-actionbar .az-hint{margin:0;font-size:11px;line-height:15px}
.g-azul.az-duel .az-preview-line{font:700 10px/13px system-ui;color:#e1e8da;overflow-wrap:anywhere}
.g-azul.az-duel .az-actionbar button{min-width:44px;padding:3px}
.g-azul.az-duel .az-table{grid-template-columns:minmax(0,1fr) minmax(0,.68fr) minmax(0,1fr);align-items:center;gap:8px}
.g-azul.az-duel .az-grid,.g-azul.az-duel .az-foot{--az-tile:min(var(--az-unit),calc((100cqw - 29px)/10))}
.g-azul.az-duel .az-head{height:57px;min-height:57px;margin:0 0 3px;padding:0 2px}
.g-azul.az-duel .az-head [data-avatar][data-ui-role]{width:53px!important;height:57px!important;flex:0 0 53px}
.g-azul.az-duel .az-watermark{position:absolute;z-index:-1;inset:0 0 0 24%;background-size:auto 145%;background-position:center 25%;background-repeat:no-repeat;opacity:.15;pointer-events:none}
.g-azul.az-duel .az-watermark:not(.az-standing-mark){background-size:contain;background-position:center}
.g-azul.az-duel .az-active .az-watermark{opacity:.22}
.g-azul.az-duel .az-person{display:grid;grid-template-rows:17px 12px 24px;gap:0;align-content:center;flex:1;min-width:0}
.g-azul.az-duel .az-name{font-size:14px;line-height:17px}
.g-azul.az-duel .az-seat-state{font:700 10px/12px system-ui;color:#e0e7d9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-azul.az-duel .az-speech{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;height:24px;min-height:0!important;padding:0!important;line-height:12px;font-size:11px;background:none!important;border:0!important;box-shadow:none!important;color:#fff4d9!important;position:static!important;pointer-events:none}
.g-azul.az-duel .az-score-open{flex:0 0 auto;display:grid;place-items:center;min-width:48px;min-height:44px;padding:0 2px;border:0;background:none;color:var(--az-ink)}
.g-azul.az-duel .az-score-open small{font:700 9px/1 system-ui;color:var(--az-muted)}
.g-azul.az-duel .az-score{font-size:26px;line-height:1.1;padding:0!important;min-height:0!important;color:var(--az-ink)!important;text-shadow:0 1px 3px #000}
.g-azul.az-duel .az-factory,.g-azul.az-duel .az-center{--az-tile:min(var(--az-market-unit),calc((100cqw - 16px)/6))}
.g-azul.az-duel .az-center .az-tiles{display:grid;grid-template-columns:repeat(6,var(--az-tile));grid-template-rows:repeat(3,var(--az-tile));min-height:0;gap:2px}
.g-azul .az-log-dialog,.g-azul .az-score-dialog{width:min(94vw,460px);max-height:80dvh;padding:12px;border:0;border-radius:12px;background:#efe8d6;color:#233a40}
.g-azul dialog::backdrop{background:#0008}
.g-azul dialog header{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px}
.g-azul dialog .az-log,.g-azul .az-score-detail{max-height:62dvh;overflow:auto;overscroll-behavior:contain}
.g-azul .az-score-detail{font:14px/1.4 system-ui;color:inherit}
.g-azul .az-score-total{display:flex;justify-content:space-between;align-items:center;padding:8px;background:#80808018;border-radius:8px}
.g-azul .az-score-total strong{font-size:28px}
.g-azul .az-score-note{padding:8px 0;font-size:12px}
.g-azul .az-score-bonus,.g-azul .az-score-round{padding:8px;border-top:1px solid #8885}
.g-azul .az-score-round h4{margin:0 0 4px;font-size:13px}
.g-azul .az-score-round div{display:flex;justify-content:space-between;gap:8px;padding:2px 0}
@media(orientation:portrait),(max-width:620px){
 .g-azul{gap:4px;padding:4px}
 .g-azul .az-table{display:flex;flex-direction:column;gap:5px;align-items:stretch}
 .g-azul .az-opps{order:0;grid-template-columns:repeat(var(--az-opponents,1),minmax(0,1fr));gap:4px}
 .g-azul .az-market{order:1}
 .g-azul .az-me{order:2}
 .g-azul .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
 .g-azul .az-factory{--az-tile:clamp(10px,calc((100cqw - 42px)/10),28px)}
 .g-azul .az-center{--az-tile:clamp(12px,calc((100cqw - 24px)/8),30px)}
 .g-azul.az-duel{
 --az-unit:clamp(13px,min(calc((var(--az-fit-w) - 36px)/10),calc((var(--az-fit-h) - 340px)/16)),48px);
 --az-market-unit:min(var(--az-unit),calc((var(--az-fit-w) - 45px)/10),34px);
 }
 .g-azul.az-duel .az-table{display:flex;flex-direction:column;justify-content:space-evenly;gap:5px;align-items:stretch}
 .g-azul.az-duel .az-board,.g-azul.az-duel .az-market{width:100%;max-width:660px;margin-inline:auto}
 .g-azul.az-duel .az-opps{display:block}
 .g-azul.az-duel .az-grid{grid-template-columns:repeat(2,calc(5*var(--az-tile) + 8px));gap:10px}
 .g-azul.az-duel .az-foot{width:calc(10*var(--az-tile) + 26px);max-width:100%;margin-inline:auto}
 .g-azul.az-duel .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
 .g-azul.az-duel .az-factory,.g-azul.az-duel .az-center{--az-tile:min(var(--az-market-unit),calc((100cqw - 24px)/10))}
 .g-azul.az-duel .az-center .az-tiles{grid-template-columns:repeat(8,var(--az-tile));grid-template-rows:repeat(2,var(--az-tile))}
}
@media(max-height:700px) and (orientation:portrait){
 .g-azul.az-duel .az-head{height:50px;min-height:50px}
 .g-azul.az-duel .az-head [data-avatar][data-ui-role]{width:46px!important;height:50px!important;flex-basis:46px}
 .g-azul.az-duel .az-person{grid-template-rows:15px 11px 24px}
 .g-azul.az-duel{--az-unit:clamp(13px,min(calc((var(--az-fit-w) - 36px)/10),calc((var(--az-fit-h) - 324px)/16)),44px)}
}
@media(prefers-reduced-motion:reduce){.g-azul *{transition:none!important;animation:none!important}}

/* S4 visual hierarchy: functional matte surfaces, not decorative board plates. */
.g-azul{--az-surface:rgba(8,26,31,.60);--az-market-surface:rgba(13,34,37,.68);--az-seat-surface:rgba(7,25,29,.52);--az-tint:rgba(255,255,255,.08);gap:5px}
.g-azul .az-top,.g-azul.az-duel .az-top{display:grid;grid-template-columns:minmax(0,1fr) 42px;grid-template-rows:18px 14px;gap:1px 6px;align-items:center;padding:0 45px 0 3px;min-height:34px}
.g-azul .az-status{grid-column:1;grid-row:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
.g-azul .az-supply{grid-column:1;grid-row:2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px}
.g-azul .az-log-open,.g-azul.az-duel .az-log-open{grid-column:2;grid-row:1/3;min-height:34px;height:34px;min-width:42px;padding:0 5px;border:0;border-radius:7px;background:#ffffff1d;color:#fff3dd;font:700 11px system-ui;box-shadow:none}
.g-azul .az-table{min-width:0;gap:7px;align-items:start}
.g-azul .az-board,.g-azul.az-duel .az-board{padding:6px;background:var(--az-seat-surface)!important;border:0!important;border-radius:12px!important;box-shadow:0 2px 8px #0002!important}
.g-azul .az-board.az-active{background:rgba(19,49,45,.76)!important}
.g-azul .az-market{padding:7px;background:var(--az-market-surface);border-radius:12px;box-shadow:0 2px 8px #0002}
.g-azul .az-market-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;font:700 11px/14px system-ui;color:var(--az-muted)}
.g-azul .az-market-head span{font-variant-numeric:tabular-nums}
.g-azul .az-head,.g-azul.az-duel .az-head{height:50px;min-height:50px;gap:5px;padding:0 1px;margin:0 0 4px}
.g-azul .az-head [data-avatar][data-ui-role],.g-azul.az-duel .az-head [data-avatar][data-ui-role]{width:46px!important;height:50px!important;flex:0 0 46px;padding:0!important;background:none!important;box-shadow:none!important}
.g-azul .az-person,.g-azul.az-duel .az-person{display:grid;grid-template-rows:15px 11px 22px;flex:1;min-width:0;align-content:center}
.g-azul .az-name,.g-azul.az-duel .az-name{font:800 13px/15px system-ui;white-space:normal;overflow-wrap:anywhere;overflow:hidden}
.g-azul .az-seat-state,.g-azul.az-duel .az-seat-state{font:700 10px/11px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e1e7dd}
.g-azul .az-speech,.g-azul.az-duel .az-speech{font:11px/11px system-ui;height:22px;min-height:0;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;color:#fff0c7;background:none!important;box-shadow:none!important}
 .g-azul .az-watermark{position:absolute;z-index:-1;inset:0 0 0 25%;background-size:auto 145%;background-position:center 25%;background-repeat:no-repeat;opacity:.14;pointer-events:none}
.g-azul .az-active .az-watermark{opacity:.22}
.g-azul .az-score-open,.g-azul.az-duel .az-score-open{display:grid;place-items:center;flex:0 0 auto;min-width:37px;min-height:34px;max-width:64px;padding:0 4px;border:0;border-radius:7px;background:#ffffff12;color:#fff6dc;box-shadow:none}
.g-azul .az-score,.g-azul.az-duel .az-score{font:800 22px/1 system-ui;color:#fff6dc!important;padding:0!important;min-height:0!important;text-shadow:0 1px 2px #000}
.g-azul .az-opps .az-board:not(.az-active) .az-head .az-name{color:#fff6df}
.g-azul .az-grid,.g-azul .az-foot{--az-tile:min(48px,calc((100cqw - 28px)/10))}
.g-azul .az-grid{grid-template-columns:repeat(2,calc(5*var(--az-tile) + 8px));gap:10px;justify-content:center}
.g-azul .az-foot{width:calc(10*var(--az-tile) + 26px);max-width:100%;margin-inline:auto}
.g-azul .az-info{font-size:10px;line-height:1.2;color:#f3eee0}
.g-azul .az-floorcell{color:#ffdabd}
.g-azul .az-factory{border-radius:8px;background:#ffffff0b!important;padding:3px 1px 1px}
.g-azul .az-factory.az-empty-factory{background:#ffffff05!important}
.g-azul .az-center{margin-top:5px;padding:3px 0 0}
.g-azul .az-center .az-label{font-size:10px}
.g-azul .az-actionbar,.g-azul.az-duel .az-actionbar{display:grid;grid-template-columns:minmax(0,1fr) 42px;align-items:center;gap:4px;min-height:38px;margin-top:3px;padding:3px 5px;border-radius:8px;background:#09212599}
.g-azul .az-actiontext,.g-azul.az-duel .az-actiontext{display:grid;grid-template-rows:14px 24px;align-content:center;min-width:0}
.g-azul .az-actionbar .az-hint,.g-azul.az-duel .az-actionbar .az-hint{margin:0;font:700 11px/14px system-ui;color:#ffe8ae}
.g-azul .az-preview-line{font:700 10px/12px system-ui;color:#f4eee1;overflow-wrap:anywhere}
.g-azul .az-actionbar button,.g-azul.az-duel .az-actionbar button{height:36px;min-height:36px;min-width:42px;background:#ffffff20;color:#fff4dc;font:700 11px system-ui;box-shadow:none}
.g-azul .az-compact{display:none}
.g-azul .az-detail-dialog{width:min(94vw,460px);max-height:85dvh;border:0;border-radius:12px;padding:12px;background:#143439;color:#fff4dc}
.g-azul .az-detail-body{container-type:inline-size}
.g-azul .az-detail-body .az-grid,.g-azul .az-detail-body .az-foot{--az-tile:min(38px,calc((100cqw - 28px)/10))}
.g-azul .az-detail-body .az-info{color:#fff4dc}
@media(orientation:portrait),(max-width:620px){
 .g-azul{--az-board-unit:clamp(15px,min(calc((var(--az-fit-w) - 50px)/10),calc((var(--az-fit-h) - 415px)/6)),36px);--az-market-unit:clamp(13px,min(calc((var(--az-fit-w) - 70px)/10),calc((var(--az-fit-h) - 290px)/15)),28px)}
 .g-azul .az-table{display:flex;flex-direction:column;justify-content:space-evenly;align-items:stretch;gap:5px}
 .g-azul .az-opps{display:grid;gap:4px;align-items:stretch}
 .g-azul .az-board,.g-azul.az-duel .az-board{width:100%;max-width:660px;margin-inline:auto;padding:5px}
 .g-azul .az-market{width:100%;max-width:660px;margin-inline:auto;padding:5px}
 .g-azul .az-grid,.g-azul .az-foot{--az-tile:min(var(--az-board-unit),calc((100cqw - 28px)/10))}
 .g-azul:not(.az-duel) .az-opps .az-board .az-head{display:grid;grid-template-columns:28px minmax(0,1fr) 35px;grid-template-rows:22px 24px;gap:0 2px;height:46px;min-height:46px;margin-bottom:3px;padding:0}
 .g-azul:not(.az-duel) .az-opps .az-board .az-head [data-avatar][data-ui-role]{width:28px!important;height:44px!important;flex:none;grid-column:1;grid-row:1/3}
 .g-azul:not(.az-duel) .az-opps .az-person{display:contents}
 .g-azul:not(.az-duel) .az-opps .az-name{grid-column:2/4;grid-row:1;font:800 11px/11px system-ui;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;text-overflow:clip}
 .g-azul:not(.az-duel) .az-opps .az-seat-state{grid-column:2;grid-row:2;font-size:9px;line-height:11px;align-self:center}
 .g-azul:not(.az-duel) .az-opps .az-score-open{grid-column:3;grid-row:2;width:35px;min-width:35px;min-height:24px;height:24px;max-width:35px;padding:0;background:#ffffff13}
 .g-azul:not(.az-duel) .az-opps .az-score{font-size:17px}
 .g-azul:not(.az-duel) .az-opps .az-speech{display:none!important}
 .g-azul:not(.az-duel) .az-opps .az-board .az-grid,.g-azul:not(.az-duel) .az-opps .az-board .az-foot{display:none}
 .g-azul:not(.az-duel) .az-opps .az-board .az-compact{--az-tile:clamp(9px,min(calc((100cqw - 8px)/5),calc((var(--az-fit-h) - 370px)/19)),19px);display:grid;grid-template-columns:1fr;gap:3px;justify-items:center;width:100%;padding:2px 0 0;border:0;background:none;color:inherit;box-shadow:none}
 .g-azul .az-mini-wall{display:grid;grid-template-columns:repeat(5,var(--az-tile));grid-template-rows:repeat(5,var(--az-tile));gap:1px}
 .g-azul .az-mini-lines{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1px;width:100%;font:700 8px/12px system-ui}
 .g-azul .az-mini-line{background:var(--mini-color);border-radius:2px;text-align:center;text-shadow:0 1px 2px #000;color:white}
 .g-azul .az-detail-caption{font:700 9px/12px system-ui;color:#dce8e0}
 .g-azul .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
 .g-azul .az-factory,.g-azul .az-center{--az-tile:min(var(--az-market-unit),calc((100cqw - 35px)/10))}
 .g-azul .az-center .az-tiles{display:grid;grid-template-columns:repeat(10,var(--az-tile));grid-template-rows:repeat(3,var(--az-tile));gap:2px;justify-content:center;align-content:center;min-height:0}
 .g-azul[data-players="3"] .az-center .az-tiles{grid-template-rows:repeat(3,var(--az-tile))}
 .g-azul.az-duel{--az-unit:clamp(13px,min(calc((var(--az-fit-w) - 50px)/10),calc((var(--az-fit-h) - 340px)/16)),44px);--az-market-unit:min(var(--az-unit),29px)}
 .g-azul.az-duel .az-opps{display:block}
 .g-azul.az-duel .az-grid,.g-azul.az-duel .az-foot{--az-tile:min(var(--az-unit),calc((100cqw - 28px)/10))}
 .g-azul.az-duel .az-center .az-tiles{grid-template-columns:repeat(8,var(--az-tile));grid-template-rows:repeat(2,var(--az-tile))}
 .g-azul .az-detail-body .az-grid,.g-azul .az-detail-body .az-foot{--az-tile:min(38px,calc((100cqw - 28px)/10))}
}
@media(min-width:621px) and (orientation:landscape){
 .g-azul:not(.az-duel) .az-opps{max-height:calc(var(--az-fit-h) - 48px);overflow:auto;padding:2px;gap:6px}
 .g-azul:not(.az-duel) .az-market .az-center .az-tiles{min-height:calc(3*var(--az-tile) + 4px)}
}

.g-azul .az-market-speech{font:700 10px/12px system-ui;min-height:24px;max-height:24px;overflow:hidden;overflow-wrap:anywhere;color:#ffedc2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.g-azul:not(.az-duel) .az-opps .az-speech{display:none!important}
/* Empty pattern/floor slots and printed wall guides are never scored tiles.
   A legal wall destination retains a clear highlight even though it is empty. */
.g-azul .az-tile.az-valid:is(.az-empty,.az-ghost){opacity:.68;outline-color:#a5f5bd!important;outline-width:2px!important}
.g-azul .az-tile:not(.az-empty):not(.az-ghost){opacity:1}
.g-azul .az-score-open:focus-visible,.g-azul .az-compact:focus-visible{outline:2px solid #ffe09c;outline-offset:1px}
@media(orientation:portrait),(max-width:620px){
 .g-azul:not(.az-duel){--az-board-unit:clamp(14px,min(calc((var(--az-fit-w) - 50px)/10),calc((var(--az-fit-h) - 410px)/13.9)),36px);--az-market-unit:clamp(11px,min(calc((var(--az-fit-w) - 70px)/10),calc(var(--az-board-unit)*.8)),27px);--az-mini-unit:clamp(9px,calc(var(--az-board-unit)*.45),18px)}
 .g-azul:not(.az-duel) .az-opps .az-board .az-compact{--az-tile:min(var(--az-mini-unit),calc((100cqw - 8px)/5))}
 .g-azul .az-actionbar,.g-azul.az-duel .az-actionbar{min-height:44px}
 .g-azul .az-actionbar button,.g-azul.az-duel .az-actionbar button{min-height:44px;height:44px}
}

.g-azul .az-score-caption{font:700 9px/10px system-ui;color:#e2e9df;white-space:nowrap}
.g-azul .az-score-open{grid-template-rows:1fr 10px;min-height:36px}
.g-azul .az-ledger-row{display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-variant-numeric:tabular-nums}
.g-azul .az-score-bonus small,.g-azul .az-score-round small{display:block;color:inherit;opacity:.8;font-size:11px}
@media(orientation:portrait),(max-width:620px){.g-azul:not(.az-duel) .az-opps .az-score-caption{display:none}.g-azul:not(.az-duel) .az-opps .az-score-open{grid-template-rows:1fr;min-height:24px}}

/* Final S4 tablet layout: full duel boards, compact inspectable opponent seats in multi-player. */
.g-azul .az-tile.az-art,.g-azul .az-marker,.g-azul .az-tile.az-empty{background-size:100% 100%;background-repeat:no-repeat;background-position:center}
.g-azul .az-tile.az-selected{outline-offset:0}
.g-azul .az-me .az-actionbar .az-hint{overflow-wrap:anywhere}
@media(min-width:760px) and (min-height:520px) and (orientation:landscape){
 .g-azul:not(.az-duel) .az-table{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);align-items:center;gap:7px;max-width:1280px;width:100%;margin-inline:auto}
 .g-azul:not(.az-duel) .az-opps{grid-column:1/-1;grid-row:1;display:grid;grid-template-columns:repeat(var(--az-opponents,1),minmax(0,1fr));overflow:visible;max-height:none;padding:0;gap:7px}
 .g-azul:not(.az-duel) .az-opps .az-board .az-grid,.g-azul:not(.az-duel) .az-opps .az-board .az-foot{display:none}
 .g-azul:not(.az-duel) .az-opps .az-board .az-compact{--az-tile:clamp(12px,calc((var(--az-fit-h) - 330px)/18),23px);display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:1fr auto;gap:4px 8px;align-items:center;width:100%;border:0;padding:0;background:none;color:inherit}
 .g-azul .az-mini-wall{display:grid;grid-template-columns:repeat(5,var(--az-tile));grid-template-rows:repeat(5,var(--az-tile));gap:1px;grid-row:1/3}
 .g-azul .az-mini-lines{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;font:700 10px/17px system-ui}
 .g-azul .az-mini-line{background:var(--mini-color);border-radius:3px;text-align:center}
 .g-azul .az-detail-caption{font:700 10px/14px system-ui;justify-self:center}
 .g-azul:not(.az-duel) .az-opps .az-head{height:40px;min-height:40px}
 .g-azul:not(.az-duel) .az-opps .az-head [data-avatar][data-ui-role]{height:40px!important;width:38px!important;flex-basis:38px}
 .g-azul:not(.az-duel) .az-opps .az-person{grid-template-rows:15px 11px}
 .g-azul:not(.az-duel) .az-me{grid-column:1;grid-row:2}
 .g-azul:not(.az-duel) .az-market{grid-column:2;grid-row:2;align-self:center}
 .g-azul:not(.az-duel) .az-me .az-grid,.g-azul:not(.az-duel) .az-me .az-foot{--az-tile:clamp(16px,min(calc((100cqw - 28px)/10),calc((var(--az-fit-h) - 265px)/6)),46px)}
 .g-azul:not(.az-duel) .az-factories{grid-template-columns:repeat(5,minmax(0,1fr))}
 .g-azul:not(.az-duel) .az-factory,.g-azul:not(.az-duel) .az-center{--az-tile:clamp(13px,min(calc((100cqw - 40px)/10),calc((var(--az-fit-h) - 255px)/8)),36px)}
 .g-azul:not(.az-duel) .az-center .az-tiles{display:grid;grid-template-columns:repeat(10,var(--az-tile));grid-template-rows:repeat(3,var(--az-tile));min-height:0;gap:2px;justify-content:center}
}
@media(min-width:700px) and (orientation:portrait){
 .g-azul:not(.az-duel){--az-board-unit:clamp(18px,min(calc((var(--az-fit-w) - 60px)/10),calc((var(--az-fit-h) - 410px)/13.9)),48px);--az-market-unit:min(calc(var(--az-board-unit)*.8),36px);--az-mini-unit:min(calc(var(--az-board-unit)*.45),24px)}
 .g-azul.az-duel{--az-unit:clamp(18px,min(calc((var(--az-fit-w) - 60px)/10),calc((var(--az-fit-h) - 340px)/16)),52px);--az-market-unit:min(var(--az-unit),36px)}
}

.g-azul .az-actionbar [data-skip-settlement]{font-size:10px;line-height:1.15;padding:0 2px;white-space:normal;min-width:42px;max-width:44px}
`;
