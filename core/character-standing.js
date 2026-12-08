// Optional character standing renderer. Art/presentation only; never mutates game state.
// Slot order is a permanent asset contract. Existing avatar remains the fallback.
export const STANDING_MOODS=Object.freeze(['neutral','happy','thinking','surprised','defeated']);
export const standingGroup=id=>typeof id==='string'&&/^[a-z0-9-]+$/.test(id)?'standing-'+id:null;
// Shared images use existing portraits storage and common asset JSON.
export const standingKey=(id,mood)=>standingGroup(id)&&STANDING_MOODS.includes(mood)?'standing:'+id+':'+mood:null;
export function commonStandingArt(portraits,id){
  if(!standingGroup(id))return [];
  return STANDING_MOODS.map(mood=>portraits.get(standingKey(id,mood))||null);
}
export function validStandingArt(list){
  return Array.isArray(list)&&list.length===STANDING_MOODS.length&&Array.from(list).every(u=>typeof u==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u));
}
// Game adapters supply public events only. Result always outranks reaction and turn.
export function standingMood({result=null,reaction=null,thinking=false,positive=false}={}){
  if(result==='win')return 1;
  if(result==='lose')return 4;
  if(reaction==='good'||reaction==='win')return 1;
  if(reaction==='bad'||reaction==='overtaken'||reaction==='lose')return 3;
  if(thinking)return 2;
  if(positive)return 1;
  return 0;
}
export function createStandingRenderer({players,art,commonArt,avatar,enabled=true,mood=()=>0,className='ba-standing',selector='[data-av]',seatOf=e=>Number(e.dataset.av)}){
  const cache=new Map(), preloads=[];
  let disposed=false;
  function artFor(seat){
    const p=players[seat], group=standingGroup(p?.characterId);
    if(disposed||!enabled||!p||p.human||p.remote||!group)return null;
    if(!cache.has(group)){
      const common=commonArt?.(p.characterId);
      const list=validStandingArt(common)?common:art?.(group);
      const pack=validStandingArt(list)?list.slice():null;
      cache.set(group,pack);
      if(pack&&typeof Image!=='undefined')for(const src of pack){const img=new Image();img.src=src;preloads.push(img);}
    }
    return cache.get(group);
  }
  const fallback=(e,seat)=>{e.classList.remove(className);delete e.dataset.standingMood;e.replaceChildren(avatar(seat,'css'));};
  function fill(box){
    if(disposed)return;
    box.querySelectorAll(selector).forEach(e=>{
      if(e.firstChild)return;
      const seat=seatOf(e),pack=artFor(seat);
      if(!pack){fallback(e,seat);return;}
      const choice=mood(seat),index=Number.isInteger(choice)&&choice>=0&&choice<STANDING_MOODS.length?choice:0;
      const img=e.ownerDocument.createElement('img');
      e.classList.add(className);e.dataset.standingMood=String(index);
      img.alt=players[seat].name||players[seat].characterId;img.draggable=false;
      img.addEventListener('error',()=>{if(!disposed&&e.firstChild===img)fallback(e,seat);},{once:true});
      e.append(img);img.src=pack[index];
    });
  }
  // Preload only selected players, once per game instance, without waiting.
  if(enabled)players.forEach((_,seat)=>artFor(seat));
  return {fill,dispose(){disposed=true;cache.clear();preloads.length=0;}};
}
