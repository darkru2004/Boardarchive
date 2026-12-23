import base from './data/seven-wonders-data.mjs';
const ids=a=>a.map(x=>x.id).sort();
export const baseArtSlots=Object.freeze({
 'building-illustration':ids(base.cards),'wonder-illustration':ids(base.wonders),
 'building-frame':['blue','brown','grey','green','purple','red','yellow'],
 'wonder-frame':['common'],'resource':['clay','glass','papyrus','stone','wood'],
 'effect':['cards','coin','destroy','extra_turn','military','trade','vp','wonder'],
 'science-candidate':['compass','mortar','quill','scale','sphere','sundial','wheel'],
 'chain-candidate':['amphora','barrel','book','column','drop','gear','helmet','horse','lamp','lyre','mask','moon','sun','sword','target','temple','wall'],
 'age-back':['1','2','3'],'progress':ids(base.progressTokens),
 'military-pawn':['shared'],'military-pawn-variant':['blue'],'military-penalty':['2','5'],'progress-back':['common'],
 'coin-denomination-candidate':['1','3','6'],
 'scene':['background-landscape','background-portrait','cover-landscape','cover-portrait','military-track']
});
// Separate expansion groups: never reorder base slots.
export const expansionArtSlots=Object.freeze({
 "solo-leader": [
  "caesar",
  "aristotle",
  "hammurabi",
  "bilkis",
  "cleopatra"
 ],
 "solo-frame": [
  "leader",
  "decision",
  "back"
 ],
 "pantheon-divinity": [
  "enki",
  "ishtar",
  "nisaba",
  "astarte",
  "baal",
  "tanit",
  "aphrodite",
  "hades",
  "zeus",
  "anubis",
  "isis",
  "ra",
  "mars",
  "minerva",
  "neptune",
  "gate"
 ],
 "pantheon-temple": [
  "temple-mesopotamian",
  "temple-phoenician",
  "temple-greek",
  "temple-egyptian",
  "temple-roman"
 ],
 "pantheon-wonder": [
  "sanctuary",
  "divine-theater"
 ],
 "pantheon-back": [
  "mesopotamian",
  "phoenician",
  "greek",
  "egyptian",
  "roman"
 ],
 "pantheon-myth": [
  "mesopotamian",
  "phoenician",
  "greek",
  "egyptian",
  "roman"
 ],
 "pantheon-offering": [
  "2",
  "3",
  "4"
 ],
 "pantheon-progress": [
  "mysticism",
  "poliorcetics",
  "engineering"
 ],
 "pantheon-marker": [
  "snake",
  "minerva"
 ],
 "pantheon-board": [
  "common"
 ],
 "pantheon-frame": [
  "common"
 ],
 "agora-senator": [
  "politician-0-1",
  "politician-0-2",
  "politician-1-1",
  "politician-1-2",
  "politician-1-3",
  "politician-2-1",
  "politician-2-2",
  "conspirator-1",
  "conspirator-2",
  "conspirator-3",
  "conspirator-4",
  "conspirator-5",
  "conspirator-6"
 ],
 "agora-conspiracy": [
  "extortion",
  "blackmail",
  "expropriation",
  "swindle",
  "obscurantism",
  "coup",
  "property-fraud",
  "treason",
  "political-maneuver",
  "espionage",
  "turn-of-events",
  "embezzlement",
  "foreclosure",
  "coercion",
  "insider-influence",
  "sabotage"
 ],
 "agora-wonder": [
  "curia-julia",
  "knossos"
 ],
 "agora-decree": [
  "discount-yellow",
  "discount-red",
  "discount-green",
  "wonder-discount",
  "income-blue",
  "income-green",
  "income-yellow",
  "income-red",
  "income-wonder",
  "trade-brown",
  "trade-grey",
  "senate-blue",
  "shield",
  "discard-income",
  "borrow-chain",
  "conspirator-replay"
 ],
 "agora-progress": [
  "corruption",
  "organized-crime"
 ],
 "agora-influence": [
  "0",
  "1"
 ],
 "agora-military": [
  "3",
  "6"
 ],
 "agora-board": [
  "common"
 ],
 "agora-senator-frame": [
  "common"
 ],
 "agora-conspiracy-frame": [
  "common"
 ],
 "agora-conspiracy-back": [
  "common"
 ],
 "agora-decree-back": [
  "common"
 ],
 "agora-senator-back": [
  "common"
 ]
});
export function baseArt(ctx,group,key){
 if(!ctx)return null;
 const requested=String(key),aliases={'building-illustration':['pantheon-temple','agora-senator'],'wonder-illustration':['pantheon-wonder','agora-wonder'],'progress':['pantheon-progress','agora-progress']};
 if(group==='building-frame'&&requested==='senator')return baseArt(ctx,'agora-senator-frame','common');
 if(baseArtSlots[group]&&!baseArtSlots[group].includes(requested)){const found=aliases[group]?.find(g=>expansionArtSlots[g].includes(requested));if(found)return baseArt(ctx,found,requested);}
 const n=(baseArtSlots[group]??expansionArtSlots[group])?.indexOf(requested)??-1;
 if(n<0)return null;
 const url=(ctx.artAt ? ctx.artAt(group) : ctx.art?.(group))?.[n];return typeof url==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(url)?url:null;
}
// V8 uses the same permanent art slots as the legacy frame. Recognize the exact installed
// asset data URL, not a new slot or a mutable rule/save field. Cache once per image.
const frameV8Hashes=new Set([0x2834534f,0x2bff374d,0x826f943b,0xfa7212b3,0x9474f705,0x491229d9,0xf939a6d7]);
const frameV8Lengths=new Set([495078,484718,500338,488322,503942,487986,502094]);
const frameLayouts=new Map();
export function isFrameV8(url){
 if(typeof url!=='string'||!frameV8Lengths.has(url.length))return false;
 if(frameLayouts.has(url))return frameLayouts.get(url);
 let h=2166136261;for(let i=0;i<url.length;i++)h=Math.imul(h^url.charCodeAt(i),16777619);
 const v=frameV8Hashes.has(h>>>0);if(frameLayouts.size>=14)frameLayouts.clear();frameLayouts.set(url,v);return v;
}
export function hasV8Frames(ctx){return baseArtSlots['building-frame'].every(color=>isFrameV8(baseArt(ctx,'building-frame',color)));}
const categories={brown:'원자재',grey:'가공품',blue:'문명',red:'군사',green:'과학',yellow:'상업',purple:'길드',wonder:'불가사의'};
const science={triangle:'compass',wheel:'wheel',quill:'quill',mortar:'mortar',sundial:'sundial',globe:'sphere',law:'scale'};
const resourceNames={wood:'목재',clay:'점토',stone:'석재',glass:'유리',papyrus:'파피루스'};
export function renderBaseArtCard({doc,ctx,card,label,describe,wonder=false}){
 if(!card)return null;
 const image=baseArt(ctx,wonder?'wonder-illustration':'building-illustration',card.id);
 const frame=baseArt(ctx,wonder?'wonder-frame':'building-frame',wonder?'common':card.color);
 if(!image||!frame)return null;
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);n.className=cls;if(txt!=null)n.textContent=txt;return n;};
 const addImg=(parent,src,cls,alt='')=>{if(!src)return null;const n=el('img',cls);n.src=src;n.alt=alt;n.draggable=false;parent.append(n);return n;};
 const n=el('div','duel-asset-face'+(wonder?' duel-asset-wonder':''));n.dataset.color=card.color||'wonder';const v8=!wonder&&isFrameV8(frame);if(v8)n.dataset.frameLayout='v8';n.setAttribute('role','img');n.setAttribute('aria-label',label(card.id)+' · '+describe(card));
 addImg(n,image,'duel-asset-illustration');addImg(n,frame,'duel-asset-frame');
 const title=el('span','duel-asset-name',label(card.id));if(v8||wonder){title.style.setProperty('--title-units',String(Math.max(4,Array.from(label(card.id)).length)));title.title=label(card.id);}n.append(title);
 if(!wonder)n.append(el('span','duel-asset-age',['','I','II','III'][card.stage]||''));
 const costs=el('div','duel-asset-costs'),effect=el('div','duel-asset-effects');
 function chip(parent,g,k,value,alt){const x=el('span','duel-asset-chip');if(!addImg(x,baseArt(ctx,g,k),'duel-asset-icon',alt))x.append(el('span','duel-asset-label',alt));if(value!=null)x.append(el('b','duel-asset-num',String(value)));parent.append(x);return x;}
 function resource(parent,k,value){return chip(parent,'resource',k,value,resourceNames[k]||k);}
 function symbol(parent,k,value,alt){return chip(parent,'effect',k,value,alt);}
 if(card.cost?.coins)symbol(costs,'coin',card.cost.coins,'주화');
 for(const [k,v] of Object.entries(card.cost?.resources||{}))resource(costs,k,v);
 if(card.senator)costs.append(el('span','duel-asset-free','보유 의원 수만큼 주화'));else if(!costs.children.length)costs.append(el('span','duel-asset-free','무료'));
 if(card.chainFrom)costs.append(el('span','duel-asset-chain','연결: '+label(card.chainFrom)));
 const next=base.cards.filter(c=>c.chainFrom===card.id);
 if(next.length)costs.append(el('span','duel-asset-chain','후속: '+next.map(c=>label(c.id)).join('/')));if(v8&&(card.chainFrom||next.length)){const mark=el('span','duel-asset-linkmark','↔');mark.title=[card.chainFrom?'연계: '+label(card.chainFrom):'',next.length?'후속: '+next.map(c=>label(c.id)).join('/'):''].filter(Boolean).join(' · ');n.append(mark);}
 for(const e of card.effects||[]){
  const block=el('span','duel-asset-effect-item');
  switch(e.op){
   case 'produce':resource(block,e.resource,e.amount);break;
   case 'produce_choice':e.resources.forEach((k,i)=>{if(i)block.append(el('b','duel-asset-sep','/'));resource(block,k,null);});block.append(el('small','duel-asset-label',e.amount+'개 선택'));break;
   case 'trade_discount':e.resources.forEach(k=>resource(block,k,null));symbol(block,'coin',e.price,'구매');block.append(el('small','duel-asset-label','구매 가격'));break;
   case 'science':chip(block,'science-candidate',science[e.symbol],null,'과학');break;
   case 'vp':symbol(block,'vp',e.amount,'승점').classList.add('duel-asset-vp');break;
   case 'shields':symbol(block,'military',e.amount,'군사');break;
   case 'coins':symbol(block,'coin',e.amount,'주화');break;
   case 'coins_per_own':block.append(el('small','duel-asset-label','내 '+categories[e.category]+'당'));symbol(block,'coin',e.amount,'주화');break;
   case 'coins_per_max_city':case 'vp_per_max_city':block.append(el('small','duel-asset-label','많은 도시 '+e.categories.map(k=>categories[k]).join('/')+'당'));symbol(block,e.op==='coins_per_max_city'?'coin':'vp',e.amount,e.op==='coins_per_max_city'?'주화':'승점');break;
   case 'vp_richest_city':block.append(el('small','duel-asset-label','부유한 도시 주화 '+e.divisor+'당'));symbol(block,'vp',1,'승점');break;
   case 'opponent_loses_coins':block.append(el('small','duel-asset-label','상대'));symbol(block,'coin','−'+e.amount,'주화 감소');break;
   case 'extra_turn':symbol(block,'extra_turn',null,'추가 차례');block.append(el('small','duel-asset-label','추가 차례'));break;
   case 'destroy_enemy_card':symbol(block,'destroy',null,'제거');block.append(el('small','duel-asset-label','상대 '+categories[e.color]+' 제거'));break;
   case 'choose_unused_progress':block.append(el('small','duel-asset-label','미사용 진보 '+e.draw+'개 중 선택'));break;
   case 'build_discard_free':symbol(block,'cards',null,'버린 카드');block.append(el('small','duel-asset-label','버린 카드 무료 건설'));break;
   default:block.append(el('small','duel-asset-label',describe(card)));
  }
  effect.append(block);
 }
 if(!effect.children.length&&!base.cards.some(c=>c.id===card.id)&&!base.wonders.some(c=>c.id===card.id))effect.append(el('span','duel-asset-label',describe(card)));n.append(costs,effect);return n;
}
export const baseArtCss=`
.duel-asset-face{position:relative;width:100%;height:100%;aspect-ratio:5/7;container-type:inline-size;overflow:hidden;isolation:isolate;text-align:center;color:#30200d;font-family:var(--ba-font-body,serif);line-height:1.05;pointer-events:none}
.duel-asset-face .duel-asset-frame,.duel-asset-face .duel-asset-illustration{position:absolute;display:block;object-fit:cover;margin:0;border:0;max-width:none;max-height:none}
.duel-asset-frame{inset:0;width:100%;height:100%;z-index:1;object-fit:fill!important}
.duel-asset-illustration{left:20%;top:18%;width:77%;height:56%;z-index:0}
.duel-asset-name,.duel-asset-age,.duel-asset-costs,.duel-asset-effects{position:absolute;z-index:2;box-sizing:border-box}
.duel-asset-name{left:34%;right:6%;top:4.8%;height:13%;display:grid;place-items:center;font-weight:900;font-size:6.8cqw;overflow-wrap:anywhere;text-shadow:0 1px #ffefc8}
.duel-asset-age{left:4%;width:28%;top:4%;height:13%;display:grid;place-items:center;font-family:Georgia,serif;font-size:11cqw;font-weight:900;color:#fff2b7;text-shadow:1px 1px #22170c,-1px -1px #22170c}
.duel-asset-face[data-color=yellow] .duel-asset-age,.duel-asset-face[data-color=grey] .duel-asset-age{color:#321d08;text-shadow:0 1px #ffecae}
.duel-asset-costs{left:4.3%;width:14%;top:23%;height:46%;display:flex;flex-direction:column;align-items:center;gap:.4%;overflow:hidden}
.duel-asset-chip{display:inline-flex;align-items:center;justify-content:center;flex-direction:column;min-width:0;position:relative;line-height:1}
.duel-asset-icon{object-fit:contain!important;display:block;width:12cqw;height:10cqw;max-width:100%}
.duel-asset-num{font:900 5.6cqw/1 Georgia,serif;color:#33200a;text-shadow:0 1px #fff3c2}
.duel-asset-free,.duel-asset-chain{font-size:3.1cqw;font-weight:800;overflow-wrap:anywhere}
.duel-asset-effects{left:6%;right:6%;top:75.8%;height:20%;display:flex;align-items:center;justify-content:center;gap:2%;color:#fff8d8;text-shadow:0 1px 2px #211306;font-weight:800}
.duel-asset-effect-item{display:flex;flex-wrap:wrap;min-width:0;flex:1 1 0;align-items:center;justify-content:center;gap:.6cqw}
.duel-asset-effect-item .duel-asset-chip{flex-direction:row}
.duel-asset-effect-item .duel-asset-icon{width:12cqw;height:13cqw}
.duel-asset-vp .duel-asset-num{position:absolute;inset:0;display:grid;place-items:center;font-size:7cqw!important}\n.duel-asset-effect-item .duel-asset-num{color:inherit;text-shadow:inherit;font-size:9cqw}
.duel-asset-label{display:block;font-size:3.5cqw;font-weight:800}
.duel-asset-sep{font-size:6cqw}
.duel-asset-face[data-color=yellow] .duel-asset-effects,.duel-asset-face[data-color=grey] .duel-asset-effects,.duel-asset-wonder .duel-asset-effects{color:#2e1b08;text-shadow:0 1px #fff1c7}
.duel-asset-wonder{aspect-ratio:10/7;height:auto}
.duel-asset-wonder .duel-asset-name{top:2%;left:23%;right:23%;height:12%;font-size:5cqw}
.duel-asset-wonder .duel-asset-illustration{left:3%;width:94%;top:12%;height:62%}
.duel-asset-wonder .duel-asset-costs{left:5%;right:5%;width:auto;height:9.5%;top:75.5%;flex-direction:row;justify-content:center;gap:2%;background:#f5dfaf}
.duel-asset-wonder .duel-asset-costs .duel-asset-chip{flex-direction:row}
.duel-asset-wonder .duel-asset-costs .duel-asset-icon{width:6cqw;height:6cqw}
.duel-asset-wonder .duel-asset-costs .duel-asset-num{font-size:4.2cqw}
.duel-asset-wonder .duel-asset-effects{top:85%;height:12%;color:#2e1b08;gap:1%}
.duel-asset-wonder .duel-asset-effect-item .duel-asset-icon{width:5.5cqw;height:4.5cqw}
.duel-asset-wonder .duel-asset-effect-item .duel-asset-num{font-size:5cqw}
.duel-asset-wonder .duel-asset-label{font-size:2.7cqw}
.duel-asset-back{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
.duel-exp-dialog-card>.duel-asset-face{width:min(260px,85vw);height:auto;margin:6px auto}
.duel-exp-dialog-card>.duel-asset-wonder{width:min(440px,85vw)}
.duel-wonder>.duel-asset-wonder{width:100%;height:auto}

/* Keep the actual card frame and illustration. Game-rendered text uses a readable ink layer. */
.duel-asset-face{font-family:system-ui,sans-serif;font-weight:700}
.duel-asset-name{font-family:system-ui,sans-serif;font-weight:850;font-size:clamp(10px,8.5cqw,24px);line-height:1.08;color:#261a0c;text-shadow:none;word-break:keep-all;overflow-wrap:anywhere;padding:0 1px}
.duel-asset-num{font-family:system-ui,sans-serif;font-weight:850;font-size:clamp(10px,8.5cqw,24px);text-shadow:none}
.duel-asset-free,.duel-asset-chain,.duel-asset-label{font-family:system-ui,sans-serif;font-weight:750;font-size:clamp(9px,5.4cqw,16px);line-height:1.1;text-shadow:none}
.duel-asset-effect-item .duel-asset-num{font-size:clamp(11px,10cqw,27px)}
.duel-asset-wonder .duel-asset-name{font-size:clamp(11px,5.2cqw,23px)}
.duel-asset-wonder .duel-asset-costs .duel-asset-num{font-size:clamp(10px,4.5cqw,20px)}
.duel-asset-wonder .duel-asset-effect-item .duel-asset-num{font-size:clamp(11px,5cqw,23px)}
.duel-asset-wonder .duel-asset-label{font-size:clamp(9px,3.2cqw,15px)}
/* The draft overlaps the lower part of each preceding row. Keep name + principal effects inside the exposed upper 46%. */
.g-7-wonders-duel .duel-draft .duel-asset-face:not(.duel-asset-wonder) .duel-asset-name{left:4%;right:4%;top:2%;height:22%;background:#ffe8b6;border-radius:3px;color:#201509;font-size:clamp(9px,15cqw,18px);line-height:1.02;z-index:4;display:flex;align-items:center;justify-content:center}
.g-7-wonders-duel .duel-draft .duel-asset-face:not(.duel-asset-wonder) .duel-asset-age{display:none}
.g-7-wonders-duel .duel-draft .duel-asset-face:not(.duel-asset-wonder) .duel-asset-effects{left:4%;right:4%;top:25%;height:19%;background:#231b13ef;border-radius:3px;color:#fff4d7!important;text-shadow:none!important;gap:1%;z-index:4;overflow:hidden;padding:0 1px}
.g-7-wonders-duel .duel-draft .duel-asset-effects .duel-asset-effect-item{flex:0 1 auto;gap:1px}
.g-7-wonders-duel .duel-draft .duel-asset-effects .duel-asset-icon{width:clamp(10px,19cqw,22px);height:clamp(10px,19cqw,22px)}
.g-7-wonders-duel .duel-draft .duel-asset-effects .duel-asset-num{font-size:clamp(10px,17cqw,20px)!important;color:#fff!important}
.g-7-wonders-duel .duel-draft .duel-asset-effects .duel-asset-vp .duel-asset-num{font-size:clamp(8px,13cqw,17px)!important;color:#231608!important}
.g-7-wonders-duel .duel-draft .duel-asset-effects .duel-asset-label{font-size:clamp(8px,11cqw,14px);color:#fff;line-height:1.05}
.g-7-wonders-duel .duel-draft .duel-asset-costs{left:4%;right:4%;width:auto;top:auto;bottom:4%;height:18%;flex-direction:row;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px;background:#fff0cfe8;border-radius:3px;padding:1px;z-index:4}
.g-7-wonders-duel .duel-draft .duel-asset-costs .duel-asset-chip{flex-direction:row}
.g-7-wonders-duel .duel-draft .duel-asset-costs .duel-asset-icon{width:clamp(9px,14cqw,18px);height:clamp(9px,14cqw,18px)}
.g-7-wonders-duel .duel-draft .duel-asset-costs .duel-asset-num,.g-7-wonders-duel .duel-draft .duel-asset-free{font-size:clamp(9px,14cqw,17px);color:#25190d}
.g-7-wonders-duel .duel-draft .duel-asset-costs .duel-asset-chain{display:none}

/* V8 measured source coordinates: title .127,.042-.870,.138; effect .061,.164-.939,.306;
   aperture .094,.317-.906,.794; cost .075,.825-.925,.941. Preserve the original frame pixels. */
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8]{font-family:var(--ufk,var(--fk,"Noto Serif KR","Noto Serif CJK KR",serif));color:#2b1b10}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-illustration{left:8.8%;top:31%;width:82.4%;height:49.3%}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8]:not(.duel-asset-wonder) .duel-asset-name{left:12.7%;right:13%;top:4.2%;height:9.6%;display:flex;align-items:center;justify-content:center;background:none!important;overflow:hidden;white-space:nowrap;font-family:var(--ufd,var(--fd,"Noto Serif KR","Noto Serif CJK KR",serif))!important;font-weight:800;font-size:clamp(7px,min(13cqw,calc(74cqw / var(--title-units,4))),28px);color:#2a180b!important;text-shadow:none!important;line-height:1;padding:0}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8]:not(.duel-asset-wonder) .duel-asset-age,.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-linkmark{position:absolute;top:5.4%;height:7%;width:9%;display:grid;place-items:center;z-index:5;font:800 clamp(7px,9cqw,22px)/1 Georgia,"Times New Roman",serif;color:#fff3c9!important;text-shadow:0 1px 2px #1a1007,1px 0 #1a1007,-1px 0 #1a1007;background:#251a10c4;border-radius:2px}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-age{left:3.5%}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-linkmark{right:3.5%}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8]:not(.duel-asset-wonder) .duel-asset-effects{left:6.1%;right:6.1%;top:16.4%;height:14.2%;background:none!important;display:flex;flex-wrap:nowrap;align-items:center;justify-content:center;gap:2%;padding:0;color:#302011!important;text-shadow:none!important;overflow:hidden}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-effect-item{flex:0 1 auto;min-width:0;gap:1px;flex-wrap:wrap}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-icon{width:clamp(8px,17cqw,42px);height:clamp(8px,17cqw,42px)}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-num{font:800 clamp(9px,17cqw,36px)/1 Georgia,"Times New Roman",serif!important;color:#302011!important;text-shadow:none!important}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-vp .duel-asset-num{font-size:clamp(7px,11cqw,26px)!important}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-label{font:700 clamp(6px,9cqw,19px)/1.05 var(--ufk,var(--fk,serif));color:#302011!important;overflow-wrap:anywhere;word-break:keep-all}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8]:not(.duel-asset-wonder) .duel-asset-costs{left:7.5%;right:7.5%;width:auto;top:82.5%;bottom:auto;height:11.6%;background:none!important;display:flex;flex-direction:row;align-items:center;justify-content:center;flex-wrap:nowrap;gap:3%;padding:0;overflow:hidden;color:#fff7dc}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-costs .duel-asset-chip{flex-direction:row;gap:0;flex:0 1 auto}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-costs .duel-asset-icon{width:clamp(7px,13cqw,33px);height:clamp(7px,13cqw,33px)}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-costs .duel-asset-num{font:800 clamp(8px,13cqw,27px)/1 Georgia,"Times New Roman",serif;color:#fff7dc!important;text-shadow:0 1px 2px #201408}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-free,.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-costs .duel-asset-label{font:700 clamp(7px,11cqw,22px)/1.05 var(--ufk,var(--fk,serif));color:#fff7dc!important;text-shadow:0 1px 2px #201408}
.g-7-wonders-duel .duel-asset-face[data-frame-layout=v8] .duel-asset-chain{display:none}

/* Wonder art must remain visible even when the legacy horizontal frame has an opaque aperture. */
.g-7-wonders-duel .duel-asset-wonder .duel-asset-illustration{left:7%;top:15%;width:86%;height:57%;z-index:2;object-fit:cover!important;border-radius:2px}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-name{left:10%;right:10%;top:2%;height:12%;z-index:3;font-family:var(--ufd,var(--fd,serif));font-size:clamp(7px,min(6.5cqw,calc(76cqw / var(--title-units,4))),26px);line-height:1;white-space:nowrap;color:#29180c}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-costs,.g-7-wonders-duel .duel-asset-wonder .duel-asset-effects{z-index:3;overflow:hidden}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-costs .duel-asset-num,.g-7-wonders-duel .duel-asset-wonder .duel-asset-effects .duel-asset-num{font-family:Georgia,"Times New Roman",serif;font-size:clamp(7px,5cqw,22px)}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-label,.g-7-wonders-duel .duel-asset-wonder .duel-asset-free{font-size:clamp(6px,3.3cqw,15px)}
.g-7-wonders-duel .duel-exp-dialog-card>.duel-asset-wonder{max-width:100%}

/* Wonder effect row: leave safe insets inside the gold frame and avoid clipped first/last effects. */
.g-7-wonders-duel .duel-asset-wonder .duel-asset-effects{left:7%;right:7%;top:85.5%;height:10%;align-items:center;gap:2%;overflow:hidden}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-effect-item{flex:1 1 0;min-width:0;flex-wrap:nowrap;gap:1px}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-effect-item .duel-asset-icon{width:clamp(10px,5.5cqw,28px);height:clamp(10px,5.5cqw,28px)}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-effect-item .duel-asset-num{font-size:clamp(8px,4.5cqw,22px)}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-vp .duel-asset-num{font-size:clamp(8px,3.6cqw,17px)!important}
.g-7-wonders-duel .duel-asset-wonder .duel-asset-effect-item .duel-asset-label{min-width:0;font-size:clamp(6px,2.8cqw,13px);white-space:normal;overflow-wrap:anywhere}
`;
