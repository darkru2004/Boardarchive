// Static payload limits; user-installed IndexedDB assets are deliberately excluded.
import {readFileSync,statSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const KiB=1024,MiB=1024*KiB;
export function limits(count){
 if(!Number.isInteger(count)||count<1)throw Error('invalid registry size');
 return {sharedBytes:3*MiB,gameBytes:MiB+128*KiB*count,registryBytes:64*KiB+8*KiB*count,uiMediaBytes:4*MiB,largestGameFile:512*KiB};
}
export function evaluateBudget(metrics){
 const cap=limits(metrics.registered),violations=[];
 for(const [key,max] of Object.entries(cap)){
  const actual=metrics[key];
  if(!Number.isFinite(actual)||actual<0||actual>max)violations.push({metric:key,actual,max});
 }
 return {metrics,limits:cap,violations};
}
function sumTree(dir){
 return readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>{
  const p=join(dir,e.name);
  return n+(e.isDirectory()?sumTree(p):e.isFile()?statSync(p).size:0);
 },0);
}
// Only positively identified, registered game-owned media belongs to game payload.
export function gameAssetOwner(file){
 if(/^games\/draftosaurus\/assets\/original\/[^/]+\.webp$/.test(file)||/^games\/draftosaurus\/assets\/tokens\/[^/]+\.png$/.test(file))return 'draftosaurus';
 if(/^games\/suzume-jong\/assets\/fx\/[^/]+\.png$/.test(file))return 'suzume-jong';
 return null;
}
export function measureBudget(dir=root){
 const manifest=JSON.parse(readFileSync(join(dir,'precache.json'),'utf8'));
 const registry=JSON.parse(readFileSync(join(dir,'games/index.json'),'utf8'));
 const registeredIds=new Set([...registry.games,...(registry.archivedGames||[])].map(g=>g.id));
 const registered=registeredIds.size;
 let sharedBytes=0,gameBytes=0,gameAssetBytes=0,largestGameFile=0;
 for(const file of new Set(manifest.files)){
  if(file==='./')continue;
  if(typeof file!=='string'||file.startsWith('/')||file.split('/').includes('..'))throw Error('invalid manifest path');
  const size=statSync(join(dir,file)).size;
  const owner=gameAssetOwner(file);
  if(owner&&!registeredIds.has(owner))throw Error('unregistered game asset owner: '+file);
  if(file.startsWith('games/')||owner){gameBytes+=size;if(owner)gameAssetBytes+=size;if(file!=='games/index.json')largestGameFile=Math.max(largestGameFile,size);}
  else sharedBytes+=size;
 }
 return {registered,sharedBytes,gameBytes,gameAssetBytes,registryBytes:statSync(join(dir,'games/index.json')).size,uiMediaBytes:sumTree(join(dir,'sdk/assets/ui'))+(existsSync(join(dir,'sdk/assets/common/backgrounds'))?sumTree(join(dir,'sdk/assets/common/backgrounds')):0),largestGameFile,manifestFiles:manifest.files.length,totalPrecacheBytes:sharedBytes+gameBytes};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const report=evaluateBudget(measureBudget());
 console.log(JSON.stringify(report,null,2));
 if(report.violations.length)process.exitCode=1;
}
