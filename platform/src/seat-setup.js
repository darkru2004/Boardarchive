import {h} from '../../sdk/src/ui.js';
import {uiRole} from '../../sdk/src/ui-kit.js';
import {drawSeats,layoutSeats,swapGameSeats,canSeparateHumans,humanAdjacency} from '../../sdk/core/seating.js';
import {makeRng} from '../../sdk/core/rng.js';

// Shared pre-game editor. The transport slot is never a game-seat index.
export function createSeatSetup({app,entry,count,difficulty,initialSlots=[],onChange=()=>{}}){
  let mode='spread',strict=false,seats=[],slots=[],selected=-1,locked=false,error='';
  const rng=makeRng();
  const box=h('div',{class:'muted',style:'margin-top:8px',id:'netSeatSetup'});
  const select=h('select',{id:'netSeatMode',class:'btn',style:'width:100%'},...[
    ['spread','분산 배치'],['random','랜덤 배치'],['manual','직접 배치']
  ].map(([value,label])=>h('option',{value},label)));
  const toggle=h('input',{type:'checkbox',id:'netSeatStrict'});
  const strictLabel=h('label',{for:'netSeatStrict',style:'display:flex;align-items:center;gap:8px;margin:8px 0'},toggle,'인간끼리 인접 금지');
  const preview=h('div',{id:'netSeatPreview',style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:4px'});
  const detail=h('div',{role:'status',style:'margin:4px 0'});
  const reroll=h('button',{id:'netSeatReroll',class:'btn small',style:'width:100%;margin-top:4px'},'다시 배치');
  uiRole(reroll,'button-secondary');
  box.append(h('label',{for:'netSeatMode'},'좌석 배치'),select,strictLabel,preview,detail,reroll);
  function possible(){return canSeparateHumans(count,slots.length+1);}
  function valid(){return seats.length===count&&(!strict||(possible()&&!humanAdjacency(seats)));}
  function render(){
    select.value=mode;toggle.checked=strict;select.disabled=locked;toggle.disabled=locked||count<4;reroll.disabled=locked||(strict&&!possible());
    preview.replaceChildren(...seats.map((s,i)=>{
      const label=s.human?'방장':s.remote?'참가자 '+slots[s.guest]:(app.characters.find(c=>c.id===s.characterId)?.name||'AI');
      const b=h('button',{class:'btn small'+(selected===i?' go':''),'data-seat':i,'data-human':s.human||s.remote?'1':'0','aria-pressed':selected===i?'true':'false',style:'min-width:0;white-space:normal;padding:5px;min-height:44px',disabled:locked||mode!=='manual'||strict&&!possible(),onclick:()=>{
        if(selected===-1){selected=i;error='';render();return;}
        try{seats=swapGameSeats(seats,selected,i,strict);error='';}catch(e){error=e.message;}
        selected=-1;render();
      }},(i+1)+' · '+label);return b;
    }));
    detail.textContent=error||(count<4?'인접 금지는 4인 이상에서 가능해요.':strict&&!possible()?'인간 수만큼 AI가 필요해요. 참가자를 줄이거나 옵션을 해제하세요.':mode==='manual'?'두 자리를 차례로 누르면 교환돼요.':'번호 순서대로 원형 좌석이에요.');
    onChange(valid());
  }
  function arrange(which=mode){
    selected=-1;error='';
    if(!(strict&&!possible()))seats=layoutSeats(seats,rng,which,strict);
    render();
  }
  function update(next){
    const fresh=[...next].sort((a,b)=>a-b);
    if(seats.length&&fresh.join(',')===slots.join(','))return;
    slots=fresh;selected=-1;error='';
    seats=drawSeats({characters:app.characters,count,rng,difficulty:difficulty||'random',gameId:entry.id,guests:slots.length,guestNames:slots.map(slot=>'참가자 '+slot)});
    arrange(mode==='manual'?'spread':mode);
  }
  select.onchange=()=>{mode=select.value;arrange();};
  toggle.onchange=()=>{strict=toggle.checked;arrange();};
  reroll.onclick=()=>arrange(mode==='manual'?'random':mode);
  update(initialSlots);
  return {el:box,update,valid,getSeats:()=>{if(!valid())throw Error('좌석 설정을 확인하세요.');return seats.map(s=>({...s}));},setLocked:v=>{locked=!!v;render();}};
}
