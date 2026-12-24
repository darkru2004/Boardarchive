// Isolated game document; archive owns lobby, authentication, transport and persistence only.
import {makeNetHost,makeNetGuest} from '../../sdk/core/netplay.js';
import {compatInfo} from '../../sdk/core/compat.js';
import {buildPlayers,createTakeoverManager} from '../../sdk/core/runner.js';
import {makeRng} from '../../sdk/core/rng.js';
import {linesFor,LINE_KEYS} from '../../sdk/core/characters.js';
import {standingKey} from '../../sdk/core/character-standing.js';
import {isSafePortrait} from '../../sdk/core/backup.js';
import {localFamilyIdentity,profileBadge} from '../../sdk/core/family-profile.js';
import {newFamilyMatch,saveFamilyEntry} from '../../sdk/core/family-ledger.js';
import {buildRecord,saveRecord} from '../../sdk/core/records.js';
import {hostReconnect,joinReconnect,reconnectSecret} from './netroom.js';
import {toast} from '../../sdk/src/ui.js';

const safeText=(x,fallback='참가자')=>String(x||fallback).replace(/[<>&"'\x00-\x1f]/g,'').slice(0,40)||fallback;
const safeColor=x=>/^#[0-9a-f]{6}$/i.test(x||'')?x:'#a66b28';
function present(app,entry,p){
 const c=p.characterId?app.characters.find(c=>c.id===p.characterId&&c.status!=='retired'):null;
 const url=c&&[app.portraits?.get(standingKey(c.id,'neutral')),app.portraits?.get(c.id),p.standingUrl].find(isSafePortrait);
 return {name:safeText(p.name),color:safeColor(p.color||c?.color),initial:safeText(p.initial||c?.initial||p.name?.[0],'나').slice(0,2),
   characterId:c?.id||null,standingUrl:url||null,lines:c?Object.fromEntries(LINE_KEYS.map(k=>[k,linesFor(c,entry.id,k)])):null};
}
async function loadPortraits(app,players){
 await Promise.all(players.filter(p=>p.characterId).map(async p=>{try{const rows=await app.storage.getMany('portraits',[standingKey(p.characterId,'neutral'),p.characterId]);const img=rows.map(x=>x.value?.dataUrl).find(isSafePortrait);if(img)p.standingUrl=img;}catch{}}));
}
function decorated(app,entry,p){
 return {...p,...present(app,entry,p),isBot:!p.human&&!p.remote};
}
function roomEnd(room){if(room){try{if(room.ready)room.end();}catch{}room.close();}}
function makeFrame(app,entry,onClose){
 if(entry.standaloneNetwork!==1||entry.standaloneHtml!==`standalone/${entry.id}/index.html`)throw Error('독립형 네트워크 계약이 없어요.');
 app.activeGameCleanup?.();
 const frame=document.createElement('iframe');
 frame.id='standaloneNetworkFrame';frame.title=entry.name;
 frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#090706';
 const url=new URL(entry.standaloneHtml,document.baseURI);url.hash='ba_network=1';
 let closed=false,api=null,timer,fail;
 const cleanup=()=>{if(closed)return;closed=true;clearTimeout(timer);if(app.activeGameCleanup===cleanup)app.activeGameCleanup=null;try{api?.destroy();}catch{}frame.remove();document.body.classList.remove('playing','immersive','wide');fail?.(Error('게임 화면 연결 종료'));onClose();};
 const loaded=new Promise((resolve,reject)=>{
   fail=reject;
   timer=setTimeout(()=>reject(Error('독립형 게임 로딩 시간 초과')),20000);
   frame.onload=()=>{if(closed)return;try{api=frame.contentWindow.BAStandaloneNetwork;if(api?.version!==1||typeof api.mount!=='function'||typeof api.viewFor!=='function')throw Error('독립형 네트워크 계약 불일치');clearTimeout(timer);resolve(api);}catch(e){reject(e);}};
   frame.onerror=()=>reject(Error('독립형 게임 불러오기 실패'));
 });
 app.activeGameCleanup=cleanup;document.body.classList.add('playing','immersive');frame.src=url.href;app.view.replaceChildren(frame);
 return {loaded,cleanup,leave:()=>{cleanup();return app.goHome();},get closed(){return closed;}};
}
function waitSession(session,signal,seat,token){
 return new Promise((resolve,reject)=>{
   let done=false,offs=[],timer;
   const finish=e=>{if(done)return;done=true;clearTimeout(timer);offs.forEach(f=>f());signal.removeEventListener('abort',abort);e?reject(e):resolve();};
   const abort=()=>finish(Error('취소했어요.'));
   const check=()=>{if(session.lost)finish(Error('연결이 끊겼어요.'));else if(session.start&&session.view){if(session.seat!==seat||session.start.resumeToken!==token)finish(Error('원래 좌석이 아니에요.'));else finish();}};
   offs=[session.on('start',check),session.on('view',check),session.on('lost',check),session.on('compat',c=>{if(!c.ok)finish(Error(c.message));})];
   timer=setTimeout(()=>finish(Error('방장 상태를 받지 못했어요.')),25000);signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();else check();
 });
}
export async function launchStandaloneNetworkHost(app,entry,seats,difficulty,net){
 const identity=localFamilyIdentity(app.familyProfiles);
 if(identity)seats=seats.map(s=>s.human?{...s,familyRole:identity.role,name:identity.name,profileBadge:profileBadge(identity)}:s);
 const familyMatch=newFamilyMatch(seats),seat=seats.find(s=>s.human).seat;
 const players=buildPlayers(seats,app.characters,entry.id).map(p=>{
   const badge=profileBadge(seats[p.seat]?.profileBadge);
   return decorated(app,entry,{...p,...(badge||{}),name:badge?.name||(p.human?'방장':p.name)});
 });
 await loadPortraits(app,players);
 const guests=net.guests.map(g=>({...g,resumeToken:reconnectSecret()}));
 const manager=createTakeoverManager({players,seats,characters:app.characters,gameId:entry.id,rng:makeRng()});
 let host=null,instance=null,api=null,finished=false,saving=false,saveFailed=false,rec=null,ack=null,finalResult=null,off=[];
 const jobs=new Map(),seen=new Map(),room=net.onlineRoom;
 const stopReconnect=()=>{for(const ctl of jobs.values())ctl.abort();jobs.clear();off.splice(0).forEach(f=>f());};
 const frame=makeFrame(app,entry,()=>{stopReconnect();host?.close();for(const g of guests)g.link.close();roomEnd(room);});
 const onExit=()=>{if(saving||saveFailed){api.status('기록 저장 완료 또는 재시도를 기다려 주세요.');return;}if(finished||window.confirm('멀티플레이에서 나갈까요? 끝나지 않은 판은 저장되지 않습니다.'))frame.leave();};
 async function save(){
   if(saving||ack)return; saving=true;saveFailed=false;api.status('전적 저장 중…');
   try{
     rec??=buildRecord({game:entry,seats,result:finalResult,difficulty,takeovers:manager.history});
     if(!await app.storage.get('records',rec.id))await saveRecord(app.storage,rec);
     if(identity&&familyMatch)await saveFamilyEntry(app.storage,{identity,match:familyMatch,end:host.familyEnd,result:finalResult,seat,gameId:entry.id,gameVersion:entry.version,network:true});
     const {unlockNew}=await import('./host.js');const fresh=await unlockNew(app);ack=true;
     api.setRetry?.(null);api.status(fresh.length?`전적 저장 · 업적 ${fresh.length}개`:'전적 저장 완료');
   }catch(e){saveFailed=true;api.status('전적 저장 실패');api.setRetry?.(()=>void save());toast('기록 저장 실패: '+e.message);}
   finally{saving=false;}
 }
 try{
   api=await frame.loaded;
   host=makeNetHost({guests,viewFor:(s,i)=>api.viewFor(s,i),players:players.map(p=>({...p,remote:p.human||!!p.remote})),compat:compatInfo(entry),options:{difficulty},familyMatch});
   const replace=i=>{Object.assign(players[i],decorated(app,entry,players[i]));instance?.replacePlayer(i,players[i]);};
   off.push(host.on('lost',i=>{
     if(finished||frame.closed)return;
     const info=manager.take(i);if(!info)return;
     replace(i);host.takeover(info);
     api.status('연결 끊김 · AI 대타 진행');
     const g=guests.find(x=>x.seat===i);if(!g||room||jobs.has(i))return;
     const ctl=new AbortController();jobs.set(i,ctl);if(!seen.has(i))seen.set(i,new Set());
     hostReconnect({entry,token:g.resumeToken,signal:ctl.signal,seen:seen.get(i),onLink:(link,token)=>!finished&&host.reattach(i,link,token)}).catch(()=>{}).finally(()=>{if(jobs.get(i)===ctl)jobs.delete(i);});
   }),host.on('restored',i=>{manager.restore(i);replace(i);api.status('참가자 재접속 완료');}));
   if(room){
     off.push(room.on('peer',(slot,link)=>{const g=guests.find(x=>x.slot===slot);if(g&&!finished&&host.isLost(g.seat))host.reattach(g.seat,link,g.resumeToken);}),room.on('status',()=>{if(!finished)api.status('서버 연결 끊김 · AI 대타 진행');}));
   }
   instance=api.mount({players,seat,net:host,onExit,presentPlayer:p=>present(app,entry,p),finish:r=>{if(finished)return;finished=true;finalResult=r;host.end(r);stopReconnect();void save();}});
   host.checkLinks();
   if(room)for(const g of guests){const link=room.getPeer(g.slot);if(link?.ready&&link!==g.link&&host.isLost(g.seat))host.reattach(g.seat,link,g.resumeToken);}
 }catch(e){frame.cleanup();throw e;}
}
export async function launchStandaloneNetworkGuest(app,entry,session,link,identity=localFamilyIdentity(app.familyProfiles)){
 let api=null,ctl=null,done=false,off=[],savePending=false,saveFailed=false;
 const seat=session.seat,players=session.start.players;
 await loadPortraits(app,players);
 const portraits=new Map(players.filter(p=>p.characterId&&p.standingUrl).map(p=>[p.characterId,p.standingUrl]));
 const frame=makeFrame(app,entry,()=>{ctl?.abort();off.splice(0).forEach(f=>f());session.close();link?.close();});
 const onExit=()=>{if(savePending||saveFailed)return;if(done||window.confirm('멀티플레이에서 나갈까요?'))frame.leave();};
 const reconnect=async()=>{
   if(ctl||done||!session.start?.resumeToken)return;
   ctl=new AbortController();api.status('원래 좌석 재접속 중…');let fresh=null,newLink=null;
   try{
     const token=session.start.resumeToken,joined=link?.transport==='online'?{link:await link.resume(ctl.signal),compat:compatInfo(entry)}:await joinReconnect({entry,token,signal:ctl.signal});
     newLink=joined.link;fresh=makeNetGuest({link:newLink,compat:joined.compat});await waitSession(fresh,ctl.signal,seat,token);
     if(frame.closed||ctl.signal.aborted)throw Error('취소했어요.');
     frame.cleanup();await launchStandaloneNetworkGuest(app,entry,fresh,newLink,identity);
   }catch(e){fresh?.close();newLink?.close();if(!frame.closed){api.status('재접속 실패 · 다시 시도');api.setRetry?.(reconnect);}else app.goHome();}
   finally{ctl=null;}
 };
 async function complete(result){
   if(savePending)return;done=true;savePending=true;saveFailed=false;api.setRetry?.(null);
   try{
     if(identity&&session.start?.familyMatch&&session.familyEnd)await saveFamilyEntry(app.storage,{identity,match:session.start.familyMatch,end:session.familyEnd,result,seat,gameId:entry.id,gameVersion:entry.version,network:true});
     api.status(identity&&session.start?.familyMatch?'게임 종료 · 개인 전적 반영':'게임 종료 · 방장 기기에 전적 저장');
   }catch(e){saveFailed=true;api.status('개인 전적 저장 실패');api.setRetry?.(()=>void complete(result));}
   finally{savePending=false;}
 }
 try{
   api=await frame.loaded;api.mount({players,seat,net:session,onExit,presentPlayer:p=>present(app,entry,{...p,standingUrl:portraits.get(p.characterId)}),finish:()=>{}});
   const lost=why=>{if(done)return;api.status('연결 끊김');if(why!=='bye'&&session.start?.resumeToken)api.setRetry?.(reconnect,'재접속');};
   off.push(session.on('lost',lost),session.on('end',r=>void complete(r)));
   if(session.result)void complete(session.result);else if(session.lost)lost('closed');
 }catch(e){frame.cleanup();throw e;}
}
