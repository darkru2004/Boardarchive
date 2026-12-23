import {h,modal,toast} from '../../sdk/src/ui.js';
import {loadFamily} from '../../sdk/core/family-profile.js';
import {loadUiKitPrefs} from '../../sdk/src/ui-kit.js';
import {applyAlbumFonts} from '../../sdk/src/fontkit.js';
import {prepareGoogleIdentity,authorizeDrive,createDriveTransport} from '../core/drive-transport.js';
import {syncData,syncAssets,driveStatus} from '../core/drive-sync.js';
let session=null,owner=null,client=null,running=false;
const CONFIG='driveSync.clientId.v1';
// Public web OAuth client identifier, not a credential or secret.
const DEFAULT_CLIENT_ID='80995427892-27vma2jv7matjv6blbdlb0si7ei6ltfk.apps.googleusercontent.com';
export async function openDriveSync(app){
 const saved=await app.storage.get('settings',CONFIG)||DEFAULT_CLIENT_ID,id=h('input',{type:'text',value:saved,placeholder:'Google 웹 OAuth Client ID',autocomplete:'off',style:'width:100%'}),status=h('p',{class:'muted','aria-live':'polite'},'Google 로그인 모듈 준비 중…'),progress=h('progress',{max:1,value:0,style:'width:100%'}),last=h('div',{class:'muted'});
 const buttons=[];
 const button=(label,fn,cls='btn')=>{const b=h('button',{class:cls,type:'button',onclick:fn},label);buttons.push(b);return b;};
 const connected=()=>session&&session.expires>Date.now()&&client===id.value.trim()&&owner;
 const refresh=async()=>{const m=await driveStatus(app.storage);last.textContent=m&&owner&&m.accountId===owner.permissionId?'데이터 '+(m.data?.at||'미동기화')+' · 아트 '+(m.assets?.at||'미동기화'):'이 계정의 동기화 기록 없음';};
 const busy=v=>{running=v;id.disabled=v;for(const b of buttons)b.disabled=v;};
 const report=(phase,n,t)=>{status.textContent=phase+(t?' · '+Math.round(n/t*100)+'%':'');progress.max=t||1;progress.value=n||0;};
 const connect=button('Google 연결',async()=>{
  if(running)return;busy(true);
  try{
   const nextId=id.value.trim(),next=await authorizeDrive(nextId),transport=createDriveTransport(next),account=await transport.account();
   if(!account.user?.permissionId)throw Error('Google 계정 식별 실패');
   const prev=await driveStatus(app.storage);
   if(prev?.accountId&&prev.accountId!==account.user.permissionId&&!confirm('이전 동기화와 다른 Google 계정입니다. 현재 기기의 데이터를 이 계정과 공유할까요?'))return;
   session=next;client=nextId;owner=account.user;
   await app.storage.put('settings',CONFIG,nextId);
   status.textContent='연결: '+(owner.emailAddress||owner.displayName||'Google 계정');await refresh();
  }catch(e){status.textContent=e.message;}finally{busy(false);}
 });
 const run=async kinds=>{
  if(running)return;if(!connected()){status.textContent='먼저 Google 연결을 눌러 주세요.';return;}
  if(app.activeGameCleanup){status.textContent='게임을 종료한 뒤 동기화하세요.';return;}
  busy(true);
  const work=async()=>{
   const transport=createDriveTransport(session,{onProgress:report}),results=[];
   for(const kind of kinds){const r=await (kind==='data'?syncData:syncAssets)(app.storage,transport,{accountId:owner.permissionId,onProgress:report});results.push(kind==='data'?'기록 '+r.records+'판 · 시즌 '+r.seasons+'개':'아트 '+r.count+'개'+(r.skipped?' (변경 없음)':''));if(r.remaining>1||r.retained)results.push('이전/동시 저장 보존: 다음 동기화에서 재확인');await refresh();}
   app.familyProfiles=await loadFamily(app.storage);await app.loadPortraits();await loadUiKitPrefs(app);await applyAlbumFonts(app);
   progress.value=progress.max;status.textContent='동기화 완료 · '+results.join(' / ');await refresh();toast('Drive 동기화 완료');
  };
  try{if(globalThis.navigator?.locks?.request)await navigator.locks.request('ba.drive-sync.v1',work);else await work();}
  catch(e){status.textContent=e.message+' · 이전 백업은 검증 성공분 외 보존(일부 로컬 복원은 완료됐을 수 있음)';await refresh();}
  finally{busy(false);}
 };
 const disconnect=button('연결 해제',()=>{if(running)return;session=null;owner=null;client=null;status.textContent='연결 해제 · Drive 파일은 유지됩니다.';refresh();});
 const panel=h('div',{},h('h3',{},'Google Drive 동기화'),h('p',{class:'muted'},'기본 OAuth 클라이언트가 설정되어 있습니다. 두 기기에서 같은 Google 계정을 연결하세요. 백업은 종류별 최신 1개를 목표로 유지합니다.'),id,h('div',{class:'row wrap'},connect,disconnect),h('hr',{}),h('div',{class:'row wrap'},button('전체 동기화',()=>run(['data','assets']),'btn go'),button('데이터 동기화',()=>run(['data'])),button('아트 동기화',()=>run(['assets']))),progress,status,last,h('p',{class:'muted'},'앱이 만든 Drive 파일만 접근. 원본은 로컬에도 보존됩니다. 같은 저장 슬롯을 두 기기에서 동시에 플레이하지 마세요. 대용량 아트는 Wi-Fi 권장. 자동 백그라운드 동기화는 아직 미지원.'),h('a',{href:'https://console.cloud.google.com/apis/credentials',target:'_blank',rel:'noopener noreferrer'},'Google Cloud OAuth 설정'));
 const dialog=modal(panel);
 const close=h('button',{class:'btn',type:'button',onclick:()=>{if(!running)dialog.close();}},'닫기');panel.append(close);buttons.push(close);
 dialog.el.addEventListener('click',e=>{if(running&&e.target===dialog.el){e.stopImmediatePropagation();e.preventDefault();}},true);
 if(running){status.textContent='다른 동기화가 진행 중입니다.';return;}
 connect.disabled=true;try{await prepareGoogleIdentity();status.textContent=connected()?'연결: '+(owner.emailAddress||owner.displayName||'Google 계정'):'Google 연결을 눌러 시작하세요.';}catch(e){status.textContent=e.message;}finally{connect.disabled=false;}
 await refresh();
}
