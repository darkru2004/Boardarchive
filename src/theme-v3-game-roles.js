// Audited semantic selectors; no generic numeric-text parsing or card recoloring.
const plans=Object.freeze({
 nothanks:{title:'.nt2-title,.nt2-brand',body:'.nt2-name,.nt2-status,.nt2-turntext',label:'.nt2-mini,.nt2-empty,.nt2-progress span,.nt2-deck small',log:'.nt2-log>div'},
 skyjo:{title:'.sk-title,.sk-scorebox h3',body:'.sk-person>b,.sk-info,.sk-standing>span:first-child',label:'.sk-visible,.sk-header>span:nth-child(2),.sk-pile-label',log:'.sk-log'},
 lama:{title:'.lm-brand,.lm-settle h3',body:'.lm-name,.lm-status',label:'.lm-tag,.lm-mini>span,.lm-last,.lm-pile>span',log:'.lm-log>div'},
 azul:{title:'.az-brand',body:'.az-name',label:'.az-status,.az-label',log:'.az-log>div'},
 qwixx:{title:'.qx-mode-panel h2',body:'.qx-name,.qx-status',label:'.qx-turn-tag,.qx-rivals-title,.qx-top>strong',log:'.qx-log>div'},
 'flash-point':{title:'.fp-brand,.fp-setup h2',body:'.fp-person-name,.fp-activebar>div:first-of-type>strong',label:'.fp-kicker,.fp-label,.fp-stat>small,.fp-mission small',log:'.fp-log>div'}
});
export function attachV3GameRoles(root,id,session){
 const plan=plans[id];if(!plan)return {dispose(){}};
 root.dataset.v3Game=id;
 const doc=root.ownerDocument,style=doc.createElement('style');
 style.textContent=`
 [data-v3-game] [data-v3-owner=v3][data-v3-paint=procedural]:is([data-v3-role^="panel-"],[data-v3-role^="counter-"],[data-v3-role^="button-"]){background:var(--v3-surface)!important;color:var(--v3-text)!important;border-color:var(--v3-edge)!important;border-radius:var(--v3-radius)!important;box-shadow:none!important}
 [data-v3-game] [data-v3-role="button-primary"][data-v3-paint=procedural]{background:var(--v3-accent)!important;color:var(--v3-ink)!important}
 [data-v3-game] [data-v3-role="button-danger"][data-v3-paint=procedural]{background:var(--v3-danger)!important;color:var(--v3-danger-text)!important}
 [data-v3-game] [data-v3-role^="bubble-"][data-v3-paint=procedural]{background:var(--v3-bubble)!important;color:var(--v3-bubble-ink)!important;border-color:var(--v3-edge)!important}
 [data-v3-game] [data-v3-type-owned=true]{font-family:var(--v3-type-font)!important;font-size:var(--v3-type-size)!important;font-weight:var(--v3-type-weight)!important;line-height:var(--v3-type-line)!important}
 [data-v3-game] [data-v3-type-owned=true]:not(button){text-shadow:none!important}
 [data-v3-game] [data-v3-number-owner=v3]{font-variant-numeric:tabular-nums lining-nums!important;white-space:nowrap}
 [data-v3-game] button[data-ui-role^="button-"]{min-height:44px}
 [data-v3-game] [hidden]{display:none!important}
 [data-v3-game=skyjo] .sk-points,[data-v3-game=nothanks] .nt2-ind,[data-v3-game=lama] .lm-score{min-width:0;white-space:normal;flex-wrap:wrap}
 `;
 doc.head.append(style);
 let dead=false;
 const tag=(n,t)=>{if(n.dataset.v3Type!==t)n.dataset.v3Type=t};
 function refresh(){
  if(dead)return;
  for(const [t,selector] of Object.entries(plan))for(const n of root.querySelectorAll(selector))tag(n,t);
  for(const n of root.querySelectorAll('button[data-ui-role^="button-"]'))tag(n,'button');
  for(const n of root.querySelectorAll('[data-ui-role^="bubble-"]'))tag(n,'speech');
  session.refresh();
 }
 // Only refresh after game DOM mutation; attributes created by our own renderer are ignored.
 const observer=new doc.defaultView.MutationObserver(records=>{if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&!n.matches('[data-v3-number-owner]'))))refresh()});
 observer.observe(root,{subtree:true,childList:true});refresh();
 return {refresh,dispose(){if(dead)return;dead=true;observer.disconnect();style.remove();delete root.dataset.v3Game}};
}
