import {activeBadge,profileBadge,attachFamilyBadges,localFamilyIdentity,wireFamilyProfile} from '../../sdk/core/family-profile.js';
// Online lobby; local Wi-Fi UI remains unchanged.
import {h,modal,toast} from '../../sdk/src/ui.js';
import {applyUiKit,uiRole} from '../../sdk/src/ui-kit.js';
import {createOnlineRoom,joinOnlineRoom} from '../../sdk/core/online-link.js';
import {onlineGuestLimit,inviteURL,readySlots,mapGuests} from '../../sdk/core/online-lobby.js';
import {compatInfo,checkCompat} from '../../sdk/core/compat.js';
import {createSeatSetup} from './seat-setup.js';
import {makeNetGuest} from '../../sdk/core/netplay.js';
import {launchGame,launchGuestGame} from './host.js';

function sheet(app,game,title,stop){
  const body=h('div',{id:'onlineBody'}),msg=h('div',{class:'muted',role:'status',style:'min-height:24px;margin:8px 0'}),cancel=h('button',{class:'btn grow'},'취소');
  const m=modal([h('div',{class:'brand',style:'font-size:28px'},title,h('small',{},'ONLINE')),body,msg,h('div',{class:'row'},cancel)],{onClose:stop});
  m.el.id='onlineSheet';applyUiKit(app,game,m.el);uiRole(m.el.querySelector('.sheetm'),'panel-modal');uiRole(cancel,'button-secondary');cancel.onclick=stop;
  return {m,body,msg,cancel};
}
function endRoom(room){if(!room)return;try{if(room.ready&&room.seat===0)room.end();}catch{}room.close();}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast('복사했어요.');}catch{window.prompt('복사할 내용',text);}}
function waitFor(test,subscribe,signal,ms,error){
  return new Promise((resolve,reject)=>{let done=false,off=()=>{},t;
    const finish=e=>{if(done)return;done=true;clearTimeout(t);off();signal?.removeEventListener('abort',abort);e?reject(e):resolve();};
    const abort=()=>finish(Error('취소했어요.'));
    const check=()=>{try{if(test())finish();}catch(e){finish(e);}};
    t=setTimeout(()=>finish(Error(error)),ms);off=subscribe(check);signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();else check();
  });
}
export function openOnlineHost(app,entry,count,difficulty){
  const max=onlineGuestLimit(entry,count);if(!max)return toast('이 게임은 온라인 방을 지원하지 않아요.');
  const ctl=new AbortController();let closed=false,room=null,busy=false,starting=false,transferred=false,offs=[];
  const approved=new Map(),watched=new Map(),problems=new Map(),badges=new Map(),compat=compatInfo(entry),localBadge=wireFamilyProfile(localFamilyIdentity(app.familyProfiles));
  const clean=()=>{offs.splice(0).forEach(f=>f());for(const x of watched.values())x.off();watched.clear();};
  const stop=()=>{if(closed)return;closed=true;ctl.abort();clean();if(!transferred)endRoom(room);s.m.close();};
  const s=sheet(app,entry.id,'온라인 방 만들기',stop);
  s.msg.textContent='최대 인간 인원을 선택하세요. 빈자리는 AI로 채울 수 있어요.';
  s.body.append(h('div',{class:'row',style:'flex-wrap:wrap;gap:8px'},...[...Array(max)].map((_,i)=>h('button',{class:'btn grow',onclick:()=>begin(i+1)},'최대 '+(i+2)+'명'))));
  async function begin(n){
    if(busy||closed)return;busy=true;s.msg.textContent='온라인 서버에 연결 중…';
    try{room=await createOnlineRoom({game:entry.id,capacity:n+1,signal:ctl.signal});if(closed){endRoom(room);return;}
      const slots=h('div',{}),start=h('button',{class:'btn go grow',id:'onlineStart',disabled:true},'게임 시작');
      uiRole(start,'button-primary');
      const code=h('div',{id:'onlineRoom',style:'font-family:var(--fd);font-size:44px;letter-spacing:6px;text-align:center;margin:12px 0'},room.code);
      const url=inviteURL(location.href,entry.id,room.code);
      const editor=createSeatSetup({app,entry,count,difficulty,onChange:valid=>{start.disabled=starting||!readySlots(room,approved).length||room.locked||!room.ready||!valid;}});
      s.body.replaceChildren(h('div',{class:'muted'},entry.name+' · 총 '+count+'인'),code,
        h('div',{class:'row',style:'gap:8px;flex-wrap:wrap'},h('button',{class:'btn grow',onclick:()=>copyText(room.code)},'방 번호 복사'),h('button',{class:'btn grow',onclick:()=>copyText(url)},'초대 링크 복사')),slots,editor.el,h('div',{class:'row',style:'margin-top:12px'},start));
      function render(){
        if(closed)return;
        const ready=readySlots(room,approved).sort((a,b)=>a-b);
        if(!starting)editor.update(ready);
        slots.replaceChildren(h('div',{class:'multi-seat'},h('b',{},'방장 · '+(localBadge?.name||'나')),h('span',{class:'multi-seat-state'},'접속 완료')),...room.presence.filter(p=>p.seat>0).map(p=>h('div',{class:'multi-seat'},h('span',{class:'grow'},(badges.get(p.seat)?.name||'참가자 '+p.seat)+' · '+(problems.get(p.seat)||(!p.reserved?'빈자리':!p.online?'연결 끊김':ready.includes(p.seat)?'준비 완료':'버전 확인 중'))),p.reserved&&!starting&&!room.locked?h('button',{class:'btn small',onclick:()=>{try{room.kick(p.seat);}catch(e){s.msg.textContent=e.message;}}},'내보내기'):null)));
        start.disabled=starting||!ready.length||room.locked||!room.ready||!editor.valid();
        s.msg.textContent=starting?'게임 시작 준비 중…':'인간 '+(1+ready.length)+'명 · AI '+(count-1-ready.length)+'명';
      }
      function watch(slot,link){
        watched.get(slot)?.off();approved.delete(slot);problems.delete(slot);badges.delete(slot);
        const off=link.on('message',m=>{if(m.kind!=='lobby-hello'||starting||room.getPeer(slot)!==link)return;const c=checkCompat(compat,m.payload);if(c.ok){approved.set(slot,link);problems.delete(slot);badges.set(slot,wireFamilyProfile(m.payload?.profile));}else{approved.delete(slot);badges.delete(slot);problems.set(slot,c.message);}try{link.send('lobby-check',compat);}catch{}render();});
        watched.set(slot,{link,off});try{link.send('lobby-check',compat);}catch{}render();
      }
      offs.push(room.on('peer',watch),room.on('peerLost',slot=>{watched.get(slot)?.off();watched.delete(slot);approved.delete(slot);problems.delete(slot);badges.delete(slot);render();}),room.on('presence',render),room.on('status',()=>{if(!closed){start.disabled=true;s.msg.textContent='서버 연결이 끊겼어요. 방을 다시 만들어 주세요.';}}));
      for(const p of room.presence)if(p.seat>0&&room.getPeer(p.seat))watch(p.seat,room.getPeer(p.seat));
      render();
      start.onclick=async()=>{
        if(starting||closed)return;const chosen=readySlots(room,approved).sort((a,b)=>a-b);if(!chosen.length)return;editor.update(chosen);if(!editor.valid())return;const chosenSeats=editor.getSeats();starting=true;editor.setLocked(true);render();
        try{
          // Kick unapproved reservations before locking. Game participants remain fixed.
          room.lock(chosen);
          await waitFor(()=>{if(!room.ready)throw Error('서버 연결이 끊겼어요.');return room.locked;},fn=>room.on('presence',fn),ctl.signal,10000,'방 잠금에 실패했어요.');
          if(room.presence.some(p=>p.seat>0&&p.reserved!==chosen.includes(p.seat))||chosen.some(x=>!room.getPeer(x)?.ready||approved.get(x)!==room.getPeer(x)))throw Error('참가자가 나갔어요. 새 방을 만들어 주세요.');
          const seats=attachFamilyBadges(chosenSeats,localBadge,chosen.map(slot=>badges.get(slot)));
          const guests=mapGuests(seats,chosen,room);
          clean();transferred=true;closed=true;s.m.close();
          try{await launchGame(app,entry,seats,entry.mode==='coop'?null:difficulty,null,{guests,onlineRoom:room});}catch(e){endRoom(room);toast('실행 오류: '+e.message);}
        }catch(e){if(closed)return;clean();endRoom(room);s.msg.textContent=e.message;s.cancel.textContent='닫기';start.disabled=true;}
      };
    }catch(e){if(closed)return;endRoom(room);s.msg.textContent=e.message;s.cancel.textContent='닫기';}
  }
}

export function openOnlineJoin(app,preset=null){
  const ctl=new AbortController();let closed=false,busy=false,room=null,session=null,transferred=false;
  const stop=()=>{if(closed)return;closed=true;ctl.abort();if(!transferred){session?.close();room?.close();}s.m.close();};
  const s=sheet(app,'all','온라인 참가',stop);
  const entries=app.games.filter(g=>onlineGuestLimit(g,g.players.max)>0);
  const select=h('select',{id:'onlineGame',class:'btn',style:'width:100%'},h('option',{value:'',disabled:true,selected:true},'게임을 선택하세요'),...entries.map(g=>h('option',{value:g.id},g.name)));
  const input=h('input',{id:'onlineCode',inputmode:'numeric',maxlength:6,placeholder:'000000',style:'font-family:var(--fd);font-size:36px;letter-spacing:6px;text-align:center;width:100%;box-sizing:border-box;padding:8px;margin:8px 0'});
  const go=h('button',{class:'btn go grow',id:'onlineJoinGo'},'참가');uiRole(go,'button-primary');
  if(preset){input.value=preset.code||'';select.value=entries.some(g=>g.id===preset.game)?preset.game:'';}
  input.oninput=()=>{input.value=input.value.replace(/\D/g,'').slice(0,6);};
  s.body.replaceChildren(h('label',{for:'onlineGame',class:'muted'},'게임 선택'),select,input,h('div',{class:'row'},go));s.msg.textContent=preset&&!select.value?'초대된 게임이 없어요. 앱을 업데이트하거나 게임을 확인하세요.':'초대 링크 또는 게임과 방 번호로 참가하세요.';
  go.onclick=async()=>{
    if(busy||closed)return;const entry=entries.find(g=>g.id===select.value);if(!entry||!/^\d{6}$/.test(input.value)){s.msg.textContent='게임과 방 번호를 확인해 주세요.';return;}
    busy=true;go.disabled=true;select.disabled=true;input.disabled=true;
    let off=()=>{};
    try{
      room=await joinOnlineRoom({game:entry.id,code:input.value,signal:ctl.signal});if(closed){room.close();return;}
      const link=room.getPeer(0);if(!link?.ready)throw Error('방장이 연결되어 있지 않아요.');
      const compat=compatInfo(entry),localBadge=wireFamilyProfile(localFamilyIdentity(app.familyProfiles)),hello={...compat,...(localBadge?{profile:localBadge}:{})};let answered=false,confirmed=false,bad=null;
      off=link.on('message',m=>{if(m.kind!=='lobby-check')return;const c=checkCompat(compat,m.payload);if(!c.ok){bad=Error(c.message);return;}confirmed=true;if(!answered){answered=true;try{link.send('lobby-hello',hello);}catch{}}});
      link.send('lobby-hello',hello);
      session=makeNetGuest({link,compat});s.msg.textContent='참가 완료 · 방장이 게임을 시작할 때까지 기다리는 중…';
      await waitFor(()=>{if(bad)throw bad;if(session.lost||!link.ready)throw Error('방장과 연결이 끊겼어요.');if(session.compat&&!session.compat.ok)throw Error(session.compat.message);return !!(confirmed&&session.start&&session.view);},fn=>{const a=[session.on('start',fn),session.on('view',fn),session.on('compat',fn),session.on('lost',fn),link.on('message',fn),room.on('status',fn)];return()=>a.forEach(f=>f());},ctl.signal,600000,'방장이 게임을 시작하지 않았어요.');
      off();if(closed){session.close();room.close();return;}transferred=true;closed=true;s.m.close();
      try{await launchGuestGame(app,entry,session,link);}catch(e){session.close();room.close();toast('실행 오류: '+e.message);}
    }catch(e){off();session?.close();room?.close();if(closed)return;s.msg.textContent=e.message+' · 필요하면 방장에게 빈자리 해제를 요청하세요.';go.disabled=false;select.disabled=false;input.disabled=false;busy=false;session=null;room=null;}
  };
}
