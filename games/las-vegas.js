import {BoardDrag} from '../src/board-drag.js';
import * as C from './las-vegas-engine.js';
import * as R from './las-vegas-royale.js';
import {TILE_NAMES,closedFace,BOX_VALUES,ENTRY_TRACK} from './las-vegas-tiles.js';
import {createVegasDice,boardDie} from './las-vegas-dice.js';
import {createCardRenderer} from '../src/card-renderer.js';
export const meta={id:'las-vegas',name:'라스베가스',version:'0.2.0',compatVersion:1,players:{min:2,max:5},minutes:30,autosave:{schema:1}};
const E=s=>s.mode==='royale'?R:C;
export const newGame=o=>o.options?.mode==='royale-special'?R.newGame({...o,options:{...o.options,mode:'royale',specialTiles:'random',bankChange:'digital'}}):o.options?.mode==='royale'?R.newGame(o):C.newGame(o);
export const currentSeat=s=>E(s).currentSeat(s),isOver=s=>E(s).isOver(s),legalMoves=s=>E(s).legalMoves(s),applyMove=(s,m,rng)=>E(s).applyMove(s,m,rng),botChoose=(s,t,rng,o)=>E(s).botChoose(s,t,rng,o),result=s=>E(s).result(s),viewFor=(s,i)=>E(s).viewFor(s,i);
const COLORS=['#bd3e51','#367fcd','#279b72','#b78529','#9b60cc','#a8adb4'];
const MONEY=['#c6c8a5','#78b9a2','#a4b485','#8ab2b9','#a2a2dc','#be9dca','#dca5be','#d2a58c','#d4b883','#e8cd8b'];
const PIPS=['','⚀','⚁','⚂','⚃','⚄','⚅'];
const MODES={'classic':'클래식','classic-plus':'클래식 + 중립','royale':'로얄 입문','royale-special':'로얄 특수 · 내부 검수'};
const NAMES=['MIRACLE','KINGS','MARINA','PLAZA','CLEOPATRA','SUNSET'];
const CLASSIC_NAMES=['골드마인','팔라조','미라클','오아시스','스핑크스','쇼홀'];
const CASINO_COLORS=['#e8b33d','#e28542','#bf75e0','#eb6451','#38c7cb','#6699f0'];
const money=v=>'$'+v.toLocaleString('en-US');
const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
export function mount(container,ctx){
 const root=document.createElement('section');root.className='g-las-vegas';container.append(root);
 const style=document.createElement('style');style.textContent=CSS;root.append(style);
 const body=document.createElement('div');body.className='lv-body';root.append(body);
 const fx=ctx.fx?.scope?.(root),dice=createVegasDice({ctx,fx});
 const me=ctx.players.findIndex(p=>p.human),human=me<0?0:me;
 let s=ctx.resumeState?clone(ctx.resumeState):null,dead=false,busy=false,paused=false,timer=null,shownRoll=null,help=false,log=[],speech='',speechTimer=null,rollTimer=null,handles=[],tokenHandles=[],finished=false,overlaySeat=null,powerPanel=false,boxMask=1,boxSerial=-1;
 const name=i=>ctx.players[i]?.name||(i===ctx.players.length+1?'회색':'중립');
 const el=(tag,cls='',txt)=>{const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e};
 const button=(txt,fn,cls='')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
 const art=(g,i=1)=>{const a=ctx.artAt?.(g)??ctx.art?.(g),v=a?.[i-1];return typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(v)?v:null};
 const backdrop=art('bg');if(backdrop)root.style.backgroundImage='linear-gradient(#09281b33,#09281b66),url("'+backdrop+'")';
 const defs=Array.from({length:10},(_,i)=>({id:'note-'+(i+1),aspect:{width:2.2,height:1},renderer:'layers',label:money((i+1)*10000),fallback:{label:money((i+1)*10000),color:MONEY[i]},layers:[{id:'art',kind:'art',rect:[0,0,1,1],art:{group:'bill-frame',slot:i+1}},{id:'value',kind:'icon',rect:[.06,.19,.88,.62],text:money((i+1)*10000)}]}));
 const renderer=createCardRenderer({document:root.ownerDocument,definitions:defs,backs:[{id:'wallet',aspect:{width:2.2,height:1},art:{group:'bill-back',slot:1},label:'◆',color:'#36314c'}],resolveArt:ref=>art(ref.group,ref.slot)});
 const glyphCache=new Map();
 function paintBillGlyphs(node,value){
 const layer=node.querySelector('.ba-card-layer-icon');if(!layer)return;
 const dollar=art('bill-glyph',12),chars=(dollar?'$':'').concat(value.toLocaleString('en-US')).split(''),urls=chars.map(ch=>ch==='$'?dollar:art('bill-glyph',ch===','?11:Number(ch)+1));if(urls.some(x=>!x))return;
 const key=chars.join('');let pending=glyphCache.get(key);
 if(!pending){pending=Promise.all(urls.map(u=>{const im=new Image();im.src=u;return im.decode().then(()=>u)}));glyphCache.set(key,pending);}
 pending.then(()=>{if(!node.isConnected)return;const row=el('span','lv-bill-glyphs');row.setAttribute('aria-hidden','true');if(!dollar)row.append(el('span','lv-bill-dollar','$'));
 urls.forEach((u,i)=>{const im=el('img','lv-bill-glyph'+(chars[i]===','?' lv-bill-comma':chars[i]==='$'?' lv-bill-dollar-image':''));im.alt='';im.draggable=false;im.src=u;row.append(im);});
 layer.replaceChildren(row);layer.dataset.billGlyphs='1';}).catch(()=>{});
 }
 const note=(b,back=false)=>{const h=renderer.render(back?{id:b.id,face:'back',backKey:'wallet'}:{id:b.id,face:'front',definitionId:'note-'+b.value/10000});handles.push(h);h.element.classList.add('lv-note');h.element.dataset.bill=b.id;if(!back)paintBillGlyphs(h.element,b.value);return h.element};
 const play=(id,args)=>{try{return Promise.resolve(fx?.play?.(id,args)).catch(()=>{});}catch{return Promise.resolve();}};
 const record=t=>{log.push(t);if(log.length>120)log.shift()};
 function speak(i,key,text){const p=ctx.players[i];if(!p||p.human||p.remote)return;const eventId='lv:'+s.serial+':'+i+':'+key;const line=ctx.dialogue?.say?.(i,key,{eventId,fallback:key})??(!ctx.dialogue?.say?text:null);if(!line)return;record(name(i)+': '+line);overlaySeat=i;speech=line;paintSpeech();clearTimeout(speechTimer);speechTimer=setTimeout(()=>{speech='';overlaySeat=null;paintSpeech();},ctx.readMs?.(line)??3500);}
 function paintSpeech(){const a=root.querySelector('.lv-speech');if(a){a.textContent=speech?name(overlaySeat)+': '+speech:'';a.hidden=!speech;}}
 function fit(){if(dead)return;const v=window.visualViewport;root.style.setProperty('--lv-h',Math.max(280,Math.floor((v?v.height+v.offsetTop:innerHeight)-root.getBoundingClientRect().top))+'px');}
 function clear(){tokenHandles.forEach(h=>h.destroy());tokenHandles=[];handles.forEach(h=>h.dispose());handles=[];body.replaceChildren();}
 function seat(i){const p=el('div','lv-player'+(s.seat===i?' lv-active':''));p.dataset.seat=i;p.style.setProperty('--seat',COLORS[i]);const a=el('span','lv-avatar');try{const avatar=ctx.avatar?.(i,25);if(avatar?.nodeType===1)a.append(avatar);else a.textContent=name(i).slice(0,1)}catch{a.textContent=name(i).slice(0,1)}const info=el('div','lv-person');info.append(el('b','',name(i)),el('small','', '🎲 '+(s.remaining[i].own+s.remaining[i].neutral+(s.remaining[i].big||0))+' · '+s.wallets[i].length+'장'));if(s.chips){const chip=el('span','lv-chip','◉ '+s.chips[i]);chip.dataset.chips=i;info.append(chip);}p.append(a,info);const w=el('div','lv-wallet');w.dataset.wallet=i;for(const b of s.wallets[i].slice(-2))w.append(note(b,i!==human));p.append(w);return p;}
 function render(animate=false){
 if(dead)return;clear();fit();
 if(!s){const setup=el('div','lv-setup');setup.append(el('h2','','게임 모드'));for(const [m,label] of Object.entries(ctx.developmentSpecial?{...MODES,'royale-special':'로얄 특수 · 내부 검수'}:MODES)){const b=button(label,()=>{s=newGame({players:ctx.players,options:m==='royale-special'?{mode:'royale',specialTiles:'random',bankChange:'digital'}:{mode:m},rng:ctx.rng});save();render();schedule();});b.disabled=m==='classic-plus'&&ctx.players.length===5;setup.append(b);}body.append(setup);return;}
 const top=el('div','lv-top');top.append(el('b','',(s.specialTiles?'로얄 특수 · 내부 검수':MODES[s.mode])+' · '+s.round+'/'+(s.mode==='royale'?3:4)+' R'),button(paused?'재개':'Ⅱ',()=>{paused=!paused;render();schedule()}),button('기록 / 규칙',()=>{help=!help;render();schedule()}));body.append(top);
 const seats=el('div','lv-seats');seats.style.setProperty('--seats',s.players.length);s.players.forEach((_,i)=>seats.append(seat(i)));body.append(seats);
 if(s.chips&&ctx.tokens?.mount)for(const node of seats.querySelectorAll('[data-chips]')){const i=+node.dataset.chips;let h;try{h=ctx.tokens.mount(node,{definitions:[{type:'pass-chip',kind:'chip',label:'패스 칩',artKey:'token-chip-casino',size:13,stack:'compact',fallback:{color:'#d6af54',shape:'circle',glyph:'$'}}]});node.textContent='';h.setView({revision:s.serial,zones:[{id:'chips',layout:'compact'}],tokens:[{id:'chips-'+i,type:'pass-chip',quantity:s.chips[i],owner:i,location:{zoneId:'chips',slot:0},visibility:'public'}]},{animate:false});tokenHandles.push(h);}catch{h?.destroy();node.textContent='◉ '+s.chips[i];}}
 const board=el('div','lv-board');const valid=legalMoves(s),can=!busy&&!paused&&!help&&s.seat===human&&s.phase==='place';
 s.casinos.forEach(c=>{const b=button('',()=>act({type:'place',face:c.face}),'lv-casino');b.dataset.casino=c.face;const closed=closedFace(s)===c.face;b.classList.toggle('lv-closed',closed);b.disabled=!can||!valid.some(x=>x.type==='place'&&x.face===c.face);b.style.setProperty('--casino',CASINO_COLORS[c.face-1]);const pic=art('casino',c.face),label=(s.mode==='royale'?NAMES:CLASSIC_NAMES)[c.face-1];
 b.setAttribute('aria-label',c.face+'번 '+label);const head=el('div','lv-casino-title'),plaque=el('div','lv-plaque'),fallbackTitle=el('span','lv-plaque-fallback',PIPS[c.face]+' '+label);plaque.append(fallbackTitle);
 if(pic){const img=el('img','lv-casino-art');img.alt='';img.draggable=false;img.onload=()=>{plaque.classList.add('lv-art-ready');fallbackTitle.hidden=true;};img.onerror=()=>img.remove();img.src=pic;plaque.append(img);}
 head.append(plaque);head.append(el('span','lv-casino-name',label));if(closed)head.append(el('span','lv-closed-tag','폐쇄'));b.append(head);const special=s.tiles?.find(t=>t.face===c.face);if(special){const badge=el('div','lv-special',special.id+' · '+TILE_NAMES[special.id]);badge.title=TILE_NAMES[special.id];if(special.id==='E1')badge.append(el('small','','트랙 '+special.track));if(special.id==='A2')badge.append(el('small','',money(special.jackpot)));if(special.id==='D2'&&special.powerOwner!==null)badge.append(el('small','',name(special.powerOwner)));if(special.id==='G2')badge.append(el('small','',special.side.map((ds,i)=>ds.length?name(i)+':'+ds.length:null).filter(Boolean).join(' / ')));b.append(badge);const pieces=el('div','lv-tile-pieces');
 const marker=(label,owner=null)=>{const e=el('span','lv-marker',label);if(owner!==null)e.style.setProperty('--marker',COLORS[owner]||COLORS[5]);return e};
 if(special.id==='A1')for(let i=0;i<3;i++)pieces.append(marker('✊'));
 if(special.id==='E1')ENTRY_TRACK.forEach((v,i)=>{const e=marker(i===special.track?'●':v===0?'·':v<=20000?'◉':'$');if(i===special.track)e.classList.add('lv-current');pieces.append(e)});
 if(special.id==='C1')pieces.append(marker('✋',special.highFiveOwner));
 if(special.id==='F1')for(const count of special.clusters)pieces.append(marker('■'.repeat(count)));
 if(special.id==='F2')for(let i=0;i<9;i++)pieces.append(marker(special.usedSlots.includes(i)?'■':'□'));
 if(special.id==='E2')special.bar.forEach((ds,i)=>ds.forEach(d=>pieces.append(marker(d.big?'◆':'■',i))));
 if(special.id==='G1')for(let i=0;i<6;i++)pieces.append(marker('▰'));
 if(special.id==='H1')special.nice.forEach((x,i)=>pieces.append(marker(PIPS[i+1],x?.seat??null)));
 if(special.id==='H2')pieces.append(marker(special.park?'◆':'□',special.park?.seat??null));
 if(pieces.children.length)b.append(pieces);}const notes=el('div','lv-notes');const settlement=s.settlement?.find(x=>x.face===c.face);const bills=s.phase==='review'?[...(settlement?.awards??[]).map(a=>a.bill),...(settlement?.left??[])].sort((a,b)=>b.value-a.value):c.bills;for(const bill of bills)notes.append(note(bill));b.append(notes);const pile=el('div','lv-pile');c.counts.forEach((n,i)=>{if(!n)return;const g=el('div','lv-dicegroup');g.dataset.owner=i;g.style.setProperty('--seat',COLORS[i>=s.players.length?5:i]);if(settlement?.eliminated.includes(i))g.classList.add('lv-eliminated');const pieces=c.pieces?.[i]??Array.from({length:n},()=>({face:c.face}));for(const d of pieces){const die=boardDie(d.face??c.face,COLORS[i>=s.players.length?5:i],!!d.big);g.append(die);}g.title=name(i)+' '+n+'점';pile.append(g);});b.append(pile);board.append(b);});body.append(board);body.append(seats);
 const tray=el('div','lv-tray'),fallback=el('div','lv-fallback lv-roll-summary');tray.setAttribute('aria-label','현재 주사위 결과');const trayArt=art('dice-tray');if(trayArt){tray.style.backgroundImage='linear-gradient(#081e1444,#081e1444),url('+JSON.stringify(trayArt)+')';tray.style.backgroundSize='cover';tray.style.backgroundPosition='center';}for(let face=1;face<=6;face++){const sameFace=s.rolled.filter(d=>d.face===face);if(!sameFace.length)continue;const group=el('div','lv-roll-group');group.dataset.face=face;group.dataset.lvDrag=face;group.setAttribute('role','group');group.setAttribute('aria-label',face+'눈 '+sameFace.length+'개');for(const d of sameFace)group.append(boardDie(d.face,d.neutral?COLORS[5]:COLORS[s.seat],!!d.big));fallback.append(group);}if(!s.rolled.length)fallback.append(el('span','lv-roll-hint',s.phase==='review'?'정산 완료':'주사위 대기'));tray.append(fallback);body.append(tray);
 const action=el('div','lv-actions'),status=el('div','lv-status',s.phase==='review'?'라운드 정산 완료':isOver(s)?'최종 결과':name(s.seat)+' · '+(s.phase==='roll'?'주사위 굴리기':'카지노 선택'));action.append(status);
 if(isOver(s)){if(s.bankIssues?.length)action.append(el('strong','lv-bank-warning','미해결 은행 지급 '+s.bankIssues.length+'건'));action.append(button('최종 결과',finish));const final=el('div','lv-final');for(const p of result(s).ranking){const n=el('span','',money(p.score));const label=el('b','',p.rank+'위 '+name(p.seat));if(s.chips)label.append(el('small','lv-tie-detail','지폐 '+p.moneyCards+'장 · 칩 '+p.chips+'개'));final.append(label,n);try{ctx.numberMotion?.bind(n,'lv-final-'+p.seat,p.score,{tier:'standard',semanticRole:'score-total',prefix:'$',minDigits:5,popup:false})}catch{}}action.append(final);}
 else if(s.phase==='review')action.append(button(s.round===(s.mode==='royale'?3:4)?'최종 정산':'다음 라운드',()=>act({type:'next'})));
 else if(s.seat===human&&s.phase!=='tile'){if(s.phase==='roll'){action.append(button('주사위 굴리기',()=>act({type:'roll'})));if(valid.some(m=>m.type==='power'))action.append(button('POWER PLAY',()=>{powerPanel=true;render();}));}else{const choices=el('div','lv-choices');for(const m of valid)choices.append(button(m.type==='pass'?'◉ 패스':m.type==='reroll'?'다시 굴리기':PIPS[m.face],()=>act(m)));action.append(choices);}}
 body.append(action);
 if(!help&&!busy&&s.seat===human&&(s.phase==='tile'||powerPanel)){
 const panel=el('div','lv-tile-choice');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','특수 카지노 선택');const p=s.pendingTile;
 panel.append(el('h3','',p?TILE_NAMES[p.tile]:'Power Play'));
 if(p?.dice)panel.append(el('p','lv-extra-dice',p.dice.map(d=>PIPS[d]).join(' ')));
 if(p?.step==='guess')panel.append(el('p','','상대가 숨긴 토큰 수를 맞혀.'));
 if(p?.step==='hide')panel.append(el('p','','숨길 토큰 수를 선택해.'));
 if(p?.step==='close')panel.append(el('p','','폐쇄할 카지노를 선택해.'));if(p?.step==='box-split')panel.append(el('p','','보상 토큰을 두 더미로 나누어 줘.'));if(p?.step==='box-pick')panel.append(el('p','','뒤집힌 두 더미 중 하나를 선택해.'));if(p?.step==='higher-lower')panel.append(el('p','','현재 합계 '+p.dice.reduce((a,b)=>a+b,0)+' · 단계 '+p.level));
 const choices=el('div','lv-tile-buttons');
 if(p?.step==='box-split'){
 if(boxSerial!==s.serial){boxSerial=s.serial;boxMask=1;}
 const paint=()=>{choices.replaceChildren();for(const group of [0,1]){const pile=el('div','lv-box-pile');pile.append(el('b','','더미 '+(group+1)));BOX_VALUES.forEach((v,i)=>{if(Number(!(boxMask&(1<<i)))!==group)return;const chip=button(v===0?'$0':v===20000?'◉ ◉':money(v),()=>{if(i===0)return;boxMask^=1<<i;paint()},'lv-box-token');chip.disabled=i===0;pile.append(chip)});choices.append(pile);}const confirm=button('두 더미 분할 확정',()=>act({type:'tile',action:'box-split',mask:boxMask}));confirm.disabled=!valid.some(m=>m.mask===boxMask);choices.append(confirm);};paint();
 }else if(p?.step==='box-pick'){
 for(const m of valid){const pick=button('',()=>act(m),'lv-box-pile');pick.append(el('b','',moveLabel(m)));const cards=el('div','lv-box-backs');for(let i=0;i<p.sizes[m.pile];i++)cards.append(el('span','lv-box-back','A/B'));pick.append(cards);choices.append(pick);}
 }else for(const m of valid.filter(m=>m.type==='tile'||m.type==='power'))choices.append(button(moveLabel(m),()=>{powerPanel=false;act(m)}));
 panel.append(choices);if(powerPanel)panel.append(button('닫기',()=>{powerPanel=false;render()}));body.append(panel);
 }
 const bubble=el('div','lv-speech');body.append(bubble);paintSpeech();
 if(help){const panel=el('div','lv-help');panel.append(button('닫기',()=>{help=false;render();schedule()}),el('h3','','규칙 및 기록'),el('p','','같은 눈의 주사위를 모두 배치. 동률은 전원 탈락. 로얄 대형 주사위는 2개 가치, 칩은 패스 또는 종료 시 $10,000.'));if(s.specialTiles)panel.append(el('p','','특수판 잔돈 보완: 원본 지폐로 정확히 지급할 수 없을 때에만 동일 가치의 디지털 지폐로 교환한다. 최종 동점은 실제 보유한 지폐와 칩의 합계 개수로 판단한다.'));const wallet=el('div','lv-detail');wallet.append(el('h4','','내 지폐'));for(const bill of s.wallets[human])wallet.append(note(bill));panel.append(wallet);for(const t of log.slice().reverse())panel.append(el('p','',t));body.append(panel);}
 const roll=s.phase==='place'?s.rolled:[];const specs=roll.map((d,i)=>({id:i,type:'d6',result:d.face,color:d.neutral?COLORS[5]:COLORS[s.seat],ink:'#fff',style:'pips',material:'resin',size:d.big ? .43 : .34}));
 const key='lv:'+s.serial;const fresh=animate&&key!==shownRoll&&specs.length>0;shownRoll=key;
 const motion=fresh&&!ctx.fast&&fx?.on!==false;
 if(motion){
 const modal=el('div','lv-roll-modal');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','주사위 굴리기');const box=el('div','lv-roll-box');box.append(el('strong','lv-roll-heading',name(s.seat)+' · 주사위 '+specs.length+'개'));const stage=el('div','lv-roll-stage'),backup=el('div','lv-roll-backup');for(const d of roll)backup.append(boardDie(d.face,d.neutral?COLORS[5]:COLORS[s.seat],!!d.big));stage.append(backup);box.append(stage,el('span','lv-roll-caption','주사위를 굴리는 중…'));modal.append(box);body.append(modal);
 busy=true;fallback.classList.add('lv-roll-concealed');
 const done=()=>{if(dead)return;const canvas=modal.querySelector('canvas');if(canvas){root.dataset.lvLastPhysics=canvas.dataset.lvPhysics||'';root.dataset.lvLastPlanner=canvas.dataset.dicePlanner||'';}box.querySelector('.lv-roll-caption').textContent='굴림 완료';clearTimeout(rollTimer);rollTimer=setTimeout(()=>{if(dead)return;busy=false;render();schedule();},420);};
 const attached=dice.attach(backup,specs,{key,animate:true,label:roll.map(d=>(d.big?'대형 ':'')+d.face).join(' · '),onSettled:done});
 if(!attached){modal.remove();fallback.classList.remove('lv-roll-concealed');busy=false;}
 }else{dice.attach(fallback,[],{key});}
 
 root.querySelectorAll('.lv-top button,.lv-casino,.lv-choices button,.lv-actions button').forEach(b=>{if(busy)b.disabled=true});
 }
 const dragStyle=el('style');dragStyle.textContent='.g-las-vegas .lv-roll-group[data-lv-drag]{touch-action:none;cursor:grab;user-select:none}.g-las-vegas .lv-drag-target{outline:3px solid #ffe9a0!important;outline-offset:-3px}.g-las-vegas .lv-roll-group.ba-drag-source{opacity:.4}';root.append(dragStyle);
 const dragAllowed=()=>!!s&&!dead&&!busy&&!paused&&!help&&!powerPanel&&s.seat===human&&s.phase==='place';
 const dragTargets=t=>dragAllowed()?legalMoves(s).filter(m=>m.type==='place'&&m.face===t.face):[];
 const dragMaster=BoardDrag.mount(root,{
  selector:'.lv-roll-group[data-lv-drag]',enabled:dragAllowed,revision:()=>s?.serial,anchor:'center',touchLift:25,
  source:n=>{const face=+n.dataset.lvDrag,dice=s.rolled.filter(d=>d.face===face);return dice.length&&dragTargets({face}).length?{face,dice:dice.map(d=>({...d})),seat:s.seat,label:face+'눈 '+dice.length+'개'}:null},
  ghost:t=>{const g=el('div');g.style.cssText='display:grid;grid-template-columns:repeat('+Math.min(t.dice.length,4)+',1fr);align-content:center;gap:2px;width:100%;height:100%';for(const d of t.dice){const n=boardDie(d.face,d.neutral?COLORS[5]:COLORS[t.seat],!!d.big);n.style.cssText='display:block;width:100%;height:auto;aspect-ratio:1;'+(d.big?'transform:scale(1.16)':'');g.append(n)}return g},
  ghostSize:t=>({width:Math.min(4,t.dice.length)*34,height:Math.ceil(t.dice.length/4)*34}),
  target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-casino]');return n?{face:+n.dataset.casino}:null},
  targets:dragTargets,key:a=>String(a.face),validate:(t,a)=>a.face===t.face&&dragTargets(t).some(m=>m.face===a.face),
  preview:(t,a,v)=>{for(const n of root.querySelectorAll('[data-casino]'))n.classList.toggle('lv-drag-target',!!a&&v.ok&&+n.dataset.casino===a.face)},
  commit:(t,a)=>{if(a.face!==t.face||!dragTargets(t).some(m=>m.face===a.face))return false;const before=s.serial;const action=act({type:'place',face:t.face});action.catch(e=>console.error('Vegas drag',e));return s.serial!==before}
 });
 function moveLabel(m){const kind=m.kind==='big'?'대형':'일반';switch(m.action||m.type){
 case 'power':return m.face+'번 · '+kind;
 case 'close':return m.target+'번 카지노 폐쇄';case 'box-split':{const a=BOX_VALUES.filter((v,i)=>m.mask&(1<<i)),b=BOX_VALUES.filter((v,i)=>!(m.mask&(1<<i)));return a.map(v=>v/10000).join('·')+' / '+b.map(v=>v/10000).join('·');}case 'box-pick':return (m.pile+1)+'번 더미 ('+(s.pendingTile?.sizes?.[m.pile]??0)+'개)';case 'hide':return m.count+'개 숨기기';case 'guess':return m.count+'개 추측';
 case 'cash':return '보상 받고 종료';case 'higher':return '더 높다';case 'lower':return '더 낮다';
 case 'knockout':return kind+' 주사위 내기';case 'block':return '그룹 '+(m.cluster+1)+' → '+m.target+'번';
 case 'double':return '일반 '+m.count+'개'+(m.big?' + 대형':'')+' 이동';case 'prime':return m.mask===0?'배치 안 함':m.mask===3?'둘 다 배치':m.mask===1?'첫 번째 배치':'두 번째 배치';
 case 'skip':return '건너뛰기';case 'handicap':return m.target+'번 → '+(m.slot<2?'칩':m.slot<5?'30,000 지폐':'주사위 조작')+' (칸 '+(m.slot+1)+')';
 case 'rotate':return kind+' → '+m.target+'번';case 'retrieve':return m.target+'번 주사위 '+(m.index+1)+' 회수';
 case 'nice':return PIPS[m.target]+' '+kind+' 배치';case 'my-choice':return PIPS[m.value]+' 선택';
 case 'activate-other':return m.target+'번 타일 활성화';case 'park':return kind+' 주사위 맡기기';
 default:return '선택';}}
 function save(){ctx.autosave?.(clone(s));}
 function schedule(){clearTimeout(timer);if(dead||busy||paused||help||!s||isOver(s)||s.phase==='review'||s.seat===human)return;timer=setTimeout(()=>{if(!dead&&!busy&&!paused&&!help){const p=ctx.players[s.seat];act(botChoose(s,p?.traits,ctx.rng).move,true);}},ctx.fast?5:550);}
 async function act(m,bot=false){
 if(dead||busy||paused||help||!s||!legalMoves(s).some(x=>same(x,m))||(!bot&&s.phase!=='review'&&s.seat!==human))return;
 clearTimeout(timer);const who=s.seat,was=s.phase,from=root.querySelector('.lv-tray'),target=root.querySelector('[data-casino="'+m.face+'"]'),oldNotes=new Map([...root.querySelectorAll('.lv-notes [data-bill]')].map(n=>[n.dataset.bill,n]));busy=true;
 applyMove(s,m,ctx.rng);save();const id='lv:'+s.serial;
 if(m.type==='roll'||m.type==='reroll'){record(name(who)+' 굴림: '+s.rolled.map(d=>d.face).join(', '));busy=false;render(true);schedule();return;}
 if(m.type==='place'){const picks=s.last.dice;record(name(who)+' · '+m.face+'번에 '+picks.length+'개');const c=s.casinos[m.face-1],tie=c.counts[who]>0&&c.counts.filter(x=>x===c.counts[who]).length>1;
 if(tie){speak(who,'tie','같은 개수네. 이번 판은 쉽게 못 가져가겠어.');play('alert',{el:target,text:'동률 경쟁',power:1,eventId:id+':tie'});}else if(picks.length>=3)speak(who,'attack','이 카지노는 내가 노릴게.');else speak(who,'place','일단 여기 하나 챙겨 두자.');
 const node=el('div','lv-fly-dice');for(const d of picks){node.append(boardDie(d.face,d.neutral?COLORS[5]:COLORS[who],!!d.big));}await play('place',{from,to:target,node,eventId:id,power:1});if(picks.length>=3&&target)ctx.numberMotion?.popup?.(target,picks.length,{art:true,size:30,suffix:'개'});}
 if(m.type==='tile'||m.type==='power'){record(name(who)+' · '+(m.action==='hide'?'토큰 숨김':m.action==='box-split'?'보상 더미 분할':m.action==='box-pick'?'보상 더미 선택':moveLabel(m)));}
 if(m.type==='pass'){record(name(who)+' · 칩 사용');try{fx?.sfx?.('ui.tap')}catch{}speak(who,'pass','이번 주사위는 넘길게.');}
 if(s.phase==='review'&&was!=='review'){for(const c of s.settlement){if(dead)return;const slot=root.querySelector('[data-casino="'+c.face+'"]');for(const i of c.eliminated){const g=slot?.querySelector('[data-owner="'+i+'"]');if(g){g.classList.add('lv-eliminated');await play('eliminate',{el:g,eventId:id+':tie:'+c.face+':'+i});}}
 for(const a of c.awards){const src=oldNotes.get(a.bill.id),dst=root.querySelector('[data-wallet="'+a.seat+'"]');if(src&&dst){await play('play',{from:src,to:dst,node:src.cloneNode(true),eventId:id+':bill:'+a.bill.id});src.style.visibility='hidden';}if(dst){const popup=ctx.numberMotion?.popup?.(dst,a.bill.value,{art:true,prefix:'}
 await play('roundEnd',{text:s.round+'라운드 정산',eventId:id+':round'});}
 if(dead)return;busy=false;render();schedule();
 }
 async function finish(){if(dead||finished||!isOver(s))return;finished=true;const res=result(s);await play(res.ranking.find(p=>p.seat===human)?.rank===1?'win':'lose',{el:root,text:'최종 정산',eventId:'lv:final'});if(!dead)ctx.finish(res);}
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);render();schedule();return {destroy(){dead=true;dragMaster.destroy();clearTimeout(timer);clearTimeout(speechTimer);clearTimeout(rollTimer);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);dice.destroy();clear();renderer.dispose();root.remove();}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,mount};
const CSS=`
.g-las-vegas .lv-tie-detail{display:block;font-size:10px;font-weight:500;line-height:1.2;opacity:.85}
.g-las-vegas .lv-tile-pieces{display:flex;gap:2px;flex-wrap:wrap;flex:none;min-height:14px}.g-las-vegas .lv-marker{display:inline-grid;place-items:center;min-width:13px;height:14px;border-radius:3px;border:1px solid #c5a560;background:var(--marker,#332a1b);font-size:9px;color:#ffefc2}.g-las-vegas .lv-marker.lv-current{outline:1px solid #fff4bd}.g-las-vegas .lv-box-pile{display:grid;gap:4px;padding:5px;border:1px solid #b08d45;border-radius:8px;min-width:0;text-align:center}.g-las-vegas .lv-box-token{background:#10191a;color:#ffe2a3}.g-las-vegas .lv-box-backs{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}.g-las-vegas .lv-box-back{background:#16171c;border:1px solid #c8a968;color:#ead598;border-radius:3px;padding:5px 4px;font-size:12px}.g-las-vegas .lv-bank-warning{color:#ffbfaa;font-size:12px}
.g-las-vegas .lv-closed{border-color:#b04a43;background:repeating-linear-gradient(135deg,#261c1a,#261c1a 10px,#3c241f 10px,#3c241f 20px)}.g-las-vegas .lv-closed-tag{margin-left:auto;color:#ffb3a4;font-size:10px}.g-las-vegas .lv-closed .lv-notes{opacity:.8}
.g-las-vegas{box-sizing:border-box;height:var(--lv-h,100dvh);max-width:1180px;margin:auto;position:relative;isolation:isolate;background:radial-gradient(ellipse at 50% 20%,#245943,#071a16 80%);color:#f9e7b5;font-family:var(--fk,system-ui);overflow:hidden;padding:5px 5px max(5px,env(safe-area-inset-bottom))}
.g-las-vegas *{box-sizing:border-box}.g-las-vegas .lv-body{height:100%;display:flex;flex-direction:column;gap:5px;min-height:0;position:relative}.g-las-vegas button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;border:1px solid #ad8b4c;border-radius:8px;background:linear-gradient(#34574a,#152c26);min-height:44px}.g-las-vegas button:disabled{cursor:default}.g-las-vegas .lv-top{display:flex;align-items:center;gap:4px;flex:none;padding-right:38px;font-size:12px}.g-las-vegas .lv-top b{flex:1}.g-las-vegas .lv-top button{font-size:11px;padding:0 6px}.g-las-vegas .lv-seats{display:grid;grid-template-columns:repeat(var(--seats),minmax(0,1fr));gap:3px;flex:none}.g-las-vegas .lv-player{border:1px solid var(--seat);border-radius:8px;background:#122a25;min-width:0;padding:3px;display:flex;align-items:center;flex-wrap:wrap;gap:3px;min-height:66px}.g-las-vegas .lv-active{box-shadow:inset 0 0 0 1px #ffe0a4,0 0 8px #dcb65b88}.g-las-vegas .lv-avatar{width:25px;height:25px;border-radius:50%;background:var(--seat);display:grid;place-items:center;overflow:hidden;flex:none}.g-las-vegas .lv-person{min-width:0;flex:1}.g-las-vegas .lv-person b,.g-las-vegas .lv-person small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}.g-las-vegas .lv-wallet{width:100%;min-height:14px;display:flex;gap:1px;justify-content:center}.g-las-vegas .lv-wallet .lv-note{width:46%;max-width:54px}.g-las-vegas .lv-chip{color:#f9d76b;display:flex;align-items:center;height:18px;overflow:hidden}.g-las-vegas .lv-chip .ba-token{transform:scale(.64);transform-origin:0 0}.g-las-vegas .lv-chip .ba-token-zone{height:18px;overflow:visible}.g-las-vegas .lv-board{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:5px}.g-las-vegas .lv-casino{min-height:0;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:stretch;padding:4px;background:linear-gradient(160deg,#315b43,#102a23);background-position:center;background-size:cover;border:1px solid #b08e49;overflow:hidden}.g-las-vegas .lv-casino:not(:disabled){border:2px solid #ffe6a2;box-shadow:0 0 9px #ecc66a88}.g-las-vegas .lv-casino-title{display:flex;align-items:center;gap:5px;flex:none;font-size:10px;letter-spacing:.08em}.g-las-vegas .lv-face{font-size:23px;line-height:1;color:#f6df9c}.g-las-vegas .lv-notes{display:flex;gap:2px;flex-wrap:wrap;align-content:flex-start;max-height:58%;overflow:auto;min-height:0;flex:0 1 auto}.g-las-vegas .lv-note{display:block;position:relative;aspect-ratio:2.2;min-width:0;container-type:inline-size;border-radius:5%;isolation:isolate}.g-las-vegas .lv-notes .lv-note{width:calc(50% - 1px)}.g-las-vegas .ba-card-body{position:absolute;inset:0;overflow:hidden;color:#152d26;border-radius:5%;border:1px solid #e3ca8a;background:repeating-linear-gradient(38deg,#ffffff15 0 1px,transparent 1px 4px),radial-gradient(ellipse,#fff5 0%,transparent 70%),var(--ba-card-color,#b7cbb0);box-shadow:inset 0 0 0 2px #20362b88}.g-las-vegas .ba-card-layer,.g-las-vegas .ba-card-fallback{position:absolute;display:grid;place-items:center;white-space:nowrap;overflow:hidden;font-size:16cqw;line-height:1;font-weight:900;letter-spacing:-.04em}.g-las-vegas .ba-card-fallback{inset:0}.g-las-vegas .ba-card-fallback[hidden]{display:none}.g-las-vegas .ba-card-image{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}.g-las-vegas .lv-pile{flex:1;min-height:0;display:flex;flex-wrap:wrap;align-content:start;gap:2px;overflow:auto}.g-las-vegas .lv-dicegroup{display:flex;gap:1px;flex-wrap:wrap;align-items:center;padding:1px;border-bottom:1px solid var(--seat)}.g-las-vegas .lv-die{background:linear-gradient(140deg,#ffffff33,transparent 60%),var(--seat,#ad3f45);border:1px solid #fff5;color:#fff;border-radius:4px;font-size:19px;line-height:18px;display:inline-grid;place-items:center;width:19px;height:19px;box-shadow:0 1px 2px #0009;flex:none}.g-las-vegas .lv-big{width:24px;height:24px;font-size:24px}.g-las-vegas .lv-eliminated{opacity:.25;filter:grayscale(1)}.g-las-vegas .lv-tray{flex:none;border:1px solid #9d7d44;background:radial-gradient(ellipse,#184735,#10241e);border-radius:10px;min-height:32px;overflow:hidden}.g-las-vegas .lv-fallback{display:flex;gap:4px;justify-content:center;align-items:center;flex-wrap:wrap;padding:4px}.g-las-vegas .lv-fallback .lv-die{width:29px;height:29px;font-size:26px}.g-las-vegas .lv-fallback .lv-big{width:36px;height:36px;font-size:32px}.g-las-vegas .lv-actions{flex:none;display:flex;gap:3px;flex-wrap:wrap;align-items:center}.g-las-vegas .lv-actions>button{flex:1;background:linear-gradient(#d9bc76,#a57e39);color:#241c0f;font-weight:800}.g-las-vegas .lv-status{font-size:12px;flex:1}.g-las-vegas .lv-choices{display:flex;gap:3px;width:100%}.g-las-vegas .lv-choices button{flex:1;min-width:0;font-size:21px;padding:0 2px}.g-las-vegas .lv-speech{position:absolute;z-index:8;top:78px;left:8px;right:8px;margin:auto;max-width:360px;background:#fff0c8;color:#372714;border:2px solid #b08d45;border-radius:12px;padding:8px;box-shadow:0 4px 12px #0009;pointer-events:none;font-size:13px;text-align:center}.g-las-vegas .lv-speech[hidden]{display:none}.g-las-vegas .lv-help{position:absolute;inset:0;z-index:20;background:#102a23;padding:12px;overflow:auto;border:1px solid #b08d45;border-radius:10px}.g-las-vegas .lv-detail{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.g-las-vegas .lv-detail h4{grid-column:1/-1}.g-las-vegas .lv-final{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:3px;font-size:12px}.g-las-vegas .lv-setup{margin:auto;width:min(340px,95%);display:grid;gap:8px}.g-las-vegas .lv-fly-dice{display:flex;gap:2px}.g-las-vegas .lv-special{font-size:10px;color:#ffe6a2;display:flex;align-items:center;gap:4px;flex:none;white-space:nowrap;overflow:hidden}.g-las-vegas .lv-special small{margin-left:auto;font-size:9px}.g-las-vegas .lv-tile-choice{position:absolute;inset:12% 3% 8%;z-index:15;background:#102a23f5;border:2px solid #d1b161;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:5px;overflow:auto}.g-las-vegas .lv-tile-choice h3,.g-las-vegas .lv-tile-choice p{margin:2px 0}.g-las-vegas .lv-tile-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.g-las-vegas .lv-tile-buttons button{font-size:12px}.g-las-vegas .lv-extra-dice{font-size:26px}@media(min-width:760px){.g-las-vegas .lv-board{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}.g-las-vegas .lv-notes .lv-note{max-width:150px}.g-las-vegas .lv-die{width:29px;height:29px;font-size:27px}.g-las-vegas .lv-big{width:36px;height:36px;font-size:32px}.g-las-vegas .lv-person b,.g-las-vegas .lv-person small{font-size:13px}.g-las-vegas .lv-casino-title{font-size:14px}}
.g-las-vegas{background-color:#173b29;background-size:cover;background-position:center;background-image:radial-gradient(ellipse at 50% 24%,#32634835,#071c13a8),repeating-linear-gradient(37deg,#ffffff06 0 1px,transparent 1px 3px),repeating-linear-gradient(127deg,#00000016 0 1px,transparent 1px 4px),linear-gradient(135deg,#244b35,#10271d);padding:5px 6px max(5px,env(safe-area-inset-bottom));box-shadow:inset 0 0 0 1px #a98b4a,inset 0 0 26px #0008}
.g-las-vegas .lv-board{gap:7px}
.g-las-vegas .lv-casino{padding:2px 3px 4px;gap:2px;border:1px solid #a58b5266;border-radius:12px;background:linear-gradient(145deg,#163c2940,#09231680);box-shadow:inset 0 0 0 1px #c9aa5a18,0 2px 6px #0003;position:relative;min-height:0}
.g-las-vegas .lv-casino:not(:disabled){border:1px solid var(--casino);box-shadow:0 0 8px var(--casino),inset 0 0 8px #e6c26120}
.g-las-vegas .lv-casino.lv-closed{background:repeating-linear-gradient(135deg,#261c1a,#261c1a 10px,#3c241f 10px,#3c241f 20px)}
.g-las-vegas .lv-casino-title{display:flex;flex-direction:column;align-items:stretch;gap:0;flex:none;position:relative;letter-spacing:0;min-width:0}
.g-las-vegas .lv-plaque{width:100%;aspect-ratio:2.80;position:relative;overflow:hidden;display:grid;place-items:center;isolation:isolate}
.g-las-vegas .lv-casino-art{position:absolute;top:50%;left:0;width:100%;height:auto;transform:translateY(-50%);filter:drop-shadow(0 2px 2px #0009)}
.g-las-vegas .lv-plaque-fallback{border:1px solid var(--casino);border-radius:20px;background:#142921;box-shadow:inset 0 0 7px var(--casino);font-size:14px;font-weight:800;padding:8px;color:#ffe5a8;max-width:100%;white-space:nowrap;overflow:hidden}
.g-las-vegas .lv-plaque-fallback[hidden]{display:none}
.g-las-vegas .lv-casino-name{font-family:Georgia,serif;font-size:10px;line-height:1.1;font-weight:800;color:#fce1a0;letter-spacing:.06em;text-align:center}
.g-las-vegas .lv-closed-tag{position:absolute;top:4px;right:4px;background:#771d1a;border:1px solid #f5c5a3;border-radius:4px;padding:2px 5px;font-size:10px;color:#fff}
.g-las-vegas .lv-notes{max-height:45%;flex:0 1 auto;min-height:0;overflow:auto;justify-content:center;align-content:start;gap:2px;padding:2px 1px 3px}
.g-las-vegas .lv-notes .lv-note{width:calc(50% - 2px);max-width:none;filter:drop-shadow(0 2px 1px #0007)}
.g-las-vegas .lv-notes .lv-note:nth-child(odd){transform:rotate(-1.5deg)}
.g-las-vegas .lv-notes .lv-note:nth-child(even){transform:rotate(1.5deg)}
.g-las-vegas .lv-bill-glyphs{display:flex;align-items:center;justify-content:center;width:100%;height:100%;gap:0;line-height:1}
.g-las-vegas .lv-bill-glyph{display:block;width:0;min-width:0;flex:1 1 0;height:100%;object-fit:contain}
.g-las-vegas .lv-bill-comma{flex:1 1 0}
.g-las-vegas .lv-bill-dollar{flex:.65 0 0;color:#183e2b;font-family:Georgia,serif;font-weight:900;font-size:13cqw;text-shadow:0 0 1px #bd8e34}
.g-las-vegas .lv-pile{flex:1;min-height:0;display:flex;flex-wrap:wrap;align-content:start;align-items:flex-start;justify-content:center;gap:2px 3px;overflow:auto;padding:1px}
.g-las-vegas .lv-dicegroup{display:flex;flex-wrap:wrap;gap:0;align-items:center;justify-content:center;max-width:100%;border:0;padding:0}
.g-las-vegas .lv-board-die{display:block;width:clamp(19px,5.8vw,28px);height:clamp(19px,5.8vw,28px);flex:none;overflow:visible}
.g-las-vegas .lv-board-die.lv-big{width:clamp(24px,7.3vw,35px);height:clamp(24px,7.3vw,35px)}
.g-las-vegas .lv-fly-dice .lv-board-die{width:32px;height:32px}
.g-las-vegas .lv-fly-dice .lv-big{width:40px;height:40px}
.g-las-vegas .lv-player{min-height:54px;border-color:#846d3b;background:linear-gradient(#263f30,#11261d);box-shadow:inset 0 0 0 1px #a18a4b22}
.g-las-vegas .lv-active{border-color:var(--seat);box-shadow:inset 0 0 0 1px #f4d685,0 0 7px #d6aa4c77}
.g-las-vegas .lv-wallet{min-height:11px}
.g-las-vegas .lv-tray[hidden]{display:none}
.g-las-vegas .lv-tray{background:transparent;border:0;border-radius:0;min-height:0}
.g-las-vegas .lv-dice-canvas{display:block;width:100%;height:clamp(106px,29vw,158px);pointer-events:none}
.g-las-vegas .lv-fallback .lv-board-die{width:34px;height:34px}
.g-las-vegas .lv-fallback .lv-big{width:43px;height:43px}
.g-las-vegas .lv-top button{min-height:32px}.g-las-vegas .lv-top{min-height:32px}
.g-las-vegas .lv-speech{top:auto;bottom:88px}
@media(min-width:760px){.g-las-vegas .lv-plaque{max-height:105px}.g-las-vegas .lv-casino-name{font-size:14px}.g-las-vegas .lv-notes .lv-note{max-width:150px}.g-las-vegas .lv-board-die{width:32px;height:32px}.g-las-vegas .lv-board-die.lv-big{width:40px;height:40px}.g-las-vegas .lv-dice-canvas{height:132px}}
@media(max-height:740px) and (max-width:759px){.g-las-vegas .lv-plaque{max-height:47px}.g-las-vegas .lv-dice-canvas{height:95px}.g-las-vegas .lv-board-die{width:19px;height:19px}.g-las-vegas .lv-board-die.lv-big{width:24px;height:24px}}

/* Fixed board geometry across roll/place/review. Rolling is an overlay, never a flex row. */
.g-las-vegas .lv-top{flex:0 0 32px;height:32px;min-height:32px}
.g-las-vegas .lv-seats{flex:0 0 72px;height:72px;min-height:0;grid-auto-rows:minmax(0,1fr)}
.g-las-vegas .lv-player{height:100%;min-height:0;display:grid;grid-template-columns:25px minmax(0,1fr);grid-template-rows:minmax(0,1fr) 20px;align-items:center;overflow:hidden;gap:1px 3px}
.g-las-vegas .lv-person{overflow:hidden}
.g-las-vegas .lv-wallet{grid-column:1/-1;height:20px;min-height:0;align-items:center;overflow:hidden}
.g-las-vegas .lv-wallet .lv-note{max-height:20px;width:auto;max-width:46%;height:20px}
.g-las-vegas .lv-tray{display:block;flex:0 0 38px;height:38px;min-height:38px;overflow:hidden;border:1px solid #b08e4938;border-radius:8px;background:#081e1480}
.g-las-vegas .lv-roll-summary{height:100%;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:1px;padding:2px 3px}
.g-las-vegas .lv-roll-summary .lv-board-die{width:clamp(18px,6vw,30px);height:clamp(18px,6vw,30px)}
.g-las-vegas .lv-roll-summary .lv-big{width:clamp(23px,7.4vw,37px);height:clamp(23px,7.4vw,37px)}
.g-las-vegas .lv-roll-summary{gap:clamp(3px,1.3vw,8px)}
.g-las-vegas .lv-roll-group{display:flex;align-items:center;gap:0;flex:none;position:relative}
.g-las-vegas .lv-roll-group+.lv-roll-group:before{content:'';position:absolute;left:calc(-1 * clamp(3px,1.3vw,8px) / 2);height:60%;width:1px;background:#d6b77566;pointer-events:none}
.g-las-vegas .lv-roll-summary .lv-board-die{width:clamp(16px,5.7vw,30px);height:clamp(16px,5.7vw,30px)}
.g-las-vegas .lv-roll-summary .lv-board-die.lv-big{width:clamp(21px,7.1vw,37px);height:clamp(21px,7.1vw,37px)}
.g-las-vegas .lv-roll-hint{font-size:11px;opacity:.68;letter-spacing:.08em}
.g-las-vegas .lv-roll-concealed{visibility:hidden}
.g-las-vegas .lv-actions{flex:0 0 64px;height:64px;min-height:64px;display:flex;flex-wrap:wrap;align-content:start;align-items:center;gap:3px;position:relative}
.g-las-vegas .lv-status{flex:0 0 100%;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-las-vegas .lv-actions>button,.g-las-vegas .lv-choices{height:44px;min-height:44px}
.g-las-vegas .lv-final{position:absolute;bottom:68px;left:0;right:0;z-index:9;background:#102a23f5;border:1px solid #b08d45;border-radius:8px;padding:8px;box-shadow:0 3px 16px #0007}
.g-las-vegas .lv-bank-warning{position:absolute;bottom:100%;right:0;background:#56221c;padding:3px;z-index:10}
.g-las-vegas .lv-roll-modal{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#050e0bd9;isolation:isolate;padding:5px;touch-action:none}
.g-las-vegas .lv-roll-box{width:min(100%,940px);max-height:96%;display:flex;flex-direction:column;gap:9px;padding:10px 3px 12px;border:1px solid #c4a465;border-radius:16px;background:radial-gradient(ellipse at 50% 30%,#284b38,#0e2119);box-shadow:0 10px 32px #000b,inset 0 0 0 2px #e0c27f24;text-align:center}
.g-las-vegas .lv-roll-heading{font-size:16px;color:#ffe3a3}
.g-las-vegas .lv-roll-stage{position:relative;width:100%;min-width:0}
.g-las-vegas .lv-roll-stage .lv-dice-canvas{display:block;width:100%;height:min(45vh,clamp(240px,70vw,470px));pointer-events:none}
.g-las-vegas .lv-roll-backup{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;align-items:center;min-height:90px}
.g-las-vegas .lv-roll-backup .lv-board-die{width:38px;height:38px}
.g-las-vegas .lv-roll-caption{color:#e6d2a5;font-size:12px}
@media(max-width:759px) and (max-height:740px){.g-las-vegas .lv-seats{height:64px;flex-basis:64px}.g-las-vegas .lv-tray{height:32px;flex-basis:32px;min-height:32px}}

`;
,size:a.seat===human?38:26});play('score',{el:dst,amount:popup?undefined:money(a.bill.value),power:1,eventId:id+':award:'+a.bill.id});}record(c.face+'번 · '+name(a.seat)+' '+money(a.bill.value));if(a.seat<s.players.length)speak(a.seat,'win','좋아, 지폐는 내 쪽으로.');}}
 await play('roundEnd',{text:s.round+'라운드 정산',eventId:id+':round'});}
 if(dead)return;busy=false;render();schedule();
 }
 async function finish(){if(dead||finished||!isOver(s))return;finished=true;const res=result(s);await play(res.ranking.find(p=>p.seat===human)?.rank===1?'win':'lose',{el:root,text:'최종 정산',eventId:'lv:final'});if(!dead)ctx.finish(res);}
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);render();schedule();return {destroy(){dead=true;dragMaster.destroy();clearTimeout(timer);clearTimeout(speechTimer);clearTimeout(rollTimer);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);dice.destroy();clear();renderer.dispose();root.remove();}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,mount};
const CSS=`
.g-las-vegas .lv-tie-detail{display:block;font-size:10px;font-weight:500;line-height:1.2;opacity:.85}
.g-las-vegas .lv-tile-pieces{display:flex;gap:2px;flex-wrap:wrap;flex:none;min-height:14px}.g-las-vegas .lv-marker{display:inline-grid;place-items:center;min-width:13px;height:14px;border-radius:3px;border:1px solid #c5a560;background:var(--marker,#332a1b);font-size:9px;color:#ffefc2}.g-las-vegas .lv-marker.lv-current{outline:1px solid #fff4bd}.g-las-vegas .lv-box-pile{display:grid;gap:4px;padding:5px;border:1px solid #b08d45;border-radius:8px;min-width:0;text-align:center}.g-las-vegas .lv-box-token{background:#10191a;color:#ffe2a3}.g-las-vegas .lv-box-backs{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}.g-las-vegas .lv-box-back{background:#16171c;border:1px solid #c8a968;color:#ead598;border-radius:3px;padding:5px 4px;font-size:12px}.g-las-vegas .lv-bank-warning{color:#ffbfaa;font-size:12px}
.g-las-vegas .lv-closed{border-color:#b04a43;background:repeating-linear-gradient(135deg,#261c1a,#261c1a 10px,#3c241f 10px,#3c241f 20px)}.g-las-vegas .lv-closed-tag{margin-left:auto;color:#ffb3a4;font-size:10px}.g-las-vegas .lv-closed .lv-notes{opacity:.8}
.g-las-vegas{box-sizing:border-box;height:var(--lv-h,100dvh);max-width:1180px;margin:auto;position:relative;isolation:isolate;background:radial-gradient(ellipse at 50% 20%,#245943,#071a16 80%);color:#f9e7b5;font-family:var(--fk,system-ui);overflow:hidden;padding:5px 5px max(5px,env(safe-area-inset-bottom))}
.g-las-vegas *{box-sizing:border-box}.g-las-vegas .lv-body{height:100%;display:flex;flex-direction:column;gap:5px;min-height:0;position:relative}.g-las-vegas button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;border:1px solid #ad8b4c;border-radius:8px;background:linear-gradient(#34574a,#152c26);min-height:44px}.g-las-vegas button:disabled{cursor:default}.g-las-vegas .lv-top{display:flex;align-items:center;gap:4px;flex:none;padding-right:38px;font-size:12px}.g-las-vegas .lv-top b{flex:1}.g-las-vegas .lv-top button{font-size:11px;padding:0 6px}.g-las-vegas .lv-seats{display:grid;grid-template-columns:repeat(var(--seats),minmax(0,1fr));gap:3px;flex:none}.g-las-vegas .lv-player{border:1px solid var(--seat);border-radius:8px;background:#122a25;min-width:0;padding:3px;display:flex;align-items:center;flex-wrap:wrap;gap:3px;min-height:66px}.g-las-vegas .lv-active{box-shadow:inset 0 0 0 1px #ffe0a4,0 0 8px #dcb65b88}.g-las-vegas .lv-avatar{width:25px;height:25px;border-radius:50%;background:var(--seat);display:grid;place-items:center;overflow:hidden;flex:none}.g-las-vegas .lv-person{min-width:0;flex:1}.g-las-vegas .lv-person b,.g-las-vegas .lv-person small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}.g-las-vegas .lv-wallet{width:100%;min-height:14px;display:flex;gap:1px;justify-content:center}.g-las-vegas .lv-wallet .lv-note{width:46%;max-width:54px}.g-las-vegas .lv-chip{color:#f9d76b;display:flex;align-items:center;height:18px;overflow:hidden}.g-las-vegas .lv-chip .ba-token{transform:scale(.64);transform-origin:0 0}.g-las-vegas .lv-chip .ba-token-zone{height:18px;overflow:visible}.g-las-vegas .lv-board{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:5px}.g-las-vegas .lv-casino{min-height:0;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:stretch;padding:4px;background:linear-gradient(160deg,#315b43,#102a23);background-position:center;background-size:cover;border:1px solid #b08e49;overflow:hidden}.g-las-vegas .lv-casino:not(:disabled){border:2px solid #ffe6a2;box-shadow:0 0 9px #ecc66a88}.g-las-vegas .lv-casino-title{display:flex;align-items:center;gap:5px;flex:none;font-size:10px;letter-spacing:.08em}.g-las-vegas .lv-face{font-size:23px;line-height:1;color:#f6df9c}.g-las-vegas .lv-notes{display:flex;gap:2px;flex-wrap:wrap;align-content:flex-start;max-height:58%;overflow:auto;min-height:0;flex:0 1 auto}.g-las-vegas .lv-note{display:block;position:relative;aspect-ratio:2.2;min-width:0;container-type:inline-size;border-radius:5%;isolation:isolate}.g-las-vegas .lv-notes .lv-note{width:calc(50% - 1px)}.g-las-vegas .ba-card-body{position:absolute;inset:0;overflow:hidden;color:#152d26;border-radius:5%;border:1px solid #e3ca8a;background:repeating-linear-gradient(38deg,#ffffff15 0 1px,transparent 1px 4px),radial-gradient(ellipse,#fff5 0%,transparent 70%),var(--ba-card-color,#b7cbb0);box-shadow:inset 0 0 0 2px #20362b88}.g-las-vegas .ba-card-layer,.g-las-vegas .ba-card-fallback{position:absolute;display:grid;place-items:center;white-space:nowrap;overflow:hidden;font-size:16cqw;line-height:1;font-weight:900;letter-spacing:-.04em}.g-las-vegas .ba-card-fallback{inset:0}.g-las-vegas .ba-card-fallback[hidden]{display:none}.g-las-vegas .ba-card-image{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}.g-las-vegas .lv-pile{flex:1;min-height:0;display:flex;flex-wrap:wrap;align-content:start;gap:2px;overflow:auto}.g-las-vegas .lv-dicegroup{display:flex;gap:1px;flex-wrap:wrap;align-items:center;padding:1px;border-bottom:1px solid var(--seat)}.g-las-vegas .lv-die{background:linear-gradient(140deg,#ffffff33,transparent 60%),var(--seat,#ad3f45);border:1px solid #fff5;color:#fff;border-radius:4px;font-size:19px;line-height:18px;display:inline-grid;place-items:center;width:19px;height:19px;box-shadow:0 1px 2px #0009;flex:none}.g-las-vegas .lv-big{width:24px;height:24px;font-size:24px}.g-las-vegas .lv-eliminated{opacity:.25;filter:grayscale(1)}.g-las-vegas .lv-tray{flex:none;border:1px solid #9d7d44;background:radial-gradient(ellipse,#184735,#10241e);border-radius:10px;min-height:32px;overflow:hidden}.g-las-vegas .lv-fallback{display:flex;gap:4px;justify-content:center;align-items:center;flex-wrap:wrap;padding:4px}.g-las-vegas .lv-fallback .lv-die{width:29px;height:29px;font-size:26px}.g-las-vegas .lv-fallback .lv-big{width:36px;height:36px;font-size:32px}.g-las-vegas .lv-actions{flex:none;display:flex;gap:3px;flex-wrap:wrap;align-items:center}.g-las-vegas .lv-actions>button{flex:1;background:linear-gradient(#d9bc76,#a57e39);color:#241c0f;font-weight:800}.g-las-vegas .lv-status{font-size:12px;flex:1}.g-las-vegas .lv-choices{display:flex;gap:3px;width:100%}.g-las-vegas .lv-choices button{flex:1;min-width:0;font-size:21px;padding:0 2px}.g-las-vegas .lv-speech{position:absolute;z-index:8;top:78px;left:8px;right:8px;margin:auto;max-width:360px;background:#fff0c8;color:#372714;border:2px solid #b08d45;border-radius:12px;padding:8px;box-shadow:0 4px 12px #0009;pointer-events:none;font-size:13px;text-align:center}.g-las-vegas .lv-speech[hidden]{display:none}.g-las-vegas .lv-help{position:absolute;inset:0;z-index:20;background:#102a23;padding:12px;overflow:auto;border:1px solid #b08d45;border-radius:10px}.g-las-vegas .lv-detail{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.g-las-vegas .lv-detail h4{grid-column:1/-1}.g-las-vegas .lv-final{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:3px;font-size:12px}.g-las-vegas .lv-setup{margin:auto;width:min(340px,95%);display:grid;gap:8px}.g-las-vegas .lv-fly-dice{display:flex;gap:2px}.g-las-vegas .lv-special{font-size:10px;color:#ffe6a2;display:flex;align-items:center;gap:4px;flex:none;white-space:nowrap;overflow:hidden}.g-las-vegas .lv-special small{margin-left:auto;font-size:9px}.g-las-vegas .lv-tile-choice{position:absolute;inset:12% 3% 8%;z-index:15;background:#102a23f5;border:2px solid #d1b161;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:5px;overflow:auto}.g-las-vegas .lv-tile-choice h3,.g-las-vegas .lv-tile-choice p{margin:2px 0}.g-las-vegas .lv-tile-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.g-las-vegas .lv-tile-buttons button{font-size:12px}.g-las-vegas .lv-extra-dice{font-size:26px}@media(min-width:760px){.g-las-vegas .lv-board{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}.g-las-vegas .lv-notes .lv-note{max-width:150px}.g-las-vegas .lv-die{width:29px;height:29px;font-size:27px}.g-las-vegas .lv-big{width:36px;height:36px;font-size:32px}.g-las-vegas .lv-person b,.g-las-vegas .lv-person small{font-size:13px}.g-las-vegas .lv-casino-title{font-size:14px}}
.g-las-vegas{background-color:#173b29;background-size:cover;background-position:center;background-image:radial-gradient(ellipse at 50% 24%,#32634835,#071c13a8),repeating-linear-gradient(37deg,#ffffff06 0 1px,transparent 1px 3px),repeating-linear-gradient(127deg,#00000016 0 1px,transparent 1px 4px),linear-gradient(135deg,#244b35,#10271d);padding:5px 6px max(5px,env(safe-area-inset-bottom));box-shadow:inset 0 0 0 1px #a98b4a,inset 0 0 26px #0008}
.g-las-vegas .lv-board{gap:7px}
.g-las-vegas .lv-casino{padding:2px 3px 4px;gap:2px;border:1px solid #a58b5266;border-radius:12px;background:linear-gradient(145deg,#163c2940,#09231680);box-shadow:inset 0 0 0 1px #c9aa5a18,0 2px 6px #0003;position:relative;min-height:0}
.g-las-vegas .lv-casino:not(:disabled){border:1px solid var(--casino);box-shadow:0 0 8px var(--casino),inset 0 0 8px #e6c26120}
.g-las-vegas .lv-casino.lv-closed{background:repeating-linear-gradient(135deg,#261c1a,#261c1a 10px,#3c241f 10px,#3c241f 20px)}
.g-las-vegas .lv-casino-title{display:flex;flex-direction:column;align-items:stretch;gap:0;flex:none;position:relative;letter-spacing:0;min-width:0}
.g-las-vegas .lv-plaque{width:100%;aspect-ratio:2.80;position:relative;overflow:hidden;display:grid;place-items:center;isolation:isolate}
.g-las-vegas .lv-casino-art{position:absolute;top:50%;left:0;width:100%;height:auto;transform:translateY(-50%);filter:drop-shadow(0 2px 2px #0009)}
.g-las-vegas .lv-plaque-fallback{border:1px solid var(--casino);border-radius:20px;background:#142921;box-shadow:inset 0 0 7px var(--casino);font-size:14px;font-weight:800;padding:8px;color:#ffe5a8;max-width:100%;white-space:nowrap;overflow:hidden}
.g-las-vegas .lv-plaque-fallback[hidden]{display:none}
.g-las-vegas .lv-casino-name{font-family:Georgia,serif;font-size:10px;line-height:1.1;font-weight:800;color:#fce1a0;letter-spacing:.06em;text-align:center}
.g-las-vegas .lv-closed-tag{position:absolute;top:4px;right:4px;background:#771d1a;border:1px solid #f5c5a3;border-radius:4px;padding:2px 5px;font-size:10px;color:#fff}
.g-las-vegas .lv-notes{max-height:45%;flex:0 1 auto;min-height:0;overflow:auto;justify-content:center;align-content:start;gap:2px;padding:2px 1px 3px}
.g-las-vegas .lv-notes .lv-note{width:calc(50% - 2px);max-width:none;filter:drop-shadow(0 2px 1px #0007)}
.g-las-vegas .lv-notes .lv-note:nth-child(odd){transform:rotate(-1.5deg)}
.g-las-vegas .lv-notes .lv-note:nth-child(even){transform:rotate(1.5deg)}
.g-las-vegas .lv-bill-glyphs{display:flex;align-items:center;justify-content:center;width:100%;height:100%;gap:0;line-height:1}
.g-las-vegas .lv-bill-glyph{display:block;width:0;min-width:0;flex:1 1 0;height:100%;object-fit:contain}
.g-las-vegas .lv-bill-comma{flex:1 1 0}
.g-las-vegas .lv-bill-dollar{flex:.65 0 0;color:#183e2b;font-family:Georgia,serif;font-weight:900;font-size:13cqw;text-shadow:0 0 1px #bd8e34}
.g-las-vegas .lv-pile{flex:1;min-height:0;display:flex;flex-wrap:wrap;align-content:start;align-items:flex-start;justify-content:center;gap:2px 3px;overflow:auto;padding:1px}
.g-las-vegas .lv-dicegroup{display:flex;flex-wrap:wrap;gap:0;align-items:center;justify-content:center;max-width:100%;border:0;padding:0}
.g-las-vegas .lv-board-die{display:block;width:clamp(19px,5.8vw,28px);height:clamp(19px,5.8vw,28px);flex:none;overflow:visible}
.g-las-vegas .lv-board-die.lv-big{width:clamp(24px,7.3vw,35px);height:clamp(24px,7.3vw,35px)}
.g-las-vegas .lv-fly-dice .lv-board-die{width:32px;height:32px}
.g-las-vegas .lv-fly-dice .lv-big{width:40px;height:40px}
.g-las-vegas .lv-player{min-height:54px;border-color:#846d3b;background:linear-gradient(#263f30,#11261d);box-shadow:inset 0 0 0 1px #a18a4b22}
.g-las-vegas .lv-active{border-color:var(--seat);box-shadow:inset 0 0 0 1px #f4d685,0 0 7px #d6aa4c77}
.g-las-vegas .lv-wallet{min-height:11px}
.g-las-vegas .lv-tray[hidden]{display:none}
.g-las-vegas .lv-tray{background:transparent;border:0;border-radius:0;min-height:0}
.g-las-vegas .lv-dice-canvas{display:block;width:100%;height:clamp(106px,29vw,158px);pointer-events:none}
.g-las-vegas .lv-fallback .lv-board-die{width:34px;height:34px}
.g-las-vegas .lv-fallback .lv-big{width:43px;height:43px}
.g-las-vegas .lv-top button{min-height:32px}.g-las-vegas .lv-top{min-height:32px}
.g-las-vegas .lv-speech{top:auto;bottom:88px}
@media(min-width:760px){.g-las-vegas .lv-plaque{max-height:105px}.g-las-vegas .lv-casino-name{font-size:14px}.g-las-vegas .lv-notes .lv-note{max-width:150px}.g-las-vegas .lv-board-die{width:32px;height:32px}.g-las-vegas .lv-board-die.lv-big{width:40px;height:40px}.g-las-vegas .lv-dice-canvas{height:132px}}
@media(max-height:740px) and (max-width:759px){.g-las-vegas .lv-plaque{max-height:47px}.g-las-vegas .lv-dice-canvas{height:95px}.g-las-vegas .lv-board-die{width:19px;height:19px}.g-las-vegas .lv-board-die.lv-big{width:24px;height:24px}}

/* Fixed board geometry across roll/place/review. Rolling is an overlay, never a flex row. */
.g-las-vegas .lv-top{flex:0 0 32px;height:32px;min-height:32px}
.g-las-vegas .lv-seats{flex:0 0 72px;height:72px;min-height:0;grid-auto-rows:minmax(0,1fr)}
.g-las-vegas .lv-player{height:100%;min-height:0;display:grid;grid-template-columns:25px minmax(0,1fr);grid-template-rows:minmax(0,1fr) 20px;align-items:center;overflow:hidden;gap:1px 3px}
.g-las-vegas .lv-person{overflow:hidden}
.g-las-vegas .lv-wallet{grid-column:1/-1;height:20px;min-height:0;align-items:center;overflow:hidden}
.g-las-vegas .lv-wallet .lv-note{max-height:20px;width:auto;max-width:46%;height:20px}
.g-las-vegas .lv-tray{display:block;flex:0 0 38px;height:38px;min-height:38px;overflow:hidden;border:1px solid #b08e4938;border-radius:8px;background:#081e1480}
.g-las-vegas .lv-roll-summary{height:100%;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:1px;padding:2px 3px}
.g-las-vegas .lv-roll-summary .lv-board-die{width:clamp(18px,6vw,30px);height:clamp(18px,6vw,30px)}
.g-las-vegas .lv-roll-summary .lv-big{width:clamp(23px,7.4vw,37px);height:clamp(23px,7.4vw,37px)}
.g-las-vegas .lv-roll-summary{gap:clamp(3px,1.3vw,8px)}
.g-las-vegas .lv-roll-group{display:flex;align-items:center;gap:0;flex:none;position:relative}
.g-las-vegas .lv-roll-group+.lv-roll-group:before{content:'';position:absolute;left:calc(-1 * clamp(3px,1.3vw,8px) / 2);height:60%;width:1px;background:#d6b77566;pointer-events:none}
.g-las-vegas .lv-roll-summary .lv-board-die{width:clamp(16px,5.7vw,30px);height:clamp(16px,5.7vw,30px)}
.g-las-vegas .lv-roll-summary .lv-board-die.lv-big{width:clamp(21px,7.1vw,37px);height:clamp(21px,7.1vw,37px)}
.g-las-vegas .lv-roll-hint{font-size:11px;opacity:.68;letter-spacing:.08em}
.g-las-vegas .lv-roll-concealed{visibility:hidden}
.g-las-vegas .lv-actions{flex:0 0 64px;height:64px;min-height:64px;display:flex;flex-wrap:wrap;align-content:start;align-items:center;gap:3px;position:relative}
.g-las-vegas .lv-status{flex:0 0 100%;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-las-vegas .lv-actions>button,.g-las-vegas .lv-choices{height:44px;min-height:44px}
.g-las-vegas .lv-final{position:absolute;bottom:68px;left:0;right:0;z-index:9;background:#102a23f5;border:1px solid #b08d45;border-radius:8px;padding:8px;box-shadow:0 3px 16px #0007}
.g-las-vegas .lv-bank-warning{position:absolute;bottom:100%;right:0;background:#56221c;padding:3px;z-index:10}
.g-las-vegas .lv-roll-modal{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#050e0bd9;isolation:isolate;padding:5px;touch-action:none}
.g-las-vegas .lv-roll-box{width:min(100%,940px);max-height:96%;display:flex;flex-direction:column;gap:9px;padding:10px 3px 12px;border:1px solid #c4a465;border-radius:16px;background:radial-gradient(ellipse at 50% 30%,#284b38,#0e2119);box-shadow:0 10px 32px #000b,inset 0 0 0 2px #e0c27f24;text-align:center}
.g-las-vegas .lv-roll-heading{font-size:16px;color:#ffe3a3}
.g-las-vegas .lv-roll-stage{position:relative;width:100%;min-width:0}
.g-las-vegas .lv-roll-stage .lv-dice-canvas{display:block;width:100%;height:min(45vh,clamp(240px,70vw,470px));pointer-events:none}
.g-las-vegas .lv-roll-backup{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;align-items:center;min-height:90px}
.g-las-vegas .lv-roll-backup .lv-board-die{width:38px;height:38px}
.g-las-vegas .lv-roll-caption{color:#e6d2a5;font-size:12px}
@media(max-width:759px) and (max-height:740px){.g-las-vegas .lv-seats{height:64px;flex-basis:64px}.g-las-vegas .lv-tray{height:32px;flex-basis:32px;min-height:32px}}

`;
