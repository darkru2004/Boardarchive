// 서비스 워커: 네트워크 우선(온라인이면 항상 최신), 실패하면 캐시(오프라인).
// Preserve the complete offline manifest while limiting parallel downloads.
const CACHE = 'boardarchive-files';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const list = await (await fetch('precache.json', { cache: 'reload' })).json();
    const c = await caches.open(CACHE);
    const files=[...list.files].sort((a,b)=>Number(a.startsWith('games/'))-Number(b.startsWith('games/')));
    let next=0;
    await Promise.all(Array.from({length:Math.min(6,files.length)},async()=>{
      while(next<files.length){
        const f=files[next++];
        await c.add(new Request(f,{cache:'reload'})).catch(()=>{});
      }
    }));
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
    try {
      // Versioned built-in UI art is immutable and cached on demand.
      if (/\/assets\/ui\/rc1\//.test(u.pathname)) { const hit=await c.match(req); if(hit)return hit; }
      // no-cache: 브라우저 HTTP 캐시(최대 10분)를 건너뛰고 서버에 바뀌었는지 물어본다(안 바뀌었으면 304로 가볍게).
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) c.put(req, res.clone());
      return res;
    } catch {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await c.match('index.html'); if (idx) return idx; }
      throw new Error('오프라인이며 캐시에 없음');
    }
  })());
});

// Token SDK intake: refresh precache installation on release.
