// 서비스 워커: 네트워크 우선(온라인이면 항상 최신), 실패하면 캐시(오프라인).
// Preserve the complete offline manifest while limiting parallel downloads.
const CACHE = 'boardarchive-files';
const manifestURL = () => new URL('precache.json', self.registration.scope).href;
// Do not discard an old offline copy until every current manifest file is cached.
// Keep runtime-only versioned UI media, other sites/scopes and non-manifest routes.
async function pruneCache(cache, files) {
  const scope=new URL(self.registration.scope);
  const live=new Set(files.map(f=>new URL(f,scope).pathname));
  for(const req of await cache.keys()){
    const u=new URL(req.url);
    if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))continue;
    const relative=u.pathname.slice(scope.pathname.length);
    const probe=relative==='precache.json'&&!!u.search;
    const obsolete=/^(games|src|core|data|assets|icons)\//.test(relative)&&
      !relative.startsWith('sdk/assets/ui/')&&!relative.startsWith('sdk/assets/common/backgrounds/')&&!['platform/core/super-league.js','platform/core/super-league-worker.js','platform/src/super-leagueview.js','platform/core/drive-sync.js','platform/core/drive-transport.js','platform/core/drive-hash.js','platform/src/drive-syncview.js'].includes(relative)&&!live.has(u.pathname);
    if(probe||obsolete)await cache.delete(req);
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const response=await fetch(manifestURL(), { cache: 'reload' });
    if(!response.ok)throw Error('offline manifest unavailable');
    const list=await response.clone().json();
    const c = await caches.open(CACHE);
    const files=[...list.files].sort((a,b)=>Number(a.startsWith('games/'))-Number(b.startsWith('games/')));
    let next=0,failed=false;
    await Promise.all(Array.from({length:Math.min(6,files.length)},async()=>{
      while(next<files.length){
        const f=files[next++];
        await c.add(new Request(new URL(f,self.registration.scope),{cache:'reload'})).catch(()=>{failed=true});
      }
    }));
    if(!failed){
      try{await c.put(manifestURL(),response);await pruneCache(c,files)}catch(error){console.warn('Offline cache maintenance skipped',error)}
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  // 글꼴(구글 폰트)은 한 번 받으면 저장해 두고 재사용 → 오프라인에서도 같은 글꼴
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('boardarchive-fonts').then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const isManifest=u.origin===location.origin&&u.pathname===new URL(manifestURL()).pathname;
    const cacheKey=isManifest?manifestURL():req;
    try {
      // Versioned built-in UI art is immutable and cached on demand.
      if (/\/assets\/ui\/rc1\//.test(u.pathname)) { const hit=await c.match(req); if(hit)return hit; }
      // no-cache: 브라우저 HTTP 캐시(최대 10분)를 건너뛰고 서버에 바뀌었는지 물어본다(안 바뀌었으면 304로 가볍게).
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) await c.put(cacheKey, res.clone()).catch(()=>{});
      return res;
    } catch {
      const hit = await c.match(cacheKey, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await c.match('index.html'); if (idx) return idx; }
      if (/\/assets\/(?:ui\/|common\/backgrounds\/)/.test(u.pathname) && req.destination === 'image') {
        return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store'}});
      }
      throw new Error('오프라인이며 캐시에 없음');
    }
  })());
});

// Token SDK intake: refresh precache installation on release.
