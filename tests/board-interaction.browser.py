"""Mount the actual archive modules; no original art, no rule replacement."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, sys, time
root=Path(__file__).resolve().parent.parent
port=8131
base=f"http://127.0.0.1:{port}/"
server=subprocess.Popen([sys.executable,"-m","http.server",str(port),"--bind","127.0.0.1"],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(0.5)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
        for width,height in [(390,844),(1280,800)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(base+"README.md")
            page.evaluate("""async () => {
              document.body.innerHTML='<main id="app"></main>';
              document.body.style.margin='0';
              const {default:g}=await import('/games/ticket-to-ride/ticket-to-ride.js');
              const {makeRng}=await import('/sdk/core/rng.js');
              const players=[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'AI',traits:{skill:3}}];
              const ctx={players,rng:makeRng(123),art:()=>[],delay:()=>10,finish:()=>{},autosave:()=>{},clearAutosave:()=>{}};
              window.mounted=g.mount(document.querySelector('#app'),ctx);
            }""")
            page.locator('#edition').select_option('usa-2004')
            page.locator('#start').click()
            page.locator('#map.bm-main').wait_for()
            page.locator('#keep').click()
            page.locator('#ticketDialog').wait_for(state='hidden')
            page.locator('.ttr-map-tools summary').click()
            page.locator('#plus').click()
            page.wait_for_function("parseInt(document.querySelector('#zoomlabel').textContent)>100")
            page.locator('.bm-mini').wait_for()
            page.locator('#fit').click()
            page.wait_for_function("parseInt(document.querySelector('#zoomlabel').textContent)===100")
            assert page.locator('#bm-direct option').count()>1
            page.locator('#bm-direct').select_option(index=1)
            page.locator('#actionDialog').wait_for()
            page.locator('#actionClose').click()
            page.locator('.ttr-map-tools summary').click()
            page.locator('#bm-filter').select_option('mine')
            assert page.locator('#bm-direct option').count()==1
            page.evaluate("window.mounted.destroy()")
            assert page.locator('.bm-root').count()==0
            page.evaluate("""async () => {
              const {default:g}=await import('/games/the-game/the-game.js');
              const {makeRng}=await import('/sdk/core/rng.js');
              const players=[{seat:0,human:true,name:'나'}],rng=makeRng(123);
              const s=g.newGame({players,rng});
              window.legal=g.legalMoves(s).find(m=>m.kind==='play');
              window.mounted=g.mount(document.querySelector('#app'),{players,rng,resumeState:s,art:()=>[],delay:()=>0,finish:()=>{},autosave:state=>{window.saved=structuredClone(state)},clearAutosave:()=>{}});
            }""")
            page.locator('.tg-common-drag [data-card]').first.wait_for()
            legal=page.evaluate('window.legal')
            src=page.locator('[data-card="%s"]'%legal['n'])
            dst=page.locator('[data-pile="%s"]'%legal['i'])
            before=page.locator('.tg-hand [data-card]').count()
            src.scroll_into_view_if_needed()
            a=src.bounding_box(); b=dst.bounding_box()
            assert a and b
            page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2)
            page.mouse.down()
            page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=12)
            page.wait_for_timeout(80)
            assert page.locator('.tg-drag-hover').count()==1
            page.mouse.up()
            page.wait_for_function('window.saved?.total===1')
            assert page.locator('.tg-hand [data-card]').count()==before-1
            page.evaluate("window.mounted.destroy()")
            assert page.locator('.ba-drag-ghost').count()==0
            # Real guest pointer path with a deterministic in-memory host.
            # A sent move stays pending until the host applies it; rejection changes no cards.
            page.evaluate("""async () => {
              const {default:g}=await import('/games/the-game/the-game.js');
              const {makeRng}=await import('/sdk/core/rng.js');
              const {makeNetHost,makeNetGuest,memoryLinkPair}=await import('/sdk/core/netplay.js');
              const players=[{seat:0,human:true,name:'방장'},{seat:1,human:false,remote:true,name:'손님'}],rng=makeRng(321);
              const s=g.newGame({players,rng});s.turn=1;
              const [a,b]=memoryLinkPair();
              const host=makeNetHost({guests:[{seat:1,link:a}],players,viewFor:g.viewFor});
              const net=makeNetGuest({link:b});
              let count=0,held=null,allow=false;
              host.onMove((seat,m)=>{count++;if(!allow||!g.validNetMove(s,seat,m))return false;held=m;return true;});
              host.publish(s);
              await new Promise(r=>setTimeout(r,0));
              if(net.seat!==1||!net.view)throw Error('guest fixture not ready');
              window.legal=g.legalMoves(net.view).find(m=>m.kind==='play');
              window.fixture={get received(){return count;},get total(){return s.total;},allow(){allow=true;},confirm(){if(!held)throw Error('missing queued move');g.applyMove(s,held,rng);held=null;host.publish(s);},close(){net.close();host.close();}};
              const guestPlayers=players.map(p=>({...p,human:p.seat===1,remote:p.seat===0}));
              window.mounted=g.mount(document.querySelector('#app'),{players:guestPlayers,net,rng,art:()=>[],delay:()=>0,finish:()=>{}});
            }""")
            page.locator('.tg-common-drag [data-card]:not([disabled])').first.wait_for()
            legal=page.evaluate('window.legal')
            before=page.locator('.tg-hand [data-card]').count()
            def guest_drop():
                src=page.locator('[data-card="%s"]'%legal['n'])
                dst=page.locator('[data-pile="%s"]'%legal['i'])
                src.scroll_into_view_if_needed()
                a=src.bounding_box(); b=dst.bounding_box()
                assert a and b
                page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2)
                page.mouse.down()
                page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=12)
                page.wait_for_timeout(80)
                assert page.locator('.tg-drag-hover').count()==1
                page.mouse.up()
            guest_drop()
            page.wait_for_function("window.fixture.received===1 && document.querySelector('.tg-common-drag > [role=status]').textContent.includes('rejected')")
            assert page.locator('.tg-hand [data-card]').count()==before
            assert page.evaluate('window.fixture.total')==0
            page.evaluate("window.fixture.allow()")
            guest_drop()
            page.wait_for_function("window.fixture.received===2 && document.querySelector('.tg-common-drag > [role=status]').textContent==='승인 대기'")
            assert page.locator('.tg-hand [data-card]').count()==before
            page.evaluate("window.fixture.confirm()")
            page.wait_for_function("window.fixture.total===1 && document.querySelector('.tg-common-drag > [role=status]').textContent==='배치 완료'")
            assert page.locator('.tg-hand [data-card]').count()==before-1
            page.evaluate("window.mounted.destroy();window.fixture.close()")
            assert page.locator('.ba-drag-ghost').count()==0
            # Overlapping routes require an explicit choice; stale candidates cannot select.
            page.evaluate("""async()=>{const {mountBoardMap}=await import('/sdk/src/board-space-map.js');
              const app=document.querySelector('#app');app.replaceChildren();app.style.cssText='height:340px;width:100%';
              const route=(id,y)=>({id,kind:'route',label:id,points:[{x:10,y},{x:90,y}],color:'#aa8833',eligible:true});
              const items=[route('route-a',49),route('route-b',51),{...route('blocked',50),disabled:true}];
              window.picked=[];window.allow=true;window.manual=true;
              window.map=mountBoardMap(app,{width:100,height:100,items,autoFocus:false,gestureEnabled:()=>window.manual,onSelect:id=>window.picked.push(id)});
              window.mapItems=items;
            }""")
            page.locator('.bm-main').wait_for()
            page.wait_for_function("window.map.getCamera().viewportWidth>1")
            assert page.evaluate("window.map.chooseCandidates(['route-a','route-b','blocked'],()=>window.allow)")
            assert page.locator('.bm-choices button.bm-choice').count()==3
            assert page.evaluate("window.picked.length")==0
            page.locator('.bm-choices button',has_text='route-b').click()
            assert page.evaluate("window.picked")==['route-b']
            assert page.evaluate("window.map.chooseCandidates(['route-a','route-b'],()=>window.allow)")
            page.evaluate("window.allow=false")
            page.locator('.bm-choices button',has_text='route-a').click()
            assert page.evaluate("window.picked")==['route-b']
            page.evaluate("window.manual=false")
            before_zoom=page.evaluate("window.map.getCamera().zoom")
            page.locator('.bm-main').focus()
            page.keyboard.press('+')
            assert page.evaluate("window.map.getCamera().zoom")==before_zoom
            page.evaluate("window.manual=true")
            page.keyboard.press('+')
            assert page.evaluate("window.map.getCamera().zoom")>before_zoom
            page.evaluate("window.map.destroy()")
            assert not errors,errors
            print('PASS production, guest authority and camera/route pilots',width,height,flush=True)
            page.close()
        browser.close()
finally:
    server.terminate()
