from pathlib import Path
import subprocess,sys,time,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8189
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
  page.evaluate("""async()=>{const m=await import('./core/records.js');const a=__ba;for(const [d,rk] of [['easy',1],['hard',2]])await m.saveRecord(a.storage,m.buildRecord({game:{id:'uno',version:'1.0.0'},difficulty:d,seats:[{seat:0,human:true},{seat:1,human:false,characterId:a.characters[0].id}],result:{ranking:[{seat:0,rank:rk,score:10},{seat:1,rank:3-rk,score:5}]}}));await m.saveRecord(a.storage,m.buildRecord({game:{id:'flash-point',version:'1.0.0'},seats:[{seat:0,human:true},{seat:1,human:false,characterId:a.characters[0].id}],result:{coop:{won:true,score:7}}}));}""")
  before=page.evaluate("async()=>JSON.stringify(await __ba.storage.all('records'))")
  def route(value,selector):
   page.evaluate('(r)=>location.hash=r',value);page.wait_for_selector(selector)
  def clean():
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert not page.evaluate("""()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(e?.getClientRects().length&&!e.closest('script,style')&&/^(null|undefined|NaN)$/i.test(n.nodeValue.trim()))return true}return false}""")
   assert not page.locator('.archive-shell .banner').filter(has_text='화면 오류').count()
  route('#/records','#overall')
  assert page.locator('.archive-record-metric strong').all_text_contents()==['3판','2판','50%','1 / 1']
  assert '경쟁 2판' in page.locator('#overall').inner_text()
  page.locator('#diffFilter [data-f=easy]').click()
  page.wait_for_selector('#diffFilter [data-f=easy].on')
  assert '경쟁 1판' in page.locator('#overall').inner_text()
  assert '승률 100%' in page.locator('#overall').inner_text()
  page.locator('#diffFilter [data-f=all]').click()
  page.wait_for_selector('#diffFilter [data-f=all].on')
  page.locator('#charTable .crow').first.click()
  page.wait_for_selector('.charDetail')
  page.locator('.charDetail .btn.go').click()
  for width,height in [(360,740),(390,844),(412,915),(768,1024),(1280,800),(1920,1080)]:
   page.set_viewport_size({'width':width,'height':height});clean()
  route('#/records/uno','#gRecent')
  assert page.locator('#gRecent .row').count()==2
  clean()
  route('#/records/flash-point','#coopBox');clean()
  route('#/dex','#dexRoster')
  ids=page.evaluate('__ba.characters.map(c=>c.id)')
  assert page.locator('#dexRoster .dex').count()==len(ids)
  page.locator('#dexSearch').fill(ids[-1]);assert page.locator('#dexRoster .dex').count()==1
  page.locator('#dexRoster .dex').click()
  page.wait_for_selector('#dexRoster .dex.on')
  assert page.locator('#dexRoster .dex.on').get_attribute('data-id')==ids[-1]
  page.locator('#dexSearch').fill('검색불가테스트');assert page.locator('#dexRoster .dex').count()==0
  page.locator('#dexSearch').fill('');assert page.locator('#dexRoster .dex').count()==len(ids)
  for width,height in [(360,740),(390,844),(412,915),(768,1024),(1280,800),(1920,1080)]:
   page.set_viewport_size({'width':width,'height':height});clean()
   assert page.locator('#dexSections button').count()==3
   assert page.evaluate("""()=>['dexProfile','dexRoster','dexRelationship','dexMastery','dexAptitude'].every(id=>{const e=document.getElementById(id);return e&&e.getBoundingClientRect().width>0})""")
  page.locator('#dexSections button').last.click()
  assert page.evaluate("document.getElementById('dexAptitude').getBoundingClientRect().top<innerHeight")
  assert before==page.evaluate("async()=>JSON.stringify(await __ba.storage.all('records'))")
  assert not errors,errors
  print('Archive records and dex passed: competitive/cooperative separation, filtering, all characters, six viewports, records unchanged')
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
