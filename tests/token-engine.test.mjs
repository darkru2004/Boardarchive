import assert from 'node:assert/strict';
import {mountTokenEngine,safeArt} from '../sdk/src/token-engine.js';
function runRendererTests(renderer,check){
 const NS='http://www.w3.org/2000/svg';
 class N{
  constructor(doc,tag,ns='http://www.w3.org/1999/xhtml'){this.ownerDocument=doc;this.tagName=tag;this.namespaceURI=ns;this.children=[];this.attributes={};this.listeners=new Map();this.style={setProperty(k,v){this[k]=v;}};this.parentNode=null;this.textContent='';}
  appendChild(n){n.remove();this.children.push(n);n.parentNode=this;return n;}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}}
  replaceChildren(){for(const n of [...this.children])n.remove();}
  setAttribute(k,v){this.attributes[k]=String(v);}
  getAttribute(k){return this.attributes[k]??null;} removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,f){this.listeners.set(k,f);}
  removeEventListener(k,f){if(this.listeners.get(k)===f)this.listeners.delete(k);}
  contains(n){return n===this||this.children.some(c=>c.contains(n));}
  getBoundingClientRect(){return {left:0,top:0,width:44,height:44};}
 }
 const doc={baseURI:'https://example.test/',createElement(t){return new N(this,t);},createElementNS(ns,t){return new N(this,t,ns);}};
 doc.body=doc.createElement('body');const root=doc.createElement('div'),svg=doc.createElementNS(NS,'svg');doc.body.appendChild(root);root.appendChild(svg);
 const defs=[{type:'ruby',kind:'chip',label:'루비',artKey:'ruby'},{type:'pawn',kind:'pawn',fallback:{shape:'pawn'}}];
 let intents=[],diagnostics=[];
 const e=renderer.mountTokenEngine(root,{definitions:defs,resolveAnchor:l=>l.boardId?svg:root,resolveArt:()=> 'javascript:alert(1)',onIntent:x=>intents.push(x),onDiagnostic:x=>diagnostics.push(x)});
 const t={id:'a',type:'ruby',quantity:7,visibility:'public',interactive:true,owner:0,location:{zoneId:'bank'}};
 const b={id:'b',type:'pawn',quantity:1,visibility:'public',location:{boardId:'map',x:30,y:40}};
 const mask={id:'hidden',visibility:'masked',quantity:null,location:{zoneId:'bank',slot:1}};
 const snap=(revision,tokens)=>({revision,zones:[{id:'bank',layout:'vertical'}],tokens});
 check('mount both renderers',e.setView(snap(0,[t,b,mask])).applied&&svg.children.length===1);
 const a=root.children.find(n=>n.attributes['data-token-id']==='a'), h=root.children.find(n=>n.attributes['data-token-id']==='hidden');
 check('fallback and safe URL',a.children[0].children[0].children.length===1&&renderer.safeArt('javascript:alert(1)',doc)===null);
 check('masked DOM neutral',h.attributes['aria-label']==='비공개 토큰'&&!h.attributes.tabindex);
 const child=a.children[0];e.setView(snap(1,[t,b,mask]));
 check('unchanged keyed node',root.children.includes(a)&&a.children[0]===child);
 e.setView(snap(2,[{...t,quantity:6},b,mask]));check('changed keyed node',root.children.includes(a)&&a.children[0]!==child);
 e.setSelection(['a','hidden']);check('selection only public',a.attributes['aria-pressed']==='true'&&!h.attributes['aria-pressed']);
 a.listeners.get('click')({detail:1,stopPropagation(){}});check('intent no state mutation',intents.length===1&&intents[0].tokenId==='a'&&a.attributes['aria-label'].includes('6개'));
 a.listeners.get('keydown')({key:'Enter',repeat:false,stopPropagation(){},preventDefault(){}});check('keyboard intent',intents.length===2&&intents[1].source==='keyboard');
 check('stale ignored',!e.setView(snap(1,[t])).applied&&root.children.includes(a));
 check('invalid atomic',!e.setView(snap(3,[t,t])).applied&&root.children.includes(a)&&diagnostics.length===1);
 e.setView(snap(3,[{...t,states:['locked']},b,mask]));a.listeners.get('click')({detail:1,stopPropagation(){}});check('locked ignored',intents.length===2&&!a.attributes.tabindex);
 check('SVG coordinates',svg.children[0].attributes.transform==='translate(30 40)');
 e.setView(snap(4,[{...t,quantity:0}]));check('zero and removal',!root.children.includes(a)&&svg.children.length===0&&a.listeners.size===0);
 e.destroy();e.destroy();check('destroy idempotent',root.children.length===1&&!e.setView(snap(5,[t])).applied);
 const nums=[], inv=renderer.mountTokenEngine(root,{definitions:defs,adapters:{numbers:{set(node,n){nums.push(n);node.textContent=String(n);}}}});
 const slotSnap=(revision,tokens)=>({revision,zones:[{id:'bank',layout:'slots',capacity:4,showEmpty:true}],tokens});
 inv.setView(slotSnap(0,[{...t,quantity:2}, {...mask,location:{zoneId:'bank',slot:3}}]));
 const layer=root.children.find(n=>n.attributes['data-token-zone']==='bank'),base=layer.children[0];
 check('one shared inventory layer',layer.children.length===3&&base.children.length===5);
 check('public count adapter only',nums.length===1&&nums[0]===2);
 const group=layer.children.find(n=>n.attributes['data-token-id']==='a');
 check('two physical pieces',group.attributes['data-token-pieces']==='2');
 inv.setView(slotSnap(1,[{...t,quantity:1000}]));
 check('slot cap and stable group',layer.children.includes(group)&&group.attributes['data-token-pieces']==='4'&&nums.at(-1)===1000);
 inv.setView(slotSnap(2,[]));check('empty inventory stays',layer.children.length===1&&base.children.length===5);
 inv.destroy();check('inventory cleanup',root.children.length===1);
 const interactions=[],cleanup=[];let hooks;
 const drag=renderer.mountTokenEngine(root,{definitions:defs,onIntent:i=>interactions.push(i),adapters:{input:{ownsPointer:true,attach(h){hooks=h;return()=>cleanup.push('detach');},cancel(){cleanup.push('cancel');}}}});
 drag.setView(snap(0,[t,mask]));
 check('adapter target public only',!!hooks.getInteractionTarget('a')&&!hooks.getInteractionTarget('hidden'));
 check('masked rect blocked',hooks.getAnchorRect('hidden')===null);
 check('stale drop blocked',!hooks.requestIntent({kind:'drop',tokenId:'a',revision:1,target:{zoneId:'bank',slot:1}}));
 check('valid drop forwarded',hooks.requestIntent({kind:'drop',tokenId:'a',revision:0,target:{zoneId:'bank',slot:1}})&&interactions.length===1&&interactions[0].target.slot===1);
 check('drop leaves count unchanged',root.children.find(n=>n.attributes['data-token-id']==='a').attributes['aria-label'].includes('7개'));
 check('invalid drop blocked',!hooks.requestIntent({kind:'drop',tokenId:'a',revision:0,target:{zoneId:'bad'}}));
 const dr=root.children.find(n=>n.attributes['data-token-id']==='a');
 dr.listeners.get('click')({detail:1,stopPropagation(){}});check('external pointer owns click',interactions.length===1);
 drag.cancel();drag.destroy();check('adapter lifecycle cleanup',cleanup.includes('detach')&&!hooks.requestIntent({kind:'activate',tokenId:'a'}));
 const flights=[],sounds=[],cancels=[],numCalls=[];
 const sharedFx={on:true,scope(host){return {on:true,fly(o){flights.push(o);host.appendChild(o.node);o.node.getAnimations=()=>[{cancel(){cancels.push(o.node);}}];return new Promise(()=>{});},sfx(s){sounds.push(s);}};},skip(){throw Error('shared skip forbidden');}};
 const engine=renderer.mountTokenEngine(root,{definitions:defs,adapters:{fx:sharedFx,numbers:{set(n,v){n.textContent=String(v);numCalls.push(['set',v]);},count(n,v){numCalls.push(['count',v]);return new Promise(()=>{});}}}});
 const x={...t,id:'source',quantity:9},y={...t,id:'dest',quantity:2,location:{zoneId:'bank',slot:2}};
 const ev={id:'take',kind:'transfer',type:'ruby',quantity:6,from:'source',to:'dest'};
 engine.setView(snap(0,[x,y]),{animate:true,events:[ev]});
 check('initial view no flight',flights.length===0);
 engine.setView(snap(1,[{...x,quantity:3},{...y,quantity:8}]),{animate:true,events:[ev,ev]});
 check('actual adapter dispatch bounded',flights.length===6&&engine.stats().ghosts===6&&sounds.length===1);
 check('ghost never clones private DOM',flights.every(o=>!o.node.attributes['data-token-id']&&o.hide===false&&o.trail===false&&o.land===false));
 check('number count dispatched',numCalls.filter(c=>c[0]==='count').length===2&&engine.stats().numberJobs===2);
 check('stale update keeps active effects',!engine.setView(snap(1,[x,y])).applied&&engine.stats().ghosts===6);
 engine.cancel();check('cancel owned ghosts and numbers',engine.stats().ghosts===0&&engine.stats().numberJobs===0&&cancels.length===6&&flights.every(o=>!o.node.parentNode));
 check('cancel settles latest counts',numCalls.filter(c=>c[0]==='set').slice(-2).map(c=>c[1]).sort().join(',')==='3,8');
 engine.setView(snap(3,[x,y]),{animate:true,events:[ev]});check('gap no replay',flights.length===6);
 engine.setPreferences({motion:false});engine.setView(snap(4,[{...x,quantity:3},{...y,quantity:8}]),{animate:true,events:[ev]});check('motion off no replay',flights.length===6&&engine.stats().numberJobs===0);
 engine.destroy();check('owned FX host removed',root.children.length===1&&doc.body.children.length===1);
 const broken=renderer.mountTokenEngine(root,{definitions:defs,adapters:{fx:{on:true,scope(){throw Error('broken scope');}}}});
 broken.setView(snap(0,[x,y]));check('failed FX does not break commit',broken.setView(snap(1,[{...x,quantity:3},{...y,quantity:8}]),{events:[ev]}).applied&&broken.getRevision()===1);broken.destroy();check('failed FX host cleaned',root.children.length===1&&doc.body.children.length===1);
 const urls=[],good='data:image/png;base64,AAAA',all=n=>[n,...n.children.flatMap(all)],find=(n,cls)=>all(n).filter(x=>(x.attributes.class||'').split(' ').includes(cls));
 const artEngine=renderer.mountTokenEngine(root,{definitions:[{type:'ruby',kind:'chip',artKey:'token-chip-plastic',tint:'resource',base:'hex',fallback:{color:'#ad4348'}},{type:'pawn',kind:'pawn',artKey:'token-wood-pawn',base:'round',tint:'owner'}],resolveAnchor:l=>l.boardId?svg:root,resolveArt:(id,t)=>{urls.push([id,t?.visibility]);return good;}});
 const av={...t,quantity:1,states:['protected','injured']};
 check('composed HTML and SVG applied',artEngine.setView({revision:0,zones:[{id:'bank',layout:'single',tray:'rect'}],tokens:[av,b,mask]}).applied);
 const tray=root.children.find(n=>n.attributes['data-token-tray']==='bank'),ag=tray.children.find(n=>n.attributes['data-token-id']==='a');
 check('owned tray uses common master',tray.style['background-image'].includes(good));
 check('base image and fallback',find(ag,'ba-token-base-image').length===1&&find(ag,'ba-token-base-fallback').length===1);
 check('resource tint set',find(ag,'ba-token-image')[0].style.filter.includes('hue-rotate'));
 check('state art uses two badges',find(ag,'ba-token-state-art').length===2&&urls.some(x=>x[0]==='token-state-protected'));
 const bp=svg.children.find(n=>n.attributes['data-token-id']==='b');check('SVG base and centered visual',find(bp,'ba-token-base-image').length===1&&find(bp,'ba-token-visual')[0].attributes.transform.includes('scale(.72)'));
 check('masked never resolves art',!urls.some(x=>x[1]==='masked')&&find(tray.children.find(n=>n.attributes['data-token-id']==='hidden'),'ba-token-base-image').length===0);
 const mainImg=find(ag,'ba-token-image')[0],fallback=find(ag,'ba-token-fallback')[0];mainImg.listeners.get('load')();check('image load hides fallback',fallback.hidden===true);mainImg.listeners.get('error')();check('image error restores fallback',fallback.hidden===false&&!mainImg.parentNode);
 artEngine.setView({revision:1,zones:[{id:'bank',layout:'slots',capacity:4,tray:'slot'}],tokens:[av]});
 const slotLayer=root.children.find(n=>n.attributes['data-token-zone']==='bank');check('slot master applied',find(slotLayer,'ba-token-slot').every(n=>n.style['background-image'].includes(good)));
 check('tray removed after mode change',!root.children.includes(tray));artEngine.destroy();check('art layers cleaned',root.children.length===1&&svg.children.length===0);
 const noArt=renderer.mountTokenEngine(root,{definitions:[{type:'ruby',kind:'chip',base:'square',tint:'resource'}],resolveArt:()=>null});
 check('no JSON composed fallback',noArt.setView({revision:0,zones:[{id:'bank',tray:'round'}],tokens:[av]}).applied&&find(root,'ba-token-base-fallback').length===1&&find(root,'ba-token-base-image').length===0);noArt.destroy();check('no JSON cleanup',root.children.length===1);


}
runRendererTests({mountTokenEngine,safeArt},(name,ok)=>assert.ok(ok,name));
console.log('token renderer fake-DOM checks passed');
