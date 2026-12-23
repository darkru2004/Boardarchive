import {THEME_IDS,PROFILES,TYPE,REFERENCE,cssVariables,contrastReport,NUMERIC_ROLES} from '../../sdk/core/theme-v3-spec.js';
const $=s=>document.querySelector(s);
const make=(tag,attrs={},...children)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else n.setAttribute(k,String(v))}for(const c of children)n.append(c?.nodeType?c:document.createTextNode(String(c)));return n};
const text=(role,value,tag='span',attrs={})=>make(tag,{'data-type':role,...(NUMERIC_ROLES[role]?{'data-number-role':role,'data-number-mode':'text'}:{}),...attrs},value);
const panel=(role,...children)=>make('section',{class:'panel','data-ui-role':role},...children);
const card=(v,back=false)=>make('span',{class:'card'+(back?' back':''),'data-identity':'card-face','aria-label':back?'덱 뒷면':v},v);
const btn=(v,variant,disabled=false)=>text('button',v,'button',{class:'btn '+variant,'data-ui-role':'button-'+variant,type:'button',...(disabled?{disabled:''}:{})});
const stat=(role,label,value)=>make('span',{class:'stat'},text('label',label),text(role,value));
function seat(p){const el=panel('panel-player',
 make('div',{class:'seat-head'},make('span',{class:'avatar','data-ui-role':p.seat===0?'avatar-active':'avatar-inactive','data-active':p.seat===0},p.name.slice(0,1)),make('div',{class:'identity'},text('body',p.name,'strong',{class:'seat-name'}),text('label',p.status))),
 make('div',{class:'score','data-ui-role':'counter-score'},text('score-total',p.total),text('score-target','/ '+REFERENCE.target)),
 make('div',{class:'progress-track','aria-label':'점수 진행률'},make('i')),
 make('div',{class:'hand'},...p.cards.map(v=>card(v))),
 make('div',{class:'stats'},stat('score-round','이번 판',p.round),stat('count','수집',p.count+'/7'),stat('score-projected','예상',p.projected))
 );el.classList.add('seat');if(p.seat===0)el.classList.add('mine');el.dataset.seat=p.seat;el.dataset.active=p.seat===0;return el}
function render(id){
 const p=PROFILES[id];const s=make('article',{class:'scene','data-theme':id,'data-finish':p.finish.surface,'data-edge':p.finish.edge},
  make('header',{class:'screen-head','data-ui-role':'panel-screen'},text('title','FLIP 7','h1',{class:'title'}),make('div',{class:'head-info'},text('turn','ROUND '+REFERENCE.round),text('deck-remaining',REFERENCE.deck+'장 남음'),text('objective','목표 '+REFERENCE.target+'점'))),
  make('section',{class:'panel table','data-ui-role':'panel-table'},make('div',{class:'draw-pair'},card('DRAW',true),card(REFERENCE.latest)),make('div',{class:'table-info'},text('body','가사이 유노','strong'),text('body','보너스 카드 획득'),text('label','최근 카드 · +10점'))),
  make('div',{class:'players'},...REFERENCE.players.map(seat)),
  make('div',{class:'actions'},btn('HIT · 한 장 더','primary'),btn('STAY · 멈춤','secondary')),
  make('section',{class:'panel log','data-ui-role':'panel-log'},text('body','게임 기록','h2'),...REFERENCE.logs.map(v=>text('log',v))),
  make('p',{class:'reference-note'},'아래는 공용 표현 규격 시험 영역. 실제 플립 7 구성품이 아님.'),
  make('section',{class:'extras'},
   panel('panel-standard',text('label','숫자·자원'),stat('resource','칩',12),stat('progress','진행','3/7'),text('delta','+26','div',{class:'delta'})),
   panel('panel-standard',text('label','캐릭터'),text('speech','조금 더 받을까?','div',{class:'speech','data-ui-role':'bubble-speech'}),text('thought','위험하다…','div',{class:'thought','data-ui-role':'bubble-thought'})),
   panel('panel-standard',text('label','주사위·토큰·슬롯'),make('div',{class:'tray','data-material':p.dice.material},make('span',{class:'die','aria-label':'주사위 5'},'⚄'),make('span',{class:'chip','aria-label':'자원 칩 3'},'3'),make('span',{class:'empty-slot','data-ui-role':'slot-card'},'슬롯')),make('p',{class:'material-label'},p.dice.material+' / '+p.dice.tray+' / '+p.token.material)),
   panel('panel-standard',text('label','상태·아이콘'),btn('⚙ 설정','secondary'),btn('취소','danger'),btn('선택 불가','secondary',true))
  )
 );
 for(const [k,v] of Object.entries(cssVariables(id)))s.style.setProperty(k,v);
 for(const el of s.querySelectorAll('[data-type]')){const t=TYPE[el.dataset.type];el.style.setProperty('--role-size',t.size+'px');el.style.setProperty('--role-weight',t.weight);el.style.setProperty('--role-line',String(t.line));el.style.setProperty('--role-font','var(--v3-font-'+t.font+')')}
 $('#reference').replaceChildren(s);
 $('#meta').textContent=p.label+' · '+p.finish.name+' · 텍스트 숫자 기준';
 const report=contrastReport(id);$('#spec').replaceChildren(make('h2',{},'표준 규격 / '+id),make('div',{class:'swatches'},...Object.entries(p.palette).map(([k,v])=>make('span',{style:'background:'+v},k+' '+v))),make('pre',{},JSON.stringify({fonts:p.fonts,numberAtlasKey:p.numberAtlasKey,numberPolicy:NUMERIC_ROLES,contrast:report,material:p.finish,dice:p.dice,token:p.token},null,2)));
}
for(const id of THEME_IDS)$('#theme').append(make('option',{value:id},id.toUpperCase()+' · '+PROFILES[id].label));
$('#theme').value='casino';$('#theme').addEventListener('change',e=>render(e.target.value));$('#show-spec').addEventListener('change',e=>$('#spec').hidden=!e.target.checked);render('casino');
