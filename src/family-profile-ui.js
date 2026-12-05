import {h,avatar,modal,toast} from './ui.js';
import {newFamily,saveFamily,activeFamilyProfile,PROFILE_COLORS,PROFILE_ICONS} from '../core/family-profile.js';

export function familyProfileButton(app) {
  const p=activeFamilyProfile(app.familyProfiles);
  return h('button',{class:'btn small',id:'familyProfileButton',type:'button',style:'display:flex;align-items:center;gap:8px;max-width:100%;margin:8px 0',onclick:()=>openFamilyProfiles(app)},
    p?avatar(app,null,32,p):null,p?'프로필 · '+p.name:'개인 프로필 설정');
}
export function openFamilyProfiles(app) {
  let draft=structuredClone(app.familyProfiles||newFamily()),saving=false;
  const content=h('div',{}),msg=h('p',{class:'muted',role:'status'},'이 기기에서 사용할 프로필을 선택하세요. 실명 대신 별명을 사용하세요.');
  const save=h('button',{class:'btn go grow',type:'button',id:'familyProfileSave'},'저장');
  const close=h('button',{class:'btn',type:'button',onclick:()=>m.close()},'취소');
  const m=modal([h('h2',{},'개인 프로필'),content,msg,h('div',{class:'row'},close,save)]);
  function render(){
    content.replaceChildren(...draft.profiles.map(p=>{
      const name=h('input',{type:'text',maxlength:12,value:p.name,'aria-label':'닉네임',style:'width:100%;box-sizing:border-box;'});
      name.oninput=()=>{p.name=name.value;};
      const icon=h('select',{'aria-label':'아바타'},...PROFILE_ICONS.map(x=>h('option',{value:x,selected:x===p.initial},x)));
      icon.onchange=()=>{p.initial=icon.value;render();};
      const colors=h('select',{'aria-label':'대표 색상'},...PROFILE_COLORS.map((x,i)=>h('option',{value:x,selected:x===p.color},['파랑','분홍','초록','주황','보라','갈색'][i])));
      colors.onchange=()=>{p.color=colors.value;render();};
      return h('div',{class:'paper',style:'margin-bottom:8px;--r:0deg;'},h('div',{class:'row',style:'align-items:center;gap:8px'},avatar(app,null,44,p),h('div',{class:'grow'},name),h('button',{class:'btn small'+(draft.activeId===p.id?' on':''),type:'button','aria-pressed':draft.activeId===p.id?'true':'false',onclick:()=>{draft.activeId=p.id;render();}},draft.activeId===p.id?'선택됨':'선택')),h('div',{class:'row',style:'gap:8px;margin-top:8px;'},icon,colors));
    }));
  }
  save.onclick=async()=>{if(saving)return;saving=true;save.disabled=true;try{app.familyProfiles=await saveFamily(app.storage,draft);m.close();toast('프로필을 저장했어요.');app.render();}catch(e){msg.textContent=e.message;}finally{saving=false;save.disabled=false;}};
  render();return m;
}
