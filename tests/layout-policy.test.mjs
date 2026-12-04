import {readFileSync} from 'node:fs';
import {LAYOUT_POLICY,getLayoutPolicy,canUseManagedLayout} from '../src/layout-policy.js';
import {PILOTS} from '../src/layout-pilot-adapter.js';
const registry=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games;
let n=0;const ok=(x,m)=>{if(!x)throw Error(m);n++};
const active=registry.filter(g=>!g.retired), retired=registry.filter(g=>g.retired);
ok(active.length===32,'active registry count; review changes explicitly');
ok(Object.keys(LAYOUT_POLICY).length===active.length,'policy count');
for(const g of active){const p=LAYOUT_POLICY[g.id];ok(!!p,g.id);ok(!canUseManagedLayout(g.id),g.id+' no implicit activation');ok(canUseManagedLayout(g.id,[g.id])===Object.hasOwn(PILOTS,g.id),g.id+' approval consistency');ok(Object.isFrozen(p),g.id+' immutable');}
for(const g of retired)ok(!canUseManagedLayout(g.id,[g.id]),g.id+' retired');
ok(getLayoutPolicy('unknown').strategy==='native','unknown native');
ok(!canUseManagedLayout('__proto__',['__proto__']),'prototype');
ok(getLayoutPolicy('ticket-to-ride',{edition:'nordic-2007'}).preferredOrientation==='portrait','Nordic');
ok(getLayoutPolicy('ticket-to-ride',{edition:'usa-2004'}).preferredOrientation==='landscape','USA');
ok(Object.values(LAYOUT_POLICY).filter(p=>p.strategy==='managed').length===9,'direct managed');
ok(Object.values(LAYOUT_POLICY).filter(p=>p.strategy==='shell').length===2,'native shell');
ok(Object.values(LAYOUT_POLICY).filter(p=>p.strategy==='native-option').length===11,'optional');
ok(Object.values(LAYOUT_POLICY).filter(p=>p.strategy==='native-portrait').length===10,'portrait');
console.log('LAYOUT POLICY PASS',n,'assertions');
