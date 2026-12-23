// Boardarchive LAN multiplayer v1. No third-party signaling or relay by default.
// 대전 호환 검사: 세션에 compat(= sdk/core/compat.js compatInfo(게임))을 주면 연결되자마자 서로 hello를 보내고,
// 게임 ID·대전 호환 버전·통신 규격 버전이 모두 같을 때만 판을 시작한다(다르면 onCompat으로 이유를 알려 주고 막음).
// compat을 안 주면 예전과 똑같이 동작한다(옛 리본 손님 등).
import {PROTOCOL_VERSION, checkCompat} from "./compat.js";
const VERSION=PROTOCOL_VERSION, LIMIT=60000;
function clone(x){return JSON.parse(JSON.stringify(x));}

function decodeSignal(raw, type){
  if(typeof raw!=="string"||raw.length>LIMIT) throw Error("연결 코드 길이가 올바르지 않습니다.");
  let s;try{s=JSON.parse(raw.trim());}catch{throw Error("연결 코드를 다시 복사하세요.");}
  if(s?.v!==VERSION||s.type!==type||typeof s.sdp!=="string"||!s.sdp.startsWith("v=0"))throw Error("연결 코드 종류 또는 버전이 맞지 않습니다.");
  return {type:s.type,sdp:s.sdp};
}

class LanLink {
  constructor({Peer=globalThis.RTCPeerConnection,iceServers=[]}={}){
    if(!Peer)throw Error("이 브라우저는 WebRTC를 지원하지 않습니다.");
    this.pc=new Peer({iceServers});this.channel=null;this.listeners=new Map();this.closed=false;this.phase="new";
    this.pc.onconnectionstatechange=()=>{if(!this.closed)this.emit("status",this.pc.connectionState);};
    this.pc.ondatachannel=e=>{if(this.channel||e.channel.label!=="boardarchive-v1"){e.channel.close();return;}this.bind(e.channel);};
  }
  on(event,fn){if(!this.listeners.has(event))this.listeners.set(event,new Set());const s=this.listeners.get(event);s.add(fn);return()=>s.delete(fn);}
  emit(event,value){for(const fn of this.listeners.get(event)||[])fn(value);}
  get ready(){return !this.closed&&this.channel?.readyState==="open";}
  bind(ch){
    this.channel=ch;
    ch.onopen=()=>{if(!this.closed)this.emit("status","open");};
    ch.onclose=()=>{if(!this.closed)this.emit("status","closed");};
    ch.onerror=()=>{if(!this.closed)this.emit("status","error");};
    ch.onmessage=e=>{
      if(this.closed||typeof e.data!=="string"||e.data.length>LIMIT)return;
      let m;try{m=JSON.parse(e.data);}catch{return;}
      if(!m||typeof m!=="object"||Array.isArray(m)||typeof m.kind!=="string")return;
      // hello는 모양이 영구라서 통신 규격 버전(v)이 달라도 받는다 → 상대에게 "업데이트하세요"를 알려 줄 수 있다
      if(m.v===VERSION||(m.kind==="hello"&&Number.isSafeInteger(m.v)))this.emit("message",m);
    };
  }
  async localCode(desc){
    await this.pc.setLocalDescription(desc);
    // 수집이 'complete'가 될 때까지 기다리되, 일부 망·기기는 끝 신호가 늦거나 안 온다 → 후보가 하나라도 모이고 1.5초 조용하면 그걸로 간다.
    await new Promise((resolve,reject)=>{
      let timer,idle=null,got=0;
      const done=(err)=>{clearTimeout(timer);clearTimeout(idle);this.pc.removeEventListener("icegatheringstatechange",check);this.pc.removeEventListener("icecandidate",cand);err?reject(err):resolve();};
      const check=()=>{if(this.pc.iceGatheringState==="complete")done();};
      const cand=e=>{if(e&&e.candidate){got++;clearTimeout(idle);idle=setTimeout(()=>done(),1500);}};
      timer=setTimeout(()=>done(got?null:Error("연결 정보 수집 시간 초과. 다시 시작하세요.")),15000);
      this.pc.addEventListener("icegatheringstatechange",check);this.pc.addEventListener("icecandidate",cand);check();
    });
    if(this.closed)throw Error("연결이 닫혔습니다.");
    const d=this.pc.localDescription,code=JSON.stringify({v:VERSION,type:d.type,sdp:d.sdp});
    if(code.length>LIMIT)throw Error("연결 코드가 너무 큽니다.");
    return code;
  }
  async offer(){
    if(this.phase!=="new")throw Error("이미 연결 준비 중입니다.");
    this.phase="offer";this.bind(this.pc.createDataChannel("boardarchive-v1",{ordered:true}));
    return this.localCode(await this.pc.createOffer());
  }
  async answer(code){
    if(this.phase!=="new")throw Error("이미 연결 준비 중입니다.");
    const desc=decodeSignal(code,"offer");this.phase="answer";
    await this.pc.setRemoteDescription(desc);return this.localCode(await this.pc.createAnswer());
  }
  async accept(code){
    if(this.phase!=="offer")throw Error("먼저 방을 만드세요.");
    const desc=decodeSignal(code,"answer");
    await this.pc.setRemoteDescription(desc);this.phase="accepted";
  }
  send(kind,payload){
    if(!this.ready)throw Error("상대와 연결되지 않았습니다.");
    const s=JSON.stringify({v:VERSION,kind,payload});
    if(s.length>LIMIT||this.channel.bufferedAmount>262144)throw Error("전송 데이터가 너무 큽니다.");
    this.channel.send(s);
  }
  close(){if(this.closed)return;this.closed=true;this.channel?.close();this.pc.close();this.emit("status","closed");this.listeners.clear();}
}

function makeHostSession({link,initial,project,reduce,compat=null,onCompat=()=>{},onView=()=>{},onError=()=>{}}){
  // reduce must return a NEW state or throw; it must not mutate the original state.
  // project is an explicit allowlist. Never return the full state to a remote seat.
  let state=clone(initial),rev=0,active=true,allowed=!compat,peer=null;
  const view=seat=>clone(project(clone(state),seat));
  const hello=()=>{if(compat&&link.ready){try{link.send("hello",compat);}catch(e){onError(e);}}};
  function publish(){
    const local=view(0),remote=view(1);
    if(allowed&&link.ready){try{link.send("snapshot",{rev,view:remote});}catch(e){onError(e);}}
    onView(local,rev);
  }
  function apply(seat,action,expected){
    if(!active||expected!==rev)return false;
    let next;
    try{next=reduce(clone(state),seat,clone(action));if(next===undefined||next===null)return false;next=clone(next);project(clone(next),0);project(clone(next),1);}
    catch{return false;}
    state=next;rev++;publish();return true;
  }
  const offMessage=link.on("message",m=>{
    if(!active)return;
    if(m.kind==="hello"){
      if(!compat)return;
      peer=checkCompat(compat,m.payload);allowed=peer.ok;
      hello();                               // 손님이 내 첫 hello를 놓쳤을 수 있으니 받을 때마다 답한다(손님은 답하지 않음 → 반복 없음)
      onCompat(peer,m.payload);
      if(allowed)publish();
      return;
    }
    if(!allowed)return;                      // 호환 확인 전·불일치면 손님의 요청을 받지 않는다
    if(m.kind==="sync"){publish();return;}
    if(m.kind!=="action")return;
    const p=m.payload;
    if(!p||!Number.isSafeInteger(p.rev)||!apply(1,p.action,p.rev)){
      if(link.ready){try{link.send("reject",{rev});}catch(e){onError(e);}}publish();
    }
  });
  const offStatus=link.on("status",s=>{if(s==="open"&&active){hello();publish();}});
  hello();
  return {local:action=>apply(0,action,rev),refresh:publish,get compat(){return peer;},close(){active=false;offMessage();offStatus();}};
}

function makeGuestSession({link,compat=null,onCompat=()=>{},onView=()=>{},onReject=()=>{},onError=()=>{}}){
  let rev=-1,active=true,allowed=!compat,peer=null;
  const offMessage=link.on("message",m=>{
    if(!active)return;
    const p=m.payload;
    if(m.kind==="hello"){
      if(!compat)return;
      peer=checkCompat(compat,p);allowed=peer.ok;onCompat(peer,p);
      if(allowed)sync();
      return;
    }
    if(!allowed)return;
    if(m.kind==="snapshot"&&p&&Number.isSafeInteger(p.rev)&&p.rev>=0&&p.rev>=rev){rev=p.rev;onView(clone(p.view),rev);}
    else if(m.kind==="reject")onReject();
  });
  const sync=()=>{try{link.send("sync",null);}catch(e){onError(e);}};
  const start=()=>{if(compat){try{link.send("hello",compat);}catch(e){onError(e);}}if(allowed)sync();};   // 호환 검사를 쓰면 상대 hello가 맞을 때 sync
  const offStatus=link.on("status",s=>{if(s==="open"&&active)start();});
  if(link.ready)start();
  return {act(action){if(!active||!allowed||rev<0||!link.ready)return false;try{link.send("action",{rev,action});return true;}catch(e){onError(e);return false;}},get compat(){return peer;},close(){active=false;offMessage();offStatus();}};
}
export {LanLink, makeHostSession, makeGuestSession};
