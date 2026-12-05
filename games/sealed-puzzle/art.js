// Read installed SEALED art without migrations or writes. Existing JSON is optional.
import {safeCardArt} from '../../core/card-engine.js';
export async function readArt(theme,env=globalThis){
 const ids=['frame-item','frame-clue','frame-device','frame-event','back','bg','logo'];
 if(!env.indexedDB||!['storybook','noir'].includes(theme))return new Map();
 return new Promise(resolve=>{
  let done=false,db=null;const result=new Map();
  const finish=()=>{if(done)return;done=true;clearTimeout(timer);try{db?.close();}catch{}resolve(result);};
  const timer=setTimeout(finish,1500);
  let request;try{request=env.indexedDB.open('boardarchive');}catch{finish();return;}
  request.onupgradeneeded=e=>{try{e.target.transaction.abort();}catch{}finish();};
  request.onerror=finish;request.onblocked=finish;
  request.onsuccess=()=>{db=request.result;if(done){db.close();return;}try{
   if(!db.objectStoreNames.contains('portraits')){finish();return;}
   const tx=db.transaction('portraits','readonly'),store=tx.objectStore('portraits');
   for(const id of ids){
    const groups=theme==='noir'?['noir-'+id]:['storybook-'+id,id];
    const found=new Map();
    for(const group of groups){const q=store.get('art:sealed:'+group+':01');
     q.onsuccess=()=>{const src=safeCardArt(q.result?.dataUrl,env.document.baseURI);if(src)found.set(group,src);const best=groups.find(g=>found.has(g));if(best&&!done)result.set(id,found.get(best));};
    }
   }
   tx.oncomplete=finish;tx.onerror=finish;tx.onabort=finish;
  }catch{finish();}};
 });
}

// BGM adapter: only existing settings are read, never write or migrate the archive DB.
export async function readSetting(store,key,env=globalThis){if(store!=='settings'||!env.indexedDB)return null;return new Promise(resolve=>{let done=false,db=null;const finish=value=>{if(done)return;done=true;clearTimeout(timer);try{db?.close();}catch{}resolve(value??null);};const timer=setTimeout(()=>finish(null),1500);let r;try{r=env.indexedDB.open('boardarchive');}catch{finish(null);return;}r.onupgradeneeded=e=>{try{e.target.transaction.abort();}catch{}finish(null);};r.onerror=r.onblocked=()=>finish(null);r.onsuccess=()=>{db=r.result;if(done){db.close();return;}try{const q=db.transaction(store,'readonly').objectStore(store).get(key);q.onsuccess=()=>finish(q.result);q.onerror=()=>finish(null);}catch{finish(null);}};});}
