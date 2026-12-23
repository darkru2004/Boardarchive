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
     const {default:mod}=await import('/games/suzume-jong/suzume-jong.js');
     const {makeRng}=await import('/sdk/core/rng.js');
     const {makeDialogue}=await import('/sdk/core/dialogue.js');
     const roster=(await (await fetch('/sdk/data/characters.json')).json()).characters;
     const pack=await (await fetch('/games/suzume-jong/dialogue/suzume-jong.json')).json();
     const players=Array.from({length:n},(_,i)=>({seat:i,human:i===0,characterId:i===0?null:roster[i-1].id,name:i===0?'나':roster[i-1].name,traits:i===0?{}:roster[i-1].traits}));
     const dialogue=makeDialogue({gameId:mod.meta.id,players,lookup:id=>roster.find(c=>c.id===id),pack,random:()=>0,now:()=>performance.now()});
     window.events=[];window.finished=null;window.scatterSeen=new Map();window.scatterAngles=new Set();window.zoomSizes=new Map();window.zoomDrops=0;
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
    page.evaluate("""()=>{const r=document.querySelector('.g-suzume-jong'),b=r.getBoundingClientRect();if(b.bottom>innerHeight+1||r.scrollHeight>r.clientHeight+1||r.scrollWidth>r.clientWidth+1)throw Error('progress overflow');for(const river of r.querySelectorAll('.sj-river-tiles')){const rect=river.getBoundingClientRect(),tiles=[...river.querySelectorAll(':scope > .ba-tile-v1')];let bounds=[];const width=Number(river.dataset.tileWidth),seat=river.dataset.sjSeat,prev=zoomSizes.get(seat);if(!width||width<17||width>(innerWidth>=700?64:46))throw Error('invalid zoom');if(prev&&tiles.length>=prev.count&&width>prev.width)throw Error('unexpected zoom increase');if(prev&&tiles.length>prev.count&&width<prev.width)zoomDrops++;zoomSizes.set(seat,{count:tiles.length,width});for(const tile of tiles){const angle=tile.style.getPropertyValue('--sj-angle'),x=tile.style.getPropertyValue('--sj-x'),y=tile.style.getPropertyValue('--sj-y'),key=tile.dataset.sjId;const body=tile.querySelector('.ba-tile-v1__body'),br=body.getBoundingClientRect();if(Math.abs(parseFloat(angle))<7||Math.abs(parseFloat(angle))>19||!x||!y||getComputedStyle(body).transform==='none')throw Error('scatter missing');const value=JSON.stringify([angle,x,y]);if(scatterSeen.has(key)&&scatterSeen.get(key)!==value)throw Error('discard angle shifted '+key);scatterSeen.set(key,value);scatterAngles.add(angle);if(tile.offsetWidth<width-1||tile.offsetWidth>width+1)throw Error('tile width mismatch');if(br.left<rect.left-1||br.right>rect.left+river.clientWidth+1)throw Error('discard horizontal clipping');for(const other of bounds){const iw=Math.max(0,Math.min(other.right,br.right)-Math.max(other.left,br.left)),ih=Math.max(0,Math.min(other.bottom,br.bottom)-Math.max(other.top,br.top));if(iw*ih>Math.min(br.width*br.height,other.width*other.height)*.10)throw Error('discard overlap');}bounds.push(br);}}if([...r.querySelectorAll('.sj-stock>.ba-tile-v1')].some(t=>!t.style.getPropertyValue('--sj-angle')))throw Error('stock scatter missing');if(r.querySelectorAll('.sj-river-tiles .ba-tile-v1[data-latest=true]').length>1)throw Error('last discard duplicates');}""")
    page.wait_for_timeout(8)
   assert page.evaluate('!!window.finished'),f'{n} players did not finish'
   assert not errors,errors
   assert page.evaluate('scatterSeen.size>0&&scatterAngles.size>=2'), 'scatter not exercised'
   print('SUZUME_SCATTER_STABLE',n,w,h,'PASS')
   print('SUZUME_ZOOM_DROPS',n,w,h,page.evaluate('zoomDrops'))
   if n==2:assert page.evaluate('zoomDrops>0'),'no zoom reduction exercised'
   page.evaluate("""()=>{const ids=events.filter(e=>e[0]==='fx').map(e=>e[2]);if(new Set(ids).size!==ids.length)throw Error('duplicate scene');if(!events.some(e=>e[1]==='card.slam'))throw Error('no discard effect');if(window.finished.ranking.length!==document.querySelectorAll('.sj-river').length)throw Error('ranking');handle.destroy();if(document.querySelector('.g-suzume-jong')||document.querySelector('.ba-tile-v1'))throw Error('cleanup');}""")
   print('SUZUME_BROWSER',n,w,h,'PASS')
   page.close()
  # Real-motion deterministic legal deck fixtures; no production state hooks.
  for mode,installed in [('discard',False),('tsumo',False),('yakuman',False),('ron',False),('tsumo',True),('yakuman',True),('ron',True),('draw',True)]:
   page=b.new_page(viewport={'width':390,'height':844},reduced_motion='no-preference')
   errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(url+'/docs/SUZUME-JONG-DEVELOPMENT.md')
   page.evaluate("""async ({mode,installed})=>{
    document.body.replaceChildren();document.body.style.margin='0';localStorage.setItem('ba_fx','1');localStorage.setItem('ba_fxlv','3');localStorage.setItem('ba_cut','all');
    const {default:mod}=await import('/games/suzume-jong/suzume-jong.js');const {makeRng}=await import('/sdk/core/rng.js');
    const rng=makeRng(17),own=mode==='yakuman'?[0,1,2,32,33]:[0,4,8,20,21],draw=mode==='yakuman'?34:22,dora=mode==='yakuman'?28:23;
    const other=mode==='ron'?[draw,12,13,16,17]:[12,13,16,17,24],take=mode==='ron'?25:draw;
    const used=[...own,...other,take,dora];const deck=[...own,...other,...Array.from({length:44},(_,i)=>i).filter(i=>!used.includes(i)),take,dora];
    const source={...rng,int:n=>mode==='ron'?1:0,shuffle:()=>deck.slice(),pick:xs=>mode==='ron'&&xs.includes('discard:'+draw)?'discard:'+draw:mode==='draw'?(xs.find(x=>x==='pass'||x.startsWith('discard:'))??xs[0]):xs[0]};
    window.events=[];const fx={sfx:id=>events.push(['sfx',id]),play:(id,o)=>{events.push(['fx',id,o.eventId]);return Promise.resolve(true)},ring:()=>events.push(['ring']),dispose(){}};
    window.handle=mod.mount(document.body,{players:[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'상대',traits:{random:mode==='ron'||mode==='draw'}}],rng:source,delay:()=>mode==='ron'||mode==='draw'?10:10000,fx:{scope:()=>fx},finish:()=>{},artAt:group=>{if(!installed||group!=='cutin')return [];const c=document.createElement('canvas');c.width=32;c.height=16;c.getContext('2d').fillRect(4,4,24,8);return Array(4).fill(c.toDataURL());}});
   }""",{'mode':mode,'installed':installed})
   page.get_by_role('button',name='정식 대전 · 친 4바퀴').click()
   def check_cutin(kind,slots):
    cut=page.locator('.sj-cutin[data-kind='+kind+']')
    cut.wait_for(timeout=4000)
    assert cut.locator('.sj-cut-fx').count()==len(slots)
    assert page.evaluate("document.querySelector('.sj-modal').inert")
    page.wait_for_function("document.querySelector('.sj-cut-img')?.naturalWidth>0")
    assert page.evaluate("document.querySelector('.sj-cut-fx').style.getPropertyValue('--sj-mask').includes('/games/suzume-jong/assets/fx/')")
    cut.get_by_role('button',name='건너뛰기').click()
    cut.wait_for(state='detached')
    assert page.evaluate("!document.querySelector('.sj-modal').inert")
    print('SUZUME_CUTIN',kind,'PASS')
   if mode=='draw':
    for step in range(6000):
     if page.locator('.sj-cutin[data-kind=draw]').count():break
     draw_btn=page.get_by_role('button',name='패 뽑기',exact=True)
     pass_btn=page.get_by_role('button',name='패스',exact=True)
     discard_btn=page.get_by_role('button',name='선택 패 버리기',exact=True)
     if draw_btn.count() and draw_btn.is_visible():draw_btn.click(timeout=1500)
     elif pass_btn.count() and pass_btn.is_visible():pass_btn.click(timeout=1500)
     elif discard_btn.count() and discard_btn.is_visible():
      if discard_btn.is_disabled():page.locator('.sj-ownhand .ba-tile-v1:not(:disabled):not(.sj-inflight)').first.click(timeout=1500)
      else:discard_btn.click(timeout=1500)
     page.wait_for_timeout(10)
    check_cutin('draw',[5])
    assert not errors,errors
    page.evaluate('handle.destroy()')
    page.close()
    continue
   if mode=='ron':
    page.wait_for_selector('.sj-flight[data-kind=draw]',timeout=3000)
    assert page.locator('.sj-flight').get_attribute('data-face')=='back'
    page.get_by_role('button',name='론!').click(timeout=5000)
    page.wait_for_selector('.sj-win-hero[data-kind=ron][data-mine=true]')
    if installed:check_cutin('ron',[2])
    else:assert page.evaluate("events.filter(e=>e[0]==='fx'&&e[1]==='win').length===1")
    assert page.evaluate("events.some(e=>e[1]==='card.slam')")
    assert not errors,errors
    page.evaluate('handle.destroy()')
    print('SUZUME_MOTION ron PASS')
    page.close()
    continue
   page.get_by_role('button',name='패 뽑기').click()
   page.wait_for_selector('.sj-flight[data-kind=draw]',timeout=2000)
   assert page.evaluate("""()=>{const g=document.querySelector('.sj-flight'),a=g.getAnimations()[0];return a.effect.getTiming().duration>=350&&a.effect.getKeyframes()[0].transform!==a.effect.getKeyframes().at(-1).transform&&g.getAttribute('aria-hidden')==='true'}""")
   page.wait_for_selector('.sj-flight',state='detached',timeout=2000)
   if mode=='discard':
    page.locator('.sj-ownhand .ba-tile-v1:not(:disabled)').first.click()
    page.get_by_role('button',name='선택 패 버리기').click()
    page.wait_for_selector('.sj-flight[data-kind=discard]',timeout=2000)
    page.wait_for_selector('.sj-flight',state='detached',timeout=2000)
    assert page.evaluate("events.some(e=>e[0]==='ring')&&events.some(e=>e[1]==='card.slam')")
   else:
    page.get_by_role('button',name='쯔모!').click()
    page.wait_for_selector('.sj-win-hero[data-mine=true]',timeout=2000)
    assert page.locator('.sj-win-hero').get_attribute('data-kind')==('yakuman' if mode=='yakuman' else 'tsumo')
    if installed:check_cutin('yakuman' if mode=='yakuman' else 'tsumo',[3,4] if mode=='yakuman' else [1])
    else:assert page.evaluate("events.filter(e=>e[0]==='fx'&&e[1]==='win').length===1")
   assert not errors,errors
   page.evaluate("""()=>{handle.destroy();if(document.querySelector('.sj-flight,.sj-inflight,.g-suzume-jong'))throw Error('motion cleanup')}""")
   print('SUZUME_MOTION',mode,'PASS')
   page.close()
  b.close()
finally:
 server.shutdown()
