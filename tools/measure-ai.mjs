// Node 22+ recommended. Writes reports under tools/ai-reports, never runtime traits.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {parseCharacters} from '../sdk/core/characters.js';
import {measure,sensitivity,gameKind} from './ai-quality.mjs';
import {bohnanzaQa,measureSpecial,roleRunner} from './ai-special.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const [id,countArg,blocksArg,seedArg,optionsArg]=process.argv.slice(2);
const catalog=read('games/index.json'),raw=read('sdk/data/characters.json'),parsed=parseCharacters(raw);
if(parsed.errors.length)throw Error(parsed.errors.join('; '));
if(!id||id==='list'){
 console.log(JSON.stringify(catalog.games.filter(g=>!g.retired).map(g=>({id:g.id,version:g.version,players:g.players,kind:g.players.max===1?'solo-skip':g.id==='bohnanza'?'negotiation':g.id==='embalming-girl'?'role-outcome':g.mode==='coop'?'coop':'competitive'})),null,2));
}else{
 const entry=catalog.games.find(g=>g.id===id&&!g.retired);if(!entry)throw Error('unknown/retired game '+id);
 const count=countArg===undefined?Math.max(2,entry.players.min):Number(countArg),blocks=blocksArg===undefined?5:Number(blocksArg),seed=seedArg===undefined?20261204:Number(seedArg),options=optionsArg?JSON.parse(optionsArg):{};
 if(!Number.isInteger(count)||count<entry.players.min||count>entry.players.max||gameKind(entry,count)==='solo'||!Number.isInteger(blocks)||blocks<1||!Number.isInteger(seed))throw Error('invalid count/blocks/seed; solo excluded');
 if(!entry.file)throw Error('standalone HTML: use its own AI verification harness');
 const path=join(root,'games',entry.file),mod=(await import(pathToFileURL(path).href)).default;
 if(mod?.meta?.id!==entry.id||mod?.meta?.version!==entry.version)throw Error('catalog/module mismatch');
 const special=['bohnanza','embalming-girl'].includes(id);
 if(special&&Object.keys(options).length)throw Error('special adapter supports default options only');
 const report=special?measureSpecial(entry,parsed.characters,id==='bohnanza'?bohnanzaQa(readFileSync(path,'utf8')):roleRunner(mod),{count,blocks,seed}):measure(mod,entry,parsed.characters,{count,blocks,seed,options});
 const probes=special?null:sensitivity(mod,entry,parsed.characters,{count,games:5,maxSamples:100,seed:seed+1,options});
 const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
 const output={schemaVersion:1,source:{gameHash:hash(path),charactersHash:hash(join(root,'sdk/data/characters.json')),runnerHash:hash(join(root,'sdk/core/runner.js')),qualityHash:hash(join(root,'tools/ai-quality.mjs')),adapterHash:special?hash(join(root,'tools/ai-special.mjs')):null,dataVersion:raw.dataVersion},report,probes};
 const dir=join(root,'tools/ai-reports');mkdirSync(dir,{recursive:true});const file=join(dir,id+'-'+count+'p-'+seed+'-'+blocks+'b.json');writeFileSync(file,JSON.stringify(output,null,2)+'\n');console.log(file);console.log(JSON.stringify({completed:report.completed,planned:report.planned,failures:report.failures.length,steps:report.steps,samples:probes?.sampled??0,probeFailures:probes?.failures.length??0},null,2));
 if(report.failures.length||probes?.failures.length)process.exitCode=1;
}
