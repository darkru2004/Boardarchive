// Conservative release lanes. Only tracked docs/ Markdown and existing static
// presentation files may use fast paths; unknown/control/deleted runtime files fail closed.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';

const isDoc=p=>/^docs\/[^\0]+\.md$/i.test(p);
const isVisual=p=>/^(?:src|games)\/[^\0]+\.css$/i.test(p)||/^assets\/[^\0]+\.(?:png|jpe?g|webp|gif|avif|svg)$/i.test(p);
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
 for(const {path} of changes){
  if(!path.startsWith('games/'))continue;
  const part=path.slice(6).split('/')[0].replace(/\.(?:m?js|css|json)$/i,'');
  if(part==='index')continue;
  prefixes.add(part);
  for(const e of entries){
   const entry=e.file?.replace(/\.js$/,'');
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
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [base,mode]=process.argv.slice(2),changes=changesSince(base);
 if(mode==='--focus'){
  const games=JSON.parse(readFileSync('games/index.json','utf8')).games;
  const files=execFileSync('git',['ls-files','-z','tests'],{encoding:'utf8'}).split('\0').filter(Boolean);
  console.log(JSON.stringify(focusTests(changes,games,files)));
 }else console.log(classify(changes,{manual:mode==='--manual'}));
}
