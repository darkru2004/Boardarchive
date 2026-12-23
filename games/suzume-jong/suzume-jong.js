import {attachCardUiPreset,paintCardUiPortrait} from '../../sdk/src/card-ui-presets.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import * as R from './suzume-jong-rules.js';
import {botChoose as choose} from './suzume-jong-ai.js';
import {createTileKit} from '../../sdk/src/tile-kit.js';
import {fxPrefs} from '../../sdk/src/fx.js';
export * from './suzume-jong-rules.js';
export const meta={id:'suzume-jong',name:'참새작',version:'0.2.4',players:{min:2,max:5},minutes:30,campaign:null,net:{guests:1,multiGuests:3}};
export function botChoose(s,traits,rng){
 if(traits?.random)return {move:rng.pick(R.legalMoves(s)),reason:'random'};
 return choose(s,traits??{},rng);
}
export const slotFor=id=>{const t=R.typeOf(id);return t===10?19:t===11?20:t+(R.isRed(id)?9:0);};
// Presentation-only stable scatter. No game RNG or opponent private state.
export function scatterFor(round,seat,index,id){
 let h=(Math.imul(round+1,0x9e3779b1)^Math.imul(seat+1,0x85ebca6b)^Math.imul(index+1,0xc2b2ae35)^Math.imul(id+1,0x27d4eb2d))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d)>>>0;h=Math.imul(h^(h>>>15),0x846ca68b)>>>0;h=(h^(h>>>16))>>>0;
 return {angle:(h&1?1:-1)*(7+((h>>>1)%13)),x:((h>>>8)%17)-8,y:((h>>>17)%19)-9};
}
// Match the tile's 28:38 body + depth, and the scatter-safe CSS margins.
// Keep a readable floor; very small viewports may scroll within the river only.
export function riverTileWidth(count,width,height,max=46,min=17){
 const n=Math.max(1,Math.ceil(count)),factor=n<=3?1:n<=6?.85:n<=9?.70:.60;
 const cap=Math.max(min,Math.floor(max*factor));
 const w=Math.max(0,width-6),h=Math.max(0,height-6);
 for(let size=cap;size>=min;size--){
  const cols=Math.max(0,Math.floor(w/(size*1.68+.1)));
  const rows=Math.max(0,Math.floor(h/(size*2.10+.1)));
  if(cols*rows>=n)return size;
 }
 return min;
}
export const CUTINS=Object.freeze({
 tsumo:Object.freeze({slot:1,text:'쯔모!',duration:1200,color:'#5fe1ae',fx:[1]}),
 ron:Object.freeze({slot:2,text:'론!',duration:1200,color:'#ff5b49',fx:[2]}),
 yakuman:Object.freeze({slot:3,text:'역만!',duration:2500,color:'#ffd76a',fx:[3,4]}),
 draw:Object.freeze({slot:4,text:'유국',duration:700,color:'#c8d9df',fx:[5]})
});
const CUT_FX=['magic_03.png','slash_02.png','star_07.png','circle_05.png','smoke_05.png'];
const names=['동','남','서','북','중'];
const bonusNames={red:'적패',dora:'도라',tanyao:'탕야오',chanta:'챤타','super-red':'대적','chin-yao':'청노두','all-green':'녹일색'};
const definitions=Array.from({length:20},(_,i)=>{const n=i+1,t=n<=9?n:n<=18?n-9:n===19?10:11;return {id:'face-'+n,label:t<=9?t+'삭'+(n>=10?' 적패':''):t===10?'발':'중',glyph:t<=9?String(t)+(n>=10?'★':''):R.TYPES[t-1],art:'face:'+n};});
const CSS='\
.g-suzume-jong{box-sizing:border-box;width:100%;height:var(--sj-height,100dvh);max-width:1100px;margin:auto;background:radial-gradient(ellipse at 48% 40%,#27684e,#113d30 75%);color:#f5e9ca;font:14px var(--fk,system-ui),sans-serif;position:relative;isolation:isolate;display:flex;flex-direction:column;gap:5px;padding:6px 7px max(6px,env(safe-area-inset-bottom));overflow:hidden}\
.g-suzume-jong *{box-sizing:border-box}\
.g-suzume-jong button:not(.ba-tile-v1){font:inherit;cursor:pointer;touch-action:manipulation;border:1px solid #a7915e;border-radius:7px;background:#f1dfb6;color:#213c2e;font-weight:800;min-height:44px;padding:4px 10px}\
.g-suzume-jong button:disabled:not(.ba-tile-v1){opacity:.44;cursor:default}\
.g-suzume-jong [hidden]{display:none!important}\
.g-suzume-jong .sj-head{display:flex;justify-content:space-between;align-items:center;flex:none;gap:6px;padding:3px 48px 3px 4px;min-height:42px;border-bottom:1px solid #d0b37455;font-weight:800}\
.g-suzume-jong .sj-head button{min-width:44px;padding:3px 7px;font-size:12px}\
.g-suzume-jong .sj-people{display:grid;grid-template-columns:repeat(var(--sj-opponents,2),minmax(0,1fr));gap:4px;flex:none}\
.g-suzume-jong .sj-player{border:1px solid #dfc38b44;border-radius:6px;background:#0b2b25c9;padding:4px;min-width:0;display:grid;gap:4px;position:relative}\
.g-suzume-jong .sj-player[data-turn=true]{outline:2px solid #eac67d;outline-offset:-2px}\
.g-suzume-jong .sj-identity{display:flex;align-items:center;min-width:0;gap:4px;white-space:nowrap}\
.g-suzume-jong .sj-avatar{width:24px;height:24px;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:#5c8066}\
.g-suzume-jong .sj-avatar>*{max-width:100%;max-height:100%}\
.g-suzume-jong .sj-name{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:800;flex:1}\
.g-suzume-jong .sj-seat-score{display:flex;align-items:center;justify-content:space-between;gap:3px;min-width:0;font-weight:800;font-variant-numeric:tabular-nums;color:#ffe2a1;font-size:13px}\
.g-suzume-jong .sj-stick{height:7px;width:25px;flex:none;display:inline-block;border-radius:4px;background:radial-gradient(circle,#972d2c 1px,transparent 1.5px) center/6px 6px repeat-x,#f6ebcf;border:1px solid #c9ad79}\
.g-suzume-jong .sj-handback{display:flex;gap:1px;justify-content:center;min-height:20px;--ba-tile-width:clamp(9px,1.8vw,17px)}\
.g-suzume-jong .sj-center{min-height:0;flex:1;display:flex;flex-direction:column;gap:5px;position:relative;padding:5px;border:2px solid #b59a67;border-radius:12px;box-shadow:inset 0 0 0 3px #0a2d2580,inset 0 0 24px #071f1b50;background:#194c3b66}\
.g-suzume-jong .sj-stockbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;min-height:52px;padding:2px 4px}\
.g-suzume-jong .sj-stockside,.g-suzume-jong .sj-doraside{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700}\
.g-suzume-jong .sj-stock{display:grid;grid-template-columns:repeat(6,calc(var(--ba-tile-width)*1.48));grid-template-rows:repeat(2,calc(var(--ba-tile-width)*1.85));align-items:center;justify-items:center;gap:0;--ba-tile-width:clamp(10px,3vw,16px)}\
.g-suzume-jong .sj-stock>.ba-tile-v1>.ba-tile-v1__body{transform:translate(-50%,-50%) translate(var(--sj-x,0%),var(--sj-y,0%)) rotate(var(--sj-angle,0deg))!important}\
.g-suzume-jong .sj-dora{--ba-tile-width:32px;display:flex}\
.g-suzume-jong .sj-rivers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(var(--sj-riverrows,2),minmax(0,1fr));gap:4px;flex:1;min-height:0}\
.g-suzume-jong .sj-river{display:flex;flex-direction:column;min-height:0;min-width:0;gap:3px;padding:3px;border:1px solid #f5dcad18;border-radius:6px;background:#0e372b32}\
.g-suzume-jong .sj-river-label{display:flex;justify-content:space-between;align-items:center;gap:4px;white-space:nowrap;font-size:11px;font-weight:700;flex:none;color:#dfd3b4}\
.g-suzume-jong .sj-river-label span:first-child{overflow:hidden;text-overflow:ellipsis}\
.g-suzume-jong .sj-river-tiles{position:relative;display:flex;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:0;padding:3px;min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-gutter:stable;--ba-tile-width:var(--sj-river-size,46px)}\
.g-suzume-jong .sj-river-tiles>.ba-tile-v1{margin:calc(var(--ba-tile-width)*.28) calc(var(--ba-tile-width)*.34)}\
.g-suzume-jong .sj-river-tiles>.ba-tile-v1>.ba-tile-v1__body{transform:translate(-50%,-50%) translate(var(--sj-x,0%),var(--sj-y,0%)) rotate(var(--sj-angle,0deg))!important}\
.g-suzume-jong .sj-river-tiles>.ba-tile-v1[data-latest=true]{z-index:2}\
.g-suzume-jong .sj-river-tiles .ba-tile-v1[data-latest=true] .ba-tile-v1__face{outline:2px solid #f9cc68;outline-offset:-2px}\
.g-suzume-jong .sj-status{font-weight:800;text-align:center;min-height:22px;flex:none;font-size:13px;color:#ffe3a5}\
.g-suzume-jong .sj-own{flex:none;display:flex;flex-direction:column;gap:3px;padding:4px 3px 1px;min-width:0}\
.g-suzume-jong .sj-own .sj-identity{min-height:26px;gap:6px}\
.g-suzume-jong .sj-own .sj-name{font-size:14px}\
.g-suzume-jong .sj-own .sj-seat-score{font-size:17px;min-width:50px}\
.g-suzume-jong .sj-ownhand{display:flex;align-items:flex-end;justify-content:center;gap:4px;min-height:calc(var(--ba-tile-width)*1.5 + 8px);padding-top:7px;--ba-tile-width:clamp(36px,calc((100vw - 56px)/6),68px)}\
.g-suzume-jong .sj-ownhand .ba-tile-v1[data-drawn=true]{margin-left:5px}\
.g-suzume-jong .sj-ownhand .ba-tile-v1[data-selected=true] .ba-tile-v1__face{outline:2px solid #cda149;outline-offset:-2px}\
.g-suzume-jong .sj-controls{display:flex;gap:5px;min-height:44px;flex:none}\
.g-suzume-jong .sj-controls button{flex:1;min-width:0}\
.g-suzume-jong .sj-controls .sj-primary{background:#e7c66e;border-color:#ffe6a5}\
.g-suzume-jong .sj-bubble{position:absolute;z-index:11;pointer-events:none;left:50%;transform:translateX(-50%);top:38%;max-width:88%;width:max-content;background:#fff5da;color:#1b372e;border:1px solid #9d8350;box-shadow:0 4px 12px #0005;border-radius:10px;padding:8px 12px;font-size:14px;font-weight:700;text-align:center;white-space:normal;overflow-wrap:anywhere}\
.g-suzume-jong .sj-modal{position:absolute;z-index:9;inset:0;background:#071d18cc;display:grid;place-items:center;padding:12px}\
.g-suzume-jong .sj-panel{display:flex;flex-direction:column;gap:9px;width:min(100%,550px);max-height:96%;overflow:auto;background:#f5e9cd;color:#183c2e;border:2px solid #b89c63;border-radius:12px;padding:14px;box-shadow:0 6px 25px #0005}\
.g-suzume-jong .sj-panel h3{margin:0;font-size:20px;color:#163d30}\
.g-suzume-jong .sj-panel p{margin:0;line-height:1.45}\
\
.g-suzume-jong .sj-flight{position:absolute;z-index:8;pointer-events:none;filter:drop-shadow(0 5px 5px #001d16aa);transform-origin:center;will-change:transform}\
.g-suzume-jong .sj-flight .ba-tile-v1__body{transition:none!important}\
.g-suzume-jong .sj-inflight{visibility:hidden!important}\
.g-suzume-jong .sj-win-hero{position:relative;overflow:hidden;isolation:isolate;flex:none;text-align:center;padding:16px 8px 12px;border-radius:10px;border:1px solid #ae8846;background:radial-gradient(ellipse at top,#42634b,#103529 72%);color:#fff0bd;box-shadow:inset 0 0 24px #e8bd4930}\
.g-suzume-jong .sj-win-hero[data-kind=ron]{background:radial-gradient(ellipse at top,#a14931,#4c1c16 72%)}\
.g-suzume-jong .sj-win-hero[data-kind=yakuman]{background:radial-gradient(ellipse at top,#9a7230,#352413 75%);border:2px solid #dfbb65}\
.g-suzume-jong .sj-win-title{font-size:clamp(34px,10vw,60px);font-weight:950;line-height:1.1;letter-spacing:.09em;color:#fff3c4;text-shadow:0 2px 0 #8b5723,0 0 12px #ffdb8d88}\
.g-suzume-jong .sj-win-sub{margin-top:5px;font-size:14px;font-weight:800}\
.g-suzume-jong .sj-win-score{font-size:28px;font-weight:900;color:#ffde85;font-variant-numeric:tabular-nums}\
.g-suzume-jong .sj-win-hero[data-mine=false]{filter:saturate(.78)}\
.g-suzume-jong .sj-win-hero[data-kind=draw]{background:#28493d;border-color:#658071}\
.g-suzume-jong .sj-win-hero[data-kind=draw] .sj-win-title{font-size:26px;color:#e9e2cd;text-shadow:none}\
.g-suzume-jong .sj-cutin{position:absolute;inset:0;z-index:15;display:grid;place-items:center;overflow:hidden;isolation:isolate;background:#061a14ee;--sj-cut-duration:1200ms;--sj-cut-color:#ffd76a}\
.g-suzume-jong .sj-cut-fx{position:absolute;left:50%;top:50%;width:min(116%,700px);aspect-ratio:1;transform:translate(-50%,-50%);background:var(--sj-cut-color);mask:var(--sj-mask) center/contain no-repeat;pointer-events:none;opacity:0;animation:sj-cut-burst var(--sj-cut-duration) both ease-out}\
.g-suzume-jong .sj-cut-fx[data-fx="2"]{animation-name:sj-cut-slash}\
.g-suzume-jong .sj-cut-fx[data-fx="4"]{animation-name:sj-cut-halo}\
.g-suzume-jong .sj-cut-fx[data-fx="5"]{animation-name:sj-cut-smoke}\
.g-suzume-jong .sj-cut-content{width:min(94%,740px);position:relative;text-align:center;z-index:1;animation:sj-cut-letter var(--sj-cut-duration) both cubic-bezier(.16,.7,.22,1)}\
.g-suzume-jong .sj-cutin[data-kind=yakuman] .sj-cut-content{animation-name:sj-cut-gold}\
.g-suzume-jong .sj-cutin[data-kind=draw] .sj-cut-content{animation-name:sj-cut-soft}\
.g-suzume-jong .sj-cut-img{display:block;width:100%;aspect-ratio:2;object-fit:contain;filter:drop-shadow(0 3px 8px #000a)}\
.g-suzume-jong .sj-cut-label{font-size:clamp(36px,13vw,88px);font-weight:950;color:var(--sj-cut-color);text-shadow:0 3px 3px #000,0 0 20px var(--sj-cut-color)}\
.g-suzume-jong .sj-cut-winner{font-size:clamp(14px,4vw,22px);font-weight:800;color:#fff4d5;margin-top:5px;text-shadow:0 2px 5px #000}\
.g-suzume-jong .sj-cut-skip{position:absolute;right:12px;bottom:18px;z-index:2}\
.g-suzume-jong .sj-hero-art{display:block;width:min(100%,290px);max-height:125px;aspect-ratio:2;object-fit:contain;margin:auto}\
@keyframes sj-cut-letter{0%{opacity:0;transform:scale(1.55)}16%{opacity:1;transform:scale(.94)}30%{transform:scale(1)}82%{opacity:1}100%{opacity:0;transform:scale(1.06)}}\
@keyframes sj-cut-gold{0%{opacity:0;transform:scale(.68)}17%{opacity:1;transform:scale(1.12)}30%{transform:scale(1)}85%{opacity:1}100%{opacity:0;transform:scale(1.06)}}\
@keyframes sj-cut-soft{0%{opacity:0;transform:scale(.97)}25%,72%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.02)}}\
@keyframes sj-cut-burst{0%{opacity:0;transform:translate(-50%,-50%) scale(.18) rotate(-24deg)}22%{opacity:.84}80%{opacity:.28}100%{opacity:0;transform:translate(-50%,-50%) scale(1.42) rotate(34deg)}}\
@keyframes sj-cut-slash{0%{opacity:0;transform:translate(-76%,-26%) rotate(-40deg) scale(.65)}20%{opacity:.95;transform:translate(-50%,-50%) rotate(-40deg) scale(1.15)}70%{opacity:.35}100%{opacity:0;transform:translate(-25%,-68%) rotate(-40deg) scale(1.5)}}\
@keyframes sj-cut-halo{0%{opacity:0;transform:translate(-50%,-50%) scale(.28)}22%{opacity:.8}82%{opacity:.4}100%{opacity:0;transform:translate(-50%,-50%) scale(1.55)}}\
@keyframes sj-cut-smoke{0%{opacity:0;transform:translate(-50%,-42%) scale(.75)}25%{opacity:.38}100%{opacity:0;transform:translate(-50%,-57%) scale(1.35)}}\
.g-suzume-jong .sj-result-hand{display:flex;gap:3px;flex-wrap:wrap;--ba-tile-width:clamp(32px,10vw,48px)}\
.g-suzume-jong .sj-result-row{display:grid;gap:4px;padding:6px;border-top:1px solid #bfa775;font-weight:700}\
.g-suzume-jong .sj-logline{font-size:13px;padding:3px 0;border-bottom:1px solid #dbcfb2}\
.g-suzume-jong[data-motion=false] .ba-tile-v1__body{transition:none!important}\
.g-suzume-jong .sj-fallback{position:absolute;inset:4%;width:92%;height:92%;pointer-events:none}\
.g-suzume-jong .sj-fallback~img{z-index:1}\
.g-suzume-jong .ba-tile-v1__face:has(.sj-fallback) .ba-tile-v1__glyph{visibility:hidden}\
@media(min-width:700px){.g-suzume-jong{padding:10px 16px;gap:8px}.g-suzume-jong .sj-player{padding:7px}.g-suzume-jong .sj-handback{--ba-tile-width:21px}.g-suzume-jong .sj-ownhand{--ba-tile-width:68px}.g-suzume-jong .sj-stock{--ba-tile-width:16px}}\
@media(max-height:550px){.g-suzume-jong{gap:2px;padding:3px}.g-suzume-jong .sj-head{min-height:32px}.g-suzume-jong .sj-ownhand{--ba-tile-width:40px;min-height:58px}.g-suzume-jong .sj-stockbar{min-height:32px}.g-suzume-jong .sj-dora{--ba-tile-width:22px}.g-suzume-jong .sj-stock{--ba-tile-width:9px}}';
const ns='http://www.w3.org/2000/svg';
function fallback(doc,slot){
 const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 44 60');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','sj-fallback');
 const put=(tag,a,parent=svg)=>{const node=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))node.setAttribute(k,String(v));parent.append(node);return node;};
 const red=slot>=10&&slot<=18||slot===20,n=slot<=9?slot:slot<=18?slot-9:slot;
 const ink=red?'#a93030':'#24694a';
 if(n>=19){const text=put('text',{x:22,y:39,'text-anchor':'middle','font-size':34,'font-weight':800,fill:ink});text.textContent=n===19?'發':'中';return svg;}
 if(n===1){put('path',{d:'M10 35Q8 20 20 21Q29 11 35 18L41 20L35 24Q34 37 22 38L10 48L13 38Z',fill:ink});put('path',{d:'M15 29Q25 23 29 28L19 35Z',fill:'#c6ac72'});put('circle',{cx:31,cy:19,r:1.5,fill:'#fff'});}
 else{
  const columns=n<=3?1:n<=6?2:3,rows=Math.ceil(n/columns);
  for(let i=0;i<n;i++){const row=Math.floor(i/columns),c=i%columns,items=Math.min(columns,n-row*columns),x=22+(c-(items-1)/2)*11,y=26+(row-(rows-1)/2)*13;
   put('rect',{x:x-3.1,y:y-5.7,width:6.2,height:11.4,rx:2.7,fill:ink});put('path',{d:'M'+(x-3)+' '+y+'h6',stroke:'#f7e9c4','stroke-width':1.2});}
 }
 const text=put('text',{x:8,y:55,'font-size':9,'font-weight':800,fill:ink});text.textContent=String(n);
 if(red){const star=put('text',{x:35,y:55,'text-anchor':'middle','font-size':11,fill:ink});star.textContent='★';}
 return svg;
}
export function mount(container,ctx){
 const doc=container.ownerDocument,win=doc.defaultView,el=(tag,cls='',text='')=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;};
 const root=el('section','g-suzume-jong');container.append(root);
 const style=el('style');style.textContent=CSS;root.append(style);
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',offs=[],remote=seat=>host&&net.isRemote(seat);
 const H=guest?net.seat:ctx.players.find(p=>p.human)?.seat??0,N=ctx.players.length;let waiting=false,lost=!!net?.lost,lastRev=guest?net.rev:-1;
 const nm=i=>ctx.players[i]?.name??('AI '+(i+1));
 let s=guest?net.view:null,dead=false,done=false,selected=null,timer=null,dialogueSeat=null,logs=[],resultRound=-1,modalKind=guest?null:'setup',lastDiscard=null;
 const legal=()=>guest?s.moves:R.legalMoves(s),canAct=()=>!waiting&&!lost&&s?.turn===H;
 const fx=ctx.fx?.scope?.(root)??ctx.fx;
 const head=el('header','sj-head'),roundLabel=el('div'),logBtn=el('button','','기록'),helpBtn=el('button','','규칙');head.append(roundLabel,logBtn,helpBtn);
 const people=el('div','sj-people');people.style.setProperty('--sj-opponents',String(Math.min(4,N-1)));
 const center=el('main','sj-center'),stockbar=el('div','sj-stockbar'),stockside=el('div','sj-stockside'),stock=el('div','sj-stock'),stockLabel=el('span'),doraside=el('div','sj-doraside'),dora=el('div','sj-dora');stockside.append(stockLabel,stock);doraside.append(el('span','','도라'),dora);stockbar.append(stockside,doraside);
 const rivers=el('div','sj-rivers');rivers.style.setProperty('--sj-riverrows',String(Math.ceil(N/2)));
 const status=el('div','sj-status');center.append(stockbar,rivers,status);
 const own=el('section','sj-own'),ownhand=el('div','sj-ownhand'),controls=el('div','sj-controls');
 const bubble=el('div','sj-bubble');bubble.hidden=true;bubble.setAttribute('aria-live','polite');
 const modal=el('div','sj-modal'),panel=el('div','sj-panel');modal.append(panel);
 const anchors={stock,dora,own:ownhand},seats=[],riverLabels=[],riverCounts=[];
 function identity(i,area){const id=el('div','sj-identity'),av=el('span','sj-avatar',nm(i).slice(0,1)),name=el('span','sj-name',nm(i)),scoreWrap=el('span','sj-seat-score'),stick=el('i','sj-stick'),score=el('span','','40');scoreWrap.append(stick,score);id.append(av,name);if(i===H){id.append(scoreWrap);area.append(id);}else{area.append(id,scoreWrap);}try{const a=ctx.avatar?.(i,24);if(a?.nodeType===1){av.replaceChildren(a);paintCardUiPortrait(area,a);}}catch{}seats[i]={area,name,score};}
 for(let k=1;k<N;k++){const i=(H+k)%N,p=el('section','sj-player'),hand=el('div','sj-handback');identity(i,p);p.append(hand);people.append(p);anchors['hand-'+i]=hand;}
 identity(H,own);own.append(ownhand,controls);
 for(let k=1;k<=N;k++){const i=(H+k)%N,p=el('section','sj-river'),title=el('div','sj-river-label'),label=el('span','',nm(i)),count=el('span','','0'),tiles=el('div','sj-river-tiles');title.append(label,count);p.append(title,tiles);rivers.append(p);anchors['river-'+i]=tiles;tiles.dataset.sjSeat=String(i);riverLabels[i]=label;riverCounts[i]=count;}
 root.append(head,people,center,own,bubble,modal);
 function addLog(t){logs.push(t);if(logs.length>180)logs.shift();}
 const display=ctx.dialogue?.createDisplay?.({readMs:ctx.readMs,onChange:(seat,line)=>{if(dead)return;if(line){dialogueSeat=seat;bubble.textContent=nm(seat)+' · '+line;bubble.hidden=false;}else if(dialogueSeat===seat){bubble.hidden=true;dialogueSeat=null;}}});
 function speak(seat,key,eventId,targetSeat){if(ctx.players[seat]?.human||ctx.players[seat]?.remote)return;try{const opts={eventId,...(targetSeat===undefined?{}:{targetSeat})};const line=ctx.dialogue?.say?.(seat,key,opts);if(line){addLog(nm(seat)+' : '+line);display?.show(seat,line);}}catch{}}
 const sound=id=>{try{fx?.sfx?.(id);}catch{}};
 const scene=(name,opts)=>{try{const p=fx?.play?.(name,opts);p?.catch?.(()=>{});}catch{}};
 const resolveArt=key=>{const [g,n='1']=key.split(':');return (ctx.artAt?.(g)??ctx.art?.(g))?.[Number(n)-1]??null;};
 const bg=resolveArt('bg:1');if(typeof bg==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(bg))root.style.backgroundImage='linear-gradient(#153d3055,#153d3055),url("'+bg+'")',root.style.backgroundSize='cover';
 const kit=createTileKit(root,{definitions,backArt:'back:1',resolveArt,motion:fxPrefs.motion,onIntent:({tileId,revision})=>{if(!s||dead||modalKind||revision!==s.revision||!canAct()||s.phase!=='discard')return;const id=Number(tileId.split(':').at(-1));if(!legal().includes('discard:'+id))return;selected=selected===id?null:id;sound('ui.tap');render();},onImpact:({kind})=>{if(kind!=='draw'&&kind!=='discard')sound(kind==='shuffle'?'card.shuffle':kind==='reveal'?'reveal':'tile.place');}});
 let cutOverlay=null,cutTimer=null,cutFxScope=null;const cutSeen=new Set();
 const safeArt=u=>typeof u==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u)?u:null;
 const cutArt=kind=>safeArt(resolveArt('cutin:'+CUTINS[kind].slot));
 const cutFx=n=>safeArt(resolveArt('cutfx:'+n))??new URL('./assets/fx/'+CUT_FX[n-1],import.meta.url).href;
 const closeCut=()=>{if(cutTimer!==null){win.clearTimeout(cutTimer);cutTimer=null;}cutFxScope?.releaseScope?.();cutFxScope=null;cutOverlay?.remove();cutOverlay=null;modal.inert=false;};
 function cutImage(parent,src,cls,label){
  const img=el('img',cls);img.alt='';img.draggable=false;
  img.hidden=true;img.addEventListener('load',()=>{img.hidden=false;label.hidden=true;},{once:true});
  img.addEventListener('error',()=>{img.remove();label.hidden=false;},{once:true});parent.append(img);img.src=src;return img;
 }
 function showCut(kind,last,art){
  const spec=CUTINS[kind],pref=fxPrefs.cutscene;
  if(!art||!motionOK()||pref==='off'||(pref==='first'&&cutSeen.has(kind)))return false;
  closeCut();cutSeen.add(kind);
  const layer=el('div','sj-cutin');layer.dataset.kind=kind;layer.setAttribute('role','dialog');layer.setAttribute('aria-label',spec.text);
  const duration=Math.round(spec.duration/(fxPrefs.speed||1));
  layer.style.setProperty('--sj-cut-duration',duration+'ms');layer.style.setProperty('--sj-cut-color',spec.color);
  for(const n of spec.fx){const f=el('div','sj-cut-fx');f.dataset.fx=String(n);f.style.setProperty('--sj-mask','url("'+cutFx(n)+'")');layer.append(f);}
  const content=el('div','sj-cut-content'),label=el('div','sj-cut-label',spec.text);content.append(label);cutImage(content,art,'sj-cut-img',label);
  if(last.wins.length)content.append(el('div','sj-cut-winner',last.wins.map(w=>nm(w.seat)+' +'+w.received+'점').join(' · ')));
  layer.append(content,btn('건너뛰기',closeCut,{primary:true}));layer.lastElementChild.classList.add('sj-cut-skip');
  root.append(layer);cutOverlay=layer;modal.inert=true;cutFxScope=ctx.fx?.scope?.(layer)||null;
  const id='sj:'+s.revision+':cut:'+kind;
  fx?.sfx?.(kind==='draw'?'round.end':kind==='ron'?'cut.impact':kind==='yakuman'?'win.sting':'fx.sparkle',{eventId:id});
  const impact=cutFxScope||fx;
  if(kind==='draw'){impact?.burst?.(content,{kind:'smoke',color:'#c8d9df',n:5,spread:40,dur:450});}
  else {
    fx?.buzz?.(kind==='yakuman'?[35,30,65]:24,{eventId:id});
    if(kind==='ron'){impact?.ring?.(content,{color:spec.color,power:1.15});impact?.burst?.(content,{kind:'spark',color:['#ff5b49','#fff0cf'],n:10,spread:54,dur:420});}
    if(kind==='tsumo'){impact?.ring?.(content,{color:spec.color,power:.95});impact?.burst?.(content,{kind:'star',color:['#5fe1ae','#e7fff3'],n:8,spread:38,dur:480});}
    if(kind==='yakuman'){impact?.ring?.(content,{color:spec.color,power:1.45});impact?.burst?.(content,{kind:'star',color:['#ffd76a','#fff3bb'],n:20,spread:80,dur:750});}
  }
  cutTimer=win.setTimeout(closeCut,duration);return true;
 }
 let resultKit=null,flight=null,flightUntil=0;const zoomMotions=new Set();
 const stopFlight=(complete=false)=>{if(flight){const f=flight;flight=null;f.anim?.cancel();f.target.classList.remove('sj-inflight');f.ghost.remove();if(complete)f.land();}flightUntil=0;};
 const fxCall=(name,...args)=>{try{const p=fx?.[name]?.(...args);p?.catch?.(()=>{});}catch{}};
 function tileSource(move,seat){
  if(move==='draw')return stock.lastElementChild?.getBoundingClientRect()??stock.getBoundingClientRect();
  if(!move.startsWith('discard:'))return null;
  const a=seat===H?ownhand:anchors['hand-'+seat],id=token(Number(move.slice(8)));
  const tile=seat===H?[...a.children].find(t=>t.dataset.sjId===id):a.lastElementChild;
  return tile?.getBoundingClientRect()??a.getBoundingClientRect();
 }
 function flyTile(event){
  if(event?.kind!=='draw'&&event?.kind!=='discard')return;
  stopFlight(true);const draw=event.kind==='draw',a=draw?(event.seat===H?ownhand:anchors['hand-'+event.seat]):anchors['river-'+event.seat];
  const target=[...a.children].find(t=>t.dataset.sjId===event.tileId);
  const land=()=>{if(dead)return;sound(draw?'card.draw':'card.slam');if(!draw&&motionOK()&&target?.isConnected){fxCall('ring',target,{color:'#efd49a',power:.8});fxCall('dust',target,{color:'#c7b47d',n:5,spread:30});fxCall('buzz',event.seat===H?15:7);}};
  if(!motionOK()||!target?.animate||!event.source||!target.isConnected){land();return;}
  // Replace only the active tile's common FLIP; other tiles keep Tile Kit motion.
  for(const anim of target.getAnimations())anim.cancel();
  const r=target.getBoundingClientRect(),src=event.source,rr=root.getBoundingClientRect();
  if(!r.width||!r.height||!src.width||!src.height){land();return;}
  const ghost=doc.createElement('div');ghost.className='ba-tile-v1 sj-flight';ghost.dataset.face=target.dataset.face;ghost.dataset.kind=event.kind;ghost.setAttribute('aria-hidden','true');
  ghost.style.cssText='left:'+(r.left-rr.left)+'px;top:'+(r.top-rr.top)+'px;width:'+r.width+'px;height:'+r.height+'px;--ba-tile-width:'+r.width+'px;--ba-tile-edge:'+target.style.getPropertyValue('--ba-tile-edge');
  const body=target.querySelector('.ba-tile-v1__body').cloneNode(true);
  body.style.transform='translate(-50%,-50%) rotate('+(draw?0:parseFloat(target.style.getPropertyValue('--sj-angle'))||0)+'deg)';
  ghost.append(body);root.append(ghost);target.classList.add('sj-inflight');
  const dx=src.left+src.width/2-r.left-r.width/2,dy=src.top+src.height/2-r.top-r.height/2;
  const start=Math.max(.35,Math.min(1.45,src.width/r.width)),dur=(draw?390:340)/(fxPrefs.speed||1),arc=draw?20:26;
  const transform=(x,y,scale,angle)=>'translate('+x+'px,'+y+'px) scale('+scale+') rotate('+angle+'deg)';
  if(!draw)sound('card.slide');
  const anim=ghost.animate([
   {transform:transform(dx,dy,start,draw?-18:10),opacity:1},
   {transform:transform(dx*.48,dy*.48-arc,Math.max(1,start)*1.10,draw?12:-12),offset:.52},
   {transform:transform(0,0,1.10,0),offset:.86},
   {transform:transform(0,0,1,0)}
  ],{duration:dur,easing:'cubic-bezier(.22,.65,.24,1)',fill:'both'});
  const current={anim,ghost,target,land};flight=current;flightUntil=win.performance.now()+dur;
  anim.onfinish=()=>{if(flight!==current)return;flight=null;flightUntil=0;ghost.remove();target.classList.remove('sj-inflight');land();};
  anim.oncancel=()=>{if(flight===current){flight=null;flightUntil=0;ghost.remove();target.classList.remove('sj-inflight');}};
 }
 const stopZoom=()=>{for(const a of [...zoomMotions])a.cancel();zoomMotions.clear();};
 const motionOK=()=>fxPrefs.motion&&!doc.hidden&&!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const visibility=()=>{if(doc.hidden){stopFlight();stopZoom();closeCut();}};
 function fitRivers(){
  if(!s||dead)return [];
  const max=root.clientWidth>=700?64:46,min=root.clientWidth>=700?22:17,changes=[];
  for(let i=0;i<N;i++){
   const a=anchors['river-'+i],before=Number(a.dataset.tileWidth)||0;
   const size=riverTileWidth(s.rivers[i].length,a.clientWidth,a.clientHeight,max,min);
   if(size!==before){a.style.setProperty('--sj-river-size',size+'px');a.dataset.tileWidth=String(size);if(before>size)changes.push({anchor:a,ratio:Math.min(1.12,before/size)});}
  }
  return changes;
 }
 function zoomRivers(changes,event){
  if(!motionOK()){stopZoom();return;}
  if(!event||!changes.length)return;
  stopZoom();
  for(const {anchor,ratio} of changes)for(const tile of anchor.children){
   if(tile.dataset.sjId===event.tileId)continue;
   const body=tile.querySelector('.ba-tile-v1__body');if(!body?.animate)continue;
   const a=body.animate([{scale:String(ratio)},{scale:'1'}],{duration:180,easing:'ease-out'});
   zoomMotions.add(a);a.onfinish=a.oncancel=()=>zoomMotions.delete(a);
  }
 }
 doc.addEventListener('visibilitychange',visibility);
 const token=id=>'r'+s.round+':'+id;
 const front=(id,opts={})=>({id:token(id),face:'front',definitionId:'face-'+slotFor(id),...opts});
 const back=(id,pose='standing')=>({id,face:'back',pose});
 function decorate(parent,items){
  const buttons=[...parent.children].filter(x=>x.classList.contains('ba-tile-v1'));
  for(const [i,b] of buttons.entries()){const t=items[i];if(!t)continue;b.dataset.sjId=t.id;
   b.dataset.drawn=String(t.face==='front'&&s?.drawn!==null&&t.id===token(s.drawn)&&parent===ownhand);
   b.dataset.latest=String(t.face==='front'&&lastDiscard!==null&&t.id===token(lastDiscard)&&parent!==ownhand);
   if(parent.dataset.sjSeat!==undefined&&t.face==='front'){
    const p=scatterFor(s.round,Number(parent.dataset.sjSeat),i,Number(t.id.split(':').at(-1)));
    b.style.setProperty('--sj-angle',p.angle+'deg');b.style.setProperty('--sj-x',p.x+'%');b.style.setProperty('--sj-y',p.y+'%');
   }
   if(parent===stock&&t.face==='back'){
    const p=scatterFor(s.round,7,i,i);
    b.style.setProperty('--sj-angle',p.angle+'deg');b.style.setProperty('--sj-x',(p.x*.65)+'%');b.style.setProperty('--sj-y',(p.y*.55)+'%');
   }
   const face=b.querySelector('.ba-tile-v1__face');if(t.face!=='front'||!face)continue;
   const slot=Number(t.definitionId.slice(5)),oldSvg=face.querySelector('.sj-fallback');if(!oldSvg){const f=fallback(doc,slot);const img=face.querySelector('img');face.insertBefore(f,img??null);if(img){const sync=()=>{f.style.visibility=img.isConnected&&img.complete&&img.naturalWidth>0?'hidden':'visible';};img.addEventListener('load',sync,{once:true});img.addEventListener('error',()=>{f.style.visibility='visible';},{once:true});sync();}}
  }
 }
 function fit(){if(dead)return;const top=Math.max(0,root.getBoundingClientRect().top),h=Math.max(240,(win.visualViewport?.height??win.innerHeight)-top);root.style.setProperty('--sj-height',Math.floor(h)+'px');}
 function resize(){stopFlight();fit();fitRivers();}
 function btn(text,fn,{primary=false,disabled=false}={}){const b=el('button',primary?'sj-primary':'',text);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
 function clearResult(){closeCut();resultKit?.destroy();resultKit=null;}
 function open(kind){modalKind=kind;modal.hidden=false;panel.replaceChildren();}
 function closeModal(){if(modalKind==='setup'||modalKind==='result')return;modalKind=null;modal.hidden=true;panel.replaceChildren();schedule();}
 function showHelp(){if(!s||modalKind)return;open('help');panel.append(el('h3','','화료 규칙'),el('p','','같은 숫자 3개(2점) 또는 연속된 3개(1점)로 두 조합을 만든다. 발·중은 같은 패로만 조합한다.'),el('p','','적패·도라 각 1점, 탕야오 1점, 챤타 2점. 역만은 별도 보너스. 기본 화료는 5점 이상, 친은 화료 후 2점 추가.'),el('p','','자기 버림패와 같은 종류의 패로 론할 수 없다. 쯔모는 직접 뽑아 완성, 론은 남의 버림패로 완성.'),btn('닫기',closeModal));}
 function showLog(){if(!s||modalKind)return;open('log');panel.append(el('h3','','진행 기록'),...logs.slice().reverse().map(t=>el('div','sj-logline',t)),btn('닫기',closeModal));}
 logBtn.addEventListener('click',showLog);helpBtn.addEventListener('click',showHelp);
 function showSetup(){open('setup');panel.append(el('h3','','대전 방식 선택'),el('p','',N+'인 · 각 40점 · 마작패 44개'),btn('정식 대전 · 친 4바퀴',()=>start('standard'),{primary:true}),btn('입문 · 화료 2점부터',()=>start('beginner')),btn('빠른 대전 · 친 1바퀴',()=>start('quick')));}
 function start(mode){if(dead||s||guest)return;s=R.newGame({players:ctx.players,options:{mode},rng:ctx.rng});ctx.rememberRematchOptions?.({mode});if(host)net.publish(s);modalKind=null;modal.hidden=true;panel.replaceChildren();addLog('대전 시작 · '+N+'인');render();schedule();}
 function showResult(animateResult=true){
  if(!s?.last||resultRound===s.round)return;resultRound=s.round;clearResult();open('result');
  const last=s.last,kind=last.kind==='ron'?'론':last.kind==='tsumo'?'쯔모':'유국',yak=last.wins.some(w=>w.detail.yakuman);
  const mine=last.wins.find(w=>w.seat===H),hero=el('section','sj-win-hero');
  hero.dataset.kind=yak?'yakuman':last.kind;hero.dataset.mine=String(!!mine);
  const cutKind=yak?'yakuman':last.kind,art=cutArt(cutKind),title=el('div','sj-win-title',CUTINS[cutKind].text);
  hero.append(title);if(art)cutImage(hero,art,'sj-hero-art',title);
  if(last.wins.length){hero.append(el('div','sj-win-sub',last.wins.map(w=>nm(w.seat)).join(' · ')+(yak?' · '+kind:'')+' 화료'));if(mine)hero.append(el('div','sj-win-score','+'+mine.received+'점'));else hero.append(el('div','sj-win-sub',last.wins.map(w=>'+'+w.received+'점').join(' / ')));}
  panel.append(hero);
  if(animateResult&&motionOK()&&hero.animate&&last.kind!=='draw'){hero.animate([{opacity:.4,transform:'scale(.91)'},{opacity:1,transform:'scale(1.025)',offset:.72},{opacity:1,transform:'scale(1)'}],{duration:yak?520:360,easing:'ease-out'});}
  const shown=animateResult&&showCut(cutKind,last,art);
  if(!animateResult||shown){}else if(last.kind==='draw')scene('roundEnd',{text:'유국',eventId:'sj-'+s.revision+'-settle'});
  else if(mine||yak){scene('win',{el:hero,text:yak?'역만!':kind+'!',sub:last.wins.map(w=>nm(w.seat)).join(' · '),eventId:'sj-'+s.revision+'-settle'});if(yak)fxCall('shakeScreen',6,280);}
  else{scene('roundEnd',{text:kind+'!',sub:last.wins.map(w=>nm(w.seat)).join(' · '),color:last.kind==='ron'?'#ffb18b':'#ffe2a0',eventId:'sj-'+s.revision+'-settle'});fxCall('shockwave',hero,{color:'#efc477',power:1.25});fxCall('burst',hero,{kind:'star',color:'#ffdc85',n:14,spread:75});fxCall('buzz',24);}
  const za={},zones=[];
  for(const w of last.wins){const row=el('section','sj-result-row'),hand=el('div','sj-result-hand'),key='winner-'+w.seat;row.append(el('div','',nm(w.seat)+' · '+w.detail.score+'점'+(w.seat===last.dealer?' + 친 2점':'')+' / 수령 '+w.received+'점'),hand,el('div','',w.detail.meldPoints.map(p=>p===1?'슌쯔 1':'커쯔 2').join(' + ')+' · '+w.detail.bonuses.map(b=>(bonusNames[b.key]??b.key)+' '+b.points).join(' + ')));panel.append(row);za[key]=hand;zones.push({id:key,tiles:w.detail.groups.flat().map((id,i)=>({...front(id),id:key+':'+i}))});}
  const delta=last.delta.map((v,i)=>nm(i)+' '+(v>=0?'+':'')+v+' → '+s.scores[i]).join(' / ');panel.append(el('p','',delta),guest?el('span','','방장 진행 대기'):btn(s.round+1>=s.roundLimit?'최종 결과':'다음 국',()=>act('next',true),{primary:true}));
  if(zones.length){resultKit=createTileKit(panel,{definitions,resolveArt,motion:false});resultKit.setView({revision:0,zones},{anchors:za,animate:false});for(const z of zones)decorate(za[z.id],z.tiles);}
 }
 let standingTurn=null;function render(event=null,animateResult=true){
  if(dead||!s)return;fit();
  const v=guest?s:R.viewFor(s,H),moves=v.moves;const turn=s.over||v.phase==='result'||v.phase==='ron'?null:v.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}const roundIndex=s.round%s.n,wind=Math.floor(s.round/s.n);
  roundLabel.textContent=(s.mode==='quick'?'빠른':s.mode==='beginner'?'입문':'정식')+' · '+(names[wind]??'동')+' '+(roundIndex+1)+'국 / '+s.roundLimit;
  stockLabel.textContent='남은 패 '+v.stockCount;
  const zones=[{id:'stock',tiles:Array.from({length:Math.min(12,v.stockCount)},(_,i)=>back('stock-'+s.round+'-'+i,'flat'))},{id:'dora',tiles:[front(v.dora)]}];
  for(let i=0;i<N;i++){
   const p=seats[i];p.area.dataset.turn=String(v.turn===i&&v.phase!=='result');p.name.textContent=nm(i)+(v.dealer===i?' · 친':'');
   riverLabels[i].textContent=nm(i)+(v.dealer===i?' · 친':'');riverCounts[i].textContent=String(v.rivers[i].length);
   if(ctx.numberMotion?.bind)ctx.numberMotion.bind(p.score,'sj-score-'+i,v.scores[i],{tier:'standard',semanticRole:'score-total',minDigits:1,popup:false,animate:!!event||v.phase==='result'});else p.score.textContent=String(v.scores[i]);
   zones.push({id:'river-'+i,tiles:v.rivers[i].map(id=>front(id))});
   if(i!==H)zones.push({id:'hand-'+i,tiles:Array.from({length:v.handCounts[i]},(_,k)=>back('masked-'+s.round+'-'+i+'-'+k))});
  }
  let hand=v.hands[H].filter(id=>id!==v.drawn).sort((a,b)=>R.typeOf(a)-R.typeOf(b)||a-b);if(v.drawn!==null&&v.hands[H].includes(v.drawn))hand.push(v.drawn);
  zones.push({id:'own',tiles:hand.map(id=>front(id,{pose:'standing',selectable:!modalKind&&canAct()&&moves.includes('discard:'+id),selected:id===selected}))});
  const zoomChanges=fitRivers();
  root.dataset.motion=String(fxPrefs.motion);kit.setMotion(fxPrefs.motion);kit.setView({revision:v.revision,zones},{anchors,event,animate:!!event,presentedTileIds:event?.source&&motionOK()?[event.tileId]:[]});for(const z of zones)decorate(anchors[z.id],z.tiles);
  if(event?.kind==='shuffle'){stopFlight();stopZoom();}else{zoomRivers(zoomChanges,event);flyTile(event);}
  controls.replaceChildren();
  if(v.over){status.textContent='대전 종료';controls.append(btn('최종 결과',finish,{primary:true}));return;}
  if(v.phase==='result'){status.textContent='국 정산';showResult(animateResult);return;}
  if(!canAct()){status.textContent=lost?'연결 끊김':waiting?'행동 확인 중':nm(v.turn)+(v.phase==='ron'?' · 론 확인 중':' · 차례');controls.append(btn('상대 차례',()=>{},{disabled:true}));return;}
  if(v.phase==='draw'){status.textContent='내 차례 · 패를 뽑으세요';controls.append(btn('패 뽑기',()=>act('draw'),{primary:true}));}
  else if(v.phase==='discard'){status.textContent=selected===null?'버릴 패를 선택하세요':R.tileLabel(selected)+' · 버리기 확인';if(moves.includes('tsumo'))controls.append(btn('쯔모!',()=>act('tsumo'),{primary:true}));controls.append(btn('선택 패 버리기',()=>act('discard:'+selected),{primary:!moves.includes('tsumo'),disabled:selected===null}));}
  else if(v.phase==='ron'){status.textContent=nm(v.pending.from)+'의 '+R.tileLabel(v.pending.tile)+' · 론 확인';if(moves.includes('ron')){controls.append(btn('론!',()=>act('ron'),{primary:true}),btn('패스',()=>act('pass')));}else{status.textContent='화료 불가 · 자동 확인';controls.append(btn('자동 확인',()=>{},{disabled:true}));}}
 }
 const dragStyle=el('style');dragStyle.textContent='.g-suzume-jong .sj-ownhand .ba-tile-v1:not(:disabled){touch-action:none;cursor:grab}.g-suzume-jong .sj-river-tiles.sj-drag-target{outline:3px solid #e9c978;outline-offset:-2px;border-radius:5px}';root.append(dragStyle);
 const dragAllowed=()=>!!s&&!dead&&!done&&!modalKind&&!s.over&&canAct()&&s.phase==='discard';
 const dragTargets=t=>dragAllowed()&&legal().includes('discard:'+t.id)?[{seat:H}]:[];
 const dragMaster=BoardDrag.mount(root,{
  selector:'.sj-ownhand .ba-tile-v1[data-sj-id]',keyboard:false,enabled:dragAllowed,revision:()=>s?.revision,anchor:'center',touchLift:25,
  source:n=>{const id=Number(n.dataset.sjId.split(':').at(-1));return dragTargets({id}).length?{id,label:R.tileLabel(id)}:null},
  ghost:(t,n)=>{const g=el('div');g.style.cssText='width:100%;height:100%;display:grid;place-items:center;background:#f3e6b7;border:2px solid #aa8f61;border-radius:5px;box-shadow:inset 0 -5px 0 #beae79;overflow:hidden';const face=n.querySelector('.ba-tile-v1__face');if(face){const c=face.cloneNode(true);c.style.cssText='position:relative;width:100%;height:100%;display:grid;place-items:center';for(const im of c.querySelectorAll('img,svg'))im.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;'+(im.style.visibility==='hidden'?'visibility:hidden':'');g.append(c)}else g.textContent=R.tileLabel(t.id);return g},
  target:p=>{const n=BoardDrag.hitDOM(rivers,p,'[data-sj-seat]');return n?{seat:+n.dataset.sjSeat}:null},
  targets:dragTargets,key:a=>String(a.seat),validate:(t,a)=>a.seat===H&&dragTargets(t).length>0,
  preview:(t,a,v)=>{anchors['river-'+H].classList.toggle('sj-drag-target',!!a&&v.ok&&a.seat===H)},
  commit:(t,a)=>{if(a.seat!==H||!dragTargets(t).length)return false;const before=s.revision;act('discard:'+t.id);return guest?waiting:s.revision!==before}
 });
 function finish(){if(done||dead||!s?.over)return;const result=guest?net.result:R.result(s);if(!result)return;done=true;ctx.standingAvatars?.finish(result);const won=result.ranking.find(p=>p.seat===H)?.rank===1;scene(won?'win':'lose',{el:root,text:'대전 종료',eventId:'sj-finish'});Promise.resolve(ctx.finish(result)).catch(()=>{});}
 function schedule(){if(timer!==null){win.clearTimeout(timer);timer=null;}if(guest||dead||done||!s||s.over||(!host&&modalKind)||s.phase==='result')return;const moves=R.legalMoves(s),seat=s.turn,rev=s.revision;const forced=s.phase==='ron'&&moves.length===1&&moves[0]==='pass';if(remote(seat)&&!forced||seat===H&&!forced)return;
  const ms=forced?45:s.phase==='draw'?220:s.phase==='discard'?380:160;
  timer=win.setTimeout(()=>{timer=null;if(dead||done||(!host&&modalKind)||!s||s.revision!==rev||s.turn!==seat||remote(seat)&&!forced)return;const move=forced?'pass':botChoose(s,ctx.players[seat]?.traits,ctx.rng).move;act(move,true);},Math.max(5,ctx.delay?.(ms)??ms,!forced&&motionOK()?flightUntil-win.performance.now()+30:0));
 }
 function act(move,automatic=false,fromRemote=false){
  if(guest){if(dead||done||modalKind||!canAct()||!legal().includes(move)||move==='next')return false;waiting=net.move({action:move});render();return waiting}
  if(dead||done||!s||s.over||(!automatic&&!fromRemote&&s.turn!==H)||!R.legalMoves(s).includes(move))return false;
  if(host&&remote(s.turn)&&!fromRemote&&move!=='next'&&!(automatic&&s.phase==='ron'&&R.legalMoves(s).length===1&&move==='pass'))return false;
  if(modalKind&&!(modalKind==='result'&&move==='next')&&!host)return false;
  if(timer!==null){win.clearTimeout(timer);timer=null;}
  const seat=s.turn;const source=tileSource(move,seat);selected=null;
  if(move==='draw'||move.startsWith('discard:')||move==='next'||move==='tsumo'||move==='ron')stopFlight(true);
  R.applyMove(s,move,ctx.rng);
  const eid='sj-'+s.revision;let event=null;
  if(move==='draw'&&s.phase==='discard')event={id:eid,kind:'draw',seat,source,tileId:seat===H?token(s.drawn):'masked-'+s.round+'-'+seat+'-'+(s.hands[seat].length-1)};
  if(move.startsWith('discard:')){lastDiscard=Number(move.slice(8));event={id:eid,kind:'discard',tileId:token(lastDiscard),seat,source};addLog(nm(seat)+' · '+R.tileLabel(lastDiscard)+' 버림');speak(seat,'discard',eid);}
  if(move==='next'){clearResult();modalKind=null;modal.hidden=true;panel.replaceChildren();lastDiscard=null;if(!s.over){event={id:eid,kind:'shuffle'};addLog('다음 국 · 친 '+nm(s.dealer));}}
  if(s.phase==='result'&&s.last&&resultRound!==s.round){
   const r=s.last;addLog((r.kind==='draw'?'유국':r.kind==='ron'?'론':'쯔모')+' · '+r.wins.map(w=>nm(w.seat)+' +'+w.received).join(', '));
   if(r.kind==='ron'&&r.discarder!==null)speak(r.discarder,'deal-in',eid,r.wins[0]?.seat);
   for(const w of r.wins)speak(w.seat,w.detail.yakuman?'yakuman':r.kind==='ron'?'win-ron':'win-tsumo',eid+'-'+w.seat);
   if(r.kind==='draw')speak(r.dealer,'draw-end',eid);
   stopFlight(true);
  }
  render(event);if(host)net.publish(s);if(s.over){finish();return true;}schedule();return true;
 }
 win.addEventListener('resize',resize);win.visualViewport?.addEventListener('resize',resize);fit();
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&s&&s.turn===seat&&typeof m?.action==='string'&&m.action!=='next'&&act(m.action,false,true)===true),net.on('lost',()=>{if(!dead&&s){render();schedule()}}),net.on('restored',()=>{if(!dead&&s){render();schedule()}}));}
 if(guest){modal.hidden=true;offs.push(net.on('view',(v,rev)=>{if(dead||rev<lastRev)return;const old=s,contiguous=!!old&&rev===lastRev+1&&v.revision===old.revision+1;let event=null;
  if(contiguous&&old.round===v.round){
    const seat=old.turn,added=v.rivers[seat]?.length===old.rivers[seat]?.length+1;
    if(added){const id=v.rivers[seat].at(-1),source=tileSource('discard:'+id,seat);lastDiscard=id;event={id:'sj-'+v.revision,kind:'discard',seat,source,tileId:token(id)};}
    else if(v.stockCount===old.stockCount-1&&v.phase==='discard'&&v.handCounts[seat]===old.handCounts[seat]+1){const source=tileSource('draw',seat);const tileId=seat===H&&v.drawn!=null?token(v.drawn):seat!==H?'masked-'+v.round+'-'+seat+'-'+(v.handCounts[seat]-1):null;if(tileId)event={id:'sj-'+v.revision,kind:'draw',seat,source,tileId};}
  }
  if(event)stopFlight(true);lastRev=rev;waiting=false;lost=!!net.lost;selected=null;dragMaster.cancel();if(v.phase==='result'&&modalKind&&modalKind!=='result'){modalKind=null;modal.hidden=true;panel.replaceChildren();}if(v.phase!=='result'&&modalKind==='result'){clearResult();modalKind=null;modal.hidden=true;panel.replaceChildren();}s=v;render(event,contiguous)}),net.on('reject',()=>{waiting=false;render()}),net.on('lost',()=>{lost=true;waiting=false;dragMaster.cancel();render()}),net.on('end',()=>finish()),net.on('takeover',()=>render()),net.on('restored',()=>render(null,false)));render(null,false);}
 else showSetup();
 const cardUi=attachCardUiPreset(root,'suzume-jong',{defaultPreset:2,css:SJ_PARTY_CSS});
 return {destroy(){if(dead)return;dead=true;cardUi.dispose();offs.forEach(off=>off());dragMaster.destroy();if(timer!==null)win.clearTimeout(timer);timer=null;stopFlight();stopZoom();doc.removeEventListener('visibilitychange',visibility);display?.dispose();clearResult();kit.destroy();fx?.releaseScope?.();win.removeEventListener('resize',resize);win.visualViewport?.removeEventListener('resize',resize);root.remove();}};
}
export default {meta,newGame:R.newGame,currentSeat:R.currentSeat,isOver:R.isOver,legalMoves:R.legalMoves,applyMove:R.applyMove,botChoose,result:R.result,viewFor:R.viewFor,mount};

const SJ_PARTY_CSS=`

.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] :is(.sj-player,.sj-own):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(155deg,#ffffff18,#142b3040 54%,#09171c60),var(--ba-card-ui-portrait,none) right center / var(--ba-card-ui-portrait-size,auto 95%) no-repeat!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-player[data-turn=true]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){outline:2px solid #ffd989;outline-offset:-2px}
.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-center:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border-color:transparent!important;box-shadow:none!important}

.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-avatar{border-radius:6px;background:transparent}
.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-avatar>.av:is(.ba-profile-standing,[data-ba-standing]){background-size:contain!important;border-radius:0!important}
@media(max-width:700px) and (orientation:portrait){
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-people{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-player{grid-column:span 2;gap:2px;padding:3px}
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-player:only-child{grid-column:2/6}
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-people:has(.sj-player:nth-child(2):last-child) .sj-player,.g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-people:has(.sj-player:nth-child(4):last-child) .sj-player{grid-column:span 3}
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-center{padding:2px;gap:4px}
 .g-suzume-jong.g-suzume-jong[data-card-ui-preset="2"] .sj-own{padding:3px}
}

`;
