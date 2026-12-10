import * as E from './railroad-ink-engine.js';
import * as AI from './railroad-ink-ai.js';
import {BoardDrag} from '../src/board-drag.js';
import {BoardSpace} from '../core/board-space.js';
import {createNetwork} from '../core/network-engine.js';
import {createDicePresenter,resolveDiceFinish} from '../src/dice-presenter.js';
import {trays} from '../src/dice.js';
import {masterProfile,commonBackground} from '../core/theme-master.js';
import {createDialogueDisplay} from '../core/dialogue.js';
export const meta={id:'railroad-ink',name:'레일로드 잉크',version:'0.1.0',compatVersion:1,players:{min:1,max:6},minutes:30,autosave:{schema:1},net:{guests:1,multiGuests:3}};
const copy=s=>JSON.parse(JSON.stringify(s));
const rnd=rng=>()=>rng.next();
const styles=['balanced','connector','highway','cautious'];
const profiles={rapi:3,edel:1,yuno:1,yukiteru:3,scarlet:2,frieren:1,fern:3,stark:2,levi:1,eren:2,mikasa:3,erwin:1,shinchan:2,chiikawa:3,hachiware:0,usagi:2,yunseo:0,hitori:3,ryo:1,kita:0};
export function newGame({players,rng}){
 if(players.length<1||players.length>6)throw Error('players');
 const dice=E.roll(rnd(rng));
 return {players:players.map((p,i)=>({seat:i,human:!!p.human,characterId:p.characterId??null})),boards:players.map(()=>({...E.start(()=>0),dice:dice.slice()})),round:1,seat:0,serial:0,ready:players.map(()=>false),seatRev:players.map(()=>0),over:false};
}
export const currentSeat=s=>s.seat,isOver=s=>s.over;
export function movesFor(s,seat){
 if(s.over||s.ready[seat])return [];
 const b=s.boards[seat],out=[];
 for(let die=0;die<4;die++)if(!b.used[die])for(const p of E.candidates(b.board,b.dice[die]))out.push({type:'place',die,...p});
 for(const special of E.SPECIAL)if(E.availableSpecial(b,special))for(const p of E.candidates(b.board,special))out.push({type:'place',special,...p});
 if(E.canEnd(b))out.push({type:'end'});
 return out;
}
export const legalMoves=s=>movesFor(s,s.seat);
function undoBoard(b){
 let idx=-1,last=-1;
 for(let i=0;i<49;i++){const t=b.board[i];if(t?.round===b.round&&(t.order??-1)>last){last=t.order;idx=i;}}
 if(idx<0)return null;const board=b.board.slice(),used=b.used.slice(),t=board[idx];board[idx]=null;
 const specials=t.special?b.specials.filter(id=>id!==t.id):b.specials.slice();if(!t.special)used[t.die]=false;
 return {...b,board,used,specials};
}
export function validSeatMove(s,seat,m){
 if(!m||s.over||!Number.isInteger(seat)||!s.boards[seat]||s.ready[seat])return false;
 const b=s.boards[seat];
 return m.type==='place'?!!E.place(b,m):m.type==='end'?E.canEnd(b):m.type==='undo'?!!undoBoard(b):false;
}
export const remoteMoveOK=(s,seat,m)=>!!s&&m?.seq===s.seatRev[seat]&&validSeatMove(s,seat,m);
export function applySeatMove(s,seat,m,rng){
 if(!validSeatMove(s,seat,m))throw Error('illegal move');
 const b=s.boards[seat];
 if(m.type==='place'){const n=E.place(b,m);n.board[m.y*7+m.x].order=s.serial+1;s.boards[seat]=n;}
 else if(m.type==='undo')s.boards[seat]=undoBoard(b);
 else{
  s.ready[seat]=true;
  if(s.ready.every(Boolean)){
   if(s.round===7){s.over=true;s.boards=s.boards.map(a=>({...a,finished:true}));}
   else{const dice=E.roll(rnd(rng));s.round++;s.ready=s.ready.map(()=>false);s.boards=s.boards.map(a=>({...a,round:s.round,dice:dice.slice(),used:[false,false,false,false]}));s.seatRev=s.seatRev.map(v=>v+1);}
  }
 }
 s.seat=s.ready.findIndex(v=>!v);if(s.seat<0)s.seat=0;
 s.seatRev[seat]++;s.serial++;
}
export function applyMove(s,m,rng){return applySeatMove(s,s.seat,m,rng);}
export function viewFor(s,seat){return {...copy(s),players:s.players.map(p=>({seat:p.seat,characterId:p.characterId}))};}
export function botChoose(s,traits={},rng,context={}){
 if(s.players.length>1){const raw=traits.skill??5;if(raw>1)traits={...traits,skill:raw<=3?2:raw<=6?5:raw<=8?8:10};}
 const seat=context.seat??s.seat,p=s.players[seat],style=styles[profiles[p.characterId]??0];
 const m=AI.chooseMove(s.boards[seat],{style,rng:rnd(rng),traits,competitive:s.players.length>1});
 return {move:m?{type:'place',...m}:{type:'end'},reason:m?'route':'round'};
}
export function result(s){
 const rows=s.boards.map((b,seat)=>({seat,...E.score(b.board)})).sort(E.rank);
 return {ranking:rows.map((p,i)=>({seat:p.seat,score:p.total,rank:1+rows.slice(0,i).filter(q=>q.total>p.total||q.total===p.total&&q.errors<p.errors).length})),summary:'7라운드 노선 점수',detail:{scores:rows}};
}
const NS='http://www.w3.org/2000/svg',P=[[50,0],[100,50],[50,100],[0,50]];
const mk=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
const div=(tag,cls,parent,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;parent?.append(n);return n;};
// Route graphics use exact port coordinates; curves meet cell boundaries tangentially.
function drawRoute(parent,id,rotation=0,flip=false){
 const p=E.ports(id,rotation,flip),station=p.includes('H')&&p.includes('R')&&id!=='overpass';
 function line(d,rail){
  mk('path',{d,fill:'none',stroke:rail?'#414b50':'#8d795a','stroke-width':rail?15:20,'stroke-linejoin':'round'},parent);
  mk('path',{d,fill:'none',stroke:rail?'#f4ead2':'#c4b395','stroke-width':rail?8:15,'stroke-linejoin':'round'},parent);
  mk('path',{d,fill:'none',stroke:rail?'#414b50':'#fff9e7','stroke-width':rail?15:2,'stroke-dasharray':rail?'2 10':'7 7'},parent);
 }
 const active=[0,1,2,3].filter(i=>p[i]!=='-');
 for(const type of ['R','H']){
  const dirs=active.filter(i=>p[i]===type);
  if(dirs.length===2&&!station){
   const [a,b]=dirs,pa=P[a],pb=P[b];
   const d=(a+2)%4===b?'M'+pa.join(' ')+'L'+pb.join(' '):'M'+pa.join(' ')+'Q50 50 '+pb.join(' ');
   if(id==='overpass'&&type==='H')mk('path',{d,stroke:'#f2ead8','stroke-width':28,fill:'none'},parent);
   line(d,type==='R');
  }else for(const i of dirs)line('M'+P[i].join(' ')+'L50 50',type==='R');
 }
 if(station){mk('rect',{x:36,y:36,width:28,height:28,rx:3,fill:'#43575b',stroke:'#e2c383','stroke-width':3},parent);}
 if(active.length>=3&&!station&&id!=='overpass')mk('circle',{cx:50,cy:50,r:5,fill:'#8c795b'},parent);
}
function icon(parent,id,r=0,f=false){const s=mk('svg',{viewBox:'0 0 100 100','aria-hidden':'true'},parent);drawRoute(s,id,r,f);return s;}
const LABEL={hStraight:'직선 도로',hCurve:'곡선 도로',hT:'삼거리 도로',rStraight:'직선 철도',rCurve:'곡선 철도',rT:'삼거리 철도',overpass:'고가교',stationStraight:'직선역',stationCurve:'곡선역',specialH3:'도로 3방향 역',specialR3:'철도 3방향 역',specialH4:'도로 사거리',specialR4:'철도 사거리',specialCorner:'곡선 교차역',specialCross:'직선 교차역'};
const CSS=`
.g-railroad-ink{box-sizing:border-box;width:100%;height:var(--ri-height,100dvh);display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;padding:6px;background:#e6dec9;color:#283938;font-family:var(--fk,system-ui);position:relative;overflow:hidden;isolation:isolate}
.g-railroad-ink *{box-sizing:border-box}.g-railroad-ink button{font:inherit;color:inherit;background:#f9f3e5;border:1px solid #b6a78b;border-radius:7px;min-height:44px;cursor:pointer;touch-action:manipulation}.g-railroad-ink button:disabled{opacity:.43;cursor:default}
.g-railroad-ink .ri-head{display:grid;gap:4px;padding-right:44px}.g-railroad-ink .ri-hud{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700}.g-railroad-ink .ri-seats{display:grid;grid-template-columns:repeat(var(--ri-seats),minmax(0,1fr));gap:3px}.g-railroad-ink .ri-seat{min-width:0;padding:3px;display:grid;justify-items:center;gap:2px;font-size:11px;overflow:hidden}.g-railroad-ink .ri-seat span{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.g-railroad-ink .ri-seat[aria-pressed=true]{outline:2px solid #527f72;outline-offset:-2px}
.g-railroad-ink .ri-board{display:grid;place-items:center;min-width:0;min-height:0;position:relative}.g-railroad-ink .ri-board svg{display:block;width:100%;height:100%;max-width:100%;max-height:100%;touch-action:manipulation;overflow:visible}.g-railroad-ink .ri-cell{cursor:pointer}.g-railroad-ink .ri-cell:focus{outline:none;stroke:#eea23f;stroke-width:5}
.g-railroad-ink .ri-controls{display:grid;gap:5px;min-width:0}.g-railroad-ink .ri-row{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700}.g-railroad-ink .ri-tray,.g-railroad-ink .ri-specials{display:grid;gap:5px;grid-template-columns:repeat(4,minmax(0,1fr))}.g-railroad-ink .ri-specials{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.g-railroad-ink .ri-piece{padding:3px;position:relative;display:grid;place-items:center;min-width:0;touch-action:none;aspect-ratio:1.25;max-height:76px;background:linear-gradient(145deg,#fffdf6,#e8deca);box-shadow:0 2px 2px #6d5b3e33}.g-railroad-ink .ri-specials .ri-piece{max-height:58px;aspect-ratio:1}.g-railroad-ink .ri-piece svg{width:100%;height:100%;max-width:64px;max-height:64px}.g-railroad-ink .ri-piece[aria-pressed=true]{outline:3px solid #4b8a72;outline-offset:-3px;background:#ecf4db}.g-railroad-ink .ri-used:after{content:'✓';position:absolute;inset:0;display:grid;place-items:center;color:#326b53;font-size:27px;font-weight:bold}.g-railroad-ink .ri-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.g-railroad-ink .ri-end{background:#345b51;color:white;font-weight:700}.g-railroad-ink .ri-status{min-height:20px;font-size:12px;text-align:center}.g-railroad-ink .ri-score{font-family:var(--fd,inherit);font-weight:bold}.g-railroad-ink .ri-error{color:#a1473a}.g-railroad-ink .ri-roll{position:absolute;z-index:9;left:5%;right:5%;top:20%;background:#f4ead8;border:1px solid #9a8c70;border-radius:12px;padding:12px;box-shadow:0 10px 30px #0005;text-align:center}.g-railroad-ink .ri-roll[hidden]{display:none}.g-railroad-ink .ri-roll .ri-tray{margin-top:8px}
@media(min-width:850px), (orientation:landscape) and (max-height:600px){.g-railroad-ink{grid-template-columns:minmax(0,1fr) minmax(280px,32%);grid-template-rows:auto minmax(0,1fr);gap:10px}.g-railroad-ink .ri-head{grid-column:1/3}.g-railroad-ink .ri-board{grid-column:1;grid-row:2}.g-railroad-ink .ri-controls{grid-column:2;grid-row:2;align-content:center;gap:10px}.g-railroad-ink .ri-piece{max-height:86px}}
`;
// Presentation-only connectivity projection. Stations join both modes; overpasses retain separate lanes.
export function routeNetworks(board){
 const g=createNetwork(),ports=new Map(),exits=new Set(),connected=new Map(),dx=[0,1,0,-1],dy=[-1,0,1,0];
 function node(id){g.addNode({id});return id;}
 function port(id,n,type){g.addPort({id,node:n,resource:type});ports.set(id,type);}
 function link(a,b){g.connect({id:a+'>'+b,from:a,to:b,directed:false});}
 for(let i=0;i<49;i++){
  const t=board[i];if(!t)continue;
  const p=E.ports(t.id,t.rotation,t.flip);
  const common=t.id==='overpass'?null:node('tile:'+i);
  const lanes={};
  for(let d=0;d<4;d++){const type=p[d];if(type==='-')continue;const n=common??(lanes[type]??(lanes[type]=node('tile:'+i+':'+type)));port(i+':'+d,n,type);}
 }
 for(const [id,type] of ports){
  if(id.startsWith('exit:'))continue;
  const [i,d]=id.split(':').map(Number),x=i%7,y=Math.floor(i/7),nx=x+dx[d],ny=y+dy[d];
  if(nx>=0&&nx<7&&ny>=0&&ny<7){const other=(ny*7+nx)+':'+((d+2)%4);if(id<other&&ports.get(other)===type)link(id,other);}
  else if(E.exitAt(x,y,d)===type){const e='exit:'+id;node(e);port(e,e,type);link(id,e);exits.add(e);}
 }
 for(const group of g.components()){const list=group.filter(id=>exits.has(id));for(const id of list)connected.set(id.slice(5),list.length);}
 return {connected,groups:g.components().filter(a=>a.some(id=>exits.has(id))).length};
}
export function mount(container,ctx){
 const root=div('section','g-railroad-ink',container),style=div('style','',root);style.textContent=CSS+SHARED_CSS+PROFILE_CSS+ENGINE_CSS;root.setAttribute('data-ui-role','panel-screen');
 const head=div('header','ri-head',root),hud=div('div','ri-hud',head),roundLabel=div('span','',hud),sum=div('span','ri-score',hud),seats=div('div','ri-seats',head);head.setAttribute('data-ui-role','panel-standard');const miniDock=div('div','ri-mini-dock',head),mini=mk('svg',{viewBox:'-32 -32 764 764',role:'button',tabindex:0,'aria-label':'미니맵 위치 이동'},miniDock),miniWorld=mk('g',{'pointer-events':'none'},mini),miniView=mk('rect',{fill:'#fff','fill-opacity':.15,stroke:'#bd562f','stroke-width':12,'pointer-events':'none'},mini);miniDock.hidden=true;
 const board=div('div','ri-board',root),svg=mk('svg',{viewBox:'-32 -32 764 764',role:'group','aria-label':'7×7 노선 게임판'},board),world=mk('g',{},svg),previewLayer=mk('g',{'pointer-events':'none'},svg);const zooms=div('div','ri-zoom',head),speech=div('div','ri-speech',board);speech.hidden=true;speech.dataset.uiRole='bubble-speech';
 const controls=div('div','ri-controls',root),info=div('div','ri-row',controls),tray=div('div','ri-tray',controls),spInfo=div('div','ri-row',controls),specials=div('div','ri-specials',controls),actions=div('div','ri-actions',controls),status=div('div','ri-status',controls),end=div('button','ri-end',controls,'라운드 종료');
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',remote=i=>host&&net.isRemote(i),offs=[];
 const me=guest?net.seat:Math.max(0,ctx.players.findIndex(p=>p.human)),rng=ctx.rng,fx=ctx.fx?.scope?.(root);const bg=masterProfile(ctx.themeMaster,'background');if(bg){const finish=commonBackground(bg.id);if(finish){root.style.backgroundImage=finish.image;root.style.backgroundColor=finish.color;root.style.backgroundSize='cover';}}const trayFinish=trays[resolveDiceFinish(ctx).surface];if(trayFinish){tray.style.setProperty('--ri-tray-base',trayFinish.base);tray.style.setProperty('--ri-tray-rim',trayFinish.rim);tray.style.setProperty('--ri-tray-edge',trayFinish.edge);}controls.dataset.uiRole='panel-standard';sum.dataset.uiRole='counter-score';
 let s=guest?(net.view?.boards?copy(net.view):newGame({players:ctx.players,rng:{next:()=>0}})):ctx.resumeState?copy(ctx.resumeState):newGame({players:ctx.players,rng}),view=me,sel=null,rot=0,flip=false,timer=null,dead=false,finished=false,rev=0,drag=null,waiting=guest&&!net.view?.boards,lost=!!net?.lost,netRev=net?.rev??-1,rolling=false,lastRoll=0,endRes=null;
 const own=()=>!dead&&!s.over&&!s.ready[me]&&view===me&&!waiting&&!lost&&!rolling;const dragRev=()=>[s.round,s.seatRev[me],view].join(':');const pieces=new Map();let hover=null,speaker=null;const lines=[];const display=(ctx.dialogue?.createDisplay??createDialogueDisplay)({readMs:t=>ctx.readMs?.(t)??3500,onChange:(seat,line)=>{if(line){speaker=seat;speech.textContent=(ctx.players[seat]?.name??'상대')+' · '+line;speech.hidden=false;}else if(speaker===seat){speech.hidden=true;speaker=null;}}});
 const state=()=>s.boards[me];
 const selectedId=()=>sel?.special??(sel?.die!=null?state().dice[sel.die]:null);
 const usable=t=>own()&&(t.special?E.availableSpecial(state(),t.special):!state().used[t.die]);
 const same=(a,b)=>!!a&&!!b&&a.die===b.die&&a.special===b.special;
 const legalAt=(t,x,y)=>usable(t)&&E.legal(state().board,t.special??state().dice[t.die],x,y,rot,flip);
 const placement=BoardSpace.createPlacement({validate:p=>!!sel&&own()&&E.legal(state().board,selectedId(),p.anchor.x,p.anchor.y,p.rotation,p.flip),commit:p=>!!sel&&act({type:'place',...sel,x:p.anchor.x,y:p.anchor.y,rotation:p.rotation,flip:p.flip},me,false,placingDrag),onChange:p=>{if(p){rot=p.rotation;flip=p.flip;}}});let placingDrag=false;
 const save=()=>{if(guest)return;if(host)net.publish(s);else if(!s.over)ctx.autosave?.(copy(s))};
 const sound=(id,opts)=>{try{Promise.resolve(fx?.play?.(id,opts)).catch(()=>{})}catch{}};
 const camera=BoardSpace.createCamera({bounds:{x:-32,y:-32,width:764,height:764},viewportWidth:Math.max(1,board.clientWidth),viewportHeight:Math.max(1,board.clientHeight),maxZoom:3,padding:3});function cameraPaint(){const c=camera.snapshot(),w=c.viewportWidth/c.scale,h=c.viewportHeight/c.scale;svg.setAttribute('viewBox',[c.x-w/2,c.y-h/2,w,h].join(' '));const v=camera.visible(),show=c.zoom>1.05;if(miniDock.hidden===show)miniDock.hidden=!show;const x=Math.max(-32,v.x1),y=Math.max(-32,v.y1);for(const [k,a] of Object.entries({x,y,width:Math.max(0,Math.min(732,v.x2)-x),height:Math.max(0,Math.min(732,v.y2)-y)}))miniView.setAttribute(k,a);}function size(){const top=root.getBoundingClientRect().top,bottom=window.visualViewport?window.visualViewport.height+window.visualViewport.offsetTop:window.innerHeight;root.style.setProperty('--ri-height',Math.max(240,Math.floor(bottom-top-5))+'px');camera.resize(Math.max(1,board.clientWidth),Math.max(1,board.clientHeight));cameraPaint();}
 const vv=window.visualViewport;window.addEventListener('resize',size);vv?.addEventListener('resize',size);size();const ro=typeof ResizeObserver==='function'?new ResizeObserver(size):null;ro?.observe(board);const gestures=BoardSpace.bindGestures(svg,camera,{enabled:()=>!drag?.active,onChange:cameraPaint,onTap:p=>{if(!sel)return;const cell=BoardSpace.cellAt(camera.screenToWorld(p.x,p.y),{size:100});commit(sel,cell.x,cell.y);}});for(const [label,fn] of [['−',()=>camera.zoomAt(camera.snapshot().zoom/1.35)],['＋',()=>camera.zoomAt(camera.snapshot().zoom*1.35)],['전체',()=>camera.reset()]]){const b=div('button','',zooms,label);b.type='button';b.dataset.uiRole='button-secondary';b.onclick=()=>{fn();cameraPaint()};}
 function select(t){if(!usable(t))return;if(!same(t,sel)||!placement.preview()){sel=t;rot=0;flip=false;placement.select({id:t.special??'die:'+t.die,cells:[{x:0,y:0}],canFlip:true},{x:3,y:3});}render();}
 mini.addEventListener('pointerdown',e=>{if(drag?.active)return;const m=mini.getScreenCTM();if(!m)return;const p=mini.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());camera.focus(q.x,q.y);cameraPaint();});mini.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();camera.reset();cameraPaint();}});
 function paint(){
  world.replaceChildren();const b=s.boards[view],networks=routeNetworks(b.board);mk('rect',{x:-30,y:-30,width:760,height:760,rx:14,fill:'#afc7c7',stroke:'#8ba5a3','stroke-width':3},world);
  for(let i=0;i<49;i++){
   const x=i%7,y=Math.floor(i/7),t=b.board[i],g=mk('g',{transform:'translate('+x*100+' '+y*100+')'},world);
   const can=!t&&sel&&own()&&legalAt(sel,x,y);
   const cell=mk('rect',{class:'ri-cell',width:100,height:100,fill:t?'#f5ebd7':x>=2&&x<=4&&y>=2&&y<=4?'#dce6cc':'#f3efdf',stroke:'#a1b3ae','stroke-width':1.7,tabindex:can?0:-1,role:'button','aria-label':(y+1)+'행 '+(x+1)+'열'+(t?' '+LABEL[t.id]:''),'data-x':x,'data-y':y},g);
   if(can){mk('rect',{x:3,y:3,width:94,height:94,rx:7,fill:'#6db28a','fill-opacity':.22,stroke:'#4b9473','stroke-width':3,'stroke-dasharray':'9 5','pointer-events':'none'},g);}
   if(t){const route=mk('g',{'pointer-events':'none'},g);drawRoute(route,t.id,t.rotation,t.flip);const n=mk('text',{x:7,y:18,'font-size':16,fill:t.round===s.round?'#b35d3c':'#829087','font-weight':700,'pointer-events':'none'},g);n.textContent=t.round;}
   for(let d=0;d<4;d++){const e=E.exitAt(x,y,d);if(e==='-')continue;const [px,py]=P[d];const ex=px+(px-50)*.48,ey=py+(py-50)*.48;const q=mk('g',{'pointer-events':'none'},g);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:e==='H'?'#927145':'#40575b','stroke-width':17},q);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:'#f2e7cf','stroke-width':3,'stroke-dasharray':e==='H'?'5 4':'2 5'},q);mk('circle',{cx:ex,cy:ey,r:8,fill:(networks.connected.get(i+':'+d)??0)>1?'#39866b':networks.connected.has(i+':'+d)?'#c59a4e':'#ba684a',stroke:'#f0d9bb','stroke-width':2},q);}
   cell.onclick=e=>{if(e.detail===0&&sel)commit(sel,x,y)};cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(sel)commit(sel,x,y)}};
  }
  mk('rect',{x:200,y:200,width:300,height:300,fill:'none',stroke:'#b68c54','stroke-width':3,'pointer-events':'none'},world);
  mk('rect',{x:0,y:0,width:700,height:700,fill:'none',stroke:'#506c70','stroke-width':3,'pointer-events':'none'},world);miniWorld.replaceChildren(...[...world.children].map(n=>{const c=n.cloneNode(true);for(const x of c.querySelectorAll('[tabindex]')){x.removeAttribute('tabindex');x.removeAttribute('role');}return c;}));drawPreview();
 }
 function drawPreview(){previewLayer.replaceChildren();if(!hover||!sel||!own())return;const {x,y,ok}=hover,g=mk('g',{transform:'translate('+x*100+' '+y*100+')',opacity:.72},previewLayer);mk('rect',{x:3,y:3,width:94,height:94,rx:5,fill:ok?'#d8f0cd':'#f4c5bc',stroke:ok?'#278154':'#b84d40','stroke-width':4},g);drawRoute(g,selectedId(),rot,flip);}
 function piece(parent,t,id,disabled,used){
  const key=t.special??'die:'+t.die;let b=pieces.get(key);
  if(!b){b=div('button','ri-piece',parent);b.type='button';b.dataset.route=JSON.stringify(t);b.onclick=()=>{if(!drag?.dragging)select(t)};pieces.set(key,b);}
  const chosen=same(t,sel),signature=[id,chosen?rot:0,chosen?flip:false].join(':');
  if(b.dataset.face!==signature){b.replaceChildren();icon(b,id,chosen?rot:0,chosen?flip:false);b.dataset.face=signature;}
  b.classList.toggle('ri-used',!!used);b.disabled=disabled;b.setAttribute('aria-label',LABEL[id]);b.setAttribute('aria-pressed',String(chosen));
 }
 function bubble(seat,text){if(!text)return;if(speaker!==null&&speaker!==seat)display.remove(speaker);lines.unshift((ctx.players[seat]?.name??'상대')+' · '+text);if(lines.length>40)lines.pop();display.show(seat,text);}
 function botSpeech(seat,m,before,after){if(guest||seat===me||remote(seat))return;const key=m.type==='end'?'round.complete':m.type==='place'&&after.network>before.network?'network.join':m.type==='place'&&m.special?'special.place':null;if(!key)return;const text=ctx.dialogue?.say?.(seat,key,{eventId:'ri:'+s.serial,fallback:'good'});if(text){bubble(seat,text);if(host)net.note('say',{seat,t:text});}}
 function routeFx(x,y,seat,before,after,event){if(view!==seat)return;const b=s.boards[seat].board,t=b[y*7+x],el=world.querySelector('[data-x="'+x+'"][data-y="'+y+'"]');if(!el||!t)return;const ports=E.ports(t.id,t.rotation,t.flip),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let d=0;d<4;d++){const p=ports[d];if(p==='-')continue;const nx=x+dirs[d][0],ny=y+dirs[d][1],n=nx>=0&&ny>=0&&nx<7&&ny<7?b[ny*7+nx]:null,other=n?E.ports(n.id,n.rotation,n.flip)[(d+2)%4]:E.exitAt(x,y,d);if(p===other)sound('cardAction',{el,kind:p==='R'?'railFlow':'roadFlow',direction:(d-1)*Math.PI/2,sound:false,eventId:event+':'+d,power:1});}
 if(after.network>before.network)sound('cardAction',{el,kind:'seal',text:'노선 연결',power:2,eventId:event+':network'});
 else if(t.id.startsWith('special'))sound('cardAction',{el,kind:'territory',text:'특별 노선',power:1,eventId:event+':special'});
 }
 function scoreFx(before,after){const delta=after-before;if(delta)ctx.numberMotion?.popup?.(sum,delta,{art:true,size:delta>=4?34:24});}
 let standingKey=null;function render(){
  if(dead)return;const mood=s.over||s.ready[me]?0:2,key=s.round+':'+mood;if(key!==standingKey){standingKey=key;ctx.standingAvatars?.set(me,mood);}root.style.setProperty('--ri-seats',s.players.length);
  const b=s.boards[view],sc=E.score(b.board),my=state();
  roundLabel.textContent=(view===me?'내 보드':(ctx.players[view]?.name??'상대')+' 보드')+' · '+s.round+'/7';if(ctx.numberMotion?.bind)ctx.numberMotion.bind(sum,'ri-score-'+view,sc.total,{tier:'standard',suffix:'점',animate:false});else sum.textContent=sc.total+'점';sum.title='연결 '+sc.network+' · 도로 '+sc.highway+' · 철도 '+sc.railway+' · 중앙 '+sc.center+' · 오류 −'+sc.errors;
  seats.replaceChildren();for(const p of s.players){const btn=div('button','ri-seat',seats);btn.type='button';btn.setAttribute('aria-pressed',String(p.seat===view));btn.dataset.me=String(p.seat===me);const avBox=div('div','ri-avatar',btn),av=ctx.avatar?.(p.seat,22);if(av?.nodeType===1)avBox.append(av);else avBox.textContent=p.seat===me?'나':'AI';const name=p.seat===me?'나':ctx.players[p.seat]?.name??'상대 '+(p.seat+1);div('span','ri-name',btn,name);div('b','ri-progress',btn,s.over||s.ready[p.seat]?'완료':s.boards[p.seat].used.filter(Boolean).length+'/4');btn.title=name+' · '+(s.ready[p.seat]?'완료':'배치 중');btn.onclick=()=>{view=p.seat;sel=null;hover=null;placement.cancel();render()};}
  paint();info.textContent='공용 주사위 · '+my.used.filter(Boolean).length+'/4';spInfo.textContent='특별 노선 · '+my.specials.length+'/3 사용';
  my.dice.forEach((id,die)=>piece(tray,{die},id,!own()||my.used[die],my.used[die]));
  E.SPECIAL.forEach(special=>piece(specials,{special},special,!own()||!E.availableSpecial(my,special),my.specials.includes(special)));
  rotate.disabled=mirror.disabled=!own()||!sel;undo.disabled=!own()||!undoBoard(my);
  end.disabled=!own()||!E.canEnd(my);end.textContent=s.round===7?'게임 종료':'라운드 종료';
  status.textContent=view!==me?'상대 게임판 · 나를 눌러 돌아오기':lost?'연결 끊김':waiting?'동기화 중':rolling?'주사위 굴리는 중':s.ready[me]?'다른 플레이어 완료 대기':sel?LABEL[selectedId()]+' · 초록 칸에 배치':E.canEnd(my)?'배치 완료 · 특별 노선 또는 종료':'노선을 선택하고 게임판에 배치';
 }
 function commit(t,x,y,dragged=false){if(!same(t,sel)||!legalAt(t,x,y))return false;placement.move(x,y);placingDrag=dragged;try{return placement.confirm();}finally{placingDrag=false;}}
 function finish(){if(s.over&&!finished&&(!guest||endRes)){finished=true;const res=endRes??result(s);ctx.standingAvatars?.finish(res);sound(res.ranking.find(p=>p.seat===me)?.rank===1?'win':'lose',{el:board,text:'노선 완성!',eventId:'ri:finish'});ctx.finish?.(res);}}
 function act(m,seat=me,fromRemote=false,dragged=false){
  if(dead||!validSeatMove(s,seat,m))return false;
  if(guest){if(!own())return false;waiting=true;const sent=net.move({...m,seq:s.seatRev[me]});if(!sent)waiting=false;render();return !!sent;}
  const before=s.round,oldDetail=E.score(s.boards[seat].board),oldScore=oldDetail.total,from=m.type==='place'&&seat===me?fx?.rect?.(pieces.get(m.special??'die:'+m.die)):null;const flight=m.type==='place'&&seat===me?pieces.get(m.special??'die:'+m.die)?.firstElementChild?.cloneNode(true):null;applySeatMove(s,seat,m,rng);rev++;
  const newDetail=E.score(s.boards[seat].board);if(seat===me){sel=null;hover=null;}else botSpeech(seat,m,oldDetail,newDetail);
  if(s.round!==before){sel=null;hover=null;placement.cancel();}
  save();if(host&&s.over)net.end(result(s));render();if(m.type==='place'&&seat===view){const to=world.querySelector('[data-x="'+m.x+'"][data-y="'+m.y+'"]');sound('place',{to,...(!dragged&&from&&flight?{from,node:flight}:{}),power:1,eventId:'ri:'+s.serial});}if(m.type==='place'&&seat===view){routeFx(m.x,m.y,seat,oldDetail,newDetail,'ri:'+s.serial);scoreFx(oldScore,newDetail.total);}if(s.round!==before){sound('roundEnd',{text:'라운드 '+before+' 완료',eventId:'ri:round:'+before});showRoll();}
  if(s.over)finish();else schedule();return true;
 }
 function schedule(){if(dead||guest||s.over||timer)return;const bot=s.players.find(p=>p.seat!==me&&!s.ready[p.seat]&&!remote(p.seat));if(!bot)return;timer=setTimeout(()=>{timer=null;if(dead||s.over)return;const p=s.players.find(p=>p.seat!==me&&!s.ready[p.seat]&&!remote(p.seat));if(p)act(botChoose(s,ctx.players[p.seat]?.traits??{},rng,{seat:p.seat}).move,p.seat);else schedule();},ctx.delay?.(180)??180);}
 const button=(label,fn)=>{const b=div('button','',actions,label);b.dataset.uiRole='button-secondary';b.onclick=fn;return b;};
 function transform(k){if(!sel||!placement.preview())return false;if(k==='r')placement.rotate();else if(k==='f')placement.flip();else return false;try{fx?.sfx?.('ui.tap',{pitch:k==='r'?1.1:.9});}catch{}render();return true;}
 const rotate=button('↻ 회전',()=>{if(!drag?.active)transform('r');}),mirror=button('↔ 반전',()=>{if(!drag?.active)transform('f');}),undo=button('취소',()=>{if(own()&&undoBoard(state())){try{fx?.sfx?.('ui.back');}catch{}act({type:'undo'});}});
 rotate.dataset.transform='r';mirror.dataset.transform='f';for(const b of [rotate,mirror])b.addEventListener('pointerdown',e=>{if(drag?.active){e.preventDefault();drag.transform(b.dataset.transform)}});
 end.dataset.uiRole='button-primary';end.onclick=()=>{if(!own()||!E.canEnd(state()))return;sel=null;act({type:'end'});};
 function target(p){const m=svg.getScreenCTM();if(!m)return null;const q=svg.createSVGPoint();q.x=p.x;q.y=p.y;const a=q.matrixTransform(m.inverse());const {x,y}=BoardSpace.cellAt(a,{size:100});return x>=0&&x<7&&y>=0&&y<7?{x,y}:null;}
 drag=BoardDrag.mount(root,{selector:'[data-route]',controlSelector:'[data-transform]',enabled:own,revision:dragRev,anchor:'center',touchLift:0,source:n=>{const t=JSON.parse(n.dataset.route);return usable(t)?{...t,label:n.getAttribute('aria-label')}:null;},begin:t=>{select(t);return true;},ghost:t=>{const n=div('div','');const face=icon(n,t.special??state().dice[t.die],rot,flip);face.style.cssText='display:block;width:100%;height:100%';n.style.cssText='width:100%;height:100%;background:#f5ebd7;border-radius:4px';return n;},ghostSize:()=>{const m=svg.getScreenCTM(),z=m?Math.hypot(m.a,m.b)*100:44;return {width:z,height:z};},target,targets:()=>sel?E.candidates(state().board,selectedId()).filter(p=>E.ports(selectedId(),p.rotation,p.flip)===E.ports(selectedId(),rot,flip)):[],key:t=>t.x+','+t.y,validate:(t,a)=>legalAt(t,a.x,a.y),preview:(_t,a,v)=>{if(a&&sel)placement.move(a.x,a.y);hover=a?{...a,ok:v.ok}:null;drawPreview();},autoPan:(_t,p,dt)=>{if(camera.snapshot().zoom<=1.05)return;const r=board.getBoundingClientRect();if(!BoardDrag.inside(p,r))return;const v=BoardSpace.edgeVelocity({x:p.x-r.left,y:p.y-r.top},r.width,r.height,24,200);if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);cameraPaint();}},transform:(_t,k)=>transform(k),commit:(t,a,op)=>{if(!guest)return commit(t,a.x,a.y,true);const id=t.special??state().dice[t.die],r=rot,f=flip;return BoardDrag.confirmView(net,()=>commit(t,a.x,a.y,true),v=>{const tile=v.boards?.[me]?.board?.[a.y*7+a.x];return !!tile&&tile.id===id&&tile.rotation===r&&tile.flip===f;},op.signal);},...BoardDrag.recoveryOptions(net),keyboard:false});offs.push(BoardDrag.watchRecovery(net,drag));
 const logPanel=div('div','ri-log-panel',board);logPanel.hidden=true;const logButton=div('button','ri-log',zooms,'대사');logButton.type='button';logButton.dataset.uiRole='button-secondary';logButton.onclick=()=>{logPanel.hidden=!logPanel.hidden;if(logPanel.hidden)return;logPanel.replaceChildren();const close=div('button','',logPanel,'닫기');close.onclick=()=>{logPanel.hidden=true};if(!lines.length)div('p','',logPanel,'아직 대사가 없어.');else for(const line of lines)div('p','',logPanel,line);};
 const rollBox=div('div','ri-roll',root),rollTitle=div('b','',rollBox,'공용 주사위 굴림'),rollFallback=div('div','ri-tray',rollBox);rollBox.hidden=true;
 const presenter=createDicePresenter({ctx,fx,name:'노선 주사위',engine:'v4'});
 const glyph={hStraight:'─',hCurve:'└',hT:'┬',rStraight:'═',rCurve:'╚',rT:'╦',overpass:'╪',stationStraight:'━■═',stationCurve:'└■'};
 function showRoll(){if(dead||waiting||s.over||lastRoll===s.round)return;lastRoll=s.round;if(ctx.fast||fx?.on===false)return;rolling=true;rollBox.hidden=false;rollFallback.replaceChildren();state().dice.forEach(id=>{const p=div('div','ri-piece',rollFallback);icon(p,id);});render();const specs=state().dice.map((id,i)=>({id:i,type:'d6',labels:(i===3?[...E.MIXED,...E.MIXED]:E.NORMAL).map(k=>glyph[k]),result:glyph[id],style:'number',color:'#f5ebd8',ink:'#344341',material:'resin'}));const done=()=>{if(dead)return;rolling=false;rollBox.hidden=true;render();};if(!presenter.attach(rollFallback,specs,{key:'ri:'+s.round,animate:true,label:state().dice.map(id=>LABEL[id]).join(' · '),onSettled:done}))done();}
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&remoteMoveOK(s,seat,m)?act(m,seat,true):false),net.on('lost',()=>schedule()),net.on('restored',()=>{clearTimeout(timer);timer=null;schedule();}));}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<netRev||!v?.boards)return;netRev=r;const previous=s,old=s.round,oldSeatRev=s.seatRev[me];s=copy(v);waiting=false;lost=false;if(old!==s.round||oldSeatRev!==s.seatRev[me]){sel=null;hover=null;placement.cancel();}rev++;render();if(s.serial===previous.serial+1){const a=previous.boards[view].board,b=s.boards[view].board;const oldDetail=E.score(a),newDetail=E.score(b);for(let i=0;i<b.length;i++)if(b[i]&&!a[i])routeFx(i%7,Math.floor(i/7),view,oldDetail,newDetail,'ri:'+s.serial);if(b.some((t,i)=>t&&!a[i]))scoreFx(oldDetail.total,newDetail.total);}showRoll();finish();}),net.on('reject',()=>{waiting=false;sel=null;hover=null;placement.cancel();render();}),net.on('lost',()=>{lost=true;waiting=false;render();}),net.on('note',(kind,d)=>{if(kind==='say'&&d?.t)bubble(d.seat,d.t);}),net.on('end',r=>{endRes=r;finish();}));}
 render();save();showRoll();schedule();
 return {destroy(){dead=true;clearTimeout(timer);display.dispose();ro?.disconnect();gestures.destroy();offs.forEach(f=>f());presenter.destroy();drag?.destroy();fx?.cancel?.();window.removeEventListener('resize',size);vv?.removeEventListener('resize',size);root.remove();}};
}
const PROFILE_CSS=`.g-railroad-ink .ri-head{padding:3px!important;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto;gap:3px;min-width:0}.g-railroad-ink .ri-hud{padding-right:44px;min-height:24px;font-size:12px;gap:4px}.g-railroad-ink .ri-hud>span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g-railroad-ink .ri-seats{gap:3px;min-width:0;grid-template-columns:repeat(var(--ri-seats),minmax(0,1fr))}.g-railroad-ink .ri-seat{display:grid!important;grid-template-rows:24px 13px 12px!important;align-content:center;justify-items:center;gap:0!important;min-height:54px!important;height:54px!important;max-height:54px!important;padding:2px!important;background:#f9f2df!important;color:#263c40!important;border:1px solid #b6a78b!important;box-shadow:none!important;overflow:hidden}.g-railroad-ink .ri-seat .ri-avatar{display:grid;place-items:center;width:24px;height:24px;overflow:hidden}.g-railroad-ink .ri-seat .ri-avatar>*{max-width:24px!important;max-height:24px!important;margin:0!important}.g-railroad-ink .ri-seat .ri-name,.g-railroad-ink .ri-seat .ri-progress{display:block!important;color:#263c40!important;font-size:10px!important;line-height:12px!important;opacity:1!important;visibility:visible!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0!important}.g-railroad-ink .ri-seat[data-me=true]{border-color:#4b8a72!important}.g-railroad-ink .ri-seat[aria-pressed=true]{outline:2px solid #4b8a72;outline-offset:-2px}.g-railroad-ink .ri-head .ri-zoom{position:static!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;z-index:auto;grid-row:3;padding:0;min-width:0}.g-railroad-ink .ri-head .ri-zoom button{min-width:0!important;min-height:30px!important;height:30px!important;padding:1px 4px!important;font-size:11px!important;line-height:1.2!important}.g-railroad-ink .ri-head .ri-zoom button[data-ui-role]{color:#f8f5ea}.g-railroad-ink .ri-board{min-height:0;min-width:0}@media(min-width:850px),(orientation:landscape) and (max-height:600px){.g-railroad-ink .ri-head{grid-template-columns:minmax(120px,1fr) minmax(0,3fr) minmax(160px,1fr);grid-template-rows:auto;align-items:center}.g-railroad-ink .ri-hud{padding-right:0}.g-railroad-ink .ri-head .ri-zoom{grid-row:1;grid-column:3;padding-right:44px;grid-template-columns:repeat(4,minmax(25px,1fr))}}`;
const ENGINE_CSS=`.g-railroad-ink .ri-mini-dock{grid-row:4;display:flex;justify-content:flex-end;align-items:center;max-height:70px}.g-railroad-ink .ri-mini-dock[hidden]{display:none}.g-railroad-ink .ri-mini-dock svg{width:68px;height:68px;display:block;background:#f5edda;border:1px solid #9e997a;border-radius:4px;touch-action:none;cursor:pointer}.g-railroad-ink .ri-tray{padding:4px;background:var(--ri-tray-base,#425b50);border:2px solid var(--ri-tray-rim,#a38c64);border-radius:9px;box-shadow:inset 0 2px 6px var(--ri-tray-edge,#273e37)}.g-railroad-ink .ri-piece{background:linear-gradient(145deg,#fffdf6,#e8deca);color:#243b3e;border:1px solid #ac9b7b;box-shadow:0 2px 2px #0005}.g-railroad-ink .ri-piece:disabled{opacity:.5}.g-railroad-ink .ri-controls{padding:4px;min-width:0}.g-railroad-ink .ri-score{padding:2px 6px}.g-railroad-ink .ri-row,.g-railroad-ink .ri-status{color:inherit}@media(min-width:850px),(orientation:landscape) and (max-height:600px){.g-railroad-ink .ri-mini-dock{grid-column:3;grid-row:2}}`;
const SHARED_CSS='.g-railroad-ink .ri-board{overflow:hidden}.g-railroad-ink .ri-board svg{touch-action:none;overflow:hidden}.g-railroad-ink button.ri-piece{touch-action:none}.g-railroad-ink .ri-zoom{position:absolute;right:3px;top:3px;display:flex;gap:3px;z-index:2}.g-railroad-ink .ri-zoom button{min-width:40px;min-height:40px;font-size:12px;background:#f4eee5e8}.g-railroad-ink .ri-speech{position:absolute;bottom:8%;left:5%;right:5%;padding:8px;background:#f8f0ddeb;border:1px solid #7c8776;border-radius:8px;text-align:center;z-index:3;pointer-events:none}.g-railroad-ink .ri-speech[hidden]{display:none}.g-railroad-ink .ri-piece.ba-drag-source{opacity:.45}.g-railroad-ink .ri-log-panel{position:absolute;inset:6%;z-index:4;overflow:auto;padding:10px;background:#f8f0dd;border:1px solid #7c8776;border-radius:8px}.g-railroad-ink .ri-log-panel[hidden]{display:none}';
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
