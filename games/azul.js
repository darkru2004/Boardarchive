import {BoardDrag} from '../src/board-drag.js';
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
const meta={id:'azul',name:'아줄',version:'0.3.1',players:{min:2,max:4},minutes:35,autosave:{schema:1},net:{guests:3}};
const names=['파랑','노랑','빨강','검정','흰색'],glyph=['●','✿','◆','✦','✚'],colors=['#166d9e','#dba72c','#b94040','#30343c','#e5eee9'];
const rand=r=>typeof r==='function'?r():r?.next?.()??Math.random(),clone=s=>JSON.parse(JSON.stringify(s));
const newGame=({players,rng,mode='classic'})=>E.create(players.length,mode,Math.floor(rand(rng)*4294967296),0);
const result=s=>({ranking:s.players.map((b,seat)=>({seat,score:b.score,rank:1+s.players.filter(o=>o.score>b.score||(o.score===b.score&&E.bonuses(o).rows>E.bonuses(b).rows)).length})),summary:s.players.map(b=>b.score).join(' : '),detail:{mode:s.mode,round:s.round,penalties:s.players.map(b=>b.penalties),bonuses:s.players.map(b=>b.bonus)}});
const same=(a,b)=>a.type===b.type&&(a.type==='wall'?a.row===b.row&&a.col===b.col:a.src===b.src&&a.color===b.color&&a.row===b.row);
function botChoose(s,t={},rng,opts={}){
 const v=E.publicView(s),acts=E.legal(v),skill=t.skill??5,agg=(t.aggression??5)/10,risk=(t.risk??5)/10,pat=(t.patience??5)/10,level=skill>=7?'hard':skill<=3?'easy':'normal';
 if(!acts.length)return {move:null,reason:'none'};
 const base=AI.choose(v,level,()=>rand(rng));
 if(v.phase==='wall'||acts.length===1)return {move:base,reason:'wall'};
 const avail=v.center.slice();v.factories.forEach(f=>f.forEach((n,c)=>avail[c]+=n));
 const b=v.players[v.turn],leaders=Math.max(...v.players.filter((_,i)=>i!==v.turn).map(p=>p.score));
 let best=base,bestVal=-Infinity,why='plan';
 for(const m of acts){
  const n=(m.src<0?v.center:v.factories[m.src])[m.color],need=m.row<0?0:m.row+1-b.lines[m.row].n,used=Math.min(n,need),spill=n-used;
  let deny=0;for(let i=0;i<v.n;i++){if(i===v.turn)continue;const o=v.players[i];let demand=0;for(let r=0;r<5;r++)if(E.eligible(o,r,m.color))demand=Math.max(demand,Math.min(n,r+1-o.lines[r].n)+(o.lines[r].n?.6:0));const w=(t.targetMode==='leader'&&o.score===leaders?1.5:1)*(opts.rivalSeats?.includes(i)?1.25:1)*(opts.allySeats?.includes(i)?.8:1);deny+=demand*w;}
  deny/=v.n-1;
  const core=level==='easy'?AI.easy(v,m):AI.normal(v,m,avail,level==='hard');
  const q=core+(same(m,base)?(level==='hard'?2.5:1.05):0)+(.38+.8*agg)*deny*.35+(risk-.5)*spill*.65+(pat-.5)*(used===need&&need>0?-.35:used*.5)+(pat-.5)*.12*(b.lines[m.row]?.n>0?1:0)+(rand(rng)-.5)*(11-skill)*.045;
  if(q>bestVal){bestVal=q;best=m;why=spill>0?'risk':agg>.65&&deny>2?'block':need===used?'complete':'plan';}
 }
 return {move:best,reason:why};
}
function viewFor(s,seat){return {...E.publicView(s),events:s.events.slice(-24),eventCount:s.events.length};}
function remoteMoveOK(s,seat,a){if(!s||s.phase==='end'||s.turn!==seat||!a||typeof a!=='object'||Array.isArray(a))return false;const keys=Object.keys(a).sort().join(',');if(a.type==='draft'){if(keys!=='color,row,src,type'||![a.src,a.color,a.row].every(Number.isInteger))return false;}else if(a.type==='wall'){if(keys!=='col,row,type'||![a.row,a.col].every(Number.isInteger))return false;}else return false;return E.legal(s).some(m=>same(m,a));}
function mount(container,ctx){
 const root=document.createElement('div');root.className='g-azul';container.append(root);
 const style=document.createElement('style');style.textContent=`
.g-azul{--az-gold:#ad8b51;--az-ink:#233a40;--az-cream:#efe1c4;--az-tile:clamp(23px,4.6vw,50px);background:radial-gradient(ellipse at top,#315e63,#14383f 70%);color:#f5e8c9;min-height:calc(100dvh - 65px);padding:clamp(7px,1.1vw,18px);font-family:var(--fk),Georgia,serif;display:grid;gap:12px;align-content:start;background-size:cover}
.g-azul *{box-sizing:border-box}.g-azul button{font:inherit;cursor:pointer;touch-action:manipulation}.g-azul button:disabled{cursor:default}.g-azul .az-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;border-bottom:1px solid #c7a46a;padding:3px 5px 10px}.g-azul .az-brand{font:700 clamp(25px,3vw,42px) Georgia,serif;letter-spacing:.19em;color:#f3d99e}.g-azul .az-status{font-size:clamp(13px,1.4vw,19px);font-weight:700}.g-azul .az-table{display:grid;grid-template-columns:minmax(340px,1.05fr) minmax(300px,.85fr) minmax(280px,1fr);gap:12px;align-items:start}.g-azul .az-panel{min-width:0;border:1px solid #b4955d;border-radius:10px;padding:clamp(8px,1vw,15px);background:#233f42e8;box-shadow:0 5px 13px #101b2255}.g-azul .az-me{grid-column:1}.g-azul .az-market{grid-column:2}.g-azul .az-opps{grid-column:3;display:grid;gap:9px}.g-azul .az-label{font-size:13px;letter-spacing:.09em;font-weight:800;color:#e7c98e;margin:0 0 7px}.g-azul .az-board{--az-tile:clamp(22px,3.15vw,52px);color:var(--az-ink);background:linear-gradient(140deg,#fff1d6,#dfd0b1);border:3px double #ac8b54;border-radius:9px;padding:10px;min-width:0;background-size:100% 100%}.g-azul .az-board{container-type:inline-size}.g-azul .az-grid,.g-azul .az-floor{--az-tile:min(clamp(17px,4.6vw,52px),calc((100cqw - 32px)/10))}.g-azul .az-opps .az-grid,.g-azul .az-opps .az-floor{--az-tile:min(33px,calc((100cqw - 24px)/10))}.g-azul .az-board.az-active{outline:2px solid #f4d283;outline-offset:2px}.g-azul .az-head{display:flex;align-items:center;gap:7px;margin-bottom:8px;min-width:0}.g-azul .az-name{font-weight:800;font-size:clamp(14px,1.45vw,20px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.g-azul .az-score{font:700 clamp(23px,3vw,38px) Georgia,serif;color:#285862}.g-azul .az-grid{display:grid;grid-template-columns:1fr 1fr;gap:clamp(8px,1vw,18px)}.g-azul .az-col{display:grid;gap:3px;min-width:0}.g-azul .az-line,.g-azul .az-wallrow{display:flex;gap:2px;align-items:center;min-width:0;min-height:var(--az-tile);border:1px solid transparent;border-radius:4px}.g-azul .az-line{justify-content:flex-end}.g-azul .az-wallrow{justify-content:center}.g-azul .az-tile{display:inline-grid;place-items:center;flex:0 0 var(--az-tile);width:var(--az-tile);height:var(--az-tile);padding:0;line-height:1;border:1px solid #0f252d55;border-radius:12%;font:700 calc(var(--az-tile)*.46) Georgia,serif;color:#fff5dc;background:linear-gradient(145deg,#ffffff38,#00000019),var(--tilecolor,#d1c2a5);box-shadow:inset 0 2px 2px #fff8,0 2px 2px #0003;background-size:100% 100%;position:relative}.g-azul .az-tile.az-art{background-image:var(--tileimg);color:transparent}.g-azul .az-tile.az-empty{background:#c8b99b66;border:1px dashed #9b8d75;box-shadow:inset 0 1px 3px #0001;color:transparent}.g-azul .az-tile.az-ghost{opacity:.28;box-shadow:none}.g-azul .az-tile.az-dark{color:#3c361f}.g-azul .az-tile.az-art.az-dark{color:transparent}.g-azul .az-tile.az-marker{color:#322b1e;background-color:#f8eed5}.g-azul .az-tile.az-selected{outline:3px solid #fbe4a1;outline-offset:1px;transform:translateY(-2px)}.g-azul .az-tile[data-src]{touch-action:none}.g-azul .az-valid{outline:2px solid #178c75!important;outline-offset:0;cursor:pointer}.g-azul .az-drop{outline:3px solid #f7ce72!important;background:#ffedb7!important}.g-azul .az-floor{display:flex;gap:3px;align-items:end;margin-top:10px;padding:3px;border-radius:4px}.g-azul .az-floorcell{display:grid;justify-items:center;gap:1px;color:#97463e;font-size:11px;font-weight:bold}.g-azul .az-info{display:flex;justify-content:space-between;gap:4px;font:700 11px system-ui;color:#57625e;margin-top:7px;flex-wrap:wrap}.g-azul .az-factories{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.g-azul .az-factory{--az-tile:clamp(23px,2.25vw,39px);aspect-ratio:1;position:relative;background:radial-gradient(circle,#efe5ca 0 54%,#2d7582 55% 58%,#e1ca96 59% 68%,#9b7549 69%);border:1px solid #a78b58;border-radius:50%;display:flex;align-items:center;justify-content:center;min-width:0;box-shadow:0 3px 5px #0005;background-size:100% 100%}.g-azul .az-factory small{position:absolute;bottom:3px;font:700 9px system-ui;color:#25353d}.g-azul .az-factory .az-tiles{display:grid;grid-template-columns:repeat(2,var(--az-tile));grid-auto-rows:var(--az-tile);gap:3px}.g-azul .az-center{--az-tile:clamp(24px,2.6vw,40px);margin-top:12px;border:1px dashed #d6bb83;border-radius:8px;padding:9px;min-height:78px;background:#0d303870}.g-azul .az-center .az-tiles{display:flex;flex-wrap:wrap;gap:5px;justify-content:center}.g-azul .az-opps .az-board{--az-tile:clamp(17px,2.15vw,33px);padding:7px}.g-azul .az-opps .az-score{font-size:24px}.g-azul .az-opps .az-grid{gap:5px}.g-azul .az-compact{display:none}.g-azul .az-speech{min-height:1.5em;color:#f7deb1;font-size:13px;padding:6px 4px}.g-azul .az-log{font:12px/1.7 system-ui;max-height:105px;overflow:auto}.g-azul .az-button{border:1px solid #aa8b57;border-radius:6px;background:#e7d1a5;color:#263b3f;padding:9px 14px;min-height:42px;font-weight:800}.g-azul .az-setup{max-width:500px;margin:8vh auto;padding:25px;text-align:center}.g-azul .az-setup button{margin:8px}.g-azul .az-drag{position:fixed;z-index:9999;pointer-events:none;display:flex;gap:3px;filter:drop-shadow(0 5px 6px #0007);transform:translate(-50%,-115%);--az-tile:33px}.g-azul .az-empty-factory{opacity:.48}.g-azul .az-hint{font:700 13px system-ui;color:#ffdfa0;margin:7px 0;min-height:18px}.g-azul .az-close{float:right}.g-azul .az-expand{display:none}
@media(max-width:1100px){.g-azul .az-table{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.g-azul .az-opps{grid-column:1/-1;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.g-azul .az-board{--az-tile:clamp(23px,4.25vw,48px)}}
@media(max-width:700px){.g-azul{gap:6px;padding:6px}.g-azul .az-table{display:flex;flex-direction:column;gap:7px}.g-azul .az-panel{width:100%;padding:7px}.g-azul .az-opps{order:0;display:grid;grid-template-columns:repeat(var(--az-opponents,1),minmax(0,1fr));gap:4px;width:100%}.g-azul .az-market{order:1}.g-azul .az-me{order:2}.g-azul .az-opps .az-board{--az-tile:clamp(8px,2.6vw,16px);padding:4px;overflow:hidden}.g-azul .az-opps .az-grid,.g-azul .az-opps .az-floor,.g-azul .az-opps .az-info{display:none}.g-azul .az-opps .az-compact{display:grid;grid-template-columns:repeat(5,var(--az-tile));gap:1px;justify-content:center}.g-azul .az-opps .az-head{gap:3px;margin:0 0 4px;flex-wrap:wrap}.g-azul .az-opps .az-name{font-size:10px}.g-azul .az-opps .az-score{font-size:17px}.g-azul .az-opps .az-board.az-expanded{grid-column:1/-1;--az-tile:clamp(20px,7vw,35px);padding:7px}.g-azul .az-opps .az-expanded .az-grid{display:grid}.g-azul .az-opps .az-expanded .az-floor,.g-azul .az-opps .az-expanded .az-info{display:flex}.g-azul .az-opps .az-expanded .az-compact{display:none}.g-azul .az-expand{display:inline-block;border:0;background:none;color:#285862;padding:4px;font:700 11px system-ui}.g-azul .az-board{--az-tile:clamp(19px,7.1vw,40px);padding:7px}.g-azul .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.g-azul .az-factory{--az-tile:clamp(18px,5.45vw,32px);min-height:56px;aspect-ratio:1}.g-azul .az-factory small{font-size:8px;bottom:0}.g-azul .az-center{--az-tile:clamp(23px,6vw,32px);margin-top:6px;padding:4px;min-height:50px}.g-azul .az-label{font-size:11px;margin-bottom:4px}.g-azul .az-speech{padding:2px;font-size:11px}.g-azul .az-top{padding:2px 2px 5px}.g-azul .az-info{font-size:10px}.g-azul .az-log{max-height:65px}}
@media(max-width:370px){.g-azul .az-board{--az-tile:clamp(17px,6.6vw,25px)}.g-azul .az-factory{--az-tile:17px}.g-azul .az-grid{gap:5px}.g-azul .az-factory .az-tiles{gap:1px}}
@media(prefers-reduced-motion:reduce){.g-azul *{transition:none!important;animation:none!important}}
`;style.textContent+="[data-ui-theme] .g-azul .az-panel[data-ui-role]:not(#_):not(#_){min-width:0;padding:8px}\n[data-ui-theme] .g-azul .az-head [data-avatar][data-ui-role]{width:34px;height:34px;display:grid;place-items:center;padding:3px;position:relative;flex:none;border-radius:50%;overflow:visible}\n[data-ui-theme] .g-azul .az-head [data-avatar]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;border-radius:50%;overflow:hidden}\n[data-ui-theme] .g-azul .az-score[data-ui-role]:not(#_):not(#_){color:var(--uik-light);padding:2px 5px;min-height:26px;flex:none}\n[data-ui-theme] .g-azul .az-speech[data-ui-role]:not(#_):not(#_){padding:4px 6px;overflow-wrap:anywhere}\n[data-ui-theme] .g-azul .az-speech:empty{display:none}\n[data-ui-theme] .g-azul .az-button[data-ui-role]:not(#_):not(#_){min-height:44px;padding:6px 10px}\n[data-ui-theme] .g-azul .az-expand[data-ui-role]:not(#_):not(#_){min-height:28px;min-width:36px;padding:3px 4px;font-size:11px}\n@media(max-width:700px){[data-ui-theme] .g-azul .az-panel[data-ui-role]:not(#_):not(#_){padding:5px}[data-ui-theme] .g-azul .az-opps .az-head [data-avatar][data-ui-role]{width:24px;height:24px;padding:2px}[data-ui-theme] .g-azul .az-opps .az-score[data-ui-role]:not(#_):not(#_){font-size:16px;padding:1px 3px;min-height:20px}}";style.textContent+=MOBILE_PORTRAIT_CSS+DUEL_UI_CSS;root.append(style);
 const q=sel=>root.querySelector(sel),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const duel=ctx.players.length===2;const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[],remote=seat=>host&&net.isRemote(seat);const me=ctx.players.findIndex(p=>p.human),humanSeat=guest?net.seat:me<0?0:me;
 let s=null,selection=null,timer=null,dead=false,finished=false,expanded=-1,speech='',waiting=false,disconnected=!!(guest&&net.lost),lastRev=-1,finishing=false;const fx=ctx.fx?.scope?.(root);function effect(scene,opts={}){try{return Promise.resolve(fx?.play?.(scene,opts)).catch(()=>{});}catch{return Promise.resolve();}}
 const art=(group,i=0)=>{const slots=ctx.artAt?.(group);return (Array.isArray(slots)?slots[i]:ctx.art?.(group)?.[i])??null;};
 const imgs=Array.from({length:5},(_,i)=>art('tile',i));
 function setImg(el,url){if(el&&url)el.style.backgroundImage='url('+JSON.stringify(url)+')';}
 setImg(root,art('bg'));
 const playerName=i=>ctx.players[i]?.name??(i===humanSeat?'나':'AI '+i);
 const human=()=>!!s&&!dead&&!finished&&!finishing&&!waiting&&!disconnected&&s.turn===humanSeat&&s.phase!=='end';
 function tile(c,extra='',attr='',button=false){const tag=button?'button':'span',cl=c===-1?'az-empty':c===-2?'az-marker':(c===1||c===4?'az-dark':'')+(imgs[c]?' az-art':'');return `<${tag} ${button?'type="button"':''} class="az-tile ${cl} ${extra}" ${c>=0?`style="--tilecolor:${colors[c]}" data-tile="${c}"`:''} ${attr} ${button?`aria-label="${c===-2?'선공 마커':names[c]??'빈 칸'}"`:''}>${c===-2?'1':c<0?'':glyph[c]}</${tag}>`;}
 function legalDraft(row){return human()&&selection&&E.legal(s).some(a=>a.type==='draft'&&a.src===selection.src&&a.color===selection.color&&a.row===row);}
 function marketTiles(src,arr){return arr.map((n,c)=>Array.from({length:n},()=>tile(c,selection?.src===src&&selection.color===c?'az-selected':'',`data-src="${src}" data-color="${c}" ${human()&&s.phase==='draft'?'':'disabled'}`,true)).join('')).join('');}
 function board(b,i){const own=i===humanSeat,acts=own&&human()?E.legal(s):[],isWall=s.phase==='wall';let left='',right='';
 for(let r=0;r<5;r++){const l=b.lines[r],ok=own&&legalDraft(r);left+=`<div class="az-line ${ok?'az-valid':''}" data-row="${r}" data-seat="${i}" role="button" tabindex="${ok?0:-1}" aria-label="${r+1}번째 패턴 줄">${Array.from({length:r+1},(_,j)=>tile(j>=r+1-l.n?l.color:-1)).join('')}</div>`;
 right+=`<div class="az-wallrow">${b.wall[r].map((c,k)=>{const ghost=c<0&&s.mode==='classic',ok=isWall&&acts.some(a=>a.row===r&&a.col===k);return tile(ghost?(k-r+5)%5:c,(ghost?'az-ghost ':'')+(ok?'az-valid':''),`data-wall="${r},${k}" data-seat="${i}" ${ok?'':'disabled'}`,true)}).join('')}</div>`;}
 const floor=Array.from({length:7},(_,k)=>`<div class="az-floorcell">-${E.P[k+1]-E.P[k]}${tile(b.floor[k]??-1)}</div>`).join('');
 const bonus=E.bonuses(b),isExpanded=expanded===i;
 const name=`<span class="az-name">${esc(playerName(i))}${s.nextStart===i?' · ①':''}</span>`;
 const person=duel&&!own?`<span class="az-person">${name}<span class="az-speech" data-ui-role="bubble-speech" aria-live="polite"></span></span>`:name;
 return `<section class="az-board ${s.turn===i?'az-active':''} ${isExpanded?'az-expanded':''}" data-board="${i}"><header class="az-head"><span data-ui-role="${s.turn===i?'avatar-active':'avatar-inactive'}" data-avatar="${i}"></span>${person}<span class="az-score" data-ui-role="counter-score">${b.score}</span>${own||duel?'':`<button class="az-expand" data-ui-role="button-secondary" data-expand="${i}" aria-expanded="${isExpanded}">${isExpanded?'접기':'상세'}</button>`}</header><div class="az-grid"><div class="az-col">${left}</div><div class="az-col">${right}</div></div>${duel?'':`<div class="az-compact">${b.wall.flat().map(c=>tile(c)).join('')}</div>`}<div class="az-floor ${own&&legalDraft(-1)?'az-valid':''}" data-row="-1" data-seat="${i}" role="button" tabindex="${own&&legalDraft(-1)?0:-1}" aria-label="바닥 감점 줄">${floor}</div><div class="az-info"><span>가로 ${bonus.rows}/5 · 세로 ${bonus.cols}/5</span><span>색상 ${bonus.colors}/5 · 감점 −${E.P[b.floor.length]}</span></div>${own&&isWall&&acts.length===1&&acts[0].col===-1?'<button class="az-button" data-ui-role="button-primary" data-blocked>배치 불가 · 바닥으로</button>':''}</section>`;
 }
 let standingTurn=null;function render(){if(!s)return;const turn=s.phase==='end'?null:s.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}const market=q('.az-factories'),center=q('.az-center-tiles'),mine=q('.az-me-body'),opps=q('.az-opps');
 q('.az-status').textContent=s.phase==='end'?'게임 종료':`ROUND ${s.round} · ${playerName(s.turn)} · ${s.phase==='wall'?'벽면 배치':'타일 선택'}`;
 const supply=q('.az-supply');supply.replaceChildren(document.createTextNode(s.mode==='classic'?'기본판':'회색 벽면'));
 const supplyItem=(group,label,count)=>{const item=document.createElement('span');item.style.whiteSpace='nowrap';item.append(document.createTextNode(' · '));const url=art(group);if(typeof url==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(url)){const image=document.createElement('img');image.src=url;image.alt='';image.draggable=false;image.style.cssText='width:1em;height:1em;object-fit:contain;vertical-align:-.1em;margin-right:2px';image.addEventListener('error',()=>image.remove(),{once:true});item.append(image);}item.append(document.createTextNode(label+' '+count));supply.append(item);};
 supplyItem('bag','주머니',s.bagCount??s.bag?.length??0);supplyItem('discard','폐기',s.discardCount??s.discard?.length??0);if(net)supply.append(document.createTextNode(' · 멀티플레이'));
 q('.az-hint').textContent=human()?(s.phase==='wall'?'벽면의 강조된 칸을 선택':selection?'강조된 패턴 줄 또는 바닥에 놓기':'같은 색 타일 묶음을 선택하거나 끌어 놓기'):disconnected?'연결 종료 · 메뉴에서 나가기':waiting?'방장 확인을 기다리는 중…':'상대의 차례';
 market.innerHTML=s.factories.map((f,i)=>`<div class="az-factory ${E.sum(f)?'':'az-empty-factory'}"><div class="az-tiles">${marketTiles(i,f)}</div><small>${i+1}</small></div>`).join('');
 center.innerHTML=(s.marker?tile(-2):'')+marketTiles(-1,s.center);
 mine.innerHTML=board(s.players[humanSeat],humanSeat);
 opps.style.setProperty('--az-opponents',s.n-1);opps.innerHTML=s.players.map((b,i)=>i===humanSeat?'':board(b,i)).join('');
 q('.az-speech').textContent=speech;
 if(ctx.numberMotion)s.players.forEach((b,i)=>{const slot=root.querySelector('[data-board="'+i+'"] .az-score');if(slot)ctx.numberMotion.bind(slot,'az-score-'+i,b.score,{tier:'hero',semanticRole:'score-total',size:23,minDigits:3,duration:360});});
 root.querySelectorAll('[data-avatar]').forEach(el=>{try{const a=ctx.avatar?.(+el.dataset.avatar,ctx.ui?.theme?'css':duel?42:28);if(a?.nodeType)el.append(a);}catch{}});
 root.querySelectorAll('[data-tile]').forEach(el=>{const u=imgs[+el.dataset.tile];if(u)el.style.setProperty('--tileimg','url('+JSON.stringify(u)+')');});
 root.querySelectorAll('.az-factory').forEach(el=>setImg(el,art('factory')));root.querySelectorAll('.az-board').forEach(el=>setImg(el,art('board')));root.querySelectorAll('.az-empty').forEach(el=>setImg(el,art('slot')));
 root.querySelectorAll('.az-marker').forEach(el=>setImg(el,art('first-player')));
 q('.az-log').textContent='';for(const ev of s.events.slice(-12).reverse()){const el=document.createElement('div');el.textContent=ev.type==='draft'?`${playerName(ev.player)} · ${names[ev.color]} ${ev.n}개 → ${ev.row<0?'바닥':ev.row+1+'줄'}`:ev.type==='wall'?`${playerName(ev.player)} · 벽면 +${ev.points}점`:ev.type==='penalty'?`${playerName(ev.player)} · 감점 ${ev.loss}`:ev.type==='round'?`라운드 ${ev.round}`:ev.type==='blocked'?`${playerName(ev.player)} · 배치 불가`:'게임 종료';q('.az-log').append(el);}
 }
 function save(){if(!net&&s&&!finished&&s.phase!=='end')ctx.autosave?.(clone(s));}
 function target(seat){return q('[data-board="'+seat+'"]');}
 function sourceFor(a,seat){if(!a)return null;const el=a.type==='draft'?q('[data-src="'+a.src+'"][data-color="'+a.color+'"]'):q('[data-board="'+seat+'"] [data-row="'+a.row+'"] .az-tile:not(.az-empty)');if(!el||!el.getBoundingClientRect().width)return null;try{return {from:fx?.rect?.(el),node:el.cloneNode(true)};}catch{return null;}}
 function present(events,before,source){if(!events.length)return;const main=events.find(e=>['draft','wall','blocked'].includes(e.type));if(main){let board=target(main.player),to=main.type==='wall'?board?.querySelector('[data-wall="'+main.row+','+main.col+'"]'):board?.querySelector('[data-row="'+(main.type==='blocked'?-1:main.row)+'"]');if(to?.getBoundingClientRect().width){const cell=to.matches('.az-tile')?to:to.querySelector('.az-tile:not(.az-empty)')||to;if(source?.from&&source.node&&cell.matches('.az-tile')){const to=fx?.rect?.(cell),w=to?.w;if(to&&w>0)Promise.resolve(fx?.fly?.({from:source.from,to,node:source.node,size:{w,h:to.h},dur:310,arc:.12,spin:0,hide:false,land:false,trail:false})).catch(()=>{}).then(()=>{if(!dead&&cell.isConnected)effect('cardAction',{el:cell,kind:main.type==='blocked'?'ceramicCrack':'tileJoin',power:1});});}else effect('cardAction',{el:cell,kind:main.type==='blocked'?'ceramicCrack':'tileJoin',power:1});}if(main.type==='wall'&&main.points)effect('score',{el:board?.querySelector('.az-score'),amount:main.points,power:1});if(main.type==='draft'&&main.n>main.used){try{const floor=board?.querySelector('.az-floor');if(floor?.getBoundingClientRect().width){const tiles=[...floor.querySelectorAll('.az-tile:not(.az-empty)')].slice(-(main.n-main.used));for(const el of tiles)void effect('cardAction',{el,kind:'ceramicCrack',sound:false,power:1});fx?.float?.(floor,'초과 '+(main.n-main.used)+'개',{size:16,color:'#d8a494'});}}catch{}}}
 for(const e of events){if(e.type==='penalty'&&e.loss>0)effect('loss',{el:target(e.player)?.querySelector('.az-score'),amount:e.loss});if(e.type==='round')effect('roundEnd',{text:'라운드 '+(e.round-1)+' 종료',sub:'ROUND '+e.round});}
 if(s.phase!=='end'&&s.turn!==before?.turn&&s.turn===humanSeat)effect('turnStart',{el:target(humanSeat),mine:true});
 }
 function finishGame(r){if(dead||finished||finishing||!r)return;finishing=true;clearTimeout(timer);selection=null;ctx.standingAvatars?.finish(r);render();if(!net)ctx.clearAutosave?.();if(host)net.end(r);const won=r.ranking.some(x=>x.seat===humanSeat&&x.rank===1);const score=target(humanSeat)?.querySelector('.az-score');Promise.resolve(effect(won?'win':'lose',{el:score,board:target(humanSeat)})).then(()=>{if(dead||finished)return;finished=true;ctx.finish?.(r);});}
 function apply(a,reason,fromRemote=false,ai=false){
 if(dead||finished||finishing||!s)return false;
 if(guest){if(!human()||!remoteMoveOK(s,humanSeat,a))return false;waiting=true;selection=null;render();if(!net.move(a)){waiting=false;render();q('.az-hint').textContent='행동 전송 실패 · 다시 선택하세요.';return false;}return true;}
 const seat=s.turn;if(fromRemote?!remote(seat):ai?(seat===humanSeat||remote(seat)):!human())return false;
 if(!remoteMoveOK(s,seat,a))return false;
 const prev=s.events.length,before={turn:s.turn},source=sourceFor(a,seat),next=clone(s);E.apply(next,a);E.validate(next);s=next;selection=null;const events=s.events.slice(prev);
 if(ai&&!ctx.players[seat]?.remote){const ev=events.find(e=>e.type==='draft'||e.type==='wall');let key=reason==='block'?'block':ev?.type==='wall'&&ev.points>=5?'good':ev?.type==='draft'&&ev.n-ev.used>=2?'bad':null;if(key){const line=ctx.say?.(seat,key);if(typeof line==='string'&&line){speech=playerName(seat)+' · '+line;if(host)net.note('say',{seat,line});}}}
 render();present(events,before,source);save();if(host)net.publish(s);schedule();return true;}
 function schedule(){clearTimeout(timer);if(dead||finished||finishing||!s||guest)return;if(s.phase==='end'){finishGame(result(s));return;}const acts=E.legal(s),seat=s.turn;if(remote(seat))return;if(human()&&!(s.phase==='wall'&&acts.length===1))return;timer=setTimeout(()=>{if(dead||finished||finishing||s.turn!==seat||remote(seat))return;if(human())apply(acts[0]);else{const p=ctx.players[seat]??{};const b=botChoose(s,p.traits??{},ctx.rng,p);apply(b.move,b.reason,false,true);}},ctx.delay?.(human()?240:550)??550);}
 function choose(src,color){if(!human()||s.phase!=='draft'||!(src===-1?s.center:s.factories[src])?.[color])return false;selection={src,color};render();try{fx?.sfx?.('ui.tap');}catch{}return true;}
 function place(row){if(!legalDraft(row))return false;return apply({type:'draft',...selection,row});}
 function start(mode){if(guest||s)return;clearTimeout(timer);s=newGame({players:ctx.players,rng:ctx.rng,mode});speech='';selection=null;render();save();if(host)net.publish(s);if(human())effect('turnStart',{el:target(humanSeat),mine:true});schedule();}
 const shell=()=>`<div class="az-top">${duel?'':'<div class="az-brand">AZUL</div>'}<div class="az-status" role="status"></div><small class="az-supply"></small>${duel?'<button class="az-log-open" data-ui-role="button-secondary" data-log-open>기록</button>':''}</div><div class="az-table"><section class="az-me az-panel">${duel?'':'<div class="az-label">내 작업판</div>'}<div class="az-me-body"></div><div class="az-hint"></div></section><section class="az-market az-panel">${duel?'':'<div class="az-label">타일 공장</div>'}<div class="az-factories"></div><div class="az-center"><div class="az-label">중앙 시장</div><div class="az-tiles az-center-tiles"></div></div>${duel?'':'<div class="az-speech" data-ui-role="bubble-speech" aria-live="polite"></div>'}</section><div class="az-opps"></div></div>${duel?'<dialog class="az-log-dialog" aria-label="진행 기록"><header><strong>진행 기록</strong><button class="az-button" data-ui-role="button-secondary" data-log-close>닫기</button></header><div class="az-log"></div></dialog>':'<section class="az-panel"><div class="az-label">진행 기록</div><div class="az-log"></div></section>'}`;
 const content=document.createElement('div');content.style.display='contents';root.append(content);
 function setupShell(){root.classList.toggle('az-duel',duel);content.innerHTML=shell();for(const el of root.querySelectorAll('.az-panel'))ctx.ui?.role?.(el,'panel-standard');}
 const click=e=>{if(dragMaster.dragging)return;if(e.target.closest('[data-log-open]')){q('.az-log-dialog')?.showModal();return;}if(e.target.closest('[data-log-close]')){q('.az-log-dialog')?.close();return;}const mode=e.target.closest('[data-mode]');if(mode){if(!guest&&!s){setupShell();start(mode.dataset.mode);}return;}const ex=e.target.closest('[data-expand]');if(ex){expanded=expanded===+ex.dataset.expand?-1:+ex.dataset.expand;render();return;}if(!human())return;const t=e.target.closest('[data-src]');if(t&&!t.disabled){choose(+t.dataset.src,+t.dataset.color);return;}const w=e.target.closest('[data-wall]');if(w&&+w.dataset.seat===humanSeat&&!w.disabled){const [row,col]=w.dataset.wall.split(',').map(Number);apply({type:'wall',row,col});return;}const b=e.target.closest('[data-row]');if(b&&+b.dataset.seat===humanSeat)place(+b.dataset.row);if(e.target.closest('[data-blocked]'))apply(E.legal(s)[0]);};
 const key=e=>{const b=e.target.closest('[data-row]');if(b&&+b.dataset.seat===humanSeat&&e.target===b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();place(+b.dataset.row);}};
 const dragAllowed=()=>human()&&s.phase==='draft';
 function draftTargets(t){return dragAllowed()?E.legal(s).filter(a=>a.type==='draft'&&a.src===t.src&&a.color===t.color).map(a=>({row:a.row})):[]}
 function selectForDrag(t){selection={src:t.src,color:t.color};for(const el of root.querySelectorAll('[data-src]'))el.classList.toggle('az-selected',+el.dataset.src===t.src&&+el.dataset.color===t.color);const legal=new Set(draftTargets(t).map(a=>a.row));for(const el of root.querySelectorAll('[data-row]')){const ok=+el.dataset.seat===humanSeat&&legal.has(+el.dataset.row);el.classList.toggle('az-valid',ok);el.tabIndex=ok?0:-1}q('.az-hint').textContent='강조된 패턴 줄 또는 바닥에 놓기';}
 const dragMaster=BoardDrag.mount(root,{
  selector:'[data-src][data-color]',enabled:dragAllowed,revision:()=>s,anchor:'center',touchLift:26,
  source:n=>{const src=+n.dataset.src,color=+n.dataset.color,count=(src<0?s.center:s.factories[src])?.[color];return count?{src,color,count,old:selection,label:names[color]+' '+count+'개'}:null},
  begin:t=>{if(!draftTargets(t).length)return false;selectForDrag(t);return true},
  ghost:t=>{const n=document.createElement('div');n.style.cssText='display:grid;grid-template-columns:repeat('+Math.min(t.count,4)+',1fr);gap:2px;width:100%;height:100%;align-content:center';for(let i=0;i<t.count;i++){const k=document.createElement('span');k.style.cssText='aspect-ratio:1;display:grid;place-items:center;border-radius:12%;border:1px solid #26342d;background:'+colors[t.color]+';box-shadow:inset 0 1px 2px #fff7;color:white;font-weight:bold';if(imgs[t.color]){k.style.backgroundImage='url('+JSON.stringify(imgs[t.color])+')';k.style.backgroundSize='100% 100%'}else k.textContent=glyph[t.color];n.append(k)}return n},
  ghostSize:(t,a,session)=>{const k=Math.min(40,Math.max(18,root.querySelector('[data-src]')?.getBoundingClientRect().width||26));return {width:Math.min(t.count,4)*(k+2),height:Math.ceil(t.count/4)*(k+2)}},
  target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-row]');return n&&+n.dataset.seat===humanSeat?{row:+n.dataset.row}:null},
  targets:draftTargets,key:a=>String(a.row),validate:(t,a)=>draftTargets(t).some(m=>m.row===a.row),
  preview:(t,a,v)=>{for(const n of root.querySelectorAll('[data-row]'))n.classList.toggle('az-drop',!!a&&v.ok&&+n.dataset.seat===humanSeat&&+n.dataset.row===a.row)},
  commit:(t,a)=>{if(!draftTargets(t).some(m=>m.row===a.row))return false;selection={src:t.src,color:t.color};if(guest){render();root.querySelector('[data-seat="'+humanSeat+'"][data-row="'+a.row+'"]')?.classList.add('az-drop');q('.az-hint').textContent='놓을 줄을 다시 누르면 방장에게 전송합니다.';return true}return place(a.row)},
  end:(t,res)=>{if(!dead&&!res.ok&&res.reason!=='stale'){selection=t.old;render()}}
 });
 root.addEventListener('click',click);root.addEventListener('keydown',key);
 if(!net&&ctx.resumeState){try{s=clone(ctx.resumeState);E.validate(s);if(s.n!==ctx.players.length||s.phase==='end')s=null;}catch{s=null;}}
 function cancelInteraction(){dragMaster.cancel();selection=null;}
 function receiveView(v,rev){if(dead||finished||finishing||!v||!Number.isInteger(rev)||rev<lastRev)return;if(rev===lastRev)return;const before=s,delta=before?Math.max(0,v.eventCount-before.eventCount):0,events=delta?v.events.slice(-delta):[],a=events.find(x=>x.type==='draft'||x.type==='wall'||x.type==='blocked'),source=a?sourceFor(a.type==='blocked'?{type:'wall',row:a.row}:a,a.player):null;cancelInteraction();lastRev=rev;s=v;waiting=false;render();if(before)present(events,before,source);}
 if(host){offs.push(net.onMove((seat,a)=>remote(seat)&&remoteMoveOK(s,seat,a)&&apply(a,null,true)),net.on('lost',()=>{if(s&&!dead&&!finished){cancelInteraction();render();schedule();}}));}
 if(guest){setupShell();offs.push(net.on('view',receiveView),net.on('reject',()=>{waiting=false;cancelInteraction();if(s){render();q('.az-hint').textContent='행동이 거절됐어. 다시 선택하세요.';}net.sync?.();}),net.on('note',(type,d)=>{if(type==='say'&&d&&typeof d.line==='string'){speech=playerName(d.seat)+' · '+d.line;if(q('.az-speech'))q('.az-speech').textContent=speech;}}),net.on('end',finishGame),net.on('lost',()=>{disconnected=true;waiting=false;cancelInteraction();if(s)render();else q('.az-status').textContent='방장과 연결이 끊겼어요.';}));if(net.view)receiveView(net.view,net.rev);else q('.az-status').textContent='방장 화면을 기다리는 중…';}
 else if(s){setupShell();render();schedule();}else content.innerHTML='<section class="az-setup az-panel" data-ui-role="panel-standard"><div class="az-brand">AZUL</div><p>플레이할 벽면을 선택하세요.</p><button class="az-button" data-ui-role="button-primary" data-mode="classic">기본판</button><button class="az-button" data-ui-role="button-primary" data-mode="gray">회색 벽면</button><p>회색 벽면은 가로·세로 색상 중복이 금지됩니다.</p></section>';
 return {destroy(){dead=true;offs.forEach(off=>off());clearTimeout(timer);cancelInteraction();try{fx?.skip?.();fx?.destroy?.();}catch{}dragMaster.destroy();root.remove();}};
}
return {meta,newGame,currentSeat:s=>s.turn,isOver:s=>s.phase==='end',legalMoves:E.legal,applyMove:(s,a)=>{try{E.apply(s,a);E.validate(s);return true;}catch{return false;}},botChoose,result,mount,viewFor,remoteMoveOK,engine:E};
}
const mod=makeAzul(E,AI); export default mod;

// MOBILE UI RESET stage 6: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-azul.g-azul{box-sizing:border-box;display:flex;flex-direction:column;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));padding:4px;gap:4px}
.g-azul.g-azul .az-top{padding:3px 43px 3px 3px;min-height:34px;gap:4px}
.g-azul.g-azul .az-table{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0}
.g-azul.g-azul .az-panel{padding:4px!important;min-width:0}
.g-azul.g-azul .az-opps{gap:3px}
.g-azul.g-azul .az-opps .az-board:not(.az-expanded){padding:3px;--az-tile:clamp(9px,2.5vw,14px)}
.g-azul.g-azul .az-opps .az-head{margin:0 0 2px;gap:2px}
.g-azul.g-azul .az-market{position:relative;overflow:visible}
.g-azul.g-azul .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
.g-azul.g-azul .az-factory{--az-tile:clamp(17px,5.3vw,28px);min-height:0}
.g-azul.g-azul .az-factory .az-tiles{gap:2px}
.g-azul.g-azul .az-center{margin-top:3px;padding:3px;min-height:0;--az-tile:clamp(20px,6vw,30px)}
.g-azul.g-azul .az-center .az-tiles{gap:3px}
.g-azul.g-azul .az-label{margin:0 0 3px;font-size:11px}
.g-azul.g-azul .az-speech{position:absolute!important;inset:auto 3px calc(100% - 2px) 3px!important;min-height:0!important;max-height:4.2em;z-index:25!important;pointer-events:none!important;overflow:hidden;background:#f2e1bf;color:#33281d;padding:4px!important;border-radius:6px}
.g-azul.g-azul .az-speech:empty{display:none!important}
.g-azul.g-azul .az-me{flex:1;display:flex;flex-direction:column;justify-content:center}
.g-azul.g-azul .az-me .az-board{padding:4px}
.g-azul.g-azul .az-me .az-grid{--az-tile:clamp(20px,calc((100cqw - 40px)/10),36px);gap:4px}
.g-azul.g-azul .az-me .az-floor{margin-top:4px;padding:2px;gap:3px}
.g-azul.g-azul .az-me .az-head{margin-bottom:4px;gap:4px}
.g-azul.g-azul .az-button{min-height:44px}
.g-azul.g-azul .az-log{max-height:42px;overflow:auto}
}
`;


// Two-player table: full public information for both seats, independent of the
// multi-seat compact/expand path. All rule and drag/FX anchors remain intact.
const DUEL_UI_CSS = `
.g-azul.az-duel{
 --az-duel-tile:clamp(18px,min(calc((100vw - 380px)/20),calc((100dvh - 155px)/6)),52px);
 --az-market-tile:clamp(20px,3vw,42px);
 display:flex;flex-direction:column;gap:6px;padding:6px;min-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
}
.g-azul.az-duel .az-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:2px 43px 4px 4px;min-height:0;border:0;align-items:center}
.g-azul.az-duel .az-status{font-size:13px;line-height:1.25;grid-column:1;grid-row:1;min-width:0}
.g-azul.az-duel .az-supply{font-size:10px;line-height:1.25;grid-column:1;grid-row:2}
.g-azul.az-duel .az-log-open{grid-column:2;grid-row:1/3;min-height:36px;min-width:44px;padding:4px 8px;border:0;border-radius:7px;background:#2d5359;color:#fff4d7;font-weight:700}
.g-azul.az-duel .az-table{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(158px,.72fr) minmax(0,1fr);gap:8px;align-items:center;min-width:0}
.g-azul.az-duel .az-me{grid-column:1;grid-row:1;order:unset;display:flex;flex-direction:column;justify-content:center}
.g-azul.az-duel .az-market{grid-column:2;grid-row:1;order:unset}
.g-azul.az-duel .az-opps{grid-column:3;grid-row:1;order:unset;display:block;min-width:0;width:100%}
.g-azul.az-duel .az-panel{padding:2px!important;border:0;background:transparent;box-shadow:none;min-width:0}
.g-azul.az-duel .az-board{padding:6px;min-width:0;overflow:visible}
.g-azul.az-duel .az-grid,.g-azul.az-duel .az-floor,
.g-azul.az-duel .az-opps .az-board:not(.az-expanded) .az-grid,
.g-azul.az-duel .az-opps .az-board:not(.az-expanded) .az-floor{
 --az-tile:min(var(--az-duel-tile),calc((100cqw - 34px)/10));
}
.g-azul.az-duel .az-grid,.g-azul.az-duel .az-opps .az-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
.g-azul.az-duel .az-col{gap:2px}
.g-azul.az-duel .az-line,.g-azul.az-duel .az-wallrow{gap:2px;min-height:var(--az-tile);padding:0}
.g-azul.az-duel .az-opps .az-floor,.g-azul.az-duel .az-floor{display:flex;gap:3px;margin-top:4px;padding:2px;align-items:end}
.g-azul.az-duel .az-floorcell{font-size:10px;line-height:1.1}
.g-azul.az-duel .az-opps .az-info,.g-azul.az-duel .az-info{display:flex;flex-wrap:wrap;font:700 10px/1.25 system-ui;margin-top:3px;gap:2px 6px}
.g-azul.az-duel .az-compact,.g-azul.az-duel .az-expand{display:none}
.g-azul.az-duel .az-head,.g-azul.az-duel .az-opps .az-head{display:flex;flex-wrap:nowrap;gap:7px;margin:0 0 4px;min-height:43px}
.g-azul.az-duel .az-person{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px}
.g-azul.az-duel .az-name,.g-azul.az-duel .az-opps .az-name{font-size:14px;line-height:1.2}
.g-azul.az-duel .az-person .az-speech,.g-azul.az-duel .az-person .az-speech:empty{
 display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;position:static!important;inset:auto!important;
 overflow:hidden;pointer-events:none;min-height:0!important;height:2.4em;max-height:2.4em;padding:0!important;border:0;box-shadow:none;background:transparent;color:#344b4d;font:11px/1.2 system-ui;overflow-wrap:anywhere
}
.g-azul.az-duel .az-score,.g-azul.az-duel .az-opps .az-score{font-size:24px;flex:none}
.g-azul.az-duel .az-head [data-avatar][data-ui-role]{width:43px;height:45px;padding:0;border-radius:0;flex:none}
.g-azul.az-duel .az-head [data-avatar]>.av.ba-profile-standing{border-radius:0!important;overflow:visible!important}
.g-azul.az-duel .az-factories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;justify-items:center}
.g-azul.az-duel .az-factory{--az-tile:var(--az-market-tile);width:100%;max-width:calc(2*var(--az-market-tile) + 22px);min-height:0;aspect-ratio:1}
.g-azul.az-duel .az-factory .az-tiles{gap:2px}
.g-azul.az-duel .az-factory small{bottom:1px;font-size:8px}
.g-azul.az-duel .az-center{--az-tile:var(--az-market-tile);padding:4px;margin-top:5px;min-height:0;border-radius:8px}
.g-azul.az-duel .az-center .az-tiles{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;align-content:center;min-height:calc(4*var(--az-market-tile) + 9px)}
.g-azul.az-duel .az-center .az-label{font:700 10px/1.2 system-ui;margin:0 0 3px}
.g-azul.az-duel .az-hint{font:700 11px/1.25 system-ui;min-height:2.5em;margin:3px 0 0;padding:0 3px;display:flex;align-items:center}
.g-azul.az-duel .az-log-dialog{width:min(90vw,440px);max-height:min(70dvh,560px);padding:12px;border:0;border-radius:12px;background:#efe1c4;color:#233a40}
.g-azul.az-duel .az-log-dialog::backdrop{background:#0008}
.g-azul.az-duel .az-log-dialog header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.g-azul.az-duel .az-log-dialog .az-log{max-height:50dvh;overflow:auto}
[data-ui-theme] .g-azul.az-duel .az-head [data-avatar][data-ui-role]{width:43px;height:45px;padding:0}
[data-ui-theme] .g-azul.az-duel .az-score[data-ui-role]:not(#_):not(#_){font-size:24px;min-height:28px}
@media(orientation:portrait),(max-width:760px){
 .g-azul.az-duel{
 --az-duel-tile:clamp(16px,min(calc((100vw - 54px)/10),calc((100dvh - 344px)/16)),48px);
 --az-market-tile:clamp(16px,min(calc((100vw - 92px)/10),calc((100dvh - 344px)/16)),34px);
 padding:4px;gap:4px
 }
 .g-azul.az-duel .az-table{display:flex;flex-direction:column;justify-content:space-evenly;align-items:stretch;gap:4px}
 .g-azul.az-duel .az-opps{order:0;flex:none}
 .g-azul.az-duel .az-market{order:1;flex:none}
 .g-azul.az-duel .az-me{order:2;flex:none}
 .g-azul.az-duel .az-board{max-width:660px;margin-inline:auto;padding:4px}
 .g-azul.az-duel .az-grid,.g-azul.az-duel .az-opps .az-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;--az-tile:min(var(--az-duel-tile),calc((100cqw - 34px)/10))}
 .g-azul.az-duel .az-floor,.g-azul.az-duel .az-opps .az-floor{--az-tile:min(var(--az-duel-tile),calc((100cqw - 34px)/10));margin-top:3px;padding:0 2px}
 .g-azul.az-duel .az-head,.g-azul.az-duel .az-opps .az-head{margin:0 0 3px;min-height:40px}
 .g-azul.az-duel .az-factories{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;max-width:660px;margin-inline:auto}
 .g-azul.az-duel .az-center{max-width:660px;margin:3px auto 0}
 .g-azul.az-duel .az-center .az-tiles{display:grid;grid-template-columns:repeat(8,var(--az-market-tile));grid-template-rows:repeat(2,var(--az-market-tile));justify-content:center;align-content:center;gap:3px;min-height:calc(2*var(--az-market-tile) + 3px)}
 .g-azul.az-duel .az-hint{max-width:660px;width:100%;margin:2px auto 0}
}
`;
