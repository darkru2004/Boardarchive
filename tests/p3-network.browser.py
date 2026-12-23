"""P3 host/guest mount smoke using the common in-memory session (not physical LAN)."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{srv.server_port}"
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  for title in ["mint-delivery","bohnanza","embalming-girl"]:
   page=browser.new_page(viewport={"width":390,"height":844})
   errors=[]
   page.on("pageerror",lambda err:errors.append(str(err)))
   page.route("**/__p3_fixture__",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><main id="host"></main>'))
   page.goto(base+"/__p3_fixture__")
   page.evaluate("""async title=>{
    const g=(await import('/games/'+((await (await fetch('/games/index.json')).json()).games.find(e=>e.id===title||e.file.split('/').pop()===title+'.js').file))).default,{makeRng}=await import('/sdk/core/rng.js'),{makeNetHost,makeNetGuest,memoryLinkPair}=await import('/sdk/core/netplay.js');
    const players=[0,1,2,3].map(seat=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5},color:'#aabbcc'}));
    const pairs=[1,2,3].map(()=>memoryLinkPair()),host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players,viewFor:g.viewFor,compat:null}),guests=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
    const ctx={rng:makeRng(38),options:{},delay:()=>50,avatar:()=>document.createElement('span'),say:()=>null,finish:()=>{}};
    const h=g.mount(document.querySelector('#host'),{...ctx,players,net:host});window.p3={g,host,guests,h,ctx,players,instances:[]};
   }""",title)
   if title=="mint-delivery":
    page.frame_locator("#host iframe").get_by_role("button",name="게임 시작",exact=True).click()
   page.wait_for_function("window.p3.guests.every(g=>g.view!=null)")
   page.evaluate("""()=>{const {g,guests,ctx,players,instances}=window.p3;guests.forEach((net,i)=>{const root=document.createElement('main');root.id='guest'+(i+1);document.body.append(root);instances.push(g.mount(root,{...ctx,players:players.map(p=>({...p,human:p.seat===i+1,remote:p.seat!==i+1})),net}));});}""")
   if title=="mint-delivery":
    for i in range(1,4):page.frame_locator(f"#guest{i} iframe").locator("#status").wait_for()
    page.frame_locator("#host iframe").get_by_role("button",name="확정",exact=True).click()
    page.wait_for_function("window.p3.guests[0].view.setupIndex===1")
    page.frame_locator("#guest1 iframe").get_by_role("button",name="확정",exact=True).click()
    page.wait_for_function("window.p3.guests[0].view.setupIndex===2")
   elif title=="bohnanza":
    for i in range(1,4):page.locator(f"#guest{i} #mine").wait_for()
    page.locator("#host #mine").get_by_role("button",name="맨 앞 콩 심기",exact=True).first.click()
    page.wait_for_function("window.p3.guests[0].view.serial>=1")
   else:
    for i in range(1,4):page.locator(f"#guest{i} .eg-handpanel").wait_for()
    data=page.evaluate("""()=>{for(const net of window.p3.guests){if(net.view.prompt)return {seat:net.seat,id:net.view.prompt.options[0].id,rev:net.rev};}return null;}""")
    if data:
     assert page.evaluate("d=>window.p3.guests[d.seat-1].move({id:d.id})",data)
     page.wait_for_function("rev=>window.p3.host.rev>rev",arg=data["rev"])
   assert not errors,(title,errors)
   page.evaluate("()=>{window.p3.instances.forEach(x=>x.destroy());window.p3.h.destroy();window.p3.host.close()}")
   page.close()
   print("PASS P3 mounted host + 3 guests:",title)
  browser.close()
finally:
 srv.shutdown()
