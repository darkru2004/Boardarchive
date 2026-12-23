import test from 'node:test';
import assert from 'node:assert/strict';
import {tileGeometry,tileDefinition,tileView,tileZones,safeTileArt} from '../sdk/core/tile-model.js';
import {createTileKit,TILE_KIT_VERSION} from '../sdk/src/tile-kit.js';
test('geometry and definitions',()=>{assert.equal(tileGeometry().aspect,28/38);assert.throws(()=>tileGeometry({width:0}));assert.equal(tileDefinition({id:'b1',label:'1삭'}).glyph,'1삭');assert.equal(TILE_KIT_VERSION,1);assert.equal(typeof createTileKit,'function');});
test('masked tiles never carry face identity or selection',()=>{assert.throws(()=>tileView({id:'opaque',face:'back',definitionId:'b1'}));assert.deepEqual(tileView({id:'opaque',face:'back',selected:true,selectable:true}),{id:'opaque',face:'back',pose:'flat',rotation:0,selected:false,selectable:false});});
test('zones validate globally before render',()=>{const defs=new Map([['b1',tileDefinition({id:'b1'})]]),v={id:'a',face:'front',definitionId:'b1'};assert.equal(tileZones([{id:'hand',tiles:[v]}],defs)[0].tiles[0].definitionId,'b1');assert.throws(()=>tileZones([{id:'a',tiles:[v]},{id:'b',tiles:[v]}],defs));assert.throws(()=>tileZones([{id:'a',tiles:[{...v,definitionId:'missing'}]}],defs));assert.throws(()=>tileView({...v,rotation:45}));});
test('art URLs follow existing card security',()=>{const base='https://example.test/game/';assert.equal(safeTileArt('https://evil.test/a.png',base),null);assert.equal(safeTileArt('javascript:alert(1)',base),null);assert.equal(safeTileArt('data:image/png;base64,AAAA',base),'data:image/png;base64,AAAA');});
