import {framedSource} from './character-framing.js';
// Optional character standing renderer. Art/presentation only; never mutates game state.
// Slot order is a permanent asset contract. Existing avatar remains the fallback.
export const STANDING_MOODS=Object.freeze(['neutral','happy','thinking','surprised','defeated']);
export const standingGroup=id=>typeof id==='string'&&/^[a-z0-9-]+$/.test(id)?'standing-'+id:null;
// Shared images use existing portraits storage and common asset JSON.
export const standingKey=(id,mood)=>standingGroup(id)&&STANDING_MOODS.includes(mood)?'standing:'+id+':'+mood:null;
export function commonStandingArt(portraits,id){
  if(!standingGroup(id))return [];
  return STANDING_MOODS.map(mood=>framedSource(id,mood,portraits.get(standingKey(id,mood)))||null);
}
export function validStandingArt(list){
  return Array.isArray(list)&&list.length===STANDING_MOODS.length&&Array.from(list).every(u=>typeof u==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u));
}
// The neutral standing asset is also the canonical static profile; old portraits remain intact.
export function characterPortrait(portraits,id){
  if(!standingGroup(id))return null;
  const src=portraits.get(standingKey(id,'neutral'));
  if(typeof src==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src))return {src,standing:true};
  const fallback=portraits.get(id);return fallback?{src:fallback,standing:false}:null;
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
    const p=players[seat], id=p?.human?(p.profileBadge?.avatarCharacterId??p.avatarCharacterId):p?.characterId, group=standingGroup(id);
    if(disposed||!enabled||!p||p.remote||!group)return null;
    if(!cache.has(group)){
      const common=commonArt?.(id);
      const list=validStandingArt(common)?common:p.human?null:art?.(group);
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

// Common fixed-slot standing presentation. Does not alter game-owned geometry or rules.
// Only explicit public event keys are mapped; unknown events leave the portrait alone.
export function standingEventMood(key){
  if(key==='start')return 0;
  if(key==='good'||key==='win')return 1;
  if(key==='thinking')return 2;
  if(key==='bad'||key==='overtaken')return 3;
  if(key==='lose')return 4;
  return null;
}
export function createStandingAvatars({players,commonArt,refresh=()=>{},enabled=true,ImageCtor=globalThis.Image,setTimer=setTimeout,clearTimer=clearTimeout}){
  const packs=new Map(),moods=new Map(),timers=new Map(),decoded=new Map(),locked=new Set();
  let disposed=false;
  // Local profile art is presentation-only, never an AI identity or a remote protocol field.
  const artId=seat=>{const p=players[seat];if(!enabled||!p||p.remote)return null;const id=p.human?(p.profileBadge?.avatarCharacterId??p.avatarCharacterId):p.characterId;return standingGroup(id)?id:null;};
  function packFor(id){
    if(!packs.has(id)){const pack=commonArt(id);packs.set(id,validStandingArt(pack)?pack:null);}
    return packs.get(id);
  }
  function request(src,seat){
    let record=decoded.get(src);
    if(record){if(record.state==='pending')record.seats.add(seat);return record.state==='ready';}
    if(!ImageCtor){decoded.set(src,{state:'ready'});return true;}
    record={state:'pending',seats:new Set([seat]),img:new ImageCtor()};decoded.set(src,record);
    const settle=state=>{if(disposed)return;record.state=state;record.img=null;for(const s of record.seats)refresh(s);record.seats.clear();};
    record.img.onload=()=>settle('ready');record.img.onerror=()=>settle('failed');record.img.src=src;
    return record.state==='ready';
  }
  function paint(node,seat){
    if(disposed)return node;
    const id=artId(seat),pack=id&&packFor(id),index=moods.get(seat)??0;
    if(!pack)return node;
    let src=pack[index];
    if(!request(src,seat)){src=pack[0];if(!request(src,seat))return node;}
    node.textContent='';node.style.backgroundImage='url("'+src+'")';node.style.backgroundSize='contain';node.style.backgroundPosition='center bottom';node.style.backgroundRepeat='no-repeat';
    node.dataset.baStanding='1';node.dataset.standingMood=String(src===pack[index]?index:0);return node;
  }
  function cancel(seat){if(timers.has(seat)){clearTimer(timers.get(seat));timers.delete(seat);}}
  function set(seat,index,{persistent=false}={}){
    if(disposed||!artId(seat)||locked.has(seat)||!Number.isInteger(index)||index<0||index>4)return;
    cancel(seat);moods.set(seat,index);if(persistent)locked.add(seat);refresh(seat);
    if(index!==0&&!persistent)timers.set(seat,setTimer(()=>{timers.delete(seat);if(!disposed&&!locked.has(seat)){moods.set(seat,0);refresh(seat);}},2600));
  }
  function event(seat,key){const index=standingEventMood(key);if(index!==null)set(seat,index);}
  function finish(result){
    if(typeof result?.coop?.won==='boolean')players.forEach((_,seat)=>set(seat,result.coop.won?1:4,{persistent:true}));
    else for(const row of Array.isArray(result?.ranking)?result.ranking:[])if(Number.isInteger(row.rank)&&row.rank>0)set(row.seat,row.rank===1?1:4,{persistent:true});
  }
  function reset(seat){cancel(seat);locked.delete(seat);moods.delete(seat);if(!disposed)refresh(seat);}
  return {paint,event,set,finish,reset,reactionArt(seat){const id=artId(seat);return id?packFor(id)?.[4]||null:null;},dispose(){disposed=true;for(const seat of timers.keys())cancel(seat);for(const rec of decoded.values())if(rec.img){rec.img.onload=null;rec.img.onerror=null;}decoded.clear();packs.clear();moods.clear();locked.clear();}};
}
