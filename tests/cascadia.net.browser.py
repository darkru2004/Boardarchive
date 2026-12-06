"""Two mounted clients using the actual common netplay session over a memory link."""
import asyncio,subprocess,sys,time
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  br=await p.chromium.launch(headless=True)
  page=await br.new_page(viewport={"width":1280,"height":850})
  errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  await page.goto("http://127.0.0.1:8765/tests/cascadia-preview.html")
  await page.evaluate("""async()=>{const g=(await import('/games/cascadia.js')).default;const {makeNetHost,makeNetGuest,memoryLinkPair}=await import('/core/netplay.js');const {makeRng}=await import('/core/rng.js');document.body.replaceChildren();const h=document.createElement('div'),v=document.createElement('div');h.id='host';v.id='guest';document.body.append(h,v);const [a,b]=memoryLinkPair();const hp=[{seat:0,human:true,name:'방장'},{seat:1,remote:true,name:'손님'}],gp=[{seat:0,name:'방장'},{seat:1,human:true,name:'손님'}];const host=makeNetHost({guests:[{seat:1,link:a}],viewFor:g.viewFor,players:hp});const guest=makeNetGuest({link:b});window.host=host;window.guest=guest;window.done=[];window.h=g.mount(h,{players:hp,rng:makeRng(23),net:host,delay:()=>1,finish:r=>window.done.push(r)});window.g=g.mount(v,{players:gp,rng:makeRng(24),net:guest,delay:()=>1,finish:r=>window.done.push(r)});window.legal=()=>g.legalMoves(guest.view).find(m=>m.t==='place');}""")
  await page.wait_for_function("guest.view?.setup===true")
  await page.locator("#host").get_by_role("button",name="기본 A",exact=True).click()
  await page.wait_for_function("guest.view && !guest.view.setup")
  for _ in range(40):
   await page.wait_for_function("guest.view?.over || document.querySelectorAll('#host .ca-market-tile:not([disabled]),#guest .ca-market-tile:not([disabled])').length>0")
   if await page.evaluate("guest.view.over"):break
   seat=await page.evaluate("guest.view.active")
   if seat==1:
    rev=await page.evaluate("guest.rev")
    await page.evaluate("guest.move(legal())")
    await page.wait_for_function(f"guest.rev>{rev}")
   else:
    tile=page.locator("#host .ca-market-tile:not([disabled])").first
    await tile.click()
    await page.locator("#host .ca-empty").first.click()
    await page.locator("#host").get_by_role("button",name="동물 반환",exact=True).click()
    rev=await page.evaluate("guest.rev")
    await page.locator("#host").get_by_role("button",name="배치 확정",exact=True).click()
    await page.wait_for_function(f"guest.rev>{rev}")
  await page.wait_for_function("guest.result!==null")
  assert await page.locator("#host .ca-panel").inner_text()==await page.locator("#guest .ca-panel").inner_text() or await page.evaluate("guest.view.over && guest.result.ranking.length===2")
  assert not errors,errors
  await br.close()
if __name__=="__main__":
 server=subprocess.Popen([sys.executable,"-m","http.server","8765","--bind","127.0.0.1"])
 try:
  time.sleep(1);asyncio.run(main())
 finally:server.terminate()
