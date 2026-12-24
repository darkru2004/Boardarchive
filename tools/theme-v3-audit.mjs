// Reproducible Stage 1 static entry-source census. Read-only; no rendering or game changes.
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const games=JSON.parse(read('games/index.json')).games.filter(g=>g.file);
const seen=new Set();
const rows=games.map(g=>{
 if(seen.has(g.id))throw Error('duplicate game '+g.id);seen.add(g.id);
 const s=read('games/'+g.file),n=re=>(s.match(re)||[]).length;
 return {id:g.id,uiRoleRefs:n(/data-ui-role|dataset\.uiRole|ctx(?:\?\.)?\.ui\??\.(?:role|button|panel|avatar|bubble|counter|slot|decor)/g),numberRefs:n(/ctx(?:\?\.)?\.numbers\b/g),numberMotionRefs:n(/ctx(?:\?\.)?\.numberMotion\b/g),fontVariableRefs:n(/--(?:ufk|ufd|fk|fd)\b/g),fontFamilyDecls:n(/font-family\s*:/g),fontSizeDecls:n(/font-size\s*:/g),skinRefs:n(/data-skin/g),shadowRefs:n(/attachShadow|attachShadowScope/g),iframeRefs:n(/iframe|srcdoc/g),cardDigitGroups:g.art?.groups?.filter(a=>/^(digit-|op-)/.test(a.id)).length||0};
});
const active=rows.filter(r=>!games.find(g=>g.id===r.id).retired);
const totals={registered:rows.length,active:active.length,uiRoleGames:active.filter(r=>r.uiRoleRefs).length,numberApiGames:active.filter(r=>r.numberRefs+r.numberMotionRefs).length,fontVariableGames:active.filter(r=>r.fontVariableRefs).length,shadowGames:active.filter(r=>r.shadowRefs).length,iframeGames:active.filter(r=>r.iframeRefs).length,fontSizeDecls:active.reduce((n,r)=>n+r.fontSizeDecls,0),skinGames:active.filter(r=>r.skinRefs).length,cardDigitGroupsGames:active.filter(r=>r.cardDigitGroups).length};
if(process.argv.includes('--check-baseline')){
 const b=JSON.parse(read('docs/THEME-V3-STAGE1-AUDIT.json'));
 if(JSON.stringify(totals)!==JSON.stringify(b.totals)||JSON.stringify(rows)!==JSON.stringify(b.games))throw Error('source census changed since baseline');
 console.log('Stage 1 baseline matches all '+rows.length+' registered sources:',JSON.stringify(totals));
}else console.log(JSON.stringify({totals,games:rows},null,2));
