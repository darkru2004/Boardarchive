"""Qwirkle SDK pilot browser smoke. Start python3 -m http.server 8000 first."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("BOARDARCHIVE_TEST_URL", "http://localhost:8000").rstrip("/")
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width, height in [(390,844),(1440,900)]:
        page = browser.new_page(viewport={"width":width,"height":height})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/qwirkle-test-host.html", lambda route: route.fulfill(
            content_type="text/html",
            body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><main id="host"></main>'))
        page.goto(base + "/qwirkle-test-host.html")
        ids = page.evaluate("""async () => {
            const {default:game}=await import('./games/qwirkle/qwirkle.js');
            const {makeRng}=await import('./sdk/core/rng.js');
            const players=[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'AI',traits:{skill:5}}];
            let s, rng;
            for(let seed=1;seed<100;seed++){
                rng=makeRng(seed);s=game.newGame({players,rng});
                if(s.seat===0&&s.opening>=2)break;
            }
            const move=game.legalMoves(s).find(m=>m.t==='place');
            window.qwInstance=game.mount(document.getElementById('host'),{
                players,rng,resumeState:s,delay:()=>10000,autosave:state=>window.qwSaved=state,
                say:()=>null,avatar:()=>document.createElement('span'),finish:()=>{}
            });
            return move.placements.map(p=>p.id);
        }""")
        expect(page.locator(".g-qwirkle .bs-main")).to_be_visible()
        expect(page.locator(".qw-hand [data-token-id]")).to_have_count(6)
        for tile_id in ids:
            page.locator(f'.qw-hand [data-token-id="tile-{tile_id}"]').click()
            page.get_by_role("button",name="놓기",exact=True).click()
            expect(page.locator(f'.qw-hand [data-token-id="tile-{tile_id}"]')).to_have_count(0)
        confirm = page.get_by_role("button",name="턴 확정",exact=True)
        expect(confirm).to_be_enabled()
        confirm.click()
        page.wait_for_function("window.qwSaved.turn === 1")
        assert page.evaluate("Object.keys(window.qwSaved.board).length") == len(ids)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.evaluate("window.qwInstance.destroy()")
        expect(page.locator(".g-qwirkle")).to_have_count(0)
        assert not errors, errors
        page.close()
    # Mounted host and three independent guest projections over actual common session messages.
    page=browser.new_page(viewport={"width":390,"height":844})
    page.route("**/qwirkle-test-host.html",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><main id="host"></main>'))
    page.goto(base+"/qwirkle-test-host.html")
    await_data=page.evaluate("""async()=>{
      const {default:g}=await import('./games/qwirkle/qwirkle.js'),{makeRng}=await import('./sdk/core/rng.js'),{makeNetHost,makeNetGuest,memoryLinkPair}=await import('./sdk/core/netplay.js');
      const players=[0,1,2,3].map(seat=>({seat,human:seat===0,remote:seat!==0,name:'P'+seat,traits:{skill:5}}));
      let seed=1,s;for(;seed<100;seed++){s=g.newGame({players,rng:makeRng(seed)});if(s.seat!==0)break;}
      const pairs=[1,2,3].map(()=>memoryLinkPair()),host=makeNetHost({guests:pairs.map(([link],i)=>({seat:i+1,link})),players,viewFor:g.viewFor,compat:null}),guests=pairs.map(([,link])=>makeNetGuest({link,compat:null}));
      const ctx={rng:makeRng(seed),delay:()=>10000,avatar:()=>document.createElement('span'),say:()=>null,finish:()=>{}};
      const h=g.mount(document.querySelector('#host'),{...ctx,players,net:host});
      await new Promise(r=>setTimeout(r,50));
      const instances=guests.map((net,i)=>{const root=document.createElement('main');root.id='guest'+(i+1);document.body.append(root);return g.mount(root,{...ctx,players:players.map(p=>({...p,human:p.seat===i+1,remote:p.seat!==i+1})),net})});
      window.netQ={host,guests,h,instances,pairs};
      return {seat:s.seat,move:g.legalMoves(s)[0],rev:host.rev};
    }""")
    seat=await_data["seat"]
    for i in range(1,4):
        expect(page.locator(f"#guest{i} .qw-hand [data-token-id]")).to_have_count(6)
    assert page.evaluate("(seat)=>window.netQ.guests[seat-1].view.hand.length===6",seat)
    page.evaluate("({seat,move})=>window.netQ.guests[seat-1].move(move)",await_data)
    page.wait_for_function("(rev)=>window.netQ.host.rev>rev",arg=await_data["rev"])
    assert page.evaluate("window.netQ.guests.every(g=>g.view.turn===1)")
    page.evaluate("()=>{window.netQ.instances.forEach(x=>x.destroy());window.netQ.h.destroy();window.netQ.host.close()}")
    page.close()
    browser.close()
print("Qwirkle SDK browser smoke: mobile and desktop")
