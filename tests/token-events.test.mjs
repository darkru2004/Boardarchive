import assert from 'node:assert/strict';
import {tokenModel,planTokenEvents} from '../sdk/core/token-model.js';
function eventTests(model,planTokenEvents,check){
 const defs=model.definitions([{type:'ruby',kind:'chip'}]),zones=[{id:'a'},{id:'b'}];
 const t=(id,quantity,zoneId)=>({id,type:'ruby',quantity,visibility:'public',location:{zoneId}});
 const v=(revision,tokens)=>model.normalize({revision,tokens,zones},defs);
 const p=v(0,[t('s',20,'a'),t('d',1,'b')]),n=v(1,[t('s',10,'a'),t('d',11,'b')]);
 const ev={id:'e',kind:'transfer',type:'ruby',quantity:10,from:{tokenId:'s'},to:{tokenId:'d'}};
 check('bounded transfer',planTokenEvents(p,n,[ev])[0].samples===6);
 check('revision gap',planTokenEvents(p,v(2,n.tokens),[ev]).length===0);
 check('first view',planTokenEvents(null,n,[ev]).length===0);
 check('dedup event',planTokenEvents(p,n,[ev,ev]).length===1);
 check('wrong delta',planTokenEvents(p,n,[{...ev,quantity:11}]).length===0);
 check('unknown endpoint',planTokenEvents(p,n,[{...ev,from:'bad'}]).length===0);
 check('aggregate delta budget',planTokenEvents(p,n,[{...ev,quantity:5},{...ev,id:'f',quantity:6}]).length===1);
 check('global ghost cap',planTokenEvents(p,n,[{...ev,quantity:5},{...ev,id:'f',quantity:5}]).reduce((a,x)=>a+x.samples,0)===8);
 check('location endpoints',planTokenEvents(p,n,[{...ev,from:{zoneId:'a'},to:{zoneId:'b'}}]).length===1);
 const mask=v(1,[{id:'s',visibility:'masked',quantity:null,location:{zoneId:'a'}},t('d',11,'b')]);
 check('public to masked rejected',planTokenEvents(p,mask,[ev]).length===0);
 const oldMask=v(0,[t('s',20,'a'),{id:'d',visibility:'masked',quantity:null,location:{zoneId:'b'}}]);
 check('masked to public rejected',planTokenEvents(oldMask,n,[ev]).length===0);
 const move={id:'m',kind:'move',type:'ruby',quantity:1,from:'x',to:'x'};
 check('move validated',planTokenEvents(v(0,[t('x',1,'a')]),v(1,[t('x',1,'b')]),[move]).length===1);
 check('no-op move',planTokenEvents(v(0,[t('x',1,'a')]),v(1,[t('x',1,'a')]),[move]).length===0);
 check('gain',planTokenEvents(p,n,[{id:'g',kind:'gain',type:'ruby',quantity:10,to:'d'}]).length===1);
 check('consume',planTokenEvents(p,n,[{id:'c',kind:'consume',type:'ruby',quantity:10,from:'s'}]).length===1);
 check('malformed event safe',planTokenEvents(p,n,[null,{}, {...ev,quantity:Infinity}]).length===0);
}
eventTests(tokenModel,planTokenEvents,(n,v)=>assert.ok(v,n));
