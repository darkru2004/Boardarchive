import * as E from './ohanami-engine.js';
import {createCardRenderer} from '../src/card-renderer.js';
export * from './ohanami-engine.js';
const types={water:['물','≈','#b9dfeb'],plant:['식물','♣','#c3d9ac'],stone:['바위','◆','#d5d2cd'],sakura:['벚꽃','✿','#f0c3d3']};
const kinds=['water','plant','stone','sakura'];
export function artSlotsFor(n){const k=E.kind(n),i=kinds.indexOf(k);const ordinal=E.deck().slice(0,n).filter(x=>E.kind(x)===k).length-1;return {motif:i*3+ordinal%3+1,symbol:i+1};}
export function makeDefinitions(hasArt=()=>false){return E.deck().map(n=>{const k=E.kind(n),[name,icon,color]=types[k],slots=artSlotsFor(n),layers=[];
 if(hasArt('frame',1))layers.push({id:'frame',kind:'art',rect:[0,0,1,1],art:{group:'frame',slot:1}});
 if(hasArt('motif',slots.motif))layers.push({id:'motif',kind:'art',rect:[.06,.22,.88,.75],art:{group:'motif',slot:slots.motif}});
 else layers.push({id:'motif-fallback',kind:'icon',rect:[.14,.34,.72,.46],text:icon});
 layers.push({id:'number',kind:'number',rect:[.08,.035,.56,.15],value:n});
 if(hasArt('symbol',slots.symbol))layers.push({id:'corner',kind:'art',rect:[.68,.035,.22,.15],art:{group:'symbol',slot:slots.symbol}});
 else layers.push({id:'corner',kind:'icon',rect:[.68,.035,.22,.15],text:icon});
 return {id:'ohanami-'+n,aspect:{width:58,height:90},renderer:'layers',label:name+' '+n,layers,fallback:{label:name,color}};
});}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mount(container,ctx){
 const root=document.createElement('section');root.className='ohanami';container.append(root);
 const style=document.createElement('style');style.textContent='.ohanami{background:#eff0e5;color:#263d35;padding:12px;border-radius:12px;font:15px system-ui;max-width:960px;margin:auto;box-sizing:border-box}.ohanami *{box-sizing:border-box}.ohanami h2,.ohanami h3,.ohanami p{margin:4px 0}.ohanami button{font:inherit;color:inherit;cursor:pointer;min-height:44px;border:1px solid #84988b;border-radius:8px;background:#fffdf5}.ohanami button:disabled{opacity:.45;cursor:default}.ohanami .oh-top,.ohanami .oh-actions{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.ohanami .oh-opponents{display:flex;gap:6px;margin:8px 0}.ohanami .oh-opponents button{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.ohanami .oh-gardens{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ohanami .oh-column{background:#dbe3d4;border:1px solid #b5c3b0;border-radius:8px;min-width:0;padding:4px;text-align:center}.ohanami .oh-stack{height:clamp(156px,35dvh,310px);overflow:auto;display:flex;flex-direction:column;gap:2px}.ohanami .oh-row{display:flex;align-items:center;justify-content:space-between;padding:1px 7px;border-radius:4px;border:1px solid #859187;font-size:13px;min-height:20px;color:#21382f;font-weight:750}.ohanami .oh-column button{width:100%;margin:3px 0}.ohanami .oh-hand{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:7px 0}.ohanami .oh-card{aspect-ratio:58/90;min-width:0;max-height:110px;padding:5px;display:flex;flex-direction:column;justify-content:center;align-items:center;color:#21382f;font-weight:800;border:1px solid #8b9789}.ohanami .oh-card strong{font-size:clamp(18px,5vw,28px)}.ohanami .oh-card i{font-size:24px;font-style:normal}.ohanami .oh-card small{font-size:11px}.ohanami .oh-sel{outline:3px solid #ae7443;outline-offset:-3px}.ohanami .oh-actions button{flex:1}.ohanami .oh-score{display:flex;gap:10px;flex-wrap:wrap;font-size:13px}.ohanami .oh-status{min-height:42px;padding:7px 0}.ohanami .oh-primary{background:#335c49;color:white;border:0}.ohanami .oh-review{padding:12px;background:#fffdf5;border:1px solid #9bad9f;border-radius:8px;margin:8px 0}.ohanami details{margin-top:8px}.ohanami .oh-sub{font-size:12px}.ohanami .oh-picked{font-weight:bold;color:#704525}@media(min-width:720px){.ohanami .oh-hand{grid-template-columns:repeat(10,minmax(0,1fr))}.ohanami .oh-card{max-height:120px}.ohanami .oh-stack{height:300px}}';root.append(style);
 style.textContent+=`@media(max-width:719px) and (orientation:portrait){
 .ohanami{height:var(--oh-height,100dvh);min-height:0;width:100%;max-width:none;padding:6px 6px max(6px,env(safe-area-inset-bottom));border-radius:0;overflow:hidden;display:flex;flex-direction:column}
 .ohanami .oh-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:4px;position:relative;overflow:hidden}
 .ohanami .oh-opponents{margin:0;gap:4px;flex:none}
 .ohanami .oh-opponents button{min-height:44px;font-size:12px;padding:3px;white-space:nowrap}
 .ohanami .oh-top{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:5px;align-items:center;flex:none;font-size:12px;min-height:25px}
 .ohanami .oh-top h3{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}
 .ohanami .oh-progress{font-variant-numeric:tabular-nums;white-space:nowrap}
 .ohanami .oh-score{flex:none;font-size:12px;gap:4px}
 .ohanami .oh-gardens{flex:1;min-height:0;gap:4px}
 .ohanami .oh-column{display:flex;flex-direction:column;min-height:0;padding:3px;gap:2px}
 .ohanami .oh-column b{font-size:11px;flex:none}
 .ohanami .oh-column button{margin:0;min-height:36px;flex:none;font-size:12px;padding:0}
 .ohanami .oh-stack{height:auto;flex:1;min-height:0;gap:1px;overflow:auto;overscroll-behavior:contain}
 .ohanami .oh-row{flex:0 0 auto;min-height:15px;height:clamp(15px,calc(100% / var(--oh-count,1)),30px);padding:0 4px;font-size:12px;line-height:1;border-radius:3px}
 .ohanami .oh-status{min-height:0;padding:2px 0;font-size:12px;flex:none}
 .ohanami .oh-hand{flex:none;margin:0;gap:4px;grid-template-columns:repeat(5,minmax(0,1fr));justify-items:stretch}
 .ohanami .oh-card{width:100%;height:clamp(44px,calc(var(--oh-height,100dvh) * .115),90px);min-height:44px;aspect-ratio:auto;padding:2px;gap:0}
 .ohanami .oh-card strong{font-size:clamp(18px,5vw,25px);line-height:1.1}
 .ohanami .oh-card i{font-size:18px;line-height:1}
 .ohanami .oh-card small{font-size:10px;line-height:1.1}
 .ohanami .oh-actions{flex:none;gap:4px;flex-wrap:nowrap}
 .ohanami .oh-actions button{min-width:0;min-height:44px;padding:3px;font-size:12px}
 .ohanami .oh-review{flex:none;margin:0;padding:6px;font-size:12px}
 .ohanami .oh-review p{margin:2px 0}
 .ohanami .oh-help{position:absolute;inset:0;z-index:5;background:#fffdf5;border:1px solid #9bad9f;border-radius:8px;padding:12px;overflow:auto;overscroll-behavior:contain}
 .ohanami .oh-help-button{min-width:44px;flex:0 0 44px!important}
 }`;

 style.textContent+=`
 .ohanami .oh-avatar{display:inline-flex;vertical-align:middle;align-items:center;max-width:24px;max-height:24px;margin-right:2px}.ohanami .oh-body{position:relative}.ohanami .oh-help{position:absolute;inset:0;z-index:5;background:#fffdf5;overflow:auto;padding:12px}
 .ohanami .oh-stack{display:block;position:relative;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
 .ohanami .oh-pile{position:relative;width:100%;min-height:0;box-sizing:border-box}
 .ohanami .oh-pile-slot{position:absolute;left:50%;transform:translateX(-50%);width:var(--oh-pile-w);top:0}
 .ohanami .oh-card{padding:0;overflow:hidden;position:relative;aspect-ratio:58/90;height:auto;min-height:0;max-height:none;display:block;background:transparent;border:0}
 .ohanami .oh-card.oh-sel{outline:3px solid #ae7443;outline-offset:-3px;z-index:1}
 .ohanami .ba-card{position:relative;isolation:isolate;display:block;width:100%;aspect-ratio:58/90;container-type:inline-size;box-sizing:border-box;pointer-events:none}
 .ohanami .ba-card-body{position:absolute;inset:0;overflow:hidden;border-radius:6%;background:var(--ba-card-color,#e9e0cb);border:1px solid #84988b;color:#263d35;box-shadow:0 2px 3px #0002;isolation:isolate}
 .ohanami .ba-card-fallback{position:absolute;inset:0;display:grid;place-items:center}.ohanami .ba-card-fallback[hidden]{display:none}
 .ohanami .ba-card-layer{position:absolute;display:grid;place-items:center;box-sizing:border-box;overflow:hidden;line-height:1;white-space:nowrap;font-size:clamp(10px,15cqw,23px);font-weight:750}
 .ohanami .ba-card-layer-number{font-size:clamp(12px,21cqw,27px);z-index:2}.ohanami .ba-card-layer-icon{font-size:clamp(12px,19cqw,27px)}.ohanami .ba-card-layer-icon:first-of-type{font-size:clamp(22px,44cqw,65px)}
 .ohanami .ba-card-image{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.ohanami .oh-frame-layer{mix-blend-mode:multiply}
 .ohanami{background-image:linear-gradient(#f2eddd55,#f2eddd55),var(--oh-bg,none);background-size:cover;background-position:center}.ohanami .oh-column{background-image:var(--oh-mat,none);background-size:100% 100%;background-position:center}.ohanami .oh-top,.ohanami .oh-score,.ohanami .oh-status{background:#fffdf3de;border-radius:4px;padding-inline:4px}.ohanami .oh-opponents button{background:#fffdf3ed}.ohanami .oh-help img{max-width:min(100%,300px);display:block;margin:8px auto}
 @media(max-width:719px) and (orientation:portrait){.ohanami .oh-hand{grid-template-columns:repeat(5,minmax(0,1fr));justify-items:center}.ohanami .oh-card{width:min(100%,calc(var(--oh-height,100dvh)*.115*58/90));min-width:0;max-height:none;height:auto}.ohanami .oh-card .ba-card-layer-number{font-size:clamp(12px,21cqw,25px)}}
 `;
 const body=document.createElement('div');body.className='oh-body';root.append(body);
 // Game-specific viewport: use the actual available height, not physical screen pixels.
 function fit(){if(dead)return;const v=window.visualViewport;const bottom=v?v.offsetTop+v.height:window.innerHeight;const top=root.getBoundingClientRect().top;root.style.setProperty('--oh-height',Math.max(0,Math.floor(bottom-top))+'px');layoutPiles();}
 window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);
 let s=E.newGame({players:ctx.players,rng:ctx.rng}),me=ctx.players.find(p=>p.human)?.seat??0,selected=[],dest=[],phase='pick',review=null,view=me,dead=false,bots=[],logs=[],helpOpen=false;
 const fx=ctx.fx?.scope?.(root);
 const owned=[],cache=new Map();
 function artUrl(group,slot=1){const key=group+':'+slot;if(cache.has(key))return cache.get(key);let u=(ctx.artAt?.(group)??ctx.art?.(group))?.[slot-1]??null;if(typeof u==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u)){try{const i=u.indexOf(','),mime=u.slice(5,i).split(';')[0],bytes=Uint8Array.from(atob(u.slice(i+1)),x=>x.charCodeAt(0));u=URL.createObjectURL(new Blob([bytes],{type:mime}));owned.push(u);}catch{u=null;}}else u=null;cache.set(key,u);return u;}
 const defs=makeDefinitions((g,i)=>!!artUrl(g,i)),definitions=new Map(defs.map((d,i)=>[i+1,d]));
 for(const [group,prop] of [['bg','--oh-bg'],['garden-base','--oh-mat']]){const u=artUrl(group);if(u)root.style.setProperty(prop,'url("'+u+'")');}

 const renderer=createCardRenderer({document:root.ownerDocument,definitions:defs,backs:[{id:'common',aspect:{width:58,height:90},art:artUrl('back')?{group:'back',slot:1}:null,label:'비공개 카드'}],numbers:ctx.numbers??ctx.numberKit??null,resolveArt:ref=>artUrl(ref.group,ref.slot),onError:e=>console.warn('Ohanami card renderer',e)});
 let handles=[];
 function clearCards(){for(const h of handles)h.dispose();handles=[];}
 function fillCards(){for(const slot of body.querySelectorAll('[data-oh-face]')){const n=Number(slot.dataset.ohFace);const h=renderer.render({id:'ohanami-'+n,face:'front',definitionId:'ohanami-'+n});handles.push(h);const d=definitions.get(n);const layers=h.element.querySelectorAll('.ba-card-layer');d.layers.forEach((l,i)=>{if(l.id==='frame')layers[i]?.classList.add('oh-frame-layer');});slot.append(h.element);}}
 function layoutPiles(){if(dead)return;for(const stack of body.querySelectorAll('.oh-stack')){const pile=stack.querySelector('.oh-pile');if(!pile)continue;const cards=[...pile.children],n=cards.length;if(!n){pile.style.height='0px';continue;}const W=stack.clientWidth,H=stack.clientHeight;if(!W||!H)continue;const width=Math.max(1,Math.min(W-4,132,H*58/90)),height=width*90/58;const minStep=Math.max(18,height*.19);const step=n===1?0:Math.max(minStep,Math.min(height*.72,(H-height-2)/(n-1)));pile.style.setProperty('--oh-pile-w',width+'px');pile.style.height=Math.ceil(height+(n-1)*step)+'px';cards.forEach((el,i)=>{el.style.top=(i*step)+'px';el.style.zIndex=String(i+1);});}}
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(layoutPiles):null;observer?.observe(root);
 const play=(name,args)=>{try{Promise.resolve(fx?.play?.(name,args)).catch(()=>{});}catch{}};
 const name=i=>esc(ctx.players[i]?.name??('AI '+i));
 function precommit(){bots=s.players.map((_,i)=>i===me?null:E.botChoose(s,ctx.players[i]?.traits,ctx.rng,{seat:i}).move);}
 function draftGarden(){const g=s.gardens[me].map(a=>a.slice());dest.forEach((d,i)=>E.put(g,selected[i],d));return g;}
 function card(n){const d=definitions.get(n);return '<button class="oh-card '+(selected.includes(n)?'oh-sel':'')+'" data-card="'+n+'" data-oh-face="'+n+'" aria-pressed="'+selected.includes(n)+'" aria-label="'+esc(d.label)+'"></button>';}
 function row(n){return '<div class="oh-pile-slot" data-oh-face="'+n+'"></div>';}
 function render(){if(dead)return;const garden=view===me?draftGarden():s.gardens[view],c=E.count(garden),active=phase==='place'?selected[dest.length]:null;
 const round=review?review.round:s.over?3:s.round,turn=review||s.over?5:s.turn+1;
 clearCards();body.innerHTML=
 '<div class="oh-opponents">'+s.players.map((_,i)=>'<button data-view="'+i+'" aria-pressed="'+(view===i)+'"><span class="oh-avatar" data-oh-avatar="'+i+'"></span><span>'+name(i)+'</span> <span data-oh-score="'+i+'">'+s.scores[i]+'점</span></button>').join('')+'</div>'+
 '<div class="oh-top"><h3>'+(view===me?'내 정원':name(view)+' 정원')+'</h3><span class="oh-progress">'+round+'R · '+turn+'/5턴 '+(round===2?'←':'→')+'</span><b>'+s.scores[view]+'점</b></div>'+
 '<div class="oh-score">'+Object.keys(types).map(k=>types[k][1]+' '+c[k]+'장').join(' · ')+'</div>'+
 '<div class="oh-gardens">'+garden.map((g,i)=>{const live=view===me&&active!=null&&!review,low=live&&(!g.length||active<g[0]),high=live&&(!g.length||active>g[g.length-1]);return '<section class="oh-column"><b>정원 '+(i+1)+'</b><button data-dest="'+i+'" '+(low?'':'disabled')+'>'+(g.length?'＋ '+g[0]+' 미만':'＋ 새 정원')+'</button><div class="oh-stack" style="--oh-count:'+Math.max(1,g.length)+'">'+'<div class="oh-pile">'+g.map(row).join('')+'</div></div><button data-dest="'+i+'" '+(high?'':'disabled')+'>'+(g.length?'＋ '+g[g.length-1]+' 초과':'＋ 새 정원')+'</button></section>';}).join('')+'</div>'+
 (review?'<div class="oh-review"><h3>'+review.round+'라운드 정산</h3>'+review.gained.map((p,i)=>'<p>'+name(i)+' +'+p+'점 / '+review.scores[i]+'점</p>').join('')+'<button class="oh-primary" data-next>'+(s.over?'최종 결과':'다음 라운드')+'</button></div>':
 '<div class="oh-status">'+(phase==='pick'?'손패에서 2장 선택 ('+selected.length+'/2)':phase==='place'?'배치할 카드: <span class="oh-picked">'+active+'</span> · 가능한 정원을 누르거나 버리기':'배치 확정 전 · 수정 가능')+'</div>'+
 (phase==='pick'?'<div class="oh-hand">'+s.hands[me].map(card).join('')+'</div>':'<div class="oh-score">'+selected.map((n,i)=>n+' → '+(i>=dest.length?'미배치':dest[i]<0?'버림':'정원 '+(dest[i]+1))).join(' / ')+'</div>')+
 '<div class="oh-actions">'+(phase==='pick'?'<button data-clear>선택 취소</button><button data-pick class="oh-primary" '+(selected.length===2?'':'disabled')+'>2장 선택 완료</button>':phase==='place'?'<button data-reset>배치 다시</button><button data-discard>이 카드 버리기</button><button data-swap '+(!dest.length?'':'disabled')+'>순서 바꾸기</button>':'<button data-reset>배치 다시</button><button class="oh-primary" data-confirm>배치 확정</button>')+'<button class="oh-help-button" data-help aria-label="규칙과 기록">?</button></div>')+
 (helpOpen?'<aside class="oh-help" role="dialog" aria-label="규칙 및 기록"><button data-help>닫기</button>'+(artUrl('logo')?'<img src="'+artUrl('logo')+'" alt="OHANAMI">':'')+'<h3>점수 규칙 · 플레이 기록</h3><p>물 매 라운드 3점 / 식물 2·3라운드 4점 / 바위 3라운드 7점 / 벚꽃 최종 누적 (최대 120점)</p>'+logs.slice(-15).reverse().map(x=>'<p>'+x+'</p>').join('')+'</aside>':'');
 fillCards();
 if(ctx.avatar)for(const el of body.querySelectorAll('[data-oh-avatar]')){try{const avatar=ctx.avatar(+el.dataset.ohAvatar,24);if(avatar?.nodeType===1)el.replaceChildren(avatar);}catch{}}
 if(ctx.numberMotion?.bind)for(const el of body.querySelectorAll('[data-oh-score]'))ctx.numberMotion.bind(el,'ohanami-score-'+el.dataset.ohScore,s.scores[+el.dataset.ohScore],{tier:'standard',suffix:'점',popup:false});
 layoutPiles();
 }
 function place(d){if(phase!=='place'||view!==me)return;let g=draftGarden(),x=selected[dest.length];if(x==null||!E.put(g,x,d))return;dest.push(d);if(dest.length===2)phase='confirm';render();}
 function confirm(){const m={cards:selected.slice(),dest:dest.slice()};if(phase!=='confirm'||!E.validate(s,me,m))return;for(let i=0;i<s.players.length;i++)E.applyMove(s,i===me?m:bots[i]);logs.push('R'+s.last.round+' · '+s.last.turn+'턴: '+s.last.placed.map((a,i)=>name(i)+' '+(a.join(', ')||'배치 없음')).join(' / '));review=s.last.settlement;selected=[];dest=[];phase='pick';view=me;if(!s.over&&!review)precommit();render();const targets=s.last.placed[me].map(n=>body.querySelector('.oh-pile-slot[data-oh-face="'+n+'"] .ba-card')).filter(Boolean);if(targets.length)play('reveal',{els:targets});if(review)play('roundEnd',{text:review.round+'라운드 정산'});}
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||dead)return;
 if(b.hasAttribute('data-help')){helpOpen=!helpOpen;render();return;}
 if(helpOpen)return;
 if(b.hasAttribute('data-view')){view=+b.dataset.view;render();return;}
 if(b.hasAttribute('data-next')&&review){if(s.over){ctx.finish(E.result(s));return;}review=null;precommit();render();return;}
 if(review||s.over)return;
 if(b.hasAttribute('data-card')&&phase==='pick'){const n=+b.dataset.card;if(selected.includes(n))selected=selected.filter(x=>x!==n);else if(selected.length<2)selected.push(n);render();}
 else if(b.hasAttribute('data-clear')){selected=[];render();}
 else if(b.hasAttribute('data-pick')&&selected.length===2){phase='place';view=me;render();}
 else if(b.hasAttribute('data-dest'))place(+b.dataset.dest);
 else if(b.hasAttribute('data-discard')){view=me;place(-1);}
 else if(b.hasAttribute('data-reset')){dest=[];phase='pick';view=me;render();}
 else if(b.hasAttribute('data-swap')&&!dest.length){selected.reverse();render();}
 else if(b.hasAttribute('data-confirm'))confirm();
 });precommit();render();fit();return {destroy(){dead=true;observer?.disconnect();clearCards();renderer.dispose();owned.forEach(u=>URL.revokeObjectURL(u));cache.clear();window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);root.remove();}};
}
export default {...E,mount};
