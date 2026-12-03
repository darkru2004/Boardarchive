// Board Archive online relay protocol v1. No game state lives on the relay.
export const TTL=6*60*60*1000, TICKET_TTL=30000, MAX_FRAME=65536;
export const validCode=s=>typeof s==="string"&&/^\d{6}$/.test(s);
export const validToken=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
export const validSeat=s=>Number.isInteger(s)&&s>=0&&s<=3;
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");}
export function randomCode(){const a=new Uint32Array(1);do{crypto.getRandomValues(a);}while(a[0]>=4294000000);return String(a[0]%1000000).padStart(6,"0");}
export async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");}
export function createRoom(game,capacity,hostHash,now){
  if(typeof game!=="string"||!/^[a-z0-9-]{1,64}$/.test(game)||!Number.isInteger(capacity)||capacity<2||capacity>4)throw Error("invalid_room");
  return {game,capacity,expires:now+TTL,locked:false,seats:[{hash:hostHash},...Array(capacity-1).fill(null)]};
}
export function freeSeat(room){return room.locked?-1:room.seats.findIndex((s,i)=>i>0&&!s);}
export function route(from,to,capacity){return validSeat(from)&&validSeat(to)&&from<capacity&&to<capacity&&from!==to&&(from===0||to===0);}
export function parseFrame(raw){if(typeof raw!=="string"||raw.length>MAX_FRAME||new TextEncoder().encode(raw).length>MAX_FRAME)return null;try{const x=JSON.parse(raw);return x&&typeof x==="object"&&!Array.isArray(x)&&typeof x.type==="string"?x:null;}catch{return null;}}
export function consumeRate(a,now){if(now-a.window>=1000){a.window=now;a.count=0;}return ++a.count<=30;}
export function alive(room,now){return !!room&&room.expires>now;}
export function ticketValid(seat,hash,now){return !!seat&&seat.ticketHash===hash&&seat.ticketExpires>now;}

// Exact lobby seal: all selected slots must still be reserved and online.
export function sealSlots(room,slots,online){if(!room||room.locked||!Array.isArray(slots)||!slots.length||new Set(slots).size!==slots.length||slots.some(s=>!validSeat(s)||s===0||s>=room.capacity||!room.seats[s]||!online(s)))return null;return room.seats.map((s,i)=>i>0&&s&&!slots.includes(i)?i:null).filter(i=>i!==null);}
