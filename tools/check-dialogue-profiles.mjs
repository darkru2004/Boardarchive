// Authoring data only. Runtime character records remain the source of truth.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const roster = read('../sdk/data/characters.json');
const master = read('../sdk/data/dialogue/profiles.json');
const ids = roster.characters.map(c => c.id);
assert.equal(master.schemaVersion, 1);
assert.equal(master.runtimeStatus, 'authoring-only');
assert.equal(new Set(ids).size, ids.length, 'duplicate character id');
assert.deepEqual(Object.keys(master.profiles).sort(), [...ids].sort(), 'profile roster mismatch');
for (const id of ids) {
  const p = master.profiles[id];
  for (const key of ['archetype','voice','play','emotion','address','contrast']) assert.ok(typeof p[key] === 'string' && p[key].trim(), id+'.'+key);
  assert.equal(p.reference.characterId, id);
  assert.ok(Array.isArray(p.avoid) && p.avoid.length >= 3, id+'.avoid');
  assert.ok(Array.isArray(p.motifs) && p.motifs.length >= 2, id+'.motifs');
  for (const [target, address] of Object.entries(p.targetAddress)) {
    assert.ok(ids.includes(target) && target !== id, id+' invalid target '+target);
    assert.ok(typeof address === 'string' && address.trim(), id+' empty address');
  }
}
if (master.source.dataVersion !== roster.dataVersion) console.warn('Character source version changed; review profile consistency manually.');
console.log('Dialogue master verified: '+ids.length+' profiles. Structural checks only.');
