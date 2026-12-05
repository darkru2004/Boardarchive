import assert from 'node:assert/strict';
import {createOnlineRoom,joinOnlineRoom,resumeOnlineRoom,ONLINE_URL} from '../core/online-link.js';
import {makeNetHost,makeNetGuest} from '../core/netplay.js';
export async function run(assert){
  const tickets=new Map(),requests=[];let serial=0,r;
  const tok=()=>String(++serial).padStart(64,'0'),response=(x,status=200)=>({ok:status<400,status,json:async()=>x});
  const fetcher=async(url,o)=>{const b=JSON.parse(o.body),p=new URL(url).pathname;requests.push({url,body:b});
    if(p==='/v1/rooms'){r={code:'123456',game:b.game,capacity:b.capacity,expires:Date.now()+3600000,locked:false,seats:Array(b.capacity).fill(null),sockets:new Map()};r.seats[0]=tok();return response({code:r.code,seat:0,token:r.seats[0],game:r.game,capacity:r.capacity,expires:r.expires},201);}
    if(p.endsWith('/join')){const s=r.seats.findIndex(x=>!x);if(r.locked||s<0)return response({error:'room_unavailable'},409);if(b.game!==r.game)return response({error:'game_mismatch'},409);r.seats[s]=tok();return response({seat:s,token:r.seats[s],game:r.game,capacity:r.capacity,expires:r.expires},201);}
    if(r.seats[b.seat]!==b.token)return response({error:'auth'},403);const ticket=tok();tickets.set(ticket,b.seat);return response({ticket,expires:Date.now()+30000});};
  const deliver=(ws,m)=>queueMicrotask(()=>{if(ws.readyState===1)ws.onmessage?.({data:JSON.stringify(m)});});
  const announce=()=>{for(const ws of r.sockets.values())deliver(ws,{type:'presence',locked:r.locked,seats:r.seats.map((t,seat)=>({seat,reserved:!!t,online:r.sockets.has(seat),connection:r.sockets.get(seat)?.connection||null}))});};
  class Socket{constructor(url,p){this.readyState=0;this.bufferedAmount=0;this.protocol='ba-v1';this.connection=tok().slice(-32);assert.ok(!url.includes('ticket'));const t=p[1].slice(7);this.s=tickets.get(t);tickets.delete(t);if(this.s===undefined)throw Error('ticket');queueMicrotask(()=>{if(this.readyState!==0)return;const prev=r.sockets.get(this.s);this.readyState=1;r.sockets.set(this.s,this);deliver(this,{type:'welcome',seat:this.s,game:r.game,capacity:r.capacity});prev?.close(4001);announce();});}
    send(raw){const m=JSON.parse(raw);if(m.type==='data'){const target=r.sockets.get(m.to);if(target)deliver(target,{type:'data',from:this.s,payload:m.payload});else deliver(this,{type:'unavailable',seat:m.to});}else if(m.type==='lock'){r.locked=true;announce();}else if(m.type==='end'){for(const ws of [...r.sockets.values()])ws.close(4000);}}
    close(code=1000){if(this.readyState===3)return;this.readyState=3;if(r.sockets.get(this.s)===this)r.sockets.delete(this.s);queueMicrotask(()=>this.onclose?.({code}));announce();}}
  const opts={fetcher,Socket,base:ONLINE_URL,timeout:1000},tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
  const host=await createOnlineRoom({...opts,game:'uno',capacity:4});assert.equal(host.code,'123456');assert.equal(host.seat,0);assert.equal(host.ready,true);assert.equal(host.presence.length,4);
  await assert.rejects(()=>joinOnlineRoom({...opts,code:host.code,game:'lama'}));
  const guests=[];for(let i=1;i<=3;i++){const g=await joinOnlineRoom({...opts,code:host.code,game:'uno'});guests.push(g);assert.equal(g.seat,i);assert.equal(g.getPeer(0).ready,true);}await tick();for(let i=1;i<=3;i++)assert.equal(host.getPeer(i).ready,true);assert.equal(guests[0].getPeer(2),null);
  const received=[[],[],[]];guests.forEach((g,i)=>g.getPeer(0).on('message',m=>received[i].push(m.payload)));host.getPeer(2).send('view',{private:'seat2'});await tick();assert.deepEqual(received,[[],[{private:'seat2'}],[]]);let from3=null;host.getPeer(3).on('message',m=>from3=m.payload);guests[2].getPeer(0).send('move',{n:3});await tick();assert.deepEqual(from3,{n:3});
  host.lock();await tick();assert.equal(host.locked,true);await assert.rejects(()=>joinOnlineRoom({...opts,code:host.code,game:'uno'}));const old=host.getPeer(2),credential=guests[1].credentials;let lost=0;old.on('status',()=>lost++);guests[1].close();await tick();assert.equal(old.ready,false);assert.equal(lost,1);assert.equal(host.getPeer(1).ready,true);assert.equal(host.getPeer(3).ready,true);
  await assert.rejects(()=>resumeOnlineRoom({...opts,credentials:{...credential,token:'f'.repeat(64)}}));const restored=await resumeOnlineRoom({...opts,credentials:credential});await tick();assert.equal(restored.seat,2);assert.ok(host.getPeer(2)!==old);assert.equal(host.getPeer(2).ready,true);assert.throws(()=>old.send('move',{}));assert.throws(()=>host.getPeer(1).send('view',{tooBig:'가'.repeat(30000)}));let again=null;restored.getPeer(0).on('message',m=>again=m.payload);host.getPeer(2).send('view',{rev:7});await tick();assert.deepEqual(again,{rev:7});assert.ok(requests.every(x=>!x.url.includes(credential.token)));
  // Actual core over simulated authenticated online relay.
  const keys=['1','2','3'].map(x=>x.repeat(32)),slots=[1,2,3],guestRooms=[guests[0],restored,guests[2]];
  const core=makeNetHost({guests:slots.map((slot,i)=>({seat:3-i,link:host.getPeer(slot),resumeToken:keys[i]})),players:[0,1,2,3].map(seat=>({seat,name:'P'+seat,remote:true})),compat:null,viewFor:(s,seat)=>({hand:s[seat]})});
  const clients=guestRooms.map(r=>makeNetGuest({link:r.getPeer(0),compat:null})),lostGameSeats=[],back=[];
  core.on('lost',seat=>{lostGameSeats.push(seat);core.takeover({seat,takeover:true,name:'AI',originalName:'P'+seat});});
  core.on('restored',seat=>back.push(seat));
  host.on('peer',(slot,link)=>{const i=slots.indexOf(slot);if(i>=0&&core.isLost(3-i))core.reattach(3-i,link,keys[i]);});
  core.publish([[0],[11],[22],[33]]);await tick();
  assert.equal(clients[0].seat,3);assert.deepEqual(clients[0].view,{hand:[33]});assert.equal(clients[1].seat,2);assert.deepEqual(clients[2].view,{hand:[11]});assert.ok(!JSON.stringify(clients[0].start).includes(keys[1]));
  const oldLink=guestRooms[0].getPeer(0),newLink=await oldLink.resume(),newGuest=makeNetGuest({link:newLink,compat:null});await tick();
  assert.deepEqual(lostGameSeats,[3]);assert.deepEqual(back,[3]);assert.equal(oldLink.ready,false);assert.equal(clients[0].lost,true);assert.equal(core.isRemote(3),true);assert.equal(newGuest.seat,3);assert.equal(newGuest.start.resumeToken,keys[0]);assert.deepEqual(newGuest.view,{hand:[33]});assert.equal(clients[1].lost,false);
  guestRooms[1].close();await tick();assert.deepEqual(lostGameSeats,[3,2]);assert.equal(core.isRemote(2),false);core.publish([[0],[11],[222],[333]]);await tick();
  const retry=await resumeOnlineRoom({...opts,credentials:guestRooms[1].credentials});const second=makeNetGuest({link:retry.getPeer(0),compat:null});await tick();assert.deepEqual(back,[3,2]);assert.deepEqual(second.view,{hand:[222]});assert.equal(second.seat,2);
  let moves=[];core.onMove((seat,move)=>{moves.push({seat,move});return true;});assert.ok(second.move({pick:222}));await tick();assert.deepEqual(moves,[{seat:2,move:{pick:222}}]);assert.equal(clients[1].move({pick:22}),false);
  core.close();host.end();await tick();assert.equal(host.ready,false);assert.equal(retry.ready,false);assert.equal(restored.ready,false);assert.equal(guests[0].ready,false);
  const room=await createOnlineRoom({...opts,game:'uno',capacity:4});
  const rooms=[];for(let i=0;i<3;i++)rooms.push(await joinOnlineRoom({...opts,game:'uno',code:room.code}));await tick();room.lock([1,2,3]);await tick();
  const compat={app:'boardarchive',gameId:'uno',version:'1',compatVersion:1,protocolVersion:1};
  const players=[0,1,2,3].map(seat=>({seat,name:'P'+seat,remote:true}));
  const newHost=(round,guests)=>makeNetHost({guests,players,compat,rematch:true,round,viewFor:(s,seat)=>({hand:s[seat]})});
  let game=newHost(0,[1,2,3].map(seat=>({seat,link:room.getPeer(seat)})));
  let gs=rooms.map(r=>makeNetGuest({link:r.getPeer(0),compat,rematch:true}));
  const originalCode=room.code,originalLinks=rooms.map(r=>r.getPeer(0)),originalRequests=requests.length;
  for(let round=0;round<2;round++){
    game.publish([[0],[10+round],[20+round],[30+round]]);await tick();assert.deepEqual(gs.map(c=>c.view?.hand[0]),[10+round,20+round,30+round]);
    game.end({summary:'round '+round});await tick();assert.ok(game.setRematchReady());gs.slice(0,2).forEach(c=>assert.ok(c.setRematchReady()));await tick();assert.equal(game.commitRematch(),null);assert.ok(gs[2].setRematchReady());await tick();
    const fresh=[];gs.forEach((g,i)=>g.on('rematch-start',next=>{assert.ok(g.detach());fresh[i]=makeNetGuest({link:originalLinks[i],compat,round:next,rematch:true});}));
    const transfer=game.commitRematch();assert.equal(transfer.length,3);await tick();game=newHost(round+1,transfer);gs=fresh;
    assert.equal(room.code,originalCode);assert.equal(room.locked,true);assert.ok(room.ready&&rooms.every((r,i)=>r.ready&&r.getPeer(0)===originalLinks[i]));assert.equal(requests.length,originalRequests);
  }
  game.publish([[0],[11],[22],[33]]);await tick();let accepted=0;game.onMove(()=>{accepted++;return true});originalLinks[0].send('move',{round:1,rev:game.rev,move:{stale:true}});await tick();assert.equal(accepted,0);assert.ok(gs[0].move({fresh:true}));await tick();assert.equal(accepted,1);game.close();room.end();await tick();assert.equal(room.ready,false);
}
await run(assert);
console.log('online client and game session integration PASS');
