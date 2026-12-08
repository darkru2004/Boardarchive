import {h,modal,toast} from './ui.js';
import {STANDING_MOODS,standingKey} from '../core/character-standing.js';
import {loadFrameImage,inspectFrame,drawFrame,setCalibration,calibration,prepareFrame,EYE_X,EYE_Y} from '../core/character-framing.js';

// Local calibration for installed art; no game state or original assets are changed.
export function openCharacterFraming(app,character){
  const id=character.id,labels=['기본','기쁨','생각','놀람','패배'];
  const select=h('select',{'aria-label':'표정'},...STANDING_MOODS.map((m,i)=>h('option',{value:m,disabled:!app.portraits.get(standingKey(id,m))},labels[i])));
  const first=STANDING_MOODS.find(m=>app.portraits.get(standingKey(id,m)));if(!first){toast('설치된 스탠딩 이미지가 없어요.');return;}select.value=first;
  const original=h('div',{style:'position:relative;width:100%;max-width:216px;margin:auto;line-height:0;touch-action:manipulation;cursor:crosshair'});
  const canvas=h('canvas',{style:'display:block;width:100%;max-width:216px;height:auto;margin:auto;background:#ffffff12'});
  const framed=h('div',{style:'position:relative;width:100%;max-width:216px;margin:auto'},canvas,h('div',{style:'position:absolute;left:0;right:0;top:'+(EYE_Y*100)+'%;border-top:1px dashed #edb65f;pointer-events:none'}));
  const zoom=h('input',{type:'range',min:'.55',max:'1.65',step:'.01',style:'width:100%','aria-label':'인물 확대'});
  const x=h('input',{type:'range',min:'0',max:'1',step:'.005','aria-label':'눈 중심 가로',style:'width:100%'});
  const y=h('input',{type:'range',min:'0',max:'1',step:'.005','aria-label':'눈 중심 세로',style:'width:100%'});
  const info=h('p',{class:'muted',style:'margin:6px 0'});
  const marker=h('span',{style:'position:absolute;width:14px;height:14px;border:2px solid #edb65f;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 0 1px #172533'});
  let loaded=null,meta=null,anchor=null,changed=false,revision=0,closed=false;
  const save=h('button',{class:'btn go small',disabled:true},'이 표정 저장');
  const reset=h('button',{class:'btn small',disabled:true},'자동값 복원');
  function redraw(){if(!loaded||!meta||!anchor)return;drawFrame(loaded,meta,anchor,canvas);marker.style.left=anchor.x*100+'%';marker.style.top=anchor.y*100+'%';x.value=anchor.x;y.value=anchor.y;zoom.value=anchor.zoom;}
  async function load(){
    const token=++revision,m=select.value,src=app.portraits.get(standingKey(id,m));
    loaded=meta=anchor=null;save.disabled=reset.disabled=true;original.replaceChildren();info.textContent='원본 읽는 중…';
    try{
      const image=await loadFrameImage(src);if(closed||token!==revision)return;
      meta=inspectFrame(image,id,m);loaded=image;anchor={...meta.anchor};
      image.style.cssText='display:block;width:100%;height:auto';image.alt='눈 사이 중심을 선택할 원본';image.draggable=false;
      original.append(image,marker);redraw();save.disabled=reset.disabled=false;
      info.textContent=calibration(id,m)?'수동 보정값 적용 중':'자동 추정값 적용 중 · 눈 사이 중심을 선택해 보정하세요.';
    }catch{if(token===revision&&!closed)info.textContent='이미지를 읽지 못했어요.';}
  }
  original.addEventListener('click',e=>{if(!loaded||!anchor)return;const rect=loaded.getBoundingClientRect();if(!rect.width||!rect.height)return;anchor.x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));anchor.y=Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));redraw();});
  for(const [slider,prop] of [[x,'x'],[y,'y'],[zoom,'zoom']])slider.addEventListener('input',()=>{if(anchor){anchor[prop]=Number(slider.value);redraw();}});
  select.addEventListener('change',load);
  save.addEventListener('click',()=>{if(anchor&&setCalibration(id,select.value,anchor)){changed=true;info.textContent='수동 보정값 저장 완료. 다른 표정도 선택해 보정할 수 있어요.';}});
  reset.addEventListener('click',()=>{if(setCalibration(id,select.value,null)){changed=true;load();}});
  const content=h('div',{},h('h3',{},character.name+' · 공용 프레이밍'),h('p',{class:'muted'},'원본에서 두 눈 사이 중심을 누르고 크기를 조절하세요. 노란 점선이 공통 눈높이입니다.'),select,
    h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0;align-items:start'},h('div',{},h('small',{},'원본 · 눈 중심 선택'),original),h('div',{},h('small',{},'공용 프레임 미리보기'),framed)),
    h('label',{},'가로 중심',x),h('label',{},'눈높이',y),h('label',{},'인물 크기',zoom),info,h('div',{class:'row wrap'},save,reset,h('button',{class:'btn small',onclick:()=>dialog.close()},'닫기')));
  const dialog=modal(content,{onClose:()=>{closed=true;revision++;if(changed){prepareFrame(id,'neutral',app.portraits.get(standingKey(id,'neutral'))).finally(()=>app.render());}}});
  load();
}
