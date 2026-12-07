import * as E from './for-northwood-engine.js';
import {createCardKit} from '../src/card-kit.js';
import {mountGrid} from '../src/board-space-grid.js';
import {BoardDrag} from '../src/board-drag.js';
import {SCENARIOS,scenarioById} from './for-northwood-scenarios.js';
const meta={id:'for-northwood',name:'포 노스우드!',version:'0.3.0',players:{min:1,max:1},minutes:20,campaign:null,autosave:{schema:1}};
const {newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result}=E;
const symbols=['♣','✿','◉','❧'],suits=['발톱','꽃','눈','잎'],colors=['#333c43','#b83b59','#237291','#af741e'];
const ranks={jack:'시종',queen:'여왕',king:'왕',prince:'왕자',lady:'귀부인',baron:'남작'};
const help={
 'claws-prince':'한 장씩 뽑다가 트럼프 문양이 나오거나 자발적으로 중단','claws-lady':'최저값 카드 한 장 버리고 그 값만큼 뽑기','claws-baron':'손패에서 값 선택, 덱에서 같은 값 모두 가져온 후 섞기',
 'flowers-prince':'값마다 한 장만 남기고 중복 버리기','flowers-lady':'손패 장수와 같은 값 카드 한 장 버리기','flowers-baron':'1·2·3 전부 버리기',
 'eyes-prince':'카드 한 장 버리고 한 장 뽑기, 다른 소진 동료 수만큼 반복','eyes-lady':'두 장 뽑고 두 값의 합과 같은 합계의 카드들을 버리기','eyes-baron':'다음 응답이 짝수면 뽑기, 홀수면 버리기',
 'leaves-prince':'다음 위 또는 아래 미방문 영지로 이동','leaves-lady':'한 장 뽑고 다른 소진 동료 한 명 회복','leaves-baron':'값이 같은 손패와 버림·득점 더미의 맨 위 카드 각각 교환 가능',
 'claws-jack':'손패가 8장 미만이면 8장이 될 때까지 뽑기','claws-queen':'덱·버림·득점 더미에서 맨 위 카드 각각 1장 획득','claws-king':'손패의 최고값 카드 전부를 득점 더미로 이동',
 'flowers-jack':'현재 통치자 문양의 손패 전부 버리기','flowers-queen':'득점 더미 맨 위 카드 1장을 덱 맨 위로 이동','flowers-king':'합이 9인 카드 2장 버리기',
 'eyes-jack':'2장 뽑고 2장 버리기','eyes-queen':'덱 맨 위 3장 확인. 순서 유지','eyes-king':'문양 선택 후 2장 뽑고 선택 문양 전부 버리기',
 'leaves-jack':'2칸 이내 미방문 영지의 통치자와 교환','leaves-queen':'현재 통치자의 능력 사용','leaves-king':'덱 맨 위 카드와 손패 1장 교환'};
const name=id=>{if(id===null||id===undefined)return '미배치';if(typeof id==='number')return symbols[E.suit(id)]+' '+E.value(id);const c=E.character(id);return suits[c.suit]+' '+ranks[c.rank]};
const label=c=>c>=32?name(E.cardCharacter(c))+' · 0':symbols[E.suit(c)]+' '+E.value(c);
const info={neutral:'미방문',friendly:'성공',hostile:'실패'};
const titles={arrange:'영지 순서 배치', 'choose-rulers':'통치자 선택', 'choose-allies':'동료 선택', 'choose-den':'여우 굴 카드 선택', 'character-effect':'응답한 캐릭터 능력 발동',choose:'손패를 보고 방문할 영지를 선택',substitute:'동료를 선택해 우호 통치자로 교체하거나 시작',before:'동료 능력을 쓰거나 통치자 발언 공개',reveal:'통치자 발언 공개',respond:'같은 문양 우선 · 응답할 카드 선택',ability:'능력 해결',report:'방문 결과',over:'왕국 방문 종료'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(container,ctx){
 const doc=container.ownerDocument;container.innerHTML='<style>'+CSS+'</style><div class="g-for-northwood"><div class="nw-hud"></div><div class="nw-fiefs"></div><div class="nw-status"></div><div class="nw-table"></div><div class="nw-allies"></div><div class="nw-handlabel"></div><div class="nw-hand"></div><div class="nw-controls"></div><dialog class="nw-dialog"></dialog></div>';
 const root=container.querySelector('.g-for-northwood'),q=s=>root.querySelector(s),handHost=q('.nw-hand'),dialog=q('.nw-dialog');
 // CardKit and BoardSpace require their shared presentation styles. Load the
 // original SDK styles before the game overrides, just like Palm Island.
 const sdkSheets=['board-interaction.css','card-kit.css','card-hand.css','card-zones.css','card-adapters.css'].map(name=>{const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('../src/'+name,import.meta.url).href;container.insertBefore(link,container.firstChild);return link});
 let sdkReady=false;
 const ready=Promise.all(sdkSheets.map(link=>new Promise(resolve=>{if(link.sheet){resolve(true);return}link.addEventListener('load',()=>resolve(true),{once:true});link.addEventListener('error',()=>resolve(false),{once:true})})));
 const fx=ctx.fx?.scope?.(root)||ctx.fx;
 // A viewport portal avoids the game container's CSS containment changing fixed ghost coordinates.
 const flightPortal=doc.createElement('div');flightPortal.setAttribute('aria-hidden','true');flightPortal.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9500';(doc.fullscreenElement||doc.body).append(flightPortal);
 const flightFx=ctx.fx?.scope?.(flightPortal)||fx;let flying=false,flightEpoch=0;
 const art=(group,i=0)=>(ctx.artAt?.(group)||ctx.art?.(group)||[])[i];
 let state=null,dead=false,finished=false,revision=0,actions=[],selected=null,slot=null;let kit=null,map=null,tokens=null,drag=null,tokenRevision=0,cardRevision=0,cardKey=null,mapKey=null;
 const cardSuit=c=>state?E.cardSuit(state,c):E.suit(c);
 const fiefSuit=f=>f.id==null?0:typeof f.id==='number'?E.suit(f.id):E.character(f.id).suit;
 const cardLabel=c=>c>=32&&state?.scenario==='fall-4'?'야생 0 · '+name(E.cardCharacter(c)):label(c);
 function nodeCard(c){const n=doc.createElement('div');n.className='nw-card';const si=cardSuit(c);n.style.setProperty('--ink',colors[si]);const frame=art('dialogue-frame',si),symbol=art('suit',si);if(frame)n.style.backgroundImage='url('+JSON.stringify(frame)+')';n.innerHTML='<strong>'+E.value(c)+'</strong><span>'+(c>=32&&state?.scenario==='fall-4'?'W':symbols[si])+'</span><small>'+esc(c>=32?name(E.cardCharacter(c)):suits[si])+'</small>';if(c>=32){const image=art('character',E.character(E.cardCharacter(c)).slot-1);if(image){const im=doc.createElement('img');im.src=image;im.alt=name(E.cardCharacter(c));n.querySelector('span').replaceChildren(im)}}else if(symbol){const im=doc.createElement('img');im.src=symbol;im.alt=suits[si];n.querySelector('span').replaceChildren(im)}return n}
 // The shared CardKit owns all card zones, layout, selection, stack and inspection.
 const definitions=Array.from({length:56},(_,i)=>({id:'d'+i,aspect:{width:5,height:7},renderer:'custom',label:label(i),fallback:{label:label(i),color:'#eee1bd'},material:'glare'}));
 const table=q('.nw-table'),fiefHost=q('.nw-fiefs');
 table.innerHTML='<div class="nw-pile"><button data-deck>덱 공개</button><div class="nw-deck-visual"></div></div><div class="nw-statement"></div><div class="nw-response" data-nw-drop></div><div class="nw-piles"><div data-pile="discard" class="nw-pile-top"></div><div data-pile="scored" class="nw-pile-top"></div></div>';
 fiefHost.innerHTML='<div class="nw-map"></div><div class="nw-map-controls"><button data-fief-list>영지 목록</button><button data-map="in" aria-label="지도 확대">＋</button><button data-map="out" aria-label="지도 축소">−</button><button data-map="reset">전체</button></div>';
 const mapHost=q('.nw-map');
 const cardView=(card,zone,selectable=false)=>({id:zone==='hand'?'d'+card:zone+'-'+card,face:'front',definitionId:'d'+card,selectable,data:{suit:cardSuit(card)}});
 kit=createCardKit({root,definitions,backs:[{id:'common',label:'대화 카드 뒷면',aspect:{width:5,height:7},art:{group:'back',slot:1},color:'#775e37'}],resolveArt:r=>art(r.group,r.slot-1),numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx,fxOwner:'game',factories:Object.fromEntries(definitions.map((d,i)=>[d.id,()=>nodeCard(i)])),onIntent(intent){if(dead||flying||!state||intent.type!=='activate')return;if(intent.zoneId==='hand')chooseCard(Number(intent.cardIds[0].slice(1)));},onError:e=>console.warn('Northwood card kit',e)});
 kit.mountZone(handHost,{id:'hand',heightLimit:()=>Math.max(64,handHost.clientHeight-4)});
 for(const [id,selector] of [['deck','.nw-deck-visual'],['statement','.nw-statement'],['response','.nw-response'],['discard','[data-pile="discard"]'],['scored','[data-pile="scored"]']])kit.mountZone(q(selector),{id,heightLimit:()=>Math.max(24,q(selector).clientHeight-28)});
 function handAnchor(card){return kit.getAnchor('hand','d'+card)}
 function handAnchors(){return (kit.getView()?.zones.find(z=>z.id==='hand')?.cards||[]).map(v=>kit.getAnchor('hand',v.id)).filter(Boolean)}
 function syncCards(){const s=state,legal=legalMoves(s),ok=new Set(legal.flatMap(m=>m.cards||[m.card]).filter(c=>c!=null)),cards=['arrange','choose-rulers','choose-allies','choose-den'].includes(s.phase)?[]:s.hand.slice().sort((a,b)=>cardSuit(a)-cardSuit(b)||E.value(a)-E.value(b)||a-b);
  const wide=root.clientWidth>=740,cols=wide?Math.min(12,Math.max(1,cards.length)):Math.min(6,Math.max(1,Math.ceil(cards.length/2)));
  const zones=[{id:'hand',label:'내 손패',role:'hand',layout:'grid',columns:cols,order:'locked',selection:'multi',maxSelection:2,inspect:'front',cards:cards.map(card=>cardView(card,'hand',true)),minCardPx:40,preferredCardPx:wide?100:76,gap:4,padding:3,lift:4},
   {id:'deck',label:'덱',role:'deck',layout:'stack',count:s.deck.length,backKey:'common'},
   ...['statement','response'].map(id=>({id,label:id==='statement'?'통치자 발언':'내 응답',role:'combat',layout:'row',selection:'none',inspect:'front',cards:s[id]==null?[]:[cardView(s[id],id)],minCardPx:24,preferredCardPx:140,gap:0,padding:0,lift:0})),
   ...['discard','scored'].map(id=>({id,label:id==='discard'?'버림':'득점',role:'discard',layout:'stack',selection:'none',inspect:'public-list',count:s[id].length,cards:s[id].map(card=>cardView(card,id)),minCardPx:20,preferredCardPx:34,gap:0,padding:0,lift:0}))];
  const key=JSON.stringify(zones);if(key!==cardKey){if(kit.setView({revision:++cardRevision,zones,fullSync:true}))cardKey=key;}
  kit.setSelection('hand',selected?(selected.cards||[selected.card]).filter(c=>c!=null).map(c=>'d'+c):[]);
  for(const card of cards){const n=handAnchor(card);if(n){n.dataset.hand=String(card);n.classList.toggle('nw-ineligible',['respond','ability'].includes(s.phase)&&!ok.has(card));}}
  kit.refreshLayout();
 }
 function selectFief(i){if(flying||!state)return;const m=legalMoves(state).find(m=>m.fief===i&&['visit','swap','relocate','copy-ruler','arrange','permanent-join','fox-join'].includes(m.type));if(m)move(m);else describe(state.fiefs[i].id)}
 function listFiefs(){if(!state)return;const ms=legalMoves(state);setDialog('영지 목록',state.fiefs.map((f,i)=>{const m=ms.find(m=>m.fief===i&&['visit','swap','relocate','copy-ruler','arrange','permanent-join','fox-join'].includes(m.type));return '<section class="nw-fief-detail">'+artImage('fief',i)+(typeof f.id==='string'?artImage('character',E.character(f.id).slot-1):'')+'<b>'+f.target+' · '+esc(name(f.id))+' · ★'+f.stars+' · '+esc(info[f.status])+(f.spent?' · 소진':'')+'</b><p>'+esc(typeof f.id==='string'?abilityHelp(f.id):'')+'</p>'+(m?action(m,'영지 '+i+' 선택'):'')+'</section>'}).join(''))}
 try{map=mountGrid(mapHost,{bounds:{x:0,y:0,width:4,height:2},cellSize:128,minCellPixels:44,autoFocus:false,gestureEnabled:()=>!dead&&!flying&&!dialog.open,adapter:{validate:()=>false,commit:()=>false,inspect:p=>{if(p.x>=0&&p.x<4&&p.y>=0&&p.y<2)selectFief(p.y*4+p.x)}}});}catch(e){console.warn('Northwood grid SDK',e)}
 // Grid/camera and hit testing remain in BoardSpace. Adapt its single-line
 // SVG label to the three short fields of a Northwood fief; no new grid.
 function syncMap(){
  const s=state,items=s.fiefs.map((f,i)=>({x:i%4,y:Math.floor(i/4),label:String(f.target),color:i===s.current?'#8b713c':f.status==='friendly'?'#527a4a':f.status==='hostile'?'#744e47':'#3b5145'}));
  const key=JSON.stringify([items,s.fiefs.map(f=>[f.id,f.stars,f.status,f.spent])]);
  if(!map||key===mapKey)return;
  map.setBoard(items,{x:0,y:0,width:4,height:2},{preserveScale:mapKey!==null});
  const ns='http://www.w3.org/2000/svg';
  [...map.main.querySelectorAll('text')].forEach((node,i)=>{
   const f=s.fiefs[i];if(!f)return;
   const x=node.getAttribute('x'),y=Number(node.getAttribute('y'));
   node.replaceChildren();node.setAttribute('stroke-width','.8');node.setAttribute('pointer-events','none');
   const fields=[{text:name(f.id),offset:-39,size:20,color:'#fff5dc'},{text:String(f.target),offset:0,size:42,color:'#fff'},{text:'★ '+f.stars+' · '+(f.spent?'소진':info[f.status]),offset:39,size:17,color:'#ffe49b'}];
   for(const part of fields){const t=doc.createElementNS(ns,'tspan');t.setAttribute('x',x);t.setAttribute('y',String(y+part.offset));t.setAttribute('font-size',String(part.size));t.setAttribute('fill',part.color);t.textContent=part.text;node.append(t)}
   const title=doc.createElementNS(ns,'title');title.textContent=name(f.id)+' · 목표 '+f.target+' · 별 '+f.stars+' · '+info[f.status];node.append(title);
  });
  if(mapKey===null)map.reset();mapKey=key;
 }

 // One shared token view for the visit, ally availability and replacements.
 try{tokens=ctx.tokens?.mount?.(root,{definitions:[
 {type:'visit',kind:'marker',label:'현재 방문 영지',artKey:'token-marker-direction',size:22,material:'wood',fallback:{shape:'circle',color:'#e8bd64',glyph:'↓'}},
 {type:'ally',kind:'marker',label:'동료 사용 가능',artKey:'token-state-active',size:18,material:'wood',fallback:{shape:'circle',color:'#719956',glyph:'✓'}},
 {type:'spent',kind:'marker',label:'소진된 동료',artKey:'token-state-exhausted',size:18,material:'wood',fallback:{shape:'circle',color:'#82675b',glyph:'−'}},
 {type:'sub',kind:'marker',label:'대체 동료',artKey:'token-marker-first',size:18,material:'wood',fallback:{shape:'circle',color:'#b98b43',glyph:'↔'}}
 ],resolveAnchor:l=>q('[data-nw-token="'+l.zoneId+'"]')||root,onDiagnostic:code=>console.warn('Northwood token',code)})||null}catch{}
 function visitMarker(){if(!tokens)return;const s=state,zones=[{id:'visit',layout:'single'},...s.allies.map((_,i)=>({id:'ally-'+i,layout:'single'}))];const entries=s.allies.map((_,i)=>({id:'ally-status-'+i,type:s.used[i]?'spent':s.subs?.[i]!=null||s.extraSubs?.[i]?'sub':'ally',quantity:1,visibility:'public',location:{zoneId:'ally-'+i,slot:0},states:[],interactive:false}));if(s.current!=null)entries.push({id:'visiting',type:'visit',quantity:1,visibility:'public',location:{zoneId:'visit',slot:0},states:[],interactive:false});try{tokens.setView({revision:++tokenRevision,zones,tokens:entries},{animate:false})}catch{}}
 const legalResponse=c=>state?.phase==='respond'&&legalMoves(state).some(m=>m.type==='respond'&&m.card===c);
 try{drag=BoardDrag.mount(root,{selector:'.nw-hand .ba-card-hand-item',enabled:()=>!dead&&!flying&&state?.phase==='respond'&&!dialog.open,revision:()=>revision,keyboard:false,threshold:12,touchLift:0,source:el=>{const card=Number(el.dataset.hand);return legalResponse(card)?{id:'d'+card,card,label:cardLabel(card)}:null},target:p=>BoardDrag.hitDOM(root,p,'[data-nw-drop]')?{id:'response'}:null,targets:()=>[{id:'response'}],validate:(d,t)=>t.id==='response'&&legalResponse(d.card),ghost:(d,el)=>BoardDrag.visualClone(el),preview:(_d,t,v)=>q('.nw-response')?.classList.toggle('nw-drop-ready',!!t&&v.ok),highlightTargets:(_d,targets)=>q('.nw-response')?.classList.toggle('nw-drop-target',targets.some(t=>t.ok)),commit:(d,t)=>{if(t.id!=='response'||!legalResponse(d.card))return false;move({type:'respond',card:d.card},{dragged:true});return true},end:()=>{q('.nw-response')?.classList.remove('nw-drop-ready','nw-drop-target')},onError:e=>console.warn('Northwood drag',e)})}catch{}
 function role(n,id){if(n)ctx.ui?.role?.(n,id)}
 function skin(){for(const n of root.querySelectorAll('.nw-status,.nw-hud,.nw-controls'))role(n,'panel-standard');role(q('.nw-score'),'counter-score');role(dialog,'panel-modal');for(const n of root.querySelectorAll('[data-action],[data-start]'))role(n,'button-primary');for(const n of root.querySelectorAll('[data-rules],[data-special],[data-info],[data-options],[data-map],[data-fief-list],[data-deck],[data-inspect-hand],.ba-card-zone-browse,.ba-card-inspector-close'))role(n,'button-secondary');for(const n of root.querySelectorAll('.nw-ally button[data-ally]'))role(n,'panel-player');}
 function paintNumbers(){for(const n of root.querySelectorAll('[data-nw-number]')){const v=Number(n.dataset.nwNumber);if(Number.isFinite(v))ctx.numberMotion?.set?.(n,v,{tier:'text',image:false})}}
 function play(scene,args={}){try{Promise.resolve(fx?.play?.(scene,args)).catch(()=>{})}catch{}}
 function setDialog(title,html){dialog.innerHTML='<header><strong>'+esc(title)+'</strong><button data-close>닫기</button></header><div class="nw-dialogbody">'+html+'</div>';role(dialog,'panel-modal');role(dialog.querySelector('[data-close]'),'button-secondary');for(const n of dialog.querySelectorAll('[data-action]'))role(n,'button-primary');if(!dialog.open)dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close()}
 function action(m,t){const i=actions.push(m)-1;return '<button data-action="'+i+'">'+esc(t)+'</button>'}
 function artImage(group,i){const u=art(group,i);return u?'<img class="nw-art" src="'+esc(u)+'" alt="">':''}
 function describe(id){if(id==null)return;if(typeof id==='number'){setDialog('가판대',nodeCard(id).outerHTML);return}setDialog(name(id),artImage('character',E.character(id).slot-1)+'<p>'+esc(abilityHelp(id))+'</p>')}
 function abilityHelp(id){const sc=state?.scenario;if(sc==='summer-2'&&id==='claws-lady')return '카드 두 장 버리고 값의 차이만큼 뽑기';if(sc==='summer-2'&&id==='flowers-king')return '합이 9인 두 장을 함께 버리거나 득점';if(sc==='summer-4'&&id==='leaves-lady')return '미방문 통치자의 능력 복사';if(sc==='summer-4'&&id==='leaves-baron')return '우호 통치자의 능력 복사';if(sc==='spring-2'&&id==='flowers-lady')return '손패 장수와 같은 값의 카드로 사진 촬영'+(state.challenge?'':' 또는 버리기');return help[id]||''}
 function actionLabel(m){const names={begin:'방문 시작',reveal:'통치자 발언 공개',reverse:'대화 방향 전환',continue:'확인 / 종료',stop:'뽑기 종료',draw:'한 장 더 뽑기',fox:'여우 능력 사용', 'fox-draw-deck':'덱에서 한 장 뽑기','activate-character':'응답 캐릭터 능력 발동',concede:'포기 후 정산',next:'다음 영지',clear:'기존 동료 복귀','clear-extra':'기존 동료 복귀'};if(m.type==='capture-wild')return (m.pile==='scored'?'득점':'버림')+' 더미 야생 포획';if(m.type==='refresh')return '회복: '+name(E.active(state,m.slot));if(m.type==='suit')return suits[m.suit];if(m.id)return ({'choose-ruler':'통치자: ','choose-ally':'동료: ','roster-join':'합류: ','roster-remove':'제외: ','reserve-sub':'교체: '}[m.type]||'')+name(m.id);if(m.cards)return (m.type==='panda'?(m.pile==='scored'?'득점: ':'버림: '):'')+m.cards.map(cardLabel).join(' + ');if(m.card!=null)return ({photo:'사진 촬영: ',discard:'버리기: ','fox-store':'굴 보관: ','fox-draw-den':'굴에서 가져오기: ','fox-discard':'버림: ','market-trade':'가판대 '+m.fief+' 교환: ','den-setup':'굴에 넣기: ','pile-swap':(m.pile==='scored'?'득점':'버림')+' 더미 교환: '}[m.type]||'')+cardLabel(m.card);if(m.fief!=null)return '영지 '+m.fief+' · '+name(state.fiefs[m.fief].id);return names[m.type]||m.type}
 function chooseOptions(title,choices){if(!choices.length)return;setDialog(title,choices.map(m=>action(m,actionLabel(m))).join(''))}
 function pile(k,title){setDialog(title,state[k].length?'<div class="nw-pilegrid">'+state[k].slice().reverse().map(c=>'<span class="nw-minicard" style="--ink:'+colors[cardSuit(c)]+'">'+esc(cardLabel(c))+'</span>').join('')+'</div>':'<p>비어 있음</p>')}
 // The moving object is a single, fully styled snapshot. No scene-generated
 // second face, no implicit destination clone, no default 20px ghost.
 function flightRect(el){const r=el?.getBoundingClientRect?.();return r&&r.width>0&&r.height>0?{x:r.left,y:r.top,w:r.width,h:r.height}:null}
 function snapshot(el){if(!el)return null;const r=flightRect(el);if(!r)return null;try{const node=BoardDrag.visualClone(el);Object.assign(node.style,{position:'fixed',left:'0px',top:'0px',right:'auto',bottom:'auto',width:r.w+'px',height:r.h+'px',minWidth:'0',minHeight:'0',maxWidth:'none',maxHeight:'none',margin:'0',transform:'none',opacity:'1',visibility:'visible',boxSizing:'border-box',pointerEvents:'none'});node.removeAttribute('data-hand');return {node,rect:r}}catch{return null}}
 function face(el){if(!el)return null;return el.matches?.('.ba-card,.nw-card')?el:el.querySelector('.ba-card,.nw-card')||null}
 function pileSource(k){return face(k==='deck'?q('.nw-deck-visual'):q('[data-pile="'+k+'"]'))}
 function flightJob(from,to,{source=null,sound='card.slide',delay=0,hide=[]}={}){
  if(!flightFx?.on)return null;const target=face(to),r=flightRect(target);if(!from||!r)return null;
  const shot=source||snapshot(target);if(!shot)return null;
  return {from,to:r,node:shot.node,size:{w:shot.rect.w,h:shot.rect.h},scale:Math.min(r.w/shot.rect.w,r.h/shot.rect.h),fromScale:Math.min(1,from.w/shot.rect.w,from.h/shot.rect.h),sound,delay,hide:[target,...hide].filter(Boolean)};
 }
 function flyBatch(jobs){
  jobs=jobs.filter(Boolean);if(!jobs.length||!flightFx?.on||typeof flightFx.fly!=='function'||dead)return Promise.resolve();
  const epoch=++flightEpoch;flying=true;root.setAttribute('aria-busy','true');
  const concealed=new Map();
  // Hide all arrival faces synchronously, including later cards in a staggered deal.
  for(const j of jobs)for(const el of j.hide){if(!concealed.has(el))concealed.set(el,{count:0,opacity:el.style.opacity});concealed.get(el).count++;el.style.opacity='0'}
  const restore=j=>{for(const el of j.hide){const rec=concealed.get(el);if(rec&&--rec.count===0){el.style.opacity=rec.opacity;concealed.delete(el)}}};
  return Promise.allSettled(jobs.map(async j=>{try{
   if(j.delay)await flightFx.wait(j.delay);
   if(dead||epoch!==flightEpoch||!flightFx.on)return;
   flightFx.sfx?.(j.sound);
   await flightFx.fly({from:j.from,to:j.to,node:j.node,size:j.size,fromScale:j.fromScale,scale:j.scale,dur:300,arc:.12,spin:0,flip:false,hide:false,land:false,trail:false});
  }finally{restore(j)}})).finally(()=>{for(const [el,r] of concealed)el.style.opacity=r.opacity;concealed.clear();if(epoch===flightEpoch){flying=false;root.removeAttribute('aria-busy')}});
 }
 function dealHand(){const from=flightRect(pileSource('deck'));const jobs=handAnchors().map((el,i)=>flightJob(from,el,{sound:'card.deal',delay:i*65}));return flyBatch(jobs)}
 function move(m,{dragged=false}={}){
  if(dead||flying||!state||isOver(state)||!legalMoves(state).some(x=>JSON.stringify(x)===JSON.stringify(m)))return;
  const previous={phase:state.phase,score:state.scored.length,stars:state.stars,visits:state.visits,hand:state.hand.slice(),deck:state.deck.slice(),discard:state.discard.slice(),scored:state.scored.slice(),used:state.used.slice(),current:state.current};
  const fromPiles=Object.fromEntries(['deck','discard','scored'].map(k=>[k,flightRect(pileSource(k))]));
  applyMove(state,m,ctx.rng);
  const removedShots=new Map(previous.hand.filter(card=>!state.hand.includes(card)).map(card=>{const el=handAnchor(card);return [card,flightFx?.on?snapshot(face(el)):null]}));
  selected=null;slot=null;if(dialog.open)dialog.close();ctx.autosave?.(state);render();
  const response=q('.nw-response'),scoreTarget=q('[data-pile="scored"]'),discardTarget=q('[data-pile="discard"]');
  const added=state.hand.filter(card=>!previous.hand.includes(card)),removed=previous.hand.filter(card=>!state.hand.includes(card));
  const jobs=[];
  if(m.type==='reveal'){
   jobs.push(flightJob(fromPiles.deck,q('.nw-statement'),{sound:'card.draw'}));
  }else if(state.phase==='choose'&&previous.phase!=='choose'&&state.visits>=previous.visits){
   const from=flightRect(pileSource('deck'))||fromPiles.deck;
   handAnchors().forEach((el,i)=>jobs.push(flightJob(from,el,{sound:'card.deal',delay:i*65})));
  }else{
   if(m.type==='respond'){
    const shot=removedShots.get(m.card),pile=state.scored.includes(m.card)?scoreTarget:discardTarget;
    if(!dragged&&shot){const top=pile?.querySelector('.ba-card');jobs.push(flightJob(shot.rect,response,{source:shot,hide:top?[top]:[]}))}
    // A drag already moves its own ghost. Never launch a second flight for that card.
    else if(dragged)fx?.sfx?.('card.slam');
   }
   for(const card of removed){
    if(m.type==='respond'&&card===m.card)continue;
    const shot=removedShots.get(card);if(!shot)continue;
    const pile=state.scored.includes(card)?scoreTarget:state.discard.includes(card)?discardTarget:null;
    if(pile){const target=pile.querySelector('.ba-card');if(target)jobs.push(flightJob(shot.rect,target,{source:shot,delay:jobs.length*65}));}
   }
   for(const card of added){const from=previous.scored.includes(card)?fromPiles.scored:previous.discard.includes(card)?fromPiles.discard:fromPiles.deck;const el=handAnchor(card);jobs.push(flightJob(from,el,{sound:'card.draw',delay:jobs.length*65}));}
  }
  const animation=flyBatch(jobs);
  if(!jobs.some(Boolean)&&(m.type==='ability'||m.type==='activate-character'))play('powerUp',{el:m.slot==null?q('.nw-status'):q('[data-ally="'+m.slot+'"]')||q('.nw-allies')});
  else if(m.type==='refresh')play('heal',{el:q('[data-ally="'+m.slot+'"]')});
  if(state.current!==previous.current&&state.current!=null){const target=q('[data-nw-token="visit"]');if(target)play('cardAction',{el:target,kind:'grow',text:'방문',sound:false,power:1,eventId:'nw:visit:'+state.visits+':'+state.current})}
  const scoreDelta=state.scored.length-previous.score;
  const ended=isOver(state),completedRevision=revision;
  void animation.then(()=>{if(dead||revision!==completedRevision)return;
   const event='nw:'+completedRevision;
   if(m.type==='respond'){const won=state.scored.includes(m.card),target=(won?scoreTarget:discardTarget)?.querySelector('.ba-card')||response?.querySelector('.ba-card');if(target)play('cardAction',{el:target,kind:won?'trickWin':'trickLoss',sound:false,eventId:event+':trick',power:1});}
   if((m.type==='ability'||m.type==='activate-character')&&jobs.some(Boolean))play('cardAction',{el:q('[data-ally="'+m.slot+'"]')||q('.nw-allies'),kind:'grow',sound:false,eventId:event+':ability',power:1});
   if(scoreDelta&&m.type!=='next'){ctx.numberMotion?.popup?.(scoreTarget,scoreDelta,{kind:'score',art:true,size:25});fx?.sfx?.(scoreDelta>0?'coin':'res.loss')}
   if(state.visits>previous.visits){const won=state.last.won,delta=state.stars-previous.stars;play('cardAction',{el:q('.nw-status strong')||q('.nw-score'),kind:won?'foodCombo':'trickLoss',text:won?'목표 달성':'목표 미달',power:2,eventId:event+':visit'});if(delta)ctx.numberMotion?.popup?.(q('.nw-score'),delta,{kind:'score',art:true,size:34,prefix:'★ '});}
   if(ended&&!finished){finished=true;play(result(state).coop.won?'win':'lose',{el:root});ctx.finish?.(result(state))}
  });
 }
 function chooseCard(c){const a=legalMoves(state).filter(m=>m.card===c||m.cards?.includes(c));if(!a.length){kit.inspect('hand','d'+c);return}if(a.length===1){selected=a[0];render();return}chooseOptions('능력 대상 선택',a)}
 function render(){if(dead||!state)return;actions=[];revision++;table.hidden=false;fiefHost.hidden=false;handHost.hidden=false;const s=state,moves=legalMoves(s),f=s.current===null?null:s.fiefs[s.current],tr=f?E.trump(s):null;
 const delivery=s.scenario==='fall-2',goal=delivery?(s.challenge?6:5):s.difficulty,score=delivery?s.deliveries:s.stars;const cfg=scenarioById(s.scenario);q('.nw-hud').innerHTML='<span>방문 '+s.visits+'/'+(delivery&&s.challenge?7:8)+'</span><b class="nw-score">'+(delivery?'배송 ':'★ ')+'<span data-nw-number="'+score+'">'+score+'</span> / '+goal+'</b><button data-rules>규칙</button>';
 syncMap();
 q('.nw-status').innerHTML=(cfg?'<small>'+esc(cfg.name)+(s.challenge?' · 추가 도전':'')+'</small>':'')+'<span>'+esc(titles[s.phase]||s.phase)+'</span>'+(f?'<strong><span data-nw-token="visit"></span>'+esc(name(f.id))+' · '+symbols[tr]+' '+suits[tr]+' · '+(s.phase==='report'?s.last.score:E.visitScore(s))+' / '+f.target+(s.reverse?' ↑':'')+'</strong>':'')+(s.phase==='report'?'<b class="'+(s.last.won?'success':'failure')+'">'+(s.last.won?(delivery?'배송 성공':'설득 성공 ★ '+s.last.stars):'실패')+'</b>':'');

 q('.nw-allies').innerHTML=s.allies.map((_,i)=>{const id=E.active(s,i),c=E.character(id);return '<div class="nw-ally'+(s.used[i]?' used':'')+'" style="--ink:'+colors[c.suit]+'"><button data-ally="'+i+'">'+artImage('character',c.slot-1)+'<span class="nw-ally-heading"><b>'+symbols[c.suit]+' '+ranks[c.rank]+'</b><span class="nw-ally-token" data-nw-token="ally-'+i+'"></span></span><small>'+esc(s.used[i]?'사용 완료':abilityHelp(id))+'</small></button><button class="nw-info" data-info="'+i+'">ⓘ</button></div>'}).join('')+(s.scenario==='spring-3'?'<button data-special="den">여우 굴 '+s.den.length+'/4</button>':'')+(s.scenario==='spring-2'?'<button data-special="photos">사진 '+s.photos.length+'/8</button>':'')+(s.scenario==='winter-3'?'<button data-special="storage">보급 '+s.storage.length+'</button>':'')+(s.scenario==='fall-4'?'<button data-special="reserve">우호 '+s.reserve.length+'</button>':'')+(s.scenario==='winter-4'?'<button data-special="reserve">대기 동료 '+s.reserve.length+'</button>':'');
 q('.nw-handlabel').textContent='내 손패 '+s.hand.length+'장 · '+(s.phase==='respond'?'응답 카드 선택':s.phase==='ability'?'능력 대상 선택':'카드 확인');
 syncCards();
 let controls='';
 if(s.phase==='before'||s.phase==='reveal')controls=moves.filter(m=>['reveal','reverse','fox'].includes(m.type)).map(m=>action(m,actionLabel(m))).join('');
 if(['choose-rulers','choose-allies','choose-den'].includes(s.phase))controls='<button data-options="all">'+esc(titles[s.phase])+'</button>';
 if(s.phase==='arrange')controls='<span>영지 '+s.arrangeIndex+'에 놓을 통치자를 선택</span><button data-options="all">통치자 선택</button>';
 if(s.phase==='character-effect')controls=action(moves[0],'응답 캐릭터 능력 발동 · '+name(s.queuedAbility));
 if(s.phase==='substitute'){controls=moves.some(m=>m.type==='begin')?action({type:'begin'},'방문 시작'):'';if(moves.some(m=>['permanent-join','roster-join','roster-remove','fox-join','reserve-sub'].includes(m.type)))controls+='<button data-options="all">동료 합류 / 교체</button>'}
 if(s.phase==='report')controls=moves.map(m=>action(m,m.type==='concede'?'포기하고 정산':(s.visits===(delivery&&s.challenge?7:8)||delivery&&s.deliveries>=goal)?'최종 정산':'다음 영지')).join('');
 if(s.phase==='ability'){const p=s.pending;controls='<span>'+esc(p.kind==='discard'?'버릴 카드 '+p.remaining+'장':p.kind==='score-high'?'최고값 카드 득점 처리':p.kind==='pair9'?'합이 9인 카드 2장 선택':p.kind==='swap-ruler'?'교환할 영지 선택':p.kind==='exchange'?'교환할 손패 선택':p.kind==='peek'?'확인한 카드 순서 유지':p.kind==='sum-discard'?'버릴 카드 값의 합: '+p.remaining:p.kind==='repeat-exchange'?'남은 교환 '+p.remaining+'회':p.kind==='relocate'?'이동할 미방문 영지 선택':p.kind==='refresh'?'회복할 동료 선택':p.kind==='pile-swap'?'같은 값 카드 교환 또는 종료':'능력 대상 선택')+'</span>';if(s.peek.length)controls+='<div class="nw-peek">'+s.peek.map(label).join(' · ')+'</div>';controls+=moves.filter(m=>m.card==null&&!m.cards&&!['swap','relocate','copy-ruler'].includes(m.type)).map(m=>action(m,actionLabel(m))).join('');if(moves.length)controls+='<button data-options="all">가능한 대상</button>'}
 if(selected){controls+=action(selected,'확정 · '+actionLabel(selected));for(const card of selected.cards||[selected.card])if(card!=null)controls+='<button data-inspect-hand="'+card+'">카드 확대</button>'}
 q('.nw-controls').innerHTML=controls||'<span>'+esc(s.phase==='choose'?'미방문 영지를 눌러 이동':s.phase==='respond'?'카드를 선택하거나 응답 칸으로 끌어 놓아.':'')+'</span>';
 visitMarker();skin();paintNumbers();
 }
 function setup(){q('.nw-hud').innerHTML='<b>포 노스우드!</b>';q('.nw-status').innerHTML='<span>8개 영지의 통치자를 설득하세요.</span>';q('.nw-controls').innerHTML='<label>모드 <select data-mode><option value="full">정식판 · 24종</option><option value="intro">입문판 · 12종</option><option value="scenario">공식 시나리오 · 16종</option></select></label><label data-scenario-wrap hidden>시나리오 <select data-scenario>'+SCENARIOS.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.id+' · '+x.name)+'</option>').join('')+'</select></label><label data-challenge-wrap hidden><input type="checkbox" data-challenge> 추가 도전</label><label>난이도 <select data-difficulty><option value="16">일반 · 16점</option><option value="18">고급 · 18점</option><option value="20">완벽 · 20점</option></select></label><button data-start>시작</button>';table.hidden=true;fiefHost.hidden=true;handHost.hidden=true;const change=()=>{const active=q('[data-mode]').value==='scenario';q('[data-scenario-wrap]').hidden=!active;q('[data-challenge-wrap]').hidden=!active;q('[data-difficulty]').disabled=active;const cfg=scenarioById(q('[data-scenario]').value);q('.nw-status').textContent=active?cfg.name+' · '+cfg.summary+' / 도전: '+cfg.challenge:'8개 영지의 통치자를 설득하세요.'};q('[data-mode]').onchange=change;q('[data-scenario]').onchange=change;change();skin()}
 function click(e){if(flying||dead)return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('start'in d){if(!sdkReady)return;state=newGame({rng:ctx.rng,options:{mode:q('[data-mode]').value,scenario:q('[data-mode]').value==='scenario'?q('[data-scenario]').value:null,challenge:q('[data-challenge]').checked,difficulty:Number(q('[data-difficulty]').value)}});ctx.autosave?.(state);render();void dealHand();return}if(!state)return;if('fiefList'in d){listFiefs();return}if('map'in d){if(d.map==='reset')map?.reset();else map?.zoomBy(d.map==='in'?1.3:1/1.3);return}if('action'in d){const m=actions[Number(d.action)];if(m)move(m);return}if('options'in d){chooseOptions(titles[state.phase]||'선택',legalMoves(state));return}if('special'in d){if(d.special==='reserve'){setDialog('대기 동료',state.reserve.map(id=>'<p>'+esc(name(id))+' · '+esc(abilityHelp(id))+'</p>').join('')||'<p>없음</p>')}else pile(d.special,{den:'여우 굴',photos:'사진첩',storage:'보급 창고'}[d.special]);return}if('rules'in d){const cfg=scenarioById(state.scenario);setDialog(cfg?cfg.name:'게임 규칙','<p>목표 트릭 수와 정확히 같으면 별을 획득합니다. 같은 문양이 있다면 반드시 따라야 합니다. 일반 동료 능력은 발언 공개 전에 1명씩 사용합니다.</p>'+(cfg?'<p>'+esc(cfg.summary)+'</p><p>추가 도전: '+esc(cfg.challenge)+'</p>':''));return}if('inspectHand'in d){kit.inspect('hand','d'+Number(d.inspectHand));return}if('deck'in d){if(['before','reveal'].includes(state.phase))move({type:'reveal'});return}if('info'in d){describe(E.active(state,Number(d.info)));return}if('ally'in d){const i=Number(d.ally);if(state.phase==='substitute'){slot=i;const choices=legalMoves(state).filter(m=>m.slot===i);setDialog('동료 교체 · '+name(E.active(state,i)),choices.map(m=>action(m,actionLabel(m))).join('')||'<p>아직 사용할 수 있는 우호 통치자가 없습니다.</p>');return}const choices=legalMoves(state).filter(m=>['ability','trade','capture'].includes(m.type)&&m.slot===i);if(choices.length)setDialog('능력 사용 · '+name(E.active(state,i)),'<p>'+esc(abilityHelp(E.active(state,i)))+'</p>'+choices.map(m=>action(m,m.type==='trade'?'가판대 거래':m.type==='capture'?'야생 카드 포획':'기본 능력 사용')).join(''));else describe(E.active(state,i));return}/* CardKit owns hand activation. */}
 root.addEventListener('click',click);
 if(!ctx.resumeState){setup();q('[data-start]').disabled=true}else{table.hidden=true;fiefHost.hidden=true;handHost.hidden=true;q('.nw-status').textContent='게임 화면 불러오는 중'}
 void ready.then(results=>{if(dead)return;if(results.some(ok=>!ok)){q('.nw-status').textContent='공용 화면 스타일을 불러오지 못했어. 새로고침 후 다시 열어 줘.';return}sdkReady=true;
  if(ctx.resumeState){state=ctx.resumeState;E.assertState(state);render();map?.reset();kit.refreshLayout();if(isOver(state)){finished=true;ctx.finish?.(result(state))}}else q('[data-start]').disabled=false;
 });
 return {destroy(){dead=true;flightEpoch++;flightPortal.remove();root.removeEventListener('click',click);drag?.destroy?.();tokens?.destroy?.();map?.destroy?.();kit?.dispose?.();if(dialog.open)dialog.close();container.replaceChildren()}};
}
const CSS=String.raw`
.g-for-northwood [hidden]{display:none!important}.g-for-northwood .nw-controls select{max-width:100%;font-size:12px}.g-for-northwood .nw-allies{max-height:140px;overflow-y:auto}.g-for-northwood .nw-dialog{max-height:min(85dvh,700px);overflow:auto}.g-for-northwood .nw-dialogbody>button{min-height:44px}.g-for-northwood .nw-status small{font-size:10px}
.g-for-northwood{box-sizing:border-box;height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:0;overflow:hidden;padding:6px;display:grid;grid-template-rows:auto auto auto minmax(85px,1fr) auto auto minmax(80px,auto) auto;gap:5px;background:transparent;color:#fff5dc;font-family:var(--fk,system-ui);container-type:inline-size}
.g-for-northwood *{box-sizing:border-box;min-width:0}.g-for-northwood button,.g-for-northwood select{font:inherit;min-height:44px;cursor:pointer;color:inherit;background:#344d3d;border:1px solid #b6a87880;border-radius:7px;padding:4px}.g-for-northwood button:focus-visible{outline:2px solid #ffd96c}.g-for-northwood .nw-hud{display:flex;align-items:center;justify-content:space-between;padding-right:40px;gap:6px}.g-for-northwood .nw-hud b{font:800 19px var(--fd,system-ui);color:#f6d98a}
.g-for-northwood .nw-art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;opacity:.45}.g-for-northwood .nw-status{display:grid;justify-items:center;align-content:center;background:#162e24b0;border-radius:7px;padding:5px;gap:2px;text-align:center;font-size:12px}.g-for-northwood .nw-status strong{font:800 clamp(18px,5cqw,25px) var(--fd,system-ui);color:#ffe09a}.g-for-northwood .nw-status .success{color:#b7f6ad}.g-for-northwood .nw-status .failure{color:#ffb4a0}
.g-for-northwood .nw-table{display:flex;align-items:center;justify-content:center;gap:6px;min-height:0;overflow:hidden}.g-for-northwood .nw-statement,.g-for-northwood .nw-response{display:grid;place-items:center;height:100%;max-height:150px;aspect-ratio:5/7;border:1px dashed #b0af9290;border-radius:7px;font-size:10px;text-align:center;overflow:hidden}.g-for-northwood .nw-card{width:100%;height:100%;aspect-ratio:5/7;max-width:100%;border-radius:6px;background:#eee1bd center/100% 100%;border:2px solid var(--ink);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:3px;overflow:hidden}.g-for-northwood .nw-card strong{font:900 clamp(19px,6cqw,37px)/1 var(--fd,system-ui)}.g-for-northwood .nw-card span{font-size:clamp(18px,5cqw,33px);line-height:1}.g-for-northwood .nw-card img{height:26px;max-width:100%;object-fit:contain}.g-for-northwood .nw-card small{font-size:10px}.g-for-northwood .nw-pile,.g-for-northwood .nw-piles button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:44px;font-size:10px;overflow:hidden}.g-for-northwood .nw-pile b,.g-for-northwood .nw-piles b{font:800 18px var(--fd,system-ui);color:#f6d98a;z-index:1}.g-for-northwood .nw-piles{display:grid;gap:4px}
.g-for-northwood .nw-allies{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.g-for-northwood .nw-ally{position:relative;min-height:76px;display:grid;grid-template-rows:1fr auto}.g-for-northwood .nw-ally button:first-child{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;overflow:hidden;border:2px solid var(--ink);background:#d7c5a0;color:#223b2d;min-height:64px}.g-for-northwood .nw-ally b{font-size:12px;z-index:1}.g-for-northwood .nw-ally small{font-size:10px;line-height:1.2;z-index:1}.g-for-northwood .nw-ally.used button:first-child{opacity:.5}.g-for-northwood .nw-info{min-height:28px!important;font-size:11px}.g-for-northwood .nw-handlabel{font-size:11px;display:flex;align-items:center}.g-for-northwood .nw-hand{min-height:86px;max-height:180px;overflow-x:auto;overflow-y:hidden;display:flex;gap:3px;align-items:center;touch-action:pan-x}.g-for-northwood .nw-ineligible{opacity:.45}.g-for-northwood .nw-controls{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;min-height:44px;font-size:12px}.g-for-northwood .nw-controls button{flex:1 1 90px;background:#cbb17b;color:#1e3426;font-weight:800}.g-for-northwood .nw-peek{font-size:14px;color:#ffe29a}
.g-for-northwood .nw-dialog{width:min(92vw,480px);max-height:85dvh;background:#243c30;color:#f9edcf;border:1px solid #c3ad73;border-radius:12px;padding:12px}.g-for-northwood .nw-dialog::backdrop{background:#0009}.g-for-northwood .nw-dialog header{display:flex;justify-content:space-between;align-items:center;gap:6px}.g-for-northwood .nw-dialogbody{display:grid;gap:6px;overflow:auto}.g-for-northwood .nw-dialogbody .nw-art{position:static;max-height:180px;opacity:1}.g-for-northwood .nw-dialogbody .nw-card{max-width:140px;height:auto}.g-for-northwood .nw-pilegrid{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.g-for-northwood .nw-minicard{color:var(--ink);background:#eee1bd;border:1px solid var(--ink);border-radius:4px;padding:8px 3px;text-align:center}.g-for-northwood .nw-intro{max-width:400px;text-align:center;line-height:1.6}
@container(min-width:740px){.g-for-northwood .nw-table{gap:20px}.g-for-northwood .nw-statement,.g-for-northwood .nw-response{max-height:240px}.g-for-northwood .nw-allies{max-width:920px;width:100%;justify-self:center}.g-for-northwood .nw-ally button:first-child{min-height:95px}.g-for-northwood .nw-ally small{font-size:14px}.g-for-northwood .nw-hand{max-height:180px;justify-content:center}}

/* Only the game-specific host sizes remain. Card geometry, stack, focus,
   inspection, selection and grid/camera geometry belong to the SDKs. */
.g-for-northwood{background:transparent;grid-template-rows:auto auto auto minmax(90px,1fr) auto auto auto auto}
.g-for-northwood .nw-fiefs{display:flex;flex-direction:column;gap:2px;min-height:0}
.g-for-northwood .nw-map{height:clamp(116px,31cqw,150px);min-height:116px;position:relative}
.g-for-northwood .nw-map-controls{display:flex;gap:4px;justify-content:center}
.g-for-northwood .nw-map-controls button{min-height:44px;padding:2px 8px;font-size:11px}
.g-for-northwood .nw-table{min-height:90px}
.g-for-northwood .nw-pile{flex:0 0 56px;min-width:0;align-self:stretch}
.g-for-northwood .nw-deck-visual{height:54px;width:44px;position:relative}
.g-for-northwood .nw-piles{width:64px;flex:0 0 64px;min-height:0;gap:2px;align-self:stretch}
.g-for-northwood .nw-pile-top{height:100%;min-height:0}
.g-for-northwood .nw-statement,.g-for-northwood .nw-response{display:block;width:clamp(55px,23cqw,146px);height:100%;max-height:200px;aspect-ratio:auto;min-height:0}
.g-for-northwood .nw-hand{display:block;height:clamp(142px,44cqw,208px);min-height:0;max-height:none;overflow:hidden}
.g-for-northwood .ba-card-zone{width:100%;min-width:0;min-height:0}
.g-for-northwood .nw-hand .ba-card-zone-header{display:none}
.g-for-northwood .nw-hand .ba-card-zone-body,.g-for-northwood .nw-hand .ba-card-zone-hand{min-width:0}
.g-for-northwood button.ba-card-hand-item{min-height:0;padding:0;border:0;background:transparent;border-radius:0}
.g-for-northwood .nw-hand .ba-card-hand-item{touch-action:pan-x}
.g-for-northwood .nw-hand .nw-card strong{font-size:clamp(16px,25cqw,30px)}
.g-for-northwood .nw-hand .nw-card span{font-size:clamp(13px,21cqw,24px)}
.g-for-northwood .nw-hand .nw-card small{font-size:9px}
.g-for-northwood .nw-hand .nw-card img{height:20px}
.g-for-northwood .nw-ineligible{opacity:.45}
.g-for-northwood .nw-table .ba-card-zone-header{font-size:10px;gap:2px;padding:0}
.g-for-northwood .nw-table .ba-card-zone-browse{font-size:9px;min-height:20px;padding:1px}
.g-for-northwood .nw-pile-top .ba-card-zone-header{flex-wrap:wrap}
.g-for-northwood .nw-deck-visual .ba-card-zone-decor{width:32px;margin:auto}
.g-for-northwood .nw-pile-top .nw-card{padding:0;border-width:1px}
.g-for-northwood .nw-pile-top .nw-card strong{font-size:12px}.g-for-northwood .nw-pile-top .nw-card span{font-size:9px}.g-for-northwood .nw-pile-top .nw-card small{display:none}
.g-for-northwood .nw-status [data-nw-token],.g-for-northwood .nw-ally-token{display:inline-flex;vertical-align:middle;pointer-events:none}
.g-for-northwood .nw-ally-token{position:absolute;right:2px;top:2px;z-index:3}
.g-for-northwood .nw-response.nw-drop-target{border:2px dashed #e9ce8a}.g-for-northwood .nw-response.nw-drop-ready{border:2px solid #ffe397}
.g-for-northwood .nw-score{white-space:nowrap}
@container(min-width:740px){.g-for-northwood .nw-map{height:140px}.g-for-northwood .nw-hand{height:150px}.g-for-northwood .nw-piles{width:80px;flex-basis:80px}}
@media(max-height:700px){.g-for-northwood .nw-map{height:100px;min-height:100px}.g-for-northwood .nw-hand{height:136px}.g-for-northwood .nw-allies{max-height:90px}}

.g-for-northwood .nw-fief-detail{border-bottom:1px solid #b9b08b;padding:5px}
.g-for-northwood .nw-fief-detail .nw-art{width:48px;height:60px;object-fit:contain;vertical-align:middle}
.g-for-northwood .nw-table .ba-card-zone-header{min-height:18px}
.g-for-northwood .nw-deck-visual .ba-card-zone-decor{padding:2px 0 5px}
.g-for-northwood .nw-pile-top .ba-card-zone-empty{padding:2px;font-size:9px}
.g-for-northwood .nw-hand .ba-card-hand{height:100%;max-height:100%;touch-action:pan-x pan-y}
.g-for-northwood .nw-hand .ba-card-hand-item{touch-action:pan-x pan-y}
.g-for-northwood .nw-hand .ba-card-hand-item[data-hand]{touch-action:pan-x}
.g-for-northwood .nw-hand .ba-card-hand-item:not(.nw-ineligible){touch-action:none}
.g-for-northwood .nw-hand .ba-card-hand-item.ba-card-hand-selected{z-index:20}

/* Host geometry only. The SDK styles above own SVG, card and stack geometry. */
.g-for-northwood{width:100%;max-width:100%;height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));max-height:100dvh;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto minmax(92px,1fr) auto auto auto auto;overflow:hidden;align-content:stretch}
.g-for-northwood>.nw-fiefs,.g-for-northwood>.nw-table,.g-for-northwood>.nw-allies,.g-for-northwood>.nw-hand{min-width:0;min-height:0;max-width:100%}
.g-for-northwood .nw-map{flex:none;width:100%;height:clamp(102px,30cqw,154px);min-height:0;overflow:hidden;contain:layout paint size}
.g-for-northwood .nw-map>.bs-stage{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
.g-for-northwood .nw-map .bs-main{position:absolute;inset:0;width:100%;height:100%;max-width:100%;max-height:100%;display:block;overflow:hidden}
.g-for-northwood .nw-map .bs-mini{max-width:30%;max-height:65%;overflow:hidden}
.g-for-northwood .nw-fiefs{overflow:hidden}
.g-for-northwood .nw-map-controls{flex:none}
.g-for-northwood .nw-map-controls button{min-height:32px}
.g-for-northwood .nw-hand{height:clamp(132px,44cqw,194px);min-height:0;max-height:none;overflow:hidden}
.g-for-northwood .nw-hand>.ba-card-zone,.g-for-northwood .nw-hand .ba-card-zone-body,.g-for-northwood .nw-hand .ba-card-zone-hand{height:100%;min-height:0;width:100%;max-width:100%}
.g-for-northwood .nw-table{overflow:hidden;min-height:0;align-items:center}
.g-for-northwood .nw-statement,.g-for-northwood .nw-response{height:min(100%,190px);flex:0 1 clamp(58px,23cqw,146px);overflow:hidden}
.g-for-northwood .nw-piles{display:grid;grid-template-rows:repeat(2,minmax(0,1fr));height:100%;max-height:190px;overflow:hidden}
.g-for-northwood .nw-pile-top{min-height:0;overflow:auto}
.g-for-northwood .nw-deck-visual{height:82px;width:50px}
.g-for-northwood .nw-allies{max-height:112px;overflow:auto}
.g-for-northwood .nw-controls{min-height:40px}
@container(min-width:740px){.g-for-northwood .nw-map{height:170px}.g-for-northwood .nw-hand{height:156px}.g-for-northwood .nw-allies{max-height:120px}}
@media(max-height:730px){.g-for-northwood{gap:3px;padding:3px;grid-template-rows:auto auto auto minmax(70px,1fr) auto auto auto auto}.g-for-northwood .nw-map{height:94px}.g-for-northwood .nw-map-controls button{min-height:28px}.g-for-northwood .nw-hand{height:124px}.g-for-northwood .nw-allies{max-height:88px}.g-for-northwood .nw-ally button:first-child{min-height:54px}.g-for-northwood .nw-info{min-height:24px!important}}
@media(max-height:520px){.g-for-northwood{overflow-y:auto;grid-template-rows:auto auto auto minmax(80px,1fr) auto auto auto auto}.g-for-northwood .nw-map{height:90px}.g-for-northwood .nw-hand{height:90px}}

/* Fit all eight territories and keep each of the three labels inside its cell. */
.g-for-northwood .nw-map{height:clamp(158px,46cqw,212px);min-height:0}
.g-for-northwood .nw-map .bs-main text{font-family:var(--fk,system-ui);font-weight:700;pointer-events:none}
.g-for-northwood .nw-map .bs-main tspan{dominant-baseline:central;text-anchor:middle}
@container(min-width:740px){.g-for-northwood .nw-map{height:220px}}
@media(max-height:730px){.g-for-northwood .nw-map{height:158px}.g-for-northwood .nw-hand{height:124px}.g-for-northwood .nw-allies{max-height:82px}}
@media(max-height:600px){.g-for-northwood{overflow-y:auto;grid-template-rows:auto auto auto minmax(85px,1fr) auto auto auto auto}.g-for-northwood .nw-map{height:158px}}

/* Noninteractive status tokens do not need the engine's 44px touch footprint.
   Reserve an inline header slot instead of overlaying the description. */
.g-for-northwood .nw-ally button[data-ally]{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;gap:3px;min-height:76px;padding:4px 5px;overflow:hidden}
.g-for-northwood .nw-ally-heading{display:flex;align-items:center;justify-content:space-between;gap:2px;flex:none;position:relative;z-index:1;min-height:20px}
.g-for-northwood .nw-ally-heading b{white-space:normal;overflow-wrap:anywhere;line-height:1.15;font-size:clamp(10px,3cqw,14px);text-align:left}
.g-for-northwood .nw-ally-token{position:static;display:inline-flex;align-items:center;justify-content:center;flex:0 0 18px;width:18px;height:18px;overflow:hidden;pointer-events:none}
.g-for-northwood .nw-ally-token .ba-token:not(g){width:18px;height:18px;min-width:0;min-height:0;flex:none;display:block}
.g-for-northwood .nw-ally-token .ba-token-visual,.g-for-northwood .nw-ally-token .ba-token-piece:not(g){width:18px;height:18px;min-width:0;min-height:0}
.g-for-northwood .nw-ally-token .ba-token-fallback{font-size:11px}
.g-for-northwood .nw-ally button[data-ally]>small{display:block;white-space:normal;overflow-wrap:anywhere;word-break:keep-all;line-height:1.3;font-size:clamp(10px,2.7cqw,13px);text-align:left;max-width:100%;flex:none}
.g-for-northwood .nw-ally.used button[data-ally]{opacity:1}
.g-for-northwood .nw-ally.used button[data-ally]>small{opacity:.7}
.g-for-northwood .nw-allies{align-items:start;max-height:140px;overflow-y:auto}
@media(max-height:730px){.g-for-northwood .nw-allies{max-height:110px}.g-for-northwood .nw-ally button[data-ally]{min-height:64px}}

`;
export {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount};
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount};
