"""P1 mounted host/guest smoke over the common session. Synthetic transport, not physical LAN/WSS certification."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_port}"
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  for title,setup,selector in [("labyrinth","퀵매치 시작",".g-labyrinth"),("las-vegas","클래식",".g-las-vegas"),("ohanami",None,".ohanami-v2"),("project-l",None,".g-project-l")]:
   page=browser.new_page(viewport={"width":390,"height":844})
   errors=[]
   page.on("pageerror",lambda error:errors.append(str(error)))
   page.route("**/__p1_fixture__",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><main id="host"></main>'))
   page.goto(url+"/__p1_fixture__")
   page.evaluate("""async title=>{
    const m=await import('/games/'+((await (await fetch('/games/index.json')).json()).games.find(e=>e.id===title||e.file.split('/').pop()===title+'.js').file)),g=m.default,{makeRng}=await import('/sdk/core/rng.js'),{makeNetHost,makeNetGuest,memoryLinkPair}=await import('/sdk/core/netplay.js');
    const players=[0,1,2,3].map(seat=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5}}));
    const pairs=[1,2,3].map(()=>memoryLinkPair()),host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players,viewFor:g.viewFor,compat:null}),guests=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
    const data=m.contractData?.();
    const ctx={rng:makeRng(27),fast:true,delay:()=>20,avatar:()=>document.createElement('span'),say:()=>null,finish:()=>{},fx:{on:false,scope:()=>({on:false,play:async()=>{}})},text:(k,d)=>data?(k==='pieces'?JSON.stringify(data.pieces):JSON.stringify(data.puzzles.find(p=>'puzzle.'+p.id===k))??d):d};
    const h=g.mount(document.querySelector('#host'),{...ctx,players,net:host});
    window.p1={g,host,guests,h,ctx,players,instances:[]};
   }""",title)
   if setup: page.get_by_role("button",name=setup,exact=True).click()
   page.wait_for_function("window.p1.guests.every(g=>g.view!=null)")
   page.evaluate("""()=>{const {g,guests,ctx,players,instances}=window.p1;guests.forEach((net,i)=>{const root=document.createElement('main');root.id='guest'+(i+1);document.body.append(root);instances.push(g.mount(root,{...ctx,players:players.map(p=>({...p,human:p.seat===i+1,remote:p.seat!==i+1})),net}));});}""")
   for i in range(1,4):
    assert page.locator(f"#guest{i} {selector}").count()==1,(title,i)
   if title=="ohanami":
    # All three remote drafts can be submitted before the host, with no interim state publication.
    before=page.evaluate("window.p1.host.rev")
    assert page.evaluate("""()=>{const {g,guests}=window.p1;return guests.every(net=>{const s=net.view,i=net.seat,m=g.plans(s.gardens[i],s.hands[i])[0];return net.move(m);});}""")
    page.wait_for_timeout(200)
    assert page.evaluate("window.p1.host.rev")==before
    page.evaluate("""()=>{const a=document.querySelector('#host [data-clear]');if(a)a.click()}""")
   else:
    # A remote turn is exercised whenever the seeded starting seat is remote.
    data=page.evaluate("""()=>{const {g,guests,host}=window.p1,v=guests[0].view,seat=v.seat??v.game?.current;if(!seat)return null;const net=guests[seat-1];return {seat,move:g.legalMoves(net.view)[0],rev:host.rev}}""")
    if data and data.get("move"):
     assert page.evaluate("d=>window.p1.guests[d.seat-1].move(d.move)",data)
     page.wait_for_function("rev=>window.p1.host.rev>rev",arg=data["rev"],timeout=20000)
   assert not errors,(title,errors)
   page.evaluate("()=>{window.p1.instances.forEach(x=>x.destroy());window.p1.h.destroy();window.p1.host.close()}")
   page.close()
   print("PASS P1 mounted host + 3 guests:",title)
  browser.close()
finally:
 srv.shutdown()
