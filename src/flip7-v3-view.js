// Flip7 presentation-only semantic roles. Does not read engine, deck, RNG or network.
const css=`
.g-flip7[data-f7-v3]{--f7-gold:var(--v3-accent);--f7-panel:var(--v3-surface);--f7-edge:var(--v3-edge);--f7-border:var(--v3-edge);--f7-stage:var(--v3-surface);--f7-desk:var(--v3-bg);color:var(--v3-text);font-family:var(--v3-font-body,system-ui,sans-serif);background-color:var(--v3-bg)}
.g-flip7[data-f7-v3] .f7-panel{max-width:1440px;gap:8px}
.g-flip7[data-f7-v3] :is(.f7-top,.f7-middle,.f7-seat,.f7-actionwrap,.f7-log,.f7-setup){padding:10px;min-width:0;box-shadow:none;color:var(--v3-text);border-width:1px;border-style:solid;border-color:var(--v3-edge);border-radius:var(--v3-radius)}
.g-flip7[data-f7-v3] [data-v3-owner=v3][data-v3-paint=procedural]:is(.f7-top,.f7-middle,.f7-seat,.f7-actionwrap,.f7-log,.f7-setup){background-color:var(--v3-surface);background-image:var(--v3-texture)}
.g-flip7[data-f7-v3] .f7-seat.f7-active{outline:2px solid var(--v3-accent);outline-offset:-2px}
.g-flip7[data-f7-v3] .f7-seat.f7-bust{outline:1px solid #d77462;outline-offset:-2px}
.g-flip7[data-f7-v3] :is(.f7-top b,.f7-speaker,.f7-setup h2){color:var(--v3-text);text-shadow:none;letter-spacing:0}
.g-flip7[data-f7-v3] :is(.f7-round,.f7-remain){background:none;border:0;padding:0;display:flex;align-items:baseline;gap:5px;flex-wrap:wrap}
.g-flip7[data-f7-v3] .f7-head{display:grid;grid-template-columns:36px minmax(0,1fr);gap:5px 8px;align-items:center}
.g-flip7[data-f7-v3] .f7-avatar{position:relative;width:36px;height:36px;padding:2px;aspect-ratio:1;display:grid;place-items:center;overflow:visible;border-radius:50%}
.g-flip7[data-f7-v3] .f7-avatar>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;margin:0!important;border-radius:50%}
.g-flip7[data-f7-v3] :is(.f7-who,.f7-status){color:var(--v3-text);min-width:0;overflow-wrap:anywhere}
.g-flip7[data-f7-v3] .f7-total{grid-column:1/-1;justify-self:end;display:flex;align-items:baseline;gap:4px;white-space:nowrap;color:var(--v3-text);min-width:0;max-width:100%;padding:2px 4px}
.g-flip7[data-f7-v3] .f7-total[data-v3-paint=procedural]{background:transparent;box-shadow:none;border:0}
.g-flip7[data-f7-v3] .f7-stat{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:baseline;color:var(--v3-text);margin-top:6px}
.g-flip7[data-f7-v3] .f7-v3-stat{display:inline-flex;align-items:baseline;gap:4px;white-space:nowrap;max-width:100%}
.g-flip7[data-f7-v3] [hidden]{display:none!important}
.g-flip7[data-f7-v3] .f7-progress{height:5px;border:1px solid var(--v3-edge);background:var(--v3-bg)}
.g-flip7[data-f7-v3] .f7-progress i{background:var(--v3-accent)}
.g-flip7[data-f7-v3] .f7-message{background:none;border-left:1px solid var(--v3-edge);padding:6px;overflow-wrap:anywhere}
.g-flip7[data-f7-v3] :is(.f7-middle small,.f7-decision,.f7-reaction){color:var(--v3-text)}
.g-flip7[data-f7-v3] .f7-speech[data-v3-paint=procedural]{background:var(--v3-bubble);color:var(--v3-bubble-ink);border:1px solid var(--v3-edge)}
.g-flip7[data-f7-v3] button[data-v3-owner=v3]{min-height:44px;border-style:solid;border-width:1px;border-color:var(--v3-edge);border-radius:var(--v3-radius);box-shadow:none}
.g-flip7[data-f7-v3] button[data-v3-paint=procedural]{background:var(--v3-surface);color:var(--v3-text)}
.g-flip7[data-f7-v3] button[data-v3-role=button-primary][data-v3-paint=procedural]{background:var(--v3-accent);color:var(--v3-ink);border-color:var(--v3-accent)}
.g-flip7[data-f7-v3] button:disabled{opacity:.65}
.g-flip7[data-f7-v3] [data-v3-type-owned=true]{font-family:var(--v3-type-font);font-size:var(--v3-type-size);font-weight:var(--v3-type-weight);line-height:var(--v3-type-line)}
.g-flip7[data-f7-v3] .f7-log{max-height:120px;overflow:auto}
.g-flip7[data-f7-v3] :is(.f7-card,.f7-pile){font-family:Georgia,serif}
.g-flip7[data-f7-v3] .f7-opponents{gap:8px}
.g-flip7[data-f7-v3] :is(.f7-prompt,.f7-banner){color:var(--v3-text)}
@media(min-width:760px){.g-flip7[data-f7-v3] .f7-panel{gap:12px}.g-flip7[data-f7-v3] .f7-seat{padding:12px}}
`;
export function createFlip7V3View(root,panel,session){
 const doc=root.ownerDocument,numbers=session.numbers,cache=new WeakMap();
 root.setAttribute('data-f7-v3','true');
 const style=doc.createElement('style');style.textContent=css;root.append(style);
 const el=(tag,cls='',text='')=>{const e=doc.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e};
 function label(value){const n=el('span','',value);n.dataset.v3Type='label';return n}
 function slot(){return el('span','f7-v3-number')}
 function get(parent,make){let v=cache.get(parent);if(!v){v=make();cache.set(parent,v)}return v}
 function header(round,remain){
  const a=panel.querySelector('.f7-round'),b=panel.querySelector('.f7-remain');
  const x=get(a,()=>{const r=slot(),t=slot();a.replaceChildren(label('ROUND'),r,label('· 목표'),t,label('점'));return {r,t}});
  const y=get(b,()=>{const d=slot();b.replaceChildren(d,label('장 남음'));return d});
  numbers.bind(x.r,'f7-header-round','turn',round);numbers.bind(x.t,'f7-header-target','objective',200);numbers.bind(y,'f7-header-deck','deck-remaining',remain);
 }
 function total(parent,i,value){
  const x=get(parent,()=>{const a=slot(),b=slot();parent.replaceChildren(a,label('/'),b);return {a,b}});
  numbers.bind(x.a,'f7-score-'+i,'score-total',value,{minDigits:3});numbers.bind(x.b,'f7-target-'+i,'score-target',200);
 }
 function stats(parent,i,value,count,projected){
  const x=get(parent,()=>{const make=(title)=>{const p=el('span','f7-v3-stat'),n=slot();p.append(label(title),n);return {p,n}};const a=make('이번 판'),b=make('수집'),c=make('예상');parent.replaceChildren(a.p,b.p,c.p);return {a,b,c}});
  numbers.bind(x.a.n,'f7-round-'+i,'score-round',value,{minDigits:2});numbers.bind(x.b.n,'f7-count-'+i,'count',count+'/7');
  x.c.p.hidden=projected===null;if(projected!==null)numbers.bind(x.c.n,'f7-projected-'+i,'score-projected',projected);
 }
 function tag(selector,role){for(const n of panel.querySelectorAll(selector))if(n.dataset.v3Type!==role)n.dataset.v3Type=role}
 function role(selector,id){for(const n of panel.querySelectorAll(selector))if(n.dataset.uiRole!==id)n.dataset.uiRole=id}
 function refresh(){
  role('.f7-top,.f7-actionwrap','panel-standard');role('.f7-middle','panel-table');
  tag('.f7-top b,.f7-setup h2','title');tag('.f7-who b,.f7-speaker,.f7-line,.f7-setup p,.f7-prompt,.f7-banner,.f7-endtable div','body');
  tag('.f7-status,.f7-middle>div>small,.f7-decision,.f7-reaction,.f7-actionwrap>small','label');
  tag('.f7-speech','speech');tag('.f7-log>div','log');tag('button[data-ui-role]','button');
 }
 return {header,total,stats,board:refresh,refresh};
}
