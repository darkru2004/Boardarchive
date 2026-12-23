import assert from 'node:assert/strict';
import {TOKEN_ART_IDS,tokenArt} from '../sdk/src/token-art.js';
import {createTokenHost} from '../sdk/src/token-host.js';
function runHostTests(check){
 const good='data:image/png;base64,AAAA',p=new Map([[tokenArt.key('token-chip-plastic'),good],['art:token-engine:token-base-round:01','javascript:alert(1)']]);
 check('27 known IDs',TOKEN_ART_IDS.length===27&&new Set(TOKEN_ART_IDS).size===27);
 check('import key exact',tokenArt.key('token-chip-plastic')==='art:token-engine:token-chip-plastic:01');
 check('valid image resolved',tokenArt.resolve(p,'token-chip-plastic')===good);
 check('unknown and invalid image rejected',!tokenArt.key('unknown')&&tokenArt.resolve(p,'token-base-round')===null);
 let calls=[],closed=0,preferences={motion:true};const child={},root={contains:n=>n===child};const ctx={art:k=>k==='game-token'?[good]:[],fx:{},numberMotion:{}};
 const host=createTokenHost({app:{portraits:p},ctx,root,preferences:()=>preferences,mountEngine(el,o){calls.push({el,o});return {setPreferences(p){calls.push(p)},setView(v){return v},destroy(){closed++;}}}});
 check('lazy host',calls.length===0&&host.available()===1);
 check('game art first',host.resolveArt('game-token')===good);
 let h=host.mount(child,{definitions:[]});check('correct adapter injection',calls[0].o.adapters.fx===ctx.fx&&calls[0].o.adapters.numbers===ctx.numberMotion);
 check('common fallback',calls[0].o.resolveArt('token-chip-plastic')===good);
 preferences={motion:false};h.setView({revision:1});check('live preferences',calls.at(-1).motion===false);
 h.destroy();h.destroy();check('idempotent instance cleanup',closed===1&&host.stats().instances===0);
 host.mount(root);host.dispose();host.dispose();check('host owns only token lifetime',closed===2&&host.stats().closed);
 try{host.mount(root);check('closed host rejects',false)}catch{check('closed host rejects',true)}
 const host2=createTokenHost({app:{portraits:p},ctx,root,mountEngine(){throw Error('should not mount')}});
 try{host2.mount({});check('foreign root rejected',false)}catch(e){check('foreign root rejected',e.message==='TOKEN_HOST_ROOT')}
}
runHostTests((name,ok)=>assert.ok(ok,name));
