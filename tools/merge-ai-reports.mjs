// Usage: node tools/merge-ai-reports.mjs output.json input1.json input2.json ...
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {mergeReports} from './ai-report-merge.mjs';
const [out,...inputs]=process.argv.slice(2);
if(!out||inputs.length<2)throw Error('output and at least two input files required');
if(existsSync(out)||inputs.some(p=>resolve(p)===resolve(out)))throw Error('output must be a new file');
const result=mergeReports(inputs.map(p=>JSON.parse(readFileSync(p,'utf8'))));
result.batchPaths=inputs;
writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({game:result.report.gameId,completed:result.report.completed,blocks:result.report.blocks,batches:result.batchCount},null,2));
