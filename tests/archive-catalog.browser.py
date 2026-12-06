from pathlib import Path
import subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8178
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844})
  page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
  page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
  page.wait_for_selector('#allGrid')
  total=page.locator('#allGrid [data-id]').count()
  assert total>=34,total
  page.locator('#archiveSearch').fill('플립7')
  assert page.locator('#allGrid [data-id="flip7"]').count()==1
  page.locator('#archiveFilterToggle').click()
  page.locator('#archivePlayers').select_option('1')
  assert page.locator('#allGrid [data-id]').count()==0
  page.locator('#archiveReset').click()
  assert page.locator('#allGrid [data-id]').count()==total
  page.locator('#archivePlayers').select_option('1')
  assert 0<page.locator('#allGrid [data-id]').count()<total
  page.locator('#archiveReset').click()
  pin=page.locator('#allGrid [data-pin="uno"]')
  if pin.get_attribute('aria-pressed')!='true':pin.click()
  page.locator('[data-hf="favorite"]').click()
  assert page.locator('#allGrid [data-id="uno"]').count()==1
  page.locator('#archiveReset').click()
  assert page.locator('#archiveFilterStatus').inner_text().startswith(str(total)+' / ')
  assert page.locator('#homeFilter [data-hf]').count()==12
  assert page.locator('#archiveFilterToggle').get_attribute('aria-expanded')=='true'
  page.locator('#archiveFilterToggle').click()
  assert not page.locator('#archivePlayers').is_visible()
  # All private art is simulated; no real user's images are overwritten.
  page.evaluate("""()=>{const r=document.documentElement;const u='url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 80%27%3E%3Crect width=%27120%27 height=%2780%27 fill=%27%23bb8833%27/%3E%3C/svg%3E")';for(const id of ['banner-pc','bg-main','texture-panel','logo-wide','logo-emblem','icon-play','icon-album','icon-record','icon-settings']){r.classList.add('aa-'+id);r.style.setProperty('--aa-'+id,u)}}""")
  assert page.evaluate("""()=>getComputedStyle(document.querySelector('.archive-hero')).backgroundImage.includes('data:image')""")
  assert page.evaluate("""()=>getComputedStyle(document.querySelector('.archive-hero h1')).backgroundImage.includes('data:image')""")
  for width,height in [(360,740),(390,844),(412,915),(768,1024),(1280,800),(1920,1080)]:
   page.set_viewport_size({'width':width,'height':height})
   assert page.evaluate("""()=>{const hero=document.querySelector('.archive-hero').getBoundingClientRect(),a=document.querySelector('#familyProfileButton').getBoundingClientRect(),b=document.querySelector('#btnJoin').getBoundingClientRect();return [a,b].every(x=>x.width>0&&x.height>=44&&x.left>=hero.left&&x.right<=hero.right+1&&x.bottom<=hero.bottom+1)&&!(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)}"""),(width,height,'hero actions')
   assert page.evaluate("""()=>[...document.querySelectorAll('#nav .nav-symbol')].every(e=>{const b=e.getBoundingClientRect();return Math.abs(b.width-29)<1&&Math.abs(b.height-29)<1&&getComputedStyle(e).backgroundImage.includes('data:image')})"""),(width,height,'nav art')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,height,'archive art overflow')
  page.set_viewport_size({'width':390,'height':844})
  page.evaluate("""()=>{const r=document.documentElement;r.classList.add('aa-banner-mobile');r.style.setProperty('--aa-banner-mobile',r.style.getPropertyValue('--aa-banner-pc'));}""")
  assert page.evaluate("""()=>getComputedStyle(document.querySelector('.archive-hero')).backgroundImage.includes('data:image')""")
  # Synthetic transparent 5:4 frames exercise the private imported asset CSS path.
  page.evaluate("""() => {
    const root=document.documentElement;
    const frame='url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 1000 800%27%3E%3Crect x=%275%27 y=%275%27 width=%27990%27 height=%27790%27 fill=%27none%27 stroke=%27gold%27 stroke-width=%2710%27/%3E%3C/svg%3E")';
    for(const key of ['frame-game','frame-favorite']) {root.classList.add('aa-'+key);root.style.setProperty('--aa-'+key,frame);}
  }""")
  for width,height in [(360,740),(390,844),(412,915),(768,1024),(1280,800),(1920,1080)]:
   page.set_viewport_size({'width':width,'height':height})
   page.locator('[data-layout="gallery"]').click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,height,'home overflow')
   assert page.locator('#homeFilter [data-hf]:visible').count()==6
   page.locator('#archiveFilterToggle').click()
   assert page.locator('#homeFilter [data-hf]:visible').count()==12
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,height,'filter overflow')
   page.locator('#archiveFilterToggle').click()
   assert page.evaluate("""() => {
     const pics=[...document.querySelectorAll('#allGrid .gcard .pic,#favGrid .gcard .pic')];
     return pics.length>0 && !!document.querySelector('#favGrid .pic') && pics.every(pic=>{
       const b=pic.getBoundingClientRect(), card=pic.closest('.gcard').getBoundingClientRect(), f=getComputedStyle(pic,'::after'), s=getComputedStyle(pic);
       return Math.abs(b.width/b.height-1.25)<0.015 && Math.abs(b.left-card.left-1)<1.5 && Math.abs(b.right-card.right+1)<1.5 &&
         Math.abs(b.top-card.top-1)<1.5 && f.content!=='none' && f.backgroundImage!=='none' && ['top','right','bottom','left'].every(k=>f[k]==='0px') && f.pointerEvents==='none' && s.overflow==='hidden';
     })
   }"""),(width,height,'gallery frame')
   page.locator('[data-layout="list"]').click()
   assert page.evaluate("""() => [...document.querySelectorAll('#allGrid .pic,#favGrid .pic')].every(p=>getComputedStyle(p,'::after').content==='none')"""),(width,height,'list frame')
   assert page.evaluate("""()=>[...document.querySelectorAll('#allGrid .archive-game-slot')].every(s=>{const pin=s.querySelector('.archive-pin').getBoundingClientRect(),title=s.querySelector('.ttl');return pin.right<=s.getBoundingClientRect().right&&parseFloat(getComputedStyle(title).paddingRight)>=44})"""),(width,height,'list pin clearance')
  page.set_viewport_size({'width':390,'height':844})
  page.locator('[data-layout="gallery"]').click()
  page.locator('#archiveFilterToggle').click()
  page.locator('#archiveSort').select_option('name')
  page.locator('#archiveFilterToggle').click()
  assert '이름순' in page.locator('#archiveFilterStatus').inner_text()
  page.reload();page.wait_for_selector('#allGrid')
  assert page.locator('#archiveSort').input_value()=='name'
  assert page.locator('#archiveFilterToggle').get_attribute('aria-expanded')=='true'
  assert page.locator('#allGrid [data-id]').count()==total
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.evaluate("location.hash='#/records'")
  page.wait_for_selector('#recordSearch')
  page.locator('#recordSearch').fill('우노')
  assert page.locator('#recGames [data-id="uno"]').count()==1
  page.locator('#recordFilter').select_option('played')
  assert page.locator('#recGames [data-id]').count()==0
  page.evaluate("location.hash='#/settings'")
  page.locator('[data-st="assets"]').click()
  page.wait_for_selector('#imageCount')
  page.locator('#imageSearch').fill('플립7')
  assert page.locator('#gameImages [data-g="flip7"]').count()==1
  assert page.locator('#imageCount').inner_text().startswith('1 /')
  assert page.locator('#soundManagerCard [data-bg]').count()==1
  assert page.locator('#gameImages [data-g="flip7"] .sndb').count()==1
  assert page.locator('#archiveArtInventory [data-archive-art]').count()==18
  page.locator('#gameImages [data-g="flip7"] .asset-export-select').click()
  assert page.locator('#assetGame').input_value()=='flip7'
  page.locator('#imageSearch').fill('')
  assert page.locator('#soundManagerCard [data-bg]').count()==total
  assert page.locator('#commonSoundStatus').inner_text().startswith('공용 칸 ')
  page.locator('#imageFilter').select_option('sound')
  assert page.locator('#gameImages [data-g]').count()==0
  page.locator('#imageFilter').select_option('all')
  assert page.locator('#gameImages [data-g]').count()==total
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  # Seed real, registered assets and one unknown art key: only registered common art counts.
  page.evaluate("""async()=>{const a=__ba,c=document.createElement('canvas');c.width=c.height=4;c.getContext('2d').fillRect(0,0,4,4);const dataUrl=c.toDataURL();for(const k of ['archive:logo-wide','archive:unknown-fixture'])await a.storage.put('portraits',k,{dataUrl});const blob=new Blob([new Uint8Array(44)],{type:'audio/wav'});const rec={files:[{name:'ui.tap.wav',size:blob.size,type:blob.type,blob}],gain:1};await a.storage.put('settings','snd:all:ui.tap',rec);await a.storage.put('settings','snd:uno:ui.tap',rec)}""")
  page.reload();page.wait_for_selector('#gameImages')
  assert '1/18' in page.locator('#archiveArtStatus').inner_text()
  assert page.locator('[data-archive-art="logo-wide"] .asset-ready').count()==1
  assert page.locator('[data-archive-art="unknown-fixture"]').count()==0
  assert page.locator('#commonSoundStatus').inner_text().startswith('공용 칸 1/')
  page.locator('#imageFilter').select_option('sound')
  assert page.locator('#gameImages [data-g]').count()==1
  assert page.locator('#gameImages [data-g="uno"] .snd-count').inner_text().endswith('1칸')
  page.locator('#gameImages [data-g="uno"] .sndb').click()
  page.wait_for_selector('#soundManager')
  page.locator('#soundManager .btn.go.grow').click()
  page.wait_for_selector('#gameImages')
  assert page.evaluate("""async()=>!!(await __ba.storage.get('settings','snd:uno:ui.tap'))&&(await __ba.storage.get('portraits','archive:logo-wide')).dataUrl.startsWith('data:image/png')""")
  assert not errors,errors
  print('Archive catalog browser passed: '+str(total)+' active entries; search, players, reset, favorite, records, assets, viewport')
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
