import * as E from './cant-stop-engine.js';
import {directions} from './cant-stop-highway.js';
import {DiceCanvas} from '../../sdk/src/dice.js';
import {makeDiceImpactV4} from '../../sdk/src/dice-fx.js';
import {presentationSeed,resolveDiceFinish,applyDiceFinish} from '../../sdk/src/dice-presenter.js';
import {mountTokenEngine} from '../../sdk/src/token-engine.js';
export const meta={id:'cant-stop',name:'캔트 스탑',version:'0.4.2',compatVersion:1,players:{min:2,max:6},minutes:30,net:{guests:1,multiGuests:3},autosave:{schema:1}};
export const {newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor}=E;
const COLORS=['#cd5551','#428cd3','#66b77d','#e9b850','#ad83db','#ed9150'];
const MODES={classic:'기본판',long:'장기전',quick:'퀵매치',extended:'5~6인 하우스룰',highway:'고속도로 확장 · 검수판'};
const SYMBOL={interstate:'▣',hazard:'!',detour:'↔',fast:'↑',delay:'↓',map:'＋',roundabout:'↻',lost:'−'};
const TILE_ORDER=['interstate','hazard','detour','fast','delay','map','roundabout','lost'];
const WATCH_SPEEDS=[{label:'일반',roll:420,wait:250},{label:'빠르게',roll:170,wait:90},{label:'즉시',roll:0,wait:5}];
const PIPS=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const clone=s=>JSON.parse(JSON.stringify(s));
const same=(a,b)=>!!b&&a.type===b.type&&(!b.sums||Array.isArray(b.sums))&&JSON.stringify(a.sums??[])===JSON.stringify(b.sums??[])&&a.id===b.id&&a.index===b.index;
export const remoteMoveOK=(s,seat,m)=>!!s&&!isOver(s)&&s.seat===seat&&m?.seq===s.serial&&legalMoves(s).some(a=>same(a,m));
export function tokenSnapshot(s){
 const tokens=[];
 for(const n of E.columns){
  for(const p of s.players){const v=s.progress[p.seat][n];if(v>0)tokens.push({id:'saved-'+p.seat+'-'+n,type:'player-'+p.seat,quantity:1,owner:p.seat,location:{boardId:'mountain',anchorId:n+':'+v+':'+p.seat},visibility:'public'});}
  const v=s.active[n];if(v)tokens.push({id:'runner-'+n,type:'runner',quantity:1,owner:s.seat,location:{boardId:'mountain',anchorId:n+':'+v+':runner'},visibility:'public'});
 }
 return {revision:s.serial,zones:[],tokens};
}
export function mount(container,ctx){
 const el=(tag,cls='',text)=>{const x=document.createElement(tag);x.className=cls;if(text!=null)x.textContent=text;return x;};
 const root=el('section','g-cant-stop'),style=el('style');style.textContent=CSS;container.append(style,root);
 const body=el('div','cs-body');root.append(body);
 const fx=ctx.fx?.scope?.(root),fast=ctx.fast===true||ctx.delay?.(100)===5;
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',remote=i=>host&&net.isRemote(i),offs=[];
 const H=ctx.players.findIndex(p=>p.human),me=guest?net.seat:H<0?0:H;
 let displayedDice=[],watch=1,inlineRolling=false;try{const stored=localStorage.getItem('ba:cant-stop:watch');if(stored!==null&&[0,1,2].includes(+stored))watch=+stored;}catch{}let waiting=false,lost=!!net?.lost,rev=guest?net.rev:-1,endRes=null;
 const name=i=>i===me?'나':ctx.players[i]?.name??'좌석 '+(i+1);
 const art=(g,i=1)=>{const v=(ctx.artAt?.(g)??ctx.art?.(g))?.[i-1];return typeof v==='string'&&/^(data:image\/|blob:)/.test(v)?v:null;};
 const background=art('bg');if(background)root.style.backgroundImage='linear-gradient(#122b2866,#122b28bb),url("'+background.replace(/["\\\r\n]/g,'')+'")';
 let s=guest?(net.view?.players?net.view:null):(!host&&ctx.resumeState?clone(ctx.resumeState):null),dead=false,busy=false,paused=false,help=false,finished=false,timer=null,speechTimer=null,finishTimer=null,speech='',logs=[],renderer=null,token=null,previous=null,rollGen=0,rollTimeout=null,rollHold=null,mode='classic',noRest=false,jump=false;
 const anchors=new Map(),cells=new Map(),labels=new Map();
 const top=el('header','cs-top'),seats=el('div','cs-seats'),board=el('div','cs-board'),tray=el('div','cs-tray'),canvas=el('canvas','cs-canvas'),diceFaces=el('div','cs-dice'),status=el('div','cs-status'),actions=el('div','cs-actions'),items=el('div','cs-items'),bubble=el('div','cs-speech'),overlay=el('div','cs-overlay');
 const rollPopup=el('div','cs-roll-popup'),rollPanel=el('div','cs-roll-panel'),rollTitle=el('strong','cs-roll-title','주사위 굴리는 중'),rollStage=el('div','cs-roll-stage');
 rollPopup.hidden=true;rollPopup.setAttribute('role','dialog');rollPopup.setAttribute('aria-modal','true');rollPopup.setAttribute('aria-label','주사위 굴림');canvas.setAttribute('aria-hidden','true');
 rollStage.append(canvas);rollPanel.append(rollTitle,rollStage);rollPopup.append(rollPanel);tray.append(diceFaces);diceFaces.setAttribute('aria-live','polite');diceFaces.append(el('span','cs-roll-hint','주사위 대기'));
 const felt=art('dice-tray');if(felt)tray.style.backgroundImage='url("'+felt.replace(/["\\\r\n]/g,'')+'")';
 const finishStyle=resolveDiceFinish(ctx),impact=makeDiceImpactV4({fx,surface:()=>finishStyle.surface,material:()=>finishStyle.material??'resin'});
 const btn=(text,fn,disabled=false,cls='')=>{const b=el('button',cls,text);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
 const log=t=>{logs.unshift(t);if(logs.length>80)logs.pop()};
 const play=(id,opts)=>{try{Promise.resolve(fx?.play?.(id,opts)).catch(()=>{})}catch{}};
 const say=(i,event)=>{if(guest||i===me||remote(i))return;const t=ctx.dialogue?.say?.(i,event,{eventId:'cant-stop:'+s.serial+':'+event,fallback:event==='bust'?'bad':'good'});if(!t)return;if(host)net.note('say',{seat:i,t});speech=name(i)+' · '+t;log(speech);paintSpeech();clearTimeout(speechTimer);speechTimer=setTimeout(()=>{speech='';paintSpeech()},ctx.readMs?.(t)??2400)};
 const paintSpeech=()=>{bubble.textContent=speech;bubble.hidden=!speech};
 const fit=()=>{if(dead)return;const v=globalThis.visualViewport;root.style.setProperty('--cs-height',Math.max(300,Math.floor((v?v.height+v.offsetTop:innerHeight)-root.getBoundingClientRect().top))+'px')};
 function setup(){
  body.replaceChildren();if(guest){body.append(el('p','','방장 시작 대기 중'));return;}const p=el('div','cs-setup');p.append(el('h2','','게임 모드'));
  const n=ctx.players.length;mode=n>4?'extended':mode;
  for(const [m,label] of Object.entries(MODES)){if(n>4&&m!=='extended'||n<=4&&m==='extended')continue;const b=btn(label,()=>{mode=m;setup()},false,m===mode?'cs-picked':'');p.append(b);}
  if(mode!=='highway'){p.append(btn((noRest?'✓ ':'')+'강제 등반',()=>{noRest=!noRest;setup()}),btn((jump?'✓ ':'')+'점프',()=>{jump=!jump;setup()}));}
  if(mode==='highway')p.append(el('small','','확장 규칙 검증 중 · 시험판'));
  p.append(btn('게임 시작',()=>{s=newGame({players:ctx.players,options:{mode,noRest,jump},rng:ctx.rng});build();save();draw();schedule()},false,'cs-primary'));body.append(p);
 }
 function build(){
  body.replaceChildren(top,seats,board,status,tray,actions,items);root.append(bubble,overlay,rollPopup);overlay.hidden=true;
  board.replaceChildren();anchors.clear();cells.clear();labels.clear();
  const base=art('board');if(base)board.style.backgroundImage='linear-gradient(#11262322,#11262322),url("'+base.replace(/["\\\r\n]/g,'')+'")';
  for(const n of E.columns){
   const column=el('div','cs-column'),h=E.height(n);
   for(let p=13;p>=1;p--){const cell=el('div',p>h?'cs-empty':'cs-cell'+(p===h?' cs-peak':''));if(p<=h){
    cell.dataset.column=n;cell.dataset.position=p;cell.title=n+'번 등반로 '+p+'/'+h;
    const tile=el('span','cs-tile');cell.append(tile);const skin=art('cell',p===h?2:1);if(skin)cell.style.backgroundImage='url("'+skin+'")';
    const spots=el('div','cs-spots');for(let i=0;i<s.players.length;i++){const a=el('span','cs-anchor');a.dataset.seat=i;spots.append(a);anchors.set(n+':'+p+':'+i,a);}
    const run=el('span','cs-run-anchor');cell.append(spots,run);anchors.set(n+':'+p+':runner',run);cells.set(n+':'+p,{cell,tile});
   }column.append(cell);}
   const lab=el('strong','cs-colnum',String(n));column.append(lab);labels.set(n,lab);board.append(column);
  }
  try{const defs=[...s.players.map(({seat})=>({type:'player-'+seat,kind:'pawn',material:'wood',artKey:'camp-'+seat,label:name(seat),size:32,stack:'single',fallback:{color:COLORS[seat],shape:'circle',glyph:String(seat+1)}})),{type:'runner',kind:'miniature',material:'wood',artKey:'runner',label:'임시 등반자',size:44,stack:'single',fallback:{color:'#fff4d4',shape:'circle',glyph:'▲'}}];
   token=(ctx.tokens?.mount||mountTokenEngine)(board,{definitions:defs,resolveArt:id=>id==='runner'?art('runner'):id.startsWith('camp-')?art('camp',Number(id.slice(5))+1):null,resolveAnchor:l=>anchors.get(l.anchorId)||board,adapters:{fx,numbers:ctx.numberMotion,input:{ownsPointer:true}},artFlight:true,afterLayout:()=>layoutPieces()});
  }catch{token=null;}
  fit();
 }
 function layoutPieces(){
  for(const {cell} of cells.values()){
   const occupied=[...cell.querySelectorAll('.cs-anchor')].filter(a=>a.querySelector('.ba-token,.cs-marker'));
   const hasRunner=!!cell.querySelector('.cs-run-anchor .ba-token,.cs-run-anchor .cs-marker');
   for(let i=0;i<occupied.length;i++){const a=occupied[i],offset=occupied.length===1?0:(i/(occupied.length-1)-.5)*64;a.style.setProperty('--cs-offset',offset+'%');a.style.setProperty('--cs-drop',hasRunner?'23%':'6%');a.style.zIndex=String(i+1);a.style.setProperty('--cs-camp-scale',occupied.length>1?'.78':'1');}
  }
 }
 function paintTokens(){
  const next=tokenSnapshot(s);
  const old=new Map((previous?.tokens??[]).map(t=>[t.id,t]));
  const events=next.tokens.filter(t=>old.has(t.id)&&old.get(t.id).location.anchorId!==t.location.anchorId).map(t=>({id:'cs:'+s.serial+':'+t.id,kind:'move',type:t.type,quantity:1,from:t.id,to:t.id}));
  if(token){try{token.setPreferences?.({motion:!fast&&(s.last?.seat===me||watch!==2),speed:s.last?.seat===me?1:watch===1?2:1});const applied=token.setView(next,{animate:!fast&&(s.last?.seat===me||watch!==2)&&events.length>0,events});if(applied?.reason==='invalid')throw Error('TOKEN_VIEW');layoutPieces();previous=next;return}catch{token.destroy?.();token=null;}}
  for(const a of anchors.values())a.replaceChildren();
  for(const t of next.tokens){const a=anchors.get(t.location.anchorId);if(!a)continue;const runner=t.type==='runner',mark=el('span','cs-marker',runner?'▲':String(t.owner+1));mark.style.background=runner?'#fff4d4':COLORS[t.owner];const imgSrc=runner?art('runner'):art('camp',t.owner+1);if(imgSrc){const img=el('img','cs-marker-art');img.alt='';img.onload=()=>{mark.textContent='';mark.style.background='transparent';mark.style.border='0';mark.append(img)};img.src=imgSrc;}a.append(mark);}
  layoutPieces();previous=next;
 }
 function paintBoard(){
  const preview=s.phase==='choose'?new Set(E.choices(s).flatMap(c=>c.sums)):new Set();
  for(const n of E.columns){const owner=s.claimed[n],lab=labels.get(n);lab.style.background=owner===null?'':COLORS[owner];lab.classList.toggle('cs-highlight',preview.has(n));
   for(let p=1;p<=E.height(n);p++){const {cell,tile}=cells.get(n+':'+p);cell.classList.toggle('cs-closed',owner!==null);cell.style.setProperty('--owner',owner===null?'transparent':COLORS[owner]);cell.classList.toggle('cs-active-cell',s.active[n]===p);
    const t=s.highway?.tiles[n+':'+p];tile.textContent=t?t.faceUp?(SYMBOL[t.kind]??'')+(typeof t.value==='number'&&['fast','delay','interstate'].includes(t.kind)?Math.abs(t.value):''):'?':p===E.height(n)?'⚑':'';
    const tileSkin=t?.faceUp?art('highway',TILE_ORDER.indexOf(t.kind)+1):null;
    tile.style.backgroundImage=tileSkin?'url("'+tileSkin+'")':'';tile.classList.toggle('cs-tile-art',!!tileSkin);
    const closedSkin=owner!==null?art('cell',3):art('cell',p===E.height(n)?2:1);cell.style.backgroundImage=closedSkin?'url("'+closedSkin+'")':'';
    if(owner!==null&&p===E.height(n)){const flag=art('flag',owner+1);if(flag){tile.style.backgroundImage='url("'+flag+'")';tile.classList.add('cs-tile-art');tile.textContent='';}}
    tile.title=t?.faceUp?t.kind:'';cell.classList.toggle('cs-hidden-tile',!!t&&!t.faceUp);
   }
  }paintTokens();
 }
 function label(m){
  switch(m.type){case 'roll':return s.phase==='decide'?'계속 굴리기':'주사위 굴리기';case 'climb':return m.sums.join(' + ')+' 등반';case 'stop':return '멈추고 저장';case 'bust':return '이번 턴 포기';case 'bank':return '저장 확정';case 'resolve':{const c=s.highway.pending.queue[m.index];return c.n+'번 길 확인';}case 'direction':return ['위','아래','왼쪽','오른쪽'][m.index];case 'hazard-roll':return '장애물 판정 굴림';case 'hazard-check':return '장애물 판정 확정';case 'interstate':return (m.index+1)+'번 주사위 → '+s.highway.items[s.seat].find(x=>x.id===m.id)?.value;default:return m.type;}
 }
 function canAct(){return !!s&&!dead&&!busy&&!waiting&&!lost&&!paused&&!help&&!isOver(s)&&s.seat===me;}
 let standingTurn=null;function draw(){
  if(dead||!s)return;const turn=isOver(s)?null:s.seat;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}if(isOver(s)&&(!guest||endRes))ctx.standingAvatars?.finish(endRes??result(s));fit();top.replaceChildren(el('b','',MODES[s.mode]+' · 정상 '+s.target+'개'));if(!host&&!guest)top.append(btn(paused?'재개':'Ⅱ',()=>{paused=!paused;clearTimeout(timer);timer=null;draw();schedule()}));top.append(btn('관전 '+WATCH_SPEEDS[watch].label,()=>{watch=(watch+1)%WATCH_SPEEDS.length;try{localStorage.setItem('ba:cant-stop:watch',String(watch))}catch{}clearTimeout(timer);timer=null;if(inlineRolling&&watch===2&&!host&&!guest)showDice(displayedDice,false);draw();schedule()}));top.append(btn('규칙 / 기록',()=>{help=!help;draw();schedule()}));
  seats.replaceChildren();for(const p of s.players){const card=el('div','cs-seat'+(s.seat===p.seat&&!isOver(s)?' cs-current':''));card.style.setProperty('--seat',COLORS[p.seat]);const av=ctx.avatar?.(p.seat,24);if(av?.nodeType===1)card.append(av);card.append(el('span','cs-name',name(p.seat)));const score=s.claimed.filter(x=>x===p.seat).length,b=el('b','',score+'/'+s.target);card.append(b);seats.append(card);try{ctx.numberMotion?.bind?.(b,'cs-summits-'+p.seat,score,{tier:'standard',semanticRole:'score-total',suffix:'/'+s.target,popup:false})}catch{}}
  paintBoard();const text={roll:'굴림 준비',choose:'주사위 조합 선택',decide:'계속할까, 멈출까?',resolve:'특수 타일 확인',roundabout:'이동 방향 선택','hazard-roll':'장애물 판정','hazard-check':'판정 결과 확인',over:'게임 종료'};
  status.textContent=lost?'연결 끊김 · 재접속 필요':waiting?'전송 중…':isOver(s)?name(s.winner)+' 승리!':name(s.seat)+' · '+text[s.phase]+(s.phase==='decide'?' · 등반자 '+Object.keys(s.active).length+'/'+(s.highway?.limit??3):'');
  actions.replaceChildren();items.replaceChildren();const moves=legalMoves(s);
  if(isOver(s)){actions.append(btn('최종 결과',finish,false,'cs-primary'));for(const p of result(s).ranking)items.append(el('span','',p.rank+'위 '+name(p.seat)+' '+p.score+'개'));}
  else if(s.seat===me){for(const m of moves.filter(m=>m.type!=='interstate'))actions.append(btn(label(m),()=>act(m),!canAct(),m.type==='stop'||m.type==='bank'?'cs-bank':m.type==='roll'?'cs-primary':''));for(const m of moves.filter(m=>m.type==='interstate'))items.append(btn(label(m),()=>act(m),!canAct()));}
  else {const l=s.last;const action=l?.type==='climb'?l.sums.join(' + ')+' 등반':l?.type==='bust'?'추락!':l?.type==='stop'?(l.won.length?'정상 정복':'멈추고 저장'):l?.type==='roll'?'주사위 조합 선택':'진행 중';actions.append(el('span','cs-watch-action',l?name(l.seat)+' · '+action:'상대 차례'));}
  if(s.highway&&!isOver(s)){const inv=s.highway.items[me];items.prepend(el('small','','내 아이템 '+(inv.length?inv.map(t=>t.value).join(' · '):'없음')));}
  paintSpeech();overlay.hidden=!help;if(help){overlay.replaceChildren(el('h3','','규칙 및 기록'),btn('닫기',()=>{help=false;draw();schedule()}),el('p','','주사위 네 개를 두 쌍으로 나누어 등반한다. 한 턴에 최대 세 등반로를 사용한다. 멈추면 저장하고, 이동할 수 없으면 이번 턴의 진전만 잃는다. 정상에 도착한 뒤 저장하면 그 길을 정복한다.'),...logs.map(t=>el('p','',t)));}
 }
 function save(){if(guest)return;if(host)net.publish(s);else if(!isOver(s))ctx.autosave?.(clone(s));}
 function finish(){if(!finished&&isOver(s)&&(!guest||endRes)){finished=true;ctx.finish?.(endRes??result(s));}}
 function schedule(){if(dead||guest||!s||busy||(!host&&help)||paused||timer||isOver(s)||s.seat===me||remote(s.seat))return;timer=setTimeout(()=>{timer=null;if(dead||busy||paused||(!host&&help)||isOver(s)||s.seat===me||remote(s.seat))return;act(botChoose(s,ctx.players[s.seat]?.traits??{},ctx.rng).move,true)},ctx.delay?.(WATCH_SPEEDS[watch].wait)??WATCH_SPEEDS[watch].wait);}
 function renderDice(values){
  displayedDice=values.slice();diceFaces.replaceChildren();
  if(!values.length){diceFaces.append(el('span','cs-roll-hint','주사위 대기'));return;}
  for(const v of values){const die=el('span','cs-face');die.dataset.face=String(v);die.setAttribute('role','img');die.setAttribute('aria-label','주사위 '+v);
   for(let i=0;i<9;i++){const dot=el('i',PIPS[v]?.includes(i)?'cs-pip cs-pip-on':'cs-pip');die.append(dot);}diceFaces.append(die);}
 }
 let pendingFall=null;
 function showDice(values,animate,actor=me,nonblocking=false){
  const gen=++rollGen;clearTimeout(rollTimeout);clearTimeout(rollHold);
  renderer?.cancel();rollPopup.hidden=true;inlineRolling=false;diceFaces.classList.remove('cs-inline-rolling');
  const actual=Array.isArray(values)?values.filter(v=>Number.isInteger(v)&&v>=1&&v<=6):[];
  const settle=()=>{if(dead||gen!==rollGen)return;clearTimeout(rollTimeout);clearTimeout(rollHold);rollPopup.hidden=true;inlineRolling=false;diceFaces.classList.remove('cs-inline-rolling');renderDice(actual);busy=false;draw();if(pendingFall?.serial===s.serial){const f=pendingFall;pendingFall=null;mountainFx(f.before);}schedule();};
  if(!actual.length||!animate||fast||fx?.on===false||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){settle();return;}
  if(actor!==me){const ms=(host||guest?WATCH_SPEEDS[0].roll:WATCH_SPEEDS[watch].roll)/(ctx.diceSpeed||1);if(!ms){settle();return;}busy=!nonblocking;renderDice(actual);inlineRolling=true;diceFaces.style.setProperty('--cs-roll-ms',ms+'ms');diceFaces.classList.add('cs-inline-rolling');rollHold=setTimeout(settle,ms);return;}
  busy=true;rollPopup.hidden=false;rollTitle.textContent='주사위 굴리는 중';diceFaces.replaceChildren(el('span','cs-roll-hint','굴림 중…'));
  const specs=applyDiceFinish(actual.map((v,i)=>({id:i,type:'d6',result:v,size:.43,color:'#f4eee0',ink:'#242424',style:'pips',material:'resin'})),finishStyle);
  try{
   if(!renderer)renderer=new DiceCanvas(canvas,{surface:finishStyle.surface,quality:'auto',fps:60,maxDpr:1.25,visualProfile:'v4',diceSpeed:ctx.diceSpeed});
   rollTimeout=setTimeout(()=>{if(dead||gen!==rollGen)return;renderer?.cancel();settle();},3200);
   renderer.roll(specs,{seed:presentationSeed('cs:'+s.serial),duration:1.55,engine:'v4',onImpact:impact}).then(out=>{
    if(dead||gen!==rollGen||rollPopup.hidden)return;
    if(out.status!=='settled')renderer.show(specs);
    rollTitle.textContent='굴림 완료';rollHold=setTimeout(settle,220);
   }).catch(settle);
  }catch{settle();}
 }
 function mountainFx(before){if(!before||s.serial!==before.serial+1)return;const event='cs:'+s.serial,last=s.last;
 if(last?.type==='bust'){for(const [n,p] of Object.entries(before.active)){const el=cells.get(n+':'+p)?.cell;if(el)play('cardAction',{el,kind:'fall',sound:false,power:1,eventId:event+':fall:'+n});}const el=seats.children[last.seat]?.querySelector('b');if(el)play('cardAction',{el,kind:'fall',text:'추락',power:1,eventId:event+':bust'});}
 else{for(const [n,p] of Object.entries(s.active)){if(p>(before.active[n]??before.progress[last?.seat??s.seat]?.[n]??0)){const el=cells.get(n+':'+p)?.cell;if(el)play('nature',{el,kind:'earth',power:.8,eventId:event+':climb:'+n});}}
 for(let n=2;n<=12;n++)if(s.claimed[n]!=null&&before.claimed[n]==null){const el=cells.get(n+':'+E.height(n))?.cell;if(el)play('cardAction',{el,kind:'summit',text:'정상 정복!',power:2,eventId:event+':summit:'+n});}}
 }
 function act(m,bot=false,fromRemote=false){
  if(dead||!s||busy||paused||(!host&&help)||isOver(s)||!bot&&!fromRemote&&!canAct()||!legalMoves(s).some(a=>same(a,m)))return false;
  if(guest){if(!canAct())return false;waiting=true;if(!net.move({...m,seq:s.serial}))waiting=false;draw();return true;}
  const seat=s.seat,phase=s.phase,old=clone(s);applyMove(s,m,ctx.rng);const last=s.last,eventId='cant-stop:'+s.serial;
  const roll=m.type==='roll'||m.type==='hazard-roll';
  if(phase==='decide'&&m.type==='roll')say(seat,'push');
  if(last.type==='bust'){log(name(seat)+' · 추락');say(seat,'bust');}
  else if(last.type==='stop'){log(name(seat)+' · 저장 '+last.won.join(', '));say(seat,last.won.length?'summit':'bank');}
  else if(m.type==='climb'){log(name(seat)+' · '+m.sums.join(' / ')+' 등반');try{fx?.sfx?.('tile.place')}catch{}}
  const values=roll?(last.dice??s.dice):m.type==='interstate'?s.dice:null;
  const animate=roll;busy=!!(animate&&!fromRemote&&values?.length&&!fast&&fx?.on!==false&&(seat===me||watch!==2));save();if(host&&isOver(s))net.end(result(s));draw();if(last.type==='bust'&&values?.length)pendingFall={serial:s.serial,before:old};else mountainFx(old);
  if(values?.length)showDice(values,animate,seat,fromRemote);else {if(inlineRolling&&fromRemote)showDice(displayedDice,false);schedule();}
  if(isOver(s)){play('win',{el:board,text:name(s.winner)+' 승리',eventId});finishTimer=setTimeout(finish,ctx.delay?.(1800)??1800);}
  return true;
 }
 const onResize=()=>{fit();};globalThis.visualViewport?.addEventListener('resize',onResize);globalThis.addEventListener?.('resize',onResize);
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&remoteMoveOK(s,seat,m)?act(m,false,true):false),net.on('lost',seat=>{log(name(seat)+' · AI 인계');if(s)draw();schedule()}),net.on('restored',seat=>{clearTimeout(timer);timer=null;if(s)draw();schedule()}));}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<rev||!v?.players)return;const before=s;rev=r;s=v;waiting=false;lost=false;if(!before)build();const changed=!before||before.serial!==s.serial;const last=s.last,anim=!!before&&changed&&(['roll','hazard-roll'].includes(last?.type)||(last?.type==='bust'&&['roll','decide'].includes(before.phase)));const values=last?.dice&&Array.isArray(last.dice)?last.dice:s.dice;const wasRolling=!rollPopup.hidden||inlineRolling;const actor=last?.seat??s.seat;if(!changed){draw();return;}busy=!!(anim&&actor===me&&values?.length&&!fast&&fx?.on!==false);draw();if(before&&s.serial===before.serial+1){if(last?.type==='bust'&&anim)pendingFall={serial:s.serial,before};else mountainFx(before);}if(anim||last?.type==='interstate'||!before)showDice(values,anim,actor,actor!==me);else if(wasRolling)showDice(values.length?values:displayedDice,false);}),net.on('reject',()=>{waiting=false;if(s)draw()}),net.on('lost',()=>{lost=true;waiting=false;if(s)draw()}),net.on('note',(k,d)=>{if(k==='say'&&Number.isInteger(d?.seat)&&typeof d?.t==='string'){speech=name(d.seat)+' · '+d.t.slice(0,160);log(speech);paintSpeech();clearTimeout(speechTimer);speechTimer=setTimeout(()=>{speech='';paintSpeech()},2400)}}),net.on('end',r=>{endRes=r;if(s){draw();finishTimer=setTimeout(finish,ctx.delay?.(1200)??1200)}}),net.on('takeover',()=>{if(s)draw()}),net.on('restored',()=>{if(s)draw()}));}
 if(s){build();draw();if(s.dice.length)showDice(s.dice,false);if(host)save();schedule();}else setup();
 return {destroy(){dead=true;rollGen++;clearTimeout(timer);clearTimeout(speechTimer);clearTimeout(finishTimer);clearTimeout(rollTimeout);clearTimeout(rollHold);renderer?.dispose();token?.destroy();offs.forEach(f=>f?.());globalThis.visualViewport?.removeEventListener('resize',onResize);globalThis.removeEventListener?.('resize',onResize);root.remove();style.remove();}};
}
const CSS=`
.g-cant-stop{position:relative;color:#f8edd4;background:radial-gradient(ellipse at 50% 15%,#426b60,#142f2b 72%);background-size:cover;border-radius:12px;min-width:0;height:var(--cs-height,680px);max-height:100dvh;box-sizing:border-box;overflow:hidden;font-size:13px}
.g-cant-stop *{box-sizing:border-box}.g-cant-stop button{font:inherit;font-weight:750;color:#f8edd4;background:#274b42;border:1px solid #abc5a65c;border-radius:8px;padding:7px 9px;min-height:35px;cursor:pointer}.g-cant-stop button:disabled{opacity:.44;cursor:default}.g-cant-stop .cs-primary{background:#a34937;border-color:#dba38b}.g-cant-stop .cs-bank{background:#d8ba75;color:#243528;border-color:#f3d99f}
.cs-body{display:flex;flex-direction:column;height:100%;min-height:0;gap:5px;padding:6px;max-width:1000px;margin:auto}.cs-top{display:flex;align-items:center;gap:5px;flex:0 0 auto}.cs-top b{flex:1;font-size:12px}.cs-top button{font-size:11px;min-height:29px;padding:4px 8px}.cs-seats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;flex:none}.cs-seat{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px;border-radius:6px;background:#122b2a;border-bottom:3px solid var(--seat);min-width:0;line-height:1.1}.cs-seat img{width:24px;height:24px;object-fit:cover;border-radius:50%}.cs-seat .cs-name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}.cs-current{outline:2px solid #f2dc99}.cs-seat b{font-size:14px}
.cs-board{flex:1;min-height:0;display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:3px;padding:4px;background:linear-gradient(#34595066,#152c26cc);background-size:100% 100%;border-radius:10px;position:relative;overflow:hidden}.cs-column{display:grid;grid-template-rows:repeat(13,minmax(0,1fr)) 20px;gap:1px;min-width:0;min-height:0}.cs-cell{container-type:size;border:1px solid #e9d5a675;border-radius:4px;background:linear-gradient(#bca87d,#8d805c);position:relative;min-height:0;display:flex;align-items:center;justify-content:center}.cs-peak{background:#ddc28a;border-color:#f5dd9c}.cs-active-cell{outline:2px solid #fff1b6;z-index:2}.cs-closed{background:var(--owner);opacity:.7}.cs-tile{position:absolute;font-size:10px;color:#263a31;font-weight:900;pointer-events:none}.cs-hidden-tile{background:#6b8171}.cs-spots{position:absolute;inset:0;overflow:visible;z-index:3;pointer-events:none}.cs-anchor,.cs-run-anchor{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;overflow:visible}.cs-anchor{transform:translate(var(--cs-offset,0%),var(--cs-drop,6%))}.cs-run-anchor{z-index:8;transform:translateY(-8%)}.g-cant-stop .cs-anchor .ba-token,.g-cant-stop .cs-run-anchor .ba-token,.cs-marker{--cs-piece:min(82cqw,85cqh);position:relative;width:calc(var(--cs-piece)*var(--cs-camp-scale,1))!important;height:calc(var(--cs-piece)*var(--cs-camp-scale,1))!important;min-width:0;min-height:0;pointer-events:none;filter:drop-shadow(0 1px 1px #000c)}.g-cant-stop .cs-run-anchor .ba-token,.cs-run-anchor .cs-marker{--cs-piece:min(112cqw,118cqh);filter:drop-shadow(0 0 3px #fff5b5) drop-shadow(0 1px 2px #000)}.g-cant-stop .cs-anchor .ba-token-piece,.g-cant-stop .cs-run-anchor .ba-token-piece{inset:0;width:100%;height:100%}.g-cant-stop .cs-anchor .ba-token-visual,.g-cant-stop .cs-run-anchor .ba-token-visual{width:100%;height:100%}.g-cant-stop .cs-anchor .ba-token-owner,.g-cant-stop .cs-run-anchor .ba-token-owner{display:none}.cs-marker{border:1px solid #1f2c24;border-radius:50%;font-size:10px;font-weight:900;line-height:1;display:grid;place-items:center;color:#162c25}.cs-marker-art{width:100%;height:100%;object-fit:contain}.cs-cell:has(.cs-run-anchor .ba-token,.cs-run-anchor .cs-marker){z-index:5}.cs-cell:has(.cs-anchor .ba-token,.cs-anchor .cs-marker){overflow:visible}.cs-watch-action{font-weight:750;color:#f6d997}.cs-inline-rolling .cs-face{animation:cs-shake var(--cs-roll-ms,170ms) ease-out both}.cs-inline-rolling .cs-face:nth-child(even){animation-direction:reverse}@keyframes cs-shake{0%{transform:translateY(-25%) rotate(-22deg)}35%{transform:translateY(5%) rotate(18deg)}65%{transform:translateY(-10%) rotate(-8deg)}100%{transform:none}}.cs-colnum{display:grid;place-items:center;background:#172e2a;border-radius:4px;color:#f6e7c6;font-size:12px}.cs-highlight{outline:2px solid #d7bb72}
.cs-cell{background-size:100% 100%;background-position:center}.cs-tile-art{background-size:contain;background-position:center;background-repeat:no-repeat;width:85%;height:85%;display:grid;place-items:end center;text-shadow:0 0 2px #fff;color:#fff}.cs-status{text-align:center;font-weight:700;font-size:12px;min-height:18px;flex:none}.cs-tray{flex:0 0 auto;width:min(100%,480px,40dvh);aspect-ratio:4/1;align-self:center;position:relative;border-radius:9px;background:#132c26 center/100% 100% no-repeat;overflow:visible}.cs-canvas{width:100%;height:100%;display:block}.cs-canvas[hidden],.cs-dice[hidden],.cs-overlay[hidden],.cs-speech[hidden],.cs-roll-popup[hidden]{display:none}.cs-dice{position:absolute;inset:15% 8%;display:flex;justify-content:center;align-items:center;gap:clamp(5px,2vw,14px)}.cs-face{height:85%;max-height:48px;aspect-ratio:1;flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));place-items:center;gap:0;padding:10%;padding:clamp(3px,1vw,6px);border:1px solid #b9ad92;border-radius:18%;background:linear-gradient(140deg,#fffdf5,#d6cbb3);box-shadow:0 2px 4px #0008,inset 0 1px 1px #fff}.cs-pip{width:70%;aspect-ratio:1;border-radius:50%}.cs-pip-on{background:#28231e;box-shadow:inset 0 1px 1px #0008}.cs-roll-hint{font-size:12px;color:#f8edd4}.cs-roll-popup{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:12px;background:#0b1614b8;touch-action:none}.cs-roll-panel{width:min(100%,560px);padding:12px;border:1px solid #bca77c;border-radius:14px;background:#172e28;box-shadow:0 10px 32px #0009;text-align:center}.cs-roll-title{display:block;padding:4px 0 10px;font-size:16px}.cs-roll-stage{width:100%;height:clamp(150px,36dvh,320px);border-radius:10px;overflow:hidden;background:radial-gradient(ellipse,#345e48,#152e26)}.cs-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;flex:none;min-height:39px}.cs-actions button{flex:1;min-width:70px}.cs-items{display:flex;align-items:center;gap:4px;flex-wrap:wrap;max-height:100px;overflow:auto;flex:none}.cs-items:empty{display:none}.cs-items small{font-size:10px}.cs-items button{font-size:10px;min-height:27px;padding:4px}
.cs-speech{position:absolute;left:8%;right:8%;top:22%;z-index:10;pointer-events:none;background:#101b19ed;border:1px solid #e6c48a;border-radius:12px;text-align:center;padding:9px 12px;box-shadow:0 6px 20px #0007}.cs-overlay{position:absolute;inset:3%;z-index:20;background:#172c28f7;border:1px solid #a5a78c;border-radius:12px;padding:12px;overflow:auto}.cs-setup{margin:auto;display:flex;flex-direction:column;gap:8px;width:min(95%,400px);overflow:auto}.cs-setup h2{font-size:20px;text-align:center}.cs-picked{outline:2px solid #e5c575}
@media(min-width:700px){.cs-board{max-width:840px;width:100%;align-self:center;gap:7px;padding:8px}.cs-column{gap:2px}.cs-tile{font-size:14px}.cs-seats{max-width:840px;width:100%;align-self:center}.cs-seat{flex-direction:row;justify-content:center;padding:8px}.cs-seat .cs-name{font-size:12px}.cs-actions{width:min(100%,640px);align-self:center}}
`;
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,mount,remoteMoveOK};
