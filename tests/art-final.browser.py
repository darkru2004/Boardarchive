"""Synthetic post-deployment art smoke checks; no private installed artwork needed."""
from pathlib import Path
import subprocess,sys,time,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8194
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844})
  page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body=''))
  page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
  page.wait_for_selector('#allGrid')
  result=page.evaluate("""async()=>{
    const {fileToGameArt}=await import('./sdk/src/art.js');
    const cv=document.createElement('canvas');cv.width=40;cv.height=20;
    const ctx=cv.getContext('2d');ctx.fillStyle='#ff0000';ctx.fillRect(10,5,20,10);
    const file=async(name,type)=>new File([await new Promise(r=>cv.toBlob(r,type))],name,{type});
    const png=await fileToGameArt(await file('frame.png','image/png'),80,80);
    const im=new Image();im.src=png;await im.decode();
    const out=document.createElement('canvas');out.width=80;out.height=80;const x=out.getContext('2d');x.drawImage(im,0,0);
    const pixel=(a,b)=>Array.from(x.getImageData(a,b,1,1).data);
    const alphaOK=png.startsWith('data:image/png;')&&im.naturalWidth===80&&im.naturalHeight===80&&pixel(0,0)[3]===0&&pixel(40,22)[3]===0&&pixel(40,40)[0]===255&&pixel(40,40)[3]===255;
    ctx.fillStyle='#339966';ctx.fillRect(0,0,40,20);
    const opaque=await fileToGameArt(await file('opaque.png','image/png'),80,80);
    const jpeg=await fileToGameArt(await file('opaque.jpg','image/jpeg'),80,80);
    return {alphaOK,opaqueOK:opaque.startsWith('data:image/jpeg;'),jpegOK:jpeg.startsWith('data:image/jpeg;'),png,jpeg};
  }""")
  assert result['alphaOK'] and result['opaqueOK'] and result['jpegOK'],{k:v for k,v in result.items() if not isinstance(v,str)}
  page.evaluate("""async art=>{await __ba.storage.put('portraits','art:azul:cover:01',{dataUrl:art.png});await __ba.loadPortraits();await __ba.render()}""",result)
  img=page.locator('#allGrid .gcard[data-id="azul"] .archive-cover-image')
  img.wait_for()
  assert img.get_attribute('src')==result['png']
  assert page.evaluate("typeof __ba.portraits.get('art:azul:cover:01')==='symbol'")
  page.evaluate("""async art=>{await __ba.storage.put('portraits','game:azul',{dataUrl:art.jpeg});await __ba.loadPortraits();await __ba.render()}""",result)
  img.wait_for()
  assert img.get_attribute('src')==result['jpeg']
  page.evaluate("""async()=>{await __ba.storage.del('portraits','game:azul');await __ba.loadPortraits();await __ba.render()}""")
  img.wait_for()
  assert img.get_attribute('src')==result['png']
  print('Art final browser: alpha + aspect + opaque PNG/JPEG + cold cover + override + fallback PASS')
  b.close()
finally:
 server.terminate();server.wait()
