import {h,fmtDate} from '../../sdk/src/ui.js';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export const achievementDone=(a,sticky)=>a.unlocked||own(sticky,a.id);
const tier=a=>['bronze','silver','gold'].includes(a.tier)?a.tier:a.target>=30?'gold':a.target>=5?'silver':'bronze';
const tierName={bronze:'브론즈',silver:'실버',gold:'골드'};
const progress=a=>a.target>0?Math.min(1,Math.max(0,a.progress/a.target)):0;
export function achievementList(items,sticky){
 return items.map(a=>{
  const done=achievementDone(a,sticky),t=tier(a),at=sticky[a.id]||a.at;
  return h('article',{class:'ach av2-item '+(done?'done':'lock'),'data-id':a.id},
   h('div',{class:'ic archive-medal','data-medal':done?t:'locked','aria-hidden':'true'},done?'✓':''),
   h('div',{class:'grow av2-content'},h('div',{class:'av2-name'},h('b',{},a.name),h('small',{},tierName[t],a.rare?' · 희귀':'')),
    h('div',{class:'muted'},a.desc),
    !done?h('div',{class:'av2-progress'},h('div',{class:'av2-track',role:'progressbar','aria-label':a.name,'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(progress(a)*100)},h('i',{style:'width:'+Math.round(progress(a)*100)+'%'})),h('small',{},Math.min(a.progress,a.target)+' / '+a.target)):null),
   done?h('small',{class:'av2-date'},at?fmtDate(at):'달성'):null);
 });
}
export function achievementPanel(app,items,sticky,{gameId=null}={}){
 const list=items.filter(a=>!gameId||a.gameId===gameId),groupNames=[...new Set(list.map(a=>a.group))];
 const activeGames=app.allGames||app.games||[],gameNames=new Map(activeGames.map(g=>[g.id,g.name]));
 const gameIds=[...new Set(list.map(a=>a.gameId).filter(Boolean))].sort((a,b)=>(gameNames.get(a)||a).localeCompare(gameNames.get(b)||b,'ko'));
 const done=list.filter(a=>achievementDone(a,sticky)),completed=done.length;
 let status='all',group='all',rarity='all',game='all',query='';
 const area=h('div',{class:'av2-groups'}),result=h('small',{class:'av2-result','aria-live':'polite'});
 const select=(label,opts,change)=>h('label',{class:'av2-filter'},h('span',{},label),h('select',{onchange:e=>{change(e.target.value);render();}},...opts.map(([value,name])=>h('option',{value},name))));
 function render(){
  const q=query.trim().toLocaleLowerCase();
  const rows=list.filter(a=>(status==='all'||(status==='done')===achievementDone(a,sticky))&&(group==='all'||group===a.group)&&(rarity==='all'||(rarity==='rare'?a.rare:tier(a)===rarity))&&(game==='all'||game===a.gameId)&&(!q||[a.name,a.desc,gameNames.get(a.gameId)||''].some(s=>String(s).toLocaleLowerCase().includes(q))));
  result.textContent=rows.length+'개 표시';
  const groups=groupNames.filter(g=>rows.some(a=>a.group===g));
  area.replaceChildren(...(groups.length?groups.map(g=>{
   const ar=rows.filter(a=>a.group===g).sort((a,b)=>Number(achievementDone(b,sticky))-Number(achievementDone(a,sticky))||progress(b)-progress(a)||a.name.localeCompare(b.name,'ko'));
   const body=h('div',{class:'av2-list'});
   const expanded=groups.length===1||!!q||status!=='all';
   if(expanded)body.append(...achievementList(ar,sticky));
   const details=h('details',{class:'av2-group',open:expanded,ontoggle:()=>{if(details.open&&!body.childNodes.length)body.append(...achievementList(ar,sticky));}},h('summary',{},h('b',{},g),h('small',{},ar.filter(a=>achievementDone(a,sticky)).length+' / '+ar.length)),body);
   return details;
  }):[h('p',{class:'av2-empty'},'조건에 맞는 업적이 없습니다.')]));
 }
 const panel=h('section',{class:'paper archive-achievements','aria-label':'업적 컬렉션'},
 h('div',{class:'av2-head'},h('div',{},h('small',{},'ACHIEVEMENT COLLECTION'),h('h3',{},gameId?'게임 업적':'업적 컬렉션')),h('strong',{},completed+' / '+list.length)),
 h('div',{class:'av2-total'},h('i',{style:'width:'+(list.length?completed/list.length*100:0)+'%'})),
 h('div',{class:'av2-summary'},...['bronze','silver','gold'].map(t=>h('span',{},tierName[t]+' '+done.filter(a=>tier(a)===t).length)),h('span',{},'희귀 '+done.filter(a=>a.rare).length)),
 h('div',{class:'av2-filters'},
 select('상태',[['all','전체'],['done','달성'],['locked','미달성']],v=>status=v),
 select('분류',[['all','전체'],...groupNames.map(g=>[g,g])],v=>group=v),
 select('등급',[['all','전체'],['bronze','브론즈'],['silver','실버'],['gold','골드'],['rare','희귀']],v=>rarity=v),
 !gameId?select('게임',[['all','전체'],...gameIds.map(id=>[id,gameNames.get(id)||id])],v=>game=v):null,
 h('label',{class:'av2-filter av2-search'},h('span',{},'검색'),h('input',{type:'search',placeholder:'업적 이름 또는 조건',oninput:e=>{query=e.target.value;render();}}))),
 result,area,h('p',{class:'av2-foot'},'달성 기록은 영구 보존됩니다. 희귀는 설계상 특별 도전이며 실측 희귀도는 아닙니다.'));
 render();return panel;
}
