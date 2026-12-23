import {attachCardUiPreset,paintCardUiPortrait} from '../../sdk/src/card-ui-presets.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import * as E from './ohanami-engine.js';
import {createCardRenderer} from '../../sdk/src/card-renderer.js';
import {createCardHand} from '../../sdk/src/card-hand.js';
import {computeCardLayout} from '../../sdk/core/card-layout.js';
export * from './ohanami-engine.js';
const kinds=['water','plant','stone','sakura'];
const types={water:['물','≈','#b9dfeb'],plant:['식물','♣','#c3d9ac'],stone:['바위','◆','#d5d2cd'],sakura:['벚꽃','✿','#f0c3d3']};
const label=n=>types[E.kind(n)][0]+' '+n;
// Preserve the original installed JSON order: variant 1 (all four kinds), then 2, then 3.
export function artSlotsFor(n){const k=E.kind(n),i=kinds.indexOf(k),ordinal=E.deck().slice(0,n).filter(x=>E.kind(x)===k).length-1;return {motif:(ordinal%3)*4+i+1,symbol:i+1,frame:i+1};}
export function makeDefinitions(hasArt=()=>false){return E.deck().map(n=>{const k=E.kind(n),[name,icon,color]=types[k],a=artSlotsFor(n),layers=[];
 if(hasArt('face',a.motif)){
 layers.push({id:'fullface',kind:'art',rect:[0,0,1,1],art:{group:'face',slot:a.motif}});
 layers.push({id:'number',kind:'number',rect:[.10,.085,.30,.095],value:n});
 return {id:'ohanami-'+n,aspect:{width:58,height:90},renderer:'layers',label:name+' '+n,layers,fallback:{label:name,color}};
 }
 if(hasArt('frame',a.frame))layers.push({id:'frame',kind:'art',rect:[0,0,1,1],art:{group:'frame',slot:a.frame}});
 if(hasArt('motif',a.motif))layers.push({id:'motif',kind:'art',rect:[.055,.21,.89,.76],art:{group:'motif',slot:a.motif}});
 else layers.push({id:'motif-fallback',kind:'icon',rect:[.12,.32,.76,.50],text:icon});
 layers.push({id:'number',kind:'number',rect:[.075,.027,.56,.15],value:n});
 if(hasArt('symbol',a.symbol))layers.push({id:'corner',kind:'art',rect:[.69,.029,.24,.145],art:{group:'symbol',slot:a.symbol}});
 else layers.push({id:'corner',kind:'icon',rect:[.69,.029,.24,.145],text:icon});
 return {id:'ohanami-'+n,aspect:{width:58,height:90},renderer:'layers',label:name+' '+n,layers,fallback:{label:name,color}};
});}
// Presentation-only projection: use the same scoring function as settlement.
export function scorePreview(garden,round,cards=[],dest=[]){
 const g=garden.map(a=>a.slice()),rows=[],byRound=[0,0,0];
 for(let i=0;i<cards.length;i++){
  const n=cards[i],k=E.kind(n),before=E.count(g)[k],discard=dest[i]===-1;
  const delta=[0,0,0];
  if(!discard){const prior=[1,2,3].map(r=>E.points(g,r));g[0].push(n);
   for(let r=round;r<=3;r++){delta[r-1]=E.points(g,r)-prior[r-1];byRound[r-1]+=delta[r-1];}}
  rows.push({card:n,kind:k,before,after:before+(discard?0:1),discard,placed:i<dest.length&&!discard,delta,total:delta.reduce((a,b)=>a+b,0)});
 }
 return {rows,byRound,total:byRound.reduce((a,b)=>a+b,0),counts:E.count(g)};
}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=n=>'ohanami-'+n, viewCard=(n,selectable=false)=>({id:id(n),definitionId:id(n),face:'front',selectable});
export function mount(container,ctx){
 const root=document.createElement('section');root.className='ohanami-v2';container.append(root);
 const style=document.createElement('style');style.textContent=
 '.ohanami-v2{box-sizing:border-box;width:100%;max-width:1020px;margin:auto;height:var(--oh-h,100dvh);padding:5px 5px max(5px,env(safe-area-inset-bottom));background:#e6dac2 var(--oh-bg,none) center/cover;color:#233a30;font:14px system-ui,sans-serif;overflow:hidden;position:relative;display:flex;flex-direction:column;isolation:isolate}'+
 '.ohanami-v2 *{box-sizing:border-box}.ohanami-v2 button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}.ohanami-v2 button:disabled{opacity:.42;cursor:default}.ohanami-v2 .oh-body{display:flex;flex-direction:column;flex:1;min-height:0;gap:4px;position:relative}'+
 '.ohanami-v2 .oh-head{display:flex;align-items:center;justify-content:space-between;gap:6px;background:#fff9eaeF;border-radius:7px;padding:5px 48px 5px 8px;min-height:38px;flex:none;font-weight:800}.ohanami-v2 .oh-progress{font-size:12px;white-space:nowrap}.ohanami-v2 .oh-head-score{font-size:17px;white-space:nowrap}'+
 '.ohanami-v2 .oh-opponents{display:grid;grid-template-columns:repeat(var(--oh-opp),minmax(0,1fr));gap:4px;flex:none}.ohanami-v2 .oh-opp{background:#fffaf0ed;border:1px solid #b7b09a;border-radius:7px;min-width:0;padding:5px 4px;display:grid;gap:3px;position:relative}.ohanami-v2 .oh-opp-top{display:flex;align-items:center;gap:3px;min-width:0}.ohanami-v2 .oh-avatar{display:inline-flex;width:22px;height:22px;flex:none;overflow:hidden;border-radius:50%;align-items:center;justify-content:center}.ohanami-v2 .oh-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:700;flex:1}.ohanami-v2 .oh-opp-score{font-weight:800;white-space:nowrap;font-size:12px}.ohanami-v2 .oh-ranges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px}.ohanami-v2 .oh-range{background:#e9e9d8;border-radius:3px;font-size:10px;font-variant-numeric:tabular-nums;line-height:1.3;text-align:center;white-space:nowrap;overflow:hidden;padding:2px 0}.ohanami-v2 .oh-range b{display:block;font-size:10px}.ohanami-v2 .oh-counts{display:flex;justify-content:space-between;gap:2px;white-space:nowrap;font-size:11px;font-weight:700}.ohanami-v2 .oh-count{display:inline-flex;align-items:center;gap:1px;min-width:0}.ohanami-v2 .oh-count img{width:13px;height:13px;object-fit:contain}.ohanami-v2 .oh-own-counts{background:#fff9edeb;border-radius:5px;padding:3px 8px;flex:none;align-items:center;font-size:13px}.ohanami-v2 .oh-own-counts img{width:17px;height:17px}'+
 '.ohanami-v2 .oh-gardens{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;flex:1;min-height:0;max-height:none}.ohanami-v2 .oh-column{min-width:0;min-height:0;display:flex;flex-direction:column;gap:3px;padding:4px;border:1px solid #b5b9a1;border-radius:8px;background:#f0edda var(--oh-mat,none) center/100% 100%}.ohanami-v2 .oh-column-title{display:flex;justify-content:space-between;align-items:center;gap:2px;flex:none;font-size:11px;font-weight:800;color:#38523e}.ohanami-v2 .oh-column-title small{font-size:10px;font-weight:600}.ohanami-v2 .oh-dest{flex:none;border:1px dashed #9caa91;background:#fffdf3b0;border-radius:5px;height:32px;min-height:32px;font-size:11px;font-weight:700;white-space:nowrap;padding:2px}.ohanami-v2 .oh-dest[hidden]{display:block!important;visibility:hidden;pointer-events:none}.ohanami-v2 .oh-dest:not(:disabled){background:#d8f0bf;border:2px solid #39794c;color:#184622;min-height:32px}.ohanami-v2 .oh-stack{position:relative;flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-gutter:stable}.ohanami-v2 .oh-pile{position:relative;width:100%;min-height:0}.ohanami-v2 .oh-pile-slot{position:absolute;top:0;left:0}.ohanami-v2 .oh-empty{position:absolute;inset:0;display:grid;place-items:center;font-size:10px;color:#66755d;pointer-events:none}.ohanami-v2 .oh-garden-new .ba-card-body{outline:2px solid #6da15d;outline-offset:-2px}'+
 '.ohanami-v2 .oh-hand-area{flex:none;min-height:0;display:flex;flex-direction:column;background:#fff7e650;border-radius:6px}.ohanami-v2 .oh-hand-status{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 6px;background:#fffaf0ed;border-radius:5px;font-size:12px;font-weight:700;flex:none;min-height:24px}.ohanami-v2 .oh-hand-status strong{color:#17613c}.ohanami-v2 .oh-hand{min-width:0;width:100%;position:relative;height:var(--oh-hand-h,120px)}.ohanami-v2 .oh-hand[data-tight=true] .oh-number-layer{left:2%!important;width:42%!important;justify-items:start;padding-left:2px;font-size:clamp(11px,20cqw,17px)}.ohanami-v2 .oh-hand[data-tight=true] .oh-corner-layer{left:5%!important;top:23%!important;width:29%!important;height:17%!important}.ohanami-v2 .ba-card-hand{position:relative;width:100%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}.ohanami-v2 .ba-card-hand-content{position:relative;min-width:100%;isolation:isolate}.ohanami-v2 .ba-card-hand-item{position:absolute;display:block;margin:0;padding:0;min-height:0;border:0;background:none!important;overflow:visible;box-shadow:none}.ohanami-v2 .ba-card-hand-item>.ba-card{position:absolute;left:50%;top:50%;pointer-events:none}.ohanami-v2 .ba-card-hand-item.ba-card-hand-selected{outline:3px solid #116b43!important;outline-offset:-2px;border-radius:7px}.ohanami-v2 .ba-card-hand-item.ba-card-hand-selected:after{content:attr(data-oh-order);position:absolute;bottom:2px;left:2px;display:grid;place-items:center;width:23px;height:23px;border-radius:50%;background:#126940;color:white;font-size:14px;font-weight:900;border:2px solid white;z-index:5;box-shadow:0 1px 3px #0005;pointer-events:none}.ohanami-v2 .ba-card-hand-item.ba-card-hand-selected>.ba-card{margin-top:-8px;filter:drop-shadow(0 0 2px #116b43)!important}.ohanami-v2 .ba-card-hand-item.oh-active{outline:3px solid #116b43!important;outline-offset:-2px;border-radius:7px}.ohanami-v2 .ba-card-hand-item.oh-done{opacity:.48}.ohanami-v2 .ba-card-hand-item:focus-visible{outline:3px solid #116b43;outline-offset:-2px}'+
 '.ohanami-v2 .ba-card{position:relative;display:block;width:100%;aspect-ratio:58/90;container-type:inline-size;pointer-events:none;isolation:isolate}.ohanami-v2 .ba-card-body{position:absolute;inset:0;width:100%;height:100%;transform:none;overflow:hidden;border-radius:6%;background:var(--ba-card-color,#eee7d9);color:#21382c;border:1px solid #819381;box-shadow:0 2px 3px #0002;isolation:isolate}.ohanami-v2 .ba-card-fallback{position:absolute;inset:0;display:grid;place-items:center}.ohanami-v2 .ba-card-fallback[hidden]{display:none}.ohanami-v2 .ba-card-layer{position:absolute;display:grid;place-items:center;overflow:hidden;line-height:1;font-weight:800;white-space:nowrap;font-size:clamp(10px,19cqw,28px)}.ohanami-v2 .ba-card-layer-number{font-size:clamp(12px,23cqw,30px);z-index:2}.ohanami-v2 .ba-card-image{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.ohanami-v2 .oh-motif-fallback{font-size:clamp(22px,48cqw,68px)}'+
 '.ohanami-v2 .oh-actions{display:flex;gap:4px;flex:none;margin-top:auto}.ohanami-v2 .oh-actions button,.ohanami-v2 .oh-review button,.ohanami-v2 .oh-help button{min-height:44px;border:1px solid #98a58f;border-radius:7px;background:#fffaf0;color:#263f32;padding:4px 6px;font-size:12px;font-weight:750}.ohanami-v2 .oh-actions button{flex:1;min-width:0}.ohanami-v2 .oh-actions .oh-primary,.ohanami-v2 .oh-review .oh-primary{background:#315e44;color:#fff;border-color:#315e44}.ohanami-v2 .oh-actions .oh-help-button{flex:0 0 44px}.ohanami-v2 .oh-review{flex:none;height:calc(var(--oh-hand-h,120px) + 72px);overflow:auto;display:flex;flex-direction:column;justify-content:center;background:#fffaf0ed;padding:6px;border-radius:7px;font-size:12px}.ohanami-v2 .oh-review p{margin:2px 0}.ohanami-v2 .oh-review button{width:100%;flex:none;margin-top:auto}.ohanami-v2 .oh-help{position:absolute;inset:0;z-index:300;background:#fffaf0;border-radius:8px;padding:12px;overflow:auto}.ohanami-v2 .oh-help img{max-width:min(100%,300px);display:block;margin:8px auto}.ohanami-v2 .oh-help p{font-size:13px}.ohanami-v2 .oh-help h3{margin:8px 0}'+
 '@media(min-width:720px) and (min-height:500px){.ohanami-v2{padding:8px}.ohanami-v2 .oh-opponents{gap:8px}.ohanami-v2 .oh-opp{padding:6px}.ohanami-v2 .oh-name{font-size:13px}.ohanami-v2 .oh-ranges .oh-range{font-size:12px}.ohanami-v2 .oh-gardens{max-height:none}.ohanami-v2 .oh-column{padding:6px}.ohanami-v2 .oh-head{min-height:42px}}';
 style.textContent+='.ohanami-v2 .oh-digit-number{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:0;min-width:0;min-height:0;overflow:hidden;pointer-events:none}.ohanami-v2 .oh-digit-number img{display:block;flex:0 1 auto;height:100%;width:auto;max-width:calc(100% / var(--oh-digit-count));object-fit:contain}.ohanami-v2.oh-custom-digits .oh-hand[data-tight=true] .oh-number-layer{background:#fff9e8f2;border-radius:5%;padding:0!important}.ohanami-v2 .oh-hand[data-tight=true] .oh-digit-number{justify-content:flex-start}';
 style.textContent+=MOBILE_PORTRAIT_CSS;
 style.textContent+='.ohanami-v2 .oh-fullface .oh-number-layer,.ohanami-v2 .oh-hand[data-tight=true] .oh-fullface .oh-number-layer,.ohanami-v2.oh-custom-digits .oh-hand[data-tight=true] .oh-fullface .oh-number-layer{left:10%!important;top:8.5%!important;width:30%!important;height:9.5%!important;box-sizing:border-box;overflow:hidden;min-width:0;min-height:0;background:none!important;border:0!important;border-radius:0!important;padding:0!important;box-shadow:none!important;justify-items:center;font-size:clamp(6px,12cqw,22px);line-height:1}.ohanami-v2 .oh-fullface .oh-digit-number,.ohanami-v2 .oh-hand[data-tight=true] .oh-fullface .oh-digit-number{display:flex;justify-content:center;align-items:center;width:100%;height:100%;gap:0;overflow:hidden}.ohanami-v2 .oh-fullface .oh-digit-number img{display:block;width:33.333333%;max-width:33.333333%;height:100%;flex:0 0 33.333333%;object-fit:contain}.ohanami-v2 .oh-fullface .ba-card-body{border:0}';
 style.textContent+=`.ohanami-v2 .oh-hand-area{position:relative}.ohanami-v2 .oh-preview{position:absolute;bottom:calc(100% + 5px);left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 12px);z-index:25;background:#fffaf0f5;border:1px solid #b8aa8c;border-radius:9px;box-shadow:0 3px 12px #0003;padding:6px 9px;color:#253d30;font-size:12px;line-height:1.35;pointer-events:none}.ohanami-v2 .oh-preview[hidden],.ohanami-v2 .oh-score-detail[hidden]{display:none!important}.ohanami-v2 .oh-preview-line{display:flex;align-items:center;justify-content:space-between;gap:12px}.ohanami-v2 .oh-preview-sub{font-size:11px;color:#536354}.ohanami-v2 .oh-preview-total{border-top:1px solid #d2c7ad;margin-top:4px;padding-top:4px;font-weight:800}.ohanami-v2 .oh-own-counts{position:relative}.ohanami-v2 .oh-own-counts button.oh-count{border:0;background:none;padding:0;min-height:20px;font-weight:700;font-size:inherit;line-height:1;cursor:pointer}.ohanami-v2 .oh-score-detail{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:30;padding:9px;background:#fffaf0;border:1px solid #b8aa8c;border-radius:8px;box-shadow:0 3px 12px #0003;font-size:12px;white-space:normal;line-height:1.45}.ohanami-v2 .oh-score-detail button{float:right;border:0;background:transparent;font-size:14px;min-width:28px;min-height:28px}.ohanami-v2 .oh-score-detail strong{font-size:14px}`;
 style.textContent+=`.ohanami-v2 .oh-hand-status:has(.oh-score-inline){white-space:nowrap;overflow:hidden;gap:4px}.ohanami-v2 .oh-place-value{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:11px}.ohanami-v2 .oh-score-inline{flex:none;white-space:nowrap;font-size:12px}.ohanami-v2 .oh-own-counts button.oh-count:disabled{opacity:1;cursor:default}`;
 style.textContent+="\n.ohanami-v2 .oh-opp{position:relative}.ohanami-v2 .oh-speech{position:absolute;left:2px;right:2px;top:100%;z-index:25;max-height:3.2em;overflow:hidden;pointer-events:none;background:#f8edce;color:#30281c;border-radius:5px;padding:3px 5px;font-size:11px;line-height:1.35;box-shadow:0 2px 6px #0005}\n";root.append(style);
 const body=document.createElement('div');body.className='oh-body';root.append(body);
 let scoreDetail=null;
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',offs=[],remote=seat=>host&&net.isRemote(seat),choices=new Map();let waiting=guest&&!!net.view.submitted,lost=!!net?.lost,lastRev=guest?net.rev:-1,finished=false;
 let s=guest?net.view:E.newGame({players:ctx.players,rng:ctx.rng}),me=guest?net.seat:ctx.players.find(p=>p.human)?.seat??0,selected=[],dest=[],phase='pick',review=null,dead=false,busy=false,bots=[],logs=[],helpOpen=false,hand=null,handles=[],observer=null,lastHeight=0,lastWidth=0;
 const fx=ctx.fx?.scope?.(root),owned=[],cache=new Map();
 function artUrl(group,slot=1){const key=group+':'+slot;if(cache.has(key))return cache.get(key);let u=(ctx.artAt?.(group)??ctx.art?.(group))?.[slot-1]??null;if(typeof u==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u)){try{const i=u.indexOf(','),mime=u.slice(5,i).split(';')[0],bytes=Uint8Array.from(atob(u.slice(i+1)),x=>x.charCodeAt(0));u=URL.createObjectURL(new Blob([bytes],{type:mime}));owned.push(u);}catch{u=null;}}else u=null;cache.set(key,u);return u;}
 const fullFrames=[1,2,3,4].every(i=>!!artUrl('frame',i));
 const digitUrls=Array.from({length:10},(_,i)=>artUrl('digit',i+1)),hasDigits=digitUrls.every(Boolean),baseNumbers=ctx.numbers??ctx.numberKit??null;
 // Game-local digit images: the shared card renderer still owns every number layer.
 const cardNumbers=hasDigits?{render(value,options){const text=String(value);if(!/^\d+$/.test(text))return baseNumbers?.render?.(value,options);const el=root.ownerDocument.createElement('span');el.className='oh-digit-number';el.setAttribute('role','img');el.setAttribute('aria-label',text);el.style.setProperty('--oh-digit-count',String(text.length));for(const ch of text){const img=root.ownerDocument.createElement('img');img.src=digitUrls[+ch];img.alt='';img.draggable=false;el.append(img);}return el;}}:baseNumbers;
 if(hasDigits)root.classList.add('oh-custom-digits');
 // V1 packs contain only a neutral frame. Never tint it or treat it as a blue frame.
 const defs=makeDefinitions((g,i)=>g==='frame'?fullFrames&&!!artUrl(g,i):!!artUrl(g,i));
 const definitions=new Map(defs.map((d,i)=>[i+1,d]));
 for(const [group,prop] of [['bg','--oh-bg'],['garden-base','--oh-mat']]){const u=artUrl(group);if(u)root.style.setProperty(prop,'url("'+u+'")');}
 const renderer=createCardRenderer({document:root.ownerDocument,definitions:defs,backs:[{id:'common',aspect:{width:58,height:90},art:artUrl('back')?{group:'back',slot:1}:null,label:'비공개 카드'}],numbers:cardNumbers,resolveArt:ref=>artUrl(ref.group,ref.slot),onError:e=>console.warn('Ohanami card renderer',e)});
 const decorated={render(v){const h=renderer.render(v);if(v.face==='front'){const n=Number(v.definitionId.slice(8)),d=definitions.get(n),ls=h.element.querySelectorAll('.ba-card-layer');d?.layers.forEach((l,i)=>{if(l.id==='motif-fallback')ls[i]?.classList.add('oh-motif-fallback');if(l.id==='number')ls[i]?.classList.add('oh-number-layer');if(l.id==='corner')ls[i]?.classList.add('oh-corner-layer');if(l.id==='fullface')h.element.classList.add('oh-fullface');});}return h;}};
 const play=(name,args)=>{try{return Promise.resolve(fx?.play?.(name,args)).catch(()=>{});}catch{return Promise.resolve();}};
 const name=i=>esc(ctx.players[i]?.name??('AI '+i));
 const speechLines=new Map();
 function paintSpeech(seat,text){if(dead)return;const target=body.querySelector('[data-oh-opp="'+seat+'"]');if(!target)return;target.querySelector('.oh-speech')?.remove();if(text){const b=document.createElement('span');b.className='oh-speech';b.dataset.uiRole='bubble-speech';b.textContent=text;target.append(b);}}
 const speechDisplay=ctx.dialogue?.createDisplay?.({onChange:(seat,line)=>{if(line)speechLines.set(seat,line);else speechLines.delete(seat);paintSpeech(seat,line);},readMs:ctx.readMs});
 function speak(seat,key,eventId){if(guest||seat===me||ctx.players[seat]?.human||ctx.players[seat]?.remote||remote(seat))return;const line=ctx.dialogue?.say?ctx.dialogue.say(seat,key,{eventId,fallback:key}):ctx.say?.(seat,key);if(typeof line==='string'&&line){speechDisplay?.show(seat,line);if(host)net.note('say',{seat,t:line});}}
 if(guest)offs.push(net.on('note',(type,d)=>{if(type==='say'&&Number.isInteger(d?.seat)&&ctx.players[d.seat]&&!ctx.players[d.seat].human&&!ctx.players[d.seat].remote&&typeof d.t==='string')speechDisplay?.show(d.seat,d.t.slice(0,80));}));
 
 function precommit(){
 if(net){if(host&&!s.over)for(let i=0;i<s.players.length;i++)if(i!==me&&!remote(i)&&!choices.has(i)){
  const p=ctx.players[i],snapshot={...s,players:s.players.map((q,j)=>j===i?{...q,characterId:p?.characterId??q.characterId}:q)};
  choices.set(i,E.botChoose(snapshot,p?.traits,ctx.rng,{seat:i}).move);
 }return;}
 bots=s.players.map((_,i)=>i===me?null:E.botChoose(s,ctx.players[i]?.traits,ctx.rng,{seat:i}).move);
 }
 const canChoose=()=>!waiting&&!lost&&!s.over;
 function refreshDraft(){if(host)net.refreshState({...s,netReadySeats:[...choices.keys()]});}
 function finishNetwork(){if(dead||finished||!s.over)return;const r=guest?net.result:E.result(s);if(!r)return;finished=true;ctx.standingAvatars?.finish(r);ctx.finish(r);}
 function resolveDraft(){
  if(!host||s.over||choices.size!==s.players.length)return;
  // Apply existing rule actions in their original seat order, only after collection.
  const round=s.round,turn=s.turn;
  for(let i=0;i<s.players.length;i++)E.applyMove(s,choices.get(i));
  choices.clear();waiting=false;selected=[];dest=[];phase='pick';review=s.last.settlement;helpOpen=false;
  logs.push('R'+round+' · '+(turn+1)+'턴: '+s.last.placed.map((a,i)=>name(i)+' '+(a.join(', ')||'배치 없음')).join(' / '));
  if(!s.over)precommit();
  net.publish({...s,netReadySeats:[...choices.keys()]});render();gardenFx();
 }
 function submitDraft(seat,m){
  if(!host||s.over||!Number.isInteger(seat)||seat<0||seat>=s.players.length||choices.has(seat)||!E.validate(s,seat,m))return false;
  choices.set(seat,{cards:m.cards.slice(),dest:m.dest.slice()});if(seat===me)waiting=true;
  refreshDraft();resolveDraft();if(!s.over)render();return true;
 }
 function draftGarden(){const g=s.gardens[me].map(a=>a.slice());dest.forEach((d,i)=>E.put(g,selected[i],d));return g;}
 function clearGardenCards(){for(const h of handles)h.dispose();handles=[];}
 function clearCards(){hand?.dispose();hand=null;clearGardenCards();}
 function fit(){if(dead)return;const v=window.visualViewport,bottom=v?v.offsetTop+v.height:window.innerHeight,top=root.getBoundingClientRect().top;const h=Math.max(0,Math.floor(bottom-top)),w=root.clientWidth;if(h===lastHeight&&w===lastWidth)return;lastHeight=h;lastWidth=w;root.style.setProperty('--oh-h',h+'px');root.style.setProperty('--oh-hand-h',handLimit()+'px');if(hand)hand.setLayout(handLayout());layoutPiles();}
 function handSize(){const w=lastWidth||root.clientWidth||360,h=lastHeight||window.innerHeight;return Math.max(42,Math.min(84,Math.floor((w-12)*.19),Math.floor(h*.105),Math.max(42,w-232)));}
 function handLimit(){return Math.ceil(handSize()*90/58)+14;}
 function handLayout(){const holder=body.querySelector('.oh-hand'),w=holder?.clientWidth||Math.max(0,(lastWidth||root.clientWidth)-16),n=phase==='pick'?s.hands[me].length:selected.length,size=handSize(),step=n>1?Math.min(size,(w-6-size)/(n-1)):size,tight=n>1&&size*n+4*(n-1)+6>w;if(holder)holder.dataset.tight=String(tight);return {mode:tight?'overlap':'row',minCardPx:size,preferredCardPx:size,gap:tight?0:4,padding:3,lift:8,minHitPx:24,overlap:Math.max(.05,Math.min(1,step/size))};}
 function layoutPiles(){if(dead)return;for(const stack of body.querySelectorAll('.oh-stack')){const pile=stack.querySelector('.oh-pile'),nodes=pile?[...pile.children]:[],n=nodes.length;if(!n){if(pile)pile.style.height='0px';continue;}const W=stack.clientWidth,H=stack.clientHeight;if(!W||!H)continue;
 const pref=Math.max(24,Math.min(104,W-4,Math.floor((lastHeight||window.innerHeight)*.145))),cardH=pref*90/58,minStep=Math.max(24,Math.ceil(cardH*.20)),step=n>1?Math.max(minStep,Math.min(cardH*.60,(H-cardH-2)/(n-1))):cardH;const r=computeCardLayout(nodes.map(x=>({id:x.dataset.ohFace,aspect:58/90,selectable:false})),{width:W,height:H},{mode:'column',preferredCardPx:pref,minCardPx:pref,overlap:Math.max(.05,Math.min(1,step/cardH)),minHitPx:minStep,gap:0,padding:1,lift:0});pile.style.height=Math.ceil(r.height)+'px';r.items.forEach((b,i)=>{Object.assign(nodes[i].style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px',zIndex:String(b.z)});});}}
 function countsHtml(g,own=false){const c=E.count(g);return '<div class="oh-counts '+(own?'oh-own-counts':'')+'">'+kinds.map((k,i)=>(own?'<button type="button" class="oh-count" data-score-kind="'+k+'" '+(phase==='place'?'disabled ':'')+'aria-expanded="false" aria-label="'+types[k][0]+' '+c[k]+'장 점수 계산">':'<span class="oh-count" title="'+types[k][0]+'">')+(artUrl('symbol',i+1)?'<img src="'+artUrl('symbol',i+1)+'" alt="'+types[k][0]+'">':types[k][1])+' '+c[k]+(own?'</button>':'</span>')).join('')+(own?'<div class="oh-score-detail" hidden></div>':'')+'</div>';}
 function showScoreDetail(){const el=body.querySelector('.oh-score-detail');if(!el)return;for(const b of body.querySelectorAll('[data-score-kind]'))b.setAttribute('aria-expanded',String(b.dataset.scoreKind===scoreDetail));el.hidden=!scoreDetail||phase==='place';if(el.hidden){el.innerHTML='';return;}const k=scoreDetail,g=draftGarden(),n=E.count(g)[k],r=review?review.round:s.round,first=review?r+1:r,unit=k==='water'?3:k==='plant'?4:k==='stone'?7:0,eligible=k==='water'?1:k==='plant'?2:3;let lines=[];
 if(k==='sakura'){lines.push('현재 '+n+'장 · 최종 '+E.pink(n)+'점');lines.push('1장 추가 시 '+(n+1)+'장 · +'+(E.pink(n+1)-E.pink(n))+'점');lines.push('2장 추가 시 '+(n+2)+'장 · +'+(E.pink(n+2)-E.pink(n))+'점');lines.push('15장부터 최대 120점');}
 else{lines.push('현재 '+n+'장 · 정산당 '+unit+'점/장');for(let t=first;t<=3;t++)lines.push(t+'R 정산 '+(t>=eligible?n*unit:0)+'점');if(first>3)lines.push('모든 정산 완료');}
 el.innerHTML='<button type="button" data-score-close aria-label="점수 설명 닫기">×</button><strong>'+types[k][0]+' 점수 계산</strong>'+lines.map(x=>'<div>'+x+'</div>').join('');
 }
 function refreshPreview(){const el=body.querySelector('.oh-preview');if(!el)return;el.hidden=phase!=='pick'||!selected.length||!!review||helpOpen;if(el.hidden){el.innerHTML='';return;}const p=scorePreview(s.gardens[me],s.round,selected,dest);
 el.innerHTML=p.rows.map(x=>'<div class="oh-preview-line"><b style="color:#284638">'+types[x.kind][1]+' '+types[x.kind][0]+' '+x.card+'</b><strong>+'+x.total+'점</strong></div><div class="oh-preview-sub">'+(x.discard?'버림 · 0점':(x.placed?'배치 · ':'예상 · ')+(x.kind==='sakura'?x.before+'→'+x.after+'장 · '+E.pink(x.before)+'→'+E.pink(x.after)+'점':x.delta.map((v,i)=>v? (i+1)+'R +'+v:'').filter(Boolean).join(' · ')))+'</div>').join('')+(selected.length>1?'<div class="oh-preview-line oh-preview-total"><span>'+(phase==='confirm'?'배치 확정 시':'배치 시 예상 합계')+'</span><strong>+'+p.total+'점</strong></div>':'');
 }
 function oppHtml(i){return '<div class="oh-opp" data-oh-opp="'+i+'"><div class="oh-opp-top"><span class="oh-avatar" data-oh-avatar="'+i+'"></span><span class="oh-name">'+name(i)+'</span><span class="oh-opp-score" data-oh-score="'+i+'">'+s.scores[i]+'점</span></div>'+countsHtml(s.gardens[i])+'<div class="oh-ranges">'+s.gardens[i].map(g=>'<span class="oh-range">'+(g.length?'<b>'+g[0]+'</b><b>'+g[g.length-1]+'</b>'+g.length+'장':'<b>—</b><b>—</b>0장')+'</span>').join('')+'</div></div>';}
 function status(){
 if(!canChoose()&&!review)return '다른 참가자의 선택을 기다리는 중';
 if(phase==='pick')return '손패에서 두 장 선택 <strong>'+selected.length+'/2</strong>';
 const p=scorePreview(s.gardens[me],s.round,selected,dest);
 if(phase==='place'){const x=p.rows[dest.length];return '<span class="oh-place-value">배치 '+esc(label(x.card))+(x.kind==='sakura'?' · '+x.before+'→'+x.after+'장':'')+' <b>+'+x.total+'점</b></span><strong class="oh-score-inline">합계 +'+p.total+'점</strong>';}
 return '<span class="oh-place-value">배치 완료'+(dest.includes(-1)?' · 버림 '+dest.filter(d=>d===-1).length+'장':'')+'</span><strong class="oh-score-inline">확정 +'+p.total+'점</strong>';
 }
 function updateSelection(){hand?.setSelection(selected.map(id));for(const el of body.querySelectorAll('.ba-card-hand-item')){const n=Number(el.dataset.handId.slice(8)),i=selected.indexOf(n);if(i>=0)el.dataset.ohOrder='✓'+(i+1);else delete el.dataset.ohOrder;}
 const st=body.querySelector('.oh-hand-status');if(st)st.innerHTML=status();const b=body.querySelector('[data-pick]');if(b)b.disabled=selected.length!==2||busy||!canChoose();const cl=body.querySelector('[data-clear]');if(cl)cl.disabled=!selected.length||busy||!canChoose();refreshPreview();}
 function activate(n){if(dead||busy||review||helpOpen||!canChoose()||phase!=='pick')return;scoreDetail=null;showScoreDetail();if(selected.includes(n))selected=selected.filter(x=>x!==n);else if(selected.length<2)selected.push(n);else return;try{fx?.sfx?.('ui.tap');}catch{}updateSelection();}
 let standingPhase=null;function render(){if(dead)return;const mood=s.over||review||busy?0:2;if(mood!==standingPhase){standingPhase=mood;ctx.standingAvatars?.set(me,mood);}if(s.over){const res=guest?net.result:E.result(s);if(res)ctx.standingAvatars?.finish(res);}
  // Retain the hand and keyed card handles while updating surrounding panels.
  // Round settlement is the only path without a hand.
  const previous=hand&&!review?body.querySelector('.oh-hand'):null;
  const previousScroll=previous?.querySelector('.ba-card-hand');
  const scrollLeft=previousScroll?.scrollLeft??0,scrollTop=previousScroll?.scrollTop??0;
  const focused=previous?.contains(document.activeElement)?document.activeElement:null;
  const focusId=focused?.closest('.ba-card-hand-item')?.dataset.handId;
  if(previous){previous.remove();clearGardenCards();}else clearCards();
  const garden=draftGarden(),active=phase==='place'?selected[dest.length]:null,round=review?review.round:s.round,turn=review||s.over?5:s.turn+1,opps=s.players.map((_,i)=>i).filter(i=>i!==me),disabled=busy?' disabled':'';root.style.setProperty('--oh-hand-h',handLimit()+'px');
 body.innerHTML='<div class="oh-head"><span class="oh-own-name"><span class="oh-avatar" data-oh-avatar="'+me+'"></span>내 정원</span><span class="oh-progress">'+round+'R · '+turn+'/5 '+(round===2?'←':'→')+'</span><span class="oh-head-score" data-oh-score="'+me+'">'+s.scores[me]+'점</span></div>'+
 '<div class="oh-opponents" style="--oh-opp:'+opps.length+'">'+opps.map(oppHtml).join('')+'</div>'+countsHtml(garden,true)+
 '<div class="oh-gardens">'+garden.map((g,i)=>{const live=active!=null&&!review,low=live&&(!g.length||active<g[0]),high=live&&(!g.length||active>g[g.length-1]);return '<section class="oh-column"><div class="oh-column-title"><span>정원 '+(i+1)+'</span><small>'+g.length+'장</small></div><button class="oh-dest" data-dest="'+i+'" '+(!live?'hidden':'')+' '+(!low||busy?'disabled':'')+'>'+(g.length?'＋ '+g[0]+' 미만':'＋ 새 정원')+'</button><div class="oh-stack"><div class="oh-pile">'+g.map(n=>'<div class="oh-pile-slot '+(selected.slice(0,dest.length).includes(n)?'oh-garden-new':'')+'" data-oh-face="'+n+'"></div>').join('')+'</div>'+(!g.length?'<span class="oh-empty">빈 정원</span>':'')+'</div><button class="oh-dest" data-dest="'+i+'" '+(!live||!g.length?'hidden':'')+' '+(!high||busy?'disabled':'')+'>＋ '+(g.at(-1)??'')+' 초과</button></section>';}).join('')+'</div>'+
 (review?'<div class="oh-review"><strong>'+review.round+'라운드 정산</strong>'+review.gained.map((p,i)=>'<p>'+name(i)+' +'+p+'점 / '+review.scores[i]+'점</p>').join('')+'<button data-ui-role="button-primary" class="oh-primary" data-next'+disabled+'>'+(s.over?'최종 결과':'다음 라운드')+'</button></div>':
 '<div class="oh-hand-area"><div class="oh-preview" role="status" aria-live="polite" hidden></div><div class="oh-hand-status">'+status()+'</div><div class="oh-hand"></div></div><div class="oh-actions">'+(phase==='pick'?'<button data-ui-role="button-secondary" data-clear>선택 취소</button><button data-ui-role="button-primary" data-pick class="oh-primary">2장 선택 완료</button>':phase==='place'?'<button data-ui-role="button-secondary" data-reset'+disabled+'>다시 선택</button><button data-ui-role="button-danger" data-discard'+disabled+'>버리기</button><button data-ui-role="button-secondary" data-swap '+(dest.length||busy?'disabled':'')+'>순서 변경</button>':'<button data-ui-role="button-secondary" data-reset'+disabled+'>배치 수정</button><button data-ui-role="button-primary" class="oh-primary" data-confirm'+disabled+'>배치 확정</button>')+'<button data-ui-role="button-secondary" class="oh-help-button" data-help aria-label="규칙 및 기록"'+disabled+'>?</button></div>')+
 (helpOpen?'<aside class="oh-help" role="dialog" aria-label="규칙 및 기록"><button data-ui-role="button-secondary" data-help>닫기</button>'+(artUrl('logo')?'<img src="'+artUrl('logo')+'" alt="OHANAMI">':'')+'<h3>점수 규칙 · 플레이 기록</h3><p>물 매 라운드 3점 / 식물 2·3라운드 4점 / 바위 3라운드 7점 / 벚꽃 최종 누적 (최대 120점)</p>'+logs.slice(-15).reverse().map(x=>'<p>'+x+'</p>').join('')+'</aside>':'');
 for(const slot of body.querySelectorAll('[data-oh-face]')){const h=decorated.render(viewCard(+slot.dataset.ohFace));handles.push(h);slot.append(h.element);}
 if(ctx.avatar)for(const el of body.querySelectorAll('[data-oh-avatar]')){try{const a=ctx.avatar(+el.dataset.ohAvatar,22);if(a?.nodeType===1){el.replaceChildren(a);paintCardUiPortrait(el.closest('.oh-opp')||el.closest('.oh-head'),a);}}catch{}}
 for(const [seat,line] of speechLines)paintSpeech(seat,line);
 if(ctx.numberMotion?.bind)for(const el of body.querySelectorAll('[data-oh-score]'))ctx.numberMotion.bind(el,'ohanami-score-'+el.dataset.ohScore,s.scores[+el.dataset.ohScore],{tier:'standard',semanticRole:'score-total',minDigits:3,suffix:'점',popup:false});
 let holder=body.querySelector('.oh-hand');if(holder){
   if(previous&&hand){holder.replaceWith(previous);holder=previous;hand.setLayout(handLayout());}
   else hand=createCardHand(holder,{renderer:decorated,layout:handLayout(),heightLimit:handLimit,selection:'multi',maxSelection:2,order:'locked',onActivate:e=>activate(+e.id.slice(8)),onError:e=>console.warn('Ohanami hand',e)});
   hand.setCards((phase==='pick'?s.hands[me]:selected).map(n=>viewCard(n,phase==='pick'||phase==='place'&&n===selected[dest.length])));
   for(const el of holder.querySelectorAll('.ba-card-hand-item')){const n=+el.dataset.handId.slice(8),i=selected.indexOf(n);el.classList.toggle('oh-done',phase!=='pick'&&i>=0&&i<dest.length);el.classList.toggle('oh-active',phase==='place'&&i===dest.length);if(phase!=='pick')delete el.dataset.ohOrder;}
   if(phase==='pick')updateSelection();else hand.setSelection([]);
   if(previousScroll){previousScroll.scrollLeft=scrollLeft;previousScroll.scrollTop=scrollTop;}
   if(focusId){const target=hand.getAnchor(focusId);if(target?.tagName==='BUTTON'&&document.activeElement!==target)target.focus({preventScroll:true});}
  }else if(hand){hand.dispose();hand=null;}
 layoutPiles();refreshPreview();showScoreDetail();if(net&&!canChoose()&&!review)for(const b of body.querySelectorAll('[data-clear],[data-pick],[data-reset],[data-swap],[data-confirm],[data-dest],[data-discard]'))b.disabled=true;}
 function anchor(n){return body.querySelector('.oh-pile-slot[data-oh-face="'+n+'"] .ba-card');}
 let gardenFxEvent='';
 function gardenFx(){const last=s.last;if(!last)return;const event='oh:'+last.round+':'+last.turn;if(gardenFxEvent===event)return;gardenFxEvent=event;
 if(!guest){const bots=ctx.players.filter(p=>!p.human&&!p.remote&&p.seat!==me&&!remote(p.seat));if(bots.length){const seat=bots[((last.round-1)*5+last.turn-1)%bots.length].seat;if(last.discardCounts?.[seat]>0)speak(seat,'bad',event);else if(last.placed?.[seat]?.length)speak(seat,'good',event);}}
 const kinds={water:'ripple',plant:'leaf',stone:'stone',sakura:'petal'};
 for(const n of last.placed[me]||[]){const el=anchor(n);if(el)void play('nature',{el,kind:kinds[E.kind(n)],power:1.2,eventId:event+':'+n});}
 for(let i=0;i<s.players.length;i++){if(i===me||!last.placed[i]?.length)continue;const el=body.querySelector('[data-oh-opp="'+i+'"] .oh-range');if(el)void play('nature',{el,kind:kinds[E.kind(last.placed[i][0])],power:.65,eventId:event+':opp:'+i});}
 }
 async function place(d){if(dead||busy||!canChoose()||phase!=='place')return;let g=draftGarden(),n=selected[dest.length];if(n==null||!E.put(g,n,d))return;const from=hand?.getAnchor(id(n))?.querySelector('.ba-card'),rect=from?fx?.rect?.(from):null,node=from?.cloneNode(true);if(node&&rect)Object.assign(node.style,{width:rect.w+'px',height:rect.h+'px',left:'0',top:'0',transform:'none'});dest.push(d);if(dest.length===2)phase='confirm';busy=true;render();try{if(rect&&node){if(d===-1)await play('discard',{from:rect,node});else{const to=anchor(n);if(to)await play('play',{from:rect,to,node,power:1});}}}finally{busy=false;if(!dead)render();}}
 async function dealFx(){const els=[...body.querySelectorAll('.oh-hand .ba-card')];if(!els.length||!fx?.on)return;const incoming=(me-(s.round===2?-1:1)+s.players.length)%s.players.length,from=s.turn===0?body.querySelector('.oh-head'):body.querySelector('[data-oh-opp="'+incoming+'"]');if(!from)return;const back=renderer.render({id:'ohanami-back-fx',face:'back',backKey:'common'}),r=els[0].getBoundingClientRect();Object.assign(back.element.style,{width:r.width+'px',height:r.height+'px'});try{await play('deal',{from,els,node:back.element,flip:true});}finally{back.dispose();}}
 async function confirm(){if(dead||busy||!canChoose()||phase!=='confirm')return;const m={cards:selected.slice(),dest:dest.slice()};if(!E.validate(s,me,m))return;if(net){if(guest){waiting=net.move(m);if(waiting){selected=[];dest=[];phase='pick';render();}}else submitDraft(me,m);return;}for(let i=0;i<s.players.length;i++)E.applyMove(s,i===me?m:bots[i]);logs.push('R'+s.last.round+' · '+s.last.turn+'턴: '+s.last.placed.map((a,i)=>name(i)+' '+(a.join(', ')||'배치 없음')).join(' / '));review=s.last.settlement;selected=[];dest=[];phase='pick';if(!s.over&&!review)precommit();busy=true;render();gardenFx();try{if(review){await play('roundEnd',{text:review.round+'라운드 정산'});if(!dead)await Promise.all(review.gained.map((amount,i)=>amount?play('score',{el:body.querySelector('[data-oh-score="'+i+'"]'),amount,power:1}):Promise.resolve()));}else await dealFx();}finally{busy=false;if(!dead)render();}}
 const dragStyle=document.createElement('style');dragStyle.textContent='.ohanami-v2 .oh-hand .oh-active{touch-action:none;cursor:grab}.ohanami-v2 .oh-drag-target{outline:3px solid #328e57!important;outline-offset:-3px}';root.append(dragStyle);
 const dragAllowed=()=>!dead&&!busy&&!review&&!helpOpen&&canChoose()&&phase==='place';
 const dragTargets=t=>{if(!dragAllowed()||t.id!==selected[dest.length])return [];return [-1,0,1,2].filter(d=>E.put(draftGarden(),t.id,d)).map(d=>({d}))};
 const dragMaster=BoardDrag.mount(root,{
  selector:'.oh-hand .oh-active[data-hand-id]',enabled:dragAllowed,revision:()=>s.round+':'+s.turn+':'+phase+':'+dest.join(','),anchor:'center',touchLift:28,
  source:n=>{const id=+n.dataset.handId.slice(8);return dragTargets({id}).length?{id,label:'카드 '+id}:null},
  ghost:(t,n)=>BoardDrag.visualClone(n.querySelector('.ba-card')||n),
  ghostSize:t=>{const r=hand?.getAnchor(id(t.id))?.querySelector('.ba-card')?.getBoundingClientRect();return r?{width:r.width,height:r.height}:null},
  target:p=>{if(BoardDrag.hitDOM(root,p,'[data-discard]'))return {d:-1};const n=BoardDrag.hitDOM(root,p,'.oh-column');return n?{d:[...body.querySelectorAll('.oh-column')].indexOf(n)}:null},
  targets:dragTargets,key:a=>String(a.d),validate:(t,a)=>dragTargets(t).some(m=>m.d===a.d),
  preview:(t,a,v)=>{body.querySelectorAll('.oh-column').forEach((n,i)=>n.classList.toggle('oh-drag-target',!!a&&v.ok&&a.d===i));body.querySelector('[data-discard]')?.classList.toggle('oh-drag-target',!!a&&v.ok&&a.d===-1)},
  commit:(t,a)=>{if(!dragTargets(t).some(m=>m.d===a.d))return false;const before=dest.length;const p=place(a.d);p.catch(e=>console.error('Ohanami drag',e));return dest.length===before+1}
 });
 root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled||dead||busy)return;
 if(b.hasAttribute('data-help')){scoreDetail=null;helpOpen=!helpOpen;render();return;}if(helpOpen)return;
 if(b.hasAttribute('data-score-kind')){if(phase==='place')return;scoreDetail=scoreDetail===b.dataset.scoreKind?null:b.dataset.scoreKind;showScoreDetail();return;}if(b.hasAttribute('data-score-close')){scoreDetail=null;showScoreDetail();return;}scoreDetail=null;showScoreDetail();
 if(b.hasAttribute('data-next')&&review){if(net){if(s.over){finishNetwork();return;}review=null;busy=false;render();return;}if(s.over){const r=E.result(s);busy=true;await play(r.ranking.find(x=>x.seat===me)?.rank===1?'win':'lose',{el:body.querySelector('.oh-head'),text:'게임 종료'});if(!dead)ctx.finish(r);return;}review=null;precommit();busy=true;render();try{await dealFx();}finally{busy=false;if(!dead)render();}return;}
 if(review||!canChoose())return;
 if(b.hasAttribute('data-clear')){selected=[];updateSelection();}
 else if(b.hasAttribute('data-pick')&&selected.length===2){phase='place';render();}
 else if(b.hasAttribute('data-dest'))await place(+b.dataset.dest);
 else if(b.hasAttribute('data-discard'))await place(-1);
 else if(b.hasAttribute('data-reset')){dest=[];phase='pick';render();}
 else if(b.hasAttribute('data-swap')&&!dest.length){selected.reverse();render();}
 else if(b.hasAttribute('data-confirm'))await confirm();});
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{fit();layoutPiles();}):null;observer?.observe(root);
 if(host){
  offs.push(net.onMove((seat,m)=>remote(seat)&&submitDraft(seat,m)),net.on('lost',()=>{if(dead||s.over)return;precommit();refreshDraft();resolveDraft();}),net.on('restored',()=>{if(dead||s.over)return;refreshDraft();render()}));
  precommit();net.publish({...s,netReadySeats:[...choices.keys()]});
 }else if(guest){
  review=s.last?.settlement??null;
  offs.push(net.on('view',(v,rev)=>{if(dead||rev<lastRev)return;const changed=rev>lastRev,old=s.last,now=v.last,consecutive=now&&(!old?now.round===1&&now.turn===1:now.round===old.round?now.turn===old.turn+1:now.round===old.round+1&&now.turn===1&&!!old.settlement);lastRev=rev;lost=!!net.lost;waiting=!!v.submitted;dragMaster.cancel();s=v;if(changed){selected=[];dest=[];phase='pick';review=s.last?.settlement??null;helpOpen=false;busy=false;}render();if(changed&&consecutive)gardenFx()}),net.on('reject',()=>{waiting=!!net.view?.submitted;selected=[];dest=[];phase='pick';render()}),net.on('lost',()=>{lost=true;dragMaster.cancel();render()}),net.on('end',()=>{finishNetwork()}),net.on('takeover',()=>render()),net.on('restored',()=>render()));
 }else precommit();
 fit();render();const cardUi=attachCardUiPreset(root,'ohanami',{defaultPreset:2,css:OH_PARTY_CSS,onChange:fit});fit();return {destroy(){dead=true;cardUi.dispose();speechDisplay?.dispose();speechLines.clear();offs.forEach(off=>off());dragMaster.destroy();observer?.disconnect();clearCards();renderer.dispose();owned.forEach(u=>URL.revokeObjectURL(u));cache.clear();window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);root.remove();}};
}
export default {...E,mount};

// MOBILE UI RESET stage 8: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.ohanami-v2.ohanami-v2{padding:4px;gap:3px;overflow:visible}
.ohanami-v2.ohanami-v2 .oh-body{gap:3px;min-height:0}
.ohanami-v2.ohanami-v2 .oh-head{min-height:34px;padding:3px 43px 3px 4px;gap:3px}
.ohanami-v2.ohanami-v2 .oh-opponents{gap:3px}
.ohanami-v2.ohanami-v2 .oh-opp{padding:3px;gap:2px;overflow:visible}
.ohanami-v2.ohanami-v2 .oh-opp-top{gap:2px}
.ohanami-v2.ohanami-v2 .oh-range{padding:1px 0}
.ohanami-v2.ohanami-v2 .oh-gardens{flex:1;min-height:128px;gap:3px}
.ohanami-v2.ohanami-v2 .oh-column{padding:3px;gap:2px}
.ohanami-v2.ohanami-v2 .oh-column-title{font-size:10px}
.ohanami-v2.ohanami-v2 .oh-dest,.ohanami-v2.ohanami-v2 .oh-dest:not(:disabled){height:44px;min-height:44px}
.ohanami-v2.ohanami-v2 .oh-dest[hidden]{height:0;min-height:0;padding:0;border:0}
.ohanami-v2.ohanami-v2 .oh-hand-status{min-height:24px;padding:3px 4px}
.ohanami-v2.ohanami-v2 .oh-actions{gap:3px}
.ohanami-v2.ohanami-v2 .oh-actions button{min-height:44px}
.ohanami-v2.ohanami-v2 .oh-review{padding:4px}
.ohanami-v2.ohanami-v2 .oh-help{overflow:auto}
}
`;

const OH_PARTY_CSS=`

.ohanami-v2.ohanami-v2[data-card-ui-preset="2"] :is(.oh-opp,.oh-head):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(145deg,#fff9e9e8,#f5e5c6d4),var(--ba-card-ui-portrait,none) right center / var(--ba-card-ui-portrait-size,auto 95%) no-repeat!important;border:0!important;border-image:none!important;border-radius:10px!important;box-shadow:inset 0 1px 1px #fff9,0 2px 0 #75593630,0 3px 5px #48351c30!important;color:#302d27}



.ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-column:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#fff9e54d!important;border:1px solid #8f9d7850!important;border-radius:9px!important;box-shadow:none!important}
.ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-hand-area{background:transparent}
.ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-hand-status{background:#fff8e6ab;border:0}
@media(max-width:700px) and (orientation:portrait){
 .ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-opponents{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}
 .ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-opp{grid-column:span 2;padding:3px}
 .ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-opp:only-child{grid-column:2/6}
 .ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-opponents:has(.oh-opp:nth-child(2):last-child) .oh-opp{grid-column:span 3}
 .ohanami-v2.ohanami-v2[data-card-ui-preset="2"] .oh-gardens{gap:4px}
}

`;
