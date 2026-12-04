// Regenerate the portable lab from the exact branch modules; no dependency or network.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url), read=p=>readFileSync(new URL(p,root),'utf8');
const files=['core/layout-geometry.js','core/layout-panel-plan.js','src/layout-viewport.js','src/layout-presets.js','src/layout-engine.js','src/layout-zones.js','src/layout-panels.js','src/layout-lab.js'];
const modules=files.map(p=>'\n// '+p+'\n'+read(p).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
if(/<\/script/i.test(modules))throw Error('unsafe script terminator');
const bundle=read('labs/layout-lab.html').replace(/<link rel="stylesheet"[^>]*>/g,'').replace('</head>','<style>\n'+read('src/layout-engine.css')+'\n'+read('labs/layout-lab.css')+'\n</style></head>').replace(/<script type="module" src="[^"]*"><\/script>/,'<script type="module">\n'+modules+'\n</script>');
const out=new URL('labs/layout-lab-offline.html',root);writeFileSync(out,bundle);console.log(fileURLToPath(out));
