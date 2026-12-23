import {engine} from './engine.mjs';
import {artModule} from './art.mjs';
function app(){
const {C,E,fresh,owns,active,reduce}=engine(),{art,icon}=artModule(),$=id=>document.getElementById(id),key='ba.sealed.junior.star-festival.v1';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),pad=i=>String(i).padStart(2,'0'),label={place:'장소',item:'물건',evidence:'단서',device:'장치',event:'친구',trap:'다시 도전'};
const names={triangle:'세모',square:'네모',circle:'동그라미',star:'별',tree:'나무',flower:'꽃',pond:'연못'};
let s=fresh(),msg='',order=[],puzzleId=null,fx=null,last=Date.now(),savedAt=0;
try{const q=JSON.parse(localStorage.getItem(key));if(q?.v===1&&C[q.room]?.[0]==='place'&&C[q.focus]&&Array.isArray(q.seen)&&q.seen.every(i=>C[i])&&Array.isArray(q.retired)&&q.retired.every(i=>q.seen.includes(i))&&q.hints&&Number.isFinite(q.elapsed)&&Number.isFinite(q.mistakes)&&(!q.ending||E[q.ending]))s=q;}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s));savedAt=Date.now();}catch{}};
import('../../../sdk/src/fx.js').then(m=>{fx=m.makeFx({game:'sealed-junior'});}).catch(()=>{});
const b=(text,act,attr='',cls='')=>`<button type="button" class="${cls}" data-act="${act}" ${attr}>${esc(text)}</button>`;
const card=(i,marks=true)=>art(i,s,C,marks);
const clock=()=>{let t=Math.max(0,Math.floor(s.elapsed));$('clock').textContent=s.started?`${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`:'';};
function apply(m){
const old=s;s=reduce(s,m);msg=s===old?'지금은 할 수 없는 일이야. 다른 방법을 찾아보자.':s.note||'';
save();render();
if(s!==old&&s.seen.length>old.seen.length){try{fx?.pop($('maincard').querySelector('.card'),1.035);}catch{}}
if(!old.ending&&s.ending){try{fx?.burst($('maincard').querySelector('.card'),{kind:'confetti',n:34,spread:150,color:'#ffd36a'});}catch{}}
}
function objective(){
if(!owns(s,7)&&!owns(s,10))return '별등이 있던 자리와 친구들을 살펴봐.';
if(!owns(s,21)&&!owns(s,22)&&!owns(s,27))return '별등이 어디로 옮겨졌는지 찾아봐.';
if(!owns(s,22)&&!owns(s,27))return '별등을 안전하게 사용할 수 있게 고쳐 보자.';
if(!owns(s,27))return '고친 별등을 별빛 탑에 가져가자.';
if(!s.bell)return '별등이 켜졌으니 축제 종을 울려 줘.';
if(!s.ready)return '광장에 돌아가 축제 준비가 끝났다고 알려 줘.';
return s.cleared?'모두 함께 축제를 시작하자!':'축제를 시작할 수 있어. 보리 이야기도 확인할 수 있어.';
}
function progress(){
const a=[['별등 찾기',owns(s,21)||owns(s,22)||owns(s,27)],['별등 고치기',owns(s,22)||owns(s,27)],['별등 켜기',owns(s,27)],['종 울리기',s.bell]];
$('progress').innerHTML=a.map(([t,v])=>`<span class="${v?'done':''}">${v?'✓':'○'} ${t}</span>`).join('');
}
function render(){
clock();progress();document.body.dataset.room=String(s.room);$('room').textContent=s.started?C[s.room][1]:'별빛 축제';
$('message').textContent=msg;$('goal').textContent=s.started&&!s.ending?objective():'';
$('goal').hidden=!s.started||!!s.ending;$('controls').hidden=!s.started||!!s.ending;$('progress').hidden=!s.started||!!s.ending;
if(!s.started){$('maincard').innerHTML=`<article class="card intro"><small>SEALED JUNIOR · 꼬마 탐정</small><h1>사라진 별등</h1><div class="art">${card(1,false)}</div><div class="story"><p>오늘은 별빛 축제! 나는 축제의 꼬마 대장이야.</p><p>그런데 축제에 꼭 필요한 별등이 사라졌어. 마을 친구들과 함께 별등을 찾아 축제를 시작하자!</p><p class="gentle">시간 제한 없이 천천히 조사해도 돼. 틀려도 다시 도전할 수 있어.</p></div><div class="actions">${b('조사 시작','start','','primary')}</div></article>`;return;}
if(s.ending){$('maincard').innerHTML=`<article class="card intro ending"><small>사건 해결</small><h1>${esc(E[s.ending])}</h1><div class="art">${card(35,false)}</div><div class="story"><p>별등이 환하게 켜지고 종소리가 울렸어. 기다리던 친구들이 꽃길로 모여들었어!</p><p>${s.cleared?'보리도 함께 웃으며 축제에 참가했어. 네가 직접 단서를 찾아 친구의 오해를 풀어 줬어.':'별빛 축제는 무사히 시작됐어. 별등을 옮겼던 보리의 이야기는 아직 확인하지 못했어.'}</p><p class="gentle">찾은 카드 ${s.seen.length}장 · 도움말 ${s.hintCount}회 · ${Math.floor(s.elapsed/60)}분 ${Math.floor(s.elapsed%60)}초</p></div><div class="actions">${b('다시 놀기','reset','','primary')}${b('사건 기록 보기','endingjournal')}</div></article>`;return;}
const id=s.focus,c=C[id],retired=s.retired.includes(id);let actions='';
if(!retired){
if(id===12||id===24)actions+=b('모양 버튼 누르기','puzzle','','primary');
if([19,21,26].includes(id))actions+=b('물건 사용하기','use','','primary');
if(id===28)actions+=b('종 울리기','bell','','primary');
if(id===31||id===35)actions+=b('찾은 단서 보여 주기','show','','primary');
if(id===35)actions+=b('축제 시작!','finish','','primary');
if(id===32)actions+=b('보관함 다시 열기','view','data-id="12"','primary');
if(id===33)actions+=b('탑 문 다시 열기','view','data-id="24"','primary');
if(id===34)actions+=b('정원으로 돌아가기','view','data-id="5"');
}
$('maincard').innerHTML=`<article class="card ${retired?'retired':''}"><header><span class="number">${pad(id)}</span><span class="kind">${label[c[0]]}${retired?' · 폐기 카드':''}</span>${b('읽어 주기','read','','read')}</header><h2>${esc(c[1])}</h2><button class="art artButton" data-act="zoom" aria-label="그림 크게 보기">${card(id)}</button><div class="story"><p>${esc(c[3])}</p>${retired?'<p class="gentle">이미 사용한 카드야. 다시 읽을 수 있지만 또 사용할 수는 없어.</p>':''}</div><div class="actions">${actions}</div></article>`;
const kinds=[['place','장소'],['item','물건'],['clue','단서'],['device','장치'],['retired','폐기']];
$('dock').innerHTML=kinds.map(([k,t])=>b(t+' '+listIds(k).length,'list',`data-kind="${k}"`)).join('');
}
function listIds(k){return s.seen.filter(i=>k==='retired'?s.retired.includes(i):!s.retired.includes(i)&&(k==='clue'?['evidence','event','trap'].includes(C[i][0]):C[i][0]===k));}
function modal(title,html){$('modalTitle').textContent=title;$('modalBody').innerHTML=html;if(!$('modal').open)$('modal').showModal();}
function close(){if($('modal').open)$('modal').close();puzzleId=null;order=[];}
function entry(i,act='view'){return `<button class="entry" data-act="${act}" data-id="${i}"><span class="thumb">${card(i)}</span><span><b>${pad(i)} · ${esc(C[i][1])}</b><small>${label[C[i][0]]}</small></span></button>`;}
function list(k){const ids=listIds(k);modal(({place:'가 본 장소',item:'가지고 있는 물건',clue:'모은 단서와 친구 이야기',device:'발견한 장치',retired:'사용한 카드'})[k],ids.map(i=>entry(i)).join('')||'<p>아직 모은 카드가 없어. 그림을 잘 살펴봐!</p>');}
function speak(text){if(!('speechSynthesis'in window)){msg='이 기기에서는 읽어 주기를 지원하지 않아.';$('message').textContent=msg;return;}try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=.88;window.speechSynthesis.speak(u);}catch{msg='읽어 주기를 시작하지 못했어.';$('message').textContent=msg;}}
function zoom(){const i=s.focus;modal(C[i][1],`<div class="zoomArt">${card(i)}</div><p>${esc(C[i][3])}</p>${b('그림 설명 듣기','readart','data-id="'+i+'"')}`);}
function use(){const ids=listIds('item');modal('어떤 물건을 사용할까?',`<p>지금 보고 있는 <b>${esc(C[s.focus][1])}</b>에 맞는 물건을 골라 봐.</p>`+ids.map(i=>entry(i,'useitem')).join('')+(ids.length?'':'<p>사용할 물건이 아직 없어.</p>'));}
function show(){const ids=s.seen.filter(i=>active(s,i)&&C[i][0]==='evidence');modal('어떤 단서를 보여 줄까?',`<p>단추 시장님에게 알아낸 사실을 보여 줘. 한 번에 한 장씩 이야기할 수 있어.</p>`+ids.map(i=>entry(i,'showcard')).join(''));}
function puzzle(){puzzleId=s.focus;order=[];renderPuzzle();}
function renderPuzzle(){if(![12,24].includes(puzzleId))return;const opts=puzzleId===12?['triangle','square','circle','star']:['tree','flower','pond','star'];const title=puzzleId===12?'준비실 보관함':'별빛 탑 입구';
modal(title,`<p>${puzzleId===12?'광장 깃발의 모양을 왼쪽부터 눌러 봐.':'정원 지도에서 출발점부터 탑까지 만나는 그림을 눌러 봐.'}</p><div class="slots">${[0,1,2].map(i=>`<div class="slot">${order[i]?icon(order[i]):`<span>${i+1}</span>`}</div>`).join('')}</div><div class="symbols">${opts.map(k=>`<button data-act="symbol" data-symbol="${k}" aria-label="${names[k]}" ${order.length===3?'disabled':''}>${icon(k)}<span>${names[k]}</span></button>`).join('')}</div><div class="actions">${b('하나 지우기','erase',order.length?'':'disabled')}${b('열어 보기','trycode',order.length===3?'':'disabled','primary')}</div>`);}
function hintSpec(){
const h=i=>owns(s,i);
if(!h(7))return ['start','별등이 있던 자리를 먼저 확인해 보자.','광장 가운데의 비어 있는 받침을 잘 살펴봐.','광장에서 07번을 꺼내 봐.'];
if(!h(10))return ['friend','별등이 옮겨졌다면 누군가 알고 있지 않을까?','광장의 여우 친구에게 이야기를 들어 봐.','광장 10번 보리를 만나 봐.'];
if(!h(13))return ['locker','보리의 수레를 고칠 부품이 준비실에 있을 것 같아.','보관함의 모양 버튼과 광장 깃발을 비교해 봐.','광장 11번의 세모, 동그라미, 별 순서로 12번 보관함을 열어.'];
if(!h(14))return ['wheel','열린 보관함 안에 필요한 물건이 있어.','열린 보관함 카드에서 물건 번호를 살펴봐.','준비실에서 14번 바퀴를 꺼내.'];
if(!h(20))return ['cart','별등을 옮긴 수레가 어디에 있는지 생각해 봐.','정원의 수레에 빠진 물건이 무엇인지 봐.','정원 19번 수레에 14번 바퀴를 사용해.'];
if(!h(21))return ['lamp','수레가 바로 섰으니 별 그림 상자를 살펴볼 수 있어.','고친 수레 카드에 상자 번호가 있어.','정원에서 21번을 꺼내.'];
if(!h(22)&&!h(27))return ['repair','별등이 젖은 채로는 켤 수 없어.','작업실의 부품 선반과 수리 안내를 찾아 봐.','작업실 16번에서 18번 마른 받침을 꺼내 21번 별등에 사용해.'];
if(!h(6))return ['tower','별등을 탑에 가져가려면 정원 길을 찾아야 해.','정원 23번 안내 표지와 25번 지도를 봐.','24번 탑 문에서 나무, 연못, 별 순으로 눌러.'];
if(!h(27))return ['install','수리한 별등과 같은 모양의 자리가 탑에 있어.','탑의 빈 별등 자리를 살펴봐.','26번에 22번 별등을 사용해.'];
if(!s.bell)return ['bell','별등이 켜졌으니 이제 축제를 시작할 준비가 됐어.','탑에서 종을 찾아 봐.','28번 종을 울려.'];
if(!s.ready)return ['ready','친구들이 준비가 끝난 사실을 알아야 해.','광장의 단추 시장님에게 종을 울린 기록을 보여 줘.','31번 시장님에게 29번을 보여 줘.'];
if(!s.cleared)return ['fair','축제는 시작할 수 있어. 하지만 보리가 왜 별등을 옮겼는지 궁금하지 않아?','준비실의 운반표를 찾아 시장님에게 보여 줘.','13번 열린 보관함의 15번 운반표를 31번 또는 35번에 보여 줘.'];
return ['finish','모두 준비됐어!','출발 준비 카드로 돌아가자.','35번에서 축제 시작을 누르면 끝이야.'];}
function hint(){const [k,...lines]=hintSpec(),level=s.hints[k]||0;modal('도움말',`<p>막혔을 때만 조금씩 열어 봐. 도움말을 써도 괜찮아!</p>`+lines.slice(0,level).map((t,i)=>`<div class="hint"><b>도움 ${i+1}</b><p>${esc(t)}</p></div>`).join('')+(level<3?b(level===0?'작은 도움 보기':level===1?'조금 더 알려 줘':'방법을 알려 줘','reveal',`data-key="${k}" data-level="${level+1}"`,'primary'):'<p>이 단계의 도움말을 모두 봤어. 다시 조사해 보자.</p>'));}
function journal(){const facts=s.seen.filter(i=>C[i][0]==='evidence'||C[i][0]==='event');modal('나의 조사 수첩',`<div class="hint"><b>나의 임무</b><p>${s.ending?'축제 준비를 마쳤어!':esc(objective())}</p></div><p>내가 발견한 단서를 다시 볼 수 있어.</p>`+facts.map(i=>s.ending?`<div class="entry"><span class="thumb">${card(i)}</span><span><b>${pad(i)} · ${esc(C[i][1])}</b><small>${esc(C[i][3])}</small></span></div>`:entry(i)).join(''));}
function help(){modal('조사하는 방법','<p>① 장소 그림에서 숫자를 찾아 카드 번호를 입력해.</p><p>② 물건이나 단서를 얻으면 보관함에서 다시 볼 수 있어.</p><p>③ 장치의 모양 버튼은 장치에서 눌러야 해. 카드 번호와 달라.</p><p>④ 물건을 알맞은 곳에 사용하면 새 카드가 나오고, 사용한 카드는 폐기함에 들어가.</p><p>⑤ 친구에게 단서를 보여 주면 이야기가 달라질 수 있어.</p><p>틀려도 게임은 끝나지 않아. 언제든 도움말을 볼 수 있어.</p>');}
document.addEventListener('click',e=>{const q=e.target.closest('[data-act]');if(!q||q.disabled)return;const a=q.dataset.act,id=Number(q.dataset.id);
if(a==='start'){apply({type:'start'});return;}
if(a==='reset'){if(s.ending||confirm('지금까지의 조사를 지우고 처음부터 할까?')){close();s=fresh();msg='';save();render();}return;}
if(a==='help'){help();return;}if(a==='close'){close();return;}if(a==='endingjournal'){journal();return;}if(!s.started||s.ending)return;
if(a==='read'){speak(C[s.focus][1]+'. '+C[s.focus][3]);return;}if(a==='readart'){speak(C[id][4]);return;}if(a==='zoom'){zoom();return;}
if(a==='list'){list(q.dataset.kind);return;}if(a==='place'){close();apply({type:'view',id:s.room});return;}if(a==='view'){close();apply({type:'view',id});return;}
if(a==='journal'){journal();return;}if(a==='hint'){hint();return;}if(a==='reveal'){const k=q.dataset.key,l=Number(q.dataset.level);if(hintSpec()[0]===k){s=reduce(s,{type:'hint',key:k,level:l});save();hint();}return;}
if(a==='use'){use();return;}if(a==='useitem'){close();apply({type:'use',id});return;}if(a==='show'){show();return;}if(a==='showcard'){close();apply({type:'show',id});return;}
if(a==='puzzle'){puzzle();return;}if(a==='symbol'){if(order.length<3){order.push(q.dataset.symbol);renderPuzzle();}return;}if(a==='erase'){order.pop();renderPuzzle();return;}if(a==='trycode'){const picked=order.slice();close();apply({type:'unlock',order:picked});return;}
if(a==='bell'){apply({type:'bell'});return;}if(a==='finish'){if(!s.cleared&&!confirm('축제를 시작하면 오늘 조사가 끝나. 보리 이야기를 더 알아보려면 취소해도 돼. 시작할까?'))return;apply({type:'finish'});}
});
$('drawform').addEventListener('submit',e=>{e.preventDefault();const v=$('number').value.trim();if(!/^\d{1,2}$/.test(v)){msg='01~36 사이의 카드 번호를 적어 줘.';$('message').textContent=msg;return;}$('number').value='';$('number').blur();apply({type:'draw',id:Number(v)});});
const timer=setInterval(()=>{const now=Date.now(),d=Math.floor((now-last)/1000);if(d<1)return;last+=d*1000;if(s.started&&!s.ending&&!document.hidden){s=reduce(s,{type:'tick',seconds:Math.min(5,d)});clock();if(now-savedAt>5000)save();}},500);
document.addEventListener('visibilitychange',()=>{last=Date.now();save();});
window.addEventListener('pagehide',()=>{save();try{window.speechSynthesis?.cancel();fx?.cancelLocalEffects?.();}catch{}});
render();
}
app();
