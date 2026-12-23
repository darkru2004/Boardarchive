// Rebuild the compact read-only album snapshot from a selected QA index.
// Run after measurements are settled; no simulations, no trait or record writes.
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const gitSha=p=>{const b=readFileSync(join(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const indexPath=process.argv[2];if(!indexPath||!indexPath.startsWith('tools/ai-reports/')||!resolve(root,indexPath).startsWith(resolve(root,'tools/ai-reports')+'/'))throw Error('Usage: node tools/export-aptitude.mjs tools/ai-reports/<index>.json');
const index=read(indexPath),roster=read('sdk/data/characters.json'),catalog=read('games/index.json'),charactersSha=gitSha('sdk/data/characters.json'),ids=roster.characters.filter(c=>c.status!=='retired').map(c=>c.id);
const games={};
for(const e of catalog.games.filter(g=>!g.retired&&g.mode!=='coop'&&g.players.max>1)){
 const row=index.games.find(g=>g.gameId===e.id);
 if(!row){games[e.id]={status:'pending'};continue;}
 const base={status:row.status,count:row.count,games:row.completed,report:row.path};games[e.id]=base;
 if(row.status!=='measured')continue;
 try{
  const j=read(row.path),p=j.report;
  const ok=j.source.gameSha===gitSha('games/'+e.file)&&j.source.charactersSha===charactersSha&&p.gameId===e.id&&p.gameVersion===e.version&&p.kind==='competitive'&&p.completed===p.planned&&!p.failures.length&&p.blocks>=20&&p.count>=e.players.min&&p.count<=e.players.max&&Object.keys(p.options||{}).length===0&&ids.every(id=>{const s=p.perCharacter[id];return s&&s.played>=200&&s.played===p.count*p.blocks&&s.sampleStatus==='measured'&&Number.isFinite(s.rankPercentile)&&s.rankPercentile>=0&&s.rankPercentile<=100&&Number.isFinite(s.winRate)&&s.winRate>=0&&s.winRate<=1&&Number.isFinite(s.meanRank)&&s.meanRank>=1&&s.meanRank<=p.count&&s.seatCounts.length===p.count&&s.seatCounts.every(n=>n===p.blocks);});
  if(ok)games[e.id]={...base,gameVersion:p.gameVersion,gameSha:j.source.gameSha,options:p.options||{},characters:Object.fromEntries(ids.map(id=>{const s=p.perCharacter[id];return [id,{played:s.played,score:Math.round(s.rankPercentile*10)/10,winRate:s.winRate,meanRank:s.meanRank}];}))};
  else games[e.id]={...base,status:'stale'};
 }catch(e){games[e.id]={...base,status:'stale'};console.warn('Skipped '+e.message);}
}
const snapshot={schemaVersion:1,asOf:new Date().toISOString().slice(0,10),dataVersion:roster.dataVersion,charactersSha,sourceIndex:indexPath,method:'rank-percentile',games};
writeFileSync(join(root,'platform/data/aptitude.json'),JSON.stringify(snapshot,null,2)+'\n');
console.log(Object.entries(games).map(([id,g])=>id+': '+g.status).join('\n'));
