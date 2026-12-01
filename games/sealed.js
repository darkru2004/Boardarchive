// SEALED v0.7, data-only scenario and monotone card lifecycle.
export const clone=x=>JSON.parse(JSON.stringify(x));
const by=(sc,id)=>sc.cards.find(c=>c.id===id);
const key=(t,a)=>[t,...a].join('-');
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
  const r=sc.recipes.find(r=>key(r.target,r.inputs)===key(c.id,m.inputs));if(!r)return false;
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
 for(const r of sc.recipes){if(!valid(r.target)||!valid(r.reveal)||!refs(r.inputs)||r.inputs.includes(r.target)||by(sc,r.target).slots!==r.inputs.length)bad('recipe '+r.target);}
 if(errors.length)return {ok:false,errors,states,dead,wins};
 const q=[initial(sc)],seen=new Set(),seenCards=new Set();while(q.length){const s=q.pop();const k=[s.revealed,s.retired,s.opened,s.resolved].map(a=>[...a].sort().join(',')).join('|');if(seen.has(k))continue;seen.add(k);if(++states>100000)throw Error('state limit');s.revealed.forEach(id=>seenCards.add(id));maxRetired=Math.max(maxRetired,s.retired.length);maxActive=Math.max(maxActive,s.revealed.length-s.retired.length);if(s.finished){wins++;if(s.resolved.length!==sc.recipes.length||s.revealed.length!==ids.length)bad('premature ending');continue;}const ms=moves(s);if(!ms.length)dead++;for(const m of ms){const t=clone(s);if(!apply(t,m))throw Error('move mismatch');const trigger=m.type==='open'?by(sc,m.id):by(sc,sc.recipes.find(r=>r.target===m.id).reveal);const checks=m.type==='open'?[...(trigger.retireOnOpen||[]),...trigger.opens.flatMap(id=>by(sc,id).retireOnReveal||[])]:trigger.retireOnReveal||[];if(checks.some(id=>!s.revealed.includes(id)&&!t.revealed.includes(id)))bad('retire before discovery '+trigger.id);for(const id of t.retired.filter(id=>!s.retired.includes(id))){if(sc.recipes.some(r=>!t.resolved.includes(r.target)&&[r.target,...r.inputs].includes(id))||sc.cards.some(c=>c.opens?.length&&!t.opened.includes(c.id)&&[c.id,...(c.needs||[])].includes(id)))bad('retire before future use '+id);}q.push(t);}}
 if(dead||!wins)bad('dead end or missing win');if(seenCards.size!==ids.length)bad('unreachable cards');return {ok:!errors.length,errors:[...new Set(errors)],states,dead,wins,reachedCards:seenCards.size,recipes:keys.length,maxRetired,maxActive};
 }catch(e){bad(e.message);return {ok:false,errors,states,dead,wins};}}
export const meta={id:'sealed',name:'SEALED',version:'0.8.0',players:{min:1,max:1},minutes:30,campaign:null};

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
export function mountTable(container,ctx,scenario){let state=ctx.resumeState?restore(ctx.resumeState):initial(scenario),target=null,inputs=[],detail=null,room='전체',msg='',hintShown=false,finishedSent=false,discardView=false,discardDetail=null,newIds=[],newRetired=[],lastResult=null;const root=document.createElement('div');root.className='g-sealed';container.replaceChildren(root);const card=id=>state.scenario.cards.find(c=>c.id===id);const scoped=ctx.fx?.scope?.(root)||ctx.fx;let origins={};const fx=(name,opts={})=>{try{scoped?.play?.(name,opts)?.catch?.(()=>{});}catch{}};const visual=c=>{const ref=artRef(scenario,c);const src=ref&&artURL(ctx,scenario,ref.group,ref.index);return src?`<img class="sl-art" src="${esc(src)}" alt="">`:art(c);};const bg=artURL(ctx,scenario,'bg'),back=artURL(ctx,scenario,'back');root.dataset.artTheme=themeFor(scenario);if(bg){root.style.backgroundImage=`linear-gradient(#14221e88,#14221eb0),url(${bg})`;root.style.backgroundSize='cover';root.style.backgroundPosition='center';}const frames=Object.fromEntries(KINDS.map(k=>[k,artURL(ctx,scenario,'frame-'+k)]));const retireText=c=>[...(c.retireOnReveal||[]),...(c.retireOnOpen||[])].join(', ');function change(m){origins={};for(const el of root.querySelectorAll('[data-board]')){origins[el.dataset.board]=scoped?.rect?.(el)||el.getBoundingClientRect();}const prev=[...state.revealed],ret=[...state.retired];if(!apply(state,m))return false;newIds=state.revealed.filter(id=>!prev.includes(id));newRetired=state.retired.filter(id=>!ret.includes(id));if(newRetired.length&&detail&&state.retired.includes(detail))detail=null;if(target&&!active(state,target)){target=null;inputs=[];hintShown=false;}else inputs=inputs.filter(id=>active(state,id));return true;}function effects(){if(newIds.length){const nodes=newIds.map(id=>root.querySelector(`[data-board="${id}"]`)).filter(Boolean);if(!scoped&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)nodes.forEach(n=>n.animate?.([{opacity:0,transform:'perspective(500px) rotateY(85deg) translateY(-8px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'}));fx('draw',{from:root.querySelector('.sl-back'),to:nodes[0]||root.querySelector('.sl-back')});}if(newRetired.length){const pile=root.querySelector('[data-act=discard]');if(!scoped&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)pile?.animate?.([{transform:'scale(.94)'},{transform:'scale(1.08)'},{transform:'none'}],{duration:300});fx('discard',{from:origins[newRetired[0]],to:pile});}newIds=[];newRetired=[];}const save=()=>ctx.autosave?.(clone(state));
 function cardMarkup(c,mode='board'){const sel=target===c.id||inputs.includes(c.id);return `<button class="sl-card ${sel?'sel':''} ${state.opened.includes(c.id)||state.resolved.includes(c.id)?'done':''}" data-skin="card" data-kind="${c.kind}"${artStyle(frames[c.kind])} data-${mode}="${c.id}" ${['board','remove'].includes(mode)?'draggable="true"':''} aria-label="${esc(c.title)} ${c.id}"><span class="sl-cardtop"><span>${glyph[c.kind]}</span><span>${c.id}</span></span>${visual(c)}<strong>${esc(c.title)}</strong><small>${state.resolved.includes(c.id)?'해결됨':state.opened.includes(c.id)?'펼침 완료':c.slots?'조합 '+c.slots+'장':c.opens?'펼칠 수 있음':'카드 보기'}</small></button>`;}
 function render(){const previousScroll=root.querySelector('.sl-cards')?.scrollTop||0;const sc=state.scenario,t=target&&card(target),d=detail&&card(detail),rooms=['전체',...new Set(sc.cards.filter(c=>state.revealed.includes(c.id)).map(c=>c.room))],pool=sc.cards.filter(c=>active(state,c.id)&&(room==='전체'||room===c.room));const done=state.resolved.length;const hint=hintShown&&t&&state.hints[t.id]?sc.hints[t.id][state.hints[t.id]-1]:null;root.innerHTML=`<style>${CSS}</style><header class="sl-head"><div><h1>SEALED</h1><div class="sl-note">${esc(sc.id.toUpperCase().replaceAll('-',' '))} · ${esc(sc.title)}</div></div><div class="sl-note">난이도 ${sc.difficulty}/5 · 봉인 ${done} / ${sc.recipes.length} · 공개 ${state.revealed.length} / ${sc.cards.length}</div></header><div class="sl-layout"><section class="sl-panel" data-skin="panel"><div class="sl-deck"><div class="sl-back"${artStyle(back)}>${back?'':'S'}</div><div><b>미공개 덱 ${sc.cards.length-state.revealed.length}장</b><div class="sl-note">카드는 발견하거나 조합하면 공개돼.</div></div><button class="sl-btn sl-discard" data-act="discard" aria-expanded="${discardView}">폐기 더미 <b>${state.retired.length}장</b></button></div>${discardView?`<div class="sl-archive"><b>폐기 더미 · 열람 전용</b><div class="sl-archive-list">${state.retired.length?state.retired.map(id=>`<button class="sl-btn" data-retired="${id}">${id} · ${esc(card(id).title)}</button>`).join(''):'아직 없어.'}</div>${discardDetail?`<div class="sl-detail"><h3>${esc(card(discardDetail).title)}</h3>${visual(card(discardDetail))}${esc(card(discardDetail).body)}</div>`:''}</div>`:''}<nav class="sl-tabs">${rooms.map(r=>`<button data-room="${esc(r)}" aria-pressed="${r===room}">${esc(r)}</button>`).join('')}</nav><h2>탐험 테이블 · ${pool.length}장</h2><div class="sl-cards">${pool.map(c=>cardMarkup(c)).join('')}</div></section><section class="sl-panel sl-table" data-skin="panel"><h2>카드 조합 공간</h2><p class="sl-instructions">장치 카드를 먼저 고른 뒤, 사용할 카드를 순서대로 놓아. 카드를 다시 누르면 뺄 수 있어.</p>${state.finished?`<div class="sl-end"><b>탐험 완료</b><p>${esc(card(sc.goal).body)}</p><button class="sl-btn" data-act="finish">기록 완료</button></div>`:t?`<div class="sl-work"><div class="sl-target">${cardMarkup(t,'target')}</div><div class="sl-slots" style="--slots:${t.slots}">${Array.from({length:t.slots},(_,i)=>`<div class="sl-slot" data-drop="${i}">${inputs[i]?cardMarkup(card(inputs[i]),'remove')+`<span class="sl-reorder">${i>0?`<button data-shift="${i}" data-dir="-1" aria-label="왼쪽으로">←</button>`:''}${i<inputs.length-1?`<button data-shift="${i}" data-dir="1" aria-label="오른쪽으로">→</button>`:''}</span>`:`${i+1}번 자리`}</div>`).join('')}</div></div><div class="sl-detail">${esc(t.body)}</div>${['map','frame'].includes(t.icon)&&inputs.length?`<div class="sl-overlay-cards ${t.icon==='frame'?'two':''}">${(inputs.every(id=>{const r=artRef(scenario,card(id));return r&&artURL(ctx,scenario,r.group,r.index)})?inputs.map(id=>visual(card(id))):inputs.map(id=>art(card(id)))).join('')}</div>`:''}<div class="sl-actions"><button data-act="combine" class="sl-btn sl-action-main" ${inputs.length!==t.slots?'disabled':''}>카드 조합</button><button class="sl-btn" data-act="clear">비우기</button><button class="sl-btn" data-act="hint" ${(state.hints[t.id]||0)>=3?'disabled':''}>힌트 ${state.hints[t.id]||0}/3</button></div>${hint?`<div class="sl-hint">${esc(hint)}</div>`:''}`:`<div class="sl-empty" data-drop="target">장치 카드를 놓을 자리</div>`}<div class="sl-msg" role="status">${esc(msg)}</div>${lastResult?`<div class="sl-result"><b>결과 카드 ${esc(lastResult.id)}</b>${lastResult.ids.length?`<div>폐기 지시: ${lastResult.ids.join(', ')}번 카드</div>`:''}</div>`:''}${d&&!state.finished?`<div class="sl-detail"><h3>${esc(d.title)} · ${d.id}</h3>${esc(d.body)}${retireText(d)?`<p class="sl-retire-note">폐기 지시: ${retireText(d)}번 카드</p>`:''}${d.opens?.length&&!state.opened.includes(d.id)?`<div class="sl-actions"><button class="sl-btn sl-action-main" data-act="open" ${(d.needs||[]).every(id=>active(state,id))?'':'disabled'}>카드 펼치기</button></div>`:''}</div>`:''}<details><summary class="sl-note">플레이 방법</summary><div class="sl-instructions">장소·발견 카드는 펼치기로 새 카드를 공개해. 장치 카드는 조합 공간에 놓고 필요한 카드를 골라 사용해. 카드 번호는 실물판 결과 봉투에 쓰이는 번호야. 결과 카드에 폐기 지시가 있으면 해당 카드는 폐기 더미로 이동해. 폐기된 카드는 열람만 가능해.</div></details></section></div>`;const list=root.querySelector('.sl-cards');if(list)list.scrollTop=previousScroll;effects();}
 function choose(id){const c=card(id);if(!c||!active(state,id)||state.finished)return;detail=id;msg='';lastResult=null;if(c.slots&&!state.resolved.includes(id)){if(target===id){target=null;inputs=[];}else if(!target){target=id;inputs=[];hintShown=false;}else if(inputs.includes(id)){inputs=inputs.filter(x=>x!==id);}else if(inputs.length<card(target).slots){inputs.push(id);}else{msg='조합 공간을 비운 뒤 다른 장치를 놓아.';}}else if(target&&id!==target){if(inputs.includes(id))inputs=inputs.filter(x=>x!==id);else if(inputs.length<card(target).slots)inputs.push(id);else msg='빈 자리가 없어. 놓인 카드를 눌러 빼 줘.';}render();}
 const click=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset;if(a.act==='discard'){discardView=!discardView;discardDetail=null;render();return;}if(a.retired){discardDetail=a.retired;render();return;}if(a.shift!==undefined){const i=Number(a.shift),j=i+Number(a.dir);if(inputs[i]&&inputs[j])[inputs[i],inputs[j]]=[inputs[j],inputs[i]];render();return;}if(a.room){room=a.room;render();return;}if(a.board){choose(a.board);return;}if(a.remove){inputs=inputs.filter(x=>x!==a.remove);render();return;}if(a.target){detail=target;render();return;}if(a.act==='open'){const id=detail;if(change({type:'open',id})){lastResult={id,ids:[...newRetired]};msg='새 카드가 공개됐어.';save();room='전체';} }else if(a.act==='clear'){target=null;inputs=[];hintShown=false;msg='';}else if(a.act==='hint'){if(change({type:'hint',id:target})){hintShown=true;save();}}else if(a.act==='combine'){const id=target, resultId=state.scenario.recipes.find(r=>r.target===id)?.reveal;if(change({type:'combine',id,inputs:[...inputs]})){msg='봉인이 풀렸어. 새 카드를 확인해!';lastResult={id:resultId,ids:[...newRetired]};save();detail=resultId;target=null;inputs=[];hintShown=false;room='전체';}else msg='아직 맞지 않아. 카드와 순서를 다시 살펴보자.';}else if(a.act==='finish'&&!finishedSent){finishedSent=true;ctx.finish?.({ranking:[{seat:0,rank:1,score:state.resolved.length}],summary:state.scenario.title+' 해결',detail:{caseId:state.scenario.id,hints:Object.values(state.hints).reduce((a,b)=>a+b,0)}});msg='탐험 기록 완료';}render();};
 const drag=e=>{const b=e.target.closest('[data-board],[data-remove]');if(b)e.dataTransfer.setData('text/plain',b.dataset.board||b.dataset.remove);};const over=e=>{if(e.target.closest('[data-drop]'))e.preventDefault();};const drop=e=>{const spot=e.target.closest('[data-drop]');if(!spot)return;e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(spot.dataset.drop==='target'){choose(id);return;}if(!target||!active(state,id)||id===target)return;const i=Number(spot.dataset.drop);const from=inputs.indexOf(id);if(from>=0){if(i<inputs.length)[inputs[from],inputs[i]]=[inputs[i],inputs[from]];else if(i===inputs.length){inputs.splice(from,1);inputs.push(id);}}else if(i<inputs.length)inputs[i]=id;else if(i===inputs.length&&inputs.length<card(target).slots)inputs.push(id);detail=id;render();};root.addEventListener('click',click);root.addEventListener('dragstart',drag);root.addEventListener('dragover',over);root.addEventListener('drop',drop);render();return {destroy(){root.remove();},getState:()=>clone(state)};}

// Scenario shelf; metadata only is shown until a case is opened. Imported files contain data, not code.
export function mountShelf(container,ctx,base,storage){
 const root=document.createElement('div');root.className='g-sealed';container.replaceChildren(root);let instance=null,closed=false,busy=false,notice='',library={cases:[],records:{},saves:{}};const tag=s=>s.id+'@'+s.revision;const all=()=>[base,...library.cases];
 let queue=Promise.resolve();const persist=()=>{const data=clone(library);queue=queue.catch(()=>{}).then(()=>storage.write(data));queue.catch(()=>{notice='저장 실패 · 현재 세션에만 유지';if(!instance)show();});return queue;};
 function show(){if(closed)return;instance?.destroy();instance=null;root.innerHTML=`<style>${CSS}.g-sealed .sl-shelf{max-width:920px;margin:0 auto}.g-sealed .sl-case{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;border:1px solid #9cac88;border-radius:10px;margin:12px 0;padding:14px;background:#142c22}.g-sealed .sl-case h2{font-size:19px;margin:0 0 6px}.g-sealed .sl-case p{font-size:13px;line-height:1.5}.g-sealed .sl-case-actions{display:flex;flex-wrap:wrap;gap:5px}.g-sealed .sl-import{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.g-sealed .sl-import input{max-width:100%;color:inherit}@media(max-width:600px){.g-sealed .sl-case{grid-template-columns:1fr}}</style><div class="sl-shelf"><header class="sl-head"><div><h1>SEALED</h1><p class="sl-note">사건 보관소 · v0.8</p></div><div class="sl-note">완료 ${Object.keys(library.records).length}건</div></header><h2>사건 선택</h2>${all().map((s,i)=>{const k=tag(s),rec=library.records[k],saved=library.saves[k];return `<article class="sl-case" data-skin="panel"><div><div class="sl-note">${esc(s.id.toUpperCase().replaceAll('-',' '))} · ${themeFor(s)==='noir'?'NOIR':'STORYBOOK'} · ${s.difficulty}/5 · ${s.minutes}분 · r${s.revision}</div><h2>${esc(s.title)}</h2><p>${esc(s.description||'새로운 사건을 탐험해 보자.')}</p><div class="sl-note">${rec?'완료 · 힌트 '+rec.hints+'회':saved?'진행 중':'미해결'}</div></div><div class="sl-case-actions"><button class="sl-btn" data-start="${i}">${saved?'이어하기':'시작'}</button>${saved?`<button class="sl-btn" data-new="${i}">새 게임</button>`:''}${i?`<button class="sl-btn" data-delete="${i}">제거</button>`:''}</div></article>`}).join('')}<section class="sl-panel"><h2>새 사건 가져오기</h2><div class="sl-import"><input type="file" id="sl-import" accept=".json,application/json" aria-label="시나리오 JSON"><button class="sl-btn" data-import>검증 후 등록</button></div><p class="sl-note">시나리오 스키마 v3 · 실행 코드 없이 데이터만 등록 · 기존 공용 아트 슬롯 재사용</p><p role="status" class="sl-msg">${esc(notice)}</p></section></div>`;}
 function launch(s,reset=false){const k=tag(s);if(reset)delete library.saves[k];let saved=library.saves[k];try{if(saved){saved=restore(saved);if(JSON.stringify(saved.scenario)!==JSON.stringify(s))throw Error('revision mismatch');}}catch{saved=null;delete library.saves[k];notice='저장 복원 실패';}root.innerHTML='<div class="sl-actions" style="margin:0 0 8px"><button class="sl-btn" data-back>사건 목록</button><span class="sl-note" id="sl-save-state"></span></div><div class="sl-play"></div>';const saveState=st=>{library.saves[k]=clone(st);persist();const el=root.querySelector('#sl-save-state');if(el)el.textContent='진행 저장';};instance=mountTable(root.querySelector('.sl-play'),{...ctx,resumeState:saved,autosave:saveState,finish:async res=>{library.records[k]={caseId:s.id,revision:s.revision,hints:res.detail.hints,finishedAt:new Date().toISOString()};delete library.saves[k];try{await persist();}catch{}if(ctx.finish)ctx.finish(res);else show();}},s);saveState(instance.getState());}
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy)return;const d=b.dataset;if(d.back!==undefined){show();return;}if(d.start!==undefined){launch(all()[Number(d.start)]);return;}if(d.new!==undefined){const s=all()[Number(d.new)];notice='새 게임은 기존 진행을 덮어써.';b.textContent='한 번 더 누르면 초기화';if(b.dataset.confirm==='yes')launch(s,true);else b.dataset.confirm='yes';return;}if(d.delete!==undefined){const s=all()[Number(d.delete)];if(b.dataset.confirm!=='yes'){b.dataset.confirm='yes';b.textContent='제거 확인';return;}library.cases=library.cases.filter(c=>tag(c)!==tag(s));delete library.saves[tag(s)];persist();show();return;}if(d.import!==undefined){busy=true;try{const file=root.querySelector('#sl-import').files[0];if(!file||file.size>2_000_000)throw Error('2MB 이하 JSON 파일을 선택해.');const sc=JSON.parse(await file.text());const check=validate(sc);if(!check.ok)throw Error('시나리오 검증 실패 ('+check.errors.length+'개 오류)');if(all().some(c=>tag(c)===tag(sc)))throw Error('같은 사건과 버전이 이미 등록되어 있어.');if(library.cases.length>=50)throw Error('보관소 최대 50개');library.cases.push(sc);persist();notice='등록 완료 · '+sc.title;}catch(err){notice=err.message;}finally{busy=false;show();}}});
 // Keep library and case save state distinct from host autosave; storage is scoped to this game.
 Promise.resolve().then(()=>storage.read()).then(raw=>{if(closed)return;if(raw&&Array.isArray(raw.cases)){library={cases:raw.cases.filter(c=>validate(c).ok&&tag(c)!==tag(base)),records:raw.records||{},saves:raw.saves||{}};}show();}).catch(()=>{notice='저장소 접근 실패 · 현재 세션만 사용';show();});root.innerHTML='<p>사건 보관소 여는 중…</p>';return {destroy(){closed=true;instance?.destroy();root.remove();}};
}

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
export default {meta,newGame:()=>initial(DEFAULT),currentSeat:()=>0,isOver:s=>s.finished,legalMoves:moves,applyMove:apply,botChoose:s=>({move:moves(s)[0],reason:"QA only"}),result:s=>({ranking:[{seat:0,rank:1,score:s.resolved.length}],summary:s.finished?s.scenario.title+" 해결":"진행 중",detail:{caseId:s.scenario.id,hints:Object.values(s.hints).reduce((a,b)=>a+b,0)}}),mount:(container,ctx)=>mountShelf(container,ctx,DEFAULT,{read:async()=>{const v=await ctx.campaign?.load?.("sealed-library-v3");return v?.data||null},write:v=>ctx.campaign?.save?.("sealed-library-v3",v,3)})};
