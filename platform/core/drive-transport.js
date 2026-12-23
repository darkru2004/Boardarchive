import {hashBlob} from './drive-hash.js';
const API='https://www.googleapis.com/drive/v3',UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const SCOPE='https://www.googleapis.com/auth/drive.file',TAG='boardarchive-sync-v1',FIELDS='id,name,size,version,modifiedTime,sha256Checksum,appProperties,trashed,parents';
let gisPromise;
export function prepareGoogleIdentity(){
 if(globalThis.google?.accounts?.oauth2)return Promise.resolve();
 if(!gisPromise)gisPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>{gisPromise=null;s.remove();reject(Error('Google 로그인 모듈 로딩 실패'));};document.head.append(s);});
 return gisPromise;
}
export function authorizeDrive(clientId){
 if(!/^[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId))return Promise.reject(Error('Google 웹 OAuth Client ID가 필요합니다.'));
 const oauth=globalThis.google?.accounts?.oauth2;
 if(!oauth)return Promise.reject(Error('Google 로그인 모듈 로딩 후 다시 연결하세요.'));
 return new Promise((resolve,reject)=>{
  const c=oauth.initTokenClient({client_id:clientId,scope:SCOPE,callback:r=>{
   if(r.error||!r.access_token||!oauth.hasGrantedAllScopes(r,SCOPE)){reject(Error('Drive 접근 승인 필요'));return;}
   resolve({token:r.access_token,expires:Date.now()+Math.max(0,Number(r.expires_in||0)-60)*1000});
  },error_callback:r=>reject(Error('Google 로그인 실패: '+(r.type||'popup')))});
  c.requestAccessToken({prompt:'select_account'});
 });
}
const qp=o=>new URLSearchParams(o).toString();
const assertId=id=>{if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,200}$/.test(id))throw Error('Drive 파일 ID 오류');return id;};
export function createDriveTransport(session,{fetcher=globalThis.fetch,onProgress=()=>{}}={}){
 const req=async(url,opt={})=>{
  if(Date.now()>=session.expires)throw Error('Google 재연결 필요. 기존 백업 유지.');
  return fetcher(url,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+session.token,...opt.headers}});
 };
 const ok=async(url,opt)=>{const r=await req(url,opt);if(!r.ok)throw Error('Drive 요청 실패 '+r.status);return r;};
 const json=async(url,opt)=>(await ok(url,opt)).json();
 const list=async(kind)=>{
  if(!['folder','data','assets'].includes(kind))throw Error('백업 종류 오류');
  const out=[];let pageToken='';
  do{
   const a=await json(API+'/files?'+qp({q:"trashed = false and appProperties has { key='baOwner' and value='"+TAG+"' } and appProperties has { key='baKind' and value='"+kind+"' }",fields:'nextPageToken,files('+FIELDS+')',pageSize:'100',...(pageToken?{pageToken}:{})}));
   out.push(...a.files);pageToken=a.nextPageToken||'';
  }while(pageToken);
  return out.filter(x=>!x.trashed&&x.appProperties?.baOwner===TAG&&x.appProperties?.baKind===kind).sort((a,b)=>a.id.localeCompare(b.id));
 };
 const folder=async()=>{const old=await list('folder');if(old.length)return assertId(old[0].id);
  const a=await json(API+'/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'BoardArchive',mimeType:'application/vnd.google-apps.folder',appProperties:{baOwner:TAG,baKind:'folder'}})});return assertId(a.id);
 };
 const meta=id=>json(API+'/files/'+assertId(id)+'?fields='+encodeURIComponent(FIELDS));
 const read=async file=>{
  const r=await ok(API+'/files/'+assertId(file.id)+'?alt=media'),blob=await r.blob();
  if(Number(file.size)!==blob.size||!file.sha256Checksum||await hashBlob(blob,(n,t)=>onProgress('다운로드 검증',n,t))!==file.sha256Checksum.toLowerCase())throw Error('Drive 원본 검증 실패. 기존 백업 유지.');
  return blob;
 };
 const put=async(kind,blob,signature)=>{
  const parent=await folder(),digest=await hashBlob(blob,(n,t)=>onProgress('업로드 준비',n,t));
  const start=await ok(UPLOAD+'?uploadType=resumable&fields='+encodeURIComponent(FIELDS),{method:'POST',headers:{'Content-Type':'application/json','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(blob.size)},body:JSON.stringify({name:kind+'.json',parents:[parent],mimeType:'application/json',appProperties:{baOwner:TAG,baKind:kind,baSignature:signature}})});
  const u=start.headers.get('Location');if(!u||new URL(u).protocol!=='https:'||!['www.googleapis.com','www.google.com','upload.googleapis.com'].includes(new URL(u).hostname))throw Error('Drive 재개 업로드 URL을 받지 못했습니다.');
  let at=0,errors=0,complete=null;
  const probe=()=>req(u,{method:'PUT',headers:{'Content-Range':'bytes */'+blob.size},body:new Blob([])});
  while(!complete){
   let r;
   try{
    const end=Math.min(at+8*1024*1024,blob.size);
    r=await req(u,{method:'PUT',headers:{'Content-Type':'application/json','Content-Range':'bytes '+at+'-'+(end-1)+'/'+blob.size},body:blob.slice(at,end)});
    if(r.status===429||r.status>=500)throw Error('전송 오류');
   }catch(e){if(++errors>3)throw Error('전송 중단. 기존 백업 유지.');r=await probe();}
   if(r.ok){complete=await r.json();break;}
   if(r.status!==308)throw Error('Drive 업로드 실패 '+r.status);
   const range=r.headers.get('Range'),next=range?Number(range.match(/^bytes=0-(\d+)$/)?.[1])+1:0;
   if(!Number.isSafeInteger(next)||next<0||next>=blob.size)throw Error('Drive 재개 범위 오류');
   if(next<=at&&++errors>3)throw Error('Drive 업로드 진행 중단');
   if(next>at)errors=0;
   at=next;onProgress('업로드',at,blob.size);
  }
  const file=await meta(complete.id);
  if(file.trashed||file.appProperties?.baOwner!==TAG||file.appProperties?.baKind!==kind||file.appProperties?.baSignature!==signature||Number(file.size)!==blob.size||file.sha256Checksum?.toLowerCase()!==digest)throw Error('신규 Drive 파일 검증 실패. 이전 백업 유지.');
  onProgress('업로드 검증 완료',blob.size,blob.size);return file;
 };
 const retire=async(kind,file)=>{
  const live=await meta(file.id);
  if(live.trashed)return true;
  if(live.appProperties?.baOwner!==TAG||live.appProperties?.baKind!==kind||live.version!==file.version||live.sha256Checksum!==file.sha256Checksum)return false;
  const result=await json(API+'/files/'+assertId(file.id)+'?fields=id,trashed',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});return result.trashed===true;
 };
 return {list,read,put,retire,account:()=>json(API+'/about?fields=user(permissionId,emailAddress,displayName)')};
}
