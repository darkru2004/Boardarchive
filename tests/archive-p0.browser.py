from pathlib import Path
import subprocess,sys,time,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8187
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844})
  page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body=''))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
  page.wait_for_selector('#allGrid')
  def no_raw():
   bad=page.evaluate("""()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const bad=[];while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(e?.getClientRects().length&&!e.closest('script,style')&&/^(null|undefined|NaN)$/i.test(n.nodeValue.trim()))bad.push(e.id||e.className||e.tagName)}return bad}""")
   assert not bad,bad
  ids=page.evaluate('__ba.games.map(g=>g.id)')
  for gid in ids:
   parent=page.evaluate('(id)=>__ba.games.find(g=>g.id===id)?.variantOf||id',gid)
   page.locator('#allGrid .gcard[data-id="'+parent+'"]').click()
   page.wait_for_selector('#setup')
   if parent!=gid:
    page.locator('#unoSetupMode [data-uno-mode="'+gid+'"]').click()
    assert page.locator('#unoSetupMode [data-uno-mode="'+gid+'"]').get_attribute('aria-pressed')=='true'
    assert page.locator('#allGrid .gcard[data-id="'+gid+'"]').count()==0
   no_raw()
   page.locator('#closeSetup').click()
  page.evaluate("location.hash='#/settings'");page.wait_for_selector('#settabs')
  keys=['general','home','deco','assets','data','advanced']
  assert page.locator('#settabs button').count()==6
  placements={'general':['#fxPrefs','#soundCard','#diceSpeedCard'],'home':['#homePrefs'],'deco':['#themeV4Trial','#presentationCard','#fontsCard'],'assets':['#assetCard','#gameImages','#soundManagerCard'],'data':['#backupCard','#imagesCard','#soundPackCard','#storageCard'],'advanced':['#themeV2PilotCard','#tokenLabCard','#legacySkinSettings','#fxLabLink']}
  before=page.evaluate("""async()=>JSON.stringify(await Promise.all(['homePrefs','presentationPrefs','uiKitPrefs','fontPrefs','themeEnginePrefs','themeV4Prefs'].map(k=>__ba.storage.get('settings',k))))""")
  for width,height in [(360,740),(390,844),(412,915),(768,1024),(1280,800),(1920,1080)]:
   page.set_viewport_size({'width':width,'height':height})
   for key in keys:
    page.locator('[data-st="'+key+'"]').click()
    assert page.locator('.spane:visible').count()==1
    assert page.locator('[data-st="'+key+'"]').get_attribute('aria-selected')=='true'
    for selector in placements[key]:
     assert page.locator('#settings-pane-'+key+' '+selector).count()==1,selector
     assert page.locator(selector).count()==1,selector
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,key)
    no_raw()
  page.locator('[data-st="assets"]').click()
  page.locator('#imageSearch').fill('우노')
  assert page.locator('#gameImages [data-g="uno"]').count()==1
  no_raw()
  page.locator('#gameImages [data-g="uno"] .artb').click();page.wait_for_selector('#artManager')
  no_raw();page.locator('#artManager .btn.go.grow').click()
  page.locator('#imageSearch').fill('없는게임_테스트')
  no_raw()
  assert '조건에 맞는 게임이 없어요' in page.locator('#gameImages').inner_text()
  assert before==page.evaluate("""async()=>JSON.stringify(await Promise.all(['homePrefs','presentationPrefs','uiKitPrefs','fontPrefs','themeEnginePrefs','themeV4Prefs'].map(k=>__ba.storage.get('settings',k))))""")
  page.locator('[data-st="advanced"]').click()
  page.reload();page.wait_for_selector('#settabs')
  assert page.locator('[data-st="advanced"]').get_attribute('aria-selected')=='true'
  for route in ['#/dex','#/records','#/']:
   page.evaluate('(r)=>location.hash=r',route);page.wait_for_function("document.querySelector('.archive-shell')?.classList.contains('archive-'+(location.hash.slice(2)||'home'))")
   no_raw()
  assert not errors,errors
  print('Archive P0 passed: '+str(len(ids))+' setup dialogs, six sections, six viewports, no null/undefined/NaN text nodes, preferences unchanged')
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
