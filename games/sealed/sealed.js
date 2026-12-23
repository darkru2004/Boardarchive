import {BoardDrag} from '../../sdk/src/board-drag.js';
// SEALED v0.7, data-only scenario and monotone card lifecycle.
export const clone=x=>JSON.parse(JSON.stringify(x));
const by=(sc,id)=>sc.cards.find(c=>c.id===id);
const key=(t,a)=>[t,...a].join('-');
// Built-in evidence comparisons do not require an invented order. Explicitly ordered puzzles retain it.
// Unknown/imported scenarios keep strict legacy ordering unless they opt out per recipe.
const UNORDERED_BUILTINS={
 'case-002@1':['18','40'],
 'case-003@1':['02','07','13','18','29','35','40','46','51','57'],
 'case-004@1':['02','07','13','19','25','31','37','42','48','54','60','66','73']
};
export function recipeRequiresOrder(sc,r){
 if(r.inputs.length<2)return false;
 if(typeof r.ordered==='boolean')return r.ordered;
 return !(UNORDERED_BUILTINS[sc.id+'@'+sc.revision]||[]).includes(r.target);
}
export function recipeMatches(sc,r,id,inputs){
 if(r.target!==id||inputs.length!==r.inputs.length)return false;
 return recipeRequiresOrder(sc,r)?key(id,inputs)===key(r.target,r.inputs):r.inputs.every(x=>inputs.includes(x));
}
// Clarify existing tasks without changing the authored scenario or saved revision.
const TASK_CLARITY={
 'case-002@1':{
  '07':'책에 적힌 표식을 해석하자. 책의 표식을 먼저, 표식의 뜻을 설명하는 안내표를 다음에 놓아.',
  '18':'도서관이 책을 숨긴 이유를 설명하는 서로 관련된 기록 두 장을 찾아 대조하자.',
  '46':'처음의 약속, 독자들의 경험을 보여 주는 증거, 알맞은 새 이용 규칙 순서로 세 장을 놓아라.'
 },
 'case-003@1':{
  '07':'실종 신고서와 물건 한 장을 대조해 한서진의 소유임을 확인하라.',
  '35':'이전에 확인한 거래 장부 모순과 기자가 추적하던 거래를 보여 주는 문서 두 장을 대조하라.',
  '40':'발신·연결 기록과 내선 번호의 소속을 확인할 수 있는 자료를 대조해 마지막 연락 상대를 확인하라.',
  '57':'밀실이 가능했던 동선, 출입증의 실제 소지, 취재를 끝내려는 의도, 이후의 구조 요청을 각각 보여 주는 증거 네 장을 연결하라.'
 },
 'case-004@1':{
  '07':'새 유언장과 그 문서가 지목한 수익자를 확인할 수 있는 자료 두 장을 대조하라.',
  '42':'사망 가능 시간대, 자정의 낭독 증언, 사전 녹음의 고유한 흔적을 보여 주는 세 자료를 대조하라.'
 }
};
export const taskText=(sc,c)=>TASK_CLARITY[sc.id+'@'+sc.revision]?.[c.id]||c.body;
export const active=(s,id)=>s.revealed.includes(id)&&!s.retired.includes(id);
export function initial(sc){return {schemaVersion:3,scenario:clone(sc),revealed:[...sc.start],retired:[],opened:[],resolved:[],hints:{},history:[],finished:false};}
export function apply(s,m){
 if(s.finished||!m||typeof m!=='object')return false;
 const sc=s.scenario,c=by(sc,m.id);
 if(!c||!active(s,c.id))return false;
 const retire=ids=>{for(const id of ids||[])if(active(s,id))s.retired.push(id);};
 const reveal=id=>{if(!s.revealed.includes(id)){s.revealed.push(id);retire(by(sc,id).retireOnReveal);}};
 if(m.type==='open'){
  if(!c.opens?.length||s.opened.includes(c.id)||!(c.needs||[]).every(id=>active(s,id)))return false;
  s.opened.push(c.id);c.opens.forEach(reveal);retire(c.retireOnOpen);
 }else if(m.type==='combine'){
  if(!c.slots||s.resolved.includes(c.id)||!Array.isArray(m.inputs)||m.inputs.length!==c.slots||new Set(m.inputs).size!==m.inputs.length||m.inputs.includes(c.id)||!m.inputs.every(id=>active(s,id)))return false;
  const r=sc.recipes.find(r=>recipeMatches(sc,r,c.id,m.inputs));if(!r)return false;
  s.resolved.push(c.id);reveal(r.reveal);
 }else if(m.type==='hint'){
  if(s.resolved.includes(c.id)||!sc.hints[c.id]||(s.hints[c.id]||0)>=3)return false;
  s.hints[c.id]=(s.hints[c.id]||0)+1;
 }else return false;
 s.history.push(clone(m));s.finished=s.revealed.includes(sc.goal);return true;
}
export function moves(s){if(s.finished)return [];const sc=s.scenario;return [...sc.cards.filter(c=>active(s,c.id)&&c.opens?.length&&!s.opened.includes(c.id)&&(c.needs||[]).every(id=>active(s,id))).map(c=>({type:'open',id:c.id})),...sc.recipes.filter(r=>!s.resolved.includes(r.target)&&[r.target,...r.inputs].every(id=>active(s,id))).map(r=>({type:'combine',id:r.target,inputs:[...r.inputs]}))];}
export function restore(raw){if(raw?.schemaVersion!==3||!validate(raw.scenario).ok||!Array.isArray(raw.history)||raw.history.length>1000)throw Error('잘못된 저장');const s=initial(raw.scenario);for(const m of raw.history)if(!apply(s,m))throw Error('저장 경로 오류');return s;}
export function validate(sc){const errors=[];let states=0,dead=0,wins=0,maxRetired=0,maxActive=0;const bad=x=>errors.push(x);try{
 if(!sc||sc.format!=='sealed-table-scenario'||sc.schemaVersion!==3||!Array.isArray(sc.cards)||!Array.isArray(sc.recipes)||!Array.isArray(sc.start)||!sc.hints||!/^case-[a-z0-9-]{1,48}$/.test(sc.id)||!Number.isInteger(sc.revision)||sc.revision<1||typeof sc.title!=='string'||!sc.title.trim()||!Number.isFinite(sc.difficulty)||sc.difficulty<1||sc.difficulty>5||!Number.isFinite(sc.minutes)||sc.minutes<1||sc.cards.length>999)throw Error('format');
 if(sc.artTheme!==undefined&&!['storybook','noir'].includes(sc.artTheme))bad('art theme');
 const ids=sc.cards.map(c=>c.id);if(new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!/^\d{2,3}$/.test(id)))bad('card ids');
 const valid=id=>ids.includes(id);const refs=a=>Array.isArray(a)&&a.every(valid)&&new Set(a).size===a.length;if(!valid(sc.goal)||!sc.start.length||!refs(sc.start))bad('start/goal');
 for(const c of sc.cards){if(typeof c.title!=='string'||typeof c.body!=='string'||typeof c.room!=='string'||typeof c.icon!=='string'||!['place','device','item','clue','event','goal'].includes(c.kind)||!refs(c.opens||[])||!refs(c.needs||[])||!refs(c.retireOnReveal||[])||!refs(c.retireOnOpen||[]))bad('card '+c.id);if(c.slots!==undefined&&(!Number.isInteger(c.slots)||c.slots<1||c.slots>4))bad('slots '+c.id);if(c.slots&&sc.recipes.filter(r=>r.target===c.id).length!==1)bad('unique recipe '+c.id);if(c.slots&&(!Array.isArray(sc.hints[c.id])||sc.hints[c.id].length!==3||!sc.hints[c.id].every(h=>typeof h==='string')))bad('hints '+c.id);if(c.retireOnOpen?.length&&!c.opens?.length)bad('retire without open '+c.id);if(c.retireOnReveal?.includes(c.id)||[...(c.retireOnReveal||[]),...(c.retireOnOpen||[])].includes(sc.goal)||sc.start.includes(c.id)&&c.retireOnReveal?.length)bad('invalid retirement '+c.id);if(c.art!==undefined&&(!c.art||typeof c.art.group!=='string'||!/^[a-z][a-z0-9-]{0,39}$/.test(c.art.group)||!Number.isInteger(c.art.index)||c.art.index<1||c.art.index>999))bad('art ref '+c.id);}
 const keys=sc.recipes.map(r=>key(r.target,r.inputs));if(new Set(keys).size!==keys.length)bad('duplicate result code');
 for(const r of sc.recipes){if(!valid(r.target)||!valid(r.reveal)||!refs(r.inputs)||r.inputs.includes(r.target)||by(sc,r.target).slots!==r.inputs.length||(r.ordered!==undefined&&typeof r.ordered!=='boolean'))bad('recipe '+r.target);}
 if(errors.length)return {ok:false,errors,states,dead,wins};
 const q=[initial(sc)],seen=new Set(),seenCards=new Set();while(q.length){const s=q.pop();const k=[s.revealed,s.retired,s.opened,s.resolved].map(a=>[...a].sort().join(',')).join('|');if(seen.has(k))continue;seen.add(k);if(++states>100000)throw Error('state limit');s.revealed.forEach(id=>seenCards.add(id));maxRetired=Math.max(maxRetired,s.retired.length);maxActive=Math.max(maxActive,s.revealed.length-s.retired.length);if(s.finished){wins++;if(s.resolved.length!==sc.recipes.length||s.revealed.length!==ids.length)bad('premature ending');continue;}const ms=moves(s);if(!ms.length)dead++;for(const m of ms){const t=clone(s);if(!apply(t,m))throw Error('move mismatch');const trigger=m.type==='open'?by(sc,m.id):by(sc,sc.recipes.find(r=>r.target===m.id).reveal);const checks=m.type==='open'?[...(trigger.retireOnOpen||[]),...trigger.opens.flatMap(id=>by(sc,id).retireOnReveal||[])]:trigger.retireOnReveal||[];if(checks.some(id=>!s.revealed.includes(id)&&!t.revealed.includes(id)))bad('retire before discovery '+trigger.id);for(const id of t.retired.filter(id=>!s.retired.includes(id))){if(sc.recipes.some(r=>!t.resolved.includes(r.target)&&[r.target,...r.inputs].includes(id))||sc.cards.some(c=>c.opens?.length&&!t.opened.includes(c.id)&&[c.id,...(c.needs||[])].includes(id)))bad('retire before future use '+id);}q.push(t);}}
 if(dead||!wins)bad('dead end or missing win');if(seenCards.size!==ids.length)bad('unreachable cards');return {ok:!errors.length,errors:[...new Set(errors)],states,dead,wins,reachedCards:seenCards.size,recipes:keys.length,maxRetired,maxActive};
 }catch(e){bad(e.message);return {ok:false,errors,states,dead,wins};}}
export const meta={id:'sealed',name:'SEALED',version:'0.10.0',managesBgm:true,players:{min:1,max:1},minutes:30,campaign:null};

export const themeFor=sc=>sc.artTheme==='noir'?'noir':'storybook';
const KINDS=['place','item','clue','device','event','goal'];
const CASE_ART={'01':'room-entrance','02':'device-drawer','03':'key-circle-02','04':'key-square-01','05':'key-triangle-02','06':'paper-note','08':'paper-letter','09':'room-living','10':'room-study','11':'device-bookshelf','12':'book-sun','13':'book-moon','14':'book-star','15':'paper-note','16':'paper-bookmark','17':'device-pictureframe','18':'device-mapboard','19':'map-middle','20':'map-end','21':'map-start','22':'picture-right','24':'device-leafbox','25':'picture-left','26':'paper-envelope','27':'token-leaf','28':'paper-note','30':'paper-envelope','31':'seal-moon','32':'paper-note','33':'seal-sun','34':'room-attic','35':'device-sealedchest','37':'paper-note','38':'device-openchest','39':'paper-letter','40':'ending-treasure'};
export function artRef(sc,c){return c.art||(sc.id==='case-001'&&CASE_ART[c.id]?{group:CASE_ART[c.id],index:1}:null);}
export function artURL(ctx,sc,group,index=1){if(!/^[a-z][a-z0-9-]{0,39}$/.test(group)||!Number.isInteger(index)||index<1)return null;const theme=themeFor(sc),prefix=group.startsWith('storybook-')||group.startsWith('noir-');if(prefix&&!group.startsWith(theme+'-'))return null;const groups=prefix?[group]:theme==='storybook'?['storybook-'+group,group]:['noir-'+group];for(const g of groups){let src;try{src=(ctx.artAt?.(g)||ctx.art?.(g)||[])[index-1]}catch{}if(typeof src==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src))return src;}return null;}
const artStyle=(src)=>src?' style="background-image:url('+src+');background-size:100% 100%;background-repeat:no-repeat"':'';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph={place:'장소',device:'장치',item:'물건',clue:'단서',event:'발견',goal:'결말'};
function art(c){let inner='';const t=c.icon;
 if(t==='key'){const shape=c.shape==='circle'?'<circle cx="50" cy="27" r="15"/>':c.shape==='square'?'<rect x="36" y="13" width="28" height="28" rx="2"/>':'<path d="M50 10 L68 40 H32 Z"/>';inner=`<g fill="none" stroke="#b68c44" stroke-width="7" stroke-linejoin="round">${shape}<path d="M50 42 V87 H66"/>${c.teeth===2?'<path d="M50 70 H64"/>':''}</g>`;}
 else if(t==='maptile'){const p={start:'M22 72 H58 V27 H100',middle:'M0 27 H48 V77 H100',end:'M0 77 H52 V42 H73'}[c.tile];inner=`<rect width="100" height="100" fill="#e1d5ac"/><path d="${p}" stroke="#9a7d53" stroke-width="9" fill="none"/><g fill="#7b9762"><circle cx="21" cy="18" r="9"/><circle cx="78" cy="91" r="7"/></g>${c.tile==='start'?'<path d="M8 70 L22 54 L36 70 V84 H8Z" fill="#9e5745"/>':c.tile==='end'?'<path d="M73 24 L59 48 H87Z" fill="#48764e"/><path d="M73 46 V59" stroke="#79553a" stroke-width="5"/>':''}`;}
 else if(t==='picture'){inner=`<rect width="100" height="100" fill="#b9d3d5"/><path d="M0 75 Q50 30 100 75 V100 H0Z" fill="#76905c"/>${c.side==='left'?'<circle cx="100" cy="35" r="26" fill="#cda34a"/><path d="M0 82 H100" stroke="#d1b788" stroke-width="8"/>':'<circle cx="0" cy="35" r="26" fill="#cda34a"/><path d="M0 82 H100" stroke="#d1b788" stroke-width="8"/>'}`;}
 else if(t==='sun')inner='<g fill="#d4a44b" stroke="#aa7837" stroke-width="2"><circle cx="50" cy="50" r="21"/>'+Array.from({length:8},(_,i)=>`<path d="M50 11 V23" transform="rotate(${i*45} 50 50)" stroke-width="6" stroke-linecap="round"/>`).join('')+'</g>';
 else if(t==='moon')inner='<path d="M65 13 A39 39 0 1 0 82 78 A35 35 0 0 1 65 13Z" fill="#b4bac3" stroke="#788393" stroke-width="2"/>';
 else if(t==='star')inner='<path d="M50 8 L61 37 L92 38 L67 57 L76 88 L50 69 L24 88 L33 57 L8 38 L39 37Z" fill="#d8aa52" stroke="#9a7239" stroke-width="2"/>';
 else if(t==='leaf')inner='<path d="M18 80 Q7 14 87 12 Q92 88 18 80Z" fill="#688b55" stroke="#42684a" stroke-width="3"/><path d="M16 87 L76 24" stroke="#d8dfac" stroke-width="3"/>';
 else if(t==='chest')inner='<rect x="9" y="40" width="82" height="46" rx="4" fill="#88613f" stroke="#4e382a" stroke-width="3"/><path d="M9 40 Q9 17 50 17 Q91 17 91 40Z" fill="#ae8050" stroke="#4e382a" stroke-width="3"/><path d="M23 28 V85 M77 28 V85" stroke="#d2ad62" stroke-width="6"/><rect x="42" y="46" width="16" height="18" rx="3" fill="#d2ad62"/>';
 else if(t==='shelf')inner='<path d="M8 77 H92 V86 H8Z" fill="#90653c"/><g fill="none" stroke="#b89c71" stroke-dasharray="4 3"><rect x="12" y="21" width="23" height="53"/><rect x="39" y="21" width="23" height="53"/><rect x="66" y="21" width="23" height="53"/></g>';
 else if(t==='frame')inner='<rect x="6" y="15" width="88" height="70" fill="#b38d50" rx="3"/><rect x="15" y="24" width="70" height="52" fill="#d8c8a7"/><path d="M50 24 V76" stroke="#937d57" stroke-dasharray="4 3"/>';
 else if(t==='map')inner='<rect x="4" y="23" width="92" height="54" fill="#e1d5ac" stroke="#9c855a"/><path d="M34 23 V77 M66 23 V77" stroke="#9c855a" stroke-dasharray="4 3"/>';
 else if(c.kind==='place')inner='<path d="M12 48 L50 15 L88 48 V88 H12Z" fill="#a67e52" stroke="#70523a" stroke-width="3"/><rect x="40" y="58" width="21" height="30" fill="#685342"/><rect x="20" y="52" width="13" height="13" fill="#ead69d"/><rect x="69" y="52" width="13" height="13" fill="#ead69d"/>';
 else if(t==='✉')inner='<rect x="8" y="26" width="84" height="55" rx="3" fill="#e4d0a3" stroke="#b49665" stroke-width="2"/><path d="M8 26 L50 59 L92 26 M8 81 L35 52 M92 81 L65 52" fill="none" stroke="#b49665" stroke-width="2"/><circle cx="50" cy="59" r="8" fill="#a14f42"/>';
 else inner=`<text x="50" y="65" text-anchor="middle" font-size="38" fill="#8d7249">${esc(t)}</text>`;
 return `<svg viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
}
const CSS=`.g-sealed[data-art-theme=noir]{background:radial-gradient(ellipse at top,#394149,#171c21 80%);--ink:#282c30;--paper:#e3dfd5;--gold:#a69a85}.g-sealed[data-art-theme=noir] .sl-card{background:linear-gradient(150deg,#e4e1d9,#bbb8b0);border-color:#958e80}.g-sealed[data-art-theme=noir] .sl-panel{background:#10161d80}.g-sealed[data-art-theme=noir] .sl-slot{background:#26313b}.g-sealed .sl-overlay-cards .sl-art{width:33.333%;height:auto;aspect-ratio:1;object-fit:fill;flex:0 0 33.333%}.g-sealed .sl-overlay-cards.two .sl-art{width:50%;flex-basis:50%}.g-sealed .sl-art{width:100%;height:57%;object-fit:contain;min-height:0;flex:1}.g-sealed .sl-discard{margin-left:auto;display:grid;gap:2px;background:#54443a;color:#f1dfbc}.g-sealed .sl-archive{border:1px solid #9b906b;border-radius:8px;padding:10px;margin-bottom:10px;font-size:13px}.g-sealed .sl-archive-list{display:flex;flex-wrap:wrap;gap:5px;max-height:200px;overflow:auto;margin-top:8px}.g-sealed .sl-archive .sl-detail svg,.g-sealed .sl-archive .sl-art{width:70px;height:70px;display:block}.g-sealed .sl-retire-note,.g-sealed .sl-result{font-size:12px;line-height:1.5;color:#edc6a3}.g-sealed .sl-retire-note{color:#884738}.g-sealed .sl-result{border-left:3px solid #c7a068;padding:5px 8px;margin:6px 0}.g-sealed .sl-reorder{position:absolute;bottom:2px;display:flex;gap:3px;left:2px;right:2px;justify-content:center}.g-sealed .sl-reorder button{background:#294e3b;color:white;border:1px solid #a8bca4;border-radius:4px;width:44px;height:44px;min-height:44px;flex:0 1 44px}.g-sealed .sl-slot .sl-card{padding-bottom:40px}@media(prefers-reduced-motion:reduce){.g-sealed *{animation:none!important}}.g-sealed{--ink:#3d362a;--paper:#f5ecd6;--gold:#b89a63;color:#f3e8cf;font-family:var(--fk,system-ui,sans-serif);background:radial-gradient(ellipse at top,#44634e,#243c32 80%);min-height:100vh;padding:14px;box-sizing:border-box}.g-sealed *{box-sizing:border-box}.g-sealed button{font:inherit;cursor:pointer;min-height:44px}.g-sealed button:disabled{cursor:default;opacity:.55}.g-sealed .sl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.g-sealed h1{font-family:var(--fd,serif);letter-spacing:.14em;margin:0;font-size:25px;color:#f2d99c}.g-sealed h2{font-size:14px;margin:0 0 10px;color:#eadcbb}.g-sealed .sl-note{font-size:12px;color:#d3d9c7}.g-sealed .sl-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,400px);gap:12px;align-items:start;margin-top:12px}.g-sealed .sl-panel{padding:12px;border:1px solid #9cac884f;border-radius:12px;background:#10291f45;min-width:0}.g-sealed .sl-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.g-sealed .sl-btn,.g-sealed .sl-tabs button{border:1px solid #a8a17e;background:#e6d6b3;color:#3d392a;border-radius:7px;padding:7px 11px;font-weight:650}.g-sealed .sl-tabs button[aria-pressed=true]{background:#d3ac64;border-color:#ead6a4}.g-sealed .sl-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:9px;align-items:start}.g-sealed .sl-card{display:flex;flex-direction:column;position:relative;text-align:left;justify-content:start;aspect-ratio:5/7;background:linear-gradient(150deg,#faf3e1,#e7d6b0);border:2px solid #bfa36e;border-radius:8px;overflow:hidden;color:var(--ink);padding:6px;min-width:0;box-shadow:0 3px 7px #0004}.g-sealed .sl-card[data-kind=place]{background:linear-gradient(145deg,#e8efd8,#c4d1ac);border-color:#a7b38b}.g-sealed .sl-card[data-kind=clue]{background:linear-gradient(145deg,#fff8e6,#e6d5ad)}.g-sealed .sl-card[data-kind=device]{border-color:#ba8c52}.g-sealed .sl-card.sel{outline:3px solid #f5d285;outline-offset:2px}.g-sealed .sl-card.done{border-color:#81a77a}.g-sealed .sl-cardtop{display:flex;justify-content:space-between;font-size:10px;color:#7b6849}.g-sealed .sl-card svg{height:57%;width:100%;display:block;flex:1;min-height:0}.g-sealed .sl-card strong{font-size:12px;text-align:center;line-height:1.25;margin:4px 0}.g-sealed .sl-card small{font-size:10px;text-align:center;color:#6b5e46;line-height:1.15}.g-sealed .sl-table{position:sticky;top:8px}.g-sealed .sl-target{width:100%;max-width:135px;margin:0 auto 10px}.g-sealed .sl-target .sl-card,.g-sealed .sl-slot .sl-card{width:100%;height:100%}.g-sealed .sl-slots{display:grid;grid-template-columns:repeat(var(--slots,3),minmax(0,1fr));gap:7px;margin:8px 0}.g-sealed .sl-slot{aspect-ratio:5/7;min-width:0;position:relative;border:1px dashed #cbb682;border-radius:7px;background:#203b2d;color:#ddd0ac;display:flex;justify-content:center;align-items:center;font-size:12px;text-align:center}.g-sealed .sl-slot button{width:100%;height:100%;min-height:0}.g-sealed .sl-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.g-sealed .sl-msg{min-height:20px;font-size:13px;color:#f2d899;line-height:1.5;margin-top:8px}.g-sealed .sl-detail{background:#efe2c2;color:#3d362a;border-radius:8px;padding:10px;margin:8px 0;line-height:1.5;font-size:14px}.g-sealed .sl-detail h3{font-size:14px;margin:0 0 5px}.g-sealed .sl-deck{display:flex;gap:12px;align-items:center;margin-bottom:10px}.g-sealed .sl-back{width:48px;aspect-ratio:5/7;background:#183a2a;border:2px solid #c6aa70;border-radius:5px;box-shadow:3px 3px #9b906b,6px 6px #17372a;display:grid;place-items:center;color:#d5b97a;font-family:var(--fd,serif);font-size:23px}.g-sealed .sl-hint{background:#f0dfae;color:#403827;padding:10px;border-radius:8px;margin-top:8px;font-size:13px}.g-sealed .sl-end{background:#f1e4c4;color:#3b402f;padding:14px;border-radius:8px;line-height:1.6}.g-sealed .sl-empty{border:1px dashed #a3a58b;border-radius:8px;padding:20px 8px;text-align:center;font-size:13px;color:#d6d7bf}.g-sealed .sl-instructions{font-size:12px;line-height:1.5;color:#d4dfc8;margin:8px 0}.g-sealed .sl-active{font-size:12px;color:#f1d18d}.g-sealed .sl-action-main{background:#d5b16a}.g-sealed .sl-overlay-cards{display:flex;gap:0}.g-sealed .sl-overlay-cards svg{width:33.333%;display:block}.g-sealed .sl-overlay-cards.two svg{width:50%}@media(max-width:720px){.g-sealed{padding:8px}.g-sealed .sl-layout{display:flex;flex-direction:column;gap:8px}.g-sealed .sl-layout>section{width:100%}.g-sealed .sl-table{position:static;order:-1}.g-sealed .sl-cards{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;max-height:44vh;overflow:auto;padding:3px;overscroll-behavior:contain}.g-sealed .sl-panel{padding:9px}.g-sealed .sl-target{max-width:88px;margin:0}.g-sealed .sl-work{display:grid;grid-template-columns:88px minmax(0,1fr);gap:9px;align-items:center}.g-sealed .sl-slots{margin:0}.g-sealed .sl-card strong{font-size:11px}.g-sealed .sl-card small{font-size:9px}.g-sealed .sl-head h1{font-size:21px}}`;
const COMPOSITION_CSS="\n/* SEALED composition: use game-owned art rather than inherited common card borders. */\n.g-sealed.sl-play-root{max-width:1800px;margin:0 auto;padding:clamp(10px,1.6vw,24px);min-height:calc(100dvh - 36px)}\n.g-sealed .sl-card{isolation:isolate;border-radius:9px;padding:10px 9px 8px;gap:3px;overflow:hidden;box-shadow:0 4px 10px #0006;transition:transform .12s,box-shadow .12s}\n.g-sealed .sl-card[data-frame]{border:0;background-image:var(--sl-card-frame);background-repeat:no-repeat;background-size:100% 100%}\n.g-sealed .sl-cardtop{font-weight:750;font-variant-numeric:tabular-nums;padding:0 3px;flex:none;line-height:1.3;color:var(--sl-label,#695538)}\n.g-sealed .sl-cardtop span:last-child{border-radius:4px;background:#faf1d9df;padding:1px 4px;color:#2b2924}\n.g-sealed .sl-card .sl-art,.g-sealed .sl-card svg{display:block;width:100%;height:auto;min-height:0;flex:1;object-fit:contain}\n.g-sealed .sl-card .sl-art{max-height:60%;margin:auto}\n.g-sealed .sl-card strong{flex:none;line-height:1.23;font-size:clamp(11px,1.05vw,15px);overflow-wrap:anywhere;text-align:center;color:var(--sl-title,#3c3123)}\n.g-sealed .sl-card small{flex:none;font-size:10px;line-height:1.2;color:var(--sl-sub,#6b604e)}\n.g-sealed .sl-card.sel{outline:3px solid var(--sl-selected,#f2d58d);outline-offset:2px}\n.g-sealed .sl-card.done{opacity:.84}\n.g-sealed .sl-visual{position:relative;min-height:0;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;width:100%}\n.g-sealed .sl-visual>.sl-art,.g-sealed .sl-visual>svg{width:100%;height:100%;max-height:none;object-fit:contain}\n.g-sealed .sl-doc-thumb{flex:1;min-height:0;position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;width:100%;overflow:hidden;background:#ede3cb;border-radius:4px}\n.g-sealed .sl-doc-thumb img,.g-sealed .sl-doc-thumb svg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.24;z-index:-1}\n.g-sealed .sl-doc-thumb p{margin:0;padding:8px 7px;line-height:1.5;font-size:clamp(10px,.95vw,13px);font-weight:600;color:#372d20;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;white-space:normal}\n.g-sealed .sl-reader{border-radius:8px;background:#f4ead5;color:#352e23;padding:14px;line-height:1.65;min-width:0;overflow-wrap:anywhere;position:relative;isolation:isolate}\n.g-sealed .sl-reader[data-doc]{background:#efe8da;box-shadow:inset 0 0 0 1px #97784d66}\n.g-sealed .sl-reader .sl-paper-art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.13;z-index:-1;pointer-events:none}\n.g-sealed .sl-reader h3{font-size:18px;margin:4px 0 10px;line-height:1.35}\n.g-sealed .sl-reader .sl-reader-id{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:11px;font-weight:750;letter-spacing:.08em;color:#685b47;border-bottom:1px solid #ab9679;padding-bottom:6px}\n.g-sealed .sl-reader-body{white-space:pre-wrap;font-size:15px;line-height:1.72;margin:10px 0}\n.g-sealed .sl-reader-media{max-width:280px;max-height:240px;aspect-ratio:1;margin:8px auto;display:flex;justify-content:center}\n.g-sealed .sl-reader-media .sl-art,.g-sealed .sl-reader-media svg{width:100%;height:100%;object-fit:contain}\n.g-sealed .sl-reader .sl-btn{max-width:100%;min-height:44px}\n.g-sealed .sl-dialog{max-width:min(740px,calc(100vw - 24px));width:100%;max-height:calc(100dvh - 32px);overflow:auto;border:1px solid #a38c66;border-radius:12px;background:#e6dfd1;color:#302c24;padding:12px;z-index:20;box-shadow:0 14px 50px #0009}\n.g-sealed .sl-dialog::backdrop{background:#000a}\n.g-sealed .sl-dialog .sl-reader{padding:clamp(14px,3vw,30px)}\n.g-sealed .sl-dialog .sl-reader-body{font-size:clamp(17px,2.1vw,22px)}\n.g-sealed .sl-dialog .sl-reader-media{max-width:400px;max-height:400px}\n.g-sealed .sl-dialog .sl-dialog-head{display:flex;justify-content:flex-end;margin-bottom:8px}\n.g-sealed .sl-progress{height:5px;border-radius:4px;background:#0004;overflow:hidden;min-width:130px;margin-top:7px}\n.g-sealed .sl-progress span{display:block;height:100%;background:var(--sl-selected,#e1bd75)}\n.g-sealed .sl-layout{grid-template-columns:minmax(0,1fr) minmax(350px,430px);gap:clamp(12px,1.3vw,22px)}\n.g-sealed .sl-cards{grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:12px;max-height:none}\n.g-sealed .sl-card:focus-visible,.g-sealed button:focus-visible{outline:3px solid var(--sl-selected,#f2d58d);outline-offset:2px}\n.g-sealed .sl-head h1{font-family:Georgia,var(--fd,serif);font-size:clamp(23px,2.3vw,38px);letter-spacing:.17em}\n.g-sealed .sl-head .sl-brand-art{max-width:200px;max-height:54px;object-fit:contain;display:block}\n.g-sealed .sl-panel{border-color:#c1a57a55}\n.g-sealed[data-art-theme=storybook]{--sl-selected:#f1cc7f;--sl-label:#665338;--sl-title:#392c1d;--sl-sub:#5e513e;background:radial-gradient(ellipse at 35% 0,#486d51,#263b2e 80%)}\n.g-sealed[data-art-theme=storybook] .sl-panel{background:#243b29b8;border-color:#c1a47770;box-shadow:inset 0 0 0 1px #dbc68a14}\n.g-sealed[data-art-theme=storybook] .sl-card{background-color:#f4e8cb}\n.g-sealed[data-art-theme=storybook] .sl-btn,.g-sealed[data-art-theme=storybook] .sl-tabs button{background:#ead7ac;color:#46331c;border-color:#c9a86d}\n.g-sealed[data-art-theme=noir]{--sl-selected:#c5b18e;--sl-label:#3b3935;--sl-title:#282825;--sl-sub:#4c4a44;background:radial-gradient(ellipse at top,#34383a,#151a1d 80%);color:#e7e0d4;font-family:system-ui,sans-serif}\n.g-sealed[data-art-theme=noir] h1{color:#d3c1a0;font-family:Georgia,serif}\n.g-sealed[data-art-theme=noir] h2,.g-sealed[data-art-theme=noir] .sl-note,.g-sealed[data-art-theme=noir] .sl-instructions{color:#c8c7bf}\n.g-sealed[data-art-theme=noir] .sl-panel{background:#171a1de0;border:1px solid #857e6c72;box-shadow:0 6px 22px #0003}\n.g-sealed[data-art-theme=noir] .sl-card,.g-sealed[data-art-theme=noir] .sl-card[data-kind=place],.g-sealed[data-art-theme=noir] .sl-card[data-kind=clue]{background-color:#e1ddd3;background-image:linear-gradient(145deg,#e9e6df,#c7c3b9);border-color:#8a8376}\n.g-sealed[data-art-theme=noir] .sl-card[data-frame]{background-image:var(--sl-card-frame)}\n.g-sealed[data-art-theme=noir] .sl-doc-thumb{background:#ece8df;border:1px solid #b2aa9a}\n.g-sealed[data-art-theme=noir] .sl-doc-thumb p{color:#272826}\n.g-sealed[data-art-theme=noir] .sl-reader,.g-sealed[data-art-theme=noir] .sl-detail{background:#e4e0d6;color:#242525}\n.g-sealed[data-art-theme=noir] .sl-reader .sl-reader-id{color:#55534d;border-color:#a09a8f}\n.g-sealed[data-art-theme=noir] .sl-btn,.g-sealed[data-art-theme=noir] .sl-tabs button{background:#31383b;color:#ede6d8;border-color:#8d8370}\n.g-sealed[data-art-theme=noir] .sl-action-main,.g-sealed[data-art-theme=noir] .sl-tabs button[aria-pressed=true]{background:#c1af90;color:#242526}\n.g-sealed[data-art-theme=noir] .sl-slot,.g-sealed[data-art-theme=noir] .sl-empty{background:#14191d;border-color:#847c6b;color:#d7d2c8}\n.g-sealed[data-art-theme=noir] .sl-msg,.g-sealed[data-art-theme=noir] .sl-result{color:#ddd1b7}\n.g-sealed[data-art-theme=noir] .sl-hint{background:#d7d1c3;color:#292b2b}\n.g-sealed .sl-back[data-back-art]{background-image:var(--sl-back-art);background-size:100% 100%;background-repeat:no-repeat;border:0}\n.g-sealed .sl-slot .sl-card strong{font-size:11px}\n.g-sealed .sl-slot .sl-doc-thumb p{font-size:9px;-webkit-line-clamp:2}\n.g-sealed .sl-slot .sl-card small{display:none}\n.g-sealed .sl-slot .sl-card{padding:5px 4px 43px}\n.g-sealed .sl-slot .sl-reorder button{width:40px;height:44px;flex:0 1 40px}\n.g-sealed .sl-shelf .sl-case[data-theme=noir]{background:linear-gradient(125deg,#282d31,#181c20);border-color:#8f826b}\n.g-sealed .sl-shelf .sl-case[data-theme=noir] h2{color:#d7c4a4}\n.g-sealed .sl-shelf .sl-case[data-theme=noir] .sl-btn{background:#343a3f;border-color:#8f826b;color:#eae2d3}\n.g-sealed .sl-shelf .sl-case[data-theme=storybook]{background:linear-gradient(125deg,#2c4936,#192d24)}\n@media(min-width:1400px){.g-sealed .sl-cards{grid-template-columns:repeat(auto-fill,minmax(165px,1fr))}}\n@media(max-width:900px){.g-sealed .sl-layout{grid-template-columns:minmax(0,1fr) minmax(300px,340px)}.g-sealed .sl-cards{grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:8px}}\n@media(max-width:720px){.g-sealed.sl-play-root{padding:8px;min-height:100dvh}.g-sealed .sl-layout{display:flex;flex-direction:column;gap:10px}.g-sealed .sl-table{order:0;position:static}.g-sealed .sl-cards{grid-template-columns:repeat(3,minmax(0,1fr));max-height:43vh;gap:7px}.g-sealed .sl-card{padding:6px 5px}.g-sealed .sl-card strong{font-size:11px}.g-sealed .sl-card small{font-size:9px}.g-sealed .sl-doc-thumb p{font-size:10px;-webkit-line-clamp:3;padding:3px}.g-sealed .sl-work{grid-template-columns:72px minmax(0,1fr);gap:5px}.g-sealed .sl-target{max-width:72px}.g-sealed .sl-slots{gap:4px}.g-sealed .sl-slot .sl-card{padding:3px 2px 38px}.g-sealed .sl-slot .sl-card strong{font-size:9px}.g-sealed .sl-slot .sl-reorder{gap:1px}.g-sealed .sl-slot .sl-reorder button{font-size:11px;width:50%;min-width:0;min-height:34px;height:34px}.g-sealed .sl-reader{padding:12px}.g-sealed .sl-reader-body{font-size:16px}.g-sealed .sl-head .sl-brand-art{max-width:145px;max-height:45px}}\n@media(prefers-reduced-motion:reduce){.g-sealed .sl-card{transition:none}}\n\n.g-sealed .sl-reader-media{position:relative}.g-sealed .sl-digital-value{position:absolute;bottom:4%;left:50%;transform:translateX(-50%);border:1px solid #747b75;border-radius:4px;background:#171c1a;color:#c9e5b4;font-family:monospace;font-weight:bold;letter-spacing:.06em;font-size:clamp(12px,2vw,20px);padding:3px 8px;box-shadow:0 1px 5px #0005}.g-sealed .sl-reader-media .sl-digital-value{font-size:22px}.g-sealed .sl-slot .sl-digital-value{font-size:9px;padding:1px 2px}\n";
const RESPONSIVE_CSS="\n/* Stage 7: responsive workspace. No puzzle data, save schema or global UI changes. */\n.g-sealed.sl-play-root{width:100%;max-width:2200px;min-height:calc(100dvh - 60px);padding:clamp(10px,1.4vw,24px)}\n.g-sealed.sl-play-root .sl-layout{grid-template-columns:minmax(0,1fr) minmax(390px,34%);align-items:start;gap:clamp(12px,1.5vw,24px)}\n.g-sealed .sl-board-panel{min-width:0;scroll-margin-top:12px}\n.g-sealed .sl-table{min-width:0;position:sticky;top:12px;max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}\n.g-sealed .sl-cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,var(--sl-card-min,155px)),var(--sl-card-max,205px)));justify-content:start;align-content:start;gap:clamp(8px,1vw,15px);max-height:none;padding:4px}\n.g-sealed .sl-cards[data-density=large]{--sl-card-min:185px;--sl-card-max:245px}\n.g-sealed .sl-cards[data-density=compact]{--sl-card-min:115px;--sl-card-max:155px}\n.g-sealed .sl-card{width:100%;min-width:0}\n.g-sealed .sl-card strong{font-size:clamp(12px,1vw,17px)}\n.g-sealed .sl-card small{font-size:11px}\n.g-sealed .sl-cardtop{font-size:11px}\n.g-sealed .sl-doc-thumb p{font-size:clamp(11px,.9vw,14px);padding:7px;line-height:1.45}\n.g-sealed .sl-board-tools{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}\n.g-sealed .sl-board-tools h2{margin:0}\n.g-sealed .sl-density{display:flex;gap:3px}\n.g-sealed .sl-density button{min-height:44px;padding:5px 10px;font-size:12px}\n.g-sealed .sl-density button[aria-pressed=true]{box-shadow:inset 0 0 0 2px currentColor}\n.g-sealed .sl-deck{gap:12px;flex-wrap:wrap}\n.g-sealed .sl-back{width:clamp(54px,5vw,84px);flex:none}\n.g-sealed .sl-discard{margin-left:auto;min-width:100px}\n.g-sealed .sl-tabs{flex-wrap:wrap;gap:6px}\n.g-sealed .sl-tabs button{white-space:nowrap;min-height:44px}\n.g-sealed .sl-work{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}\n.g-sealed .sl-target{max-width:145px;width:100%;margin:0 auto}\n.g-sealed .sl-slots{grid-template-columns:repeat(var(--slots,3),minmax(0,1fr));gap:7px;margin:0}\n.g-sealed .sl-slot{min-height:70px;overflow:hidden}\n.g-sealed .sl-slot .sl-card{padding:4px 4px 45px;min-height:0}\n.g-sealed .sl-slot .sl-card strong{font-size:clamp(10px,.8vw,13px)}\n.g-sealed .sl-slot .sl-reorder button{min-height:44px;min-width:0;width:45%;height:44px}\n.g-sealed .sl-slot .sl-reorder{gap:2px}\n.g-sealed .sl-actions{display:flex;gap:6px;flex-wrap:wrap}\n.g-sealed .sl-actions>.sl-action-main{flex:1 1 100px}\n.g-sealed .sl-detail-current{padding:0;background:transparent!important}\n.g-sealed .sl-detail-current>.sl-actions{padding:0 0 6px}\n.g-sealed .sl-reader-media{max-width:200px;max-height:180px}\n.g-sealed .sl-dialog{max-width:min(780px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overscroll-behavior:contain}\n.g-sealed .sl-dialog .sl-dialog-head{position:sticky;top:0;background:#e6dfd1;z-index:2;padding:4px 0}\n.g-sealed .sl-dock{display:none}\n.g-sealed .sl-dock button{min-height:44px;white-space:nowrap;padding:6px 9px;font-size:12px}\n.g-sealed .sl-archive-list{max-height:190px;overscroll-behavior:contain}\n.g-sealed .sl-empty-state{padding:20px 8px;color:inherit;font-size:13px}\n@media(min-width:1600px){.g-sealed .sl-cards{--sl-card-min:175px;--sl-card-max:235px}.g-sealed .sl-cards[data-density=large]{--sl-card-min:210px;--sl-card-max:285px}.g-sealed .sl-cards[data-density=compact]{--sl-card-min:135px;--sl-card-max:180px}}\n@media(min-width:2000px){.g-sealed .sl-cards{--sl-card-min:195px;--sl-card-max:260px}.g-sealed .sl-cards[data-density=large]{--sl-card-min:240px;--sl-card-max:320px}.g-sealed .sl-cards[data-density=compact]{--sl-card-min:145px;--sl-card-max:195px}}\n@media(max-width:1050px){.g-sealed.sl-play-root .sl-layout{grid-template-columns:minmax(0,1fr) minmax(310px,36%)}.g-sealed .sl-cards{--sl-card-min:125px;--sl-card-max:180px}.g-sealed .sl-cards[data-density=large]{--sl-card-min:150px;--sl-card-max:215px}.g-sealed .sl-cards[data-density=compact]{--sl-card-min:100px;--sl-card-max:135px}}\n@media(max-width:760px){\n.g-sealed.sl-play-root{max-width:none;min-height:100dvh;padding:8px 8px calc(78px + env(safe-area-inset-bottom,0px))}\n.g-sealed.sl-play-root .sl-layout{display:flex;flex-direction:column;gap:10px;margin-top:8px}\n.g-sealed.sl-play-root .sl-layout>section{width:100%;min-width:0}\n.g-sealed .sl-table{position:static;order:0;overflow:visible;max-height:none;scroll-margin-top:12px;scrollbar-gutter:auto}\n.g-sealed .sl-panel{padding:9px}\n.g-sealed .sl-head{gap:6px}\n.g-sealed .sl-head .sl-note{font-size:11px}\n.g-sealed .sl-head h1{font-size:25px}\n.g-sealed .sl-deck{gap:8px;margin-bottom:8px}\n.g-sealed .sl-back{width:48px}\n.g-sealed .sl-deck b{font-size:13px}\n.g-sealed .sl-deck .sl-note{font-size:10px}\n.g-sealed .sl-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding-bottom:4px;margin-bottom:6px}\n.g-sealed .sl-tabs button{flex:none;font-size:12px;padding:5px 9px}\n.g-sealed .sl-cards{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding:3px;max-height:clamp(180px,43dvh,390px);overflow:auto;overscroll-behavior:contain}\n.g-sealed .sl-cards[data-density=large]{grid-template-columns:repeat(2,minmax(0,1fr))}\n.g-sealed .sl-cards[data-density=compact]{grid-template-columns:repeat(4,minmax(0,1fr))}\n.g-sealed .sl-cards .sl-card{padding:5px 4px;gap:2px}\n.g-sealed .sl-card strong{font-size:11px}\n.g-sealed .sl-card small,.g-sealed .sl-cardtop{font-size:9px}\n.g-sealed .sl-doc-thumb p{font-size:10px;line-height:1.35;padding:3px}\n.g-sealed .sl-density button{padding:4px 7px;font-size:11px}\n.g-sealed .sl-work{grid-template-columns:1fr;gap:6px}\n.g-sealed .sl-target{max-width:104px}\n.g-sealed .sl-slots{gap:5px}\n.g-sealed .sl-slot .sl-card{padding:3px 2px 45px}\n.g-sealed .sl-slot .sl-card strong{font-size:10px}\n.g-sealed .sl-slot .sl-reorder button{height:44px;min-height:44px;width:48%;padding:0;font-size:12px}\n.g-sealed .sl-reader-body{font-size:16px;line-height:1.65}\n.g-sealed .sl-reader-media{max-width:170px;max-height:170px}\n.g-sealed .sl-dialog{width:calc(100% - 16px);max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);padding:8px;margin:auto}\n.g-sealed .sl-dialog .sl-reader-body{font-size:18px}\n.g-sealed .sl-dock{display:flex;position:fixed;z-index:15;bottom:0;left:0;right:0;gap:5px;align-items:center;justify-content:center;padding:7px 8px calc(7px + env(safe-area-inset-bottom,0px));background:#203b2ff5;border-top:1px solid #a58f6d;box-shadow:0 -4px 14px #0004}\n.g-sealed[data-art-theme=noir] .sl-dock{background:#1d2226f5}\n.g-sealed .sl-dock button{flex:1;max-width:180px;overflow:hidden;text-overflow:ellipsis}\n.g-sealed .sl-dock .sl-action-main{flex:1.3}\n}\n@media(max-width:350px){.g-sealed .sl-cards[data-density=compact]{grid-template-columns:repeat(3,minmax(0,1fr))}.g-sealed .sl-dock button{font-size:11px;padding:5px}.g-sealed .sl-density button{padding:4px 5px}}\n\n@media(max-width:460px){.g-sealed .sl-slots[data-count=\"4\"]{grid-template-columns:repeat(2,minmax(0,1fr))}.g-sealed .sl-slots[data-count=\"4\"] .sl-slot{max-height:225px}.g-sealed .sl-slots[data-count=\"4\"] .sl-card strong{font-size:12px}.g-sealed .sl-slots[data-count=\"4\"] .sl-reorder button{width:44px;min-width:44px}.g-sealed .sl-slots[data-count=\"3\"] .sl-reorder button{width:44px;min-width:0}.g-sealed .sl-dock button{min-width:0}}\n\n.g-sealed .sl-task-doc{flex-direction:column;justify-content:center;gap:4px}.g-sealed .sl-task-label{font-size:10px;line-height:1.25;font-weight:750;color:#755d39;border-bottom:1px solid #ad9575;padding:2px 4px;text-align:center}.g-sealed[data-art-theme=noir] .sl-task-label{color:#50483c}.g-sealed .sl-task-doc p{-webkit-line-clamp:4}.g-sealed .sl-slot .sl-task-label{font-size:8px}\n";
const FRAME_LAYOUT_CSS="\n/* v0.9.5: 5:7 card canvas; safe content coordinates are percentages of the frame.\n   The art window uses contain, never cover: a cropped clue may change a puzzle. */\n.g-sealed.sl-shelf-root,.g-sealed.sl-shelf-root .sl-play{width:100%;min-width:0;max-width:100%}\n.g-sealed.sl-shelf-root[data-mode=play]{padding:0}\n.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions{padding:6px 8px;margin:0!important}\n.g-sealed.sl-play-root{min-width:0;max-width:100%;font-family:system-ui,\"Noto Sans KR\",sans-serif}\n.g-sealed.sl-play-root h2{font-family:inherit;font-size:clamp(15px,1.25vw,19px);line-height:1.35;font-weight:700;letter-spacing:-.02em}\n.g-sealed.sl-play-root .sl-panel{min-width:0;max-width:100%}\n.g-sealed .sl-card[data-card-layout]{display:block;position:relative;isolation:isolate;container-type:inline-size;width:100%;height:auto;min-width:0;min-height:0;aspect-ratio:5/7;padding:0;gap:0;overflow:hidden;appearance:none;box-sizing:border-box;border-radius:4.5%;text-align:center;line-height:1.15}\n.g-sealed .sl-card[data-card-layout][data-frame]{border:0;background-image:var(--sl-card-frame);background-size:100% 100%;background-repeat:no-repeat;background-position:center}\n.g-sealed .sl-card[data-card-layout]>.sl-cardtop{position:absolute;inset:5% 9% auto;height:8%;display:flex;align-items:center;justify-content:space-between;gap:4%;padding:0;margin:0;line-height:1;white-space:nowrap;font-family:system-ui,sans-serif;font-size:clamp(7px,6.2cqw,15px);font-weight:700;color:#4c3d2c}\n.g-sealed .sl-card[data-card-layout]>.sl-cardtop span{max-width:70%;overflow:hidden;text-overflow:ellipsis}\n.g-sealed .sl-card[data-card-layout]>.sl-cardtop span:last-child{background:none;border-radius:0;padding:0;font-weight:800;max-width:36%;color:inherit}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-cardtop{color:#f5e4ba;text-shadow:0 1px 3px #15100f,0 0 2px #15100f}\n.g-sealed[data-art-theme=noir] .sl-card[data-card-layout][data-frame]>.sl-cardtop{color:#f2dfb0}\n.g-sealed .sl-card[data-card-layout]>.sl-visual,.g-sealed .sl-card[data-card-layout]>.sl-doc-thumb{position:absolute;inset:14% 10% 27%;width:auto;height:auto;min-height:0;max-height:none;overflow:hidden;margin:0;padding:0;border:0;border-radius:2%;display:flex;align-items:center;justify-content:center}\n.g-sealed .sl-card[data-card-layout]>.sl-visual>img,.g-sealed .sl-card[data-card-layout]>.sl-visual>svg{display:block;width:100%;height:100%;max-height:100%;min-height:0;object-fit:contain;margin:0;flex:none}\n.g-sealed .sl-card[data-card-layout]>.sl-doc-thumb{background:#efe7d4;flex-direction:column;gap:2%;padding:3%}\n.g-sealed[data-art-theme=noir] .sl-card[data-card-layout]>.sl-doc-thumb{background:#e8e2d6}\n.g-sealed .sl-card[data-card-layout]>.sl-doc-thumb p{font-size:clamp(7px,6.2cqw,14px);line-height:1.35;padding:0;margin:0;overflow-wrap:anywhere;-webkit-line-clamp:5}\n.g-sealed .sl-card[data-card-layout] .sl-task-label{font-size:clamp(7px,5.5cqw,12px);padding:0 0 2px;line-height:1.2}\n.g-sealed .sl-card[data-card-layout]>.sl-card-title{position:absolute;inset:75% 10% 12%;display:grid;place-items:center;min-width:0;min-height:0;margin:0;padding:0;color:var(--sl-title,#382b20);font-family:system-ui,\"Noto Sans KR\",sans-serif;font-size:clamp(8px,8cqw,20px);line-height:1.18;overflow:hidden}\n.g-sealed .sl-card[data-card-layout]>.sl-card-title>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}\n.g-sealed .sl-card[data-card-layout]>.sl-card-status{position:absolute;inset:89% 11% 6%;display:flex;align-items:center;justify-content:center;margin:0;padding:0;min-height:0;font-size:clamp(6px,5.7cqw,13px);font-family:system-ui,sans-serif;line-height:1.05;white-space:nowrap;overflow:hidden;color:var(--sl-sub,#5e513e)}\n.g-sealed .sl-card[data-card-layout].done{opacity:1}\n.g-sealed .sl-card[data-card-layout].done>.sl-card-status{font-weight:800}\n.g-sealed .sl-card[data-card-layout] .sl-digital-value{font-size:clamp(8px,8cqw,19px);max-width:94%;white-space:nowrap;padding:2px 4px}\n.g-sealed .sl-target .sl-card[data-card-layout],.g-sealed .sl-slot .sl-card[data-card-layout]{height:auto;min-height:0;padding:0;aspect-ratio:5/7}\n.g-sealed .sl-slot .sl-card[data-card-layout]>.sl-card-title{font-size:clamp(8px,8cqw,16px)}\n.g-sealed .sl-slot .sl-card[data-card-layout]>.sl-card-status{display:flex;font-size:clamp(6px,5.7cqw,11px)}\n.g-sealed .sl-slots{align-items:start}\n.g-sealed .sl-slot[data-filled]{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;aspect-ratio:auto;max-height:none;overflow:visible;padding:0;border:0;background:transparent}\n.g-sealed .sl-slot[data-filled]>.sl-reorder{position:static;display:flex;justify-content:center;gap:3px;margin-top:3px}\n.g-sealed .sl-slot[data-filled]>.sl-reorder:empty{display:none}\n.g-sealed .sl-slot[data-filled]>.sl-reorder button{width:auto;flex:1 1 0;min-width:0;max-width:54px;height:44px;min-height:44px;padding:0;font-size:14px}\n.g-sealed[data-art-theme=noir] .sl-slot[data-filled]>.sl-reorder button{background:#30383b;border-color:#8d8370;color:#f1e8d6}\n.g-sealed .sl-overlay-cards{align-items:flex-start;min-width:0;overflow:hidden}\n.g-sealed .sl-overlay-cards .sl-art,.g-sealed .sl-overlay-cards svg{object-fit:contain;height:auto;aspect-ratio:1}\n.g-sealed .sl-shelf-brand{display:block;width:auto;max-width:min(240px,100%);max-height:90px;object-fit:contain}\n.g-sealed .sl-shelf .sl-case-actions{min-width:0}\n@media(max-width:760px){\n .g-sealed.sl-play-root{padding:8px 6px calc(76px + env(safe-area-inset-bottom,0px))}\n .g-sealed.sl-play-root .sl-layout{width:100%;min-width:0;gap:8px}\n .g-sealed .sl-board-tools{gap:5px;margin-bottom:5px}\n .g-sealed .sl-panel{padding:8px}\n .g-sealed .sl-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:3px;max-height:clamp(180px,48dvh,460px)}\n .g-sealed .sl-cards[data-density=large]{grid-template-columns:minmax(0,1fr);justify-items:center}\n .g-sealed .sl-cards[data-density=large] .sl-card{max-width:260px}\n .g-sealed .sl-cards[data-density=compact]{grid-template-columns:repeat(3,minmax(0,1fr))}\n .g-sealed .sl-cards .sl-card[data-card-layout]{padding:0}\n .g-sealed .sl-tabs{max-width:100%;margin-bottom:5px}\n .g-sealed .sl-tabs button{max-width:100%;overflow:hidden;text-overflow:ellipsis}\n .g-sealed .sl-work{min-width:0}\n .g-sealed .sl-target{max-width:125px}\n .g-sealed .sl-shelf-brand{max-height:62px}\n}\n@media(min-width:430px) and (max-width:760px){.g-sealed .sl-cards[data-density=normal]{grid-template-columns:repeat(3,minmax(0,1fr))}.g-sealed .sl-cards[data-density=compact]{grid-template-columns:repeat(4,minmax(0,1fr))}}\n@media(max-width:460px){.g-sealed .sl-slots[data-count=\"4\"] .sl-slot[data-filled]{max-height:none}.g-sealed .sl-dock{padding-inline:5px}}\n";
const TABLE_REMAKE_CSS="\n/* v0.9.6: the table is a play surface, not a dashboard. */\n.g-sealed.sl-shelf-root[data-mode=play]{background:none;color:inherit}\n.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions{display:flex;align-items:center;justify-content:space-between;padding:2px 10px!important;background:#151a19;color:#c8bdab;min-height:32px}\n.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions>.sl-btn{background:none;border:0;padding:4px 0;min-height:32px;font-size:11px;color:inherit;font-weight:500}\n.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions>.sl-btn:before{content:\"‹ \";font-size:17px}\n.g-sealed.sl-play-root{--sl-metal:#cdb582;--sl-line:#a18b5a55;--sl-ui-ink:#ece2cb;--sl-muted:#baae94;--sl-well:#101b16b8;color:var(--sl-ui-ink);background-color:#192720;background-repeat:repeat;background-size:cover;padding:clamp(10px,2vw,30px);min-height:calc(100dvh - 35px)}\n.g-sealed.sl-play-root[data-art-theme=noir]{--sl-metal:#c5ad7f;--sl-line:#9a866055;--sl-ui-ink:#e8dfcc;--sl-muted:#b2a99a;--sl-well:#141719d6;background-color:#1a1d1e;color:var(--sl-ui-ink)}\n.g-sealed.sl-play-root .sl-case-head{display:flex;gap:14px;align-items:center;justify-content:space-between;padding:9px 3px 11px;border-bottom:1px solid var(--sl-line);margin:0}\n.g-sealed.sl-play-root .sl-case-kicker{font-family:Georgia,serif;font-size:10px;letter-spacing:.16em;color:var(--sl-metal);margin-bottom:4px}\n.g-sealed.sl-play-root .sl-case-name{font-family:var(--fk,serif);font-size:clamp(21px,2.2vw,32px);font-weight:700;line-height:1.2;letter-spacing:-.025em;color:var(--sl-ui-ink);margin:0}\n.g-sealed.sl-play-root .sl-case-meter{flex:0 0 auto;text-align:right;font-size:11px;color:var(--sl-muted);font-variant-numeric:tabular-nums}\n.g-sealed.sl-play-root .sl-case-meter b{display:block;font-size:19px;line-height:1.15;color:var(--sl-metal);font-family:Georgia,serif}\n.g-sealed.sl-play-root .sl-progress{min-width:72px;height:2px;margin-top:6px;background:#ffffff15}\n.g-sealed.sl-play-root .sl-layout{margin-top:12px;gap:clamp(16px,2.5vw,38px)}\n.g-sealed.sl-play-root .sl-board-panel{background:none;border:0;box-shadow:none;padding:0}\n.g-sealed.sl-play-root .sl-table{background:var(--sl-well);border:1px solid var(--sl-line);border-radius:5px;box-shadow:none;padding:14px}\n.g-sealed.sl-play-root .sl-table[data-idle]{padding:12px}\n.g-sealed.sl-play-root .sl-table[data-idle]>.sl-instructions{display:none}\n.g-sealed.sl-play-root .sl-table[data-idle]>.sl-empty{min-height:0;padding:12px 8px;background:none;border:0;color:var(--sl-muted)}\n.g-sealed.sl-play-root .sl-deck{display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:3px 0 10px;border-bottom:1px solid var(--sl-line)}\n.g-sealed.sl-play-root .sl-back{width:34px;flex:none;border-radius:3px;box-shadow:2px 2px #b59b6c80,4px 4px #0a0b0b}\n.g-sealed.sl-play-root .sl-deck-count{display:grid;gap:2px;color:var(--sl-muted);font-size:11px}\n.g-sealed.sl-play-root .sl-deck-count b{font:700 17px/1.1 Georgia,serif;color:var(--sl-ui-ink)}\n.g-sealed.sl-play-root .sl-deck .sl-discard{display:flex;align-items:center;gap:7px;min-width:0;min-height:44px;background:none;border:0;color:var(--sl-muted);font-size:11px;padding:5px;margin-left:auto;box-shadow:none}\n.g-sealed.sl-play-root .sl-discard b{font:700 16px Georgia,serif;color:var(--sl-metal)}\n.g-sealed.sl-play-root .sl-tabs{gap:14px;margin:0;align-items:center;border-bottom:1px solid var(--sl-line);padding:0}\n.g-sealed.sl-play-root .sl-tabs button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--sl-muted);padding:0 2px;min-height:44px;box-shadow:none;font-weight:500;font-size:12px}\n.g-sealed.sl-play-root .sl-tabs button[aria-pressed=true]{color:var(--sl-ui-ink);background:none;border-bottom-color:var(--sl-metal);font-weight:700}\n.g-sealed.sl-play-root .sl-board-tools{margin:4px 0 8px;gap:4px}\n.g-sealed.sl-play-root .sl-board-tools h2{font-size:11px;font-weight:500;color:var(--sl-muted);letter-spacing:.03em}\n.g-sealed.sl-play-root .sl-density{gap:0;align-items:center}\n.g-sealed.sl-play-root .sl-density button{background:none;border:0;box-shadow:none;border-radius:0;color:var(--sl-muted);min-height:44px;padding:4px 8px;font-size:11px;font-weight:500}\n.g-sealed.sl-play-root .sl-density button[aria-pressed=true]{color:var(--sl-metal);box-shadow:none;text-decoration:underline;text-underline-offset:5px}\n.g-sealed.sl-play-root .sl-cards{padding:6px 3px 12px;gap:clamp(10px,1.6vw,20px);max-height:none;overflow:visible}\n.g-sealed.sl-play-root .sl-card[data-card-layout]{box-shadow:0 8px 15px #0008;transition:transform .16s,box-shadow .16s}\n.g-sealed.sl-play-root .sl-card[data-card-layout].sel{outline:1px solid var(--sl-metal);outline-offset:4px;box-shadow:0 0 18px #c4a66a40,0 8px 15px #0008}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-cardtop{inset:6.9% 9.8% auto;height:7%;font-size:clamp(7px,5.6cqw,15px);text-shadow:0 1px 2px #161411}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-cardtop span:first-child{width:15.5%;max-width:none;text-align:center;flex:none}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-cardtop span:last-child{flex:1;max-width:none;letter-spacing:.12em;text-align:center;font:700 clamp(9px,7.6cqw,19px)/1 Georgia,serif}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-card-title{inset:75% 10% 7%;font-family:var(--fk,serif);font-size:clamp(9px,8.3cqw,22px);font-weight:750;line-height:1.18}\n.g-sealed .sl-card[data-card-layout][data-frame]>.sl-card-status{display:none}\n.g-sealed.sl-play-root .sl-cards[data-single=true]{display:flex;justify-content:center;align-items:flex-start}\n.g-sealed.sl-play-root .sl-cards[data-single=true]>.sl-card{width:min(100%,230px);flex:none}\n.g-sealed.sl-play-root .sl-cards[data-single=true][data-density=large]>.sl-card{width:min(100%,285px)}\n.g-sealed.sl-play-root .sl-cards[data-single=true][data-density=compact]>.sl-card{width:min(100%,150px)}\n.g-sealed.sl-play-root .sl-btn{border-radius:4px;background:transparent;border:1px solid var(--sl-line);color:var(--sl-ui-ink);font-weight:500;box-shadow:none}\n.g-sealed.sl-play-root .sl-action-main{background:linear-gradient(135deg,#ddc693,#ad905a);border-color:#d0b786;color:#241e14;font-weight:750}\n.g-sealed.sl-play-root .sl-reader{border-radius:3px;background:#e8dec7;color:#302a21;box-shadow:none;border:1px solid #a48c65}\n.g-sealed.sl-play-root .sl-reader h3{font-family:var(--fk,serif);font-size:21px}\n.g-sealed.sl-play-root .sl-reader-body{font-family:var(--fk,serif);font-size:16px;line-height:1.8}\n.g-sealed.sl-play-root .sl-reader .sl-btn{color:#453822;border:1px solid #a48c65}\n.g-sealed.sl-play-root .sl-dock{background:#171c1bf5;border-top:1px solid var(--sl-line);box-shadow:0 -5px 20px #0005}\n.g-sealed.sl-play-root .sl-dock button{border:0;background:none;border-radius:3px;box-shadow:none;min-width:0;color:var(--sl-muted)}\n.g-sealed.sl-play-root .sl-dock button.sl-action-main{color:#241e14;background:linear-gradient(135deg,#ddc693,#ad905a);flex:1.65}\n.g-sealed.sl-play-root .sl-table>.sl-msg:empty{display:none}\n.g-sealed.sl-play-root .sl-table>.sl-instructions{color:var(--sl-muted)}\n.g-sealed.sl-play-root .sl-table>details{margin-top:12px}\n.g-sealed.sl-play-root .sl-selection-note{font-size:12px;color:var(--sl-muted);text-align:center;padding:2px 0 6px}\n@media(max-width:760px){\n .g-sealed.sl-play-root{padding:8px 12px calc(65px + env(safe-area-inset-bottom,0px));min-height:calc(100dvh - 35px)}\n .g-sealed.sl-play-root .sl-case-head{padding:5px 0 8px}\n .g-sealed.sl-play-root .sl-case-name{font-size:23px}\n .g-sealed.sl-play-root .sl-layout{margin-top:8px;gap:12px}\n .g-sealed.sl-play-root .sl-deck{gap:8px;margin-bottom:2px;padding-bottom:6px}\n .g-sealed.sl-play-root .sl-back{width:28px}\n .g-sealed.sl-play-root .sl-cards{gap:10px;padding:4px 4px 10px}\n .g-sealed.sl-play-root .sl-cards[data-single=true]>.sl-card{width:min(70%,224px)}\n .g-sealed.sl-play-root .sl-cards[data-single=true][data-density=large]>.sl-card{width:min(88%,265px)}\n .g-sealed.sl-play-root .sl-cards[data-single=true][data-density=compact]>.sl-card{width:min(45%,150px)}\n .g-sealed.sl-play-root .sl-table[data-idle]{display:none}\n .g-sealed.sl-play-root .sl-table[data-idle][data-show-idle]{display:block}\n .g-sealed.sl-play-root .sl-dock{padding:4px 7px calc(4px + env(safe-area-inset-bottom,0px));gap:4px}\n .g-sealed.sl-play-root .sl-dock button{font-size:12px}\n}\n";
const APERTURE_CSS="/* v0.9.7: NOIR place-frame aperture; superseded by foreground rendering in v0.9.8. */";
const FOREGROUND_CSS="\n/* v0.9.8: frame artwork is the foreground, not a wallpaper. */\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]{background-color:#e9e0ca}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-visual,.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-doc-thumb{position:absolute;inset:var(--sl-window,16.8% 5.7% 30.5%);width:auto;height:auto;max-height:none;margin:0;border:0;border-radius:0;overflow:hidden;clip-path:var(--sl-window-mask,polygon(5.4% 0%,94.6% 0%,95.5% 3.3%,98% 6.4%,100% 7.5%,100% 91.8%,98% 93%,95.5% 96.2%,94.6% 100%,5.4% 100%,4.5% 96.2%,2% 93%,0% 91.8%,0% 7.5%,2% 6.4%,4.5% 3.3%));z-index:1}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-visual>img,.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-visual>svg{width:100%;height:100%;max-height:none;margin:0;object-fit:contain}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame][data-kind=place]>.sl-visual>img{object-fit:cover}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-doc-thumb{background:transparent;isolation:isolate;gap:3%;padding:7% 7%;box-sizing:border-box}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-doc-thumb>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.13;z-index:-1}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-doc-thumb>p{font-family:var(--fk,serif);font-weight:650;font-size:clamp(8px,6.3cqw,16px);line-height:1.42;color:#33291e;word-break:keep-all;overflow-wrap:anywhere;margin:0;padding:0;-webkit-line-clamp:6}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame] .sl-task-label{font-size:clamp(7px,5.3cqw,12px);letter-spacing:.02em;color:#5b4830;border-color:#8f704b80}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-cardtop,.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-card-title,.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-card-excerpt{z-index:3}\n.g-sealed.sl-play-root[data-art-theme=noir] .sl-card[data-kind=clue][data-frame]>.sl-cardtop{color:#403523;text-shadow:0 1px 1px #fff5}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]{--sl-window-mask:none}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]>.sl-cardtop{inset:91.6% 40% 3.1%;height:auto;justify-content:center;color:#58401f;text-shadow:none}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]>.sl-cardtop span:first-child{display:none}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]>.sl-cardtop span:last-child{font-size:clamp(8px,6.5cqw,16px);letter-spacing:0;text-align:center}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]>.sl-card-title{inset:53.7% 13% 37.7%;font-size:clamp(8px,7.4cqw,19px);line-height:1.12;color:#392819}\n.g-sealed .sl-card-excerpt{display:none}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-card-layout][data-frame]>.sl-card-excerpt{position:absolute;inset:65% 11% 13%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3%;overflow:hidden;color:#503b25}\n.g-sealed .sl-card-excerpt>span{font-size:clamp(6px,4.9cqw,12px);line-height:1.15;font-weight:700;letter-spacing:.04em}\n.g-sealed .sl-card-excerpt>p{font-family:var(--fk,serif);font-size:clamp(7px,5.6cqw,14px);line-height:1.3;word-break:keep-all;overflow-wrap:anywhere;margin:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-slot .sl-card-excerpt>p{-webkit-line-clamp:2}\n.g-sealed.sl-play-root .sl-cards{min-width:0;width:100%;box-sizing:border-box}\n.g-sealed.sl-play-root .sl-card[data-card-layout]{max-width:100%;min-width:0}\n.g-sealed.sl-play-root .sl-card[data-kind=place]{--sl-window:var(--sl-hole-place,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=place]{--sl-window:var(--sl-hole-place,7% 8.7% 48.5% 8.7%)}\n.g-sealed.sl-play-root[data-open-place=true] .sl-card[data-frame][data-kind=place]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-place=true] .sl-card[data-frame][data-kind=place]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n.g-sealed.sl-play-root .sl-card[data-kind=item]{--sl-window:var(--sl-hole-item,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=item]{--sl-window:var(--sl-hole-item,8.1% 10.3% 49.5% 10.3%)}\n.g-sealed.sl-play-root[data-open-item=true] .sl-card[data-frame][data-kind=item]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-item=true] .sl-card[data-frame][data-kind=item]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n.g-sealed.sl-play-root .sl-card[data-kind=clue]{--sl-window:var(--sl-hole-clue,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=clue]{--sl-window:var(--sl-hole-clue,8.1% 9% 48.6% 9%)}\n.g-sealed.sl-play-root[data-open-clue=true] .sl-card[data-frame][data-kind=clue]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-clue=true] .sl-card[data-frame][data-kind=clue]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n.g-sealed.sl-play-root .sl-card[data-kind=device]{--sl-window:var(--sl-hole-device,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=device]{--sl-window:var(--sl-hole-device,8.1% 10.3% 49.4% 10.3%)}\n.g-sealed.sl-play-root[data-open-device=true] .sl-card[data-frame][data-kind=device]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-device=true] .sl-card[data-frame][data-kind=device]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n.g-sealed.sl-play-root .sl-card[data-kind=event]{--sl-window:var(--sl-hole-event,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=event]{--sl-window:var(--sl-hole-event,8.1% 10.3% 49.4% 10.3%)}\n.g-sealed.sl-play-root[data-open-event=true] .sl-card[data-frame][data-kind=event]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-event=true] .sl-card[data-frame][data-kind=event]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n.g-sealed.sl-play-root .sl-card[data-kind=goal]{--sl-window:var(--sl-hole-goal,16.8% 5.7% 30.5%)}\n.g-sealed.sl-play-root[data-art-theme=storybook] .sl-card[data-kind=goal]{--sl-window:var(--sl-hole-goal,8.1% 9.9% 48.5% 10%)}\n.g-sealed.sl-play-root[data-open-goal=true] .sl-card[data-frame][data-kind=goal]{background-image:none!important;--sl-window-mask:none}\n.g-sealed.sl-play-root[data-open-goal=true] .sl-card[data-frame][data-kind=goal]::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--sl-card-frame) center/100% 100% no-repeat;z-index:2}\n";

// Sample a frame's transparent central aperture, excluding the transparent outer margin.
export function frameHole(alpha,w,h,seedY=.4){
 if(alpha.length!==w*h||w<4||h<4)return null;
 const start=Math.floor(h*seedY)*w+Math.floor(w/2);
 if(alpha[start]>=128)return null;
 const seen=new Uint8Array(w*h),queue=[start];seen[start]=1;
 let minX=w,minY=h,maxX=0,maxY=0;
 for(let j=0;j<queue.length;j++){const i=queue[j],x=i%w,y=Math.floor(i/w);
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  for(const n of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(n>=0&&!seen[n]&&alpha[n]<128){seen[n]=1;queue.push(n);}
 }
 if(minX<2||minY<2||maxX>=w-2||maxY>=h-2||queue.length<w*h*.12||queue.length>w*h*.7)return null;
 const percent=(n,d)=>Math.max(0,n/d*100-.55).toFixed(2)+'%';
 return [percent(minY,h),percent(w-1-maxX,w),percent(h-1-maxY,h),percent(minX,w)].join(' ');
}
function detectFrameHole(src,theme,onHole){
 if(typeof Image!=='function'||typeof document==='undefined')return;
 const im=new Image();
 im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=200;cv.height=280;const g=cv.getContext('2d',{willReadFrequently:true});if(!g)return;g.drawImage(im,0,0,200,280);const px=g.getImageData(0,0,200,280).data;const a=new Uint8Array(200*280);for(let i=0;i<a.length;i++)a[i]=px[i*4+3];const hole=frameHole(a,200,280,theme==='storybook'?.32:.42);if(hole)onHole(hole);}catch{}};
 im.src=src;
}

const PLAYABILITY_CSS="\n/* v0.9.9 playability: bounded evidence list, accessible controls and stable viewport. */\n.g-sealed.sl-play-root{width:100%;max-width:100%;min-width:0;overflow-x:clip}\n.g-sealed.sl-shelf-root,.g-sealed.sl-shelf-root>.sl-play{width:100%;max-width:100%;min-width:0;box-sizing:border-box}\n.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions{padding-right:46px!important}\n.g-sealed.sl-play-root .sl-case-head{min-width:0}\n.g-sealed.sl-play-root .sl-case-head>div:first-child{min-width:0;overflow-wrap:anywhere}\n.g-sealed.sl-play-root .sl-case-name{overflow-wrap:anywhere}\n.g-sealed.sl-play-root .sl-cards{min-width:0;max-width:100%;overflow-x:hidden;overflow-y:auto;max-height:min(65dvh,760px);overscroll-behavior:contain;scrollbar-gutter:stable;align-content:start}\n.g-sealed.sl-play-root .sl-cards[data-single=true]{max-height:none;overflow:visible;scrollbar-gutter:auto}\n.g-sealed.sl-play-root .sl-cards[data-density=large]:not([data-single=true])>.sl-card{max-width:260px}\n.g-sealed.sl-play-root .sl-card[data-card-layout]{min-width:0;max-width:100%;touch-action:pan-y;user-select:none}\n.g-sealed.sl-play-root .sl-card[data-card-layout][data-frame]>.sl-card-title>span{word-break:keep-all;overflow-wrap:anywhere}\n.g-sealed.sl-play-root .sl-read-toggle,.g-sealed.sl-play-root .sl-combine-bar{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;font-size:11px;color:var(--sl-muted);margin:3px 0 6px}\n.g-sealed.sl-play-root .sl-read-toggle>.sl-btn{min-height:36px;font-size:11px;padding:4px 9px}\n.g-sealed.sl-play-root .sl-read-toggle>.sl-btn[aria-pressed=true]{border-color:var(--sl-metal);color:var(--sl-metal);background:#a78e5630}\n.g-sealed.sl-play-root .sl-combine-bar{padding:6px;border:1px solid var(--sl-line);border-radius:5px;background:var(--sl-well)}\n.g-sealed.sl-play-root .sl-combine-bar b{flex:1 1 100px;min-width:0;overflow-wrap:anywhere;color:var(--sl-ui-ink)}\n.g-sealed.sl-play-root .sl-combine-bar button{padding:4px 6px;font-size:11px;min-height:36px}\n.g-sealed.sl-play-root .sl-hidden-target{display:none}\n.g-sealed.sl-play-root .sl-task-instructions>b,.g-sealed.sl-play-root .sl-reader-rule{display:block;font-size:12px;font-weight:750;margin-bottom:6px;color:#5c4326}\n.g-sealed.sl-play-root .sl-reader-rule{border-top:1px solid #a48c6555;padding-top:6px}\n.g-sealed.sl-play-root .sl-reader-actions{position:sticky;bottom:0;display:flex;flex-wrap:wrap;gap:8px;padding:10px 0 2px;background:#e6dfd1;z-index:4}\n.g-sealed.sl-play-root .sl-reader-actions:empty{display:none}\n.g-sealed.sl-play-root .sl-reader-actions .sl-btn,.g-sealed.sl-play-root .sl-dialog-head .sl-btn{color:#30291e;border-color:#9d8866}\n.g-sealed.sl-play-root .sl-reader-actions .sl-action-main{color:#241e14}\n.g-sealed.sl-play-root .sl-dialog{color:#30291e;max-width:min(780px,calc(100vw - 20px));width:calc(100% - 20px);max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box}\n.g-sealed.sl-play-root .sl-reader-body{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7}\n.g-sealed.sl-play-root .sl-end .sl-btn{color:#403224;border-color:#a48c65}\n.g-sealed.sl-play-root .sl-slot{min-width:0}\n.g-sealed.sl-play-root .sl-dock{width:100%;max-width:100vw;box-sizing:border-box}\n@media(max-width:760px){\n .g-sealed.sl-play-root{padding:8px 9px calc(72px + env(safe-area-inset-bottom,0px));}\n .g-sealed.sl-play-root .sl-cards:not([data-single=true]){max-height:clamp(200px,48dvh,430px);overflow-y:auto;overflow-x:hidden;scrollbar-gutter:auto;padding:5px}\n .g-sealed.sl-play-root .sl-cards[data-density=normal]:not([data-single=true]){grid-template-columns:repeat(2,minmax(0,1fr))}\n .g-sealed.sl-play-root .sl-cards[data-density=compact]:not([data-single=true]){grid-template-columns:repeat(3,minmax(0,1fr))}\n .g-sealed.sl-play-root .sl-cards[data-density=large]:not([data-single=true]){grid-template-columns:minmax(0,1fr);justify-items:center}\n .g-sealed.sl-play-root .sl-dock{gap:2px;padding-inline:3px}\n .g-sealed.sl-play-root .sl-dock button{font-size:11px;min-width:0;padding:3px 4px;flex:1 1 0;white-space:nowrap}\n .g-sealed.sl-play-root .sl-dock button.sl-action-main{flex:1.4 1 0}\n .g-sealed.sl-play-root .sl-slots[data-count=\"4\"]{grid-template-columns:repeat(2,minmax(0,1fr))}\n .g-sealed.sl-play-root .sl-reader-actions>.sl-btn{flex:1 1 100px;min-height:44px}\n}\n@media(max-width:350px){.g-sealed.sl-play-root .sl-dock button{font-size:10px}.g-sealed.sl-play-root .sl-case-kicker{letter-spacing:.04em}}\n\n.g-sealed.sl-play-root .sl-card[data-choice=detail].sel{outline:1px dashed #d5c9ac;outline-offset:2px}\n.g-sealed.sl-play-root .sl-card[data-choice=target].sel{outline:2px solid #e1b960;outline-offset:3px}\n.g-sealed.sl-play-root .sl-card[data-choice=input].sel{outline:2px solid #7fc7b6;outline-offset:3px}\n.g-sealed.sl-play-root .sl-card[data-input-order]::before{content:attr(data-input-order);position:absolute;right:4%;top:3%;z-index:5;width:clamp(14px,13cqw,24px);aspect-ratio:1;display:grid;place-items:center;background:#234a40;border:1px solid #a0d6bb;color:#fff;border-radius:50%;font-size:clamp(8px,6.8cqw,14px);font-weight:800}\n.g-sealed.sl-play-root .sl-dock-feedback{display:none}\n@media(max-width:760px){\n .g-sealed.sl-play-root .sl-dock-feedback{display:block;position:absolute;bottom:100%;left:5px;right:5px;max-width:100%;padding:7px 10px;font-size:12px;line-height:1.35;overflow-wrap:anywhere;color:#f0dfb6;background:#18201ffa;border:1px solid #aa936477;border-radius:5px 5px 0 0;pointer-events:none;box-shadow:0 -2px 8px #0005}\n}\n";
// New-case devices are investigation prompts rather than literal objects. Preserve authored case data.
export const isDocumentCard=(sc,c)=>{const g=artRef(sc,c)?.group||'';return /^(?:(?:storybook|noir)-)?documents$/.test(g)||['paper-note','paper-letter','paper-envelope','paper-bookmark'].includes(g)||(sc.id!=='case-001'&&['device','clue','event','goal'].includes(c.kind)&&!g);};
export function fallbackArtRef(sc,c){if(isDocumentCard(sc,c))return {group:'documents',index:1};return null;}
function storybookFallback(sc,c){if(themeFor(sc)!=='storybook')return null;const ref=artRef(sc,c);const g=ref?.group||'';const emblem=g==='book-moon'?'moon':g==='book-star'?'star':g==='book-sun'?'sun':null;if(emblem){const color={moon:'#365f76',star:'#79503e',sun:'#846c36'}[emblem];const icon={moon:'<path d="M61 28 A22 22 0 1 0 72 64 A20 20 0 0 1 61 28Z" fill="#e8d9a4"/>',star:'<path d="M55 25 L61 40 L77 41 L64 52 L68 68 L55 59 L42 68 L46 52 L33 41 L49 40Z" fill="#e8d9a4"/>',sun:'<circle cx="55" cy="48" r="15" fill="#e8d9a4"/><path d="M55 23V30 M55 66V73 M30 48H37 M73 48H80 M37 30L42 35 M68 61L73 66 M37 66L42 61 M68 35L73 30" stroke="#e8d9a4" stroke-width="3"/>'}[emblem];return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="19" y="9" width="67" height="80" rx="6" fill="#e5d5b3"/><rect x="14" y="7" width="67" height="77" rx="5" fill="'+color+'" stroke="#b99b62" stroke-width="2"/><path d="M23 10V81" stroke="#b99b62" stroke-width="2"/>'+icon+'<path d="M35 84V96L43 91L51 96V84" fill="#a44d3f"/></svg>';}if(g==='token-leaf')return art({...c,icon:'leaf'});if(sc.id==='case-002'&&g==='items'&&ref.index===4)return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M19 17L75 12L87 75L30 87Z" fill="#9b7046" stroke="#5d422d" stroke-width="3"/><path d="M30 23L67 20L77 66L40 76Z" fill="none" stroke="#d9b37c" stroke-width="3"/><path d="M19 17L30 87L23 91L12 23Z" fill="#60462f"/><path d="M39 31L61 28M42 42L64 39M45 53L67 50" stroke="#715033" stroke-width="2"/></svg>';return null;}

const SHARED_CONTROL_CSS="[data-ui-theme] .g-sealed button.sl-btn[data-ui-role]:not(#_):not(#_){min-height:44px;padding:5px 8px;min-width:0;max-width:100%;white-space:normal}\n[data-ui-theme] .g-sealed .sl-case-meter b[data-ui-role]:not(#_):not(#_){min-height:24px;padding:2px 5px;white-space:nowrap}\n[data-ui-theme] .g-sealed .sl-case-actions{flex-wrap:wrap}\n[data-ui-theme] .g-sealed .sl-dock button[data-ui-role]:not(#_):not(#_){min-height:44px;min-width:0;padding:4px 5px;font-size:12px}\n[data-ui-theme] .g-sealed button[data-ui-role][aria-pressed=\"true\"]{outline:2px solid var(--uik-accent);outline-offset:-3px}\n[data-ui-theme] .g-sealed [hidden]{display:none!important}";
export function mountTable(container,ctx,scenario){let state=ctx.resumeState?restore(ctx.resumeState):initial(scenario),target=null,inputs=[],detail=null,room='전체',msg='',hintShown=false,finishedSent=false,discardView=false,discardDetail=null,newIds=[],newRetired=[],lastResult=null,fxAction=null,disposed=false,density='normal',showIdle=false,readMode=false;const root=document.createElement('div');root.className='g-sealed sl-play-root';container.replaceChildren(root);const card=id=>state.scenario.cards.find(c=>c.id===id);const task=c=>taskText(state.scenario,c);const orderMatters=c=>{const r=state.scenario.recipes.find(r=>r.target===c.id);return !!r&&recipeRequiresOrder(state.scenario,r);};const mayOpen=c=>!!(c&&active(state,c.id)&&c.opens?.length&&!state.opened.includes(c.id)&&(c.needs||[]).every(id=>active(state,id)));const scoped=ctx.fx?.scope?.(root)||ctx.fx;let origins={};const fx=(name,opts={})=>{if(disposed)return;try{scoped?.play?.(name,opts)?.catch?.(()=>{});}catch{}};const sound=id=>{if(disposed)return;try{scoped?.sfx?.(id)?.catch?.(()=>{});}catch{}};const mediaCache=new Map(),objectUrls=[];
 const media=(group,index=1)=>{const key=group+':'+index;if(mediaCache.has(key))return mediaCache.get(key);let src=artURL(ctx,scenario,group,index);if(src&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'&&typeof atob==='function'&&typeof Blob==='function'){try{const [head,payload]=src.split(',');const bin=atob(payload),bytes=Uint8Array.from(bin,x=>x.charCodeAt(0));src=URL.createObjectURL(new Blob([bytes],{type:head.slice(5,head.indexOf(';'))}));objectUrls.push(src);}catch{}}mediaCache.set(key,src);return src;};
 const resolvedMedia=c=>{const ref=artRef(scenario,c),src=ref&&media(ref.group,ref.index);if(src)return src;const fallback=fallbackArtRef(scenario,c);return fallback&&media(fallback.group,fallback.index);};
 const visual=c=>{const src=resolvedMedia(c);return src?`<img class="sl-art" src="${esc(src)}" alt="" decoding="async" draggable="false">`:storybookFallback(scenario,c)||art(c);};
 const noir=themeFor(scenario)==='noir',themeName=noir?'NOIR':'STORYBOOK';
 const bg=media('bg'),back=media('back'),logo=media('logo');root.dataset.artTheme=themeFor(scenario);if(bg){root.style.backgroundImage=`linear-gradient(${noir?'#16191c66,#121517aa':'#14221e55,#14221e99'}),url("${bg}")`;root.style.backgroundSize='cover';root.style.backgroundPosition='center';}
 const frames=Object.fromEntries(KINDS.map(k=>[k,media('frame-'+k)]));for(const [k,u] of Object.entries(frames))if(u){root.style.setProperty('--sl-frame-'+k,'url("'+u+'")');detectFrameHole(u,themeFor(scenario),hole=>{if(disposed)return;root.style.setProperty('--sl-hole-'+k,hole);root.dataset['open'+k[0].toUpperCase()+k.slice(1)]='true';});}if(back)root.style.setProperty('--sl-back-art','url("'+back+'")');
 const displayValue=c=>{const ref=artRef(scenario,c);if(scenario.id==='case-004'&&ref?.group==='items'&&ref.index===3){const v=c.body.match(/디지털 표시\s*(\d{2}:\d{2})/);return v?.[1]||null;}return null;};
 const visualWithValue=c=>{const v=displayValue(c);return visual(c)+(v?'<span class="sl-digital-value" aria-label="표시값 '+esc(v)+'">'+esc(v)+'</span>':'');};
 const cardVisual=c=>isDocumentCard(scenario,c)&&!( !noir&&frames[c.kind])?`<div class="sl-doc-thumb ${c.slots?"sl-task-doc":""}">${resolvedMedia(c)?visual(c):""}${c.slots?`<span class="sl-task-label">${noir?"조사 지시":"탐험 지시"} · ${c.slots}장${c.slots>1?(orderMatters(c)?" · 순서 중요":" · 순서 무관"):""}</span>`:""}<p>${esc(task(c))}</p></div>`:`<div class="sl-visual">${visualWithValue(c)}</div>`;
 const reader=(c,zoom=false)=>{const doc=isDocumentCard(scenario,c),paper=doc&&resolvedMedia(c);return `<article class="sl-reader" ${doc?'data-doc':''}>${paper?`<img class="sl-paper-art" src="${esc(paper)}" alt="">`:''}<div class="sl-reader-id"><span>${esc(themeName)} · ${esc(glyph[c.kind])}</span><span>NO. ${esc(c.id)}</span></div><h3>${esc(c.title)}</h3>${doc?'':`<div class="sl-reader-media">${visualWithValue(c)}</div>`}<div class="sl-reader-body">${esc(task(c))}</div>${c.slots?`<div class="sl-reader-rule">${c.slots}장 필요${c.slots>1?(orderMatters(c)?" · 순서 중요":" · 순서 무관"):""}</div>`:""}${retireText(c)?`<p class="sl-retire-note">폐기 지시: ${retireText(c)}번 카드</p>`:''}${zoom?'':`<div class="sl-actions"><button data-ui-role="button-secondary" class="sl-btn" data-read="${esc(c.id)}">확대 열람</button></div>`}</article>`;};
 const retireText=c=>[...(c.retireOnReveal||[]),...(c.retireOnOpen||[])].join(', ');function change(m){origins={};for(const el of root.querySelectorAll('[data-board]')){origins[el.dataset.board]=scoped?.rect?.(el)||el.getBoundingClientRect();}const prev=[...state.revealed],ret=[...state.retired];if(!apply(state,m))return false;fxAction={type:m.type,id:m.id};newIds=state.revealed.filter(id=>!prev.includes(id));newRetired=state.retired.filter(id=>!ret.includes(id));if(newRetired.length&&detail&&state.retired.includes(detail))detail=null;if(target&&!active(state,target)){target=null;inputs=[];hintShown=false;}else inputs=inputs.filter(id=>active(state,id));return true;}function effects(){
 const event=fxAction,action=event?.type;fxAction=null;if(!action)return;
 const nodes=newIds.map(id=>root.querySelector('[data-board="'+id+'"]')).filter(Boolean);
 const pile=root.querySelector('[data-act=discard]'),from=root.querySelector('.sl-back'),table=root.querySelector('.sl-table');
 const anchor=origins[event.id]||nodes[0];if(action==='combine'||action==='open'){if(anchor)fx('cardAction',{el:anchor,kind:action==='combine'?'lockRelease':'roomReveal',sound:false});for(const node of nodes.slice(0,4)){if(node.dataset.kind==='place')fx('cardAction',{el:node,kind:'roomReveal',sound:false});else if(node.dataset.kind==='device')fx('cardAction',{el:node,kind:'evidenceThread',sound:false});}}
 if(state.finished&&action==='combine'){fx('win',{el:root.querySelector('.sl-end')||table,text:noir?'사건 해결':'탐험 완료'});}
 else if(action==='combine'){if(nodes.length)fx('reveal',{els:nodes});else if(anchor)fx('cardAction',{el:anchor,kind:'seal'});}
 else if(newIds.length){if(nodes.length===1)fx('draw',{from,to:nodes[0]});else fx('deal',{from,els:nodes,flip:true});}
 else if(newRetired.length){fx('discard',{from:origins[newRetired[0]],to:pile});}
 if(!scoped&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){nodes.forEach(n=>n.animate?.([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'}));if(newRetired.length)pile?.animate?.([{opacity:.65},{opacity:1}],{duration:200});}
 newIds=[];newRetired=[];
 }const save=()=>ctx.autosave?.(clone(state));
 function cardMarkup(c,mode='board'){const choice=target===c.id?'target':inputs.includes(c.id)?'input':detail===c.id?'detail':'none';const sel=choice!=='none';return `<button data-card-layout class="sl-card ${sel?'sel':''} ${state.opened.includes(c.id)||state.resolved.includes(c.id)?'done':''}" data-choice="${choice}" aria-pressed="${choice==='target'||choice==='input'}" ${choice==='input'&&target&&orderMatters(card(target))?`data-input-order="${inputs.indexOf(c.id)+1}"`:''} ${frames[c.kind]?`data-frame style="--sl-card-frame:var(--sl-frame-${c.kind})"`:`data-unframed`} data-kind="${c.kind}" data-${mode}="${c.id}" ${['board','remove'].includes(mode)?'draggable="false"':''} aria-label="${esc(c.title)} ${c.id}"><span class="sl-cardtop"><span>${glyph[c.kind]}</span><span>${c.id}</span></span>${cardVisual(c)}<strong class="sl-card-title"><span>${esc(c.title)}</span></strong>${!noir&&frames[c.kind]?`<div class="sl-card-excerpt"><span>${esc(glyph[c.kind])}${c.slots?" · "+c.slots+"장"+(c.slots>1?(orderMatters(c)?" · 순서 중요":" · 순서 무관"):""):""}</span><p>${esc(task(c))}</p></div>`:""}<small class="sl-card-status">${state.resolved.includes(c.id)?'해결됨':state.opened.includes(c.id)?'펼침 완료':c.slots?'조합 '+c.slots+'장':c.opens?'펼칠 수 있음':'카드 보기'}</small></button>`;}
 function render(){const previousScroll=root.querySelector('.sl-cards')?.scrollTop||0,previousTabs=root.querySelector('.sl-tabs')?.scrollLeft||0,previousWork=root.querySelector('.sl-table')?.scrollTop||0;const sc=state.scenario,t=target&&card(target),d=detail&&card(detail),rooms=['전체',...new Set(sc.cards.filter(c=>state.revealed.includes(c.id)).map(c=>c.room))],pool=sc.cards.filter(c=>active(state,c.id)&&(room==='전체'||room===c.room));const done=state.resolved.length;const first=d||(!t&&pool.length===1?pool[0]:null),canOpen=mayOpen(first);const hint=hintShown&&t&&state.hints[t.id]?sc.hints[t.id][state.hints[t.id]-1]:null;root.innerHTML=`<style>${CSS}${COMPOSITION_CSS}${RESPONSIVE_CSS}${FRAME_LAYOUT_CSS}${TABLE_REMAKE_CSS}${APERTURE_CSS}${FOREGROUND_CSS}${PLAYABILITY_CSS}${SHARED_CONTROL_CSS}${MOBILE_PORTRAIT_CSS}.sl-play-root [data-board],.sl-play-root [data-remove]{touch-action:pan-y;cursor:grab}.sl-play-root [data-board] .sl-cardtop,.sl-play-root [data-remove] .sl-cardtop{touch-action:none;cursor:grab}.sl-play-root [data-drop].sl-drag-target{outline:3px solid #e2c67d!important;outline-offset:-3px}</style><header class="sl-case-head"><div><div class="sl-case-kicker">SEALED · ${esc(themeName)} · ${esc(sc.id.toUpperCase().replaceAll('-',' '))}</div><h1 class="sl-case-name">${esc(sc.title)}</h1></div><div class="sl-case-meter" aria-label="${noir?'검증':'봉인'} 진행 ${done}/${sc.recipes.length}, 난이도 ${sc.difficulty}/5"><b data-ui-role="counter-resource">${done} / ${sc.recipes.length}</b>${noir?'검증':'봉인'} · ${state.revealed.length}/${sc.cards.length}<div class="sl-progress" aria-hidden="true"><span style="width:${Math.round(100*done/Math.max(1,sc.recipes.length))}%"></span></div></div></header><div class="sl-layout"><section class="sl-panel sl-board-panel" aria-label="카드 테이블"><div class="sl-deck"><div class="sl-back"${back?" data-back-art":""}>${back?'':'S'}</div><div class="sl-deck-count"><span>미공개 카드</span><b>${sc.cards.length-state.revealed.length}장</b></div><button data-ui-role="button-secondary" class="sl-btn sl-discard" data-act="discard" aria-expanded="${discardView}">폐기 더미 <b>${state.retired.length}</b></button></div>${discardView?`<div class="sl-archive"><b>폐기 더미 · 열람 전용</b><div class="sl-archive-list">${state.retired.length?state.retired.map(id=>`<button class="sl-btn" data-retired="${id}">${id} · ${esc(card(id).title)}</button>`).join(''):'아직 없어.'}</div>${discardDetail?`${reader(card(discardDetail))}`:''}</div>`:''}<nav class="sl-tabs">${rooms.map(r=>`<button data-room="${esc(r)}" aria-pressed="${r===room}">${esc(r)}</button>`).join('')}</nav><div class="sl-board-tools"><h2>${noir?"증거 테이블":"탐험 테이블"} · ${pool.length}장</h2><div class="sl-density" role="group" aria-label="카드 크기">${[["compact","작게"],["normal","기본"],["large","크게"]].map(([v,l])=>`<button data-ui-role="button-secondary" class="sl-btn" data-density="${v}" aria-pressed="${density===v}">${l}</button>`).join("")}</div></div>${t?`<div class="sl-combine-bar"><b>${esc(t.title)} · ${inputs.length}/${t.slots}장${t.slots>1?(orderMatters(t)?" · 순서 중요":" · 순서 무관"):""}</b><button data-ui-role="button-secondary" class="sl-btn" data-jump="work">조합 보기</button><button data-ui-role="button-danger" class="sl-btn" data-act="clear">해제</button></div>`:""}<div class="sl-read-toggle"><button data-ui-role="button-secondary" class="sl-btn" data-act="read-mode" aria-pressed="${readMode}">${readMode?"열람 모드 · 켜짐":"열람 모드"}</button><span>${readMode?"카드를 누르면 원문만 열어.":t?"카드를 누르면 증거를 넣거나 빼.":"카드를 눌러 선택해."}</span></div><div class="sl-cards" data-density="${density}" data-single="${pool.length===1}">${pool.length?pool.map(c=>cardMarkup(c)).join(""):`<div class="sl-empty-state">이 장소에는 남은 카드가 없어.</div>`}</div>${pool.length===1&&!d&&!state.finished?`<div class="sl-selection-note">카드를 선택해 ${noir?"조사를":"탐험을"} 시작해.</div>`:""}</section><section class="sl-panel sl-table" ${!t&&!d&&!state.finished?"data-idle":""} ${showIdle?"data-show-idle":""} aria-label="카드 조합과 열람"><h2>${noir?"증거 검증 공간":"카드 조합 공간"}</h2><p class="sl-instructions">장치 카드를 먼저 고른 뒤, 필요한 증거를 선택해. 순서 중요 표시가 있는 퍼즐만 순서를 맞춰.</p>${state.finished?`<div class="sl-end"><b>${noir?"사건 해결":"탐험 완료"}</b>${reader(card(sc.goal),true)}<button data-ui-role="button-primary" class="sl-btn" data-act="finish" ${finishedSent?"disabled":""}>기록 완료</button></div>`:t?`<div class="sl-work"><div class="sl-target">${cardMarkup(t,'target')}</div><div class="sl-slots" data-count="${t.slots}" style="--slots:${t.slots}">${Array.from({length:t.slots},(_,i)=>`<div class="sl-slot" ${inputs[i]?"data-filled":""} data-drop="${i}">${inputs[i]?cardMarkup(card(inputs[i]),'remove')+`<span class="sl-reorder">${orderMatters(t)&&i>0?`<button data-shift="${i}" data-dir="-1" aria-label="${i+1}번 카드 앞으로 이동">←</button>`:''}${orderMatters(t)&&i<inputs.length-1?`<button data-shift="${i}" data-dir="1" aria-label="${i+1}번 카드 뒤로 이동">→</button>`:''}</span>`:`${i+1}번 자리`}</div>`).join('')}</div></div><div class="sl-detail sl-task-instructions"><b>${t.slots}장 필요${t.slots>1?(orderMatters(t)?" · 순서 중요":" · 순서 무관"):""}</b><div>${esc(task(t))}</div></div>${['map','frame'].includes(t.icon)&&inputs.length?`<div class="sl-overlay-cards ${t.icon==='frame'?'two':''}">${(inputs.every(id=>{const r=artRef(scenario,card(id));return r&&artURL(ctx,scenario,r.group,r.index)})?inputs.map(id=>visual(card(id))):inputs.map(id=>art(card(id)))).join('')}</div>`:''}<div class="sl-actions"><button data-ui-role="button-primary" data-act="combine" class="sl-btn sl-action-main" ${inputs.length!==t.slots?'disabled':''}>${noir?"증거 대조":"카드 조합"}</button><button data-ui-role="button-danger" class="sl-btn" data-act="clear">비우기</button><button data-ui-role="button-secondary" class="sl-btn" data-act="hint" ${(state.hints[t.id]||0)>=3?'disabled':''}>힌트 ${state.hints[t.id]||0}/3</button></div>${hint?`<div class="sl-hint">${esc(hint)}</div>`:''}`:`<div class="sl-empty ${d?"sl-hidden-target":""}" data-drop="target">${d?"":"장치 카드를 선택하면 여기에 조합 공간이 열려."}</div>`}<div class="sl-msg" role="status">${esc(msg)}</div>${lastResult?`<div class="sl-result"><b>결과 카드 ${esc(lastResult.id)}</b>${lastResult.ids.length?`<div>폐기 지시: ${lastResult.ids.join(', ')}번 카드</div>`:''}</div>`:''}${d&&!state.finished?`<div class="sl-detail sl-detail-current">${reader(d)}${d.opens?.length&&!state.opened.includes(d.id)?`<div class="sl-actions"><button data-ui-role="button-primary" class="sl-btn sl-action-main" data-act="open" ${(d.needs||[]).every(id=>active(state,id))?'':'disabled'}>카드 펼치기</button></div>`:''}</div>`:''}<details><summary class="sl-note">플레이 방법</summary><div class="sl-instructions">장소·발견 카드는 펼치기로 새 카드를 공개해. 장치 카드는 조합 공간에 놓고 필요한 카드를 골라 사용해. 카드 번호는 실물판 결과 봉투에 쓰이는 번호야. 결과 카드에 폐기 지시가 있으면 해당 카드는 폐기 더미로 이동해. 폐기된 카드는 열람만 가능해.</div></details></section></div><nav class="sl-dock" aria-label="빠른 이동">${msg?`<div class="sl-dock-feedback" role="status">${esc(msg)}</div>`:""}<button data-ui-role="button-secondary" class="sl-btn" data-jump="board">카드 ${pool.length}</button><button data-ui-role="button-secondary" class="sl-btn" data-jump="work">조합 ${t?inputs.length+"/"+t.slots:""}</button>${!state.finished&&(d||pool.length===1)?`<button data-ui-role="button-secondary" class="sl-btn" data-read="${esc((d||pool[0]).id)}">열람</button>`:""}${state.finished?`<button data-ui-role="button-primary" class="sl-btn sl-action-main" data-act="finish" ${finishedSent?"disabled":""}>완료</button>`:`${canOpen?`<button data-ui-role="button-primary" class="sl-btn sl-action-main" data-act="open" data-open-id="${first.id}">펼치기</button>`:""}${t?`<button data-ui-role="button-primary" class="sl-btn sl-action-main" data-act="combine" ${inputs.length!==t.slots?"disabled":""}>${noir?"대조":"조합"}</button>`:""}`}</nav><dialog class="sl-dialog" aria-label="카드 확대 열람"></dialog>`;const list=root.querySelector('.sl-cards');if(list)list.scrollTop=previousScroll;const tabs=root.querySelector('.sl-tabs'),work=root.querySelector('.sl-table');if(tabs)tabs.scrollLeft=previousTabs;if(work)work.scrollTop=previousWork;effects();}
 function showReader(id){const c=card(id);if(!c||!state.revealed.includes(id))return;const dialog=root.querySelector('.sl-dialog');if(!dialog)return;sound('ui.tap');const actions=!state.finished&&active(state,id)?`<div class="sl-reader-actions">${mayOpen(c)?`<button data-ui-role="button-primary" class="sl-btn sl-action-main" data-reader-open="${id}">카드 펼치기</button>`:""}${!target&&c.slots&&!state.resolved.includes(id)?`<button data-ui-role="button-primary" class="sl-btn sl-action-main" data-reader-select="${id}">조합 시작</button>`:""}${target&&id!==target?`<button data-ui-role="button-secondary" class="sl-btn" data-reader-select="${id}">${inputs.includes(id)?"조합에서 빼기":"조합에 넣기"}</button>`:""}</div>`:"";dialog.innerHTML='<div class="sl-dialog-head"><button data-ui-role="button-secondary" class="sl-btn" data-close-reader>닫기</button></div>'+reader(c,true)+actions;if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');}
 function closeReader(){const dialog=root.querySelector('.sl-dialog');if(dialog?.close)dialog.close();else dialog?.removeAttribute('open');}
 function openCard(id){const c=card(id);if(!mayOpen(c)){msg='지금은 이 카드를 펼칠 수 없어. 필요한 단서를 먼저 확인해.';return false;}detail=id;if(!change({type:'open',id}))return false;lastResult={id,ids:[...newRetired]};msg='새 카드가 공개됐어.';save();room='전체';const grid=root.querySelector('.sl-cards');if(grid)grid.scrollTop=0;return true;}
 function choose(id){const c=card(id);if(!c||!active(state,id)||state.finished)return;sound('ui.tap');detail=id;msg='';lastResult=null;if(c.slots&&!state.resolved.includes(id)){if(target===id){target=null;inputs=[];}else if(!target){target=id;inputs=[];hintShown=false;}else if(inputs.includes(id)){inputs=inputs.filter(x=>x!==id);}else if(inputs.length<card(target).slots){inputs.push(id);}else{msg='조합 공간을 비운 뒤 다른 장치를 놓아.';}}else if(target&&id!==target){if(inputs.includes(id))inputs=inputs.filter(x=>x!==id);else if(inputs.length<card(target).slots)inputs.push(id);else msg='빈 자리가 없어. 놓인 카드를 눌러 빼 줘.';}render();}
 const click=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset;if(a.density){if(!['compact','normal','large'].includes(a.density))return;density=a.density;sound('ui.tap');render();return;}if(a.jump){if(a.jump==="work"&&!showIdle){showIdle=true;render();}const el=root.querySelector(a.jump==='board'?'.sl-board-panel':'.sl-table');el?.scrollIntoView?.({block:'start',behavior:'instant'});return;}if(a.read){showReader(a.read);return;}if(a.readerOpen){closeReader();openCard(a.readerOpen);render();return;}if(a.readerSelect){closeReader();choose(a.readerSelect);return;}if(a.closeReader!==undefined){sound('ui.back');closeReader();return;}if(a.act==='read-mode'){readMode=!readMode;render();return;}if(a.act==='discard'){sound('ui.tap');discardView=!discardView;discardDetail=null;render();return;}if(a.retired){if(!state.retired.includes(a.retired))return;sound('ui.tap');discardDetail=a.retired;render();return;}if(a.shift!==undefined){if(!target||!orderMatters(card(target)))return;sound('ui.tap');const i=Number(a.shift),j=i+Number(a.dir);if(inputs[i]&&inputs[j])[inputs[i],inputs[j]]=[inputs[j],inputs[i]];render();return;}if(a.room){room=a.room;const grid=root.querySelector('.sl-cards');if(grid)grid.scrollTop=0;render();return;}if(a.board){if(readMode)showReader(a.board);else choose(a.board);return;}if(a.remove){sound('ui.back');inputs=inputs.filter(x=>x!==a.remove);render();return;}if(a.target){detail=target;render();return;}if(a.act==='open'){openCard(a.openId||detail);}else if(a.act==='clear'){sound('ui.back');target=null;inputs=[];hintShown=false;msg='';}else if(a.act==='hint'){if(change({type:'hint',id:target})){sound('ui.confirm');hintShown=true;save();}}else if(a.act==='combine'){const id=target, resultId=state.scenario.recipes.find(r=>r.target===id)?.reveal;if(change({type:'combine',id,inputs:[...inputs]})){msg=noir?'증거가 연결됐어. 새 조사 결과를 확인해.':'봉인이 풀렸어. 새 카드를 확인해!';lastResult={id:resultId,ids:[...newRetired]};save();detail=resultId;target=null;inputs=[];hintShown=false;room='전체';const grid=root.querySelector('.sl-cards');if(grid)grid.scrollTop=0;}else{sound('ui.error');const anchor=origins[id]||root.querySelector('.sl-table');if(anchor)fx('cardAction',{el:anchor,kind:'trickLoss',sound:false,power:.75});msg=orderMatters(card(target))?'카드 또는 순서가 맞지 않아. 내용을 다시 확인해.':'증거 조합이 맞지 않아. 카드 내용을 다시 확인해.';}}else if(a.act==='finish'&&state.finished&&!finishedSent){finishedSent=true;msg='기록 저장 중…';const result={ranking:[{seat:0,rank:1,score:state.resolved.length}],summary:state.scenario.title+' 해결',detail:{caseId:state.scenario.id,hints:Object.values(state.hints).reduce((a,b)=>a+b,0)}};Promise.resolve().then(()=>ctx.finish?.(result)).then(()=>{if(!disposed){msg='탐험 기록 완료';render();}},()=>{if(!disposed){finishedSent=false;msg='기록 저장 실패. 다시 시도해 줘.';render();}});}render();};
 const dragAllowed=()=>!disposed&&!state.finished&&!readMode&&!discardView;
 const dragTargets=t=>{if(!dragAllowed()||!active(state,t.id))return [];const out=[];if(!target&&card(t.id)?.slots&&!state.resolved.includes(t.id))out.push({slot:'target'});if(target&&t.id!==target){const n=card(target)?.slots||0;for(let i=0;i<n&&i<=inputs.length;i++)out.push({slot:String(i)})}return out};
 const dragMaster=BoardDrag.mount(root,{
  selector:'[data-board],[data-remove]',keyboard:false,enabled:dragAllowed,revision:()=>JSON.stringify([state.revealed,state.retired,state.resolved,target,inputs,room]),anchor:'center',touchLift:24,
  source:(n,e)=>{if(e?.pointerType==='touch'&&!e.target.closest('.sl-cardtop'))return null;const t={id:n.dataset.board||n.dataset.remove};return dragTargets(t).length?t:null},
  ghost:(t,n)=>BoardDrag.visualClone(n),
  target:p=>{const n=BoardDrag.hitDOM(root,p,'[data-drop]');return n?{slot:n.dataset.drop}:null},
  targets:dragTargets,key:a=>a.slot,validate:(t,a)=>dragTargets(t).some(m=>m.slot===a.slot),
  preview:(t,a,v)=>{for(const n of root.querySelectorAll('[data-drop]'))n.classList.toggle('sl-drag-target',!!a&&v.ok&&n.dataset.drop===a.slot)},
  commit:(t,a)=>{if(!dragTargets(t).some(m=>m.slot===a.slot))return false;const id=t.id;if(a.slot==='target'){choose(id);return target===id}const i=Number(a.slot),from=inputs.indexOf(id);if(from>=0){if(i<inputs.length)[inputs[from],inputs[i]]=[inputs[i],inputs[from]];else if(i===inputs.length){inputs.splice(from,1);inputs.push(id)}}else if(i<inputs.length)inputs[i]=id;else if(i===inputs.length&&inputs.length<card(target).slots)inputs.push(id);detail=id;sound('card.slide');render();return inputs.includes(id)}
 });root.addEventListener('click',click);render();return {destroy(){disposed=true;dragMaster.destroy();for(const u of objectUrls)try{URL.revokeObjectURL(u)}catch{}mediaCache.clear();root.remove();},getState:()=>clone(state)};}

// Scenario shelf; metadata only is shown until a case is opened. Imported files contain data, not code.
// Local adult-content gate. This is not encryption or account-level parental control.
const pinHex=a=>Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
const pinBytes=h=>Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16));
export const validAdultLock=x=>!!x&&x.v===1&&/^[0-9a-f]{32}$/.test(x.salt||'')&&/^[0-9a-f]{64}$/.test(x.hash||'');
async function adultHash(pin,salt){
 const c=globalThis.crypto;if(!c?.subtle)throw Error('보안 연결(HTTPS)이 필요해.');
 const key=await c.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return pinHex(new Uint8Array(await c.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:pinBytes(salt),iterations:210000},key,256)));
}
export async function createAdultLock(pin){
 if(typeof pin!=='string'||pin.length<6||pin.length>64||!pin.trim())throw Error('비밀번호는 6~64자로 정해.');
 const c=globalThis.crypto;if(!c?.subtle)throw Error('보안 연결(HTTPS)이 필요해.');
 const salt=pinHex(c.getRandomValues(new Uint8Array(16)));
 return {v:1,salt,hash:await adultHash(pin,salt)};
}
export async function verifyAdultLock(lock,pin){
 if(!validAdultLock(lock)||typeof pin!=='string'||pin.length>64)return false;
 const hash=await adultHash(pin,lock.salt);let diff=0;for(let i=0;i<hash.length;i++)diff|=hash.charCodeAt(i)^lock.hash.charCodeAt(i);return diff===0;
}

export const sealedBgmSlot=sc=>({'case-001':'case001','case-002':'case002','case-003':'case003','case-004':'case004'}[sc?.id]||'main');
export function playSealedBgm(ctx,sc){return Promise.resolve().then(()=>ctx.bgm?.play?.(sealedBgmSlot(sc),{fade:1200,fallback:'main',stopIfMissing:true})).catch(()=>false);}

// SE2 workshop: independent experimental state/UI. Not an official season.
const lc=(id,title,body,group,index=1,icon='✉')=>({id,title,body,art:group?{group,index}:null,kind:'clue',icon});
const ls=(title,place,intro,cards,puzzle,result,next,hints)=>({title,place,intro,cards,puzzle,result,next,hints});
const lr=(id,title,body)=>({id,title,body});
export const SE2_CASES=[
{id:'case-lab-storybook',revision:1,experiment:true,artTheme:'storybook',title:'[SE2 실험작] 할머니의 생일 선물',description:'초2용 · 할머니에게 줄 사진 앨범을 찾아 생일 파티를 열자.',difficulty:1,minutes:15,role:'너는 할머니의 손주야.',mission:'오늘은 할머니 생일! 네가 준비한 사진 앨범을 할머니가 안전한 곳에 두었어. 쪽지를 따라 앨범을 찾아 함께 생일 파티를 열자.',people:[['나','할머니에게 사진 앨범을 선물하려는 손주'],['할머니','선물을 숨기고 찾는 놀이를 준비했어.']],scenes:[
ls('현관','room-entrance','할머니가 현관 서랍에 첫 쪽지를 넣어 두었대. 서랍을 열어 다음 장소를 알아내자.',[
lc('01','할머니 쪽지','둥근 머리에 이가 두 개 달린 열쇠로 서랍을 열어 봐.','paper-note'),
lc('02','둥근 열쇠','동그란 머리, 이 두 개.','key-circle-02',1,'key'),
lc('03','네모 열쇠','네모난 머리, 이 한 개.','key-square-01',1,'key'),
lc('04','세모 열쇠','세모난 머리, 이 두 개.','key-triangle-02',1,'key')],
{type:'choose',prompt:'서랍의 모양에 맞는 열쇠를 골라 꽂아 봐.',options:[['02','동그라미 · 이 2개'],['03','네모 · 이 1개'],['04','세모 · 이 2개']],answer:['02'],visual:'key'},
lr('05','서랍 속 편지','할머니의 편지야. “서재의 책 세 권에 다음 장소를 찾는 약속을 남겼단다.”'),'편지를 들고 서재로 가기',['머리 모양과 이 개수를 함께 봐.','동그란 머리를 찾아.','02번 둥근 열쇠.']),
ls('서재','room-study','책 선반에 빈자리 세 개가 있어. 책을 약속대로 놓으면 숨겨진 길 안내가 나온대.',[
lc('06','책 선반의 약속','아침에는 해, 저녁에는 달, 밤하늘에는 별. 해부터 시작해 달, 별 순서로 책을 놓아 줘.','paper-bookmark'),
lc('07','별의 책','표지에 별이 있어.','book-star',1,'star'),
lc('08','해의 책','표지에 해가 있어.','book-sun',1,'sun'),
lc('09','달의 책','표지에 달이 있어.','book-moon',1,'moon')],
{type:'sequence',prompt:'왼쪽부터 책 세 권을 알맞게 놓자. 아래 책을 순서대로 눌러.',options:[['07','★ 별'],['08','☀ 해'],['09','☾ 달']],answer:['08','09','07']},
lr('10','선반 뒤 길 안내','선반 뒤에 할머니가 그린 거실 길 안내가 있어. 양탄자 위로만 걸으면 작은 표식을 찾을 수 있대.'),'길 안내를 들고 거실로 가기',['아침에 무엇이 뜰까?','해를 먼저, 달을 두 번째로.','해 → 달 → 별.']),
ls('거실','room-living','거실 양탄자에 집과 잎사귀, 돌, 별 그림이 있어. 별에 가면 상자를 열 표식을 찾을 수 있어.',[
lc('11','양탄자 규칙','집에서 출발해 잎사귀 칸만 밟고 별에 도착해. 돌은 밟지 마. 위·아래·왼쪽·오른쪽으로 한 칸씩 움직여.','paper-note'),
lc('12','길 안내','집은 출발, 별은 도착이야. 길을 잘못 가면 한 칸 되돌아가도 돼.',null,1,'leaf')],
{type:'route',prompt:'집에서 출발해 별까지 이어지는 길을 직접 눌러 만들자.',grid:['H','L','X','X','L','L','X','X','L','X','X','S'],columns:3,answer:['0','1','4','5','8','11']},
lr('13','잎사귀 표식','별 칸에서 잎사귀 표식을 찾았어. 할머니 쪽지에 다락방의 보물 상자는 이 표식으로 열린다고 적혀 있어.'),'표식을 가지고 다락방으로 가기',['집의 바로 오른쪽으로 가.','오른쪽, 아래, 오른쪽 순서로 먼저 가 봐.','오른쪽 → 아래 → 오른쪽 → 아래 → 아래.']),
ls('다락방','room-attic','다락방에 보물 상자가 있어. 상자의 홈과 같은 모양의 표식을 넣으면 열 수 있어.',[
lc('14','보물 상자','뚜껑에 잎사귀 모양의 홈이 있어.','device-sealedchest',1,'chest'),
lc('15','찾은 표식','거실에서 찾은 초록 잎사귀야.','token-leaf',1,'leaf'),
lc('16','달 장식','달 모양의 장식이야. 잎사귀 홈과 모양이 달라.','seal-moon',1,'moon')],
{type:'choose',prompt:'상자 홈에 맞는 표식을 골라 넣어.',options:[['15','🍃 잎사귀'],['16','☾ 달']],answer:['15']},
lr('17','사진 앨범 발견','상자에 네 사진 앨범이 있어! 할머니는 앨범이 구겨지지 않도록 상자에 넣고, 함께 찾는 놀이를 준비했대.'),'앨범을 들고 할머니에게 돌아가기',['뚜껑의 홈을 봐.','거실에서 찾은 물건을 떠올려.','15번 잎사귀.']),
ls('생일 파티','room-living','할머니가 웃으며 물어봐. “앨범을 찾았구나! 내가 왜 상자에 넣었는지 기억하니?”',[
lc('18','할머니의 이야기','앨범이 구겨지지 않도록 상자에 두었어. 너와 즐겁게 찾는 놀이를 하려고 쪽지를 남겼단다.','paper-letter'),
lc('19','찾은 사진 앨범','할머니와 함께 찍은 사진이 가득 들어 있어.','treasure-memories')],
{type:'deduce',prompt:'할머니는 왜 앨범을 숨겼을까? 이유와 그 이유가 적힌 카드 한 장을 골라.',options:[['a','앨범을 안전하게 두고 함께 찾는 놀이를 하려고'],['b','앨범을 버리려고'],['c','다른 사람에게 주려고']],answer:['a'],evidence:['18']},
lr('20','생일 축하해요!','할머니는 앨범을 안전하게 보관하고 너와 찾는 놀이를 하고 싶었어. 열쇠, 책 순서, 양탄자 길, 잎사귀 표식으로 앨범을 찾았지. 이제 사진을 함께 보며 생일을 축하해!'),null,['할머니가 직접 말한 카드를 읽어.','앨범을 보호하려는 마음이었어.','첫 번째 이유와 18번 카드.'])
]},
{id:'case-lab-noir',revision:1,experiment:true,artTheme:'noir',title:'[SE2 실험작] 지워진 영수증',description:'성인용 · 호텔의 자선행사 원본 영수증이 사라졌다. 기록과 진술을 검증하라.',difficulty:2,minutes:20,role:'너는 호텔 자선행사의 외부 회계 조사관이다.',mission:'내일 기부금 감사가 열린다. 480만 원이 적힌 원본 영수증이 307호 임시 사무실에서 사라졌다. 지배인의 의뢰로 원본을 회수하고 누가 왜 옮겼는지 밝혀라. 아직 확인된 사실은 문서 분실뿐이다.',people:[['윤서','호텔 지배인, 조사 의뢰인'],['민재','회계 담당자, 결산과 문서 관리'],['수현','야간 경비원, 출입기록 관리']],scenes:[
ls('프런트',{group:'places',index:1},'윤서가 말한다. “20시 10분에 원본을 307호에 두고 20시 40분에 돌아오니 없어졌습니다.” 우선 분실 시간대를 정리하자.',[
lc('01','윤서의 진술','20:10 원본을 307호 책상에 놓았다. 20:15~20:35 로비 행사 참석. 20:40 분실 발견.','documents',1),
lc('02','회의실 예약표','20:20 민재, 307호 사용 예약. 예약은 실제 입실을 입증하지 않는다.'),
lc('03','프런트 신고 기록','20:40 윤서가 분실을 신고했다.'),
lc('04','보관함 안내','307호 서류함 비밀번호는 행사 날짜 월·일 네 자리. 오늘 행사는 11월 8일.')],
{type:'sequence',prompt:'원본 배치, 사무실 예약, 분실 신고의 시간 순서를 직접 배열하라.',options:[['03','분실 신고'],['01','원본 배치'],['02','사무실 예약']],answer:['01','02','03']},
lr('05','분실 시간 범위','분실 범위는 20:10~20:40. 민재의 예약은 단서지만 범인 확정은 아니다. 윤서가 307호 조사 허가를 내준다.'),'허가를 받아 307호 조사',['기록의 시각을 비교하라.','가장 이른 것은 20:10.','01 → 02 → 03.']),
ls('307호',{group:'places',index:2},'책상 위는 비어 있다. 서류함을 열어 원본과 관련된 자료를 확인하자.',[
lc('06','잠긴 서류함','숫자 네 자리 자물쇠. 프런트 보관함 안내에 따라 열 수 있다.'),
lc('07','행사 초대장','11월 8일 자선행사. 307호에서 영수증을 정리했다.'),
lc('08','보관함 안내 사본','월 두 자리, 일 두 자리를 이어 붙인다. 예: 3월 2일은 0302.')],
{type:'code',prompt:'행사 날짜를 이용해 서류함 비밀번호를 입력하라.',answer:['1108']},
lr('09','금액의 모순','원본 사본은 480만 원, 민재 서명 결산표는 380만 원이다. 원본을 감추면 100만 원 차액이 감사에서 드러나지 않을 수 있다. 실제 출입자는 아직 모른다.'),'출입기록을 확인하러 보안실로 이동',['행사 날짜를 찾아라.','11월은 11, 8일은 08.','1108.']),
ls('보안실',{group:'places',index:3},'수현이 로그와 얼굴 확인 기록을 건넨다. 민재의 진술과 객관적 기록을 비교하자.',[
lc('10','출입증 로그','20:22 회계실 출입증 입실, 20:27 퇴실. 분실 시간 범위에 그 외 출입 없음.','documents',1),
lc('11','복도 영상 확인 기록','20:22 민재가 회계실 출입증으로 입실. 20:27 봉투를 들고 나와 직원 휴게실 방향으로 이동. 수현이 얼굴 확인.'),
lc('12','민재의 진술','“20시 20분쯤 예약했지만 307호에 들어가지는 않았습니다. 결산표는 제가 작성했어요.”'),
lc('13','수현의 근무 기록','20:00~21:00 보안실 근무. 기록 제공 사실만으로는 문서 분실 책임을 입증할 수 없다.')],
{type:'deduce',prompt:'민재의 어떤 진술이 객관적 기록과 모순되는가? 출입과 실제 인물을 각각 입증하는 두 기록을 골라.',options:[['a','307호에 들어가지 않았다는 진술'],['b','결산표를 작성했다는 진술'],['c','20시 20분에 예약했다는 진술']],answer:['a'],evidence:['10','11']},
lr('14','실제 출입자 확인','민재가 20:22~20:27 307호에 출입했다. 봉투를 들고 휴게실로 향했다. 부인 진술은 거짓이지만 봉투 내용은 아직 모른다.'),'봉투의 행방을 확인하러 직원 휴게실로 이동',['예약과 실제 출입은 다르다.','출입증과 얼굴 기록을 함께 확인.','첫 번째 진술, 10번·11번.']),
ls('직원 휴게실',{group:'places',index:4},'지배인의 조사 허가 아래 보관함 표와 인수표를 비교하여 봉투를 찾는다.',[
lc('15','보관표','A: 파란 봉투 / 20:12 / 수현\nB: 갈색 봉투 / 20:29 / 민재\nC: 갈색 봉투 / 19:50 / 윤서'),
lc('16','봉투 인수표','민재가 20:29 갈색 봉투를 넣었다. 보관표와 대조하면 칸을 확인할 수 있다.'),
lc('17','보관함 구조','A·B·C 세 칸. 조사 허가로 확인된 칸을 열 수 있다.')],
{type:'choose',prompt:'이름·시각·색이 모두 일치하는 보관함을 열어라.',options:[['A','A 보관함'],['B','B 보관함'],['C','C 보관함']],answer:['B']},
lr('18','원본 영수증 회수','B의 갈색 봉투에서 480만 원 원본과 민재의 메모를 회수했다. “380만 원 결산으로 감사를 통과하려면 원본을 치워야 한다.”'),'원본을 가지고 윤서에게 최종 보고',['두 표에서 이름을 비교하라.','민재·20:29·갈색 모두 일치.','B 보관함.']),
ls('최종 보고',{group:'places',index:5},'지배인에게 행위자, 동기, 은닉 장소를 보고하라. 의심이나 예약만으로 책임을 확정하지 말아라.',[
lc('19','금액 대조','09번 발견: 실제 480만 원, 민재 서명 결산표 380만 원, 차액 100만 원.'),
lc('20','행적 대조','14번 발견: 민재 출입 및 봉투 반출, 부인 진술과 모순.'),
lc('21','회수 기록','18번 발견: B에서 원본과 감사 은폐 메모 회수.'),
lc('22','초기 접수','05번 발견: 20:10~20:40 분실. 예약만으로는 책임을 입증할 수 없다.')],
{type:'verdict',prompt:'세 가지 결론과 각각의 근거를 제출하라.',questions:[{label:'누가 원본을 옮겼는가?',options:[['m','민재'],['y','윤서'],['s','수현']]},{label:'왜 원본을 숨겼는가?',options:[['a','100만 원 결산 차액을 감사에서 감추려고'],['b','원본을 보호하려고'],['c','행사 날짜를 잘못 알아서']]},{label:'어디에 숨겼는가?',options:[['A','A 보관함'],['B','B 보관함'],['C','C 보관함']]}],answer:['m','a','B'],evidence:['19','20','21']},
lr('23','감사 보고 완료','민재는 실제 480만 원과 결산표 380만 원의 차이를 숨기기 위해 원본을 옮겼다. 출입과 얼굴 기록은 행위자를, B 보관함 원본과 메모는 은닉 장소와 동기를 입증한다. 자료는 감사팀에 전달된다. 차액의 사용처는 별도 감사 사항이며 횡령까지 확정한 것은 아니다.'),null,['행위·동기·장소를 각각 입증할 기록을 찾아라.','금액 대조, 행적 대조, 회수 기록.','민재 / 차액 은폐 / B, 19·20·21번.'])
]}
];
export const isSe2=sc=>SE2_CASES.some(x=>x.id===sc?.id&&x.revision===sc.revision);
const same2=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const set2=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===b.length&&a.every(x=>b.includes(x));
export function se2Initial(sc){return {schemaVersion:4,scenario:clone(sc),chapter:0,solved:false,finished:false,reads:[],wrong:0,hints:0,chapterHints:0,history:[]};}
export function se2Apply(s,m){
 if(!s||s.finished||!m)return false;const q=s.scenario.scenes[s.chapter],p=q.puzzle;
 if(m.type==='read'){if(s.solved||s.reads.includes(m.id)||!q.cards.some(c=>c.id===m.id))return false;s.reads.push(m.id);}
 else if(m.type==='hint'){if(s.solved||s.chapterHints>=3)return false;s.hints++;s.chapterHints++;}
 else if(m.type==='submit'){
  if(s.solved||!q.cards.every(c=>s.reads.includes(c.id))||!Array.isArray(m.answer)||m.answer.length!==p.answer.length||m.answer.some(x=>typeof x!=='string'||x.length>12))return false;
  if(p.evidence&&(!Array.isArray(m.evidence)||m.evidence.length!==p.evidence.length||new Set(m.evidence).size!==p.evidence.length||!m.evidence.every(x=>q.cards.some(c=>c.id===x))))return false;
  if(same2(m.answer,p.answer)&&(!p.evidence||set2(m.evidence,p.evidence)))s.solved=true;
  else {s.wrong++;if(s.scenario.artTheme==='noir')s.reads=[];}
 }else if(m.type==='move'){if(!s.solved||!q.next)return false;s.chapter++;s.solved=false;s.reads=[];s.chapterHints=0;}
 else if(m.type==='finish'){if(!s.solved||q.next)return false;s.finished=true;}
 else return false;s.history.push(clone(m));return true;
}
export function se2Restore(raw,sc){if(raw?.schemaVersion!==4||!Array.isArray(raw.history)||raw.history.length>1000||!isSe2(sc)||JSON.stringify(raw.scenario)!==JSON.stringify(sc))throw Error('SE2 저장 불일치');const s=se2Initial(sc);for(const m of raw.history)if(!se2Apply(s,m))throw Error('SE2 저장 경로 오류');return s;}
export function se2Validate(sc){
 const errors=[],ids=new Set();if(!isSe2(sc)||!sc.role||!sc.mission||!sc.people.length)errors.push('intro');
 for(const [i,q] of sc.scenes.entries()){const p=q.puzzle;for(const c of [...q.cards,q.result]){if(ids.has(c.id)||!c.title||!c.body)errors.push('card '+c.id);ids.add(c.id);}
 if(!q.intro||!p.prompt||q.hints.length!==3||Boolean(q.next)!==(i<sc.scenes.length-1))errors.push('scene '+i);
 if(p.evidence&&!p.evidence.every(x=>q.cards.some(c=>c.id===x)))errors.push('evidence');
 if(p.options&&!p.answer.every(x=>p.options.some(o=>o[0]===x)))errors.push('option');
 if(p.type==='verdict'&&!p.questions.every((v,j)=>v.options.some(o=>o[0]===p.answer[j])))errors.push('verdict');
 if(p.type==='route'){const g=p.grid,n=p.columns,a=p.answer.map(Number);if(g[a[0]]!=='H'||g[a.at(-1)]!=='S'||a.slice(1,-1).some(x=>g[x]!=='L')||a.slice(1).some((x,j)=>Math.abs(Math.floor(x/n)-Math.floor(a[j]/n))+Math.abs(x%n-a[j]%n)!==1))errors.push('route');}}
 return {ok:!errors.length,errors,cards:ids.size,scenes:sc.scenes.length};
}
const SE2_CSS=".se2-root{max-width:980px;margin:auto;padding:12px;color:#f5e9ce;background:linear-gradient(145deg,#314f3c,#172b23);border:1px solid #ac9464;border-radius:12px;font:16px/1.6 system-ui,sans-serif;overflow-wrap:anywhere}.se2-root[data-theme=noir]{background:linear-gradient(145deg,#343a40,#191e24);color:#f0e6d4}.se2-root *{box-sizing:border-box}.se2-root h1,.se2-root h2,.se2-root h3{color:inherit;display:block;line-height:1.35;margin:0 0 8px}.se2-root h1{font-size:22px}.se2-root h2{font-size:19px}.se2-root p{margin:8px 0;white-space:pre-wrap}.se2-root button,.se2-root input{font:inherit;min-height:44px;max-width:100%;border-radius:7px}.se2-root button{background:#ead9b3;border:1px solid #a38c61;color:#302719;padding:9px 12px;cursor:pointer;white-space:normal}.se2-root button[aria-pressed=true]{background:#bce0b4;border:2px solid #466f4a}.se2-root button:disabled{opacity:.55;cursor:default}.se2-root .se2-main{background:#d9b979;font-weight:750;width:100%}.se2-root .se2-panel{border:1px solid #b3a27c88;border-radius:8px;padding:12px;margin:10px 0;background:#0002;min-width:0}.se2-root .se2-scene{display:flex;align-items:center;gap:12px}.se2-root .se2-scene img{width:80px;height:80px;object-fit:contain;border-radius:8px}.se2-root .se2-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}.se2-root .se2-card{display:flex;flex-direction:column;align-items:center;text-align:center;min-height:110px;background:#efe4cb;border:2px solid #a78a59;color:#342a1d;box-shadow:0 3px 6px #0004}.se2-root .se2-card img,.se2-root .se2-card svg{width:100%;max-width:100px;height:78px;object-fit:contain}.se2-root .se2-card small{font-size:12px}.se2-root .se2-read,.se2-root .se2-result{border:3px double #b99c65;background:#f4ead6;color:#342a1d;border-radius:8px;padding:12px;margin:10px 0}.se2-root .se2-choices{display:grid;gap:7px;margin:8px 0}.se2-root .se2-choices button{text-align:left}.se2-root .se2-seq{display:flex;gap:6px;flex-wrap:wrap;padding:8px;border:1px dashed #b7a47c;min-height:50px}.se2-root .se2-seq span{background:#e9dbbc;color:#352a20;padding:5px;border-radius:5px}.se2-root .se2-grid{display:grid;gap:5px;max-width:320px;margin:8px auto}.se2-root .se2-grid button{aspect-ratio:1;font-size:25px;text-align:center}.se2-root .se2-grid button[data-rock]{background:#555;color:#fff}.se2-root .se2-help{background:#ffe4a8;color:#352a1f;padding:9px;border-radius:6px}.se2-root .se2-msg{min-height:25px;color:#ffe0a2}.se2-root .se2-meter{font-size:13px}.se2-root input{width:100%;background:#fff7e8;color:#302719;padding:8px;text-align:center;font-size:24px;letter-spacing:.18em}.se2-root details summary{cursor:pointer;font-weight:bold;min-height:44px}.se2-root .se2-books{display:flex;gap:6px;flex-wrap:wrap}.se2-root .se2-books button{flex:1}.se2-root .se2-keyhole{display:block;margin:6px auto;width:86px;height:60px}@media(max-width:480px){.se2-root{padding:8px}.se2-root .se2-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.se2-root .se2-panel{padding:9px}.se2-root h1{font-size:19px}}";
export function mountSe2(container,ctx,sc){
 let s=ctx.resumeState?se2Restore(ctx.resumeState,sc):se2Initial(sc),detail=null,answer=[],evidence=[],msg='',busy=false,disposed=false;
 const root=document.createElement('div');root.className='se2-root';root.dataset.theme=sc.artTheme;container.replaceChildren(root);
 const cache=new Map(),src=ref=>{if(!ref)return null;const k=ref.group+':'+(ref.index||1);if(!cache.has(k))cache.set(k,artURL(ctx,sc,ref.group,ref.index||1));return cache.get(k);};
 const image=(ref,alt='')=>{const u=src(ref);return u?'<img alt="'+esc(alt)+'" src="'+esc(u)+'" decoding="async">':'';};
 const face=c=>image(c.art,c.title)||art(c.icon==='key'?{...c,shape:c.art.group.includes('circle')?'circle':c.art.group.includes('square')?'square':'triangle',teeth:c.art.group.endsWith('02')?2:1}:c);
 const go=m=>{if(!se2Apply(s,m))return false;ctx.autosave?.(clone(s));return true;};
 function render(){
  const q=sc.scenes[s.chapter],p=q.puzzle,ready=q.cards.every(c=>s.reads.includes(c.id)),place=typeof q.place==='string'?{group:q.place,index:1}:q.place;
  const opts=(options,selected,attr)=>options.map(([id,label])=>'<button type="button" '+attr+'="'+esc(id)+'" aria-pressed="'+selected.includes(id)+'">'+esc(label)+'</button>').join('');
  const cards=q.cards.map(c=>'<button type="button" class="se2-card" data-lab-read="'+c.id+'" aria-pressed="'+(detail===c.id)+'">'+face(c)+'<strong>'+c.id+' · '+esc(c.title)+'</strong><small>'+(s.reads.includes(c.id)?'확인함':'눌러서 읽기')+'</small></button>').join('');
  const c=q.cards.find(c=>c.id===detail),facts=sc.scenes.slice(0,s.chapter+(s.solved?1:0)).map(v=>'<p><b>'+v.result.id+' · '+esc(v.result.title)+'</b><br>'+esc(v.result.body)+'</p>').join('');
  let control='';
  if(p.type==='sequence')control='<div class="se2-seq">'+answer.map((id,i)=>'<span>'+(i+1)+'. '+esc(p.options.find(v=>v[0]===id)?.[1]||id)+'</span>').join('')+'</div><div class="se2-books">'+opts(p.options,answer,'data-lab-seq')+'</div><button type="button" data-lab-clear>다시 배열</button>';
  else if(p.type==='route'){const path=answer.length?answer:['0'];control='<div class="se2-grid" style="grid-template-columns:repeat('+p.columns+',minmax(0,1fr))">'+p.grid.map((v,i)=>'<button type="button" data-lab-route="'+i+'" '+(v==='X'?'data-rock disabled':'')+' aria-label="'+({H:'집',L:'잎사귀',X:'돌',S:'별'}[v])+' '+(i+1)+'칸" aria-pressed="'+path.includes(String(i))+'">'+({H:'⌂',L:'🍃',X:'■',S:'★'}[v])+'</button>').join('')+'</div><button type="button" data-lab-clear>처음부터</button>';}
  else if(p.type==='code')control='<label>숫자 네 자리<input data-lab-code inputmode="numeric" autocomplete="off" maxlength="4" value="'+esc(answer[0]||'')+'" placeholder="0000"></label>';
  else if(p.type==='verdict')control=p.questions.map((v,i)=>'<fieldset class="se2-panel"><legend>'+esc(v.label)+'</legend><div class="se2-choices">'+opts(v.options,[answer[i]],'data-lab-v'+i)+'</div></fieldset>').join('');
  else control=(p.visual==='key'?'<svg class="se2-keyhole" viewBox="0 0 100 70" aria-label="둥근 열쇠 구멍, 이 두 개"><rect x="4" y="4" width="92" height="62" rx="8" fill="#c3a26b"/><circle cx="32" cy="35" r="16" fill="#46372a"/><path d="M32 35 H79 V44 H67 V52 H58 V44 H32Z" fill="#46372a"/></svg>':'')+'<div class="se2-choices">'+opts(p.options,answer,'data-lab-option')+'</div>';
  if(p.evidence)control+='<h3>근거 카드 '+p.evidence.length+'장 ('+evidence.length+'/'+p.evidence.length+')</h3><div class="se2-choices">'+opts(q.cards.map(v=>[v.id,v.id+' · '+v.title]),evidence,'data-lab-evidence')+'</div>';
  const result=s.solved?'<article class="se2-result"><small>봉인 해제 · '+q.result.id+'번 결과 카드</small><h2>'+esc(q.result.title)+'</h2><p>'+esc(q.result.body)+'</p></article>':'';
  root.innerHTML='<style>'+SE2_CSS+MOBILE_PORTRAIT_CSS+'</style><header><div class="se2-meter">SE2 · 비정식 시험작 · '+(sc.artTheme==='noir'?'NOIR':'STORYBOOK')+' · '+(s.chapter+1)+'/'+sc.scenes.length+'</div><h1>'+esc(sc.title.replace('[SE2 실험작] ',''))+'</h1></header><details class="se2-panel" '+(s.chapter===0&&!s.reads.length&&!s.solved?'open':'')+'><summary>내 역할과 사건 목표</summary><b>'+esc(sc.role)+'</b><p>'+esc(sc.mission)+'</p>'+sc.people.map(v=>'<p><b>'+esc(v[0])+'</b> · '+esc(v[1])+'</p>').join('')+'</details><section class="se2-panel"><div class="se2-scene">'+image(place,'현재 장소')+'<div><h2>'+esc(q.title)+'</h2><p>'+esc(q.intro)+'</p></div></div></section>'+(facts?'<details class="se2-panel"><summary>사건 기록 · 확인된 발견 '+(s.chapter+(s.solved?1:0))+'개</summary>'+facts+'</details>':'')+(s.finished?result:'<section class="se2-panel"><h2>증거 카드 · '+s.reads.length+'/'+q.cards.length+' 확인</h2><div class="se2-cards">'+cards+'</div>'+(c?'<article class="se2-read"><h3>'+c.id+' · '+esc(c.title)+'</h3><p>'+esc(c.body)+'</p></article>':'')+'</section>'+(s.solved?result+'<p role="status">'+esc(msg)+'</p><button type="button" class="se2-main" data-lab-next '+(busy?'disabled':'')+'>'+esc(q.next||'사건 해결 기록하기')+'</button>':'<section class="se2-panel"><h2>지금 해야 할 일</h2><p>'+esc(p.prompt)+'</p>'+control+'<button type="button" data-lab-hint '+(s.chapterHints>=3?'disabled':'')+'>힌트 '+s.chapterHints+'/3</button>'+(s.chapterHints?'<p class="se2-help">'+esc(q.hints[s.chapterHints-1])+'</p>':'')+'<p class="se2-msg" role="status">'+esc(msg||(!ready?'먼저 증거 카드를 모두 열어 읽어 봐.':''))+'</p><button type="button" class="se2-main" data-lab-submit '+(!ready?'disabled':'')+'>확인 · 봉인 해제 시도</button></section>'))+'<p class="se2-meter">힌트 '+s.hints+'회 · 오답 '+s.wrong+'회'+(s.finished?' · 사건 해결 완료':'')+'</p>';
 }
 const click=async e=>{
  const b=e.target.closest('button');if(!b||b.disabled||busy||disposed)return;const d=b.dataset,q=sc.scenes[s.chapter],p=q.puzzle;
  if(d.labRead!==undefined){detail=d.labRead;if(!s.solved)go({type:'read',id:detail});msg='';render();return;}
  if(s.finished)return;
  if(d.labNext!==undefined&&s.solved){if(q.next){if(go({type:'move'})){detail=null;answer=[];evidence=[];msg='';render();root.scrollIntoView?.({block:'start'});}return;}busy=true;render();try{const res={ranking:[{seat:0,rank:1,score:Math.max(0,100-s.wrong*5-s.hints*3)}],summary:sc.title+' 해결',detail:{caseId:sc.id,hints:s.hints,wrong:s.wrong,experiment:true}};await ctx.finish?.(res);if(!disposed)se2Apply(s,{type:'finish'});}catch{msg='완료 기록 저장 실패. 다시 시도해.';}finally{busy=false;if(!disposed)render();}return;}
  if(s.solved)return;
  if(d.labClear!==undefined){answer=[];msg='';}
  else if(d.labOption!==undefined){answer=[d.labOption];msg='';}
  else if(d.labSeq!==undefined){if(answer.includes(d.labSeq))answer=answer.filter(x=>x!==d.labSeq);else if(answer.length<p.answer.length)answer.push(d.labSeq);msg='';}
  else if(d.labRoute!==undefined){const path=answer.length?answer:['0'],n=Number(d.labRoute),last=Number(path.at(-1)),cols=p.columns;if(n===Number(path.at(-2)))path.pop();else if(!path.includes(String(n))&&p.grid[n]!=='X'&&Math.abs(Math.floor(n/cols)-Math.floor(last/cols))+Math.abs(n%cols-last%cols)===1)path.push(String(n));else msg='바로 옆의 길 칸을 눌러.';answer=path;}
  else if(d.labEvidence!==undefined){const id=d.labEvidence;if(evidence.includes(id))evidence=evidence.filter(x=>x!==id);else if(evidence.length<p.evidence.length)evidence.push(id);else msg='먼저 선택한 근거를 하나 해제해.';}
  else if(Object.keys(d).some(k=>/^labV\d+$/.test(k))){const k=Object.keys(d).find(k=>/^labV\d+$/.test(k));answer[Number(k.slice(4))]=d[k];msg='';}
  else if(d.labHint!==undefined)go({type:'hint'});
  else if(d.labSubmit!==undefined){if(p.type==='code')answer=[root.querySelector('[data-lab-code]')?.value.trim()||''];if(p.type==='route'&&!answer.length)answer=['0'];if(answer.length!==p.answer.length||Array.from(answer).some(x=>!x)||(p.type==='code'&&!/^\d{4}$/.test(answer[0]))||(p.evidence&&evidence.length!==p.evidence.length)){msg='필요한 답과 근거를 모두 채워 줘.';render();return;}
   if(go({type:'submit',answer:[...answer],evidence:[...evidence]})){if(s.solved){msg='';detail=null;}else{msg=sc.artTheme==='noir'?'결론과 근거가 맞지 않아. 기록을 다시 읽고 재검토해.':'아직 맞지 않아. 그림과 쪽지를 살펴봐. 필요하면 힌트를 써.';answer=[];evidence=[];if(sc.artTheme==='noir')detail=null;}}}
  render();
 };
 const input=e=>{if(e.target.matches?.('[data-lab-code]'))answer=[e.target.value.replace(/\D/g,'').slice(0,4)];};
 root.addEventListener('click',click);root.addEventListener('input',input);render();
 return {getState:()=>clone(s),destroy(){disposed=true;root.removeEventListener('click',click);root.removeEventListener('input',input);root.remove();}};
}

export function mountShelf(container,ctx,base,storage){
 const root=document.createElement('div');root.className='g-sealed sl-shelf-root';if(container.getAttribute?.('data-skin')==='screen')container.removeAttribute('data-skin');container.replaceChildren(root);const shelfLogo=artURL(ctx,base,'logo');let instance=null,closed=false,busy=false,notice='',library={cases:[],records:{},saves:{},adultLock:null,adultAttempts:{failures:0,retryAfter:0}};let gate=null,failures=0,retryAfter=0,storageReady=false,lockCorrupt=false;const tag=s=>s.id+'@'+s.revision;const builtins=[base,...EXTRA_CASES,...SE2_CASES];const all=()=>[...builtins,...library.cases];
 let queue=Promise.resolve();const persist=()=>{if(!storageReady||lockCorrupt)return Promise.reject(Error('저장소 접근 불가'));library.adultAttempts={failures,retryAfter};const data=clone(library);queue=queue.catch(()=>{}).then(()=>storage.write(data));queue.catch(()=>{notice='저장 실패 · 현재 세션에만 유지';if(!instance)show();});return queue;};
 function show(){if(closed)return;instance?.destroy();instance=null;playSealedBgm(ctx,null);root.dataset.mode='shelf';root.innerHTML=`<style>${CSS}${COMPOSITION_CSS}${FRAME_LAYOUT_CSS}${SHARED_CONTROL_CSS}.g-sealed .sl-shelf{max-width:920px;margin:0 auto}.g-sealed .sl-case{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;border:1px solid #9cac88;border-radius:10px;margin:12px 0;padding:14px;background:#142c22}.g-sealed .sl-case h2{font-size:19px;margin:0 0 6px}.g-sealed .sl-case p{font-size:13px;line-height:1.5}.g-sealed .sl-case-actions{display:flex;flex-wrap:wrap;gap:5px}.g-sealed .sl-import{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.g-sealed .sl-import input{max-width:100%;color:inherit}@media(max-width:600px){.g-sealed .sl-case{grid-template-columns:1fr}}</style><div class="sl-shelf"><header class="sl-head"><div>${shelfLogo?`<img class="sl-shelf-brand" src="${esc(shelfLogo)}" alt="SEALED">`:`<h1>SEALED</h1>`}<p class="sl-note">사건 보관소 · v${meta.version}</p></div><div class="sl-note">완료 ${Object.keys(library.records).length}건</div></header><h2>사건 선택</h2><article class="sl-case" data-theme="storybook"><div><div class="sl-note">JUNIOR · 초등 저학년 · 시간 제한 없음</div><h2>사라진 별등</h2><p>별빛 축제를 준비하는 꼬마 탐정의 그림 탐색 모험.</p></div><div class="sl-case-actions"><a class="sl-btn" href="./games/sealed/junior/" style="text-decoration:none">꼬마 탐정 시작</a></div></article><article class="sl-case" data-theme="storybook"><div><div class="sl-note">PLAYTEST 02 · 22분 · 신규 탐색형</div><h2>23:17</h2><p>두 번째 독립 탐색 시험 사건.</p></div><div class="sl-case-actions"><a class="sl-btn" href="./games/sealed/scenarios/2317/" style="text-decoration:none">시험작 2 시작</a></div></article><article class="sl-case" data-theme="storybook"><div><div class="sl-note">PLAYTEST · 10분 · 신규 탐색형</div><h2>마지막 의뢰</h2><p>새로운 카드 탐색 방식의 독립 시험 사건.</p></div><div class="sl-case-actions"><a class="sl-btn" href="./games/sealed/scenarios/last-request/" style="text-decoration:none">시험판 시작</a></div></article><section class="sl-panel" style="margin:12px 0"><div class="sl-head"><b>성인용 접근 잠금 · ${library.adultLock?"설정됨":"미설정"}</b><button data-ui-role="button-secondary" class="sl-btn" data-lock-settings>${library.adultLock?"비밀번호 변경":"보호자 비밀번호 설정"}</button></div><p class="sl-note">NOIR 사건의 시작·이어하기에는 비밀번호가 필요해. 처음에는 보호자가 직접 설정해야 해.</p>${gate?`<div class="sl-detail" role="group" aria-label="성인용 비밀번호"><b>${gate.mode==="unlock"?"성인용 사건 잠금 해제":gate.mode==="change"?"비밀번호 변경":"보호자 비밀번호 설정"}</b><div style="display:grid;gap:8px;margin-top:8px">${gate.mode!=="setup"?`<label>${gate.mode==="unlock"?"비밀번호":"현재 비밀번호"} <input id="sl-current-pin" type="password" autocomplete="current-password" maxlength="64" style="width:100%;min-height:44px"></label>`:""}${gate.mode!=="unlock"?`<label>새 비밀번호 (6~64자) <input id="sl-new-pin" type="password" autocomplete="new-password" maxlength="64" style="width:100%;min-height:44px"></label><label>새 비밀번호 확인 <input id="sl-confirm-pin" type="password" autocomplete="new-password" maxlength="64" style="width:100%;min-height:44px"></label>`:""}<div class="sl-actions"><button data-ui-role="button-primary" class="sl-btn" data-gate-submit>확인</button><button data-ui-role="button-secondary" class="sl-btn" data-gate-cancel>취소</button></div><small role="status">${esc(gate.error||"")}</small></div></div>`:""}</section>${all().map((s,i)=>{const k=tag(s),rec=library.records[k],saved=library.saves[k];return `<article class="sl-case" data-theme="${themeFor(s)}"><div><div class="sl-note">${esc(s.id.toUpperCase().replaceAll('-',' '))} · ${themeFor(s)==='noir'?'NOIR':'STORYBOOK'} · ${s.difficulty}/5 · ${s.minutes}분 · r${s.revision}</div><h2>${esc(s.title)}</h2><p>${esc(s.description||'새로운 사건을 탐험해 보자.')}</p><div class="sl-note">${rec?'완료 · 힌트 '+rec.hints+'회':saved?'진행 중':'미해결'}</div></div><div class="sl-case-actions"><button data-ui-role="button-primary" class="sl-btn" data-start="${i}">${themeFor(s)==='noir'?'🔒 ':''}${saved?'이어하기':'시작'}</button>${saved?`<button data-ui-role="button-secondary" class="sl-btn" data-new="${i}">새 게임</button>`:''}${i>=builtins.length?`<button data-ui-role="button-danger" class="sl-btn" data-delete="${i}">제거</button>`:''}</div></article>`}).join('')}<section class="sl-panel"><h2>새 사건 가져오기</h2><div class="sl-import"><input type="file" id="sl-import" accept=".json,application/json" aria-label="시나리오 JSON"><button data-ui-role="button-secondary" class="sl-btn" data-import>검증 후 등록</button></div><p class="sl-note">시나리오 스키마 v3 · 실행 코드 없이 데이터만 등록 · 기존 공용 아트 슬롯 재사용</p><p role="status" class="sl-msg">${esc(notice)}</p></section></div>`;}
 function launch(s,reset=false,authorized=false){if(!s)return;if(themeFor(s)==='noir'&&(lockCorrupt||!storageReady)){notice='성인용 잠금 저장소를 확인할 수 없어 접근을 차단했어.';show();return;}if(themeFor(s)==='noir'&&!authorized){gate={mode:library.adultLock?'unlock':'setup',index:all().indexOf(s),reset};show();root.querySelector('.sl-detail')?.scrollIntoView?.({block:'center'});return;}gate=null;const k=tag(s);if(reset)delete library.saves[k];let saved=library.saves[k];try{if(saved){saved=isSe2(s)?se2Restore(saved,s):restore(saved);if(JSON.stringify(saved.scenario)!==JSON.stringify(s))throw Error('revision mismatch');}}catch{saved=null;delete library.saves[k];notice='저장 복원 실패';}playSealedBgm(ctx,s);root.dataset.mode='play';root.innerHTML='<style>'+TABLE_REMAKE_CSS+SHARED_CONTROL_CSS+MOBILE_PORTRAIT_CSS+'</style><div class="sl-actions" style="margin:0 0 8px"><button data-ui-role="button-secondary" class="sl-btn" data-back>사건 목록</button><span class="sl-note" id="sl-save-state"></span></div><div class="sl-play"></div>';const saveState=st=>{library.saves[k]=clone(st);const writing=persist();writing.catch(()=>{});const el=root.querySelector('#sl-save-state');if(el){el.textContent='저장 중';writing.then(()=>{el.textContent='진행 저장';},()=>{el.textContent='저장 실패 · 임시 진행';});}};instance=(isSe2(s)?mountSe2:mountTable)(root.querySelector('.sl-play'),{...ctx,resumeState:saved,autosave:saveState,finish:async res=>{const previousRecord=library.records[k],previousSave=library.saves[k];library.records[k]={caseId:s.id,revision:s.revision,hints:res.detail.hints,finishedAt:new Date().toISOString()};delete library.saves[k];try{await persist();}catch(err){if(previousRecord)library.records[k]=previousRecord;else delete library.records[k];if(previousSave)library.saves[k]=previousSave;throw err;}if(ctx.finish)await ctx.finish(res);else show();}},s);saveState(instance.getState());}
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy)return;const d=b.dataset;if(d.back!==undefined){gate=null;show();return;}if(d.lockSettings!==undefined){if(lockCorrupt||!storageReady){notice='잠금 저장소를 확인할 수 없어.';show();return;}gate={mode:library.adultLock?'change':'setup',index:-1};show();return;}if(d.gateCancel!==undefined){gate=null;show();return;}if(d.gateSubmit!==undefined&&gate){busy=true;const request=gate;const current=root.querySelector('#sl-current-pin')?.value||'',next=root.querySelector('#sl-new-pin')?.value||'',confirm=root.querySelector('#sl-confirm-pin')?.value||'';try{if(!storageReady||lockCorrupt)throw Error('저장소를 사용할 수 없어 성인용 사건을 잠근 상태로 유지해.');if(Date.now()<retryAfter)throw Error('잠시 후 다시 시도해.');if(request.mode!=='setup'){if(!await verifyAdultLock(library.adultLock,current)){failures++;if(failures>=5){retryAfter=Date.now()+30000;failures=0;}try{await persist();}catch{storageReady=false;}throw Error('비밀번호가 일치하지 않아.');}}if(request.mode!=='unlock'){if(next!==confirm)throw Error('새 비밀번호 확인이 일치하지 않아.');const old=library.adultLock;const replacement=await createAdultLock(next);if(closed)return;library.adultLock=replacement;try{await persist();}catch(err){library.adultLock=old;throw Error('비밀번호 저장 실패.');}}if(closed)return;failures=0;retryAfter=0;try{await persist();}catch{storageReady=false;throw Error('잠금 기록 저장 실패.');}gate=null;if(request.mode==='unlock'&&request.index>=0){launch(all()[request.index],request.reset,true);}else{notice='보호자 비밀번호가 저장됐어. 성인용 사건은 다시 선택해.';show();}}catch(err){gate={...request,error:err.message};show();}finally{busy=false;}return;}if(d.start!==undefined){launch(all()[Number(d.start)]);return;}if(d.new!==undefined){const s=all()[Number(d.new)];if(!s)return;notice='새 게임은 기존 진행을 덮어써.';b.textContent='한 번 더 누르면 초기화';if(b.dataset.confirm==='yes')launch(s,true);else b.dataset.confirm='yes';return;}if(d.delete!==undefined){if(Number(d.delete)<builtins.length)return;const s=all()[Number(d.delete)];if(!s)return;if(themeFor(s)==='noir'){notice='성인용 사건 삭제는 보호자 관리 기능에서만 지원 예정이야.';show();return;}if(b.dataset.confirm!=='yes'){b.dataset.confirm='yes';b.textContent='제거 확인';return;}library.cases=library.cases.filter(c=>tag(c)!==tag(s));delete library.saves[tag(s)];persist().catch(()=>{});show();return;}if(d.import!==undefined){busy=true;try{const file=root.querySelector('#sl-import').files[0];if(!file||file.size>2_000_000)throw Error('2MB 이하 JSON 파일을 선택해.');const sc=JSON.parse(await file.text());if(SE2_CASES.some(x=>x.id===sc?.id))throw Error('SE2 내장 시험작 ID는 가져올 수 없어.');const check=validate(sc);if(!check.ok)throw Error('시나리오 검증 실패 ('+check.errors.length+'개 오류)');if(all().some(c=>tag(c)===tag(sc)))throw Error('같은 사건과 버전이 이미 등록되어 있어.');if(library.cases.length>=50)throw Error('보관소 최대 50개');library.cases.push(sc);persist().catch(()=>{});notice='등록 완료 · '+sc.title;}catch(err){notice=err.message;}finally{busy=false;show();}}});
 // Keep library and case save state distinct from host autosave; storage is scoped to this game.
 Promise.resolve().then(()=>storage.read()).then(raw=>{if(closed)return;if(raw!=null){if(!Array.isArray(raw.cases))throw Error('손상된 저장');lockCorrupt=raw.adultLock!=null&&!validAdultLock(raw.adultLock);library={cases:raw.cases.filter(c=>validate(c).ok&&!builtins.some(b=>tag(b)===tag(c))),records:raw.records||{},saves:raw.saves||{},adultLock:validAdultLock(raw.adultLock)?raw.adultLock:null,adultAttempts:raw.adultAttempts||{}};failures=Math.max(0,Math.min(4,Number.isInteger(library.adultAttempts.failures)?library.adultAttempts.failures:0));retryAfter=Math.max(0,Math.min(Date.now()+30000,Number(library.adultAttempts.retryAfter)||0));}storageReady=true;show();}).catch(()=>{notice='저장소 접근 실패 · 현재 세션만 사용';show();});root.innerHTML='<p>사건 보관소 여는 중…</p>';return {destroy(){closed=true;instance?.destroy();root.remove();}};
}

export const EXTRA_CASES=[
  {
    "format": "sealed-table-scenario",
    "schemaVersion": 3,
    "id": "case-002",
    "revision": 1,
    "title": "비밀의 도서관",
    "artTheme": "storybook",
    "start": [
      "01"
    ],
    "cards": [
      {
        "id": "01",
        "kind": "place",
        "room": "안내 데스크",
        "title": "안내 데스크",
        "body": "폐관 종이 울리기 전, 사서가 떨어뜨린 반납표가 눈에 들어왔다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 1
        },
        "opens": [
          "02",
          "03",
          "04",
          "05",
          "07",
          "08",
          "09",
          "10",
          "12"
        ]
      },
      {
        "id": "02",
        "kind": "device",
        "room": "안내 데스크",
        "title": "반납함 분류",
        "body": "반납 기록과 책갈피를 비교해 오늘 도착했지만 장부에서 누락된 책을 고르자.",
        "icon": "▣",
        "slots": 1
      },
      {
        "id": "03",
        "kind": "clue",
        "room": "안내 데스크",
        "title": "오늘의 반납 기록",
        "body": "해의 책 14:10, 별의 책 14:30. 달의 책은 아직 대출 중.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "04",
        "kind": "item",
        "room": "안내 데스크",
        "title": "달의 책",
        "body": "책갈피에 오늘 날짜와 '14:20 반납' 도장이 찍혀 있다.",
        "icon": "◆",
        "art": {
          "group": "book-moon",
          "index": 1
        }
      },
      {
        "id": "05",
        "kind": "item",
        "room": "안내 데스크",
        "title": "별의 책",
        "body": "책갈피에 오늘 날짜와 '14:30 반납' 도장이 찍혀 있다.",
        "icon": "◆",
        "art": {
          "group": "book-star",
          "index": 1
        }
      },
      {
        "id": "06",
        "kind": "event",
        "room": "안내 데스크",
        "title": "사라진 대출 기록",
        "body": "사서가 달의 책을 펼치자 안에서 '이 책은 이름 없는 독자에게'라는 쪽지가 나왔다. 책 번호가 지워져 있다.",
        "icon": "✉"
      },
      {
        "id": "07",
        "kind": "device",
        "room": "안내 데스크",
        "title": "서가 안내판",
        "body": "책에 적힌 표식에 맞는 서가 위치를 찾자. 표식의 뜻은 안내표로 확인해.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "08",
        "kind": "clue",
        "room": "안내 데스크",
        "title": "책 등 표식",
        "body": "달의 책에 끼워진 별도의 종이 표식. 큰 별 아래 작은 잎사귀가 있다.",
        "icon": "✉",
        "art": {
          "group": "paper-bookmark",
          "index": 1
        }
      },
      {
        "id": "09",
        "kind": "clue",
        "room": "안내 데스크",
        "title": "서가 기호표",
        "body": "별=이야기, 해=과학, 달=역사. 잎=아래칸, 꽃=위칸.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "10",
        "kind": "clue",
        "room": "안내 데스크",
        "title": "서가 배치 카드",
        "body": "이야기 아래칸(창가), 과학 위칸(복도), 역사 아래칸(중앙).",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "11",
        "kind": "event",
        "room": "안내 데스크",
        "title": "창가의 빈자리",
        "body": "별·잎은 창가 이야기 서가 아래칸이다. 거기에는 책 한 권만큼 빈자리가 있다.",
        "icon": "✉"
      },
      {
        "id": "12",
        "kind": "place",
        "room": "이야기 서가",
        "title": "이야기 서가",
        "body": "책이 빠진 자리 아래에 작은 반달 모양 자국이 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 2
        },
        "opens": [
          "13",
          "14",
          "15",
          "16",
          "18",
          "19",
          "20",
          "21",
          "23"
        ],
        "needs": [
          "06",
          "11"
        ],
        "retireOnOpen": [
          "01",
          "02",
          "03",
          "04",
          "05",
          "06",
          "07",
          "08",
          "09",
          "10",
          "11"
        ]
      },
      {
        "id": "13",
        "kind": "device",
        "room": "이야기 서가",
        "title": "빈자리의 주인",
        "body": "빈자리의 표시와 실제 책의 모양을 맞춰 보자.",
        "icon": "▣",
        "slots": 1
      },
      {
        "id": "14",
        "kind": "clue",
        "room": "이야기 서가",
        "title": "서가의 자국",
        "body": "책 등에는 반달 표시, 아래에는 둥근 모서리가 찍혀 있다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "15",
        "kind": "item",
        "room": "이야기 서가",
        "title": "낡은 초록 책",
        "body": "반달 표시. 모서리가 둥글다. 첫 장이 비어 있다.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 1
        }
      },
      {
        "id": "16",
        "kind": "item",
        "room": "이야기 서가",
        "title": "낡은 갈색 책",
        "body": "반달 표시. 모서리가 각져 있다.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 2
        }
      },
      {
        "id": "17",
        "kind": "event",
        "room": "이야기 서가",
        "title": "빈 첫 장",
        "body": "첫 장은 비어 있지만 마지막 장에 '아무도 읽지 않으면 이야기는 잠든다'라고 적혀 있다.",
        "icon": "✉"
      },
      {
        "id": "18",
        "kind": "device",
        "room": "이야기 서가",
        "title": "도서관 약속",
        "body": "세 장 중 도서관이 책을 숨긴 이유를 알려주는 기록을 골라라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "19",
        "kind": "clue",
        "room": "이야기 서가",
        "title": "오래된 이용 규칙",
        "body": "빌리는 사람은 이름을 쓴다. 하지만 이름을 쓸 수 없는 사람의 책은 비밀 서가에 보관한다.",
        "icon": "✉",
        "art": {
          "group": "paper-letter",
          "index": 1
        }
      },
      {
        "id": "20",
        "kind": "clue",
        "room": "이야기 서가",
        "title": "새 안내문",
        "body": "다음 달부터 모든 책은 회원증으로만 빌릴 수 있다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "21",
        "kind": "clue",
        "room": "이야기 서가",
        "title": "기증 안내",
        "body": "기증 책은 상태를 검사한 뒤 일반 서가에 놓는다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "22",
        "kind": "event",
        "room": "이야기 서가",
        "title": "이름 없는 독자의 약속",
        "body": "빈 페이지는 실수가 아니었다. 이름을 남기지 못하는 아이들도 읽을 수 있도록 만든 책이었다.",
        "icon": "✉"
      },
      {
        "id": "23",
        "kind": "place",
        "room": "열람실",
        "title": "열람실",
        "body": "낡은 열람대에 접힌 종이 세 장과 작은 상자가 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 3
        },
        "opens": [
          "24",
          "25",
          "26",
          "27",
          "29",
          "30",
          "31",
          "32",
          "34"
        ],
        "needs": [
          "17",
          "22"
        ],
        "retireOnOpen": [
          "12",
          "13",
          "14",
          "15",
          "16",
          "17",
          "18",
          "19",
          "20",
          "21"
        ]
      },
      {
        "id": "24",
        "kind": "device",
        "room": "열람실",
        "title": "이어지는 길",
        "body": "세 방향 기록을 입구에서 출구로 이어 놓자.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "25",
        "kind": "item",
        "room": "열람실",
        "title": "방향 조각 B",
        "body": "분수에서 오른쪽으로 걸으면 창문에 닿는다.",
        "icon": "◆",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "26",
        "kind": "item",
        "room": "열람실",
        "title": "방향 조각 A",
        "body": "입구에서 왼쪽으로 걸으면 분수에 닿는다.",
        "icon": "◆",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "27",
        "kind": "item",
        "room": "열람실",
        "title": "방향 조각 C",
        "body": "창문에서 책 그림이 붙은 문으로 간다.",
        "icon": "◆",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "28",
        "kind": "event",
        "room": "열람실",
        "title": "책 그림의 문",
        "body": "길은 사서 전용 문 뒤가 아니라 열람실 가장자리의 낮은 문으로 이어진다.",
        "icon": "✉"
      },
      {
        "id": "29",
        "kind": "device",
        "room": "열람실",
        "title": "낮은 문 표식",
        "body": "벽에는 책과 잎이 함께 그려져 있다. 종이를 끼울 만큼 얇은 틈이다. 알맞은 표식을 찾아라.",
        "icon": "▣",
        "slots": 1
      },
      {
        "id": "30",
        "kind": "item",
        "room": "열람실",
        "title": "금속 잎",
        "body": "초록 잎 하나가 새겨진 금속 표식.",
        "icon": "◆",
        "art": {
          "group": "token-leaf",
          "index": 1
        }
      },
      {
        "id": "31",
        "kind": "item",
        "room": "열람실",
        "title": "종이 책갈피",
        "body": "책을 펼친 그림 아래에 잎이 그려져 있다. 종이 재질이다.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 3
        }
      },
      {
        "id": "32",
        "kind": "item",
        "room": "열람실",
        "title": "나무 책 장식",
        "body": "닫힌 책 모양의 나무 장식.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 4
        }
      },
      {
        "id": "33",
        "kind": "event",
        "room": "열람실",
        "title": "낮은 문이 열렸다",
        "body": "문 뒤로 어린이 키에 맞춘 작은 계단이 이어진다. 벽에 손때 묻은 독서 기록들이 있다.",
        "icon": "✉"
      },
      {
        "id": "34",
        "kind": "place",
        "room": "비밀 서가",
        "title": "비밀 서가",
        "body": "서가에는 책보다 빈 봉투가 더 많다. 봉투마다 날짜와 작은 그림이 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 4
        },
        "opens": [
          "35",
          "36",
          "37",
          "38",
          "40",
          "41",
          "42",
          "43",
          "45"
        ],
        "needs": [
          "28",
          "33"
        ],
        "retireOnOpen": [
          "23",
          "24",
          "25",
          "26",
          "27",
          "28",
          "29",
          "30",
          "31",
          "32",
          "33"
        ]
      },
      {
        "id": "35",
        "kind": "device",
        "room": "비밀 서가",
        "title": "세 독자의 순서",
        "body": "기록을 날짜가 아닌 이야기의 순서로 배열하자.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "36",
        "kind": "item",
        "room": "비밀 서가",
        "title": "꽃 봉투",
        "body": "'나는 읽고 나서 다음 사람에게 책을 건넸어.'",
        "icon": "◆",
        "art": {
          "group": "paper-envelope",
          "index": 1
        }
      },
      {
        "id": "37",
        "kind": "item",
        "room": "비밀 서가",
        "title": "씨앗 봉투",
        "body": "'나는 글을 읽지 못했어. 누군가 책을 읽어 줬지.'",
        "icon": "◆",
        "art": {
          "group": "paper-envelope",
          "index": 1
        }
      },
      {
        "id": "38",
        "kind": "item",
        "room": "비밀 서가",
        "title": "잎 봉투",
        "body": "'이제 혼자 읽을 수 있게 되었어. 다음 장을 펼쳤지.'",
        "icon": "◆",
        "art": {
          "group": "paper-envelope",
          "index": 1
        }
      },
      {
        "id": "39",
        "kind": "event",
        "room": "비밀 서가",
        "title": "세 사람의 목소리",
        "body": "이름 없는 독자들은 서로를 도왔다. 처음에는 책을 듣고, 그다음 읽고, 마지막에는 다른 아이에게 건넸다.",
        "icon": "✉"
      },
      {
        "id": "40",
        "kind": "device",
        "room": "비밀 서가",
        "title": "비밀 보관함",
        "body": "옛 약속을 계속 지키려는 사람의 기록을 찾고, 그 약속과 함께 놓자.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "41",
        "kind": "clue",
        "room": "비밀 서가",
        "title": "정리 공고",
        "body": "회원이 없는 책은 폐기. 오늘 폐관 후 비밀 서가도 정리한다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "42",
        "kind": "clue",
        "room": "비밀 서가",
        "title": "사서의 편지",
        "body": "이름을 남기지 않아도 모든 아이가 책을 읽을 수 있게 하고 싶다. 하지만 혼자서는 서가를 지킬 수 없다.",
        "icon": "✉",
        "art": {
          "group": "paper-letter",
          "index": 1
        }
      },
      {
        "id": "43",
        "kind": "clue",
        "room": "비밀 서가",
        "title": "기증 영수증",
        "body": "새 책 열 권을 받았다. 회원증이 있는 사람만 대출 가능.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "44",
        "kind": "event",
        "room": "비밀 서가",
        "title": "사서의 부탁",
        "body": "사서는 일부러 책을 숨긴 것이 아니라 비밀 서가를 발견할 누군가를 기다리고 있었다. 마지막 문에는 새 이용 규칙을 만드는 자리만 남아 있다.",
        "icon": "✉"
      },
      {
        "id": "45",
        "kind": "place",
        "room": "마지막 열람대",
        "title": "마지막 열람대",
        "body": "마지막 책을 여는 것은 자물쇠가 아니라 새로 쓰는 약속이다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 3
        },
        "opens": [
          "46",
          "47",
          "48",
          "49"
        ],
        "needs": [
          "39",
          "44"
        ],
        "retireOnOpen": [
          "34",
          "35",
          "36",
          "37",
          "38",
          "40",
          "41",
          "42",
          "43",
          "44"
        ]
      },
      {
        "id": "46",
        "kind": "device",
        "room": "마지막 열람대",
        "title": "새로운 이용 규칙",
        "body": "모든 독자가 읽고, 배운 것을 나누고, 다음 독자에게 기회를 주는 규칙을 세우자. 발견한 두 증거와 알맞은 새 규칙을 순서대로 놓아라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "47",
        "kind": "clue",
        "room": "마지막 열람대",
        "title": "규칙 A",
        "body": "이름을 쓴 사람에게만 책을 빌려 준다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "48",
        "kind": "clue",
        "room": "마지막 열람대",
        "title": "규칙 B",
        "body": "누구나 읽을 수 있다. 읽은 책은 다음 독자에게 돌려준다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "49",
        "kind": "clue",
        "room": "마지막 열람대",
        "title": "규칙 C",
        "body": "비밀 서가의 책을 아무도 가져갈 수 없게 잠근다.",
        "icon": "✉",
        "art": {
          "group": "paper-note",
          "index": 1
        }
      },
      {
        "id": "50",
        "kind": "goal",
        "room": "마지막 열람대",
        "title": "비밀은 문이 아니라 약속이었다",
        "body": "폐관 종이 울렸다. 사서는 네가 만든 규칙을 입구에 붙였다. 내일 아침, 비밀 서가의 문이 처음으로 모두에게 열린다. 빈 첫 장에는 이름 대신 '다음 독자에게'라는 문장이 적혔다.",
        "icon": "★",
        "retireOnReveal": [
          "22",
          "39",
          "45",
          "46",
          "47",
          "48",
          "49"
        ]
      }
    ],
    "recipes": [
      {
        "target": "02",
        "inputs": [
          "04"
        ],
        "reveal": "06"
      },
      {
        "target": "07",
        "inputs": [
          "08",
          "09"
        ],
        "reveal": "11"
      },
      {
        "target": "13",
        "inputs": [
          "15"
        ],
        "reveal": "17"
      },
      {
        "target": "18",
        "inputs": [
          "17",
          "19"
        ],
        "reveal": "22"
      },
      {
        "target": "24",
        "inputs": [
          "26",
          "25",
          "27"
        ],
        "reveal": "28"
      },
      {
        "target": "29",
        "inputs": [
          "31"
        ],
        "reveal": "33"
      },
      {
        "target": "35",
        "inputs": [
          "37",
          "38",
          "36"
        ],
        "reveal": "39"
      },
      {
        "target": "40",
        "inputs": [
          "22",
          "42"
        ],
        "reveal": "44"
      },
      {
        "target": "46",
        "inputs": [
          "22",
          "39",
          "48"
        ],
        "reveal": "50"
      }
    ],
    "hints": {
      "13": [
        "문양만 같으면 충분하지 않아.",
        "모서리 모양까지 비교하자.",
        "낡은 초록 책."
      ],
      "18": [
        "빈 첫 장에 담긴 의미를 찾아.",
        "앞에서 발견한 첫 장과 옛 이용 규칙을 비교하자.",
        "빈 첫 장, 오래된 이용 규칙."
      ],
      "24": [
        "입구에서 출발해.",
        "앞 카드의 도착지와 다음 카드의 출발지가 같아야 해.",
        "A, B, C 순서."
      ],
      "29": [
        "책과 잎이 모두 있어야 해.",
        "재질도 확인해.",
        "종이 책갈피."
      ],
      "35": [
        "처음 읽기 전부터 생각해.",
        "듣기, 혼자 읽기, 나누기의 순서야.",
        "씨앗, 잎, 꽃."
      ],
      "40": [
        "처음 발견한 약속을 기억하자.",
        "그 약속을 지금도 지키고 싶은 사람이 누구일까?",
        "이름 없는 독자의 약속, 사서의 편지."
      ],
      "46": [
        "처음의 약속과 독자들의 이야기를 떠올려.",
        "모두 읽고 다시 나눌 수 있어야 해.",
        "이름 없는 독자의 약속, 세 사람의 목소리, 규칙 B."
      ],
      "02": [
        "장부에 있는 책과 없는 책을 구별하자.",
        "반납 도장은 오늘인데 장부에 없는 책을 찾아.",
        "달의 책을 골라."
      ],
      "07": [
        "큰 문양은 분야, 작은 문양은 높이야.",
        "표식과 그것을 읽는 안내표를 순서대로 놓자.",
        "책 등 표식, 서가 기호표."
      ]
    },
    "goal": "50",
    "difficulty": 2,
    "minutes": 35,
    "description": "문을 닫기 직전의 도서관. 아무도 빌리지 않았다는 책 한 권에서 모험이 시작된다."
  },
  {
    "format": "sealed-table-scenario",
    "schemaVersion": 3,
    "id": "case-003",
    "revision": 1,
    "title": "307호",
    "artTheme": "noir",
    "start": [
      "01"
    ],
    "cards": [
      {
        "id": "01",
        "kind": "place",
        "room": "호텔 프런트",
        "title": "호텔 프런트",
        "body": "새벽 01:20. 기자 한서진의 실종 신고가 접수되었다. 307호에서 유서가 발견됐지만 호텔은 그런 손님이 없었다고 주장한다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 1
        },
        "opens": [
          "02",
          "03",
          "04",
          "05",
          "07",
          "08",
          "09",
          "10",
          "12"
        ]
      },
      {
        "id": "02",
        "kind": "device",
        "room": "호텔 프런트",
        "title": "등록 기록 대조",
        "body": "동일한 객실을 가리키면서 서로 모순되는 원본 기록 두 장을 대조하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "03",
        "kind": "clue",
        "room": "호텔 프런트",
        "title": "투숙 장부",
        "body": "306호 김민수 20:10 입실. 308호 정유라 20:40 입실. 307호: 공란.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "04",
        "kind": "clue",
        "room": "호텔 프런트",
        "title": "현금 결제 전표",
        "body": "22:05, 307호, 'S. HAN', 1박. 승인자 박기현. 거래번호 612.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "05",
        "kind": "clue",
        "room": "호텔 프런트",
        "title": "객실 점검표",
        "body": "308호 수건 교체 21:00. 306호 미니바 점검 21:30.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "06",
        "kind": "event",
        "room": "호텔 프런트",
        "title": "기록되지 않은 손님",
        "body": "현금 거래 612는 장부에 없다. 단순 누락인지 의도적 삭제인지는 아직 확정할 수 없다.",
        "icon": "✉"
      },
      {
        "id": "07",
        "kind": "device",
        "room": "호텔 프런트",
        "title": "실종자 확인",
        "body": "신고서와 유류품을 대조해 객실의 물건 중 한서진 소유임을 확정할 수 있는 것을 고르라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "08",
        "kind": "clue",
        "room": "호텔 프런트",
        "title": "실종 신고서",
        "body": "한서진, 기자. 취재용 녹음기 일련번호 H-482. 21:55 이후 연락 두절.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "09",
        "kind": "item",
        "room": "호텔 프런트",
        "title": "녹음기",
        "body": "일련번호 H-482. 배터리가 빠져 있다.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 1
        }
      },
      {
        "id": "10",
        "kind": "item",
        "room": "호텔 프런트",
        "title": "카메라 가방",
        "body": "이름표 S. HAN. 소유자 일련번호는 없다.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 2
        }
      },
      {
        "id": "11",
        "kind": "event",
        "room": "호텔 프런트",
        "title": "확실한 소유물",
        "body": "녹음기는 한서진의 물건이다. 그러나 물건이 발견됐다는 사실만으로 그가 이 방에 있었다고 볼 수는 없다.",
        "icon": "✉"
      },
      {
        "id": "12",
        "kind": "place",
        "room": "307호",
        "title": "307호",
        "body": "창문은 봉인돼 있고 문에는 안쪽 걸쇠가 걸려 있었다고 한다. 침대 위에는 유서가 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 2
        },
        "opens": [
          "13",
          "14",
          "15",
          "16",
          "18",
          "19",
          "20",
          "21",
          "23"
        ],
        "needs": [
          "06",
          "11"
        ],
        "retireOnOpen": [
          "01",
          "02",
          "03",
          "04",
          "05",
          "07",
          "08",
          "09",
          "10",
          "11"
        ]
      },
      {
        "id": "13",
        "kind": "device",
        "room": "307호",
        "title": "유서의 출처",
        "body": "문장 내용이 아니라 물리적 인쇄 흔적으로 유서의 출처를 확인하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "14",
        "kind": "clue",
        "room": "307호",
        "title": "유서",
        "body": "'내가 사라져도 찾지 말아 줘.' 출력물 오른쪽 아래에 가는 세로 줄 세 개가 남아 있다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "15",
        "kind": "clue",
        "room": "307호",
        "title": "프런트 출력 시험지",
        "body": "프린터 결함으로 오른쪽 아래에 가는 세로 줄 세 개가 반복된다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "16",
        "kind": "clue",
        "room": "307호",
        "title": "객실 팩스 시험지",
        "body": "왼쪽 가장자리에 검은 가로 얼룩 하나가 남는다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "17",
        "kind": "event",
        "room": "307호",
        "title": "호텔에서 출력된 유서",
        "body": "유서는 프런트 프린터에서 출력된 것으로 판단된다. 작성자 자체는 아직 알 수 없다.",
        "icon": "✉"
      },
      {
        "id": "18",
        "kind": "device",
        "room": "307호",
        "title": "객실 동선",
        "body": "방의 배치와 정비 기록을 대조해 신고 당시 잠금 상태가 외부 출입을 배제하지 못하는 통로를 찾으라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "19",
        "kind": "clue",
        "room": "307호",
        "title": "구형 객실 도면",
        "body": "307호 욕실 벽 뒤는 린넨실로 이어진 점검 구역이다. 나머지 벽은 콘크리트.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 2
        }
      },
      {
        "id": "20",
        "kind": "clue",
        "room": "307호",
        "title": "정비 기록",
        "body": "307호 점검 구역의 폐쇄 공사가 연기되었다. 린넨실과 연결 상태 유지.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "21",
        "kind": "clue",
        "room": "307호",
        "title": "창문 검사표",
        "body": "창문 개폐 장치 제거. 봉인 훼손 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "22",
        "kind": "event",
        "room": "307호",
        "title": "두 번째 동선",
        "body": "정면 문 잠금만으로 밀실을 입증할 수 없다. 객실에서 린넨실로 이어지는 연결 구역이 남아 있다.",
        "icon": "✉"
      },
      {
        "id": "23",
        "kind": "place",
        "room": "보안실",
        "title": "보안실",
        "body": "보안 책임자 박기현은 22시 이후 아무도 해당 층에 들어가지 않았다고 진술한다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 3
        },
        "opens": [
          "24",
          "25",
          "26",
          "27",
          "29",
          "30",
          "31",
          "32",
          "34"
        ],
        "needs": [
          "17",
          "22"
        ],
        "retireOnOpen": [
          "12",
          "13",
          "14",
          "15",
          "16",
          "17",
          "18",
          "19",
          "20",
          "21"
        ]
      },
      {
        "id": "24",
        "kind": "device",
        "room": "보안실",
        "title": "기록 시간 보정",
        "body": "카메라 시간이 실제 시간보다 12분 빠르다. 실제 시각 순서대로 세 기록을 배열하라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "25",
        "kind": "clue",
        "room": "보안실",
        "title": "카메라 화면 기록",
        "body": "22:17. 린넨실 복도에 회색 코트 인물. 카메라 시계는 실제보다 12분 빠름.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "26",
        "kind": "clue",
        "room": "보안실",
        "title": "출입 기록",
        "body": "22:09. 린넨실 출입증 M-04 사용. 서버 실제 시간.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "27",
        "kind": "clue",
        "room": "보안실",
        "title": "전화 기록",
        "body": "22:07. 프런트에서 보안실로 통화. 통신사 실제 시간.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "28",
        "kind": "event",
        "room": "보안실",
        "title": "보정된 4분",
        "body": "회색 코트 인물은 실제 22:05에 등장했다. 통화는 22:07, 출입증 사용은 22:09. 박기현의 진술과 어긋난다.",
        "icon": "✉"
      },
      {
        "id": "29",
        "kind": "device",
        "room": "보안실",
        "title": "출입증 사용자",
        "body": "카드 번호가 아니라 사용 시각에 실제로 그 카드를 맡고 있었던 사람을 특정하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "30",
        "kind": "clue",
        "room": "보안실",
        "title": "출입증 배정표",
        "body": "M-04는 야간 지배인 최도현 명의. 보안 책임자 카드는 S-01.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "31",
        "kind": "clue",
        "room": "보안실",
        "title": "인수인계 기록",
        "body": "21:50 최도현 → 박기현에게 M-04 임시 인계. 반환 23:00. 양쪽 서명.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "32",
        "kind": "clue",
        "room": "보안실",
        "title": "출입증 사용 원본",
        "body": "M-04, 22:09, 린넨실. 생체 확인 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "33",
        "kind": "event",
        "room": "보안실",
        "title": "명의와 소지자는 다르다",
        "body": "22:09에는 박기현이 M-04를 맡고 있었다. 출입증 기록만으로 사용자의 얼굴을 확정할 수는 없지만 최도현 명의라는 이유로 그를 범인으로 볼 수 없다.",
        "icon": "✉"
      },
      {
        "id": "34",
        "kind": "place",
        "room": "직원 휴게실",
        "title": "직원 휴게실",
        "body": "야간 직원의 사물함에서 익명의 제보와 두 개의 객실 번호표가 발견됐다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 4
        },
        "opens": [
          "35",
          "36",
          "37",
          "38",
          "40",
          "41",
          "42",
          "43",
          "45"
        ],
        "needs": [
          "28",
          "33"
        ],
        "retireOnOpen": [
          "23",
          "24",
          "25",
          "26",
          "27",
          "28",
          "29",
          "30",
          "31",
          "32"
        ]
      },
      {
        "id": "35",
        "kind": "device",
        "room": "직원 휴게실",
        "title": "취재 목적 복원",
        "body": "한서진이 마지막으로 추적하던 거래를 확인하라. 이전에 발견한 장부 모순과 일치하는 문서를 선택해.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "36",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "기사 초고",
        "body": "호텔의 비공식 현금 거래를 추적 중이다. 퇴직 직원의 실종 신고에 적힌 이름이 거래 장부에서 삭제됐다. 핵심 추적 번호 612.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "37",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "개인 메모",
        "body": "다음 휴가에는 바닷가로. 호텔 예약 취소 예정.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "38",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "시설 보고서",
        "body": "린넨실 습도 문제. 소모품 발주번호 621.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "39",
        "kind": "event",
        "room": "직원 휴게실",
        "title": "기자의 취재",
        "body": "한서진은 실종 신고와 호텔의 비공식 현금 거래를 연결해 추적했다. 612는 기자가 미끼로 남긴 거래였다. 누군가 그 기록도 지웠다.",
        "icon": "✉"
      },
      {
        "id": "40",
        "kind": "device",
        "room": "직원 휴게실",
        "title": "사라진 통화",
        "body": "발신기록과 녹취 조각을 대조해 기자의 마지막 연락 상대를 확인하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "41",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "전화 발신 목록",
        "body": "21:55 내선 17. 22:01 내선 12. 마지막 연결 성공은 21:55.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "42",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "내선 전화표",
        "body": "12 프런트, 17 야간 지배인실, 19 보안실.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "43",
        "kind": "clue",
        "room": "직원 휴게실",
        "title": "교환기 메모",
        "body": "22:01 내선 12 연결 실패. 21:55 통화 36초.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "44",
        "kind": "event",
        "room": "직원 휴게실",
        "title": "마지막 연락 상대",
        "body": "한서진은 최도현의 내선으로 마지막 통화를 했다. 이후 프런트 연결은 실패했다.",
        "icon": "✉"
      },
      {
        "id": "45",
        "kind": "place",
        "room": "야간 지배인실",
        "title": "야간 지배인실",
        "body": "최도현은 기자를 본 적 없다고 했다. 책상 서랍에는 비상 연락망과 보관 서류가 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 4
        },
        "opens": [
          "46",
          "47",
          "48",
          "49",
          "51",
          "52",
          "53",
          "54",
          "56"
        ],
        "needs": [
          "39",
          "44"
        ],
        "retireOnOpen": [
          "06",
          "34",
          "35",
          "36",
          "37",
          "38",
          "40",
          "41",
          "42",
          "43"
        ]
      },
      {
        "id": "46",
        "kind": "device",
        "room": "야간 지배인실",
        "title": "진술의 모순",
        "body": "최도현의 진술과 서로 독립된 증거를 대조해 그가 기자와 실제로 접촉했음을 확인하라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "47",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "최도현의 진술",
        "body": "'한서진과는 통화도, 만남도 없었다. 오늘 처음 이름을 들었다.'",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "48",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "통화 녹취 사본",
        "body": "21:55. 남성: '서진 씨, 오늘 612번 기록을 직접 드리겠습니다.' 서명된 내선 녹취.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "49",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "직원 소문",
        "body": "지배인이 누구와 말다툼했다는 이야기를 들었다. 시각과 이름은 모른다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "50",
        "kind": "event",
        "room": "야간 지배인실",
        "title": "거짓말한 제보자",
        "body": "최도현은 기자와 접촉한 사실을 숨겼다. 그러나 녹취 내용은 그가 거래 기록을 넘기려던 제보자였다는 점을 시사한다.",
        "icon": "✉"
      },
      {
        "id": "51",
        "kind": "device",
        "room": "야간 지배인실",
        "title": "긴급 보관 위치",
        "body": "기자가 미리 남긴 위치 표식을 해석하라. 출입 기록이 삭제돼도 남는 독립된 기록이 기준이다.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "52",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "수하물 보관 전표",
        "body": "접수 21:40. 보관함 번호는 '거래번호 역순'. 접수 번호 307은 객실 번호와 무관하다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "53",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "보관실 목록",
        "body": "216: 작은 서류 가방. 621: 빈 봉투. 612: 빈 서류철.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "54",
        "kind": "clue",
        "room": "야간 지배인실",
        "title": "객실 열쇠 목록",
        "body": "307호 키는 정비용. 수하물 보관함과 번호 체계가 다르다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "55",
        "kind": "event",
        "room": "야간 지배인실",
        "title": "216번 서류 가방",
        "body": "거래 612의 역순은 216이다. 서류 가방 속에는 원본 거래 장부와 신고가 접수된 뒤 삭제된 이름들의 목록, 봉인 음성 기록이 있다.",
        "icon": "✉"
      },
      {
        "id": "56",
        "kind": "place",
        "room": "최종 조사실",
        "title": "최종 조사실",
        "body": "봉인 음성을 재생할 수 있다. 지금까지의 증거를 한 번 더 검토해야 한다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 5
        },
        "opens": [
          "57",
          "58",
          "59",
          "60"
        ],
        "needs": [
          "50",
          "55"
        ],
        "retireOnOpen": [
          "39",
          "44",
          "45",
          "46",
          "47",
          "48",
          "49",
          "50",
          "51",
          "52",
          "53",
          "54",
          "55"
        ]
      },
      {
        "id": "57",
        "kind": "device",
        "room": "최종 조사실",
        "title": "사건의 재구성",
        "body": "밀실이 가능했던 동선, 출입증의 실제 소지, 취재를 끝내려는 의도가 드러나는 기록을 연결하라.",
        "icon": "▣",
        "slots": 4
      },
      {
        "id": "58",
        "kind": "clue",
        "room": "최종 조사실",
        "title": "봉인 음성 원본",
        "body": "22:05. 한서진: '기현 씨, 장부를 되돌려 놓으세요.' 박기현: '기록을 내놔. 아무도 이 방에 온 걸 몰라.' 이후 최도현의 목소리: '서진 씨, 연결 구역으로 나오세요.'",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "59",
        "kind": "clue",
        "room": "최종 조사실",
        "title": "수사 메모",
        "body": "최도현 명의 카드가 사용됐으니 지배인이 기자를 살해했다고 가정. 사망을 입증하는 자료는 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "60",
        "kind": "clue",
        "room": "최종 조사실",
        "title": "구조 요청 기록",
        "body": "00:48, 외부 병원 이송 요청. 신원 비공개, 의식 있음. 요청자 최도현.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "61",
        "kind": "goal",
        "room": "최종 조사실",
        "title": "307호에는 죽은 사람이 없었다",
        "body": "유서는 기자를 사라진 사람으로 만들려던 연출이었다. 박기현은 거래를 은폐하려 했고 최도현은 기자를 빼돌린 뒤 보호를 위해 연락 사실을 숨겼다. 기자는 살아 있었다. 원본 장부의 마지막 장에는 다른 실종자들의 이름이 적혀 있다. 호텔은 그들을 손님이 아니었다고 주장해 왔다. 한서진의 이름도 그 목록에 추가될 뻔했다. 이제 이 사건은 실종 신고 한 건으로 끝나지 않는다.",
        "icon": "★",
        "retireOnReveal": [
          "22",
          "33",
          "56",
          "57",
          "58",
          "59",
          "60"
        ]
      }
    ],
    "recipes": [
      {
        "target": "02",
        "inputs": [
          "03",
          "04"
        ],
        "reveal": "06"
      },
      {
        "target": "07",
        "inputs": [
          "08",
          "09"
        ],
        "reveal": "11"
      },
      {
        "target": "13",
        "inputs": [
          "14",
          "15"
        ],
        "reveal": "17"
      },
      {
        "target": "18",
        "inputs": [
          "19",
          "20"
        ],
        "reveal": "22"
      },
      {
        "target": "24",
        "inputs": [
          "25",
          "27",
          "26"
        ],
        "reveal": "28"
      },
      {
        "target": "29",
        "inputs": [
          "32",
          "31"
        ],
        "reveal": "33"
      },
      {
        "target": "35",
        "inputs": [
          "06",
          "36"
        ],
        "reveal": "39"
      },
      {
        "target": "40",
        "inputs": [
          "41",
          "42"
        ],
        "reveal": "44"
      },
      {
        "target": "46",
        "inputs": [
          "44",
          "47",
          "48"
        ],
        "reveal": "50"
      },
      {
        "target": "51",
        "inputs": [
          "39",
          "52",
          "53"
        ],
        "reveal": "55"
      },
      {
        "target": "57",
        "inputs": [
          "22",
          "33",
          "58",
          "60"
        ],
        "reveal": "61"
      }
    ],
    "hints": {
      "13": [
        "글의 내용은 누구나 쓸 수 있다.",
        "출력 장비에 남는 고유한 결함을 대조해.",
        "유서, 프런트 출력 시험지."
      ],
      "18": [
        "창문만 조사하면 놓치는 것이 있다.",
        "도면의 통로가 실제로 아직 존재하는지 확인해.",
        "구형 객실 도면, 정비 기록."
      ],
      "24": [
        "카메라 시간부터 보정해.",
        "22:17에서 12분을 빼면 22:05야.",
        "카메라 화면, 전화 기록, 출입 기록."
      ],
      "29": [
        "등록 명의와 실제 소지자를 구별해.",
        "22:09에 누가 맡고 있었는지 인수인계 기록을 봐.",
        "출입증 사용 원본, 인수인계 기록."
      ],
      "35": [
        "초기에 확인한 거래번호를 기억해.",
        "612와 621은 다른 번호다.",
        "기록되지 않은 손님, 기사 초고."
      ],
      "40": [
        "마지막 발신과 마지막 연결은 다르다.",
        "21:55에 연결된 내선의 위치를 찾아.",
        "전화 발신 목록, 내선 전화표."
      ],
      "46": [
        "소문은 독립적인 확증이 아니다.",
        "이전 통화 기록과 진술, 실제 녹취를 연결해.",
        "마지막 연락 상대, 최도현의 진술, 통화 녹취 사본."
      ],
      "51": [
        "보관함 번호와 객실 번호를 혼동하지 마.",
        "거래번호 612의 자리 순서를 뒤집어.",
        "기자의 취재, 수하물 보관 전표, 보관실 목록."
      ],
      "57": [
        "사망은 증명된 적이 없다.",
        "밀실 동선, 출입증 소지, 원본 음성, 구조 기록을 구분해.",
        "두 번째 동선, 명의와 소지자는 다르다, 봉인 음성 원본, 구조 요청 기록."
      ],
      "02": [
        "같은 방의 기록부터 비교해.",
        "한 기록에는 307호가 없고 다른 기록에는 결제가 있어.",
        "투숙 장부, 현금 결제 전표."
      ],
      "07": [
        "이름표는 옮길 수 있다.",
        "고유 번호가 일치하는 증거가 필요하다.",
        "실종 신고서, 녹음기."
      ]
    },
    "goal": "61",
    "difficulty": 3,
    "minutes": 45,
    "description": "투숙 기록에 존재하지 않는 손님. 폐쇄된 객실에서 발견된 유서와 사라진 기자."
  },
  {
    "format": "sealed-table-scenario",
    "schemaVersion": 3,
    "id": "case-004",
    "revision": 1,
    "title": "자정의 유언장",
    "artTheme": "noir",
    "start": [
      "01"
    ],
    "cards": [
      {
        "id": "01",
        "kind": "place",
        "room": "저택 홀",
        "title": "저택 홀",
        "body": "재단 설립자 윤태석이 서재에서 사망했다. 00:00에 유언장이 낭독되었다는 증언이 있지만 의사는 그보다 앞선 사망을 의심한다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 6
        },
        "opens": [
          "02",
          "03",
          "04",
          "05",
          "07",
          "08",
          "09",
          "10",
          "12"
        ]
      },
      {
        "id": "02",
        "kind": "device",
        "room": "저택 홀",
        "title": "유언장 두 장",
        "body": "같은 서명이라도 작성일과 효력 조건이 다른 문서를 구별하라. 서로 충돌하는 두 원본을 대조해.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "03",
        "kind": "clue",
        "room": "저택 홀",
        "title": "11월 2일 유언장",
        "body": "재산 대부분을 세 자녀에게 균등 분배한다. 서명 및 증인 두 명.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "04",
        "kind": "clue",
        "room": "저택 홀",
        "title": "11월 30일 유언장",
        "body": "재산을 피해자 보상 신탁에 편입한다. 기존 유언을 철회. 서명 및 증인 두 명.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "05",
        "kind": "clue",
        "room": "저택 홀",
        "title": "초안",
        "body": "재단에 일부 기부한다. 서명·증인 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "06",
        "kind": "event",
        "room": "저택 홀",
        "title": "상속의 충돌",
        "body": "두 문서는 내용이 충돌하지만 둘 다 겉보기에는 완성된 원본이다. 어느 것이 유효한지 작성 시각과 보관 경위를 밝혀야 한다.",
        "icon": "✉"
      },
      {
        "id": "07",
        "kind": "device",
        "room": "저택 홀",
        "title": "상속인 명단",
        "body": "상속인이 아닌데 새 문서의 효력에 가장 직접적인 이해관계를 갖는 기록을 찾아라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "08",
        "kind": "clue",
        "room": "저택 홀",
        "title": "가족 관계표",
        "body": "장남 윤재호, 차녀 윤서희, 막내 윤민석. 세 사람은 옛 유언의 상속인.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "09",
        "kind": "clue",
        "room": "저택 홀",
        "title": "보상 신탁 설립서",
        "body": "수익자: 1998년 공장 사고 피해자 및 유족. 관리인 변호사 이도윤. 가족 배분 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "10",
        "kind": "clue",
        "room": "저택 홀",
        "title": "방문객 명단",
        "body": "가족 세 명, 변호사 이도윤, 가정부 오정임, 주치의.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "11",
        "kind": "event",
        "room": "저택 홀",
        "title": "새 문서의 수익자",
        "body": "새 유언장이 효력을 얻으면 가족 대신 사고 피해자들이 재산을 받는다. 변호사는 관리인일 뿐 수익자가 아니다.",
        "icon": "✉"
      },
      {
        "id": "12",
        "kind": "place",
        "room": "서재",
        "title": "서재",
        "body": "책상 위에는 멈춘 탁상시계, 검게 식은 차, 접힌 진료 기록이 남아 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 7
        },
        "opens": [
          "13",
          "14",
          "15",
          "16",
          "17",
          "19",
          "20",
          "21",
          "22",
          "24"
        ],
        "needs": [
          "06",
          "11"
        ],
        "retireOnOpen": [
          "01",
          "02",
          "03",
          "04",
          "05",
          "06",
          "07",
          "08",
          "09",
          "10",
          "11"
        ]
      },
      {
        "id": "13",
        "kind": "device",
        "room": "서재",
        "title": "시계의 신뢰도",
        "body": "시계가 멈춘 시각을 사망 시각으로 사용할 수 없는 근거를 두 장의 물증으로 입증하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "14",
        "kind": "item",
        "room": "서재",
        "title": "탁상시계",
        "body": "디지털 표시 00:00. 전원 케이블이 빠져 있다. 내부 배터리 없음.",
        "icon": "◆",
        "art": {
          "group": "items",
          "index": 3
        }
      },
      {
        "id": "15",
        "kind": "clue",
        "room": "서재",
        "title": "전력 기록",
        "body": "23:31 정전, 23:44 복구. 탁상시계는 전원 연결 전까지 동작하지 않는다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "16",
        "kind": "clue",
        "room": "서재",
        "title": "창문 검사",
        "body": "창문은 안쪽에서 잠겨 있다. 빗물이 창턱에 묻어 있다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "17",
        "kind": "clue",
        "room": "서재",
        "title": "기기 설명서",
        "body": "전원 재연결 시 표시가 00:00으로 초기화되는 모형.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "18",
        "kind": "event",
        "room": "서재",
        "title": "자정의 함정",
        "body": "이 시계의 00:00은 실제 시각을 증명하지 못한다. 누군가 전원을 재연결했다가 분리했을 가능성이 있다.",
        "icon": "✉"
      },
      {
        "id": "19",
        "kind": "device",
        "room": "서재",
        "title": "독립된 사망 시각",
        "body": "의학적 추정과 독립된 시간 기록으로 고인의 마지막 생존과 최초 사망 확인 사이를 좁혀라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "20",
        "kind": "clue",
        "room": "서재",
        "title": "주치의 기록",
        "body": "23:18 통화 중 태석이 직접 증상을 말했다. 23:49 확인 시 사망 상태. 정확한 시각 단정 불가.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "21",
        "kind": "clue",
        "room": "서재",
        "title": "의료 모니터 로그",
        "body": "23:36 마지막 정상 신호, 23:38 신호 소실. 서버 배터리 유지.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "22",
        "kind": "clue",
        "room": "서재",
        "title": "홀 시계 사진",
        "body": "00:00에 촬영됐다고 적힌 사진. 촬영 원본 메타데이터 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "23",
        "kind": "event",
        "room": "서재",
        "title": "사망 가능 시간대",
        "body": "23:36 이후 23:49 이전이 핵심 구간이다. 자정에 본인의 새 발언이나 서명이 있었다는 주장은 사실일 수 없다.",
        "icon": "✉"
      },
      {
        "id": "24",
        "kind": "place",
        "room": "응접실",
        "title": "응접실",
        "body": "세 자녀가 한 명씩 증언한다. 누구의 말도 온전히 믿을 수 없다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 6
        },
        "opens": [
          "25",
          "26",
          "27",
          "28",
          "29",
          "31",
          "32",
          "33",
          "34",
          "36"
        ],
        "needs": [
          "18",
          "23"
        ],
        "retireOnOpen": [
          "12",
          "13",
          "14",
          "15",
          "16",
          "17",
          "18",
          "19",
          "20",
          "21",
          "22"
        ]
      },
      {
        "id": "25",
        "kind": "device",
        "room": "응접실",
        "title": "정전 중 증언",
        "body": "정전이 실제로 일어난 시각에 실행 불가능했던 행동을 주장한 증언을 골라 전력 자료와 대조하라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "26",
        "kind": "clue",
        "room": "응접실",
        "title": "윤재호의 진술",
        "body": "23:37 서재 복도 전기 벽시계를 봤다. 정상 표시였다. 그때 아버지의 목소리를 들었다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "27",
        "kind": "clue",
        "room": "응접실",
        "title": "윤서희의 진술",
        "body": "23:40 홀에서 촛불을 켰다. 서재에는 가지 않았다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "28",
        "kind": "clue",
        "room": "응접실",
        "title": "윤민석의 진술",
        "body": "23:42 정전 중 휴대전화로 변호사에게 메시지를 보냈다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "29",
        "kind": "clue",
        "room": "응접실",
        "title": "정전 설비 확인",
        "body": "23:31~23:44 해당 복도 벽시계는 전원 공급 없음. 표시창 꺼짐, 예비 전원 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "30",
        "kind": "event",
        "room": "응접실",
        "title": "장남의 거짓 시간",
        "body": "재호가 제시한 벽시계 확인 방법은 불가능했다. 그렇다고 곧바로 살인 여부까지 확정할 수는 없다.",
        "icon": "✉"
      },
      {
        "id": "31",
        "kind": "device",
        "room": "응접실",
        "title": "실제 접촉 기록",
        "body": "세 사람의 행적 중 독립적으로 확인되는 접촉을 가려내라. 서명된 접수와 전송 기록을 대조해.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "32",
        "kind": "clue",
        "room": "응접실",
        "title": "통신사 메시지 원본",
        "body": "23:42 윤민석 → 이도윤: '정전입니다. 낭독은 예정대로인가요?'",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "33",
        "kind": "clue",
        "room": "응접실",
        "title": "변호사 수신 기록",
        "body": "23:42:11 메시지 수신. 23:43 답장. 서버 서명 일치.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "34",
        "kind": "clue",
        "room": "응접실",
        "title": "가족 메모",
        "body": "민석은 거짓말을 자주 한다. 날짜나 구체적 행동 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "35",
        "kind": "event",
        "room": "응접실",
        "title": "확인된 연락",
        "body": "민석의 메시지 전송은 확인됐다. 그가 23:42 어디 있었는지는 이 자료만으로 확정할 수 없다.",
        "icon": "✉"
      },
      {
        "id": "36",
        "kind": "place",
        "room": "문서 보관실",
        "title": "문서 보관실",
        "body": "변호사가 제출한 봉인 사본과 저택의 출력 기록이 남아 있다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 8
        },
        "opens": [
          "37",
          "38",
          "39",
          "40",
          "42",
          "43",
          "44",
          "45",
          "47"
        ],
        "needs": [
          "30",
          "35"
        ],
        "retireOnOpen": [
          "24",
          "25",
          "26",
          "27",
          "28",
          "29",
          "30",
          "31",
          "32",
          "33",
          "34",
          "35"
        ]
      },
      {
        "id": "37",
        "kind": "device",
        "room": "문서 보관실",
        "title": "서명과 출력",
        "body": "새 유언장 작성이 자정에 이뤄졌다는 주장을 반박할 독립된 자료를 찾아라.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "38",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "공증 접수 영수증",
        "body": "11월 30일 18:12. 유언장 사본 해시 K-47. 증인 서명 확인.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "39",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "새 유언장 대조표",
        "body": "원본과 접수 사본의 문서 해시 K-47 일치. 변경 흔적 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "40",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "저택 출력 기록",
        "body": "23:58 유언장 표지 1장만 출력. 본문은 출력되지 않음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "41",
        "kind": "event",
        "room": "문서 보관실",
        "title": "먼저 작성된 유언",
        "body": "새 유언장은 18:12 이전에 이미 작성·접수되었다. 자정에 새로 서명됐다는 주장은 문서 원본의 존재를 설명하지 못한다.",
        "icon": "✉"
      },
      {
        "id": "42",
        "kind": "device",
        "room": "문서 보관실",
        "title": "낭독자의 정체",
        "body": "자정에 들린 발언이 그 순간의 실제 발언인지 검증하라. 대사와 사전 녹음의 고유한 흔적을 대조해.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "43",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "홀 낭독 증언",
        "body": "00:00 스피커에서 태석 목소리. '나의 마지막 뜻이다.' 뒤에 기침 두 번, 의자 긁힘 한 번.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "44",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "녹음 파일 대조",
        "body": "19:05 리허설 파일. 같은 문장, 같은 간격의 기침 두 번과 의자 긁힘. 파형 일치.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "45",
        "kind": "clue",
        "room": "문서 보관실",
        "title": "행사 일정",
        "body": "00:00 유언 발표 예정. 실제 생방송 여부 기재 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "46",
        "kind": "event",
        "room": "문서 보관실",
        "title": "죽은 사람의 목소리",
        "body": "자정의 목소리는 19:05 녹음의 재생이었다. 사망 뒤에도 목소리가 들린 이유가 밝혀졌다. 누가 재생했는지는 아직 알 수 없다.",
        "icon": "✉"
      },
      {
        "id": "47",
        "kind": "place",
        "room": "옛 기록 창고",
        "title": "옛 기록 창고",
        "body": "가정부 오정임이 열쇠를 건넨다. 먼지 쌓인 공장 사고 자료가 나왔다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 8
        },
        "opens": [
          "48",
          "49",
          "50",
          "51",
          "52",
          "54",
          "55",
          "56",
          "57",
          "59"
        ],
        "needs": [
          "41",
          "46"
        ],
        "retireOnOpen": [
          "23",
          "36",
          "37",
          "38",
          "39",
          "40",
          "42",
          "43",
          "44",
          "45"
        ]
      },
      {
        "id": "48",
        "kind": "device",
        "room": "옛 기록 창고",
        "title": "사고의 책임",
        "body": "공식 보고와 원본 지시의 차이를 찾아라. 당시 사고가 단순한 기계 결함이었다는 설명을 검증해.",
        "icon": "▣",
        "slots": 2
      },
      {
        "id": "49",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "1998년 공식 사고 보고",
        "body": "노후 장비의 예기치 못한 정지. 경영진 안전 책임 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "50",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "생산 지시서 원본",
        "body": "윤태석 결재. 안전 점검 중단 및 생산량 우선. 현장 책임자의 반대 서명.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "51",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "장비 구매 내역",
        "body": "신규 안전 설비 견적 접수. 구매는 보류.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "52",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "당시 신문 기사",
        "body": "공장 사고 발생. 공식 원인 조사 중.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "53",
        "kind": "event",
        "room": "옛 기록 창고",
        "title": "숨겨진 책임",
        "body": "태석의 지시가 사고 위험을 높였고 공식 보고는 경영진 책임을 숨겼다. 새 유언의 보상 신탁은 그 책임에 대한 뒤늦은 대응이었다.",
        "icon": "✉"
      },
      {
        "id": "54",
        "kind": "device",
        "room": "옛 기록 창고",
        "title": "오정임의 서류",
        "body": "가정부의 진술과 독립적인 신원 자료를 연결해 그녀가 왜 이 사건을 지켜봤는지 확인하라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "55",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "오정임의 진술",
        "body": "'그날 이후 우리 가족은 다시 돌아오지 못했습니다. 이 집에 들어온 건 보상 약속을 확인하려고였어요.'",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "56",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "피해자 명부",
        "body": "오정임의 배우자 고 박준석. 보상 미지급. 신원 확인 번호 98-17.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "57",
        "kind": "clue",
        "room": "옛 기록 창고",
        "title": "고용계약서",
        "body": "오정임, 저택 근무 2001년 시작. 이전 주소 및 가족 항목 일치.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "58",
        "kind": "event",
        "room": "옛 기록 창고",
        "title": "오래 기다린 목격자",
        "body": "오정임은 사고 유족이었다. 고인을 오랫동안 지켜봤으며 보상 신탁의 수익자 중 한 명이다. 이해관계는 있지만 그것만으로 범행을 증명하지 못한다.",
        "icon": "✉"
      },
      {
        "id": "59",
        "kind": "place",
        "room": "개인 금고",
        "title": "개인 금고",
        "body": "금고에서 가족의 비밀과 서재의 응급 기록이 발견됐다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 7
        },
        "opens": [
          "60",
          "61",
          "62",
          "63",
          "64",
          "66",
          "67",
          "68",
          "69",
          "70",
          "72"
        ],
        "needs": [
          "53",
          "58"
        ],
        "retireOnOpen": [
          "47",
          "48",
          "49",
          "50",
          "51",
          "52",
          "53",
          "54",
          "55",
          "56",
          "57",
          "58"
        ]
      },
      {
        "id": "60",
        "kind": "device",
        "room": "개인 금고",
        "title": "사건의 직접 원인",
        "body": "추측이 아닌 의료 자료를 대조해 사망 원인에 관한 기존 가정을 재검토하라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "61",
        "kind": "clue",
        "room": "개인 금고",
        "title": "부검 예비 소견",
        "body": "심장 질환 악화에 따른 급성 심정지 소견. 현재 검사에서 독성물질이나 외상 근거 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "62",
        "kind": "clue",
        "room": "개인 금고",
        "title": "기존 진료 자료",
        "body": "최근 수차례 심장 질환 악화. 주치의가 응급 증상 발생 시 즉시 신고하도록 권고.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "63",
        "kind": "clue",
        "room": "개인 금고",
        "title": "차 성분 검사",
        "body": "일반 홍차 성분. 검사 범위 내 독성물질 검출되지 않음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "64",
        "kind": "clue",
        "room": "개인 금고",
        "title": "가족의 추측",
        "body": "누군가 차에 무엇을 넣었을 것이라고 주장. 관찰 사실 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "65",
        "kind": "event",
        "room": "개인 금고",
        "title": "살인이라는 가정의 붕괴",
        "body": "현재 자료상 직접적인 독살이나 외상의 증거는 없다. 급성 질환이 가장 타당하다. 다만 응급 조치 지연 여부는 별도의 문제다.",
        "icon": "✉"
      },
      {
        "id": "66",
        "kind": "device",
        "room": "개인 금고",
        "title": "지연된 신고",
        "body": "최초 경보와 응급 통화 기록, 가족이 숨긴 행동을 대조해 누가 도움을 늦췄는지 확인하라.",
        "icon": "▣",
        "slots": 3
      },
      {
        "id": "67",
        "kind": "clue",
        "room": "개인 금고",
        "title": "비상 호출 로그",
        "body": "23:38 서재 응급 호출. 23:39 홀 단말에서 재호 계정으로 확인 처리. 외부 신고 전송 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "68",
        "kind": "clue",
        "room": "개인 금고",
        "title": "응급 통화 원본",
        "body": "23:47 오정임이 외부 응급센터에 신고. 이전 외부 신고 기록 없음.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "69",
        "kind": "clue",
        "room": "개인 금고",
        "title": "재호의 메시지",
        "body": "23:40 서희에게 '아버지가 쓰러졌어. 발표 전에는 사람 부르지 마. 문서부터 확인해야 해.'",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "70",
        "kind": "clue",
        "room": "개인 금고",
        "title": "재호의 추가 진술",
        "body": "자신은 자정까지 아버지의 상태를 전혀 몰랐다고 주장.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "71",
        "kind": "event",
        "room": "개인 금고",
        "title": "살릴 수 있었던 시간",
        "body": "재호는 쓰러진 아버지의 경보를 확인하고도 문서를 먼저 확인하려 했다. 8분 뒤 오정임이 신고했다. 지연과 사망의 인과관계는 의료·법적 판단이 필요하지만 그 선택은 명확히 기록돼 있다.",
        "icon": "✉"
      },
      {
        "id": "72",
        "kind": "place",
        "room": "최종 심리",
        "title": "최종 심리",
        "body": "유언의 효력과 사망 사건에 관한 결론을 별개로 제출해야 한다.",
        "icon": "⌂",
        "art": {
          "group": "places",
          "index": 5
        },
        "opens": [
          "73",
          "74",
          "75",
          "76"
        ],
        "needs": [
          "65",
          "71"
        ],
        "retireOnOpen": [
          "59",
          "60",
          "61",
          "62",
          "63",
          "64",
          "66",
          "67",
          "68",
          "69",
          "70"
        ]
      },
      {
        "id": "73",
        "kind": "device",
        "room": "최종 심리",
        "title": "최종 판단",
        "body": "유효한 문서의 작성 시점, 자정의 목소리의 정체, 사망 원인 및 신고 지연을 각각 입증하는 네 가지 결론을 연결해라.",
        "icon": "▣",
        "slots": 4
      },
      {
        "id": "74",
        "kind": "clue",
        "room": "최종 심리",
        "title": "성급한 결론 A",
        "body": "새 유언장은 사후 위조이며 오정임이 독살했다고 단정한다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "75",
        "kind": "clue",
        "room": "최종 심리",
        "title": "성급한 결론 B",
        "body": "자정에 목소리가 들렸으니 태석은 자정까지 살아 있었다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "76",
        "kind": "clue",
        "room": "최종 심리",
        "title": "성급한 결론 C",
        "body": "질병으로 사망했다면 신고를 지연한 행동은 조사할 필요가 없다.",
        "icon": "✉",
        "art": {
          "group": "documents",
          "index": 1
        }
      },
      {
        "id": "77",
        "kind": "goal",
        "room": "최종 심리",
        "title": "상속받지 못한 것은 재산만이 아니었다",
        "body": "새 유언장은 살아 있을 때 작성된 원본이었다. 자정의 낭독은 미리 녹음된 목소리였다. 재호는 재산을 잃을까 두려워 구조를 늦췄고, 그 선택의 책임은 별도 조사로 넘어간다. 사고 피해자들은 오랫동안 빼앗겼던 보상 절차를 시작한다. 오정임은 빈 의자를 바라보며 말한다. '이 집에서 가장 비싼 것은 늘 시간이었어요. 우리는 그걸 가장 많이 빼앗겼죠.'",
        "icon": "★",
        "retireOnReveal": [
          "41",
          "46",
          "65",
          "71",
          "72",
          "73",
          "74",
          "75",
          "76"
        ]
      }
    ],
    "recipes": [
      {
        "target": "02",
        "inputs": [
          "03",
          "04"
        ],
        "reveal": "06"
      },
      {
        "target": "07",
        "inputs": [
          "04",
          "09"
        ],
        "reveal": "11"
      },
      {
        "target": "13",
        "inputs": [
          "14",
          "17"
        ],
        "reveal": "18"
      },
      {
        "target": "19",
        "inputs": [
          "20",
          "21"
        ],
        "reveal": "23"
      },
      {
        "target": "25",
        "inputs": [
          "26",
          "29"
        ],
        "reveal": "30"
      },
      {
        "target": "31",
        "inputs": [
          "32",
          "33"
        ],
        "reveal": "35"
      },
      {
        "target": "37",
        "inputs": [
          "38",
          "39"
        ],
        "reveal": "41"
      },
      {
        "target": "42",
        "inputs": [
          "23",
          "43",
          "44"
        ],
        "reveal": "46"
      },
      {
        "target": "48",
        "inputs": [
          "49",
          "50"
        ],
        "reveal": "53"
      },
      {
        "target": "54",
        "inputs": [
          "55",
          "56",
          "57"
        ],
        "reveal": "58"
      },
      {
        "target": "60",
        "inputs": [
          "61",
          "62",
          "63"
        ],
        "reveal": "65"
      },
      {
        "target": "66",
        "inputs": [
          "67",
          "69",
          "68"
        ],
        "reveal": "71"
      },
      {
        "target": "73",
        "inputs": [
          "41",
          "46",
          "65",
          "71"
        ],
        "reveal": "77"
      }
    ],
    "hints": {
      "13": [
        "바늘이 가리키는 숫자는 곧 시간이 아니다.",
        "전원과 초기화 기능을 확인해.",
        "탁상시계, 기기 설명서."
      ],
      "19": [
        "시계 대신 독립적으로 기록된 자료를 써.",
        "마지막 정상 신호와 의사의 최초 사망 확인을 비교해.",
        "주치의 기록, 의료 모니터 로그."
      ],
      "25": [
        "촛불이나 휴대전화는 정전 중 사용 가능하다.",
        "벽시계에 예비 전원이 있었는지 봐.",
        "윤재호의 진술, 정전 설비 확인."
      ],
      "31": [
        "평판이 아니라 독립 기록을 사용해.",
        "발신과 수신의 시각이 맞는지 보자.",
        "통신사 메시지 원본, 변호사 수신 기록."
      ],
      "37": [
        "날짜보다 확실한 접수 기록을 찾아.",
        "공증 사본과 원본이 같은 문서인지 확인해.",
        "공증 접수 영수증, 새 유언장 대조표."
      ],
      "42": [
        "사망 시간과 낭독 시각을 비교해.",
        "녹음과 증언의 고유한 소리 순서를 대조해.",
        "사망 가능 시간대, 홀 낭독 증언, 녹음 파일 대조."
      ],
      "48": [
        "사고 보고와 그 전의 지시를 구별해.",
        "공식 설명과 결재 원본이 서로 충돌한다.",
        "1998년 공식 사고 보고, 생산 지시서 원본."
      ],
      "54": [
        "진술만으로 가족 관계를 단정하지 마.",
        "피해자 명부와 고용계약의 신원 정보까지 대조해.",
        "오정임의 진술, 피해자 명부, 고용계약서."
      ],
      "60": [
        "범인을 정해 놓고 증거를 끼워 맞추지 마.",
        "부검·기존 질환·차 검사 자료를 함께 비교해.",
        "부검 예비 소견, 기존 진료 자료, 차 성분 검사."
      ],
      "66": [
        "경보를 확인한 것과 구조를 요청한 것은 다르다.",
        "경보, 메시지, 실제 신고 시각을 이어 봐.",
        "비상 호출 로그, 재호의 메시지, 응급 통화 원본."
      ],
      "73": [
        "네 결론은 서로 다른 사실을 증명해야 한다.",
        "문서 작성, 녹음 재생, 의학적 원인, 응급 조치 지연을 구별해.",
        "먼저 작성된 유언, 죽은 사람의 목소리, 살인이라는 가정의 붕괴, 살릴 수 있었던 시간."
      ],
      "02": [
        "초안은 원본과 다르다.",
        "두 완성 문서의 날짜와 배분 내용을 비교해.",
        "11월 2일 유언장, 11월 30일 유언장."
      ],
      "07": [
        "상속인과 관리인은 다른 역할이다.",
        "새 유언에서 누구에게 재산이 돌아가는지 확인해.",
        "11월 30일 유언장, 보상 신탁 설립서."
      ]
    },
    "goal": "77",
    "difficulty": 4,
    "minutes": 65,
    "description": "폭풍우로 고립된 저택. 두 장의 유언장과 자정에 멈춘 시계. 상속인들의 증언은 모두 어딘가 어긋난다."
  }
];

const DEFAULT={
  "format": "sealed-table-scenario",
  "schemaVersion": 3,
  "id": "case-001",
  "revision": 3,
  "title": "사라진 보물",
  "start": [
    "01"
  ],
  "cards": [
    {
      "id": "01",
      "kind": "place",
      "room": "현관",
      "title": "할머니의 집",
      "body": "할머니가 여행을 떠나며 보물을 숨겼어. 현관의 서랍에서 시작하자.",
      "icon": "⌂",
      "opens": [
        "02",
        "03",
        "04",
        "05",
        "06",
        "07"
      ]
    },
    {
      "id": "02",
      "kind": "device",
      "room": "현관",
      "title": "현관 서랍",
      "body": "열쇠를 하나 골라 이 서랍 카드 뒤에 놓아 보자.",
      "icon": "▣",
      "slots": 1
    },
    {
      "id": "03",
      "kind": "item",
      "room": "현관",
      "title": "동그란 열쇠",
      "body": "손잡이는 동그랗고 이빨이 두 개야.",
      "icon": "key",
      "shape": "circle",
      "teeth": 2
    },
    {
      "id": "04",
      "kind": "item",
      "room": "현관",
      "title": "네모 열쇠",
      "body": "손잡이는 네모이고 이빨이 한 개야.",
      "icon": "key",
      "shape": "square",
      "teeth": 1
    },
    {
      "id": "05",
      "kind": "item",
      "room": "현관",
      "title": "세모 열쇠",
      "body": "손잡이는 세모이고 이빨이 두 개야.",
      "icon": "key",
      "shape": "triangle",
      "teeth": 2
    },
    {
      "id": "06",
      "kind": "clue",
      "room": "현관",
      "title": "할머니의 쪽지",
      "body": "서랍 열쇠는 이빨이 두 개였지.",
      "icon": "✉"
    },
    {
      "id": "07",
      "kind": "clue",
      "room": "현관",
      "title": "열쇠 그림",
      "body": "동그란 손잡이는 정원 열쇠야. 서랍에는 쓰지 마.",
      "icon": "○"
    },
    {
      "id": "08",
      "kind": "event",
      "room": "현관",
      "title": "서랍 속 편지",
      "body": "거실과 서재를 둘러보렴. 둘 다 들러야 다락방으로 갈 수 있단다.",
      "icon": "✉",
      "opens": [
        "09",
        "10"
      ],
      "retireOnReveal": [
        "02",
        "03",
        "04",
        "05",
        "06",
        "07"
      ],
      "retireOnOpen": [
        "08"
      ]
    },
    {
      "id": "09",
      "kind": "place",
      "room": "거실",
      "title": "햇살 거실",
      "body": "선반 위에 책 세 권과 쪽지들이 놓여 있다.",
      "icon": "⌂",
      "opens": [
        "11",
        "12",
        "13",
        "14",
        "15",
        "16",
        "17"
      ]
    },
    {
      "id": "10",
      "kind": "place",
      "room": "서재",
      "title": "작은 서재",
      "body": "책상 위에는 지도 조각과 그림이 놓여 있다.",
      "icon": "⌂",
      "opens": [
        "18",
        "19",
        "20",
        "21",
        "22",
        "23",
        "24"
      ]
    },
    {
      "id": "11",
      "kind": "device",
      "room": "거실",
      "title": "책 선반",
      "body": "책 세 권을 왼쪽부터 올려놓자.",
      "icon": "shelf",
      "slots": 3
    },
    {
      "id": "12",
      "kind": "item",
      "room": "거실",
      "title": "해의 책",
      "body": "표지에 해가 그려져 있다.",
      "icon": "sun"
    },
    {
      "id": "13",
      "kind": "item",
      "room": "거실",
      "title": "달의 책",
      "body": "표지에 달이 그려져 있다.",
      "icon": "moon"
    },
    {
      "id": "14",
      "kind": "item",
      "room": "거실",
      "title": "별의 책",
      "body": "표지에 별이 그려져 있다.",
      "icon": "star"
    },
    {
      "id": "15",
      "kind": "clue",
      "room": "거실",
      "title": "선반 쪽지",
      "body": "달의 책은 맨 끝에 놓지 마. 별의 책보다 앞에 있어야 해.",
      "icon": "✉"
    },
    {
      "id": "16",
      "kind": "clue",
      "room": "거실",
      "title": "책갈피",
      "body": "해의 책은 달의 책 바로 앞에 놓으렴.",
      "icon": "☀"
    },
    {
      "id": "17",
      "kind": "device",
      "room": "거실",
      "title": "벽의 액자",
      "body": "같은 그림의 조각 두 장을 액자에 왼쪽부터 맞춰 보자.",
      "icon": "frame",
      "slots": 2
    },
    {
      "id": "18",
      "kind": "device",
      "room": "서재",
      "title": "지도 받침",
      "body": "지도 조각 세 장을 입구부터 길이 이어지도록 놓자.",
      "icon": "map",
      "slots": 3
    },
    {
      "id": "19",
      "kind": "item",
      "room": "서재",
      "title": "지도 조각 A",
      "body": "돌길이 보인다.",
      "icon": "maptile",
      "tile": "middle"
    },
    {
      "id": "20",
      "kind": "item",
      "room": "서재",
      "title": "지도 조각 B",
      "body": "돌길이 보인다.",
      "icon": "maptile",
      "tile": "end"
    },
    {
      "id": "21",
      "kind": "item",
      "room": "서재",
      "title": "지도 조각 C",
      "body": "돌길이 보인다.",
      "icon": "maptile",
      "tile": "start"
    },
    {
      "id": "22",
      "kind": "item",
      "room": "서재",
      "title": "그림 조각",
      "body": "작은 그림의 오른쪽 부분.",
      "icon": "picture",
      "side": "right"
    },
    {
      "id": "23",
      "kind": "clue",
      "room": "서재",
      "title": "지도 안내",
      "body": "집에서 출발해 나무까지 한 줄로 길을 이으렴. 조각을 돌리지 않아도 돼.",
      "icon": "⌂"
    },
    {
      "id": "24",
      "kind": "device",
      "room": "서재",
      "title": "잠긴 작은 함",
      "body": "함에 그려진 표식과 같은 물건을 올려놓자.",
      "icon": "leaf",
      "slots": 1
    },
    {
      "id": "25",
      "kind": "item",
      "room": "거실",
      "title": "그림 조각",
      "body": "작은 그림의 왼쪽 부분.",
      "icon": "picture",
      "side": "left"
    },
    {
      "id": "26",
      "kind": "event",
      "room": "거실",
      "title": "선반 뒤의 봉투",
      "body": "책 뒤에서 그림 조각이 떨어졌다. 함께 들어 있던 표식도 챙기자.",
      "icon": "✉",
      "opens": [
        "25",
        "27"
      ],
      "retireOnReveal": [
        "11",
        "15",
        "16"
      ],
      "retireOnOpen": [
        "26"
      ]
    },
    {
      "id": "27",
      "kind": "item",
      "room": "거실",
      "title": "잎사귀 표식",
      "body": "초록 잎 모양의 금속 조각.",
      "icon": "leaf"
    },
    {
      "id": "28",
      "kind": "event",
      "room": "서재",
      "title": "지도에 적힌 말",
      "body": "나무 옆에 숨은 글씨가 보인다. 작은 함과 액자를 모두 조사해 보렴.",
      "icon": "✉",
      "opens": [
        "29"
      ],
      "retireOnReveal": [
        "18",
        "19",
        "20",
        "21",
        "23"
      ],
      "retireOnOpen": [
        "28"
      ]
    },
    {
      "id": "29",
      "kind": "clue",
      "room": "서재",
      "title": "나무 아래 글씨",
      "body": "다락방 상자에는 두 개의 봉인이 있어. 해와 달을 찾으면 열 수 있어.",
      "icon": "☀☾"
    },
    {
      "id": "30",
      "kind": "event",
      "room": "거실",
      "title": "액자 뒤의 봉투",
      "body": "액자 뒤에서 달 모양 봉인을 발견했다.",
      "icon": "✉",
      "opens": [
        "31"
      ],
      "retireOnReveal": [
        "17",
        "22",
        "25"
      ],
      "retireOnOpen": [
        "30"
      ]
    },
    {
      "id": "31",
      "kind": "item",
      "room": "거실",
      "title": "달 봉인",
      "body": "은빛 달 모양의 봉인.",
      "icon": "moon"
    },
    {
      "id": "32",
      "kind": "event",
      "room": "서재",
      "title": "작은 함 속 물건",
      "body": "함 안에서 해 모양 봉인과 다락방 안내를 찾았다.",
      "icon": "✉",
      "opens": [
        "33",
        "34"
      ],
      "retireOnReveal": [
        "24",
        "27"
      ],
      "retireOnOpen": [
        "32"
      ]
    },
    {
      "id": "33",
      "kind": "item",
      "room": "서재",
      "title": "해 봉인",
      "body": "금빛 해 모양의 봉인.",
      "icon": "sun"
    },
    {
      "id": "34",
      "kind": "place",
      "room": "다락방",
      "title": "다락방 문",
      "body": "낡은 문 너머에 상자가 보인다. 지도에서 찾은 안내를 먼저 챙겨야 들어갈 수 있어.",
      "icon": "⌂",
      "needs": [
        "29"
      ],
      "opens": [
        "35",
        "36",
        "37"
      ]
    },
    {
      "id": "35",
      "kind": "device",
      "room": "다락방",
      "title": "봉인된 보물 상자",
      "body": "상자에는 해와 달 모양의 홈이 왼쪽부터 있다. 두 봉인을 끼우자.",
      "icon": "chest",
      "slots": 2
    },
    {
      "id": "36",
      "kind": "clue",
      "room": "다락방",
      "title": "뚜껑의 낙서",
      "body": "해는 아침, 달은 밤. 아침부터 밤까지 차례대로.",
      "icon": "☀☾"
    },
    {
      "id": "37",
      "kind": "event",
      "room": "다락방",
      "title": "작은 메모",
      "body": "할머니는 낮보다 밤에 하늘을 바라보는 걸 좋아했어. 이건 마지막 편지에 쓸 단서야.",
      "icon": "✉"
    },
    {
      "id": "38",
      "kind": "event",
      "room": "다락방",
      "title": "보물 상자 속",
      "body": "할머니가 어릴 때 모은 추억의 물건들이 보인다. 마지막 편지를 펼쳐 보자.",
      "icon": "chest",
      "opens": [
        "39"
      ],
      "retireOnReveal": [
        "29",
        "31",
        "33",
        "35",
        "36"
      ],
      "retireOnOpen": [
        "38"
      ]
    },
    {
      "id": "39",
      "kind": "device",
      "room": "다락방",
      "title": "마지막 편지",
      "body": "할머니가 가장 아끼는 책을 편지에 올려놓자. 표지의 그림은 할머니가 좋아하는 하늘에 아주 많이 반짝이는 것이란다.",
      "icon": "✉",
      "slots": 1
    },
    {
      "id": "40",
      "kind": "goal",
      "room": "다락방",
      "title": "우리의 보물",
      "body": "할머니의 추억을 찾아냈어! 할머니는 너와 함께 새로운 추억을 만들고 싶대. 다음에는 네 보물도 이 상자에 넣어 보렴.",
      "icon": "★",
      "retireOnReveal": [
        "12",
        "13",
        "14",
        "37",
        "39"
      ]
    }
  ],
  "recipes": [
    {
      "target": "02",
      "inputs": [
        "05"
      ],
      "reveal": "08"
    },
    {
      "target": "11",
      "inputs": [
        "12",
        "13",
        "14"
      ],
      "reveal": "26"
    },
    {
      "target": "18",
      "inputs": [
        "21",
        "19",
        "20"
      ],
      "reveal": "28"
    },
    {
      "target": "17",
      "inputs": [
        "25",
        "22"
      ],
      "reveal": "30"
    },
    {
      "target": "24",
      "inputs": [
        "27"
      ],
      "reveal": "32"
    },
    {
      "target": "35",
      "inputs": [
        "33",
        "31"
      ],
      "reveal": "38"
    },
    {
      "target": "39",
      "inputs": [
        "14"
      ],
      "reveal": "40"
    }
  ],
  "hints": {
    "02": [
      "쪽지와 열쇠 그림을 함께 보자.",
      "이빨이 두 개인 열쇠 중 하나는 정원용이야.",
      "세모 열쇠를 사용해 봐."
    ],
    "11": [
      "두 쪽지를 함께 보자.",
      "달의 바로 앞은 해, 달은 별보다 앞이야.",
      "해, 달, 별 순서야."
    ],
    "18": [
      "집이 있는 조각이 맨 앞이야.",
      "길이 같은 높이에서 만나게 놓자.",
      "C, A, B 순서로 놓아 봐."
    ],
    "17": [
      "다른 방에서도 그림 조각을 찾아봐.",
      "그림의 왼쪽과 오른쪽이 이어지게 놓자.",
      "거실 그림 조각, 서재 그림 조각 순서야."
    ],
    "24": [
      "거실 선반을 조사했니?",
      "함에 잎 그림이 있어.",
      "잎사귀 표식을 놓아 봐."
    ],
    "35": [
      "거실 액자와 서재 작은 함을 모두 살펴봐.",
      "상자의 홈은 해, 달 순서야.",
      "해 봉인, 달 봉인을 놓자."
    ],
    "39": [
      "책 세 권의 표지를 다시 보자.",
      "밤하늘에 아주 많이 반짝이는 것은 무엇일까?",
      "별의 책을 올려놓자."
    ]
  },
  "goal": "40",
  "difficulty": 1.5,
  "minutes": 30,
  "description": "할머니의 집에 숨겨진 보물을 찾아보자."
};
export default {meta,newGame:()=>initial(DEFAULT),currentSeat:()=>0,isOver:s=>s.finished,legalMoves:moves,applyMove:apply,botChoose:s=>({move:moves(s)[0],reason:"QA only"}),result:s=>({ranking:[{seat:0,rank:1,score:s.resolved.length}],summary:s.finished?s.scenario.title+" 해결":"진행 중",detail:{caseId:s.scenario.id,hints:Object.values(s.hints).reduce((a,b)=>a+b,0)}}),mount:(container,ctx)=>mountShelf(container,ctx,DEFAULT,{read:async()=>{if(!ctx.campaign?.load)throw Error('캠페인 저장소 없음');const v=await ctx.campaign.load("sealed-library-v3");return v?.data||null},write:async v=>{if(!ctx.campaign?.save)throw Error('캠페인 저장소 없음');return ctx.campaign.save("sealed-library-v3",v,3)}})};

// MOBILE UI RESET stage 8: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-sealed.sl-shelf-root[data-mode=play]>.sl-actions{padding:2px 43px 2px 5px!important;margin:0!important;min-height:34px}
.g-sealed.sl-play-root{padding:4px!important;min-height:calc(100dvh - 48px - env(safe-area-inset-bottom));box-sizing:border-box}
.g-sealed.sl-play-root .sl-case-head{padding:3px 4px;gap:4px;margin:0;min-width:0}
.g-sealed.sl-play-root .sl-case-kicker{font-size:10px;line-height:1.2}
.g-sealed.sl-play-root .sl-case-name{font-size:clamp(15px,4.6vw,20px);margin:2px 0}
.g-sealed.sl-play-root .sl-layout{margin:4px 0;gap:4px;min-width:0}
.g-sealed.sl-play-root .sl-panel{padding:4px!important;min-width:0}
.g-sealed.sl-play-root .sl-deck{gap:4px;margin:0 0 3px;padding:2px 0 3px}
.g-sealed.sl-play-root .sl-deck .sl-discard{min-height:44px}
.g-sealed.sl-play-root .sl-tabs{gap:4px;overflow-x:auto}
.g-sealed.sl-play-root .sl-tabs button{min-height:44px;flex:none;padding:3px 5px}
.g-sealed.sl-play-root .sl-board-tools{gap:3px;margin-bottom:3px}
.g-sealed.sl-play-root .sl-board-tools h2{font-size:12px}
.g-sealed.sl-play-root .sl-cards:not([data-single=true]){gap:4px;padding:3px;max-height:clamp(200px,46dvh,450px);overflow-y:auto}
.g-sealed.sl-play-root .sl-cards[data-density=normal]{grid-template-columns:repeat(3,minmax(0,1fr))}
.g-sealed.sl-play-root .sl-cards[data-density=compact]{grid-template-columns:repeat(4,minmax(0,1fr))}
.g-sealed.sl-play-root .sl-work{gap:4px;min-width:0}
.g-sealed.sl-play-root .sl-slots{gap:4px}
.g-sealed.sl-play-root .sl-dock{gap:3px;padding-inline:3px}
.g-sealed.sl-play-root .sl-dock button{min-height:44px;white-space:normal;padding:3px!important}
.g-sealed.sl-play-root .sl-dialog{max-height:calc(100dvh - 16px);overflow:auto}
.se2-root{box-sizing:border-box;padding:5px;min-height:calc(100dvh - 52px - env(safe-area-inset-bottom));font-size:14px}
.se2-root h1{font-size:18px}.se2-root h2{font-size:15px}
.se2-root .se2-panel{padding:5px;margin:4px 0}
.se2-root .se2-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.se2-root .se2-choices{gap:4px;margin:4px 0}
.se2-root button{min-height:44px;padding:4px 6px}
.se2-root p{margin:4px 0}
}
`;
