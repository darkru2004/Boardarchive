import test from 'node:test';
import assert from 'node:assert/strict';
import {inventoryErrors,documentTargets,linkErrors} from '../tools/docs-policy.mjs';
test('new, resurrected, deleted and over-cap docs require explicit inventory changes',()=>{
 const policy={max:2,allowed:['README.md','docs/A.md']};
 assert.deepEqual(inventoryErrors(['README.md','docs/A.md','src/a.js'],policy),[]);
 assert.match(inventoryErrors(['README.md','docs/A.md','docs/NEW.md'],policy).join('\n'),/exceeds approved cap/);
 assert.match(inventoryErrors(['README.md','docs/OLD.md'],policy).join('\n'),/New Markdown requires master review/);
 assert.match(inventoryErrors(['README.md'],policy).join('\n'),/Remove deleted Markdown/);
});
test('local Markdown destinations, fragments, references, history and remote links',()=>{
 const text='[a](A.md#part) [b](../README.md) [c](https://github.com/org/repo/blob/sha/docs/OLD.md)\n[ref]: ./B.md#part\n[a](#local) [src](../src/a.js)';
 assert.deepEqual(documentTargets('docs/C.md',text),['docs/A.md','README.md','docs/B.md']);
 assert.deepEqual(linkErrors(['docs/A.md','README.md','docs/B.md','docs/C.md'],p=>p==='docs/C.md'?text:''),[]);
 assert.match(linkErrors(['docs/C.md'],()=>text).join('\n'),/missing Markdown: docs\/A.md/);
});
