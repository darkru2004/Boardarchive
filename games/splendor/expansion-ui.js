import {CITIES,POSTS,MODULES,hasModule} from './expansion-data.js';
import {newExpansionGame,expansionLegalMoves,expansionApplyMove,expansionInvariant,expansionBotChoose,expansionRegistry as REG,expansionResult} from './expansion-engine.js';
import {bonuses,prestige,eligibleCities,holdsOn,sum} from './expansion-rules.js';
import {createCompleteArt,completeCardHTML,COMPLETE_CSS,EFFECT_LABELS} from './complete-presentation.js';
import {NOBLES} from '../splendor.js';
const NAMES=['다이아몬드','사파이어','에메랄드','루비','오닉스','금'];
const SHORT=['흰','파','초','빨','검','금'];
const COLORS=['#e8e5df','#287bc5','#288d55','#be3946','#33313a','#d9aa37'];
const MODES=[['city','대도시','도시 목표로 승리'],['post','교역소','영구 특수 능력'],['stronghold','성채','카드 점유와 정복'],['orient','동방무역','특수 카드 30장']];
const POST_NAMES={'buy-gem':'구매 후 일반 보석 1개','take-two-extra':'같은 색 2개 획득 후 다른 색 1개','gold-double':'금 1개를 같은 색 보석 2개로','post-prestige':'교역소마다 명성 1점','reserve-choice':'덱 2장 중 1장 예약'};
const CITY_NAMES={madrid:'마드리드',amboise:'앙부아즈',timbuktu:'팀북투',delhi:'델리',samarkand:'사마르칸트',seoul:'서울',krakow:'크라쿠프'};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=esc;
const cardName=id=>{const c=REG.get(id);return c?c.lv+'단계 '+(c.col==null?(EFFECT_LABELS[c.effect]||'특수'):NAMES[c.col])+' · '+c.pts+'점 · #'+id:'카드';};
const gem=(i,n)=>'<span class="sx-gem" style="--gem:'+COLORS[i]+'" title="'+NAMES[i]+'">'+(n??SHORT[i])+'</span>';
const req=a=>a.map((v,i)=>v?gem(i,v):'').join('');
const deckName=d=>(d>=3?'동방 ':'본판 ')+(d%3+1)+'단계';
const btn=(text,key,extra='')=>'<button type="button" data-sx="'+key+'" '+extra+'>'+text+'</button>';
export function mountModeChooser(container,ctx,start,{network=false}={}){
  const screen=document.createElement('div');screen.className='sx-mode-chooser';
  screen.innerHTML='<style>'+CHOOSER_CSS+'</style><section role="dialog" aria-modal="true" aria-label="확장 선택"><h2>스플렌더 확장 선택</h2><p>'+(network?'방장이 선택한 확장 조합으로 모든 참가자가 시작한다.':'새 게임으로 시작한다. 기존 진행 중인 판은 교체된다.')+'</p>'+MODES.map(([k,name,desc])=>'<label><input type="checkbox" value="'+MODULES[k]+'"><span><b>'+name+'</b><small>'+desc+'</small></span></label>').join('')+'<div class="sx-mode-buttons"><button data-mode="all">전체 확장</button><button data-mode="cancel">'+(network?'본판 시작':'취소')+'</button><button data-mode="start" disabled>확장 시작</button></div></section>';
  container.append(screen);
  const inputs=[...screen.querySelectorAll('input')],go=screen.querySelector('[data-mode=start]');
  const mask=()=>inputs.reduce((n,i)=>n+(i.checked?Number(i.value):0),0);
  const refresh=()=>{go.disabled=!mask();};screen.addEventListener('change',refresh);
  screen.addEventListener('click',e=>{const k=e.target.closest('[data-mode]')?.dataset.mode;if(k==='all'){inputs.forEach(i=>i.checked=true);refresh();}else if(k==='cancel'){screen.remove();if(network)start(0);}else if(k==='start'&&mask()){const m=mask();screen.remove();start(m);}});
  return screen;
}
const CHOOSER_CSS='.sx-mode-chooser{position:fixed;inset:0;z-index:150;background:#000b;display:grid;place-items:center;padding:12px;color:#f5e9cd}.sx-mode-chooser section{width:min(440px,100%);max-height:90dvh;overflow:auto;background:#1e2529;border:1px solid #b69a60;border-radius:14px;padding:18px}.sx-mode-chooser h2{font-size:20px;margin:0 0 8px}.sx-mode-chooser p{font-size:13px}.sx-mode-chooser label{display:flex;align-items:center;gap:12px;border-bottom:1px solid #fff2;padding:10px;cursor:pointer}.sx-mode-chooser input{width:20px;height:20px}.sx-mode-chooser small{display:block;color:#c7c2b3}.sx-mode-buttons{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.sx-mode-buttons button{min-height:44px;padding:8px 12px;border-radius:7px;background:#c5a66b;color:#211609;border:0;font-weight:700}.sx-mode-buttons button:disabled{opacity:.4}';
export function mountExpansion(container,ctx,mask,resume=null){
  const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest';
  let s=guest?net.view:resume||newExpansionGame({players:ctx.players,rng:ctx.rng,mask});
  if(s.v!==2||s.n!==ctx.players.length||s.mask!==mask)throw Error('확장 저장 상태 불일치');
  if(!guest)expansionInvariant(s);
  const hs=guest?net.seat:ctx.players.findIndex(p=>p.human);
  if(hs<0)throw Error('사람 좌석 없음');
  let dead=false,timer=null,selected=null,gems=[],dialog=null,error='',finished=false,waiting=false,lost=!!net?.lost,endResult=guest?net.result:null,lastRev=guest?net.rev:-1;
  const offs=[];
  const artStyle=document.createElement('style'),root=document.createElement('div');root.className='g-splendor sx-root';
  container.replaceChildren(artStyle,root);
  artStyle.textContent=BASE_CSS+COMPLETE_CSS+CSS;
  const art=createCompleteArt(ctx,(cls,url)=>artStyle.append('.g-splendor .'+cls+'{background-image:url("'+url+'")}\n'));
  const goldSlots=ctx.artAt?.('token-y'),gold=Array.isArray(goldSlots)?goldSlots[0]:ctx.art?.('token-y')?.[0];
  const goldFace=typeof gold==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(gold)?'sx-gold-token-art':'';
  if(goldFace)artStyle.append('.g-splendor .'+goldFace+'{background-image:url("'+gold+'")}\n');
  const gem=(i,n,bonus=false)=>{
    const face=i<5?art.get(bonus?'complete-gem':'complete-cost-chip',i):goldFace;
    return '<span class="sx-gem'+(face?' sx-art-gem '+face:'')+'" style="--gem:'+COLORS[i]+'" title="'+NAMES[i]+'">'+(face?'<b>'+(n??SHORT[i])+'</b>':(n??SHORT[i]))+'</span>';
  };
  const req=a=>a.map((v,i)=>v?gem(i,v,true):'').join('');
  const fx=ctx.fx?.scope?.(root);
  const name=seat=>esc(seat===hs?'나':ctx.players[seat]?.name||('플레이어 '+(seat+1)));
  const isMine=()=>s.turn===hs&&!s.over&&!waiting&&!lost;
  const me=()=>s.players[hs];
  const legal=()=>isMine()?expansionLegalMoves(s):[];
  const sayPhase=()=>({act:'행동 선택',effects:'특수 효과 처리',conquest:'정복 추가 구매',discard:'보석 반납',noble:'귀족 선택',post:'교역소 선택','reserve-choice':'예약 카드 선택'}[s.phase]||s.phase);
  const save=()=>{if(!net)ctx.autosave?.(JSON.parse(JSON.stringify(s)));};
  function sound(m){try{fx?.sfx?.(['buy','buy-reserved','conquest','free'].includes(m.t)?'card':m.t.startsWith('take')?'chips':'tap');}catch{}}
  function cardHTML(id,owned=null){
    const c=REG.get(id);if(!c)return '<div class="sx-empty"></div>';
    const cc=completeCardHTML(c,{owned},art,i=>gem(i,'◆'));
    const actual=owned?.col??c.col;
    const info=(c.sacrifice?'희생 '+SHORT[c.sacrifice.color]+' 2장':req(c.cost||[]));
    const fallback='<div class="sx-fallback" style="--gem:'+COLORS[actual??0]+'"><div><b>'+c.pts+'</b>'+gem(actual??5,c.col==null?'?':'◆')+'</div><span>'+(c.deck==='orient'?'동방 ':'')+c.lv+'단계</span><small>'+esc(EFFECT_LABELS[c.effect]||((owned?.units??c.units)>1?'보너스 ×2':''))+'</small><div>'+info+'</div></div>';
    const h=holdsOn(s,id);
    return (cc||fallback)+(h.length?'<span class="sx-hold" style="--seat:'+(['#a84d39','#386fa5','#488d57','#b68a35'][h[0].seat])+'">♜ '+name(h[0].seat)+' ×'+h.length+'</span>':'');
  }
  function cardButton(id,key='card',owned=null){
    if(id==null)return '<div class="sx-slot sx-empty"></div>';
    return '<button type="button" class="sx-slot'+(selected?.id===id?' selected':'')+'" data-sx="'+key+'" data-id="'+attr(id)+'" aria-label="'+attr(cardName(id))+'">'+cardHTML(id,owned)+'</button>';
  }
  const nobleArtSeen=new Set();
  function objectiveHTML(){
    if(s.cities.length)return s.cities.map(id=>{const c=CITIES.find(x=>x.id===id),ok=eligibleCities(s,me(),REG).includes(id),scene=art.get('complete-city-illustration',['madrid','amboise','timbuktu','delhi','samarkand','seoul','krakow'].indexOf(c.tile)),frame=art.get('complete-objective',1);return '<div class="sx-objective'+(ok?' met':'')+(scene||frame?' sx-noble-art '+(scene||frame):'')+'"><b>'+CITY_NAMES[c.tile]+' · '+c.pts+'점</b><div>'+req(c.req)+(c.other?'<small>다른 동일색 '+c.other+'장</small>':'')+'</div></div>';}).join('');
    return s.nobles.map(k=>{
      const slots=ctx.artAt?.('noble'),legacy=Array.isArray(slots)?slots[k]:ctx.art?.('noble')?.[k];
      const valid=typeof legacy==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(legacy);
      const cls='sx-noble-art-'+k;
      if(valid&&!nobleArtSeen.has(k)){nobleArtSeen.add(k);artStyle.append('.sx-root .'+cls+'{background-image:url("'+legacy+'")}\n');}
      const portrait=art.get('complete-noble-portrait',k),frame=valid?cls:art.get('complete-objective',0);
      if(portrait)return '<div class="sx-objective sx-portrait-layout"><span class="sx-portrait '+portrait+'" aria-hidden="true"></span><div class="sx-portrait-meta"><b>귀족 '+(k+1)+' · 3점</b><div>'+req(NOBLES[k])+'</div></div></div>';
      return '<div class="sx-objective'+(frame?' sx-noble-art '+frame:'')+'"><b>귀족 '+(k+1)+' · 3점</b><div>'+req(NOBLES[k])+'</div></div>';
    }).join('');
  }
  function playerHTML(p,i){
    return '<button type="button" class="sx-player'+(i===s.turn?' turn':'')+'" data-sx="player" data-seat="'+i+'"><b>'+name(i)+' · '+prestige(p,REG)+'점</b><small>카드 '+p.owned.length+' · 예약 '+p.res.length+' · '+(hasModule(mask,'post')?'교역소 '+p.posts.length:'보석 '+sum(p.tok))+'</small><div>'+bonuses(p).map((v,c)=>gem(c,v,true)).join('')+'</div><div>'+p.tok.map((v,c)=>gem(c,v)).join('')+'</div></button>';
  }
  function describe(m){
    const c=m.id!=null?REG.get(m.id):null;
    switch(m.t){
      case 'take':return '보석 받기 '+m.g.map(x=>SHORT[x]).join('·');
      case 'take2':return SHORT[m.c]+' 2개 받기';
      case 'reserve':return '카드 예약';
      case 'reserve-deck':return deckName(m.d)+' 덱 예약';
      case 'reserve-pick':return '이 카드 예약: '+cardName(m.id);
      case 'buy':case 'buy-reserved':case 'conquest':{
        const p=m.plan,parts=p.paid.map((v,i)=>v?SHORT[i]+v:'').filter(Boolean);
        if(p.virtual.length)parts.push('가상 금 카드 '+p.virtual.length+'장');
        if(p.sacrifice.length)parts.push('희생 '+p.sacrifice.map(cardName).join(' / '));
        if(m.copy!=null)parts.push('복제: '+cardName(m.copy));
        return (m.t==='conquest'?'정복 구매':'구매')+' · '+(parts.join(', ')||'무료');
      }
      case 'free':return '무료 획득'+(m.copy!=null?' · 복제 '+cardName(m.copy):'');
      case 'hold-place':return m.from==null?'성채 배치':'성채 이동: '+cardName(m.from);
      case 'hold-remove':return '상대 성채 제거';
      case 'effect-gem':return NAMES[m.c]+' 추가 획득';
      case 'skip-conquest':return '정복 건너뛰기';
      case 'discard':return NAMES[m.c]+' 반납';
      case 'noble':return '귀족 '+(m.k+1)+' 선택';
      case 'post':return POST_NAMES[m.id];
      case 'pass':return '패스';
      default:return m.t;
    }
  }
  let actionList=[];
  function actionButtons(ms){
    const start=actionList.length;actionList.push(...ms);
    return ms.map((m,i)=>btn(esc(describe(m)),'move','data-index="'+(start+i)+'"')).join('');
  }
  function selectedMoves(ms){
    if(!selected)return [];
    if(selected.kind==='deck')return ms.filter(m=>m.t==='reserve-deck'&&m.d===selected.d);
    return ms.filter(m=>m.id===selected.id&&['buy','buy-reserved','conquest','reserve','free','hold-place','hold-remove','reserve-pick'].includes(m.t));
  }
  function modal(ms){
    if(dialog?.kind==='player'){
      const i=dialog.seat,p=s.players[i];
      const rs=p.res.map(r=>i===hs||r.open?cardButton(r.id):'<div class="sx-hidden-card">'+deckName(((r.deck??REG.get(r.id)?.deck)==='orient'?3:0)+(r.lv??REG.get(r.id)?.lv??1)-1)+'</div>').join('');
      return '<div class="sx-overlay"><section><h3>'+name(i)+' · '+prestige(p,REG)+'점</h3><p>보유 카드</p><div class="sx-detail-cards">'+p.owned.map(o=>cardButton(o.id,'owned',o)).join('')+'</div><p>예약 카드</p><div class="sx-detail-cards">'+rs+'</div><p>교역소: '+p.posts.map(x=>esc(POST_NAMES[x])).join(' / ')+'</p>'+btn('닫기','close')+'</section></div>';
    }
    if(dialog?.kind==='rules')return '<div class="sx-overlay"><section><h3>확장 규칙</h3><p>기본 규칙: 다른 색 3개(가능한 만큼), 또는 4개 이상 남은 같은 색 2개 획득. 구매·예약 중 하나를 선택한다. 차례 종료 시 토큰 10개 제한.</p>'+MODES.filter(([k])=>hasModule(mask,k)).map(([k,n,d])=>'<h4>'+n+'</h4><p>'+d+'</p>').join('')+'<p>도시 모드는 귀족과 15점 종료 대신 도시 조건 달성이 필요하다. 이중 보너스는 할인 2개, 카드 장수 1장이다. 성채는 상대 점유 카드 구매·예약을 막고, 내 성채 3개로 추가 구매 가능하다.</p>'+btn('닫기','close')+'</section></div>';
    if(!selected)return '';
    const c=selected.kind==='card'?REG.get(selected.id):null;
    return '<div class="sx-overlay"><section><h3>'+esc(c?cardName(c.id):deckName(selected.d)+' 덱')+'</h3>'+(c?'<div class="sx-zoom">'+cardHTML(c.id)+'</div><p>'+esc(EFFECT_LABELS[c.effect]||'')+(c.sacrifice?' · '+NAMES[c.sacrifice.color]+' 카드 2장 희생':'')+'</p>':'')+'<div class="sx-options">'+(actionButtons(selectedMoves(ms))||'<small>현재 가능한 행동 없음</small>')+'</div>'+btn('닫기','close')+'</section></div>';
  }
  function render(){
    if(dead)return;
    actionList=[];
    const ms=legal(),p=me(),orient=hasModule(mask,'orient');
    const rows=[2,1,0].map(lv=>'<div class="sx-market-row"><small class="sx-level">'+(lv+1)+'</small>'+s.market[lv].map(id=>cardButton(id)).join('')+(orient?s.market[lv+3].map(id=>cardButton(id)).join(''):'')+'</div>').join('');
    const immediate=ms.filter(m=>!['buy','buy-reserved','reserve','reserve-deck','take','take2','free','hold-place','hold-remove','conquest','reserve-pick'].includes(m.t));
    const pickMove=ms.filter(m=>m.t==='take'&&JSON.stringify([...m.g].sort())===JSON.stringify([...gems].sort())||m.t==='take2'&&gems.length===2&&gems.every(c=>c===m.c));
    const postStrip=hasModule(mask,'post')?'<div class="sx-posts">'+POSTS.map((x,i)=>{const a=art.get('complete-post-icon',i);return '<button data-sx="post-info" data-post="'+x.id+'" class="'+(p.posts.includes(x.id)?'owned':'')+'" title="'+attr(POST_NAMES[x.id])+'">'+(a?'<span class="'+a+'"></span>':'<b>'+(i+1)+'</b>')+'<small>'+req(x.req)+'</small></button>';}).join('')+'</div>':'';
    root.classList.toggle('sx-orient',orient);
    root.innerHTML='<div class="sx-top"><b>'+s.round+'라운드 · '+name(s.turn)+' · '+(s.ending?'마지막 라운드':'')+'</b>'+btn('규칙','rules')+'</div>'
      +'<div class="sx-opps">'+s.players.map((x,i)=>i===hs?'':playerHTML(x,i)).join('')+'</div>'
      +'<div class="sx-objectives">'+objectiveHTML()+'</div>'+postStrip
      +'<div class="sx-market">'+rows+'</div><div class="sx-decks">'+s.decks.map((d,i)=>btn(deckName(i)+' '+d.length,'deck','data-deck="'+i+'"')).join('')+'</div>'
      +'<div class="sx-bank">'+s.supply.map((v,i)=>'<button type="button" data-sx="gem" data-color="'+i+'" class="'+(gems.includes(i)?'selected':'')+'" aria-label="'+NAMES[i]+' '+v+'개">'+gem(i,v)+'</button>').join('')+'</div>'
      +'<div class="sx-status"><b>'+(lost?'연결 끊김':waiting?'동기화 중':isMine()?sayPhase():s.over?'종료':name(s.turn)+' 생각 중')+'</b><small>'+esc(error)+'</small></div>'
      +'<div class="sx-actions">'+actionButtons([...pickMove,...immediate])+(gems.length?btn('취소','clear'):'')+(isMine()&&s.phase==='effects'?' <small>시장 카드 또는 아래 효과 선택</small>':'')+'</div>'
      +(isMine()&&s.phase==='reserve-choice'?'<div class="sx-private">'+s.reservePending.ids.map(id=>cardButton(id)).join('')+'</div>':'')
      +'<div class="sx-self">'+playerHTML(p,hs)+'<div class="sx-reserves">'+p.res.map(r=>cardButton(r.id)).join('')+'</div></div>'
      +modal(ms)+(s.over?'<div class="sx-overlay"><section><h2>게임 종료</h2>'+expansionResult(s).ranking.map(r=>'<p>'+r.rank+'위 '+name(r.seat)+' · '+r.score+'점</p>').join('')+btn('기록 저장하고 마치기','finish')+'</section></div>':'');
  }
  function step(m){
    if(dead||s.over||guest)return false;
    if(!expansionLegalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))return false;
    expansionApplyMove(s,m);expansionInvariant(s);sound(m);selected=null;dialog=null;gems=[];error='';save();
    if(host){net.publish(s);if(s.over)net.end(expansionResult(s));}
    render();schedule();return true;
  }
  function schedule(){
    if(timer!==null)clearTimeout(timer);timer=null;
    if(dead||guest||s.over||s.turn===hs||(host&&net.isRemote(s.turn)))return;
    const seat=s.turn,owner=host?net.ownershipVersion(seat):0;
    timer=setTimeout(()=>{timer=null;if(dead||guest||s.over||s.turn!==seat||s.turn===hs||(host&&(net.isRemote(seat)||net.ownershipVersion(seat)!==owner))){schedule();return;}try{const m=expansionBotChoose(s,ctx.players[s.turn]?.traits,ctx.rng,{humanSeat:hs,rivalSeats:ctx.players[s.turn]?.rivalSeats,allySeats:ctx.players[s.turn]?.allySeats});if(!m)throw Error('AI 행동 없음');step(m);}catch(e){error='AI 오류: '+e.message;render();}},ctx.delay?.(500)??500);
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-sx]');if(!el||dead)return;const k=el.dataset.sx;
    try{
      if(k==='finish'){if(!finished&&(!guest||endResult)){finished=true;ctx.finish(guest?endResult:expansionResult(s));}return;}
      if(k==='rules'){dialog={kind:'rules'};selected=null;render();return;}
      if(k==='close'){dialog=null;selected=null;render();return;}
      if(k==='player'){dialog={kind:'player',seat:Number(el.dataset.seat)};selected=null;render();return;}
      if(k==='post-info'){error=POST_NAMES[el.dataset.post];render();return;}
      if(k==='card'||k==='owned'){const raw=el.dataset.id,id=/^\d+$/.test(raw)?Number(raw):raw;selected={kind:'card',id};dialog=null;render();return;}
      if(k==='deck'){selected={kind:'deck',d:Number(el.dataset.deck)};dialog=null;render();return;}
      if(!isMine())return;
      if(k==='clear'){gems=[];render();return;}
      if(k==='gem'&&s.phase==='act'){const c=Number(el.dataset.color);if(c===5||!s.supply[c])return;if(gems.length===1&&gems[0]===c&&s.supply[c]>=4)gems.push(c);else if(gems.includes(c))gems=gems.filter(x=>x!==c);else if(gems.length<3&&!((new Set(gems)).size===1&&gems.length===2))gems.push(c);else gems=[c];render();return;}
      if(k==='move'){const m=actionList[Number(el.dataset.index)];if(m){if(guest){waiting=true;selected=null;dialog=null;gems=[];if(!net.move(m)){waiting=false;error='행동 전송 실패';}render();}else step(m);}}
    }catch(e){error=e.message;render();}
  });
  if(host)offs.push(net.onMove((seat,m)=>!dead&&!s.over&&s.turn===seat&&net.isRemote(seat)&&step(m)),net.on('lost',()=>{render();schedule();}),net.on('restored',()=>{render();schedule();}));
  if(guest)offs.push(net.on('view',(v,rev)=>{if(dead||rev<lastRev||v.v!==2||v.mask!==mask||v.n!==s.n)return;lastRev=rev;s=v;waiting=false;selected=null;dialog=null;gems=[];error='';render();}),net.on('reject',()=>{waiting=false;error='다시 선택해 주세요';render();}),net.on('lost',()=>{lost=true;waiting=false;selected=null;dialog=null;render();}),net.on('takeover',()=>render()),net.on('restored',()=>render()),net.on('end',r=>{endResult=r;render();}));
  render();save();if(host)net.publish(s);schedule();
  return {destroy(){dead=true;if(timer!==null)clearTimeout(timer);offs.forEach(off=>off());root.remove();artStyle.remove();}};
}
const BASE_CSS=`
.g-splendor.sx-root{--fd:Georgia,serif;--acc:#e9c36f;--cw:clamp(54px,19vw,112px);display:flex;flex-direction:column;gap:6px;color:#f5ead5;background:radial-gradient(#284438,#10241e);padding:6px;min-height:calc(100dvh - 30px);font:13px system-ui,sans-serif;box-sizing:border-box}
.sx-root *{box-sizing:border-box}.sx-root button{color:inherit;font:inherit;cursor:pointer;border:1px solid #ffffff35;border-radius:6px;background:#ffffff12;padding:5px}.sx-root button:focus-visible{outline:2px solid #f8db83}.sx-root .sp-card{position:relative;width:var(--cw);overflow:hidden}.sx-root .sp-k0{--c1:#f1e7d7;--c2:#ddd}.sx-root .sp-k1{--c1:#5799d8;--c2:#2673bd}.sx-root .sp-k2{--c1:#66b784;--c2:#268650}.sx-root .sp-k3{--c1:#db7378;--c2:#b82d42}.sx-root .sp-k4{--c1:#73717d;--c2:#33313a}
`;
const CSS=`
.sx-root .sx-objective.sx-portrait-layout{display:grid;grid-template-columns:54% 46%;align-items:stretch;min-height:50px;padding:2px;gap:0;border:1px solid #c6a86b;background:#261e18;max-width:120px}
.sx-root .sx-portrait{display:block;min-width:0;min-height:0;align-self:stretch;background-size:contain;background-position:center;background-repeat:no-repeat}
.sx-root .sx-objective .sx-portrait-meta{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;gap:2px}
.sx-root .sx-portrait-meta b{font-size:9px;line-height:1.1}
.sx-root .sx-portrait-meta .sx-gem{width:15px;height:15px;min-width:0;font-size:9px}
.sx-root .sx-noble-art{background-size:cover;background-position:center;background-repeat:no-repeat}.sx-root .sx-noble-art b,.sx-root .sx-noble-art>div{background:#181610be;border-radius:3px;text-shadow:0 1px 2px #000}

.sx-root .sx-art-gem{position:relative;background-color:transparent!important;background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important;border:0!important;border-radius:0!important}.sx-root .sx-art-gem b{font:inherit;position:absolute;right:-2px;bottom:-2px;min-width:10px;background:#201910e8;border:1px solid #d3b574;border-radius:6px;color:#fff;text-align:center;padding:0 2px;line-height:1.05;text-shadow:0 1px 2px #000}.sx-root .sx-bank .sx-art-gem b{font-size:13px;min-width:16px;line-height:1.1}

.sx-root.sx-orient{--cw:min(calc((100vw - 35px)/6),94px)}.sx-top{display:flex;align-items:center;justify-content:space-between}.sx-top button{min-height:32px}.sx-opps{display:flex;gap:4px}.sx-player{flex:1;min-width:0;display:flex;flex-direction:column;align-items:stretch;gap:2px;text-align:left}.sx-player.turn{border-color:#edc776}.sx-player b,.sx-player small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-player small{font-size:10px}.sx-player>div{display:flex;gap:2px}.sx-gem{background:var(--gem);color:white;text-shadow:0 1px 2px #000,0 0 2px #000;display:inline-grid;place-items:center;min-width:17px;height:17px;border-radius:50%;border:1px solid #ffffff65;font:bold 11px system-ui}.sx-objectives{display:flex;gap:3px;justify-content:center}.sx-objective{flex:1;max-width:120px;min-width:0;background:#c7a66b22;border:1px solid #d9bc7270;border-radius:5px;text-align:center;padding:3px}.sx-objective b{font-size:10px}.sx-objective div{display:flex;flex-wrap:wrap;justify-content:center;gap:1px}.sx-objective small{font-size:9px}.sx-objective.met{border-color:#7aff9d}.sx-market{display:flex;flex-direction:column;gap:4px;align-items:center;margin:auto 0}.sx-market-row{display:flex;align-items:center;justify-content:center;gap:3px;max-width:100%}.sx-level{width:9px;color:#eccf8b}.sx-root button.sx-slot,.sx-slot{position:relative;flex:none;width:var(--cw);height:calc(var(--cw)*1.4);padding:0;border:0;background:none;border-radius:6px;display:block}.sx-slot.selected{outline:2px solid gold}.sx-slot.sx-empty,.sx-empty{border:1px dashed #ffffff45}.sx-fallback{width:100%;height:100%;border:2px solid #b39c69;border-radius:6px;display:flex;flex-direction:column;justify-content:space-between;padding:3px;background:linear-gradient(#192922,var(--gem));font-size:10px}.sx-fallback>div{display:flex;justify-content:space-between;flex-wrap:wrap}.sx-fallback>div:first-child b{font-size:18px}.sx-fallback small{font-size:9px;background:#121a20aa}.sx-fallback .sx-gem{min-width:15px;height:15px;font-size:10px}.sx-hold{position:absolute;z-index:5;left:3%;right:3%;top:37%;background:var(--seat);border:1px solid #e5ce94;border-radius:4px;color:white;font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-decks{display:flex;justify-content:center;gap:3px;flex-wrap:wrap}.sx-decks button{font-size:10px;min-height:30px;flex:1}.sx-bank{display:flex;justify-content:center;gap:6px}.sx-bank button{width:42px;height:40px;padding:2px}.sx-bank .sx-gem{width:32px;height:32px;font-size:17px}.sx-bank button.selected{outline:2px solid gold}.sx-status{display:flex;align-items:center;justify-content:space-between;min-height:20px}.sx-status small{color:#ffdf96}.sx-actions{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.sx-actions button{min-height:40px}.sx-self{display:flex;gap:6px;align-items:center}.sx-reserves,.sx-private{display:flex;gap:3px;--cw:42px}.sx-private{--cw:85px;justify-content:center}.sx-posts{display:flex;gap:4px;justify-content:center}.sx-posts button{flex:1;max-width:74px;display:flex;flex-direction:column;align-items:center;padding:2px;opacity:.65}.sx-posts button.owned{opacity:1;border-color:#e2bd66}.sx-posts button>span{width:27px;height:27px;background-position:center;background-size:contain;background-repeat:no-repeat}.sx-posts small{display:flex;gap:1px}.sx-posts .sx-gem{min-width:13px;height:13px;font-size:9px}.sx-overlay{position:fixed;inset:0;z-index:140;background:#000b;display:grid;place-items:center;padding:12px}.sx-overlay section{width:min(460px,100%);max-height:90dvh;overflow:auto;background:#1b2b28;border:1px solid #c6a466;border-radius:12px;padding:14px}.sx-overlay h3{margin:0 0 8px;font-size:16px}.sx-overlay button{min-height:40px}.sx-zoom{--cw:180px;position:relative;width:180px;height:252px;margin:4px auto}.sx-options{display:grid;gap:5px;margin:8px 0}.sx-detail-cards{display:flex;flex-wrap:wrap;gap:4px;--cw:65px}.sx-hidden-card{width:var(--cw);height:calc(var(--cw)*1.4);background:#233e70;border:1px solid #bda266;display:grid;place-items:center;border-radius:5px;text-align:center}.sx-root .sp-v3-cost{gap:0;left:7%;right:7%}.sx-root .sp-v3-chip{max-width:25%;flex-basis:25%}.sx-root .sp-v3-cost-n5 .sp-v3-chip{max-width:20%;flex-basis:20%}.sx-root .sp-v3-sacrifice{white-space:nowrap}
@media(min-width:850px){.sx-root{max-width:1000px;margin:auto;--cw:112px}.sx-root.sx-orient{--cw:94px}.sx-opps{justify-content:center}.sx-player{max-width:250px}.sx-market{margin:6px 0}.sx-self{justify-content:center}}
@media(max-height:780px) and (max-width:600px){.sx-root{gap:3px}.sx-root:not(.sx-orient){--cw:min(19vw,65px)}.sx-bank button{height:34px}.sx-bank .sx-gem{width:27px;height:27px}.sx-player small{font-size:9px}.sx-actions button{min-height:34px}}
`;
