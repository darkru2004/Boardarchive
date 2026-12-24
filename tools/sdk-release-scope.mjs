import {legacyPath} from './layout-paths.mjs';
// Conservative release lanes. Only tracked docs/ Markdown and existing static
// presentation files may use fast paths; unknown/control/deleted runtime files fail closed.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';

const isDoc=path=>{const p=legacyPath(path);return /^docs\/[^\0]+\.md$/i.test(p)};
const isVisual=path=>{const p=legacyPath(path);return /^(?:src|games)\/[^\0]+\.css$/i.test(p)||/^assets\/[^\0]+\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(p)};
export function classify(changes,{manual=false}={}){
 if(manual||!changes.length)return 'runtime';
 if(changes.every(x=>isDoc(x.path)&&['A','M','D'].includes(x.status)))return 'docs';
 const visible=changes.filter(x=>!isDoc(x.path)&&x.path!=='precache.json');
 if(visible.length&&visible.every(x=>x.status==='M'&&isVisual(x.path))&&changes.every(x=>x.status==='M'&&(isVisual(x.path)||x.path==='precache.json'||isDoc(x.path))))return 'visual';
 return 'runtime';
}
export function changesSince(base){
 if(!/^[0-9a-f]{40}$/i.test(base||''))throw Error('Valid base required');
 const fields=execFileSync('git',['diff','--name-status','--no-renames','-z',base,'HEAD'],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0');
 fields.pop();
 if(fields.length%2)throw Error('Unexpected git diff format');
 const result=[];
 for(let i=0;i<fields.length;i+=2)result.push({status:fields[i],path:fields[i+1]});
 return result;
}
export function focusTests(changes,entries,files){
 const prefixes=new Set(),changed=new Set(changes.map(x=>x.path));
 for(const {path:sourcePath} of changes){
  const path=legacyPath(sourcePath);
  if(path.startsWith('standalone/')){prefixes.add(path.split('/')[1]);continue;}
  if(!path.startsWith('games/'))continue;
  const part=path.slice(6).split('/')[0].replace(/\.(?:m?js|css|json)$/i,'');
  if(part==='index')continue;
  prefixes.add(part);
  for(const e of entries){
   const entry=e.file?.split('/').pop()?.replace(/\.js$/,'');
   if(part===entry||part===e.id||part.startsWith(e.id+'-')||part.startsWith(entry+'-')){
    prefixes.add(e.id);if(entry)prefixes.add(entry);
   }
   if(part==='duel'&&['7-wonders-duel','duel-middle-earth'].includes(e.id))prefixes.add(e.id);
  }
 }
 return files.filter(p=>/^tests\/[^/]+\.(?:test\.mjs|rules\.mjs|browser\.py)$/.test(p)&&(
  changed.has(p)||[...prefixes].some(x=>p.slice(6).startsWith(x+'.')||p.slice(6).startsWith(x+'-'))
 )).sort();
}
// Mirror the two specialized workflow path scopes; unknown theme edits remain enabled.
const netPath=p=>/^(?:core\/(?:netplay|multiplayer|online-[^/]+|compat)\.js|src\/(?:net[^/]*|online-ui|host)\.js|tests\/(?:[^/]*(?:netplay|reconnect|online|four-player)[^/]*\.test\.mjs|takeover\.test\.mjs|sdk-connectivity-registry\.test\.mjs|p[123]-network[^/]*|qwirkle[^/]*)|games\/(?:qwirkle|ohanami[^/]*|labyrinth|project-l|las-vegas[^/]*|suzume-jong[^/]*|thirteen-clues|flash-point|sprawlopolis|mint-delivery[^/]*|bohnanza[^/]*|embalming-girl)\.js|\.github\/workflows\/sdk-connectivity\.yml|tools\/sdk-release-scope\.mjs)$/.test(p);
const dicePath=p=>/^(?:games\/(?:las-vegas[^/]*|flash-point|qwixx)\.js|src\/(?:dice|dice-fx|dice-presenter)\.js|core\/dice-v4-[^/]*\.js|tests\/(?:dice-finish\.test\.mjs|dice-v4-d8\.test\.mjs|dice-p1\.browser\.py|dice-lifecycle\.test\.mjs|las-vegas[^/]*)|data\/dialogue\/games\/las-vegas\.json|\.github\/workflows\/las-vegas\.yml|tools\/sdk-release-scope\.mjs)$/.test(p);
const activeNet=entries=>entries.filter(g=>g.net&&!g.retired&&!g.test).map(g=>({id:g.id,file:g.file,players:g.players,net:g.net,compatVersion:g.compatVersion})).sort((a,b)=>a.id.localeCompare(b.id));
export function connectivityFocus(changes,previous,current){
 if(changes.some(x=>netPath(legacyPath(x.path))))return true;
 // A change to a connected entry (including removal/capacity) must retain coverage.
 return changes.some(x=>x.path==='games/index.json')&&!isDeepStrictEqual(activeNet(previous),activeNet(current));
}
export function onlyNewThemeRecommendations(before,after,previous,current){
 const old=new Set(previous.map(g=>g.id)),ids=new Set(current.filter(g=>!old.has(g.id)).map(g=>g.id));
 if(!ids.size||before===after)return false;
 const header='export const RECOMMENDED=freezeDeep({\n',start=after.indexOf(header);
 if(start<0)return false;
 const end=after.indexOf('\n});',start+header.length);
 if(end<0)return false;
 const body=after.slice(start+header.length,end+1),seen=new Set();
 const filtered=body.split('\n').filter(line=>{
  const m=line.match(/^\s*(?:'([a-z0-9-]+)'|([a-z0-9-]+)):\s*'[a-z0-9-]+'\s*,\s*$/);
  const id=m&&(m[1]||m[2]);
  if(!id||!ids.has(id))return true;
  seen.add(id);return false;
 }).join('\n');
 return seen.size>0&&after.slice(0,start+header.length)+filtered+after.slice(end+1)===before;
}
export function diceFocus(changes,previous,current,before,after){
 if(changes.some(x=>dicePath(legacyPath(x.path))))return true;
 return changes.some(x=>legacyPath(x.path)==='core/theme-spec.js')&&!onlyNewThemeRecommendations(before,after,previous,current);
}


// Quality suites are selected once from the exact candidate/deployed diff.
// Workflow-only edits must not fan out gameplay suites; their wiring is tested by intake.
const qualityPaths={
 ui_qa:/^(?:games\/(?:project-l|the-game)\.js|tests\/ui-p0\.browser\.py)$/,
 card_qa:/^(?:(?:src|core)\/card-[^/]+\.(?:js|css)|tests\/card-[^/]+|games\/(?:uno|ohanami|flip7|6-nimmt|exploding-kittens)\.js|src\/uno-card-pilot-style\.js|tests\/ohanami-v2\.browser\.py)$/,
 theme_qa:/^(?:core\/theme-master\.js|src\/(?:theme-master-bridge|host|theme-master-roles|theme-v3-flip7-host|theme-master-panel|theme-media-adapter|theme-host|theme-adapter|views|options)\.js|src\/theme-host\.css|games\/ohanami\.js|tests\/theme-master(?:-network|-audit)?\.browser\.py|tests\/theme-master\.test\.mjs)$/,
 board_qa:/^(?:core\/(?:board-space|board-slide)\.js|src\/(?:board-drag|board-space-[^/]+)\.js|src\/board-interaction\.css|games\/(?:the-game|ticket-to-ride|cascadia|uno|skyjo|lama)\.js|games\/duel\/(?:archive|presentation)\.mjs|tests\/(?:cascadia\.browser\.py|board-interaction\.[^/]+))$/,
 duel_qa:/^(?:games\/duel\/[^/].*|tests\/duel-(?:pantheon|agora|combined|allies|expansion-ai)\.test\.mjs)$/,
 ohanami_qa:/^(?:games\/ohanami[^/]*\.js|tests\/ohanami[^/]+)$/
};
export function specializedQualityScopes(changes,previous,current,before,after){
 const actual=changes.filter(({path})=>!path.startsWith('.github/workflows/')&&path!=='tools/sdk-release-scope.mjs');
 return {...Object.fromEntries(Object.entries(qualityPaths).map(([key,re])=>[key,actual.some(x=>re.test(legacyPath(x.path)))])),
 connectivity_qa:connectivityFocus(actual,previous,current),
 dice_qa:diceFocus(actual,previous,current,before,after)};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [base,mode]=process.argv.slice(2),changes=changesSince(base);
 if(mode==='--focus'){
  const games=JSON.parse(readFileSync('games/index.json','utf8')).games;
  const files=execFileSync('git',['ls-files','-z','tests'],{encoding:'utf8'}).split('\0').filter(Boolean);
  console.log(JSON.stringify(focusTests(changes,games,files)));
 }else if(mode==='--connectivity'||mode==='--dice'||mode==='--quality'){
  const old=JSON.parse(execFileSync('git',['show',base+':games/index.json'],{encoding:'utf8'})),now=JSON.parse(readFileSync('games/index.json','utf8'));
  const a=[...old.games,...(old.archivedGames||[])],b=[...now.games,...(now.archivedGames||[])];
  if(mode==='--connectivity')console.log(connectivityFocus(changes,a,b));
  else {
   let before;try{before=execFileSync('git',['show',base+':sdk/core/theme-spec.js'],{encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch{before=execFileSync('git',['show',base+':core/theme-spec.js'],{encoding:'utf8'})}const after=readFileSync('sdk/core/theme-spec.js','utf8');
   console.log(mode==='--quality'?JSON.stringify(specializedQualityScopes(changes,a,b,before,after)):diceFocus(changes,a,b,before,after));
  }
 }else console.log(classify(changes,{manual:mode==='--manual'}));
}
