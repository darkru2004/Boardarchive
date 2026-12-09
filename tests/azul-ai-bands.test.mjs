// S4 Azul AI policy-band diagnostic; existing regression suites are unchanged.
import assert from 'node:assert/strict';
import mod from '../games/azul.js';
import { makeRng } from '../core/rng.js';
for(const n of [2,3,4])for(const mode of ['classic','gray']){
  const s=mod.engine.create(n,mode,173000+n,0),r=makeRng(173001+n);
  for(let k=0;k<18&&!mod.isOver(s);k++){
    const before=JSON.stringify(s),opts={seat:s.turn,allySeats:[],rivalSeats:[]};
    for(const band of [[2,3],[4,5,6],[7,8],[9,10]]){
      const tr={skill:band[0],aggression:7,risk:3,patience:8,targetMode:'leader'},tb=JSON.stringify(tr);
      const a=mod.botChoose(s,tr,makeRng(k+99),opts);
      assert.equal(JSON.stringify(tr),tb);
      for(const skill of band.slice(1))assert.deepEqual(mod.botChoose(s,{...tr,skill},makeRng(k+99),opts),a);
      assert(mod.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(a.move)));
    }
    const hidden=JSON.parse(before);hidden.bag.reverse();hidden.discard.reverse();hidden.rng^=1234;
    const t={skill:10,aggression:5,risk:5,patience:5};
    assert.deepEqual(mod.botChoose(s,t,makeRng(123),opts),mod.botChoose(hidden,t,makeRng(123),opts));
    const legal=mod.legalMoves(s);
    assert.deepEqual(mod.botChoose(s,{skill:1,random:true},makeRng(99),opts).move,legal[Math.floor(makeRng(99).next()*legal.length)]);
    assert.equal(JSON.stringify(s),before);
    assert(mod.applyMove(s,mod.botChoose(s,t,r,opts).move));
    mod.engine.validate(s);
  }
}
console.log('Azul: S4 band equivalence, public information only, random path and legality OK');
