import {BoardDrag} from '../src/board-drag.js';
// PATCHWORK · Boardarchive v0.3.0. Rules and numerical tile geometry; no original media.
function makePatchwork(){
const meta={id:'patchwork',name:'패치워크',version:'0.3.0',players:{min:2,max:2},minutes:30,campaign:null,autosave:{schema:1},net:{guests:1}};
const costs=[2,1,3,2,3,2,1,0,6,4,2,1,3,7,3,7,3,2,4,5,2,5,10,5,10,1,4,7,10,1,2,7,8],times=[1,3,1,2,2,2,4,3,5,2,2,5,3,1,4,4,6,1,6,4,3,3,3,5,5,2,2,2,4,2,3,6,6],incomes=[0,0,0,0,1,0,1,1,2,0,0,1,1,1,1,2,2,0,2,2,0,1,2,2,3,0,1,2,3,0,1,3,3];
const raw=['00 10','01 10 11','01 10 11','00 10 20','01 10 11 20','00 10 20 11 21','10 11 12 13 14 02 22','01 10 11 12 21 31','00 01 10 11','00 10 20 11 21 31','10 01 11 21','00 30 01 11 21 31','00 10 20 30','00 01 02 03 04','00 10 20 30 21','00 10 20 30 21 11','10 20 01 11 12 22','20 01 11 21 31 12','20 01 11 21','10 01 11 21 12','00 10 20 11 02 12 22','10 20 01 11 21 31 12 22','30 01 11 21 31','20 01 11 21 22','00 10 01 11 21 31','00 01 11 21 31 32','00 10 20 21','30 01 11 21 31 32','00 10 11 21 22','00 10 11 02 12','20 30 01 11 21','10 01 11 02','20 01 11 21 02 12'];
const END=53,PAY=[5,11,17,23,29,35,41,47,53],LEATHER=[20,26,32,44,50],FULL=(1n<<81n)-1n;
const bit=(x,y)=>1n<<BigInt(y*9+x), L=Array.from({length:9},(_,y)=>bit(0,y)).reduce((a,b)=>a|b,0n),R=L<<8n,EDGE=L|R|511n|(511n<<72n);
function count(n){let c=0;while(n){n&=n-1n;c++}return c}
const norm=a=>{let x=Math.min(...a.map(p=>p[0])),y=Math.min(...a.map(p=>p[1]));return a.map(p=>[p[0]-x,p[1]-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])};
const rot=a=>norm(a.map(([x,y])=>[-y,x])),flip=a=>norm(a.map(([x,y])=>[-x,y]));
function makeTile(id,coords,cost,time,income){let variants=[],placements=[];for(let f=0;f<2;f++){let a=f?flip(coords):norm(coords);for(let r=0;r<4;r++){if(!variants.some(v=>String(v.cells)===String(a)))variants.push({cells:a,w:Math.max(...a.map(p=>p[0]))+1,h:Math.max(...a.map(p=>p[1]))+1});a=rot(a)}}variants.forEach((v,o)=>{for(let y=0;y<=9-v.h;y++)for(let x=0;x<=9-v.w;x++){let mask=0n;for(const [dx,dy] of v.cells)mask|=bit(x+dx,y+dy);placements.push({o,x,y,mask})}});return {id,cost,time,income,area:coords.length,variants,placements}}
const tiles=raw.map((s,i)=>makeTile(i,s.split(' ').map(p=>[+p[1],+p[0]]),costs[i],times[i],incomes[i]));tiles.push(makeTile(33,[[0,0]],0,0,0));
const windows=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++){let m=0n;for(let j=0;j<7;j++)for(let i=0;i<7;i++)m|=bit(x+i,y+j);windows.push(m)}
const rand=r=>typeof r==='function'?r():r.next(), board=p=>BigInt(p.mask), copy=s=>JSON.parse(JSON.stringify(s));
function newGame({players,rng}){let market=Array.from({length:33},(_,i)=>i);for(let i=32;i>0;i--){let j=Math.floor(rand(rng)*(i+1));[market[i],market[j]]=[market[j],market[i]]}let i=market.indexOf(0)+1;return {players:players.map(()=>({mask:'0',grid:Array(81).fill(-1),cash:5,time:0,income:0,area:0})),market:market.slice(i).concat(market.slice(0,i)),turn:Math.floor(rand(rng)*2),firstEnd:-1,bonus:-1,leather:LEATHER.slice(),pending:0,logs:[],actions:0,done:false}}
const currentSeat=s=>s.turn,isOver=s=>s.done,score=(s,i)=>s.players[i].cash-2*(81-s.players[i].area)+(s.bonus===i?7:0);
const buy=(id,q)=>({kind:'buy',id,o:q.o,x:q.x,y:q.y}),leather=q=>({kind:'leather',x:q.x,y:q.y});
function legalMoves(s){if(s.done)return [];let p=s.players[s.turn],b=board(p);if(s.pending)return tiles[33].placements.filter(q=>!(q.mask&b)).map(leather);let m=[{kind:'pass'}];for(const id of s.market.slice(0,3)){let t=tiles[id];if(t.cost<=p.cash)for(let q of t.placements)if(!(q.mask&b))m.push(buy(id,q))}return m}
function log(s,text){s.logs.push(text);if(s.logs.length>60)s.logs.shift()}
function place(s,i,t,q){let p=s.players[i],b=board(p)|q.mask;p.mask=String(b);p.area+=t.area;for(let k=0;k<81;k++)if(q.mask&(1n<<BigInt(k)))p.grid[k]=t.id;if(s.bonus<0&&windows.some(m=>(b&m)===m)){s.bonus=i;log(s,`${i+1}P 7×7 보너스 +7`)}}
function finish(s,i){if(s.pending)return;let a=s.players[i],b=s.players[1-i];if(a.time===END&&b.time===END)s.done=true;else s.turn=a.time<=b.time?i:1-i}
function move(s,i,d){let p=s.players[i],old=p.time;p.time=Math.min(END,old+d);for(let k of PAY)if(old<k&&k<=p.time){p.cash+=p.income;log(s,`${i+1}P 수입 +${p.income}`)}let g=s.leather.filter(k=>old<k&&k<=p.time);s.leather=s.leather.filter(k=>!g.includes(k));s.pending=Math.min(g.length,81-p.area);if(p.time===END&&s.firstEnd<0)s.firstEnd=i;if(s.pending)log(s,`${i+1}P 가죽 ${s.pending}개 획득`);finish(s,i)}
function applyMove(s,a){if(s.done||!a)return false;let i=s.turn,p=s.players[i],b=board(p),other=s.players[1-i];if(s.pending){if(a.kind!=='leather')return false;let q=tiles[33].placements.find(q=>q.x===a.x&&q.y===a.y);if(!q||q.mask&b)return false;place(s,i,tiles[33],q);s.pending--;finish(s,i);return true}
if(a.kind==='pass'){let d=Math.min(END,other.time+1)-p.time;if(d<=0)return false;p.cash+=d;log(s,`${i+1}P 전진 · 단추 +${d}`);s.actions++;move(s,i,d);return true}
if(a.kind!=='buy'||!Number.isInteger(a.id))return false;let j=s.market.indexOf(a.id),t=tiles[a.id];if(j<0||j>2||!t||p.cash<t.cost)return false;let q=t.placements.find(q=>q.o===a.o&&q.x===a.x&&q.y===a.y);if(!q||q.mask&b)return false;s.market=s.market.slice(j+1).concat(s.market.slice(0,j));p.cash-=t.cost;p.income+=t.income;place(s,i,t,q);log(s,`${i+1}P 조각 ${t.id+1} · 단추 -${t.cost} · 시간 +${t.time}`);s.actions++;move(s,i,t.time);return true}
function result(s){let a=score(s,0),b=score(s,1),w=a===b?s.firstEnd:a>b?0:1;return {ranking:[0,1].map(seat=>({seat,rank:seat===w?1:2,score:score(s,seat)})),summary:`${a} : ${b}`,detail:{empty:s.players.map(p=>81-p.area),income:s.players.map(p=>p.income),bonus:s.bonus}}}
const neighbors=b=>(((b&~L)>>1n)|((b&~R)<<1n)|(b>>9n)|(b<<9n))&FULL;
function spatial(b){let e=FULL^b;return .13*count(b&EDGE)-.18*count(neighbors(b)&e)-2.1*count(e&~neighbors(e))}
function botChoose(s,t={},rng){let p=s.players[s.turn],opp=s.players[1-s.turn],b=board(p),skill=Math.max(1,Math.min(10,t.skill??5)),pat=(t.patience??5)/10,risk=(t.risk??5)/10,agg=(t.aggression??5)/10;
if(t.random){let m=legalMoves(s);return {move:m[Math.floor(rand(rng)*m.length)],reason:'random'}}
const base=spatial(b),remain=PAY.filter(k=>k>p.time).length,sp=.35+.045*skill+.22*pat,noise=(11-skill)*.105, areaW=1.82+.28*risk, incomeW=.79+.32*pat, timeW=.73+.19*agg;
let best=-Infinity,chosen=null,reason='pass';
function rank(a,v,r){v+=(rand(rng)-.5)*noise;if(v>best){best=v;chosen=a;reason=r}}
if(s.pending){for(let q of tiles[33].placements){if(q.mask&b)continue;let nb=b|q.mask;rank(leather(q),sp*(spatial(nb)-base)+(s.bonus<0&&windows.some(m=>(nb&m)===m)?7:0),'leather')}return {move:chosen,reason}}
const dpass=Math.min(END,opp.time+1)-p.time;rank({kind:'pass'},(dpass>=3?.3:0)+(.5-risk)*.5,'pass');
for(let id of s.market.slice(0,3)){let tile=tiles[id];if(tile.cost>p.cash)continue;let d=Math.min(tile.time,END-p.time),net=areaW*tile.area-tile.cost+incomeW*tile.income*remain-d;
let econ=net/Math.pow(d,timeW)+(p.time<24?tile.income*(.2+.5*pat):0)-(p.cash-tile.cost<2&&p.time+d<(PAY.find(k=>k>p.time)??END)?(.2+.7*(1-risk)):0);
if(s.leather.some(k=>p.time<k&&k<=p.time+d))econ+=.45+.55*agg;
if(p.time+d<=opp.time)econ+=.15+.35*agg;
let options=tile.placements.filter(q=>!(q.mask&b));if(!options.length)continue;
let stride=skill<=3?Math.max(1,Math.floor(options.length/(18+skill*7))):skill<=6?Math.max(1,Math.floor(options.length/90)):1;
let offset=Math.floor(rand(rng)*stride), bv=-Infinity,bq=options[0];
for(let j=offset;j<options.length;j+=stride){let q=options[j],nb=b|q.mask, v=sp*(spatial(nb)-base)+(s.bonus<0&&p.area+tile.area>=49&&windows.some(m=>(nb&m)===m)?7:0)+(rand(rng)-.5)*noise;if(v>bv){bv=v;bq=q}}
rank(buy(id,bq),econ+bv,tile.income&&p.time<24?'income':tile.area>=5?'area':'fit')}
return {move:chosen,reason}}
const colors=['#b56f61','#c49c4e','#699e92','#788db4','#ad799a','#91a85c','#b48252','#687e9e','#d09e95','#817baf','#7e9b69','#c08b69'],color=i=>i===33?'#a16e44':colors[i%12];
// UI-only snap helper. The pointer tracks the centre of the rotated bounding box.
function snapAnchor(px,py,left,top,stepX,stepY,w,h){
  if(![px,py,left,top,stepX,stepY,w,h].every(Number.isFinite)||stepX<=0||stepY<=0)return null;
  if(px<left||px>left+9*stepX||py<top||py>top+9*stepY)return null;
  return {x:Math.round((px-left)/stepX-w/2),y:Math.round((py-top)/stepY-h/2)};
}
// All Patchwork information is public: both quilts, resources, market order, markers.
function viewFor(s,seat){return copy(s)}
function remoteMoveOK(s,seat,m){
  if(!s||s.done||seat!==s.turn||!m||typeof m!=='object'||Array.isArray(m))return false;
  const keys=m.kind==='pass'?['kind']:m.kind==='leather'?['kind','x','y']:m.kind==='buy'?['kind','id','o','x','y']:null;
  if(!keys||Object.keys(m).length!==keys.length||!keys.every(k=>Object.hasOwn(m,k)))return false;
  if(keys.some(k=>k!=='kind'&&!Number.isInteger(m[k])))return false;
  if(m.kind==='pass')return !s.pending&&s.players[seat].time<END;
  if(m.x<0||m.x>8||m.y<0||m.y>8)return false;
  if(m.kind==='leather')return !!s.pending&&!(board(s.players[seat])&bit(m.x,m.y));
  if(s.pending||m.id<0||m.id>=33||!s.market.slice(0,3).includes(m.id))return false;
  const t=tiles[m.id],p=s.players[seat];return p.cash>=t.cost&&t.placements.some(q=>q.o===m.o&&q.x===m.x&&q.y===m.y&&!(q.mask&board(p)));
}
function mount(container,ctx){let root=document.createElement('div');root.className='g-patchwork';container.append(root);let style=document.createElement('style');style.textContent=`
.g-patchwork{font-family:var(--fk),system-ui;color:#352c25;background:#e8dfcf;min-height:calc(100dvh - 75px);padding:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.85fr) minmax(0,1fr);grid-template-areas:"status status status" "me market other" "log log log";gap:12px;align-content:start;align-items:start}
.g-patchwork *{box-sizing:border-box}.g-patchwork .pw-panel{background:#fff9ed;border:1px solid #c9bba8;border-radius:12px;padding:12px;min-width:0;box-shadow:0 2px 6px #432e1b18}
.g-patchwork .pw-status{grid-area:status;font-size:17px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;font-weight:700}
.g-patchwork .pw-me{grid-area:me}.g-patchwork .pw-other{grid-area:other}.g-patchwork .pw-market{grid-area:market}.g-patchwork .pw-log{grid-area:log}
.g-patchwork .pw-head{display:flex;gap:8px;align-items:center;margin-bottom:8px}.g-patchwork .pw-head b{font-size:19px}.g-patchwork .pw-stats{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 8px}.g-patchwork .pw-stats > span{padding:4px 7px;border-radius:6px;background:#e9dfce;font-size:13px;font-weight:600}
.g-patchwork .pw-board{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));aspect-ratio:1;gap:1px;background:#b7a48e;border:2px solid #907b64;max-width:min(100%,72vh);margin:auto;touch-action:manipulation}
.g-patchwork .pw-cell{border:0;padding:0;border-radius:0;min-width:0;min-height:0;background:#f1e6d3;position:relative;aspect-ratio:1}
.g-patchwork .pw-cell.pw-filled{background-color:var(--pw-c);background-size:cover;box-shadow:inset 0 0 0 1px #fff5}
.g-patchwork .pw-cell.pw-filled:after{content:"";position:absolute;inset:3px;border:1px dashed #fff8;pointer-events:none}
.g-patchwork .pw-cell.pw-ghost{background:var(--pw-c);outline:2px solid #21766c;outline-offset:-2px;opacity:.65}.g-patchwork .pw-cell.pw-bad{background:#c54a4a;opacity:.8}
.g-patchwork .pw-active{border:2px solid #367d73}.g-patchwork h3{font-size:15px;margin:0 0 6px;font-weight:800}
.g-patchwork .pw-track{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));gap:2px;margin:6px 0}
.g-patchwork .pw-step{position:relative;display:grid;place-items:center;background:#e9ddca;border-radius:3px;height:27px;font:11px var(--fd),system-ui}.g-patchwork .pw-pay{background:#b9d9ce}.g-patchwork .pw-leather{background:#c79668}
.g-patchwork .pw-marker{position:absolute;bottom:1px;width:10px;height:10px;border-radius:50%;border:1px solid #fff}.g-patchwork .pw-0{left:1px;background:#278478}.g-patchwork .pw-1{right:1px;background:#b7523e}
.g-patchwork .pw-patches{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}
.g-patchwork .pw-btn{border:1px solid #b9aa95;background:#fff9ed;color:#352c25;border-radius:8px;padding:7px;min-height:44px;font:700 14px var(--fk),system-ui;cursor:pointer}
.g-patchwork .pw-btn:disabled{opacity:.4;cursor:default}.g-patchwork .pw-selected{outline:3px solid #387d75;outline-offset:-3px}.g-patchwork .pw-primary{background:#387d75;color:white}
.g-patchwork .pw-patch{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;min-height:124px;padding:5px}.g-patchwork .pw-patch svg{height:84px;width:100%}.g-patchwork .pw-patch small{font-size:11px;white-space:nowrap}
.g-patchwork .pw-controls{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:5px;margin:6px 0}.g-patchwork .pw-pass{width:100%}.g-patchwork .pw-hint{font-size:12px;min-height:2.8em;line-height:1.4}
.g-patchwork .pw-all{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:4px;margin-top:7px}.g-patchwork .pw-mini{border:1px solid #d4c6b1;border-radius:5px;text-align:center;padding:3px;font-size:10px}.g-patchwork .pw-mini svg{width:100%;height:32px}
.g-patchwork details summary{cursor:pointer;padding:7px 0;font-weight:700}.g-patchwork .pw-logs{max-height:80px;overflow:auto;font-size:12px;line-height:1.5}.g-patchwork .pw-small{font-size:11px;color:#6d6051}.g-patchwork .pw-speech{min-height:1.5em;color:#705038;font-size:13px}
@media(min-width:1000px){.g-patchwork .pw-board{max-width:min(100%,72vh)}.g-patchwork .pw-market .pw-patch{min-height:145px}.g-patchwork .pw-patch svg{height:100px}}
@media(max-width:760px){.g-patchwork{grid-template-columns:minmax(0,1fr);grid-template-areas:"status" "other" "market" "me" "log";padding:6px;gap:6px}.g-patchwork .pw-panel{padding:7px}.g-patchwork .pw-other{display:grid;grid-template-columns:1fr 82px;gap:5px;align-items:center}.g-patchwork .pw-other .pw-board{width:82px;grid-column:2;grid-row:1/3}.g-patchwork .pw-other .pw-head,.g-patchwork .pw-other .pw-stats{grid-column:1;margin:0}.g-patchwork .pw-other .pw-speech{grid-column:1/-1;min-height:0}.g-patchwork .pw-other.pw-expanded .pw-board{width:100%;grid-column:1/-1;grid-row:auto;max-width:400px}.g-patchwork .pw-head{margin-bottom:4px}.g-patchwork .pw-head b{font-size:15px}.g-patchwork .pw-stats > span{font-size:11px;padding:3px 5px}.g-patchwork .pw-track{grid-template-columns:repeat(27,minmax(0,1fr));gap:1px}.g-patchwork .pw-step{height:18px;font-size:8px}.g-patchwork .pw-marker{width:7px;height:7px}.g-patchwork .pw-patch{min-height:78px}.g-patchwork .pw-patch svg{height:44px}.g-patchwork .pw-status{font-size:13px}.g-patchwork .pw-hint{min-height:0}.g-patchwork .pw-board{max-width:440px}.g-patchwork .pw-controls{position:relative;background:#fff9ed;margin:7px 0 0}.g-patchwork .pw-btn{font-size:12px}.g-patchwork .pw-logs{max-height:62px}}

.g-patchwork .pw-patch:not(:disabled){cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.g-patchwork .pw-patch.pw-lifted{opacity:.38}
.g-patchwork .pw-shape{display:grid;grid-template-columns:repeat(var(--pw-w),minmax(0,1fr));grid-template-rows:repeat(var(--pw-h),minmax(0,1fr));aspect-ratio:var(--pw-w)/var(--pw-h);width:min(100%,var(--pw-shape-width));flex:none;pointer-events:none;gap:1px}
.g-patchwork .pw-shape-cell{min-width:0;min-height:0;position:relative;background-color:var(--pw-tint);background-image:var(--pw-tex,none);background-size:cover;border-radius:2px;box-shadow:inset 0 0 0 1px #fff6}
.g-patchwork .pw-shape-cell:after{content:"";position:absolute;inset:12%;border:1px dashed #fff9;pointer-events:none}
.g-patchwork .pw-patch{--pw-shape-limit:84px}.g-patchwork .pw-mini{--pw-shape-limit:32px;display:grid;justify-items:center;gap:2px}
.g-patchwork .pw-cell.pw-filled{background-image:var(--pw-tex,none);background-size:cover}
.g-patchwork .pw-cell.pw-ghost,.g-patchwork .pw-cell.pw-bad{opacity:1;outline:0;background-color:#f1e6d3;background-image:none}.g-patchwork .pw-cell.pw-filled.pw-ghost,.g-patchwork .pw-cell.pw-filled.pw-bad{background-color:var(--pw-c);background-image:var(--pw-tex,none);background-size:cover}
.g-patchwork .pw-cell.pw-ghost:before,.g-patchwork .pw-cell.pw-bad:before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background-color:var(--pw-preview-color);background-image:var(--pw-preview-tex,none);background-size:cover;opacity:.78;box-shadow:inset 0 0 0 2px #18845e}
.g-patchwork .pw-cell.pw-bad:before{background-image:linear-gradient(#c72c3e88,#c72c3e88),var(--pw-preview-tex,none);box-shadow:inset 0 0 0 2px #b92736}
.g-patchwork .pw-drag{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;will-change:transform;opacity:.84;filter:drop-shadow(0 5px 7px #39261c66);transform-origin:0 0}
.g-patchwork .pw-drag .pw-shape{width:100%;height:100%;gap:1px}
.g-patchwork .pw-drag.pw-over{opacity:.35;filter:none}
.g-patchwork .pw-drag.pw-invalid{filter:drop-shadow(0 0 4px #b92736)}
@media(min-width:1000px){.g-patchwork .pw-patch{--pw-shape-limit:100px}}
@media(max-width:760px){.g-patchwork .pw-patch{--pw-shape-limit:44px}.g-patchwork .pw-mini{--pw-shape-limit:32px}}

.g-patchwork .pw-income-button{position:absolute;inset:14%;z-index:3;pointer-events:none;background:var(--pw-button-art,radial-gradient(circle,#397db4 40%,#194d80 65%,#75b9e7 72%,transparent 74%)) center/contain no-repeat;border-radius:50%}
/* Shared UI: quilt tiles, drag surfaces and timeline retain their original geometry. */
[data-ui-theme] .g-patchwork .pw-panel[data-ui-role]:not(#_):not(#_){padding:8px;border-width:7px;isolation:auto;min-width:0}
[data-ui-theme] .g-patchwork .pw-active[data-ui-role]{outline:2px solid #e5c17e;outline-offset:-3px}
[data-ui-theme] .g-patchwork .pw-stats > span[data-ui-role]:not(#_):not(#_){padding:2px 5px;border-width:4px;min-height:24px}
[data-ui-theme] .g-patchwork .pw-stats > span:not([data-ui-role]){color:#352c25}
[data-ui-theme] .g-patchwork .pw-small{color:var(--uik-light)}
[data-ui-theme] .g-patchwork .pw-step{color:#352c25}
[data-ui-theme] .g-patchwork .pw-head [data-avatar]{--pw-avatar-size:40px;display:grid;place-items:center;box-sizing:border-box;width:var(--pw-avatar-size);height:var(--pw-avatar-size);aspect-ratio:1;flex:0 0 var(--pw-avatar-size);padding:5px;border:1px solid var(--uik-edge);border-radius:50%;overflow:visible;position:relative}
[data-ui-theme] .g-patchwork .pw-head [data-avatar]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;aspect-ratio:1;border-radius:50%;overflow:hidden;background-position:center;background-size:cover;box-shadow:none;font-size:12px!important}
[data-ui-theme][data-ui-assets~="avatar-active"] .g-patchwork .pw-head [data-ui-role="avatar-active"],[data-ui-theme][data-ui-assets~="avatar-frame"] .g-patchwork .pw-head [data-ui-role="avatar-frame"]{border-color:transparent;box-shadow:none}
[data-ui-theme] .g-patchwork .pw-head [data-avatar]::after{pointer-events:none}
[data-ui-theme] .g-patchwork .pw-speech[data-ui-role]:not(#_):not(#_){color:#2a2016;background:#ead9b6;padding:4px 6px}
[data-ui-theme] .g-patchwork .pw-speech:empty{display:none}
[data-ui-theme] .g-patchwork .pw-btn[data-ui-role]:not(#_):not(#_){padding:4px 6px;min-height:44px;border-width:5px}
[data-ui-theme] .g-patchwork .pw-controls{background:transparent}
[data-ui-theme] .g-patchwork .pw-patch{background:#fff9ed;color:#352c25}
[data-ui-theme] .g-patchwork .pw-mini{background:#fff9ed;color:#352c25}
@media(max-width:760px){[data-ui-theme] .g-patchwork .pw-panel[data-ui-role]:not(#_):not(#_){padding:4px;border-width:5px}[data-ui-theme] .g-patchwork .pw-head [data-avatar]{--pw-avatar-size:34px;padding:4px}}
@media(min-width:1100px){[data-ui-theme] .g-patchwork{grid-template-columns:minmax(0,1.1fr) minmax(270px,.85fr) minmax(0,1.1fr);gap:9px}}
`;style.textContent+=MOBILE_PORTRAIT_CSS+QUILT_CSS+QUILT_FIX_CSS;root.append(style);root.insertAdjacentHTML('beforeend','<div data-ui-role="panel-standard" class="pw-panel pw-status" data-pw="status"></div><section data-ui-role="panel-player" class="pw-panel pw-me" data-pw="me"></section><section data-ui-role="panel-standard" class="pw-panel pw-market"><h3>시간 트랙</h3><div class="pw-track" data-pw="track"></div><div class="pw-small">● 청록: 내 말 · ● 갈색: 상대 · 초록: 수입 · 갈색: 가죽</div><h3 style="margin-top:8px">구매 가능 조각</h3><div class="pw-patches" data-pw="patches"></div><div class="pw-hint" data-pw="hint"></div><div class="pw-controls"><button data-ui-role="button-secondary" class="pw-btn" data-act="rotate">↻ 회전</button><button data-ui-role="button-secondary" class="pw-btn" data-act="flip">⇄ 반전</button><button data-ui-role="button-primary" class="pw-btn pw-primary" data-act="confirm">배치 확정</button></div><button data-ui-role="button-secondary" class="pw-btn pw-pass" data-act="pass">전진</button><details data-pw="details"><summary>전체 시장</summary><div class="pw-all" data-pw="all"></div></details></section><section data-ui-role="panel-player" class="pw-panel pw-other" data-pw="other"></section><section data-ui-role="panel-log" class="pw-panel pw-log"><h3>게임 기록</h3><div class="pw-logs" data-pw="logs"></div><details><summary>규칙 요약</summary><p>시간이 뒤인 사람이 행동하며 같은 위치라면 방금 이동한 사람이 다시 행동한다. 조각 3개 중 구매하거나 상대보다 한 칸 앞까지 전진해 단추를 받는다. 수입 칸을 지나면 생산량만큼 단추를 받고, 가죽은 즉시 배치한다. 처음 7×7 완성은 +7점. 마지막에는 단추 − 빈칸×2 + 보너스로 계산한다.</p></details></section>');
// Presentation only: on portrait, records/rules open in an accessible native dialog.
const recordPanel=root.querySelector('.pw-log'),marketPanel=root.querySelector('.pw-market');const timeline=document.createElement('section');timeline.className='pw-timeline';for(const n of [marketPanel.querySelector('h3'),marketPanel.querySelector('.pw-track'),marketPanel.querySelector('.pw-small')])timeline.append(n);root.insertBefore(timeline,marketPanel);
const recordButton=document.createElement('button');recordButton.type='button';recordButton.className='pw-btn pw-log-toggle';recordButton.textContent='기록·규칙';recordButton.setAttribute('aria-haspopup','dialog');recordButton.setAttribute('aria-expanded','false');marketPanel.append(recordButton);
const recordDialog=document.createElement('dialog');recordDialog.className='pw-log-dialog';recordDialog.setAttribute('aria-label','게임 기록 및 규칙');
const recordClose=document.createElement('button');recordClose.type='button';recordClose.className='pw-btn pw-log-close';recordClose.textContent='닫기';recordDialog.append(recordClose);root.append(recordDialog);
recordButton.addEventListener('click',()=>{if(recordDialog.open)return;recordDialog.prepend(recordPanel);recordButton.setAttribute('aria-expanded','true');recordDialog.showModal();recordClose.focus()});
recordClose.addEventListener('click',()=>recordDialog.close());
recordDialog.addEventListener('close',()=>{root.insertBefore(recordPanel,recordDialog);recordButton.setAttribute('aria-expanded','false');if(recordButton.getClientRects().length)recordButton.focus()});
const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[];let waiting=false,lost=!!(guest&&net.lost),lastRev=-1,endRes=null;const remote=seat=>host&&net.isRemote(seat);
for(const n of root.querySelectorAll('.pw-panel,.pw-btn'))n.removeAttribute('data-ui-role');const controls=root.querySelector('.pw-controls');let s=guest?net.view:(ctx.resumeState||newGame({players:ctx.players,rng:ctx.rng})),me=guest?net.seat:(ctx.players.find(p=>p.human)?.seat??0),sel=null,ori=0,pos=null,dead=false,finished=false,timer=null,line='',expanded=false;const $=x=>root.querySelector('[data-pw="'+x+'"]'),btn=x=>root.querySelector('[data-act="'+x+'"]'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),name=i=>ctx.players[i]?.name||`${i+1}P`,human=()=>!!s&&!dead&&!finished&&!waiting&&!lost&&s.turn===me&&!s.done;
const art=(g,i=0)=>ctx.artAt?.(g)?.[i]||ctx.art?.(g)?.[i],safeArt=u=>typeof u==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';
// Store each texture once on the root rather than repeating large data URLs in every cell.
const textureKey=id=>id===33?'--pw-leather':'--pw-fabric-'+(id%12);
for(let i=0;i<12;i++){const u=safeArt(art('fabric',i));if(u)root.style.setProperty('--pw-fabric-'+i,'url("'+u+'")')}
const leatherArt=safeArt(art('leather'));if(leatherArt)root.style.setProperty('--pw-leather','url("'+leatherArt+'")');
const buttonArt=safeArt(art('button'));if(buttonArt)root.style.setProperty('--pw-button-art','url("'+buttonArt+'")');
const marksFor=(cells,n)=>new Set(Array.from({length:n},(_,j)=>cells[Math.floor((j+.5)*cells.length/n)]));
const boardIncome=p=>{const out=new Set();for(const t of tiles){if(!t.income)continue;const cells=p.grid.flatMap((id,k)=>id===t.id?[k]:[]);if(cells.length===t.area)for(const k of marksFor(cells,t.income))out.add(k);}return out};
const textureVar=id=>'var('+textureKey(id)+',none)';
for(const [group,key] of [['quilt','quilt'],['wood','wood'],['stitch','stitch']]){const u=safeArt(art(group));if(u){root.style.setProperty('--pw-'+key+(key==='stitch'?'-art':''),'url("'+u+'")');root.classList.add('pw-has-'+group)}}if(!safeArt(art('wood'))){const bg=safeArt(art('bg'));if(bg)root.style.setProperty('--pw-wood','url("'+bg+'")')}
const fx=ctx.fx?.scope?.(root);function effect(scene,opts={}){try{Promise.resolve(fx?.play?.(scene,opts)).catch(()=>{})}catch{}}
const stitches=(x,y,has)=>[['top',0,-1],['right',1,0],['bottom',0,1],['left',-1,0]].filter(([,dx,dy])=>!has(x+dx,y+dy)).map(([side])=>`<i class="pw-stitch pw-stitch-${side}"></i>`).join('');
function icon(t,o=0){const v=t.variants[o],marks=marksFor(v.cells,t.income);return `<span class="pw-shape" style="--pw-w:${v.w};--pw-h:${v.h};--pw-shape-width:calc(var(--pw-shape-limit,84px) * ${v.w/v.h});--pw-tint:${color(t.id)};--pw-tex:${textureVar(t.id)}" aria-hidden="true">${v.cells.map((cell)=>{const [x,y]=cell;return `<span class="pw-shape-cell" style="grid-column:${x+1};grid-row:${y+1}">${stitches(x,y,(a,b)=>v.cells.some(([cx,cy])=>cx===a&&cy===b))}${marks.has(cell)?'<i class="pw-income-button"></i>':''}</span>`}).join('')}</span>`}
function valid(){if(!human()||sel===null||!pos)return false;const p=s.players[me],t=tiles[sel];if(!t||!t.variants[ori])return false;if(s.pending?sel!==33:sel===33||!s.market.slice(0,3).includes(sel)||p.cash<t.cost)return false;return t.placements.some(q=>q.o===ori&&q.x===pos.x&&q.y===pos.y&&!(q.mask&board(p)))}
function drawBoard(i,el){let p=s.players[i],marks=boardIncome(p);el.classList.toggle('pw-active',s.turn===i&&!s.done);el.classList.toggle('pw-expanded',i!==me&&expanded);
el.innerHTML=`<div class="pw-head"><span data-ui-role="${s.turn===i&&!s.done?'avatar-active':'avatar-frame'}" data-avatar="${i}"></span><b>${esc(name(i))}</b>${i!==me?'<button data-ui-role="button-secondary" class="pw-btn" data-act="expand" aria-label="상대 보드 확대">확대/축소</button>':''}</div><div class="pw-stats"><span data-pw-counter="resource">단추 <span data-ba-major="resource" data-ba-value="${p.cash}">${p.cash}</span></span><span>수입 +<span data-ba-major="resource" data-ba-value="${p.income}">${p.income}</span></span><span>시간 ${p.time}/53</span><span>빈칸 ${81-p.area}</span><span data-pw-counter="score">점수 <span data-ba-major="score-total" data-ba-value="${score(s,i)}">${score(s,i)}</span></span></div><div class="pw-board">${p.grid.map((id,k)=>`<button class="pw-cell ${id>=0?'pw-filled':''}" style="--pw-c:${color(Math.max(0,id))};--pw-tex:${id>=0?textureVar(id):'none'}" data-cell="${k}" data-seat="${i}" aria-label="${k%9+1}열 ${Math.floor(k/9)+1}행" ${i!==me?'tabindex="-1"':''}>${id>=0?stitches(k%9,Math.floor(k/9),(x,y)=>x>=0&&x<9&&y>=0&&y<9&&p.grid[y*9+x]===id):''}${marks.has(k)?'<i class="pw-income-button"></i>':''}</button>`).join('')}</div>${i!==me?`<div data-ui-role="bubble-speech" class="pw-speech">${esc(line)}</div>`:''}`;
ctx.numberMotion?.paintSlots?.(el);try{let av=ctx.avatar?.(i,ctx.ui?.theme?'css':34);if(av?.nodeType)el.querySelector('[data-avatar]').append(av)}catch{}
if(i===me)el.append(controls);}
function paintPreview(){const el=$('me').querySelector('.pw-board');if(!el)return;const yes=valid(),active=human()&&sel!==null&&pos;
const ghost=new Set(),previewMarks=new Set();if(active){el.style.setProperty('--pw-preview-color',color(sel));el.style.setProperty('--pw-preview-tex',textureVar(sel));const v=tiles[sel].variants[ori],marks=marksFor(v.cells,tiles[sel].income);for(const cell of v.cells){const [x,y]=cell;const X=pos.x+x,Y=pos.y+y;if(X>=0&&X<9&&Y>=0&&Y<9){ghost.add(Y*9+X);if(marks.has(cell))previewMarks.add(Y*9+X)}}}
el.querySelectorAll('.pw-cell').forEach(cell=>{const has=ghost.has(+cell.dataset.cell);cell.classList.toggle('pw-ghost',has&&yes);cell.classList.toggle('pw-bad',has&&!yes);cell.querySelector('.pw-preview-button')?.remove();if(yes&&previewMarks.has(+cell.dataset.cell))cell.insertAdjacentHTML('beforeend','<i class="pw-income-button pw-preview-button"></i>')});
btn('confirm').disabled=!yes;
$('hint').textContent=lost?'연결이 끊겼어. 나가기를 눌러 줘.':waiting?'방장 확인 대기 중…':s.done?'게임 종료':!human()?'상대 행동 중':s.pending?(pos?(yes?'가죽 배치 가능':'빈칸에 놓아 줘.'):'가죽 조각을 끌거나 빈칸을 선택해.'):sel===null?'조각을 끌어 놓거나 선택 후 배치해.':pos?(yes?'배치 가능 · 확정':'겹치거나 보드 밖이야.'):'보드에 놓을 위치를 선택해.';
}
let standingTurn=null;function render(){if(dead||!s)return;const turn=s.done?null:s.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}if(human()&&s.pending&&sel!==33){sel=33;ori=0;pos=null}let p=s.players[s.turn];$('status').innerHTML=`<span>${s.done?'게임 종료':esc(name(s.turn))+' 차례'}${host&&remote(s.turn)?' · 손님 대기':''}${host&&net.isLost?.(1-me)?' · 연결 종료 / AI 인계':''}${guest&&waiting?' · 전송 중':''}${guest&&lost?' · 연결 종료':''}${s.pending?' · 가죽 '+s.pending+'개':''}</span><span>${s.bonus<0?'7×7 보너스 미획득':esc(name(s.bonus))+' +7'}</span>`;drawBoard(me,$('me'));drawBoard(1-me,$('other'));
$('track').innerHTML=Array.from({length:54},(_,k)=>`<div class="pw-step ${PAY.includes(k)?'pw-pay':''} ${s.leather.includes(k)?'pw-leather':''}">${k}${s.players.map((a,i)=>a.time===k?`<i class="pw-marker pw-${i===me?0:1}"></i>`:'').join('')}</div>`).join('');
$('patches').innerHTML=(human()&&s.pending)?`<button class="pw-btn pw-patch pw-selected" data-pick="33">${icon(tiles[33])}<small>가죽 ${s.pending}개</small><small>즉시 배치</small></button>`:s.market.slice(0,3).map(id=>{let t=tiles[id],ok=human()&&!s.pending&&p.cash>=t.cost&&t.placements.some(q=>!(q.mask&board(p)));return `<button class="pw-btn pw-patch ${sel===id?'pw-selected':''}" data-pick="${id}" ${ok?'':'disabled'}>${icon(t,sel===id?ori:0)}<small>단추 ${t.cost} · 시간 ${t.time}</small><small>수입 +${t.income}</small></button>`}).join('');
paintPreview();
btn('rotate').disabled=btn('flip').disabled=!human()||sel===null||sel===33;btn('confirm').disabled=!human()||!valid();btn('pass').disabled=!human()||!!s.pending;btn('pass').textContent=`전진 · 단추 +${Math.max(0,Math.min(53,s.players[1-s.turn].time+1)-p.time)}`;
$('details').querySelector('summary').textContent=`전체 시장 (${s.market.length}개 · 순서대로)`;if($('details').open)$('all').innerHTML=s.market.map((id,j)=>`<div class="pw-mini">${j+1}. ${icon(tiles[id])}${tiles[id].cost}/${tiles[id].time}/+${tiles[id].income}</div>`).join('');
$('logs').innerHTML=s.logs.slice(-12).reverse().map(l=>`<div>${esc(l)}</div>`).join('')}
function save(){if(!net&&!s.done)ctx.autosave?.(copy(s))}
function resetSelection(){sel=null;ori=0;pos=null;}
function finishGame(r){if(dead||finished||!r)return;finished=true;ctx.standingAvatars?.finish(r);if(!net)ctx.clearAutosave?.();effect(r.ranking.find(x=>x.seat===me)?.rank===1?'win':'lose');if(host)net.end(r);ctx.finish?.(r);}
function presentPatch(seat,oldGrid,oldCash,oldBonus){
 const p=s.players[seat],board=seat===me?$('me'):$('other'),cells=p.grid.flatMap((id,i)=>id>=0&&oldGrid[i]<0?[board.querySelector('[data-cell="'+i+'"]')]:[]).filter(Boolean);
 if(cells.length){effect('cardAction',{el:cells[0],kind:'stitch',power:1});for(const el of cells.slice(1))void effect('cardAction',{el,kind:'stitch',sound:false,power:1});}
 const delta=p.cash-oldCash,anchor=board.querySelector('[data-pw-counter="resource"] [data-ba-major="resource"]');
 if(delta&&anchor){ctx.numberMotion?.popup?.(anchor,delta,{art:true,size:25});effect('cardAction',{el:anchor,kind:delta>0?'absorb':'consume',power:1});}
 if(oldBonus!==s.bonus&&s.bonus===seat)effect('cardAction',{el:board.querySelector('[data-ba-major="score-total"]'),kind:'seal',text:'7 × 7 완성',power:2});
}
function act(a,ai=false,fromRemote=false){
  if(dead||finished||!s)return false;
  if(guest){
    if(!human()||!remoteMoveOK(s,me,a))return false;
    waiting=true;resetSelection();render();
    if(!net.move(a)){waiting=false;render();$('hint').textContent='행동을 보내지 못했어.';return false;}
    return true;
  }
  const seat=s.turn;
  if(fromRemote?(!remote(seat)||!remoteMoveOK(s,seat,a)):ai?(seat===me||remote(seat)):!human())return false;
  const oldBonus=s.bonus,oldCash=s.players[seat].cash,oldGrid=s.players[seat].grid.slice();
  if(!applyMove(s,a))return false;
  if(ai&&!ctx.players[seat]?.remote&&(s.bonus!==oldBonus&&s.bonus===seat||a.kind==='pass'&&s.players[seat].cash-oldCash>=5)){
    const l=ctx.say?.(seat,'good');if(typeof l==='string'){line=l;if(host)net.note('say',{seat,t:l});}
  }
  resetSelection();
  save();if(host){net.publish(s);net.note('action',{seat,kind:a.kind,bonus:s.bonus!==oldBonus});}
  render();presentPatch(seat,oldGrid,oldCash,oldBonus);schedule();return true;
}
function schedule(){
  clearTimeout(timer);timer=null;if(dead||finished||!s)return;
  if(guest){if(endRes)finishGame(endRes);return}
  if(s.done){finishGame(result(s));return}
  if(human()||remote(s.turn))return;
  const seat=s.turn;timer=setTimeout(()=>{timer=null;if(dead||finished||s.done||s.turn!==seat||remote(seat))return;const p=ctx.players[seat];const ch=mod.botChoose(s,p.traits||{},ctx.rng,{seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats});if(!act(ch.move,true))$('hint').textContent='AI 합법 수 오류';},ctx.delay?.(330)??330);
}
// Stable root capture: never replace the market or board DOM during a drag.
const patchBox=$('patches');
function boardMetric(){const el=$('me').querySelector('.pw-board'),cells=el?.querySelectorAll('.pw-cell');if(!cells||cells.length!==81)return null;const a=cells[0].getBoundingClientRect(),b=cells[1].getBoundingClientRect(),d=cells[9].getBoundingClientRect();return {left:a.left,top:a.top,sx:b.left-a.left,sy:d.top-a.top};}
function validAt(t,a){if(!human()||!a||sel!==t.id)return false;const p=s.players[me],piece=tiles[t.id];if(s.pending?t.id!==33:t.id===33||!s.market.slice(0,3).includes(t.id)||p.cash<piece.cost)return false;return piece.placements.some(q=>q.o===ori&&q.x===a.x&&q.y===a.y&&!(q.mask&board(p)))}
function rotateDrag(key){if(sel===33||sel===null)return false;const t=tiles[sel],v=(key==='r'?rot:flip)(t.variants[ori].cells),next=t.variants.findIndex(q=>String(q.cells)===String(v));if(next<0)return false;ori=next;return true;}
const dragMaster=BoardDrag.mount(root,{
 selector:'[data-pick]',enabled:()=>!dead&&human(),revision:()=>s?[lastRev,s.turn,s.pending,s.players[me].time,s.players[me].cash,waiting,lost].join(':'):null,anchor:'center',touchLift:32,controlSelector:'[data-act="rotate"],[data-act="flip"]',
 source:n=>{const id=Number(n.dataset.pick);return s&&tiles[id]&&(s.pending?id===33:id!==33)?{id,label:'조각 '+id,oldSel:sel,oldOri:ori,oldPos:pos}:null},
 begin:t=>{if(sel!==t.id){sel=t.id;ori=0;}pos=null;patchBox.querySelectorAll('[data-pick]').forEach(b=>b.classList.toggle('pw-selected',+b.dataset.pick===sel));btn('rotate').disabled=btn('flip').disabled=sel===33;paintPreview();return true},
 ghost:t=>{const n=document.createElement('div');n.innerHTML=icon(tiles[t.id],ori);n.style.cssText='width:100%;height:100%';n.firstElementChild.style.cssText='width:100%;height:100%;display:block';return n},
 ghostSize:t=>{const v=tiles[t.id].variants[ori],g=boardMetric();return g?{width:v.w*g.sx,height:v.h*g.sy}:null},
 target:(p,t)=>{const g=boardMetric(),v=tiles[t.id].variants[ori];return g&&g.sx>0&&g.sy>0?snapAnchor(p.x,p.y,g.left,g.top,g.sx,g.sy,v.w,v.h):null},
 targets:t=>tiles[t.id].placements.filter(q=>q.o===ori&&validAt(t,q)),key:a=>a.x+','+a.y,
 validate:validAt,preview:(t,a)=>{pos=a;paintPreview()},transform:(t,key)=>rotateDrag(key),
 autoPan:(t,p,dt)=>{const y=p.y+32,margin=62,dy=y<margin?-(margin-y)*14:y>window.innerHeight-margin?(y-window.innerHeight+margin)*14:0;if(dy)window.scrollBy(0,dy*dt)},
 commit:(t,a)=>{if(!validAt(t,a))return false;pos={x:a.x,y:a.y};if(guest){paintPreview();return true}return act(t.id===33?{kind:'leather',...pos}:{kind:'buy',id:t.id,o:ori,...pos})},
 end:(t,res)=>{if(dead||res.ok)return;if(res.reason!=='stale'){sel=t.oldSel;ori=t.oldOri;pos=t.oldPos;render()}}
});
let dragRotateAt=-Infinity;
root.addEventListener('pointerdown',e=>{const a=e.target.closest('[data-act="rotate"],[data-act="flip"]');if(a&&dragMaster.dragging&&e.pointerType==='touch'){e.preventDefault();if(dragMaster.transform(a.dataset.act==='rotate'?'r':'f'))dragRotateAt=performance.now()}});
root.addEventListener('click',e=>{let el=e.target.closest('button');if(!el||el.disabled)return;let a=el.dataset.act;if((a==='rotate'||a==='flip')&&performance.now()-dragRotateAt<400)return;if(dragMaster.dragging){if(a==='rotate'||a==='flip')dragMaster.transform(a==='rotate'?'r':'f');return;}if(a==='expand'){expanded=!expanded;render();return}if(!human())return;if(el.dataset.pick!==undefined){const id=+el.dataset.pick;if(sel!==id){sel=id;ori=0;}pos=null;render();return}if(el.dataset.cell!==undefined&&+el.dataset.seat===me&&sel!==null){let k=+el.dataset.cell;pos={x:k%9,y:Math.floor(k/9)};render();return}if(a==='rotate'||a==='flip'){let t=tiles[sel],v=(a==='rotate'?rot:flip)(t.variants[ori].cells);ori=t.variants.findIndex(q=>String(q.cells)===String(v));render()}if(a==='confirm'&&valid())act(sel===33?{kind:'leather',...pos}:{kind:'buy',id:sel,o:ori,...pos});if(a==='pass')act({kind:'pass'})});
$('details').addEventListener('toggle',()=>{if($('details').open&&!dragMaster.dragging)render()});
function cancelInteraction(){dragMaster.cancel();resetSelection();}
function receiveView(v,rev){
  if(dead||finished||!v||!Number.isInteger(rev)||rev<=lastRev)return;
  const old=s,consecutive=lastRev>=0&&rev===lastRev+1;cancelInteraction();lastRev=rev;s=v;waiting=false;me=net.seat;render();if(consecutive&&old)for(let i=0;i<s.players.length;i++)presentPatch(i,old.players[i].grid,old.players[i].cash,old.bonus);schedule();
}
if(host){
  offs.push(net.onMove((seat,m)=>{if(dead||finished||!remote(seat)||!remoteMoveOK(s,seat,m))return false;return act(m,false,true)}));
  offs.push(net.on('lost',()=>{if(dead||finished)return;cancelInteraction();render();schedule()}));
  net.publish(s);
}
if(guest){
  offs.push(net.on('view',receiveView),net.on('reject',()=>{if(dead||finished)return;waiting=false;cancelInteraction();render();$('hint').textContent='행동이 거절됐어. 다시 선택해 줘.';}),
    net.on('note',(type,d)=>{if(dead||finished||!d)return;if(type==='say'&&d.seat!==me&&typeof d.t==='string'){line=d.t;const speech=$('other').querySelector('.pw-speech');if(speech)speech.textContent=line;}
      /* Confirmed state differences own presentation; action note retained for protocol compatibility. */}),
    net.on('end',r=>{endRes=r;finishGame(r)}),net.on('lost',()=>{if(dead||finished)return;lost=true;waiting=false;cancelInteraction();render();if(!s)$('status').textContent='연결이 끊겼어.';}));
  if(s)receiveView(s,net.rev);else $('status').textContent='방장 화면을 기다리는 중…';
}else{save();render();schedule();}
return {destroy(){dead=true;offs.forEach(off=>off());clearTimeout(timer);dragMaster.destroy();root.remove()}}}
const mod={meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,snapAnchor,viewFor,remoteMoveOK};return mod
}
const mod=makePatchwork(); export default mod;

// MOBILE UI RESET stage 6: native portrait only.
const MOBILE_PORTRAIT_CSS = `
.g-patchwork .pw-log-toggle{display:none}
.g-patchwork .pw-log-dialog{max-width:min(92vw,540px);width:100%;max-height:80dvh;overflow:auto;padding:10px;background:#fff9ed;color:#352c25;border:2px solid #907b64;border-radius:10px}
.g-patchwork .pw-log-dialog::backdrop{background:#0008}
.g-patchwork .pw-log-dialog .pw-log{display:block}
.g-patchwork .pw-log-dialog .pw-logs{max-height:40dvh}
.g-patchwork .pw-log-close{width:100%;margin-top:6px}
@media(max-width:700px) and (orientation:portrait){
.g-patchwork.g-patchwork{box-sizing:border-box;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));grid-template-columns:minmax(0,1fr);grid-template-areas:"status" "other" "market" "me" "log";grid-template-rows:auto auto auto minmax(min-content,1fr) auto;gap:4px;padding:4px}
.g-patchwork.g-patchwork .pw-panel{min-width:0;padding:4px!important}
.g-patchwork.g-patchwork .pw-status{padding-right:43px!important;min-height:34px;gap:3px}
.g-patchwork.g-patchwork .pw-other{position:relative;grid-template-columns:minmax(0,1fr) 58px;gap:3px;overflow:visible}
.g-patchwork.g-patchwork .pw-other .pw-board{width:58px}
.g-patchwork.g-patchwork .pw-other.pw-expanded .pw-board{width:100%;max-width:400px}
.g-patchwork.g-patchwork .pw-speech{position:absolute!important;inset:calc(100% - 3px) 3px auto!important;z-index:30!important;min-height:0!important;max-height:4.2em;overflow:hidden;pointer-events:none!important;background:#f2e1bf;color:#33281d;padding:4px!important;border-radius:6px;box-shadow:0 3px 8px #0006}
.g-patchwork.g-patchwork .pw-speech:empty{display:none!important}
.g-patchwork.g-patchwork .pw-me{position:relative;align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:3px}
.g-patchwork.g-patchwork .pw-me .pw-board{width:min(100%,calc(100vw - 24px),44dvh);max-width:none;aspect-ratio:1;margin:auto}
.g-patchwork.g-patchwork .pw-head{margin:0;gap:3px}
.g-patchwork.g-patchwork .pw-stats{margin:0;gap:3px}
.g-patchwork.g-patchwork .pw-stats>span{padding:2px 4px;font-size:11px}
.g-patchwork.g-patchwork .pw-market h3,.g-patchwork.g-patchwork .pw-log h3{font-size:12px;margin:3px 0!important}
.g-patchwork.g-patchwork .pw-track{gap:1px;margin:3px 0}
.g-patchwork.g-patchwork .pw-step{height:15px}
.g-patchwork.g-patchwork .pw-small{font-size:10px}
.g-patchwork.g-patchwork .pw-patches{gap:3px;margin:3px 0}
.g-patchwork.g-patchwork .pw-patch{min-height:70px;--pw-shape-limit:42px;padding:3px;gap:2px}
.g-patchwork.g-patchwork .pw-patch svg{height:42px}
.g-patchwork.g-patchwork .pw-controls{margin:3px 0 0;gap:3px}
.g-patchwork.g-patchwork .pw-controls button{min-height:44px;padding:3px}
.g-patchwork.g-patchwork .pw-logs{max-height:40px}
/* P1: fit the market and secondary information without reducing the quilt or pieces. */
.g-patchwork.g-patchwork{gap:3px;padding:3px}
.g-patchwork.g-patchwork .pw-market{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:2px 4px}
.g-patchwork.g-patchwork .pw-market>h3:first-child{grid-column:1;grid-row:1}
.g-patchwork.g-patchwork .pw-market>.pw-small{grid-column:2;grid-row:1;font-size:10px;line-height:1.15}
.g-patchwork.g-patchwork .pw-market>.pw-track{grid-column:1/-1;grid-row:2;margin:0}
.g-patchwork.g-patchwork .pw-market>h3:nth-of-type(2){grid-column:1/-1;grid-row:3;margin:0!important}
.g-patchwork.g-patchwork .pw-market>.pw-patches{grid-column:1/-1;grid-row:4;margin:0;gap:3px}
.g-patchwork.g-patchwork .pw-market>.pw-hint{grid-column:1/-1;grid-row:5;margin:0;line-height:1.2}
.g-patchwork.g-patchwork .pw-market>.pw-pass{grid-column:1;grid-row:6;margin:0}
.g-patchwork.g-patchwork .pw-market>details{grid-column:2;grid-row:6;min-width:0}
.g-patchwork.g-patchwork .pw-market>details[open]{grid-column:1/-1;grid-row:7}
.g-patchwork.g-patchwork .pw-market>details summary{min-height:44px;display:flex;align-items:center;padding:2px;font-size:11px}
.g-patchwork.g-patchwork .pw-market>details[open] .pw-all{max-height:32dvh;overflow:auto}
.g-patchwork.g-patchwork .pw-me{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);align-items:center;align-content:start;gap:3px}
.g-patchwork.g-patchwork .pw-me .pw-head{min-width:0;overflow-wrap:anywhere}
.g-patchwork.g-patchwork .pw-me .pw-stats{min-width:0;justify-content:flex-end;gap:2px}
.g-patchwork.g-patchwork .pw-me .pw-board,.g-patchwork.g-patchwork .pw-me .pw-controls{grid-column:1/-1}
.g-patchwork.g-patchwork .pw-log{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px}
.g-patchwork.g-patchwork .pw-log h3{margin:0!important}
.g-patchwork.g-patchwork .pw-log .pw-logs{max-height:27px;min-width:0}
.g-patchwork.g-patchwork .pw-log details summary{min-height:44px;display:flex;align-items:center;padding:2px;font-size:11px}
.g-patchwork.g-patchwork .pw-log details[open]{grid-column:1/-1}
/* Keep the entire quilt and three purchasable pieces visible at their existing size. */
.g-patchwork.g-patchwork{grid-template-areas:"status" "other" "market" "me";grid-template-rows:auto auto auto minmax(min-content,1fr)}
.g-patchwork.g-patchwork>.pw-log{display:none}
.g-patchwork.g-patchwork .pw-log-dialog .pw-log{display:block}
.g-patchwork.g-patchwork .pw-log-dialog .pw-logs{max-height:40dvh}
.g-patchwork.g-patchwork .pw-log-toggle{display:block;grid-column:5/7;grid-row:6;min-width:0;min-height:44px;padding:3px;font-size:11px}
.g-patchwork.g-patchwork .pw-market{grid-template-columns:repeat(6,minmax(0,1fr))}
.g-patchwork.g-patchwork .pw-market>h3:first-child{grid-column:1/3}
.g-patchwork.g-patchwork .pw-market>.pw-small{grid-column:3/7}
.g-patchwork.g-patchwork .pw-market>.pw-pass{grid-column:1/3;min-width:0;font-size:11px;padding:3px}
.g-patchwork.g-patchwork .pw-market>details{grid-column:3/5}
.g-patchwork.g-patchwork .pw-market>details[open]{grid-column:1/-1;grid-row:7}
.g-patchwork.g-patchwork .pw-market>details summary{line-height:1.15}
.g-patchwork.g-patchwork .pw-status{font-size:12px;min-height:30px}
.g-patchwork.g-patchwork .pw-me .pw-head [data-avatar]{--pw-avatar-size:28px}
.g-patchwork.g-patchwork .pw-me .pw-stats>span{white-space:nowrap;padding:1px 3px}
.g-patchwork.g-patchwork .pw-me .pw-stats>span[data-ui-role]{min-height:20px;border-width:2px}
.g-patchwork.g-patchwork .pw-me .pw-controls{margin:0}
.g-patchwork.g-patchwork .pw-market h3{margin:0!important}
.g-patchwork.g-patchwork .pw-market .pw-hint{min-height:0}
}
`;

const QUILT_CSS = "\n// Quilt presentation: assets are optional, existing saves remain compatible.\n.g-patchwork.g-patchwork{background-color:#b88855;background-image:var(--pw-wood,none);background-size:cover}\n.g-patchwork.g-patchwork .pw-board{border:0;gap:0;padding:5%;background:var(--pw-quilt,none) center/100% 100% no-repeat,#eadcc1;box-shadow:0 3px 8px #38231055}\n.g-patchwork.g-patchwork .pw-cell{background-color:transparent;outline:1px solid #8a6d4633;outline-offset:-1px}\n.g-patchwork.g-patchwork .pw-cell.pw-filled{background-color:var(--pw-c);box-shadow:none;outline:0}\n.g-patchwork .pw-cell.pw-filled:after,.g-patchwork .pw-shape-cell:after{display:none}\n.g-patchwork .pw-income-button{inset:25%}\n.g-patchwork .pw-stitch{position:absolute;pointer-events:none;z-index:2;background:var(--pw-stitch-art, repeating-linear-gradient(90deg,#f5e3b9 0 55%,transparent 55% 100%)) center/25% 100% repeat-x}\n.g-patchwork .pw-stitch-top,.g-patchwork .pw-stitch-bottom{left:5%;width:90%;height:7%}\n.g-patchwork .pw-stitch-top{top:5%}.g-patchwork .pw-stitch-bottom{bottom:5%}\n.g-patchwork .pw-stitch-left,.g-patchwork .pw-stitch-right{width:90%;height:7%;top:46.5%;transform:rotate(90deg)}\n.g-patchwork .pw-stitch-left{left:-40%}.g-patchwork .pw-stitch-right{right:-40%}\n.g-patchwork .pw-shape{gap:0}.g-patchwork .pw-shape-cell{border-radius:0;box-shadow:none}\n@media(max-width:900px) and (orientation:portrait){\n.g-patchwork.g-patchwork{grid-template-columns:minmax(0,1fr);grid-template-areas:\"status\" \"other\" \"timeline\" \"me\" \"market\";grid-template-rows:auto auto auto auto auto;gap:4px;align-content:start}\n.g-patchwork.g-patchwork .pw-other{display:grid;grid-template-columns:minmax(0,1fr) minmax(85px,28%);gap:4px;align-items:center}\n.g-patchwork.g-patchwork .pw-other .pw-board{width:100%;grid-column:2;grid-row:1/4;max-width:130px}\n.g-patchwork.g-patchwork .pw-other.pw-expanded .pw-board{grid-column:1/-1;grid-row:auto;max-width:400px}\n.g-patchwork.g-patchwork .pw-other .pw-head [data-avatar]{width:54px;height:54px;flex-basis:54px}\n.g-patchwork.g-patchwork .pw-other .pw-speech{position:static!important;grid-column:1;grid-row:3;max-height:2.6em;box-shadow:none;font-size:11px}\n.g-patchwork.g-patchwork .pw-me .pw-board{width:min(100%,48dvh);max-width:100%;aspect-ratio:1}\n.g-patchwork.g-patchwork .pw-timeline{grid-area:timeline;padding:3px 6px!important;background:#f1dfbd;color:#493524;border-radius:8px}\n.g-patchwork.g-patchwork .pw-timeline h3{display:none}\n.g-patchwork.g-patchwork .pw-timeline .pw-small{display:none}\n.g-patchwork.g-patchwork .pw-timeline .pw-track{margin:0}\n.g-patchwork.g-patchwork .pw-market{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}\n.g-patchwork.g-patchwork .pw-market>.pw-patches{grid-row:2}\n.g-patchwork.g-patchwork .pw-market>h3{grid-row:1!important;grid-column:1/-1!important}\n.g-patchwork.g-patchwork .pw-market>.pw-hint{grid-row:3}\n.g-patchwork.g-patchwork .pw-market>.pw-pass,.g-patchwork.g-patchwork .pw-market>details,.g-patchwork.g-patchwork .pw-log-toggle{grid-row:4}\n.g-patchwork.g-patchwork .pw-market>details[open]{grid-row:5}\n.g-patchwork.g-patchwork .pw-market .pw-patch{background:#f6e7cb;color:#392b20;border:1px solid #ad8b5e;border-radius:9px;min-height:76px}\n}\n@media(min-width:901px),(orientation:landscape){.g-patchwork .pw-timeline{grid-column:1/-1;grid-row:2}.g-patchwork.g-patchwork{grid-template-areas:\"status status status\" \"timeline timeline timeline\" \"me market other\" \"log log log\"}}\n";

const QUILT_FIX_CSS="\n.g-patchwork.g-patchwork{background:var(--pw-wood,#b88855) center/cover!important;color:#392b20!important}\n.g-patchwork.g-patchwork .pw-panel{background:#f4e5c9e8!important;background-image:none!important;border:1px solid #a88962!important;border-radius:9px!important;box-shadow:none!important;color:#392b20!important;padding:4px!important}\n.g-patchwork.g-patchwork .pw-panel:before,.g-patchwork.g-patchwork .pw-panel:after{display:none!important}\n.g-patchwork.g-patchwork .pw-board{box-sizing:border-box!important;background:var(--pw-quilt,#eadcc1) center/100% 100% no-repeat!important;padding:5.1%!important;border:0!important;gap:0!important;border-radius:8px!important}\n.g-patchwork.g-patchwork .pw-cell:not(.pw-filled):not(.pw-ghost):not(.pw-bad){background:transparent!important;border:0!important;box-shadow:none!important;outline:0!important}\n.g-patchwork.g-patchwork .pw-cell.pw-filled{border:0!important;box-shadow:none!important;border-radius:0!important}\n.g-patchwork.g-patchwork .pw-cell:after,.g-patchwork.g-patchwork .pw-shape-cell:after{display:none!important}\n.g-patchwork.g-patchwork .pw-btn,.g-patchwork.g-patchwork .pw-stats>span{background:#f9edd6!important;color:#392b20!important;border:1px solid #b89a72!important;box-shadow:none!important;border-radius:6px!important}\n.g-patchwork.g-patchwork .pw-btn:before,.g-patchwork.g-patchwork .pw-btn:after,.g-patchwork.g-patchwork .pw-stats>span:before,.g-patchwork.g-patchwork .pw-stats>span:after{display:none!important}\n.g-patchwork.g-patchwork .pw-primary{background:#e9c77e!important}\n.g-patchwork.g-patchwork .pw-selected{outline:2px solid #ad792f!important}\n@media(max-width:900px) and (orientation:portrait){\n.g-patchwork.g-patchwork{min-height:0!important;gap:3px!important;padding:3px!important;grid-template-rows:auto auto auto auto auto!important}\n.g-patchwork.g-patchwork .pw-other{grid-template-columns:minmax(0,1fr) 76px!important;gap:2px!important}\n.g-patchwork.g-patchwork .pw-other .pw-board{width:76px!important;padding:4px!important}\n.g-patchwork.g-patchwork .pw-other.pw-expanded .pw-board{width:min(100%,320px)!important;padding:5.1%!important}\n.g-patchwork.g-patchwork .pw-other .pw-head [data-avatar]{width:36px!important;height:36px!important;flex-basis:36px!important}\n.g-patchwork.g-patchwork .pw-head b{font-size:12px!important}\n.g-patchwork.g-patchwork .pw-head .pw-btn{min-height:25px!important;font-size:10px!important;padding:2px!important}\n.g-patchwork.g-patchwork .pw-stats>span{min-height:0!important;font-size:10px!important;padding:2px 3px!important}\n.g-patchwork.g-patchwork .pw-me .pw-board{width:min(100%,calc(100dvh - 330px))!important;min-width:min(100%,220px);max-width:100%!important;aspect-ratio:1!important;padding:0!important;border:0!important;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));grid-template-rows:repeat(9,minmax(0,1fr));box-sizing:content-box!important;background-size:111.36% 111.36%!important;outline:5px solid #dfc6a1}\n.g-patchwork.g-patchwork .pw-me .pw-controls button{min-height:30px!important;font-size:11px!important;padding:2px!important}\n.g-patchwork.g-patchwork .pw-market .pw-patch{min-height:60px!important;--pw-shape-limit:32px!important;padding:2px!important}\n.g-patchwork.g-patchwork .pw-market .pw-hint{font-size:10px!important}\n.g-patchwork.g-patchwork .pw-market>.pw-pass,.g-patchwork.g-patchwork .pw-market>details summary,.g-patchwork.g-patchwork .pw-log-toggle{min-height:30px!important}\n}\n";
