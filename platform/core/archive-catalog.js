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
// BGG public game-page community summary, checked 2026-12-12.
// Values: [Best counts (including non-contiguous ties), recommended min, max].
// Source for each numeric key: https://boardgamegeek.com/boardgame/<id>
// Fixed-player titles use their supported count, not an invented poll.
// DOS second edition (386551) and UNO Golf (447191): no Best published.
const BGG_PLAYER_POLLS=Object.freeze({
 "11": [
  [
   4,
   5
  ],
  3,
  7
 ],
 "41": [
  [
   3
  ],
  2,
  4
 ],
 "432": [
  [
   5,
   6
  ],
  3,
  10
 ],
 "1219": [
  [
   4
  ],
  2,
  4
 ],
 "2223": [
  [
   4,
   5,
   6
  ],
  3,
  8
 ],
 "2243": [
  [
   3,
   4
  ],
  2,
  6
 ],
 "3337": [
  [
   5
  ],
  2,
  8
 ],
 "7803": [
  [
   3,
   4
  ],
  2,
  6
 ],
 "9209": [
  [
   4
  ],
  2,
  5
 ],
 "12942": [
  [
   4,
   5
  ],
  3,
  7
 ],
 "24318": [
  [
   4,
   5,
   6,
   8
  ],
  2,
  10
 ],
 "25669": [
  [
   4
  ],
  2,
  4
 ],
 "100901": [
  [
   4
  ],
  1,
  6
 ],
 "117959": [
  [
   4
  ],
  3,
  5
 ],
 "131260": [
  [
   3,
   4
  ],
  2,
  5
 ],
 "133473": [
  [
   4
  ],
  3,
  5
 ],
 "148228": [
  [
   3
  ],
  2,
  4
 ],
 "172225": [
  [
   4,
   5
  ],
  3,
  5
 ],
 "173090": [
  [
   3
  ],
  1,
  5
 ],
 "204135": [
  [
   4
  ],
  2,
  6
 ],
 "204583": [
  [
   2,
   4
  ],
  2,
  4
 ],
 "208766": [
  [
   4
  ],
  3,
  6
 ],
 "230251": [
  [
   4
  ],
  2,
  5
 ],
 "230802": [
  [
   2
  ],
  2,
  4
 ],
 "245654": [
  [
   2
  ],
  1,
  6
 ],
 "251658": [
  [
   1
  ],
  1,
  2
 ],
 "260180": [
  [
   2,
   3
  ],
  1,
  4
 ],
 "264055": [
  [
   4
  ],
  2,
  5
 ],
 "265736": [
  [
   3
  ],
  1,
  5
 ],
 "266083": [
  [
   4,
   5
  ],
  3,
  6
 ],
 "268665": [
  [
   3
  ],
  2,
  4
 ],
 "270314": [
  [
   3
  ],
  2,
  4
 ],
 "274960": [
  [
   3
  ],
  2,
  6
 ],
 "295947": [
  [
   2,
   3
  ],
  1,
  4
 ],
 "326054": [
  [
   5
  ],
  4,
  6
 ],
 "340364": [
  [
   4
  ],
  2,
  5
 ],
 "352997": [
  [
   4
  ],
  3,
  6
 ],
 "399088": [
  [
   4,
   5
  ],
  3,
  6
 ],
 "420087": [
  [
   5,
   6
  ],
  3,
  9
 ]
});
export function playerRecommendation(g){
 const min=g.players.min,max=g.players.max;
 if(min===max)return {best:[min],recommended:[min],source:'fixed'};
 // DOS registry points to the first edition; do not apply its poll to second edition.
 if(g.id==='dos')return {best:[],recommended:[],source:'unknown'};
 const poll=BGG_PLAYER_POLLS[g.bgg?.id];
 if(!poll)return {best:[],recommended:[],source:'unknown'};
 const [best,lo,hi]=poll,valid=n=>n>=min&&n<=max;
 return {best:best.filter(valid),recommended:Array.from({length:hi-lo+1},(_,i)=>lo+i).filter(valid),source:g.bgg?.basis==='base'?'base':'bgg'};
}
export function bestPlayerCounts(g){return g.catalogBestPlayers||playerRecommendation(g).best;}
export function preferredPlayerCount(g,max=g.players.max){
 return bestPlayerCounts(g).find(n=>n>=g.players.min&&n<=Math.min(g.players.max,max))??g.players.min;
}
export function playerFilterCount(value){return Number(String(value).replace(/^best:/,''));}

export function matchesPlayers(g,value){
 if(value==='all')return true;
 const n=playerFilterCount(value);return Number.isInteger(n)&&n>=1&&g.players.min<=n&&g.players.max>=n&&(!String(value).startsWith('best:')||bestPlayerCounts(g).includes(n));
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
  return {...g,players:{min:Math.min(...modes.map(m=>m.players.min)),max:Math.max(...modes.map(m=>m.players.max))},catalogBestPlayers:[...new Set(modes.flatMap(bestPlayerCounts))].sort((a,b)=>a-b)};
 });
}
export function catalogRecords(records,games){return records.map(r=>{const id=catalogId(r.gameId,games);return id===r.gameId?r:{...r,gameId:id};});}
export function catalogPins(pins,games){return [...new Set(pins.map(id=>catalogId(id,games)))];}
export function catalogLaunch(games,id,query='',players='all'){
 const modes=catalogModes(games,id),eligible=modes.filter(g=>matchesPlayers(g,players));
 return eligible.find(g=>matchesGame(g,query))||eligible[0]||modes[0];
}
