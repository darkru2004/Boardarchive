from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess, time
server=subprocess.Popen(['python','-m','http.server','8765'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  browser=p.chromium.launch()
  for size in [(390,844),(1280,900)]:
   page=browser.new_page(viewport={'width':size[0],'height':size[1]})
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:8765/games/sealed/scenarios/last-request/')
   def draw(n):
    page.locator('#number').fill(str(n));page.locator('#draw').click()
   def act(a): page.locator('[data-act="'+a+'"]').first.click()
   for n in [28,24,1,16,19,33]:draw(n)
   act('work');page.locator('#baseSelect').select_option('19');page.locator('#topSelect').select_option('24');act('placework')
   act('rotate');act('rotate')
   for i in range(8):page.locator('[data-x="-5"]').click()
   for i in range(6):page.locator('[data-y="-5"]').click()
   assert '일치' in page.locator('#worknote').inner_text()
   act('close');draw(37);draw(1);draw(12);act('use');page.locator('[data-act="applyitem"][data-id="37"]').click()
   draw(49);act('letter');draw(52);draw(16);draw(33);act('use');page.locator('[data-act="applyitem"][data-id="52"]').click();draw(61)
   page.reload();assert '마지막 증언' in page.locator('#maincard').inner_text()
   draw(1);draw(21);page.locator('#callcode').fill('503');page.locator('#callform button').click()
   assert '사건 종료' in page.locator('#maincard').inner_text()
   assert not errors,errors
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   page.close()
  browser.close()
finally:server.terminate()
