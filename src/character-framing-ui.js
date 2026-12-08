import {h,modal,toast,downloadJson} from './ui.js';
import {STANDING_MOODS,standingKey} from '../core/character-standing.js';
import {loadFrameImage,inspectFrame,drawFrame,setCalibration,calibration,prepareFrame,EYE_X,EYE_Y,buildCharacterReview,exportCalibrations,parseCalibrationFile,importCalibrations} from '../core/character-framing.js';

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
  const content=h('div',{},h('h3',{},character.name+' · 공용 프레이밍'),h('p',{class:'muted'},'인물 크기를 먼저 맞추고 눈 중심을 조정하세요. 노란 점선은 참고 눈높이입니다. 모자·귀·어깨가 잘리더라도 확대율을 유지합니다.'),select,
    h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0;align-items:start'},h('div',{},h('small',{},'원본 · 눈 중심 선택'),original),h('div',{},h('small',{},'공용 프레임 미리보기'),framed)),
    h('label',{},'가로 중심',x),h('label',{},'눈높이',y),h('label',{},'인물 크기',zoom),info,h('div',{class:'row wrap'},save,reset,h('button',{class:'btn small',onclick:()=>dialog.close()},'닫기')));
  const dialog=modal(content,{onClose:()=>{closed=true;revision++;if(changed){prepareFrame(id,'neutral',app.portraits.get(standingKey(id,'neutral'))).finally(()=>app.render());}}});
  load();
}

export function openCharacterExchange(app){
  const characters=app.characters.filter(c=>c.status!=='retired'),ids=characters.map(c=>c.id);
  const review=buildCharacterReview(characters,app.portraits);
  const c=review.counts,mb=(c.encodedChars/1024/1024).toFixed(2);
  const status=h('p',{class:'muted',style:'margin:8px 0'},'설치 원본 '+c.images+'/'+c.expected+'장 · '+c.characters+'명 · 약 '+mb+' MiB (JSON 이미지 데이터)');
  const missing=c.missing?h('details',{},h('summary',{},'미설치 또는 잘못된 이미지 '+c.missing+'장'),h('p',{style:'overflow-wrap:anywhere'},review.missing.map(v=>v.id+' / '+v.mood).join(', '))):h('p',{class:'muted'},'모든 표정 원본이 설치되어 있어요.');
  const file=h('input',{type:'file',accept:'.json,application/json',style:'display:none'});
  const preview=h('div',{style:'margin:8px 0'});
  let pending=null,reading=0;
  const apply=h('button',{class:'btn go small',disabled:true},'보정값 적용');
  const choose=h('button',{class:'btn small',onclick:()=>file.click()},'보정값 JSON 선택');
  file.addEventListener('change',async()=>{
    const f=file.files?.[0];file.value='';const rev=++reading;pending=null;apply.disabled=true;preview.replaceChildren();
    if(!f)return;
    try{
      if(f.size>1024*1024)throw Error('보정값 전용 파일은 1 MiB 이하여야 해요. 이미지 원본 파일을 선택하지 마세요.');
      const data=JSON.parse(await f.text());if(rev!==reading)return;
      const rows=parseCalibrationFile(data,ids);
      if(!rows.length)throw Error('적용할 보정값이 없어요.');
      const overwritten=rows.filter(v=>calibration(v.id,v.mood)).length;
      pending=data;apply.disabled=false;
      preview.textContent=new Set(rows.map(v=>v.id)).size+'명 · '+rows.length+'개 보정값 · 기존 보정값 '+overwritten+'개 갱신. 파일에 없는 항목은 유지합니다.';
    }catch(e){if(rev===reading)preview.textContent=e.message||'JSON 읽기 실패';}
  });
  apply.addEventListener('click',()=>{
    if(!pending)return;
    try{const result=importCalibrations(pending,ids);pending=null;apply.disabled=true;dialog.close();toast(result.characters+'명 · '+result.count+'개 보정값 적용 완료');app.render();}
    catch(e){preview.textContent='저장 실패: '+e.message;}
  });
  const dialog=modal(h('div',{},h('h3',{},'캐릭터 검수·보정 JSON'),status,missing,
    h('p',{class:'muted'},'검수용 파일은 설치된 스탠딩 원본 5종과 현재 수동 보정값만 담습니다. 게임 그림·전적·설정은 제외됩니다.'),
    h('div',{class:'row wrap'},h('button',{class:'btn go small',disabled:!c.images,onclick:()=>downloadJson(review,'boardarchive-character-review.json')},'캐릭터 원본 JSON 내보내기'),h('button',{class:'btn small',onclick:()=>downloadJson(exportCalibrations(ids),'boardarchive-character-framing.json')},'보정값만 내보내기')),
    h('hr',{}),h('p',{class:'muted'},'검수 후 받은 보정값 파일을 선택하고 적용하세요. 기존 이미지는 바꾸지 않습니다.'),
    h('div',{class:'row wrap'},choose,apply,file),preview,h('button',{class:'btn small',onclick:()=>dialog.close()},'닫기')));
}
