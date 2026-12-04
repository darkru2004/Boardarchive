import assert from 'node:assert/strict';
import {THEME_IDS,PROFILES,TYPE,NUMERIC_ROLES,GEOMETRY,VIEWPORTS,DOMAINS,contrastReport,cssVariables,REFERENCE} from '../core/theme-v3-spec.js';
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
check(THEME_IDS.length===10);check(DOMAINS.length===9);check(VIEWPORTS.length===5);check(GEOMETRY.buttonMin===44);check(Object.isFrozen(PROFILES.casino.fonts));
for(const id of THEME_IDS){const p=PROFILES[id];check(p.id===id);check(p.numberAtlasKey==='number:'+id+':atlas');check(p.fontScope==='_theme:'+id);check(p.uiAssetScope==='skin:theme-'+id+':');check(p.dice.material&&p.dice.tray&&p.token.material);check(Object.keys(cssVariables(id)).length>=15);for(const r of contrastReport(id))check(r.pass,id+' '+r.role+' '+r.ratio);}
check(new Set(THEME_IDS.map(id=>PROFILES[id].finish.surface)).size===10);
const imageRoles=new Set(['score-total','score-round','score-final','health','attack','defense','resource','delta']);
for(const id of imageRoles)check(Object.hasOwn(NUMERIC_ROLES,id),'missing major role '+id);
for(const [id,p] of Object.entries(NUMERIC_ROLES)){
 if(id==='card-face'){check(p.mode==='identity'&&!p.atlas);continue}
 check(TYPE[id]);
 check(p.atlas===imageRoles.has(id),'atlas policy '+id);
 check(p.authoritative===(id!=='delta'),'authoritative '+id);
 if(p.atlas){check(p.minAtlasPx===(id==='delta'?28:16),'atlas minimum '+id);check(TYPE[id].size>=p.minAtlasPx,'actual font size '+id);}
 else check(p.mode==='text','text-only '+id);
}
check(TYPE['score-round'].size===TYPE['score-projected'].size);check(REFERENCE.players.length===3);check(TYPE.label.size>=12);
console.log('V3 stage 2 contract checks:',count);
