/* Optional editor gesture bridge; use controller directly with external DnD engines. */
export function createNetworkEditController({editor,makeCommands,onPreview=()=>{},onCommit=()=>{},onCancel=()=>{}}={}){
  if(!editor||typeof editor.preview!=='function'||typeof editor.commit!=='function'||typeof makeCommands!=='function')throw Error('INVALID_CONTROLLER');
  const copy=x=>JSON.parse(JSON.stringify(x));let session=null,dead=false;
  const fail=reason=>({ok:false,reason,revision:editor.revision});
  function cancel(reason='CANCELLED'){if(!session)return false;session=null;onPreview(null);onCancel(reason);return true}
  function begin(source){
    if(dead)return fail('CONTROLLER_DESTROYED');
    if(source==null)return fail('INVALID_SOURCE');
    cancel('REPLACED');session={source:copy(source),revision:editor.revision,target:null,commands:null,result:null};
    return {ok:true,revision:session.revision};
  }
  function update(target,{force=false}={}){
    if(dead||!session)return fail(dead?'CONTROLLER_DESTROYED':'NO_SESSION');
    if(editor.revision!==session.revision){cancel('STALE_REVISION');return fail('STALE_REVISION')}
    if(target==null){session.target=null;session.commands=null;session.result=null;onPreview(null);return fail('NO_TARGET')}
    if(!force&&session.result&&JSON.stringify(target)===JSON.stringify(session.target))return copy(session.result);
    let commands,result;
    try{commands=copy(makeCommands(copy(session.source),copy(target),editor.snapshot()));result=editor.preview(commands)}catch(e){result=fail(e.message)}
    session.target=copy(target);session.commands=commands??null;session.result=result;
    onPreview(copy(result));return copy(result);
  }
  function drop(target){
    if(!session)return fail(dead?'CONTROLLER_DESTROYED':'NO_SESSION');
    if(arguments.length){const r=update(target,{force:true});if(!r.ok){cancel(r.reason);return r}}
    if(!session.result?.ok){const r=session.result??fail('NO_VALID_PREVIEW');cancel(r.reason);return copy(r)}
    const {commands,revision}=session;session=null;
    const r=editor.commit(commands,{expectedRevision:revision});onPreview(null);
    if(r.ok)onCommit(copy(r));else onCancel(r.reason);
    return r;
  }
  function destroy(){if(!dead){cancel('DESTROYED');dead=true}}
  return {begin,update,drop,cancel,destroy,get active(){return session!==null}};
}

export function mountNetworkEditInput(element,{controller,hitTest,screenToWorld=(x,y)=>({x,y}),threshold=7}={}){
  if(!element?.addEventListener||!controller||typeof hitTest!=='function'||typeof screenToWorld!=='function'||!Number.isFinite(threshold)||threshold<0)throw Error('INVALID_INPUT_CONFIG');
  let pointer=null,dead=false;const doc=element.ownerDocument;
  const locate=(e,phase)=>{const p=screenToWorld(e.clientX,e.clientY);return hitTest(p,phase,e)};
  function release(){if(!pointer)return;const id=pointer.id;pointer=null;try{if(element.hasPointerCapture?.(id))element.releasePointerCapture(id)}catch{}}
  function cancel(reason){release();controller.cancel(reason)}
  function down(e){
    if(dead||pointer||e.isPrimary===false||e.button!==0)return;
    const source=locate(e,'source');if(source==null)return;
    const result=controller.begin(source);if(!result.ok)return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    try{element.setPointerCapture?.(e.pointerId)}catch{}
    e.preventDefault?.();
  }
  function move(e){
    if(!pointer||pointer.id!==e.pointerId)return;
    if(!pointer.moved&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<threshold)return;
    pointer.moved=true;controller.update(locate(e,'target'));e.preventDefault?.();
  }
  function up(e){
    if(!pointer||pointer.id!==e.pointerId)return;
    const moved=pointer.moved||Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>=threshold;
    release();if(moved)controller.drop(locate(e,'target'));else controller.cancel('TAP');
    e.preventDefault?.();
  }
  function interrupted(e){if(pointer&&pointer.id===e.pointerId)cancel('POINTER_CANCELLED')}
  function key(e){if(e.key==='Escape'&&controller.active){cancel('ESCAPE');e.preventDefault?.()}}
  const bindings=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',interrupted],['lostpointercapture',interrupted]];
  for(const [k,f] of bindings)element.addEventListener(k,f);doc?.addEventListener('keydown',key);
  return {cancel,destroy(){if(dead)return;dead=true;cancel('DESTROYED');for(const [k,f] of bindings)element.removeEventListener(k,f);doc?.removeEventListener('keydown',key)}};
}
