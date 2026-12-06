import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {currentIds,readSnapshot,diffIds} from '../tools/permanent-ids.mjs';
const r=JSON.parse(readFileSync(new URL('../games/index.json',import.meta.url),'utf8'));
const ids=['loveletter','regicide','qoc','carcassonne'];
assert.deepEqual(r.archivedGames.map(g=>g.id).sort(),[...ids].sort());
assert(r.archivedGames.every(g=>g.retired===true));
assert(r.games.every(g=>!ids.includes(g.id)));
assert.equal(new Set([...r.games,...r.archivedGames].map(g=>g.id)).size,r.games.length+r.archivedGames.length);
assert.deepEqual(diffIds(readSnapshot(),currentIds()).missing,[]);
console.log('withdrawn games remain reserved for historical compatibility');

assert(!existsSync(new URL('../prototypes/carcassonne',import.meta.url)));
assert(!r.archivedGames.find(g=>g.id==='carcassonne').net);
