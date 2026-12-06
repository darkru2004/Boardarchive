// Splendor COMPLETE v3: presentation only. Canonical card data remains in splendor.js.
export const COMPLETE_GROUPS = Object.freeze([
  {id:'complete-universal-frame',label:'COMPLETE 공용 프레임',w:1000,h:1400,max:1},
  {id:'complete-card-bg',label:'COMPLETE 카드 배경',w:1000,h:1400,max:1},
  {id:'complete-illustration',label:'COMPLETE 일러스트 (레벨×5색)',w:800,h:800,max:15},
  {id:'complete-cost-chip',label:'COMPLETE 비용 보석',w:256,h:256,max:5},
  {id:'complete-orient-icon',label:'COMPLETE 동방 능력',w:512,h:512,max:6},
  {id:'complete-post-icon',label:'COMPLETE 교역소 능력',w:512,h:512,max:5},
  {id:'complete-score-digit',label:'COMPLETE 점수 숫자 0~9',w:256,h:256,max:10},
  {id:'complete-cost-digit',label:'COMPLETE 비용 숫자 0~9',w:256,h:256,max:10},
  {id:'complete-gem',label:'COMPLETE 생산 보석',w:512,h:512,max:5},
  {id:'complete-objective',label:'COMPLETE 귀족·도시 프레임',w:700,h:500,max:2}
]);
const sizes = Object.fromEntries(COMPLETE_GROUPS.map(g=>[g.id,g.max]));
const names=['다이아몬드','사파이어','에메랄드','루비','오닉스'];
const isImage=u=>typeof u==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
// Use exact slots, not the legacy modulo/compacting artList behavior. Older hosts
// with only art() may use a group only when its complete array is installed.
export function createCompleteArt(ctx,register) {
  const cache=new Map();
  function get(group,index=0){
    const max=sizes[group];
    if(!max||!Number.isInteger(index)||index<0||index>=max)return '';
    const key=group+':'+index;
    if(cache.has(key))return cache.get(key);
    const exact=typeof ctx.artAt==='function';
    const list=exact?ctx.artAt(group):ctx.art?.(group);
    const url=Array.isArray(list)&&(exact||list.length===max)?list[index]:null;
    const cls=isImage(url)?'sp-complete-'+group+'-'+index:'';
    if(cls)register(cls,url);
    cache.set(key,cls);
    return cls;
  }
  return {get,ready:()=>!!(get('complete-universal-frame')&&get('complete-card-bg'))};
}
const layer=(cls,art)=>art?'<span class="'+cls+' '+art+'" aria-hidden="true"></span>':'';
function digits(value,group,art) {
  return String(value).split('').map(d=>{
    const cls=art.get(group,Number(d));
    return cls?'<span class="sp-v3-digit '+cls+'" aria-hidden="true"></span>':'<span class="sp-v3-text">'+d+'</span>';
  }).join('');
}
function chip(value,color,art,discounted=false) {
  const cls=art.get('complete-cost-chip',color);
  const label=names[color]+' '+value+(discounted?' (보너스로 충족)':'');
  return '<span class="sp-v3-chip sp-k'+color+(cls?' '+cls:' sp-v3-chip-fallback')+(discounted?' discounted':'')+'" title="'+label+'"><span class="sp-v3-cost-number">'+digits(value,'complete-cost-digit',art)+'</span></span>';
}
export function completeCardHTML(card,o,art,gemFallback) {
  if(!card||!art.ready())return '';
  const {lv,col,pts,cost}=card;
  const illustration=art.get('complete-illustration',(lv-1)*5+col);
  const gem=art.get('complete-gem',col);
  const costs=cost.map((v,i)=>v?{v,i}:null).filter(Boolean);
  const label=lv+'단계 '+names[col]+' 보너스, '+pts+'점, 비용 '+costs.map(({v,i})=>names[i]+' '+v).join(', ');
  return '<div data-skin="card" class="sp-card sp-complete-card sp-k'+col+' sp-l'+lv+(o.cls||'')+'" aria-label="'+label+'"'+(o.attr||'')+'>'
    +layer('sp-v3-paper',art.get('complete-card-bg'))+layer('sp-v3-illustration',illustration)
    +layer('sp-v3-frame',art.get('complete-universal-frame'))
    +'<span class="sp-v3-score">'+(pts?digits(pts,'complete-score-digit',art):'')+'</span>'
    +'<span class="sp-v3-bonus">'+(gem?layer('sp-v3-bonus-img',gem):gemFallback(col))+'</span>'
    +'<span class="sp-v3-tier" aria-hidden="true">'+('◆'.repeat(lv))+'</span>'
    +'<span class="sp-v3-cost sp-v3-cost-n'+costs.length+'">'+costs.map(({v,i})=>chip(v,i,art,!!o.bonus&&o.bonus[i]>=v)).join('')+'</span></div>';
}
export function completeNobleHTML(requirements,k,cls,art) {
  if(!art.ready())return '';
  const frame=art.get('complete-objective',0);
  if(!frame)return '';
  return '<div class="sp-nb sp-complete-noble'+cls+'" aria-label="귀족 '+(k+1)+', 3점, '+requirements.map((v,i)=>v?names[i]+' '+v:'').filter(Boolean).join(', ')+'">'
    +layer('sp-v3-objective-frame',frame)
    +'<span class="sp-v3-objective-score">'+digits(3,'complete-score-digit',art)+'</span>'
    +'<span class="sp-v3-objective-cost">'+requirements.map((v,i)=>v?chip(v,i,art):'').join('')+'</span></div>';
}
export const COMPLETE_CSS = `
.g-splendor .sp-card.sp-complete-card{height:calc(var(--cw)*1.4);border-radius:calc(var(--cw)*.07);background:#2c2319;isolation:isolate;box-shadow:0 2px 5px #0009}
.g-splendor .sp-complete-card:after{display:none}
.g-splendor .sp-complete-card.can{box-shadow:0 0 0 2px #8affbc,0 0 8px #3fe08a88}
.g-splendor .sp-complete-card.sel{box-shadow:0 0 0 2.5px var(--acc),0 6px 14px #000c}
.g-splendor .sp-row:has(.sp-complete-card) .sp-slot{height:calc(var(--cw)*1.4)}
.g-splendor .sp-v3-paper,.g-splendor .sp-v3-frame,.g-splendor .sp-v3-illustration{position:absolute;pointer-events:none;background-repeat:no-repeat}
.g-splendor .sp-v3-paper{inset:2.5%;background-size:100% 100%;border-radius:5%;background-color:var(--c1);background-blend-mode:multiply}
.g-splendor .sp-v3-illustration{left:5%;right:5%;top:11%;bottom:27%;background-size:cover;background-position:center}
.g-splendor .sp-v3-frame{inset:0;background-size:100% 100%;z-index:1}
.g-splendor .sp-l1 .sp-v3-frame{filter:sepia(.42) saturate(.92) hue-rotate(-12deg)}
.g-splendor .sp-l2 .sp-v3-frame{filter:saturate(.58)}
.g-splendor .sp-l3 .sp-v3-frame{filter:sepia(.35) saturate(1.35)}
.g-splendor .sp-v3-score,.g-splendor .sp-v3-bonus,.g-splendor .sp-v3-tier,.g-splendor .sp-v3-cost{position:absolute;z-index:2;pointer-events:none}
.g-splendor .sp-v3-score{left:8%;top:8.1%;width:24%;height:17.5%;display:flex;align-items:center;justify-content:center;color:#281d13;font:bold calc(var(--cw)*.27)/1 var(--fd)}
.g-splendor .sp-v3-bonus{left:64%;top:8%;width:27%;height:12%;display:grid;place-items:center}
.g-splendor .sp-v3-bonus-img,.g-splendor .sp-v3-digit{display:block;width:100%;height:100%;background-repeat:no-repeat;background-position:center;background-size:contain}
.g-splendor .sp-v3-tier{left:34%;width:30%;top:7.5%;text-align:center;font:700 calc(var(--cw)*.10)/1 var(--fd);color:#fff7d8;text-shadow:0 1px 2px #000,0 0 3px #000}
.g-splendor .sp-v3-cost{left:9%;right:9%;bottom:9.4%;height:16.8%;display:flex;align-items:center;justify-content:center;gap:1.5%}
.g-splendor .sp-v3-chip{position:relative;display:grid;place-items:center;flex:0 1 24%;max-width:24%;aspect-ratio:1;min-width:0;background-size:contain;background-position:center;background-repeat:no-repeat}
.g-splendor .sp-v3-cost-n5 .sp-v3-chip{flex-basis:18.8%;max-width:18.8%}
.g-splendor .sp-v3-chip-fallback{border-radius:50%;background:var(--c2);border:1px solid #c39c50}
.g-splendor .sp-v3-cost-number{width:74%;height:74%;display:grid;place-items:center;color:#fff;font:900 calc(var(--cw)*.18)/1 var(--fd);text-shadow:0 0 2px #000,1px 1px #000,-1px -1px #000}
.g-splendor .sp-v3-cost-n5 .sp-v3-cost-number{font-size:calc(var(--cw)*.145)}
.g-splendor .sp-v3-chip.discounted:after{content:"";position:absolute;inset:0;border:1px solid #2c743f;border-radius:50%;box-shadow:inset 0 0 0 1px #e1ffd3}
.g-splendor .sp-complete-noble{width:calc(var(--cw)*.8);height:calc(var(--cw)*.58);background:#e4ca9c;overflow:hidden;isolation:isolate}
.g-splendor .sp-v3-objective-frame{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat;pointer-events:none}
.g-splendor .sp-v3-objective-score{position:absolute;top:10%;left:38%;width:24%;height:40%;font:bold calc(var(--cw)*.19)/1 var(--fd);color:#2e2117;text-align:center}
.g-splendor .sp-v3-objective-cost{position:absolute;bottom:10%;left:10%;right:10%;height:38%;display:flex;align-items:center;justify-content:center;gap:2%}
.g-splendor .sp-v3-objective-cost .sp-v3-cost-number{font-size:calc(var(--cw)*.13)}
.g-splendor .sp-zoom .sp-complete-card{height:calc(var(--cw)*1.4)}
`;
