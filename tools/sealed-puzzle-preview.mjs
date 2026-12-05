// Preview only: build a portable offline HTML with actual lab code. No production files modified.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const out=process.argv[2]||'/tmp/sealed-playtest';mkdirSync(out,{recursive:true});
const bundle=execFileSync('npx',['--yes','esbuild@0.25.12','sealed-lab/puzzles.js','--bundle','--format=iife','--platform=browser','--target=es2022','--log-level=warning'],{encoding:'utf8',maxBuffer:32*1024*1024});
const styles=['src/card-kit.css','sealed-lab/lab.css','sealed-lab/puzzles.css'].map(p=>readFileSync(p,'utf8')).join('\n');
let html=readFileSync('sealed-lab/puzzles.html','utf8').replace(/<link rel="stylesheet"[^>]+>/g,'').replace('</head>','<style>'+styles+'</style></head>').replace('<a href="./index.html">작업대</a>','<small>독립 시험판</small>').replace('<script type="module" src="./puzzles.js"></script>',()=>'<script>'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>');
writeFileSync(out+'/SEALED-Puzzle-Lab.html',html);
console.log('Portable lab HTML: '+Buffer.byteLength(html)+' bytes');
