// Read-only inventory: content hashes detect byte-identical static media.
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const rows=[],skip=new Set(['.git','node_modules','tests','tools','docs']);
function walk(dir){for(const item of readdirSync(dir,{withFileTypes:true})){
 if(skip.has(item.name)||item.name.startsWith('.'))continue;
 const p=join(dir,item.name);
 if(item.isDirectory())walk(p);
 else if(item.isFile()&&/\.(png|webp|jpe?g|ogg|mp3|wav|m4a|woff2?|ttf|gif|svg)$/i.test(item.name))rows.push({path:relative(root,p),bytes:statSync(p).size,hash:createHash('sha256').update(readFileSync(p)).digest('hex')});
}}
walk(root);
const groups=new Map();for(const r of rows){const group=groups.get(r.hash)||[];group.push(r);groups.set(r.hash,group)}
const duplicates=[...groups.values()].filter(g=>g.length>1);
console.log(JSON.stringify({files:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),duplicateBytes:duplicates.reduce((n,g)=>n+(g.length-1)*g[0].bytes,0),duplicates:duplicates.map(g=>g.map(r=>r.path)),largest:rows.sort((a,b)=>b.bytes-a.bytes).slice(0,10).map(({path,bytes})=>({path,bytes}))},null,2));
