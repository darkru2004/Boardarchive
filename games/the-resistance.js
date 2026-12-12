import {exchanges,planQuestion,questionText,answers,recordExchange} from './the-resistance/inquiry.js';
import {newGame,currentSeat,isOver,legalMoves,applyMove,viewFor,result} from './the-resistance/rules.js';
import {botChoose,observe} from './the-resistance/ai.js';
import {discussionOpen,recordClaim,closeDiscussion,discussionView,planClaim,claimText,publicClaims,planTheory,planReply,theoryText,discussionPriority,revisionPrefix} from './the-resistance/psy.js';
import {theoryDialogue,replyDialogue,singleClaimDialogue,claimReaction,mutualDispute} from './the-resistance/dialogue.js';
import {createCardKit} from '../src/card-kit.js';
import {modal} from '../src/ui.js';

const meta={id:'the-resistance',name:'더 레지스탕스',version:'0.4.0',compatVersion:1,players:{min:5,max:10},minutes:30,autosave:{schema:1}};
const clone=x=>JSON.parse(JSON.stringify(x));
const labels={resistance:'저항군',spy:'스파이',approve:'찬성',reject:'반대',success:'성공',fail:'실패'};
const colors={resistance:'#295b8a',spy:'#8b303d',approve:'#315b89',reject:'#8b303d',success:'#295b8a',fail:'#8b303d'};
const definitions=Object.keys(labels).map(id=>({id,label:labels[id],renderer:'image',art:{group:'card-'+id,slot:1},fallback:{label:labels[id],color:colors[id]}}));
const backs=[{id:'common',label:'비밀 카드',art:{group:'back',slot:1},color:'#243443'}];
const tokenDefinitions=[
 {type:'leader',kind:'marker',label:'대장',size:26,artKey:'leader',fallback:{color:'#b28a32',glyph:'장'}},
 {type:'team',kind:'marker',label:'원정대',size:22,artKey:'team',fallback:{color:'#36699a',glyph:'✓'}},
 {type:'success',kind:'marker',label:'임무 성공',size:32,artKey:'mission-success',fallback:{color:'#295b8a',glyph:'✓'}},
 {type:'fail',kind:'marker',label:'임무 실패',size:32,artKey:'mission-fail',fallback:{color:'#8b303d',glyph:'×'}},
 {type:'pending',kind:'marker',label:'미진행',size:27,fallback:{color:'#566473',glyph:'·'}}
];
function cardSnapshot(v,revision,showRole){
 const own=showRole?[{id:'own-role',face:'front',definitionId:v.role,selectable:false}]:[{id:'own-role-hidden',face:'back',backKey:'common',selectable:false}];
 let options=[];
 if(v.currentSeat===v.seat&&showRole){
  if(v.phase==='vote')options=['approve','reject'];
  if(v.phase==='mission')options=v.role==='spy'?['success','fail']:['success'];
 }
 const cards=options.map(id=>({id:'choice-'+id,face:'front',definitionId:id,selectable:true}));
 return {revision,zones:[
  {id:'role',role:'custom',label:'내 비밀 역할',layout:'row',selection:'none',inspect:'front',cards:own,minCardPx:36,preferredCardPx:52},
  {id:'choice',role:'hand',label:'비밀 선택',layout:'row',selection:'single',inspect:'none',cards,minCardPx:44,preferredCardPx:78}
 ]};
}
function tokenSnapshot(v,revision,selected=[]){
 const zones=[],tokens=[];
 const add=(id,type,zone)=>tokens.push({id,type,quantity:1,visibility:'public',location:{zoneId:zone}});
 for(let i=0;i<5;i++){
  const zone='mission-'+i;zones.push({id:zone});
  const m=v.missions.find(x=>x.round===i);add(zone,m?m.success?'success':'fail':'pending',zone);
 }
 for(let i=0;i<v.n;i++){
  const leader='leader-'+i,team='team-'+i;zones.push({id:leader},{id:team});
  if(i===v.leader)add('leader','leader',leader);
  if((v.phase==='team'?selected:v.team).includes(i))add('team-'+i,'team',team);
 }
 return {revision,zones,tokens};
}
function mount(container,ctx){
 const doc=container.ownerDocument,root=doc.createElement('div');root.className='g-resistance';container.replaceChildren(root);
 const style=doc.createElement('style');style.textContent=CSS;root.append(style);
 const el=(tag,cl='',text)=>{const n=doc.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n;};
 const role=(n,r)=>{n.dataset.uiRole=r;return n;};
 const button=(text,fn,kind='secondary')=>{const b=role(el('button','rs-btn',text),'button-'+kind);b.type='button';b.onclick=fn;return b;};
 const nm=i=>ctx.players[i]?.human?'나':ctx.players[i]?.name||'P'+(i+1);
 const me=ctx.players.find(p=>p.human)?.seat??0;
 const person=i=>i===me?'플레이어':nm(i);
 const s=ctx.resumeState?clone(ctx.resumeState):newGame({players:ctx.players,rng:ctx.rng});
 let dead=false,finished=false,paused=false,fast=false,timer=null,revision=0,selected=[],showRole=false,popup=null,error='',lastSeq=-1,notes=[],activeNote=null,noteUntil=0,replyPending=null,botReplyPending=null;
 const fx=ctx.fx?.scope?.(root);
 const background=ctx.artAt?.('bg')?.[0]||ctx.art?.('bg')?.[0];if(background)root.style.backgroundImage='url('+JSON.stringify(background)+')';
 const body=el('div','rs-body');root.append(body);
 const chat=el('section','rs-chat'),chatTitle=el('div','rs-chat-title','공개 대화 · 모두가 볼 수 있음'),chatList=el('div','rs-chat-list');chat.append(chatTitle,chatList);chatList.setAttribute('role','log');chatList.setAttribute('aria-live','off');
 const top=el('div','rs-top'),missions=el('div','rs-missions'),reject=el('div','rs-reject'),grid=el('div','rs-grid'),center=role(el('section','rs-center'),'panel-standard'),status=el('div','rs-status'),talk=el('div','rs-talk'),actions=el('div','rs-actions'),bottom=el('div','rs-bottom'),roleZone=el('div','rs-role-zone'),choiceZone=el('div','rs-choice-zone'),controls=el('div','rs-controls');
 top.append(missions,reject);center.append(status,talk);bottom.append(roleZone,choiceZone);body.append(top,grid,center,chat,bottom,actions,controls);
 const anchors=new Map(),missionNodes=[],seats=[];
 for(let i=0;i<5;i++){
  const n=el('div','rs-mission'),mark=el('div','rs-marker'),caption=el('span','',String(i+1)+'차');n.append(caption,mark);missions.append(n);anchors.set('mission-'+i,mark);missionNodes.push(n);
 }
 for(let i=0;i<s.n;i++){
  const node=role(el('button','rs-seat'),'panel-player');node.type='button';node.dataset.seat=i;
  const av=el('div','rs-avatar'),avatar=ctx.avatar?.(i,ctx.ui?.theme?'css':50);if(avatar)av.append(avatar);else av.textContent=nm(i).slice(0,1);
  const name=el('b','rs-name',nm(i)),marks=el('div','rs-marks'),leader=el('span','rs-seat-marker'),team=el('span','rs-seat-marker'),detail=el('small','rs-detail'),bubble=role(el('div','rs-bubble'),'bubble-speech');
  marks.append(leader,team);node.append(av,name,marks,detail,bubble);grid.append(node);anchors.set('leader-'+i,leader);anchors.set('team-'+i,team);seats.push({node,detail,bubble,leader,team});
  node.onclick=()=>selectSeat(i);
 }
 grid.dataset.count=String(s.n);
 const token=ctx.tokens?.mount?.(root,{definitions:tokenDefinitions,resolveAnchor:l=>anchors.get(l.zoneId),fxOwner:'game',soundOwner:'game'});
 const cards=createCardKit({root,definitions,backs,resolveArt:ref=>ctx.artAt?.(ref.group)?.[ref.slot-1]||ctx.art?.(ref.group)?.[ref.slot-1]||null,numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx,fxOwner:'game',onIntent:intent=>{
  if(intent.type!=='activate'||intent.zoneId!=='choice')return;
  const id=intent.cardIds[0]?.replace('choice-','');if(id)submitChoice(id);
 }});
 cards.mountZone(roleZone,{id:'role',heightLimit:66});cards.mountZone(choiceZone,{id:'choice',heightLimit:94});
 const readTime=text=>{const ms=Number(ctx.readMs?.(text));return fast?Math.min(900,Number.isFinite(ms)?ms:900):Number.isFinite(ms)?ms:3500;};
 const display=ctx.dialogue?.createDisplay?.({readMs:readTime,onChange:(seat,line)=>{if(!dead&&seats[seat])seats[seat].bubble.textContent=line||'';}});
 const view=()=>viewFor(s,me);
 const reading=()=>!!activeNote||notes.length>0;
 const mine=()=>!dead&&!finished&&!paused&&!reading()&&showRole&&!isOver(s)&&!discussionOpen(s)&&currentSeat(s)===me;
 const currentClaims=()=>publicClaims(s).filter(c=>c.round===s.round&&c.attempt===s.rejections+1);
 if(discussionOpen(s)&&!currentClaims().some(c=>c.replyTo===me))replyPending=currentClaims().find(c=>c.speaker===me&&c.replyTo===undefined)||null;
 const bot=i=>!!ctx.players[i]&&!ctx.players[i].human&&!ctx.players[i].remote;
 const firstBot=(excluded=[])=>ctx.players.find(p=>bot(p.seat)&&!excluded.includes(p.seat))?.seat;
 const renderLine=(seat,key,eventId,target)=>bot(seat)?ctx.dialogue?.render?.(seat,key,{eventId,...(target===undefined?{}:{targetSeat:target})}):null;
 const claimId=c=>'claim-'+c.round+'-'+c.attempt+'-'+c.speaker+(c.replyTo===undefined?'':'-reply');
 const speechText=c=>{
  if(c.speaker===me)return c.partner!==undefined?person(c.target)+'·'+person(c.partner)+' 두 사람이 스파이 같아.':person(c.target)+(c.kind==='suspect'?'을 의심해.':'을 옹호해.');
  const claims=publicClaims(s);
  if(c.partner!==undefined){
   const d=theoryDialogue(c,s.missions,s.history,person),line=renderLine(c.speaker,d.key,claimId(c));
   return revisionPrefix(c,claims,s.missions,person)+(line?d.prefix+' '+line:theoryText(c,person,view()));
  }
  if(c.replyTo!==undefined){
   const d=replyDialogue(c,claims,person),line=renderLine(c.speaker,d.key,claimId(c),c.target);
   return d.prefix+' '+(line||(c.kind==='suspect'?'이 사람을 의심해.':'이 사람을 옹호해.'));
  }
  const line=renderLine(c.speaker,singleClaimDialogue(c,claims,s.missions),claimId(c),c.target);
  return line||claimText(c,person,claims,s.missions);
 };
 function note(seat,key,id,target,prefix=''){
  const line=renderLine(seat,key,id,target);
  return line?{seat,text:prefix?prefix+' '+line:line,target:target??null}:null;
 }
 function showNotes(items){notes.push(...items.filter(Boolean));}
 function noteHeader(x){return nm(x.seat)+' → '+(x.target==null?'전체':nm(x.target));}
 function addLog(x){
  if(!x||!Number.isInteger(x.seat)||typeof x.text!=='string')return;
  const item={seat:x.seat,target:x.target??null,text:x.text,round:s.round+1};
  s.publicDialogue=[...(Array.isArray(s.publicDialogue)?s.publicDialogue:[]),item].slice(-300);
  const nearBottom=chatList.scrollHeight-chatList.scrollTop-chatList.clientHeight<32;
  appendLog(item);if(nearBottom)chatList.scrollTop=chatList.scrollHeight;save();
 }
 function appendLog(x){const row=el('div','rs-chat-row'),head=el('b','rs-chat-who',noteHeader(x)),line=el('span','rs-chat-line',x.text);row.dataset.speaker=String(x.seat);row.append(head,line);chatList.append(row);}
 function restoreLog(){for(const x of (Array.isArray(s.publicDialogue)?s.publicDialogue:[]).slice(-300))if(x&&Number.isInteger(x.seat)&&x.seat>=0&&x.seat<s.n&&typeof x.text==='string')appendLog(x);chatList.scrollTop=chatList.scrollHeight;}
 restoreLog();
 function presentNote(){
  activeNote=notes.shift()||null;display?.clear();
  if(activeNote){display?.show(activeNote.seat,noteHeader(activeNote));addLog(activeNote);noteUntil=Date.now()+readTime(activeNote.text);}
  draw();
 }
 function appendNotes(item,notes){for(const x of notes.filter(Boolean))item.append(el('p','',noteHeader(x)+': '+x.text));}
 function proposalNotes(h){
  const prev=s.history.find(x=>x.round===h.round&&x.attempt===h.attempt-1&&!x.approved);
  const same=prev&&prev.team.length===h.team.length&&prev.team.every(i=>h.team.includes(i));
  const key=prev?(same?'team.same':'team.changed'):'team.propose',id='proposal-'+h.round+'-'+h.attempt;
  const notes=[note(h.leader,key,id)];
  if(h.leader===me){
   const on=h.team.find(i=>bot(i)),off=firstBot(h.team);
   const prefix=h.team.length+'인 원정대: '+h.team.map(person).join('·')+'.';
   if(on!==undefined)notes.push(note(on,'team.included',id,me,prefix));
   if(off!==undefined)notes.push(note(off,'team.excluded',id,me,prefix));
  }
  if(s.n>=7&&h.round===3&&h.attempt===1)notes.push(note(firstBot([h.leader]),'mission.two_fails_rule',id));
  return notes;
 }
 function voteNotes(h){
  const id='vote-'+h.round+'-'+h.attempt,seat=bot(h.leader)?h.leader:firstBot();
  const key=!h.approved&&h.attempt===4?'team.four_rejections':h.approved?'team.approved':'team.rejected';
  const notes=[note(key==='team.four_rejections'?seat:h.leader,key,id)];
  // Compare only fully revealed votes with actual public claims on this proposal.
  const candidates=publicClaims(s).filter(c=>c.round===h.round&&c.attempt===h.attempt&&[c.target,c.partner].some(i=>h.team.includes(i))).map(c=>{
   const conflict=c.kind==='suspect'?h.votes[c.speaker]:!h.votes[c.speaker];
   return {c,conflict,key:conflict?(c.kind==='suspect'?'psy.vote_conflict_suspect':'psy.vote_conflict_defend'):'psy.vote_consistent'};
  }).sort((a,b)=>Number(b.conflict)-Number(a.conflict));
  const human=candidates.find(x=>x.c.speaker===me);
  const observer=firstBot([seat]);
  if(human&&observer!==undefined){
   const c=human.c,subject=[c.target,c.partner].filter(i=>i!==undefined).map(person).join('·');
   const prefix='공개 발언: '+subject+(c.kind==='suspect'?' 의심':' 옹호')+' / 투표: '+(h.votes[me]?'찬성':'반대')+'.';
   notes.push(note(observer,human.key,id,me,prefix));
  }else if(observer!==undefined){
   const prefix=(h.round+1)+'차 '+h.attempt+'번째 원정대 투표: '+(h.votes[me]?'찬성':'반대')+'.';
   notes.push(note(observer,h.votes[me]?'vote.human_approve':'vote.human_reject',id,me,prefix));
  }
  const observed=candidates.find(x=>x.c.speaker!==me&&firstBot([seat,observer,x.c.speaker])!==undefined);
  if(observed)notes.push(note(firstBot([seat,observer,observed.c.speaker]),observed.key,id,observed.c.speaker));
  else if(h.approved)notes.push(note(firstBot([seat,observer]),'psy.invite_test',id));
  else if(mutualDispute(publicClaims(s).filter(c=>c.round===h.round&&c.attempt===h.attempt)))notes.push(note(firstBot([seat,observer]),'psy.mediate',id));
  return notes;
 }
 function missionNotes(m){
  const id='mission-'+m.round,seat=bot(m.leader)?m.leader:firstBot();
  const notes=[note(seat,m.success?(m.fails>0?'mission.success_with_fail':'mission.success'):'mission.fail',id)];
  const done=s.missions.filter(x=>x.round<=m.round),wins=done.filter(x=>x.success).length,losses=done.length-wins;
  if(wins<3&&losses<3&&(wins===2||losses===2))notes.push(note(firstBot([seat]),'mission.match_point',id));
  return notes;
 }
 function endNotes(){
  const roles=view().revealedRoles;
  if(!roles||!s.winner)return [];
  return ['resistance','spy'].map(role=>{
   const seat=ctx.players.find(p=>bot(p.seat)&&roles[p.seat]===role)?.seat;
   return note(seat,'end.'+role+(role===s.winner?'_win':'_lose'),'end-'+s.seq);
  });
 }
 function speak(seat,target,kind,extra={}){
  const c=recordClaim(s,seat,target,kind,extra);if(!c)return false;
  const prior=currentClaims().slice(0,-1);
  showNotes([{seat,text:speechText(c),target:c.replyTo??(c.partner!==undefined?null:c.target)}]);
  if(seat===me)replyPending=c;
  else if(c.partner!==undefined&&!prior.some(x=>x.speaker!==me&&x.partner!==undefined))botReplyPending=c;
  if(c.replyTo!==undefined){draw();save();return true;}
  // Additional remarks are presentation, not extra evidence or hidden ballot announcements.
  if(!fast&&c.partner===undefined){
   const reaction=claimReaction(c,publicClaims(s));
   if(reaction){
    const observer=firstBot([seat,target]),prefix=reaction.accused===undefined?'공개 발언 대상: '+person(target)+'.':person(reaction.accused)+' 의심 발언: '+reaction.count+'명.';
    showNotes([note(observer,reaction.key,claimId(c),reaction.subject,prefix)]);
   }else if(seat!==me&&kind==='suspect'&&bot(target)&&!prior.some(x=>x.speaker===target))showNotes([note(target,'psy.deny',claimId(c),seat)]);
  }
  draw();save();return true;
 }
 function humanSpeak(target,kind,extra={}){if(dead||paused||!showRole||!discussionOpen(s))return;popup?.close();if(speak(me,target,kind,extra))pump();}
 function openTheory(){
  if(!discussionOpen(s)||currentClaims().some(c=>c.speaker===me))return;
  const box=el('div','rs-popup'),chosen=[],list=el('div','rs-theory-pick');box.append(el('h3','','전체에게 추리 발표'),el('p','','스파이로 의심하는 두 사람을 고르세요.'),list);
  const submit=button('두 사람 의심 발표',()=>{if(chosen.length===2)humanSpeak(chosen[0],'suspect',{partner:chosen[1]});},'primary');submit.disabled=true;
  for(let i=0;i<s.n;i++)if(i!==me){const b=button(nm(i),()=>{const j=chosen.indexOf(i);if(j>=0)chosen.splice(j,1);else if(chosen.length<2)chosen.push(i);b.classList.toggle('picked',chosen.includes(i));submit.disabled=chosen.length!==2;});list.append(b);}
  box.append(submit,closeButton());openPopup(box);
 }
 const currentQuestion=()=>exchanges(s).find(q=>q.round===s.round && q.attempt===s.rejections+1);
 function askPlayer(){
  if(currentQuestion())return;
  const candidates=ctx.players.filter(p=>bot(p.seat)&&!p.traits?.random).map(p=>{
   const v=discussionView(s,viewFor(s,p.seat)),q=planQuestion(v,me,p.traits);
   const score=(q?.reason==='vote'?2:0)+(p.traits?.patience??5)*.06+(p.seat===s.leader?.35:0)
    +((p.seat+s.round+s.rejections)%s.n)/s.n*.4;
   return {q,score};
  }).filter(x=>x.q).sort((a,b)=>b.score-a.score);
  const q=candidates[0]?.q;
  if(!q || (q.reason==='opinion' && s.rejections>0))return;
  if(recordExchange(s,q)){
   const item={seat:q.asker,target:me,text:questionText(q,person,publicClaims(s))};
   showNotes([item]);save();
  }
 }
 function answerQuestion(){
  const q=currentQuestion();if(!q || q.answer || paused || !discussionOpen(s))return;
  const box=el('div','rs-popup');box.append(el('h3','',person(q.asker)+'의 질문'),el('p','',questionText(q,person,publicClaims(s))));
  for(const [code,label] of Object.entries(answers(q,person)))box.append(button(label,()=>{
   if(paused || !recordExchange(s,null,code))return;
   popup?.close();showNotes([{seat:me,target:q.asker,text:label}]);save();draw();pump();
  }));
  box.append(closeButton());openPopup(box);
 }
 function startVote(){if(dead||paused||!showRole||replyPending||!closeDiscussion(s))return;clearTimeout(timer);botReplyPending=null;draw();save();pump();}
 function selectSeat(i){
  if(!mine()||s.phase!=='team'){openSeat(i);return;}
  if(selected.includes(i))selected=selected.filter(x=>x!==i);else if(selected.length<view().teamSize)selected=[...selected,i].sort((a,b)=>a-b);
  draw();
 }
 function openPopup(content){popup?.close();popup=modal(content,{onClose:()=>{popup=null;}});}
 function closeButton(){return button('닫기',()=>popup?.close());}
 function openSeat(i){
  const v=view(),box=el('div','rs-popup');box.append(el('h3','',nm(i)));
  if(showRole&&(i===me||v.knownSpies.includes(i)||v.revealedRoles))box.append(el('p','',labels[v.revealedRoles?.[i]||(i===me?v.role:'spy')]));
  box.append(el('p','',v.leader===i?'현재 대장':'참가자'),el('p','','원정대 참여 '+v.missions.filter(m=>m.team.includes(i)).length+'회'));
  for(const h of v.history.slice(-8).reverse())box.append(el('p','',(h.round+1)+'차 · '+(h.votes[i]?'찬성':'반대')+' · '+(h.approved?'가결':'부결')));
  if(showRole&&!paused&&discussionOpen(s)&&i!==me&&!currentClaims().some(c=>c.speaker===me)){box.append(button('이 사람 의심하기',()=>humanSpeak(i,'suspect'),'danger'),button('이 사람 옹호하기',()=>humanSpeak(i,'defend'),'primary'));}
  box.append(closeButton());openPopup(box);
 }
 function history(){
  const v=view(),box=el('div','rs-popup');box.append(el('h3','','공개 기록'));
  if(discussionOpen(s)){const active=el('section','rs-history-row');active.append(el('b','','현재 토론'));appendNotes(active,proposalNotes({round:s.round,attempt:s.rejections+1,leader:s.leader,team:s.team}));for(const c of currentClaims())active.append(el('p','',noteHeader({seat:c.speaker,target:c.replyTo??(c.partner!==undefined?null:c.target)})+': '+speechText(c)));box.append(active);}
  if(!v.history.length)box.append(el('p','','아직 공개된 투표가 없어.'));
  for(const h of v.history.slice().reverse()){
   const item=el('section','rs-history-row');item.append(el('b','',(h.round+1)+'차 / '+h.attempt+'번째 제안 · '+(h.approved?'가결':'부결')),el('p','','대장 '+nm(h.leader)+' · 원정대 '+h.team.map(nm).join(', ')),el('p','','찬성: '+h.votes.flatMap((x,i)=>x?[nm(i)]:[]).join(', ')),el('p','','반대: '+h.votes.flatMap((x,i)=>!x?[nm(i)]:[]).join(', ')));
   appendNotes(item,proposalNotes(h));
   for(const c of publicClaims(s).filter(c=>c.round===h.round&&c.attempt===h.attempt))item.append(el('p','',noteHeader({seat:c.speaker,target:c.replyTo??(c.partner!==undefined?null:c.target)})+': '+speechText(c)));
   appendNotes(item,voteNotes(h));
   const m=h.approved&&v.missions.find(x=>x.round===h.round);if(m){item.append(el('p','',(m.success?'임무 성공':'임무 실패')+' · 실패 카드 '+m.fails+'장'));appendNotes(item,missionNotes(m));}
   box.append(item);
  }
  if(v.winner){const end=el('section','rs-history-row');end.append(el('b','','최종 결과'));appendNotes(end,endNotes());box.prepend(end);}
  box.append(closeButton());openPopup(box);
 }
 function help(){
  const v=view(),box=el('div','rs-popup');box.append(el('h3','','게임 방법'),el('p','','대장이 원정대를 고르면 전원이 비밀리에 찬반 투표한다. 과반 찬성 시 원정대만 임무 카드를 낸다.'),el('p','','저항군은 성공 카드만, 스파이는 성공 또는 실패 카드를 낼 수 있다. 임무 실패 카드의 제출자는 공개하지 않는다.'),el('p','','임무 3회 성공은 저항군 승리, 3회 실패 또는 연속 5회 부결은 스파이 승리. 7인 이상 4차 임무는 실패 카드 2장 필요.'),el('p','','현재 필요한 인원: '+v.teamSize+'명 · 실패 조건: '+v.failThreshold+'장'),closeButton());openPopup(box);
 }
 function submitChoice(id){
  if(!mine())return;
  const moves=legalMoves(s),m=s.phase==='vote'?moves.find(m=>m.approve===(id==='approve')):s.phase==='mission'?moves.find(m=>m.fail===(id==='fail')):null;
  if(m&&((s.phase==='vote'&&['approve','reject'].includes(id))||(s.phase==='mission'&&['success','fail'].includes(id))))act(m);
 }
 function save(){if(!dead&&!finished)ctx.autosave?.(clone(s));}
 function finish(){if(dead||finished||!isOver(s))return;finished=true;clearTimeout(timer);ctx.finish(result(s));}
 function draw(){
  if(dead)return;const v=view(),local=mine(),chosen=v.phase==='team'?selected:v.team,last=v.history.at(-1),m=v.missions.at(-1);
  for(let i=0;i<5;i++){const n=missionNodes[i],done=v.missions.find(x=>x.round===i);n.dataset.state=done?done.success?'success':'fail':i===v.round&&!v.winner?'active':'pending';n.title=done?(done.success?'성공':'실패')+' · 실패 카드 '+done.fails+'장':String(i+1)+'차 임무';}
  reject.replaceChildren(el('span','','연속 부결 '+v.rejections+'/5'));for(let i=0;i<5;i++)reject.append(el('i',i<v.rejections?'on':''));
  for(let i=0;i<v.n;i++){
   const {node,detail}=seats[i];node.classList.toggle('active',v.currentSeat===i&&!v.winner);node.classList.toggle('selected',chosen.includes(i));node.setAttribute('aria-pressed',String(chosen.includes(i)));node.setAttribute('aria-label',nm(i)+(chosen.includes(i)?' 원정대':''));
   detail.textContent=v.revealedRoles?labels[v.revealedRoles[i]]:showRole&&v.knownSpies.includes(i)?'스파이':i===me?'내 자리':last?last.votes[i]?'찬성':'반대':'';
  }
  if(!showRole)status.textContent='비밀 역할을 확인하세요';
  else if(v.winner)status.textContent=labels[v.winner]+' 승리!';
  else if(v.phase==='team')status.textContent=(v.round+1)+'차 임무 · '+nm(v.leader)+' 원정대 선정 '+(local?selected.length+'/':'')+v.teamSize+'명';
  else if(discussionOpen(s))status.textContent='토론 · 원정대를 믿을 수 있을까?';
  else if(v.phase==='vote')status.textContent='원정대 찬반 투표 · '+v.submitted+'/'+v.n+'명 제출';
  else status.textContent='비밀 임무 수행 · '+v.submitted+'/'+v.team.length+'명 제출';
  talk.textContent=error||(v.phase==='mission'?'임무 카드는 모두 낼 때까지 비공개':m&&v.phase==='team'?'직전 임무 '+(m.success?'성공':'실패')+' · 실패 카드 '+m.fails+'장':last?'직전 투표 '+(last.approved?'가결':'부결')+' · 찬성 '+last.votes.filter(Boolean).length+'명':'원정대 선정과 투표를 보고 상대를 판단하세요.');
  if(showRole&&discussionOpen(s)){const c=currentClaims().at(-1);talk.textContent=c?noteHeader({seat:c.speaker,target:c.replyTo??(c.partner!==undefined?null:c.target)})+': '+speechText(c):'캐릭터를 터치해 의심하거나 옹호할 수 있어.';}
  if(activeNote&&!error)talk.textContent=noteHeader(activeNote)+': '+activeNote.text;
  actions.replaceChildren();controls.replaceChildren();
  if(!showRole){actions.append(button('내 역할 공개',()=>{showRole=true;draw();pump();},'primary'));}
  else if(v.winner){const b=button('결과 및 기록',finish,'primary');b.disabled=reading();actions.append(b);}
  else if(discussionOpen(s)){const b=button('토론 종료 · 투표 시작',startVote,'primary');b.disabled=paused||!!replyPending;actions.append(b);const q=currentQuestion();if(q&&!q.answer)actions.append(button('질문에 답하기',answerQuestion));if(!currentClaims().some(c=>c.speaker===me)){actions.append(button('전체 추리 발표',openTheory));actions.append(el('small','rs-discussion-hint','캐릭터 터치 → 발언'));}}
  else if(local&&v.phase==='team'){
   const b=button('원정대 확정 '+selected.length+'/'+v.teamSize,()=>{if(selected.length===v.teamSize)act({type:'team',team:selected.slice()});},'primary');b.disabled=selected.length!==v.teamSize;actions.append(b);
  }else if(local&&v.phase==='vote'){actions.append(button('찬성',()=>submitChoice('approve'),'primary'),button('반대',()=>submitChoice('reject'),'danger'));}
  else if(local&&v.phase==='mission'){actions.append(button('성공',()=>submitChoice('success'),'primary'));if(v.role==='spy')actions.append(button('실패',()=>submitChoice('fail'),'danger'));}
  else actions.append(el('span','rs-wait',paused?'AI 일시 정지':reading()?'발언 듣는 중':nm(v.currentSeat)+' 선택 중'));
  controls.append(button('공개 기록',history),button('규칙',help));
  if(showRole&&(!v.winner||reading())){controls.append(button(paused?'AI 재개':'AI 정지',()=>{paused=!paused;draw();pump();}),button(fast?'보통 속도':'빠르게',()=>{fast=!fast;if(activeNote)noteUntil=Date.now()+readTime(activeNote.text);draw();pump();}));}
  // Presentation revisions are independent from authoritative sequence.
  const rev=revision++;
  cards.setView(cardSnapshot(discussionOpen(s)?{...v,currentSeat:-1}:v,rev,showRole));choiceZone.hidden=!(local&&(v.phase==='vote'||v.phase==='mission'));
  if(token)token.setView(tokenSnapshot(v,rev,selected),{animate:false});
  else for(let i=0;i<v.n;i++){seats[i].leader.textContent=i===v.leader?'장':'';seats[i].team.textContent=chosen.includes(i)?'✓':'';}
  roleZone.classList.toggle('rs-hidden-role',!showRole);
 }
 function act(m){
  if(dead||finished||isOver(s)||discussionOpen(s))return;
  const before=s.phase,actor=currentSeat(s),hist=s.history.length,missions=s.missions.length;
  try{applyMove(s,m,ctx.rng);}catch(e){error='선택 오류: '+e.message;paused=true;draw();return;}
  selected=[];draw();save();
  if(s.history.length>hist){const h=s.history.at(-1);fx?.play?.('reveal',{els:seats.map(x=>x.node),power:1,eventId:'vote-'+s.seq});showNotes(voteNotes(h));}
  if(s.missions.length>missions){const x=s.missions.at(-1);fx?.play?.('roundEnd',{text:x.success?'임무 성공':'임무 실패',sub:'실패 카드 '+x.fails+'장',eventId:'mission-'+s.seq});showNotes(missionNotes(x));}
  else if(before==='team'){askPlayer();fx?.sfx?.('card.slide',{eventId:'team-'+s.seq});showNotes(proposalNotes({round:s.round,attempt:s.rejections+1,leader:actor,team:s.team}));}
  if(isOver(s)){showNotes(endNotes());fx?.play?.(s.winner===s.roles[me]?'win':'lose',{el:center,text:labels[s.winner]+' 승리',eventId:'end-'+s.seq});}
  draw();
  pump();
 }
 function pump(){
  clearTimeout(timer);timer=null;if(dead||finished||paused||!showRole)return;
  if(activeNote&&Date.now()<noteUntil){timer=setTimeout(pump,Math.max(1,noteUntil-Date.now()));return;}
  if(activeNote){activeNote=null;display?.clear();}
  if(notes.length){presentNote();timer=setTimeout(pump,Math.max(1,noteUntil-Date.now()));return;}
  draw();if(isOver(s))return;
  if(discussionOpen(s)){
   const claims=currentClaims();
   if(replyPending||botReplyPending){const original=replyPending||botReplyPending,order=[original.target,original.partner,...Array.from({length:s.n},(_,i)=>(s.leader+i)%s.n)];const speaker=order.find(i=>bot(i)&&i!==original.speaker&&!claims.some(c=>c.speaker===i&&c.replyTo!==undefined));if(replyPending)replyPending=null;else botReplyPending=null;
    if(speaker!==undefined){const v=discussionView(s,viewFor(s,speaker)),p=ctx.players[speaker],reply=planReply(v,original,observe(v,p?.traits||{}));if(reply){speak(speaker,reply.target,reply.kind,reply);pump();return;}}
   }
   const botCount=claims.filter(c=>c.speaker!==me&&c.replyTo===undefined).length;
   if(botCount>=Math.min(4,s.n-1))return;
   const candidates=ctx.players.filter(p=>bot(p.seat)&&!p.traits?.random&&!claims.some(c=>c.speaker===p.seat&&c.replyTo===undefined)).map(p=>{
    const v=discussionView(s,viewFor(s,p.seat)),ob=observe(v,p.traits);
    return {p,v,ob,priority:discussionPriority(v,p.traits,ob)};
   }).sort((a,b)=>b.priority-a.priority);
   const next=candidates[0];if(!next || next.priority<=0)return;
   const seq=s.seq;timer=setTimeout(()=>{
    if(dead||paused||s.seq!==seq||!discussionOpen(s))return;
    const {p,v,ob}=next;
    const canCompare=v.missions.some(m=>m.fails) || v.history.some(h=>!h.approved);
    const prior=v.claims.findLast(c=>c.speaker===p.seat&&c.partner!==undefined);
    const theory=ob.level>=5 && canCompare && (!claims.some(c=>c.partner!==undefined)||prior?.round<v.round);
    const c=(theory && planTheory(v,p.traits,ob,ctx.rng)) || planClaim(v,p.traits,ob,ctx.rng);
    if(c)speak(p.seat,c.target,c.kind,c);
    pump();
   },ctx.delay?.(fast?100:950)??950);return;
  }
  if(currentSeat(s)===me)return;
  const seq=s.seq,seat=currentSeat(s),ms=fast?130:s.phase==='team'?2200:s.phase==='vote'?850:1200;
  timer=setTimeout(()=>{if(dead||finished||paused||s.seq!==seq||currentSeat(s)!==seat)return;try{const p=ctx.players[seat];act(botChoose(s,p?.traits||{},ctx.rng,{seat}).move);}catch(e){paused=true;error='AI 중단: '+e.message;draw();}},ctx.delay?.(ms)??ms);
 }
 draw();save();
 return {destroy(){if(dead)return;dead=true;clearTimeout(timer);popup?.close();display?.dispose?.();cards.dispose();token?.destroy();fx?.releaseScope?.();root.remove();}};
}
const CSS=`
.g-resistance{box-sizing:border-box;width:100%;height:100%;min-height:0;max-height:100dvh;color:#f0f3f7;background:#15202b center/cover no-repeat;font:14px system-ui;overflow:hidden}
.g-resistance .rs-body{box-sizing:border-box;height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto minmax(92px,.85fr) auto auto auto;gap:5px;padding:6px 44px 6px 6px;background:#10192375}
.g-resistance .rs-top{display:grid;gap:3px}.g-resistance .rs-missions{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.g-resistance .rs-mission{border:1px solid #536476;border-radius:7px;background:#20303e;display:flex;flex-direction:column;align-items:center;min-width:0;font-size:11px;padding:2px}
.g-resistance .rs-mission[data-state=active]{outline:2px solid #d6b75c;outline-offset:-2px}.g-resistance .rs-mission[data-state=success]{background:#1d4a72}.g-resistance .rs-mission[data-state=fail]{background:#672b36}
.g-resistance .rs-marker{min-width:44px;min-height:44px;display:grid;place-items:center}.g-resistance .rs-reject{display:flex;align-items:center;gap:5px;font-size:11px;padding:0 3px}.g-resistance .rs-reject i{width:9px;height:9px;border-radius:50%;background:#536476}.g-resistance .rs-reject i.on{background:#dd6360}
.g-resistance .rs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:4px;min-height:0}
.g-resistance .rs-grid[data-count="5"],.g-resistance .rs-grid[data-count="6"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.g-resistance .rs-grid[data-count="8"],.g-resistance .rs-grid[data-count="9"],.g-resistance .rs-grid[data-count="10"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.g-resistance .rs-seat[data-ui-role]{position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);align-items:center;justify-items:center;padding:3px!important;min-height:0;min-width:0;background:#293b4cbd;color:inherit;border:1px solid #637689;border-radius:9px;cursor:pointer;overflow:visible}
.g-resistance .rs-seat.active{outline:2px solid #edc970;outline-offset:-2px}.g-resistance .rs-seat.selected{box-shadow:inset 0 0 0 2px #71a9e4}
.g-resistance .rs-avatar{width:min(100%,90px);height:100%;min-height:0;display:grid;place-items:center;overflow:hidden}.g-resistance .rs-avatar>.av{width:100%!important;height:100%!important;min-height:0;min-width:0;margin:0!important;border-radius:7px;background-size:cover}
.g-resistance .rs-name{font-size:clamp(11px,3vw,15px);max-width:100%;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.g-resistance .rs-detail{font-size:10px;min-height:12px;color:#d9e6f3}
.g-resistance .rs-marks{position:absolute;top:0;right:0;display:flex;flex-direction:column;pointer-events:none}.g-resistance .rs-seat-marker{width:27px;height:28px;display:grid;place-items:center}
.g-resistance .rs-seat-marker .ba-token{transform-origin:top right}.g-resistance .rs-bubble{position:absolute;z-index:8;bottom:100%;left:0;right:0;padding:4px!important;font-size:11px;pointer-events:none;background:#e4e8ee;color:#17202b;overflow-wrap:anywhere;border-radius:6px}.g-resistance .rs-bubble:empty{display:none}
.g-resistance .rs-center[data-ui-role]{min-height:0;padding:5px!important;background:#1b2938d9;border:1px solid #657587;border-radius:7px}.g-resistance .rs-status{font-weight:700;font-size:13px}.g-resistance .rs-talk{font-size:11px;color:#ccd8e4;line-height:1.25;min-height:14px}
.g-resistance .rs-chat{display:flex;flex-direction:column;min-height:0;min-width:0;border:1px solid #536476;border-radius:7px;background:#142331e8;overflow:hidden}.g-resistance .rs-chat-title{font-size:11px;font-weight:700;padding:4px 6px;color:#c9d9e9;background:#2a3b4c}.g-resistance .rs-chat-list{overflow:auto;overscroll-behavior:contain;flex:1;min-height:0;padding:0 5px}.g-resistance .rs-chat-row{display:grid;gap:2px;border-bottom:1px solid #64758755;padding:4px 2px;font-size:12px;line-height:1.35;overflow-wrap:anywhere}.g-resistance .rs-chat-who{color:#e5be71;font-size:11px}.g-resistance .rs-chat-line{color:#f0f3f7}.g-resistance .rs-talk{font-size:12px;overflow-wrap:anywhere}.rs-theory-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:8px 0}.rs-theory-pick .picked{outline:2px solid #71a9e4}.g-resistance .rs-bottom{display:grid;grid-template-columns:minmax(70px,1fr) minmax(0,2fr);gap:4px;align-items:center;min-height:0}.g-resistance .rs-role-zone,.g-resistance .rs-choice-zone{min-width:0;max-height:112px;overflow:hidden}.g-resistance .ba-card-zone-header{font-size:10px}.g-resistance .ba-card-zone-count{display:none}.g-resistance .rs-hidden-role{opacity:.8}
.g-resistance .rs-discussion-hint{font-size:10px;max-width:82px;color:#d8e5f1}.g-resistance .rs-actions,.g-resistance .rs-controls{display:flex;gap:4px;align-items:center;min-width:0}.g-resistance .rs-btn[data-ui-role]{flex:1;min-width:0;min-height:40px;padding:4px!important;font-size:12px;border-radius:6px;white-space:normal;color:inherit;background:#314459;border:1px solid #71859b;cursor:pointer}.g-resistance .rs-btn[data-ui-role=button-primary]{background:#2d6494}.g-resistance .rs-btn[data-ui-role=button-danger]{background:#883a43}.g-resistance .rs-btn:disabled{opacity:.45;cursor:default}.g-resistance .rs-controls .rs-btn{min-height:34px;font-size:10px}.g-resistance .rs-wait{flex:1;text-align:center;min-height:35px;display:grid;place-items:center}
.rs-popup{max-height:75dvh;overflow:auto}.rs-popup p{margin:5px 0;font-size:13px}.rs-history-row{padding:8px;border-bottom:1px solid #8885}
@media(orientation:landscape){.g-resistance .rs-body{grid-template-columns:minmax(0,2fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) minmax(80px,1fr) auto auto auto;gap:5px}.g-resistance .rs-top{grid-column:1/-1}.g-resistance .rs-grid{grid-column:1;grid-row:2/6;grid-template-columns:repeat(5,minmax(0,1fr))!important}.g-resistance .rs-center{grid-column:2;grid-row:2}.g-resistance .rs-chat{grid-column:2;grid-row:3}.g-resistance .rs-bottom{grid-column:2;grid-row:4}.g-resistance .rs-actions{grid-column:2;grid-row:5}.g-resistance .rs-controls{grid-column:1/-1;grid-row:6}.g-resistance .rs-avatar{width:min(100%,110px)}}

/* Keep all track sizes independent of speech, card visibility and accumulated history.
   The archive host has no definite height; a percentage alone resolves to auto. */
.g-resistance{height:calc(100dvh - 14px - env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 14px - env(safe-area-inset-bottom,0px));min-width:0;contain:size}
.g-resistance .rs-body{height:100%;min-width:0;overflow:hidden;grid-template-rows:auto minmax(0,1fr) 56px minmax(0,.85fr) 112px 46px 38px}
.g-resistance .rs-grid{min-height:0;min-width:0;contain:size;overflow:hidden}
.g-resistance .rs-seat[data-ui-role]{min-height:0;height:100%;max-height:100%;box-sizing:border-box;overflow:hidden}
.g-resistance .rs-avatar{min-height:0;max-height:100%;min-width:0;contain:size}
.g-resistance .rs-bubble{bottom:auto;top:3px;left:3px;right:3px;max-height:calc(100% - 6px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.g-resistance .rs-center[data-ui-role]{height:100%;box-sizing:border-box;overflow:hidden;min-width:0}
.g-resistance .rs-status{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:18px}
.g-resistance .rs-talk{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:15px;height:30px;min-height:30px;overflow:hidden}
.g-resistance .rs-chat{contain:size;height:100%;box-sizing:border-box}
.g-resistance .rs-chat-title{flex:0 0 auto}
.g-resistance .rs-chat-list{flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;overflow-anchor:none}
.g-resistance .rs-bottom,.g-resistance .rs-actions,.g-resistance .rs-controls{min-height:0;overflow:hidden}
.g-resistance .rs-actions .rs-btn{max-height:46px}.g-resistance .rs-controls .rs-btn{max-height:38px}
@media(orientation:landscape){
 .g-resistance .rs-body{grid-template-rows:auto 56px minmax(0,1fr) 112px 46px 38px}
}
@media(orientation:portrait) and (max-height:650px){
 .g-resistance .rs-body{grid-template-rows:auto minmax(0,1fr) 48px minmax(0,.65fr) 96px 44px 36px}
 .g-resistance .rs-talk{-webkit-line-clamp:1;height:15px;min-height:15px}
}

`;
const game={meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,viewFor,result,mount};
export {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,viewFor,result,mount,cardSnapshot,tokenSnapshot};
export default game;
