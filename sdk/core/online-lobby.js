// Pure lobby logic: transport slots are distinct from game seats.
export function onlineGuestLimit(entry,count){
  if(!entry?.net||entry.retired||entry.test||!Number.isInteger(count)||count<2||count<entry.players.min||count>entry.players.max)return 0;
  return Math.max(0,Math.min(3,count-1,entry.net.multiGuests||entry.net.guests||0));
}
export function inviteURL(href,game,code){
  if(!/^[a-z0-9-]{1,64}$/.test(game)||!/^\d{6}$/.test(code))throw Error('초대 정보 오류');
  const u=new URL(href);u.search='';u.hash='#/';u.searchParams.set('online',code);u.searchParams.set('game',game);return u.href;
}
export function parseInvite(href){
  const u=new URL(href),code=u.searchParams.get('online'),game=u.searchParams.get('game');
  return /^\d{6}$/.test(code||'')&&/^[a-z0-9-]{1,64}$/.test(game||'')?{code,game}:null;
}
export function readySlots(room,approved){
  return room.presence.filter(p=>p.seat>0&&p.online&&room.getPeer(p.seat)?.ready&&approved.get(p.seat)===room.getPeer(p.seat)).map(p=>p.seat);
}
export function mapGuests(seats,slots,room){
  const ordered=seats.filter(p=>p.remote).sort((a,b)=>a.guest-b.guest);
  if(ordered.length!==slots.length||new Set(slots).size!==slots.length)throw Error('참가자 좌석 오류');
  return ordered.map((p,i)=>{const link=room.getPeer(slots[i]);if(!link?.ready)throw Error('참가자 연결이 끊겼어요.');return {seat:p.seat,link,slot:slots[i]};});
}
