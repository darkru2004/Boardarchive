import * as E from './railroad-ink-engine.js';
import * as AI from './railroad-ink-ai.js';
import {BoardDrag} from '../src/board-drag.js';
import {createDicePresenter} from '../src/dice-presenter.js';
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
 const seat=context.seat??s.seat,p=s.players[seat],style=styles[profiles[p.characterId]??0];
 const m=AI.chooseMove(s.boards[seat],{style,rng:rnd(rng)});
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
export function mount(container,ctx){
 const root=div('section','g-railroad-ink',container),style=div('style','',root);style.textContent=CSS;
 const head=div('header','ri-head',root),hud=div('div','ri-hud',head),seats=div('div','ri-seats',head);
 const board=div('div','ri-board',root),svg=mk('svg',{viewBox:'-32 -32 764 764',role:'group','aria-label':'7×7 노선 게임판'},board);
 const controls=div('div','ri-controls',root),info=div('div','ri-row',controls),tray=div('div','ri-tray',controls),spInfo=div('div','ri-row',controls),specials=div('div','ri-specials',controls),actions=div('div','ri-actions',controls),status=div('div','ri-status',controls),end=div('button','ri-end',controls,'라운드 종료');
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',remote=i=>host&&net.isRemote(i),offs=[];
 const me=guest?net.seat:Math.max(0,ctx.players.findIndex(p=>p.human)),rng=ctx.rng,fx=ctx.fx?.scope?.(root);
 let s=guest?(net.view?.boards?copy(net.view):newGame({players:ctx.players,rng:{next:()=>0}})):ctx.resumeState?copy(ctx.resumeState):newGame({players:ctx.players,rng}),view=me,sel=null,rot=0,flip=false,timer=null,dead=false,finished=false,rev=0,drag=null,waiting=guest&&!net.view?.boards,lost=!!net?.lost,netRev=net?.rev??-1,rolling=false,lastRoll=0,endRes=null;
 const own=()=>!dead&&!s.over&&!s.ready[me]&&view===me&&!waiting&&!lost&&!rolling;
 const state=()=>s.boards[me];
 const selectedId=()=>sel?.special??(sel?.die!=null?state().dice[sel.die]:null);
 const usable=t=>own()&&(t.special?E.availableSpecial(state(),t.special):!state().used[t.die]);
 const same=(a,b)=>!!a&&!!b&&a.die===b.die&&a.special===b.special;
 const legalAt=(t,x,y)=>usable(t)&&E.legal(state().board,t.special??state().dice[t.die],x,y,rot,flip);
 const save=()=>{if(guest)return;if(host)net.publish(s);else if(!s.over)ctx.autosave?.(copy(s))};
 const sound=(id,opts)=>{try{Promise.resolve(fx?.play?.(id,opts)).catch(()=>{})}catch{}};
 function size(){const top=root.getBoundingClientRect().top,bottom=window.visualViewport?window.visualViewport.height+window.visualViewport.offsetTop:window.innerHeight;root.style.setProperty('--ri-height',Math.max(240,Math.floor(bottom-top-5))+'px');}
 const vv=window.visualViewport;window.addEventListener('resize',size);vv?.addEventListener('resize',size);size();
 function select(t){if(!usable(t))return;if(!same(t,sel)){sel=t;rot=0;flip=false;}render();}
 function paint(){
  svg.replaceChildren();const b=s.boards[view];mk('rect',{x:-30,y:-30,width:760,height:760,rx:14,fill:'#afc7c7',stroke:'#8ba5a3','stroke-width':3},svg);
  for(let i=0;i<49;i++){
   const x=i%7,y=Math.floor(i/7),t=b.board[i],g=mk('g',{transform:'translate('+x*100+' '+y*100+')'},svg);
   const can=!t&&sel&&own()&&legalAt(sel,x,y);
   const cell=mk('rect',{class:'ri-cell',width:100,height:100,fill:t?'#f5ebd7':x>=2&&x<=4&&y>=2&&y<=4?'#dce6cc':'#f3efdf',stroke:'#a1b3ae','stroke-width':1.7,tabindex:can?0:-1,role:'button','aria-label':(y+1)+'행 '+(x+1)+'열'+(t?' '+LABEL[t.id]:''),'data-x':x,'data-y':y},g);
   if(can){mk('rect',{x:3,y:3,width:94,height:94,rx:7,fill:'#6db28a','fill-opacity':.22,stroke:'#4b9473','stroke-width':3,'stroke-dasharray':'9 5','pointer-events':'none'},g);}
   if(t){const route=mk('g',{'pointer-events':'none'},g);drawRoute(route,t.id,t.rotation,t.flip);const n=mk('text',{x:7,y:18,'font-size':16,fill:t.round===s.round?'#b35d3c':'#829087','font-weight':700,'pointer-events':'none'},g);n.textContent=t.round;}
   for(let d=0;d<4;d++){const e=E.exitAt(x,y,d);if(e==='-')continue;const [px,py]=P[d];const ex=px+(px-50)*.48,ey=py+(py-50)*.48;const q=mk('g',{'pointer-events':'none'},g);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:e==='H'?'#927145':'#40575b','stroke-width':17},q);mk('path',{d:'M'+px+' '+py+'L'+ex+' '+ey,stroke:'#f2e7cf','stroke-width':3,'stroke-dasharray':e==='H'?'5 4':'2 5'},q);mk('circle',{cx:ex,cy:ey,r:8,fill:'#ba684a',stroke:'#f0d9bb','stroke-width':2},q);}
   cell.onclick=()=>{if(sel)commit(sel,x,y)};cell.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(sel)commit(sel,x,y)}};
  }
  mk('rect',{x:200,y:200,width:300,height:300,fill:'none',stroke:'#b68c54','stroke-width':3,'pointer-events':'none'},svg);
  mk('rect',{x:0,y:0,width:700,height:700,fill:'none',stroke:'#506c70','stroke-width':3,'pointer-events':'none'},svg);
 }
 function piece(parent,t,id,disabled,used){
  const b=div('button','ri-piece'+(used?' ri-used':''),parent);b.type='button';b.disabled=disabled;b.dataset.route=JSON.stringify(t);b.setAttribute('aria-label',LABEL[id]);b.setAttribute('aria-pressed',String(same(t,sel)));icon(b,id,same(t,sel)?rot:0,same(t,sel)?flip:false);b.onclick=()=>{if(!drag?.dragging)select(t)};
 }
 function render(){
  if(dead)return;root.style.setProperty('--ri-seats',s.players.length);
  const b=s.boards[view],sc=E.score(b.board),my=state();
  hud.textContent='라운드 '+s.round+' / 7';const sum=div('span','ri-score',hud,'현재 '+sc.total+'점');sum.title='연결 '+sc.network+' · 도로 '+sc.highway+' · 철도 '+sc.railway+' · 중앙 '+sc.center+' · 오류 −'+sc.errors;
  seats.replaceChildren();for(const p of s.players){const btn=div('button','ri-seat',seats);btn.setAttribute('aria-pressed',String(p.seat===view));const av=ctx.avatar?.(p.seat,22);if(av?.nodeType===1)btn.append(av);div('span','',btn,p.seat===me?'나':ctx.players[p.seat]?.name??'상대 '+p.seat);div('b','',btn,s.over?'완료':s.ready[p.seat]?'완료':'배치 중');btn.onclick=()=>{view=p.seat;sel=null;render()};}
  paint();tray.replaceChildren();specials.replaceChildren();info.textContent='공용 주사위 · '+my.used.filter(Boolean).length+'/4';spInfo.textContent='특별 노선 · '+my.specials.length+'/3 사용';
  my.dice.forEach((id,die)=>piece(tray,{die},id,!own()||my.used[die],my.used[die]));
  E.SPECIAL.forEach(special=>piece(specials,{special},special,!own()||!E.availableSpecial(my,special),my.specials.includes(special)));
  rotate.disabled=mirror.disabled=!own()||!sel;undo.disabled=!own()||!undoBoard(my);
  end.disabled=!own()||!E.canEnd(my);end.textContent=s.round===7?'게임 종료':'라운드 종료';
  status.textContent=view!==me?'상대 게임판 · 나를 눌러 돌아오기':lost?'연결 끊김':waiting?'동기화 중':rolling?'주사위 굴리는 중':s.ready[me]?'다른 플레이어 완료 대기':sel?LABEL[selectedId()]+' · 초록 칸에 배치':E.canEnd(my)?'배치 완료 · 특별 노선 또는 종료':'노선을 선택하고 게임판에 배치';
 }
 function commit(t,x,y){if(!legalAt(t,x,y))return false;return act({type:'place',...t,x,y,rotation:rot,flip},me);}
 function finish(){if(s.over&&!finished&&(!guest||endRes)){finished=true;ctx.finish?.(endRes??result(s));}}
 function act(m,seat=me,fromRemote=false){
  if(dead||!validSeatMove(s,seat,m))return false;
  if(guest){if(!own())return false;waiting=true;const sent=net.move({...m,seq:s.seatRev[me]});if(!sent)waiting=false;render();return !!sent;}
  const before=s.round;applySeatMove(s,seat,m,rng);rev++;
  if(seat===me){sel=null;if(m.type==='place')sound('tile.place',{eventId:'ri:'+s.serial});}
  if(s.round!==before)sel=null;
  save();if(host&&s.over)net.end(result(s));render();if(s.round!==before)showRoll();
  if(s.over)finish();else schedule();return true;
 }
 function schedule(){if(dead||guest||s.over||timer)return;const bot=s.players.find(p=>p.seat!==me&&!s.ready[p.seat]&&!remote(p.seat));if(!bot)return;timer=setTimeout(()=>{timer=null;if(dead||s.over)return;const p=s.players.find(p=>p.seat!==me&&!s.ready[p.seat]&&!remote(p.seat));if(p)act(botChoose(s,ctx.players[p.seat]?.traits??{},rng,{seat:p.seat}).move,p.seat);else schedule();},ctx.delay?.(180)??180);}
 const button=(label,fn)=>{const b=div('button','',actions,label);b.onclick=fn;return b;};
 function transform(k){if(!sel)return false;if(k==='r')rot=(rot+1)%4;else if(k==='f'){flip=!flip;}else return false;render();return true;}
 const rotate=button('↻ 회전',()=>{if(!drag?.active)transform('r');}),mirror=button('↔ 반전',()=>{if(!drag?.active)transform('f');}),undo=button('취소',()=>{if(own()&&undoBoard(state()))act({type:'undo'});});
 rotate.dataset.transform='r';mirror.dataset.transform='f';for(const b of [rotate,mirror])b.addEventListener('pointerdown',e=>{if(drag?.active){e.preventDefault();drag.transform(b.dataset.transform)}});
 end.onclick=()=>{if(!own()||!E.canEnd(state()))return;sel=null;act({type:'end'});};
 function target(p){const m=svg.getScreenCTM();if(!m)return null;const q=svg.createSVGPoint();q.x=p.x;q.y=p.y;const a=q.matrixTransform(m.inverse());const x=Math.floor(a.x/100),y=Math.floor(a.y/100);return x>=0&&x<7&&y>=0&&y<7?{x,y}:null;}
 drag=BoardDrag.mount(root,{selector:'[data-route]',controlSelector:'[data-transform]',enabled:own,revision:()=>rev,source:n=>{const t=JSON.parse(n.dataset.route);return usable(t)?t:null;},begin:t=>{select(t);return true;},ghost:t=>{const n=div('div','');icon(n,t.special??state().dice[t.die],rot,flip);n.style.cssText='width:100%;height:100%;background:#f5ebd7;border-radius:4px';return n;},ghostSize:()=>{const m=svg.getScreenCTM(),z=m?Math.hypot(m.a,m.b)*100:44;return {width:z,height:z};},target,targets:()=>sel?E.candidates(state().board,selectedId()).filter(p=>E.ports(selectedId(),p.rotation,p.flip)===E.ports(selectedId(),rot,flip)):[],key:t=>t.x+','+t.y,validate:(t,a)=>legalAt(t,a.x,a.y),transform:(_t,k)=>transform(k),commit:(t,a)=>commit(t,a.x,a.y),keyboard:false});
 const rollBox=div('div','ri-roll',root),rollTitle=div('b','',rollBox,'공용 주사위 굴림'),rollFallback=div('div','ri-tray',rollBox);rollBox.hidden=true;
 const presenter=createDicePresenter({ctx,fx,name:'노선 주사위',engine:'v4'});
 const glyph={hStraight:'─',hCurve:'└',hT:'┬',rStraight:'═',rCurve:'╚',rT:'╦',overpass:'╪',stationStraight:'━■═',stationCurve:'└■'};
 function showRoll(){if(dead||waiting||s.over||lastRoll===s.round)return;lastRoll=s.round;if(ctx.fast||fx?.on===false)return;rolling=true;rollBox.hidden=false;rollFallback.replaceChildren();state().dice.forEach(id=>{const p=div('div','ri-piece',rollFallback);icon(p,id);});render();const specs=state().dice.map((id,i)=>({id:i,type:'d6',labels:(i===3?[...E.MIXED,...E.MIXED]:E.NORMAL).map(k=>glyph[k]),result:glyph[id],style:'number',color:'#f5ebd8',ink:'#344341',material:'resin'}));const done=()=>{if(dead)return;rolling=false;rollBox.hidden=true;render();};if(!presenter.attach(rollFallback,specs,{key:'ri:'+s.round,animate:true,label:state().dice.map(id=>LABEL[id]).join(' · '),onSettled:done}))done();}
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&remoteMoveOK(s,seat,m)?act(m,seat,true):false),net.on('lost',()=>schedule()),net.on('restored',()=>{clearTimeout(timer);timer=null;schedule();}));}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<netRev||!v?.boards)return;netRev=r;const old=s.round,oldSeatRev=s.seatRev[me];s=copy(v);waiting=false;lost=false;if(old!==s.round||oldSeatRev!==s.seatRev[me])sel=null;rev++;render();showRoll();finish();}),net.on('reject',()=>{waiting=false;render();}),net.on('lost',()=>{lost=true;waiting=false;render();}),net.on('end',r=>{endRes=r;finish();}));}
 render();save();showRoll();schedule();
 return {destroy(){dead=true;clearTimeout(timer);offs.forEach(f=>f());presenter.destroy();drag?.destroy();fx?.cancel?.();window.removeEventListener('resize',size);vv?.removeEventListener('resize',size);root.remove();}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
