import {cardView} from '../core/card-engine.js';
export function createCardInspector({root,renderer,getCard,canInspect=()=>false,onError=()=>{},onClose=()=>{}}){
 const doc=root?.ownerDocument;if(!doc||!renderer?.render||typeof getCard!=='function')throw new TypeError('inspector requires root, renderer, and public lookup');
 let active=null,dead=false;
 const report=e=>{try{onError(e);}catch{}};
 function close(){const a=active;if(!a)return;active=null;a.dialog.removeEventListener('cancel',a.cancel);a.dialog.removeEventListener('close',a.closed);a.dialog.removeEventListener('click',a.outside);a.button.removeEventListener('click',close);try{if(a.dialog.open)a.dialog.close();}catch{}a.handle.dispose();a.dialog.remove();try{onClose();}catch(e){report(e);}if(a.focus?.isConnected)try{a.focus.focus({preventScroll:true});}catch{}}
 function inspect(zoneId,id){
  if(dead)return false;let v;try{v=cardView(getCard(zoneId,id));if(v.id!==id||v.face!=='front'||!canInspect(zoneId,v))return false;}catch{return false;}
  close();let handle,dialog;try{
   handle=renderer.render(v);dialog=doc.createElement('dialog');dialog.className='ba-card-inspector';dialog.setAttribute('aria-label','카드 상세 보기');
   const panel=doc.createElement('div');panel.className='ba-card-inspector-panel';
   const button=doc.createElement('button');button.type='button';button.className='ba-card-inspector-close';button.textContent='닫기';
   handle.element.classList.add('ba-card-inspector-card');panel.append(button,handle.element);dialog.append(panel);
   const focus=root.activeElement||doc.activeElement;
   const cancel=e=>{e.preventDefault();close();},closed=()=>close(),outside=e=>{if(e.target===dialog)close();};
   active={zoneId,id,signature:JSON.stringify(v),dialog,handle,button,focus,cancel,closed,outside};
   dialog.addEventListener('cancel',cancel);dialog.addEventListener('close',closed);dialog.addEventListener('click',outside);button.addEventListener('click',close);
   root.append(dialog);dialog.showModal();button.focus();return true;
  }catch(e){if(active)close();else{handle?.dispose();dialog?.remove();}report(e);return false;}
 }
 return {inspect,close,reconcile(){if(!active)return;let v;try{v=cardView(getCard(active.zoneId,active.id));if(v.face==='front'&&v.id===active.id&&canInspect(active.zoneId,v)&&JSON.stringify(v)===active.signature)return;}catch{}close();},dispose(){if(dead)return;dead=true;close();},get isOpen(){return !!active;}};
}
