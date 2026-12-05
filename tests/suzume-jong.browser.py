from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import threading
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for n,w,h in [(2,390,844),(5,390,844),(5,1280,800)]:
   page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
   errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(url+'/docs/SUZUME-JONG-DEVELOPMENT.md')
   page.evaluate("""async ({n,installed})=>{
     document.body.replaceChildren();document.body.style.margin='0';
     const {default:mod}=await import('/games/suzume-jong.js');
     const {makeRng}=await import('/core/rng.js');
     const {makeDialogue}=await import('/core/dialogue.js');
     const roster=(await (await fetch('/data/characters.json')).json()).characters;
     const pack=await (await fetch('/data/dialogue/games/suzume-jong.json')).json();
     const players=Array.from({length:n},(_,i)=>({seat:i,human:i===0,characterId:i===0?null:roster[i-1].id,name:i===0?'나':roster[i-1].name,traits:i===0?{}:roster[i-1].traits}));
     const dialogue=makeDialogue({gameId:mod.meta.id,players,lookup:id=>roster.find(c=>c.id===id),pack,random:()=>0,now:()=>performance.now()});
     window.events=[];window.finished=null;
     const fx={sfx:id=>events.push(['sfx',id]),play:(id,o)=>{events.push(['fx',id,o.eventId]);return Promise.resolve(true)},dispose(){}};
     window.handle=mod.mount(document.body,{players,rng:makeRng(82+n),delay:()=>5,readMs:()=>5,dialogue,fx:{scope:()=>fx},finish:r=>{window.finished=r;},artAt:group=>{if(!installed)return [];const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;const p=canvas.getContext('2d');p.fillStyle='#a52c2c';p.fillRect(3,3,10,10);const art=canvas.toDataURL();return group==='face'?Array(20).fill(art):[art];}});
   }""",{'n':n,'installed':w>1000})
   page.get_by_role('button',name='빠른 대전 · 친 1바퀴').click()
   page.wait_for_selector('.sj-ownhand .ba-tile-v1')
   if w>1000:
    page.wait_for_function("""()=>[...document.querySelectorAll('.sj-ownhand .ba-tile-v1__face')].every(f=>f.querySelector('img')?.naturalWidth>0&&getComputedStyle(f.querySelector('.sj-fallback')).visibility==='hidden')""")
    print('SUZUME_INSTALLED_ALPHA PASS')
   # Forced pass is intentionally automatic and must not expose an unstable clickable control.
   page.evaluate("""()=>{const r=document.querySelector('.g-suzume-jong'),b=r.getBoundingClientRect();if(b.right>innerWidth+1||b.bottom>innerHeight+1||r.scrollWidth>r.clientWidth+1||r.scrollHeight>r.clientHeight+1)throw Error('root overflow');const hidden=[...r.querySelectorAll('.sj-handback .ba-tile-v1')];if(hidden.length<5||hidden.some(x=>x.textContent.trim()||x.getAttribute('aria-label')!=='비공개 패'||!x.disabled))throw Error('hidden leak');const tile=r.querySelector('.sj-ownhand .ba-tile-v1');if(tile.getBoundingClientRect().width<36||!tile.querySelector('.sj-fallback'))throw Error('tile size/fallback');}""")
   for step in range(3000):
    if page.evaluate('!!window.finished'):break
    if page.locator('.sj-modal:not([hidden]) .sj-panel button').count():
     next_btn=page.get_by_role('button',name='다음 국',exact=True)
     end_btn=page.get_by_role('button',name='최종 결과',exact=True)
     if next_btn.count() and next_btn.first.is_visible():next_btn.first.click(timeout=1000)
     elif end_btn.count() and end_btn.first.is_visible():end_btn.first.click(timeout=1000)
    else:
     action=page.locator('.sj-controls button:not(:disabled)')
     if action.count():
      discard=page.get_by_role('button',name='선택 패 버리기',exact=True)
      if discard.count() and discard.is_disabled():
       tile=page.locator('.sj-ownhand .ba-tile-v1:not(:disabled)').first
       if tile.count():tile.click(timeout=1000)
      elif action.first.is_enabled():action.first.click(timeout=1000)
     elif page.locator('.sj-ownhand .ba-tile-v1:not(:disabled)').count():
      page.locator('.sj-ownhand .ba-tile-v1:not(:disabled)').first.click(timeout=1000)
    page.evaluate("""()=>{const r=document.querySelector('.g-suzume-jong'),b=r.getBoundingClientRect();if(b.bottom>innerHeight+1||r.scrollHeight>r.clientHeight+1||r.scrollWidth>r.clientWidth+1)throw Error('progress overflow');}""")
    page.wait_for_timeout(8)
   assert page.evaluate('!!window.finished'),f'{n} players did not finish'
   assert not errors,errors
   page.evaluate("""()=>{const ids=events.filter(e=>e[0]==='fx').map(e=>e[2]);if(new Set(ids).size!==ids.length)throw Error('duplicate scene');if(!events.some(e=>e[1]==='card.slam'))throw Error('no discard effect');if(window.finished.ranking.length!==document.querySelectorAll('.sj-river').length)throw Error('ranking');handle.destroy();if(document.querySelector('.g-suzume-jong')||document.querySelector('.ba-tile-v1'))throw Error('cleanup');}""")
   print('SUZUME_BROWSER',n,w,h,'PASS')
   page.close()
  b.close()
finally:
 server.shutdown()
