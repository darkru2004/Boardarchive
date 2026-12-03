import {TTL,TICKET_TTL,validCode,validToken,validSeat,randomToken,randomCode,digest,createRoom,freeSeat,route,parseFrame,consumeRate,alive,ticketValid,sealSlots} from "./protocol.js";
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const fail=(error,status=400)=>json({error},status);
async function body(req){const reader=req.body?.getReader();if(!reader)throw Error("body");let n=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2048){await reader.cancel();throw Error("body");}parts.push(value);}const buf=new Uint8Array(n);let at=0;for(const p of parts){buf.set(p,at);at+=p.length;}const x=JSON.parse(new TextDecoder().decode(buf));if(!x||typeof x!=="object"||Array.isArray(x))throw Error("body");return x;}
function cors(res,origin){const h=new Headers(res.headers);h.set("Access-Control-Allow-Origin",origin);h.set("Vary","Origin");h.set("Access-Control-Allow-Methods","POST, OPTIONS");h.set("Access-Control-Allow-Headers","Content-Type");return new Response(res.body,{status:res.status,headers:h});}
export default {async fetch(req,env){
  const u=new URL(req.url),origin=req.headers.get("Origin")||"";
  if(u.pathname==="/health"&&req.method==="GET")return json({ok:true,protocol:1});
  if(!String(env.ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).includes(origin)||!origin)return fail("origin",403);
  if(req.method==="OPTIONS")return cors(new Response(null,{status:204}),origin);
  const isCreate=u.pathname==="/v1/rooms"&&req.method==="POST";
  const match=u.pathname.match(/^\/v1\/rooms\/(\d{6})\/(join|ticket|socket)$/);
  if(!isCreate&&!match)return cors(fail("not_found",404),origin);
  if(match&&(match[2]==="socket"?req.method!=="GET":req.method!=="POST"))return cors(fail("method",405),origin);
  const limiter=isCreate?env.CREATE_LIMIT:env.ACCESS_LIMIT;
  const {success}=await limiter.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"});
  if(!success)return cors(fail("rate_limit",429),origin);
  if(isCreate){
    let data;try{data=await body(req);createRoom(data.game,data.capacity,"",0);}catch{return cors(fail("invalid_room"),origin);}
    for(let i=0;i<5;i++){const code=randomCode();const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
      const res=await stub.fetch(new Request("https://room.internal/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,code})}));
      if(res.status!==409)return cors(res,origin);}
    return cors(fail("try_again",503),origin);
  }
  const [,code,op]=match;if(!validCode(code))return cors(fail("code"),origin);
  const stub=env.ROOMS.get(env.ROOMS.idFromName(code));
  const res=await stub.fetch(new Request("https://room.internal/"+op,req));
  return res.status===101?res:cors(res,origin);
}};
export class Room {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.room=null;ctx.blockConcurrencyWhile(async()=>{this.room=await ctx.storage.get("room")||null;});}
  async save(){await this.ctx.storage.put("room",this.room);}
  sockets(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1);}
  current(seat){return this.sockets().find(ws=>ws.deserializeAttachment()?.seat===seat);}
  send(ws,msg){if(ws)try{ws.send(JSON.stringify(msg));}catch{}}
  presence(){return Array.from({length:this.room.capacity},(_,seat)=>({seat,reserved:!!this.room.seats[seat],online:!!this.current(seat),connection:this.current(seat)?.deserializeAttachment()?.connection||null}));}
  announce(){if(!this.room)return;for(const ws of this.sockets())this.send(ws,{type:"presence",locked:this.room.locked,seats:this.presence()});}
  async destroy(){for(const ws of this.ctx.getWebSockets())try{ws.close(4000,"room_closed");}catch{}this.room=null;await this.ctx.storage.deleteAll();await this.ctx.storage.deleteAlarm();}
  async alarm(){if(this.room&&!alive(this.room,Date.now()))await this.destroy();else if(this.room)await this.ctx.storage.setAlarm(this.room.expires);}
  async fetch(req){return this.ctx.blockConcurrencyWhile(async()=>{
    const op=new URL(req.url).pathname.slice(1),now=Date.now();
    if(this.room&&!alive(this.room,now))await this.destroy();
    if(op==="create"){
      if(this.room)return fail("occupied",409);
      try{const b=await body(req),token=randomToken();this.room=createRoom(b.game,b.capacity,await digest(token),now);await this.save();await this.ctx.storage.setAlarm(this.room.expires);return json({code:b.code,seat:0,token,game:b.game,capacity:b.capacity,expires:this.room.expires},201);}catch{return fail("invalid_room");}
    }
    if(!this.room)return fail("room_missing",404);
    if(op==="join"){
      const seat=freeSeat(this.room);if(seat<0)return fail("room_unavailable",409);
      let b;try{b=await body(req);}catch{return fail("invalid_body");}
      if(b.game!==this.room.game)return fail("game_mismatch",409);
      const token=randomToken();this.room.seats[seat]={hash:await digest(token)};await this.save();this.announce();
      return json({seat,token,game:this.room.game,capacity:this.room.capacity,expires:this.room.expires},201);
    }
    if(op==="ticket"){
      let b;try{b=await body(req);}catch{return fail("invalid_body");}
      if(!validSeat(b.seat)||!validToken(b.token))return fail("auth",403);
      const s=this.room.seats[b.seat];if(!s||s.hash!==await digest(b.token))return fail("auth",403);
      const ticket=randomToken();s.ticketHash=await digest(ticket);s.ticketExpires=now+TICKET_TTL;await this.save();return json({ticket,expires:s.ticketExpires});
    }
    if(op==="socket"){
      if(req.headers.get("Upgrade")?.toLowerCase()!=="websocket")return fail("upgrade",426);
      const offered=(req.headers.get("Sec-WebSocket-Protocol")||"").split(",").map(x=>x.trim());
      const ticket=offered.find(x=>x.startsWith("ticket."))?.slice(7);
      if(!offered.includes("ba-v1")||!validToken(ticket))return fail("auth",403);
      const hash=await digest(ticket),seat=this.room.seats.findIndex(s=>ticketValid(s,hash,now));if(seat<0)return fail("auth",403);
      const s=this.room.seats[seat];delete s.ticketHash;delete s.ticketExpires;await this.save();
      const old=this.current(seat);if(old)old.close(4001,"replaced");
      const pair=new WebSocketPair(),client=pair[0],server=pair[1];
      this.ctx.acceptWebSocket(server);server.serializeAttachment({seat,connection:randomToken().slice(0,32),window:now,count:0});
      this.send(server,{type:"welcome",seat,game:this.room.game,capacity:this.room.capacity,expires:this.room.expires});
      this.announce();return new Response(null,{status:101,webSocket:client,headers:{"Sec-WebSocket-Protocol":"ba-v1"}});
    }
    return fail("not_found",404);
  });}
  async webSocketMessage(ws,raw){
    const a=ws.deserializeAttachment(),now=Date.now();
    if(!a||!alive(this.room,now)||this.current(a.seat)!==ws){ws.close(4003,"inactive");return;}
    if(!consumeRate(a,now)){ws.close(4008,"rate_limit");return;}ws.serializeAttachment(a);
    const m=parseFrame(raw);if(!m){ws.close(4009,"bad_frame");return;}
    if(m.type==="ping"){this.send(ws,{type:"pong"});return;}
    if(m.type==="data"){
      if(!route(a.seat,m.to,this.room.capacity)||!m.payload||typeof m.payload!=="object"||Array.isArray(m.payload)){this.send(ws,{type:"error",error:"route"});return;}
      const target=this.current(m.to);if(!target){this.send(ws,{type:"unavailable",seat:m.to});return;}
      this.send(target,{type:"data",from:a.seat,payload:m.payload});return;
    }
    if(a.seat!==0){this.send(ws,{type:"error",error:"host_only"});return;}
    if(m.type==="lock"){await this.ctx.blockConcurrencyWhile(async()=>{if(!this.room||this.current(0)!==ws)return;if(m.slots!==undefined){const removed=sealSlots(this.room,m.slots,s=>!!this.current(s));if(!removed){this.send(ws,{type:"error",error:"seal_failed"});return;}for(const i of removed){this.current(i)?.close(4002,"removed");this.room.seats[i]=null;}}this.room.locked=true;await this.save();this.announce();});return;}
    if(m.type==="kick"&&validSeat(m.seat)&&m.seat>0&&!this.room.locked){await this.ctx.blockConcurrencyWhile(async()=>{if(!this.room||this.current(0)!==ws||this.room.locked||!this.room.seats[m.seat])return;this.current(m.seat)?.close(4002,"removed");this.room.seats[m.seat]=null;await this.save();this.announce();});return;}
    if(m.type==="end"){await this.ctx.blockConcurrencyWhile(async()=>{if(this.current(0)===ws)await this.destroy();});return;}
    this.send(ws,{type:"error",error:"command"});
  }
  webSocketClose(ws){this.announce();}
  webSocketError(ws){try{ws.close(1011,"socket_error");}catch{}this.announce();}
}
