import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {posix,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export function markdownPaths(paths){
 return paths.filter(p=>/\.md$/i.test(p)).sort();
}
export function inventoryErrors(paths,policy){
 const docs=markdownPaths(paths), errors=[], allow=new Set(policy.allowed);
 if(!Number.isInteger(policy.max)||policy.max<0||allow.size!==policy.allowed.length||policy.allowed.some(p=>!/\.md$/i.test(p)))return ['Invalid document policy'];
 if(docs.length>policy.max)errors.push('Markdown count exceeds approved cap: '+docs.length+' / '+policy.max);
 for(const p of docs)if(!allow.has(p))errors.push('New Markdown requires master review and explicit policy update: '+p);
 for(const p of allow)if(!docs.includes(p))errors.push('Remove deleted Markdown from policy: '+p);
 return errors;
}
export function documentTargets(path,source){
 const targets=[];
 // Inline Markdown links and reference definitions. Ignore external URLs and anchor-only links.
 const expressions=[/\]\(\s*<?([^)\s>#?]+\.md)(?:#[^)\s>]*)?>?(?:\s+["'][^)]*)?\)/gi,/^\s{0,3}\[[^\]]+\]:\s*<?([^\s>#?]+\.md)(?:#[^\s>]*)?>?/gmi];
 for(const expression of expressions)for(const m of source.matchAll(expression)){
  let dest=m[1];if(/^[a-z][a-z0-9+.-]*:|^\/\//i.test(dest))continue;
  try{dest=decodeURIComponent(dest)}catch{continue}
  const target=dest.startsWith('/')?posix.normalize(dest.slice(1)):posix.normalize(posix.join(posix.dirname(path),dest));
  targets.push(target);
 }
 return [...new Set(targets)];
}
export function linkErrors(paths,read){
 const existing=new Set(paths), errors=[];
 for(const path of markdownPaths(paths))for(const target of documentTargets(path,read(path))){
  if(!existing.has(target))errors.push(path+' -> missing Markdown: '+target);
 }
 return errors;
}
export function run(root){
 const paths=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean);
 const read=p=>readFileSync(join(root,p),'utf8');
 const policy=JSON.parse(read('tools/docs-policy.json'));
 const errors=[...inventoryErrors(paths,policy),...linkErrors(paths,read)];
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Document policy passed: '+markdownPaths(paths).length+' tracked Markdown files; local Markdown targets verified');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)run(fileURLToPath(new URL('../',import.meta.url)));
