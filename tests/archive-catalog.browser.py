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
  page.locator('#archiveSort').select_option('name')
  assert page.locator('#allGrid [data-id]').count()==total
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.evaluate("location.hash='#/records'")
  page.wait_for_selector('#recordSearch')
  page.locator('#recordSearch').fill('우노')
  assert page.locator('#recGames [data-id="uno"]').count()==1
  page.locator('#recordFilter').select_option('played')
  assert page.locator('#recGames [data-id]').count()==0
  page.evaluate("location.hash='#/settings'")
  page.locator('[data-st="deco"]').click()
  page.wait_for_selector('#imageCount')
  page.locator('#imageSearch').fill('플립7')
  assert page.locator('#gameImages [data-g="flip7"]').count()==1
  assert page.locator('#imageCount').inner_text().startswith('1 /')
  assert not errors,errors
  print('Archive catalog browser passed: '+str(total)+' active entries; search, players, reset, favorite, records, assets, viewport')
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
