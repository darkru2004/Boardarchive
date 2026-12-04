import assert from 'node:assert/strict';
import {resolveThemeContext,defaultPrefs,setPreference} from '../core/theme-v3-engine.js';
import {THEME_IDS} from '../core/theme-v3-spec.js';
import {v3TokenMaterial,createTokenHost} from '../src/token-host.js';
import {V3_PILOT_GAMES} from '../src/theme-v3-flip7-host.js';
assert.equal(V3_PILOT_GAMES.length,7);
for(const id of THEME_IDS){
 const c=resolveThemeContext({gameId:'flip7',registry:[{id:'flip7'}],settings:{v3:setPreference(defaultPrefs(),{value:id})}});
 assert.ok(['wood','plastic','metal','paper'].includes(v3TokenMaterial(c)));
 let opts;const root={contains:()=>true},ctx={themeV3:{context:c}};
 const h=createTokenHost({app:{},ctx,root,mountEngine(el,o){opts=o;return {setPreferences(){},destroy(){}}}});
 h.mount(root);assert.equal(opts.themeMaterial,v3TokenMaterial(c));h.dispose();
}
assert.equal(v3TokenMaterial(null),null);
console.log('Stage 6A token material mapping and actual host option forwarding: 10 themes passed');
