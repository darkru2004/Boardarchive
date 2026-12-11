// Pure archive catalog projection. Never writes records, assets or preferences.
export function gameActivity(records){
 const map=new Map();
 for(const r of records){
  const row=map.get(r.gameId)||{count:0,last:''};
  row.count++;if(typeof r.at==='string'&&r.at>row.last)row.last=r.at;
  map.set(r.gameId,row);
 }
 return map;
}
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('ko').replace(/[\s\p{P}\p{S}]+/gu,'');
export function matchesGame(g,query){
 const q=normalize(query);return !q||[g.name,g.id,g.bgg?.name,g.bgg?.title].some(s=>normalize(s).includes(q));
}
export function matchesPlayers(g,value){
 if(value==='all')return true;
 const n=Number(value);return Number.isInteger(n)&&n>=1&&g.players.min<=n&&g.players.max>=n;
}
export function orderedGames(rows,sort,activity,otherwise=(a,b)=>a.i-b.i){
 const stat=o=>activity.get(o.g.id)||{count:0,last:''};
 return [...rows].sort((a,b)=>{
  if(sort==='recent')return stat(b).last.localeCompare(stat(a).last)||a.i-b.i;
  if(sort==='played')return stat(b).count-stat(a).count||a.i-b.i;
  if(sort==='name')return a.g.name.localeCompare(b.g.name,'ko')||a.i-b.i;
  return otherwise(a,b,sort);
 });
}
export function pinnedGames(order,pins){
 const byId=new Map(order.map(o=>[o.g.id,o]));
 return [...new Set(pins)].map(id=>byId.get(id)).filter(Boolean);
}

// Catalog taxonomy is independent of gameplay mode, engine, and persistent IDs.
export const ARCHIVE_CATEGORIES=Object.freeze([['card','카드·손패'],['spatial','공간·배치'],['dice','주사위'],['strategy','전략·경제'],['map','지도·이동'],['mission','도전·미션'],['deduction','추리·심리·방탈출'],['other','미분류']]);
export function archiveCategory(g){return ARCHIVE_CATEGORIES.some(([id])=>id===g.category)?g.category:'other';}
export function matchesCategory(g,id){return id==='all'||archiveCategory(g)===id;}
export function categoryGroups(rows){return ARCHIVE_CATEGORIES.map(([id,label])=>({id,label,rows:rows.filter(o=>archiveCategory(o.g)===id)})).filter(g=>g.rows.length);}

// Only a catalog projection: engine IDs, artwork, saves and room compatibility never change.
export const UNO_MODES=Object.freeze(['uno','uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf']);
export function catalogId(id,games){return games.find(g=>g.id===id)?.variantOf==='uno'&&games.some(g=>g.id==='uno'&&!g.retired)?'uno':id;}
export function catalogModes(games,id){return id==='uno'?UNO_MODES.map(k=>games.find(g=>g.id===k&&!g.retired&&!g.test)).filter(Boolean):games.filter(g=>g.id===id);}
export function catalogEntries(games){
 return games.filter(g=>catalogId(g.id,games)===g.id).map(g=>{
  if(g.id!=='uno')return g;
  const modes=catalogModes(games,g.id);
  return {...g,players:{min:Math.min(...modes.map(m=>m.players.min)),max:Math.max(...modes.map(m=>m.players.max))}};
 });
}
export function catalogRecords(records,games){return records.map(r=>{const id=catalogId(r.gameId,games);return id===r.gameId?r:{...r,gameId:id};});}
export function catalogPins(pins,games){return [...new Set(pins.map(id=>catalogId(id,games)))];}
export function catalogLaunch(games,id,query='',players='all'){
 const modes=catalogModes(games,id),eligible=modes.filter(g=>matchesPlayers(g,players));
 return eligible.find(g=>matchesGame(g,query))||eligible[0]||modes[0];
}
