import {planCardIntents} from '../core/card-interaction.js';
import {createCardArtPool,createCardFXAdapter,createCardCountAdapter} from './card-adapters.js';
import {cardId} from '../core/card-engine.js';
import {normalizeSnapshot,projectZone} from '../core/card-zones.js';
import {createCardRenderer} from './card-renderer.js';
import {createCardHand} from './card-hand.js';
import {createCardInspector} from './card-inspector.js';
export function createCardKit({root,definitions=[],backs=[],resolveArt,numbers,numberMotion,fx,fxOwner='game',allowDrop=()=>false,factories,onIntent=()=>{},onError=()=>{}}={}){
 const doc=root?.ownerDocument;if(!doc)throw new TypeError('card kit root required');
 const report=e=>{try{onError(e);}catch{}};
 if(!['game','card'].includes(fxOwner))throw new TypeError('invalid FX owner');
 const pool=createCardArtPool({resolveArt,baseURI:doc.baseURI,onError:report});const counts=createCardCountAdapter({numbers,numberMotion,onError:report});
 const renderer=createCardRenderer({document:doc,definitions,backs,acquireArt:pool.acquire,numbers,factories,onError:report});
 let current=null,dead=false,busy=false,listDialog=null,inputOff=null,inputAdapter=null,suppressClick=false;const mounts=new Map(),materials=new Map();
 function anchor(id,card){const m=mounts.get(id);if(!m||m.shell.hidden)return null;if(card!=null)return m.hand?.getAnchor(card)??null;return m.placeholder?.element??m.hand?.getAnchor(getZone(id)?projectZone(getZone(id)).cards.at(-1)?.id:undefined)??m.shell;}
 const actions=createCardFXAdapter({root,fx:fxOwner==='card'?fx:null,getAnchor:anchor,renderVisual:renderer.renderMotion,onError:report});
 function refreshMaterials(){const wanted=new Map();if(!dead&&fx?.on&&fx.level>=2&&!root.getRootNode?.()?.host){for(const m of mounts.values()){for(const id of m.hand?.getSelection()??[]){const n=m.hand.getAnchor(id)?.querySelector('.ba-card[data-material] .ba-card-body');if(n&&wanted.size<12)wanted.set(n,n.parentElement.dataset.material);}}const n=root.querySelector('.ba-card-inspector[open] .ba-card-inspector-card[data-material] .ba-card-body');if(n&&wanted.size<12)wanted.set(n,n.parentElement.dataset.material);}
 for(const [el,off] of materials)if(!wanted.has(el)||!el.isConnected){try{off();}catch{}el.classList.remove('ba-card-material-active');materials.delete(el);}for(const [el,kind] of wanted)if(!materials.has(el)){try{el.classList.add('ba-card-material-active');const off=fx.material?.(el,{kind,lift:false,gyro:false});if(typeof off==='function')materials.set(el,off);}catch(e){report(e);}}}
 function clearMaterials(){for(const [el,off] of materials){try{off();}catch{}el.classList.remove('ba-card-material-active');}materials.clear();}
 const getZone=id=>current?.zones.find(z=>z.id===id);
 const getCard=(zone,id)=>getZone(zone)?.cards.find(c=>c.id===id);
 const canInspect=(zone,v)=>{const z=getZone(zone);return v.face==='front'&&(z?.inspect==='public-list'||z?.inspect==='front'&&(z.layout.mode==='scatter-stack'?z.cards.at(-1)?.id===v.id:projectZone(z).cards.some(c=>c.id===v.id)));};
 const inspector=createCardInspector({root,renderer,getCard,canInspect,onError:report,onClose:refreshMaterials});
 const node=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 function emit(type,zone,ids,extra={}){if(dead||busy||!current)return false;if(type==='activate'&&suppressClick){suppressClick=false;return false;}const raw={type,zoneId:zone,cardIds:ids,revision:current.revision,...extra};const intent=type==='inspect'?Object.freeze({...raw,cardIds:Object.freeze(ids.slice())}):planCardIntents(current,raw,allowDrop);if(!intent)return false;try{onIntent(intent);return true;}catch(e){report(e);return false;}}
 function connectInput(adapter){if(dead||busy)return false;if(adapter&&typeof adapter.attach!=='function')return false;cancelInput();try{inputOff?.();}catch(e){report(e);}inputOff=null;inputAdapter=null;if(!adapter)return true;try{const off=adapter.attach({root,getView:()=>current,getAnchor:anchor,canSubmit:raw=>!!planCardIntents(current,raw,allowDrop),submit:raw=>{if(dead||busy||!current)return false;const intent=planCardIntents(current,raw,allowDrop);if(!intent)return false;try{onIntent(intent);return true;}catch(e){report(e);return false;}},suppressNextClick:()=>{suppressClick=true;const win=doc.defaultView;win?.setTimeout?.(()=>{suppressClick=false;},0);}});inputOff=typeof off==='function'?off:null;inputAdapter=adapter;return true;}catch(e){report(e);return false;}}
 function cancelInput(){suppressClick=false;try{inputAdapter?.cancel?.();}catch(e){report(e);}}
 function closeList(){const a=listDialog;if(!a)return;listDialog=null;a.dialog.removeEventListener('close',a.closed);try{if(a.dialog.open)a.dialog.close();}catch{}for(const h of a.handles)h.dispose();a.dialog.remove();if(a.focus?.isConnected)try{a.focus.focus({preventScroll:true});}catch{}}
 function openList(id){
  const z=getZone(id);if(dead||busy||!z||z.inspect!=='public-list')return false;
  closeList();inspector.close();const dialog=node('dialog','ba-card-inspector ba-card-list');dialog.setAttribute('aria-label','공개 카드 목록');
  const panel=node('div','ba-card-inspector-panel'),close=node('button','ba-card-inspector-close','닫기'),grid=node('div','ba-card-list-grid'),handles=[];close.type='button';
  const closed=()=>{if(listDialog?.dialog===dialog)closeList();};listDialog={dialog,handles,closed,focus:root.activeElement||doc.activeElement};
  try{for(const v of projectZone(z).publicList){const h=renderer.render(v);handles.push(h);const b=node('button','ba-card-list-item');b.type='button';b.setAttribute('aria-label',h.element.getAttribute('aria-label')||'카드');h.element.setAttribute('aria-hidden','true');b.append(h.element);b.addEventListener('click',()=>{closeList();inspect(id,v.id);});grid.append(b);}if(!handles.length)grid.append(node('span','ba-card-zone-empty','공개 카드 없음'));
   panel.append(close,grid);dialog.append(panel);close.addEventListener('click',closeList);dialog.addEventListener('cancel',e=>{e.preventDefault();closeList();});dialog.addEventListener('close',closed);dialog.addEventListener('click',e=>{if(e.target===dialog)closeList();});root.append(dialog);dialog.showModal();close.focus();return true;
  }catch(e){closeList();report(e);return false;}
 }
 function makeMount(container,id,heightLimit){
  const shell=node('section','ba-card-zone'),header=node('div','ba-card-zone-header'),title=node('span','ba-card-zone-label'),count=node('span','ba-card-zone-count'),browse=node('button','ba-card-zone-browse','공개 목록'),body=node('div','ba-card-zone-body'),empty=node('div','ba-card-zone-empty'),decor=node('div','ba-card-zone-decor');
  browse.type='button';browse.hidden=true;header.append(title,count,browse);shell.append(header,body,decor,empty);shell.hidden=true;container.append(shell);
  const m={id,shell,header,title,count,browse,body,decor,empty,hand:null,holder:null,key:null,placeholder:null,heightLimit};
  browse.addEventListener('click',()=>openList(id));
  return m;
 }
 function releaseMount(m){counts.clear(m.count);m.hand?.dispose();m.placeholder?.dispose();m.shell.remove();}
 function prepareMount(m,z,animate=false){
  if(!z)return {abort(){},commit(){m.hand?.dispose();m.placeholder?.dispose();m.hand=null;m.placeholder=null;m.holder?.remove();m.holder=null;m.key=null;counts.clear(m.count);m.shell.hidden=true;}};
  const p=projectZone(z),key=JSON.stringify([z.layout,z.order,z.selection,z.maxSelection]),fresh=!m.hand||key!==m.key;
  const holder=fresh?node('div','ba-card-zone-hand'):m.holder;
  let hand=m.hand,tx=null,placeholder=null,done=false;
  const placeholderKey=p.placeholder?JSON.stringify([z.backKey,z.aspect]):null;
  const reusePlaceholder=p.placeholder&&m.placeholder&&m.placeholderKey===placeholderKey;
  try{
   if(fresh)hand=createCardHand(holder,{renderer,layout:z.layout,order:z.order,selection:z.selection,maxSelection:z.maxSelection??Infinity,heightLimit:m.heightLimit,onError:report,onActivate:e=>emit('activate',z.id,[e.id])});
   tx=hand.prepareCards(p.cards);if(!tx)throw new Error('zone card prepare failed');
   if(p.placeholder&&!reusePlaceholder){placeholder=renderer.render({id:'__decorative__',face:'back',backKey:z.backKey,...(z.aspect?{aspect:z.aspect}:{})});placeholder.element.removeAttribute('data-card-id');placeholder.element.setAttribute('aria-hidden','true');}
  }catch(e){tx?.abort();if(fresh)hand?.dispose();placeholder?.dispose();throw e;}
  return {abort(){if(done)return;done=true;tx.abort();if(fresh)hand.dispose();placeholder?.dispose();},commit(){
   if(done)return;done=true;tx.commit();
   if(fresh){m.hand?.dispose();m.holder?.remove();m.holder=holder;m.hand=hand;m.key=key;m.body.append(holder);}
   if(!reusePlaceholder){m.placeholder?.dispose();m.placeholder=placeholder;m.placeholderKey=placeholderKey;if(placeholder)m.decor.append(placeholder.element);}
   m.shell.hidden=false;m.shell.dataset.role=z.role;m.shell.dataset.depth=String(p.depth);m.shell.dataset.pileThickness=String(p.thickness);m.shell.style.setProperty('--ba-pile-thickness',p.thickness+'px');
   m.title.textContent=z.label||({hand:'손패',deck:'덱',discard:'버린 카드',market:'시장',tableau:'공개 카드',combat:'전투',reserved:'예약',collection:'획득'}[z.role]||'카드');
   m.count.hidden=z.count===null&&z.role!=='deck'&&z.role!=='discard';counts.set(m.count,z.count,animate);m.count.setAttribute('aria-label',z.count===null?'수량 비공개':z.count+'장');
   m.browse.hidden=z.inspect!=='public-list';m.browse.disabled=p.publicList.length===0;
   m.empty.hidden=!p.empty&&!(p.cards.length===0&&!p.placeholder);m.empty.textContent=p.empty?'카드 없음':'비공개';m.body.hidden=p.cards.length===0;m.decor.hidden=!p.placeholder;
   // Detached fresh holders initially have zero width; schedule/measure after attach.
   try{if(fresh||!m.body.hidden)hand.refreshLayout();}catch(e){report(e);}
  }};
 }
 function setView(raw,{presentedCardIds=[],presentedEventIds=[]}={}){
  if(dead||busy)return false;busy=true;const txs=[];
  try{
   const next=normalizeSnapshot(raw,current,renderer.validateView);if(!next)return false;
   for(const m of mounts.values())txs.push(prepareMount(m,next.zones.find(z=>z.id===m.id),next.animate));
   const plans=fxOwner==='card'?actions.capture(current,next,{presentedCardIds,presentedEventIds}):[];cancelInput();actions.cancel();clearMaterials();
   // All schema/geometry/renderer staging completed before committing any zone.
   current=next;closeList();inspector.reconcile();
   for(const tx of txs)tx.commit();refreshMaterials();actions.play(plans);return true;
  }catch(e){for(const tx of txs)tx.abort();report(e);return false;}finally{busy=false;}
 }
 function mountZone(container,{id,heightLimit=null}={}){
  if(dead||busy)throw new Error('card kit unavailable');cardId(id);if(!container||container.ownerDocument!==doc||!root.contains(container)||mounts.has(id))throw new TypeError('invalid or duplicate zone mount');
  const m=makeMount(container,id,heightLimit);try{prepareMount(m,getZone(id)).commit();mounts.set(id,m);}catch(e){releaseMount(m);throw e;}
  return {dispose(){if(mounts.get(id)!==m)return;mounts.delete(id);releaseMount(m);closeList();inspector.close();refreshMaterials();}};
 }
 function inspect(id,card){if(dead||busy)return false;closeList();const ok=inspector.inspect(id,card);if(ok){refreshMaterials();emit('inspect',id,[card]);}return ok;}
 return {mountZone,setView,inspect,connectInput,openPublicList:openList,closeInspector(){closeList();inspector.close();refreshMaterials();},setSelection(id,ids){if(dead||busy)return [];const result=mounts.get(id)?.hand?.setSelection(ids)??[];refreshMaterials();return result;},setSort(id,fn){return !dead&&!busy?mounts.get(id)?.hand?.setSort(fn)??false:false;},getAnchor(id,card){const m=mounts.get(id);return card==null?m?.shell??null:m?.hand?.getAnchor(card)??null;},getView:()=>current,refreshLayout(){if(!dead&&!busy)for(const m of mounts.values())m.hand?.refreshLayout();},cancel(){cancelInput();actions.cancel();closeList();inspector.close();clearMaterials();counts.finish();},stats(){return {art:pool.stats(),fx:actions.stats(),materials:materials.size,layout:[...mounts.values()].reduce((acc,m)=>{const s=m.hand?.stats();if(s){acc.layoutRuns+=s.layoutRuns;acc.geometryWrites+=s.geometryWrites;}return acc;},{layoutRuns:0,geometryWrites:0})};},dispose(){if(dead)return;dead=true;cancelInput();try{inputOff?.();}catch(e){report(e);}inputOff=null;inputAdapter=null;actions.dispose();clearMaterials();closeList();inspector.dispose();for(const m of mounts.values())releaseMount(m);mounts.clear();counts.dispose();renderer.dispose();pool.dispose();current=null;}};
}
