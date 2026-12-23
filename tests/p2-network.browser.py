"""P2 mounted host + 3 guests using the common in-memory transport. Not physical-network certification."""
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
  for title,setup,selector in [("suzume-jong","빠른 대전 · 친 1바퀴",".g-suzume-jong"),("thirteen-clues",None,".g-thirteen-clues"),("flash-point","출동 시작",".g-flash-point"),("sprawlopolis","시작",".g-sprawlopolis")]:
   page=browser.new_page(viewport={"width":390,"height":844})
   errors=[]
   page.on("pageerror",lambda error:errors.append(str(error)))
   page.route("**/__p2_fixture__",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><main id="host"></main>'))
   page.goto(url+"/__p2_fixture__")
   page.evaluate("""async title=>{
    const g=(await import('/games/'+((await (await fetch('/games/index.json')).json()).games.find(e=>e.id===title||e.file.split('/').pop()===title+'.js').file))).default,{makeRng}=await import('/sdk/core/rng.js'),{makeNetHost,makeNetGuest,memoryLinkPair}=await import('/sdk/core/netplay.js');
    const players=[0,1,2,3].map(seat=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,color:'#998877',traits:{skill:5}}));
    const pairs=[1,2,3].map(()=>memoryLinkPair()),host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players,viewFor:g.viewFor,compat:null}),guests=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
    const options={secret:true};let seed=27;
    if(title==='suzume-jong')while(g.newGame({players,options:{mode:'quick'},rng:makeRng(seed)}).turn===0)seed++;
    const ctx={rng:makeRng(seed),options,fast:true,delay:()=>10,avatar:()=>document.createElement('span'),say:()=>null,finish:()=>{}};
    const h=g.mount(document.querySelector('#host'),{...ctx,players,net:host});
    window.p2={g,host,guests,h,ctx,players,instances:[]};
   }""",title)
   if setup: page.get_by_role("button",name=setup,exact=True).click()
   page.wait_for_function("window.p2.guests.every(g=>g.view!=null)")
   page.evaluate("""()=>{const {g,guests,ctx,players,instances}=window.p2;guests.forEach((net,i)=>{const root=document.createElement('main');root.id='guest'+(i+1);document.body.append(root);instances.push(g.mount(root,{...ctx,players:players.map(p=>({...p,human:p.seat===i+1,remote:p.seat!==i+1})),net}));});}""")
   for i in range(1,4):
    assert page.locator(f"#guest{i} {selector}").count()==1,(title,i)
   if title=="thirteen-clues":
    page.evaluate("""()=>{for(let k=0;k<3;k++){const b=[...document.querySelectorAll('#host [data-setup]')].find(n=>Math.floor(+n.dataset.setup/10)===k);b.click();}document.querySelector('#host [data-act=setup]').click()}""")
    page.wait_for_function("window.p2.guests[0].view.turn===1")
    before=page.evaluate("window.p2.host.rev")
    assert page.evaluate("""()=>{const g=window.p2.guests[0],h=g.view.hand;return g.move({type:'setup',guess:[0,1,2].map(k=>h.find(id=>Math.floor(id/10)===k))})}""")
    page.wait_for_function("rev=>window.p2.host.rev>rev",arg=before)
   elif title=="suzume-jong":
    data=page.evaluate("""()=>{const {guests,host}=window.p2;const seat=guests[0].view.turn;return {seat,rev:host.rev}}""")
    assert data["seat"]>0
    assert page.evaluate("d=>window.p2.guests[d.seat-1].move({action:'draw'})",data)
    page.wait_for_function("rev=>window.p2.host.rev>rev",arg=data["rev"])
   elif title=="flash-point":
    page.locator("#host .fp-end").click()
    page.wait_for_function("window.p2.guests[0].view.turn===1")
    before=page.evaluate("window.p2.host.rev")
    assert page.evaluate("window.p2.guests[0].move({k:'end'})")
    page.wait_for_function("rev=>window.p2.host.rev>rev",arg=before)
   assert not errors,(title,errors)
   page.evaluate("()=>{window.p2.instances.forEach(x=>x.destroy());window.p2.h.destroy();window.p2.host.close()}")
   page.close()
   print("PASS P2 mounted host + 3 guests:",title)
  browser.close()
finally:
 srv.shutdown()
