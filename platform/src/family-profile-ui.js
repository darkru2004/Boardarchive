import {listFamilyEntries,familyStats,familyProgress} from '../../sdk/core/family-ledger.js';
import {h,avatar,modal,toast} from '../../sdk/src/ui.js';
import {newFamily,saveFamily,activeFamilyProfile,PROFILE_COLORS,PROFILE_ICONS} from '../../sdk/core/family-profile.js';
import {activeOnly} from '../../sdk/core/characters.js';

export function familyProfileButton(app) {
  const p=activeFamilyProfile(app.familyProfiles);
  return h('button',{class:'btn small',id:'familyProfileButton',type:'button',style:'display:flex;align-items:center;gap:8px;max-width:100%;margin:8px 0',onclick:()=>openFamilyProfiles(app)},
    p?avatar(app,null,32,p):null,p?'프로필 · '+p.name:'개인 프로필 설정');
}
export function openFamilyProfiles(app) {
  let draft=structuredClone(app.familyProfiles||newFamily()),saving=false;
  const content=h('div',{}),stats=h('div',{class:'paper',style:'margin-bottom:8px;--r:0deg;'}),msg=h('p',{class:'muted',role:'status'},'이 기기에서 사용할 프로필을 선택하세요. 실명 대신 별명을 사용하세요.');
  const save=h('button',{class:'btn go grow',type:'button',id:'familyProfileSave'},'저장');
  const close=h('button',{class:'btn',type:'button',onclick:()=>m.close()},'취소');
  const m=modal([h('h2',{},'개인 프로필'),content,stats,msg,h('div',{class:'row'},close,save)]);m.el.id='familyProfileSheet';
  let revision=0;
  async function renderStats(){
    const token=++revision;
    try{
      const entries=await listFamilyEntries(app.storage,draft.activeId),data=familyStats(entries),progress=familyProgress(entries);
      if(token!==revision)return;
      const rows=Object.entries(data.games).filter(([,g])=>g.head.played).sort(([a],[b])=>a.localeCompare(b));
      stats.replaceChildren(
        h('h3',{},'개인 전적'),
        h('div',{id:'familyLevel',style:'font-weight:bold'},'Lv. '+progress.level+' · '+progress.xp+' EXP'),
        h('progress',{value:progress.levelXp,max:progress.nextXp,'aria-label':'다음 레벨 경험치',style:'width:100%;'}),
        h('small',{class:'muted'},'다음 레벨까지 '+(progress.nextXp-progress.levelXp)+' EXP · 승패 관계없이 완료하면 +10'),
        h('p',{},'완료 '+data.played+'판 · AI '+data.ai+'판 · 연결 '+data.network+'판 · 협력 '+data.coop+'판'),
        h('p',{},'승리 '+data.wins+'판 · 협력 클리어 '+data.cleared+'판'),
        h('p',{},'부녀 상대 전적 '+data.head.wins+'승 '+data.head.losses+'패 '+data.head.ties+'무'),
        h('small',{class:'muted'},'대타 개입 '+data.assisted+'판은 승패·경험치에서 제외 · 기존 기록은 그대로 유지'),
        ...rows.map(([id,g])=>h('div',{},(app.games.find(x=>x.id===id)?.name||id)+' · '+g.head.wins+'승 '+g.head.losses+'패 '+g.head.ties+'무')),
        h('details',{},h('summary',{},'개인 업적 '+progress.achievements.filter(a=>a.unlocked).length+'/'+progress.achievements.length),...progress.achievements.map(a=>h('div',{style:'padding:4px 0;'},(a.unlocked?'★ ':'☆ ')+a.name+' · '+a.progress+'/'+a.target)))
      );
    }catch{if(token===revision)stats.textContent='전적을 불러오지 못했어요.';}
  }
  function render(){
    renderStats();
    content.replaceChildren(...draft.profiles.map(p=>{
      const name=h('input',{type:'text',maxlength:12,value:p.name,'aria-label':'닉네임',style:'width:100%;box-sizing:border-box;'});
      name.oninput=()=>{p.name=name.value;};
      const icon=h('select',{'aria-label':'아바타'},...PROFILE_ICONS.map(x=>h('option',{value:x,selected:x===p.initial},x)));
      icon.onchange=()=>{p.initial=icon.value;delete p.avatarCharacterId;render();};
      const colors=h('select',{'aria-label':'대표 색상'},...PROFILE_COLORS.map((x,i)=>h('option',{value:x,selected:x===p.color},['파랑','분홍','초록','주황','보라','갈색'][i])));
      colors.onchange=()=>{p.color=colors.value;render();};
      const roster=activeOnly(app.characters||[]);
      const selected=roster.find(c=>c.id===p.avatarCharacterId);
      const pick=id=>{if(id)p.avatarCharacterId=id;else delete p.avatarCharacterId;render();};
      const options=h('div',{style:'display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:6px;margin-top:8px;'},
        h('button',{class:'btn small',type:'button','aria-pressed':!selected?'true':'false',onclick:()=>pick(null),style:'display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;'},avatar(app,null,42,{color:p.color,initial:p.initial}),'이모지'),
        ...roster.map(c=>h('button',{class:'btn small'+(selected?.id===c.id?' on':''),type:'button','aria-label':c.name+' 초상화','aria-pressed':selected?.id===c.id?'true':'false',onclick:()=>pick(c.id),style:'display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:5px 2px;'},avatar(app,null,42,{color:c.color,initial:c.initial,avatarCharacterId:c.id}),h('span',{style:'font-size:11px;line-height:1.2;overflow-wrap:anywhere;'},c.name))));
      return h('div',{class:'paper',style:'margin-bottom:8px;--r:0deg;'},h('div',{class:'row',style:'align-items:center;gap:8px'},avatar(app,null,44,p),h('div',{class:'grow'},name),h('button',{class:'btn small'+(draft.activeId===p.id?' on':''),type:'button','aria-pressed':draft.activeId===p.id?'true':'false',onclick:()=>{draft.activeId=p.id;render();}},draft.activeId===p.id?'선택됨':'선택')),h('div',{class:'row',style:'gap:8px;margin-top:8px;'},icon,colors),h('details',{style:'margin-top:8px;'},h('summary',{},'캐릭터 초상화 · '+(selected?.name||'이모지')),options));
    }));
  }
  save.onclick=async()=>{if(saving)return;saving=true;save.disabled=true;try{app.familyProfiles=await saveFamily(app.storage,draft);m.close();toast('프로필을 저장했어요.');app.render();}catch(e){msg.textContent=e.message;}finally{saving=false;save.disabled=false;}};
  render();return m;
}
