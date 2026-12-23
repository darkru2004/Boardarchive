"""Offline expansion UI smoke test using actual archive host and optional mock art."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import re
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?fast=1'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width,height,art in [(360,740,False),(390,844,True),(1280,800,True)]:
            page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
            if art:
                page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.fillStyle='#b79b65';x.fillRect(0,0,16,16);const u=c.toDataURL();for(const g of ['complete-universal-frame','complete-card-bg'])window.__ba.portraits.set('art:splendor:'+g+':01',u)}""")
            page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat')
            assert page.locator('#splendorSetupMode').is_visible()
            page.click('[data-sp-mode="15"]');page.click('#btnStart')
            page.wait_for_selector('.sx-root')
            assert page.locator('.sx-market .sx-slot').count()==18
            assert page.locator('.sx-decks button').count()==6
            assert page.locator('.sx-objective').count()==3
            assert page.locator('.sx-posts button').count()==5
            if art: assert page.locator('.sx-market .sp-complete-card').count()==18
            else: assert page.locator('.sx-market .sx-fallback').count()==18
            page.locator('.sx-market [data-sx=card]').first.click()
            page.wait_for_selector('.sx-overlay .sx-zoom')
            page.click('.sx-overlay [data-sx=close]')
            page.wait_for_function("document.querySelector('.sx-status b')?.textContent==='행동 선택'")
            page.click('[data-sx=gem][data-color="0"]');page.click('[data-sx=gem][data-color="1"]');page.click('[data-sx=gem][data-color="2"]')
            page.get_by_role('button',name='보석 받기 흰·파·초',exact=True).click()
            page.wait_for_function("document.querySelector('.sx-self .sx-player').textContent.includes('보석') || document.querySelector('.sx-self .sx-player>div:last-child').textContent.includes('1')")
            page.wait_for_function("document.querySelector('.sx-status b')?.textContent==='행동 선택'")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert not errors,errors
            page.close()
        # Noble tiles retain the ornate frame, full portrait, and compact corner/bottom badges.
        for width,height in [(390,844),(1280,800)]:
            page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
            page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#ae7420';x.fillRect(0,0,64,64);const u=c.toDataURL();for(let i=1;i<=10;i++)window.__ba.portraits.set('art:splendor:complete-noble-portrait:'+String(i).padStart(2,'0'),u);window.__ba.portraits.set('art:splendor:complete-objective:01',u);window.__ba.portraits.set('art:splendor:token-y:01',u)}""")
            page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('#btnStart')
            page.wait_for_selector('.sp-noble-portrait')
            assert page.evaluate("""()=>[...document.querySelectorAll('.sp-noble-portrait')].every(n=>{const p=n.querySelector('.sp-v3-noble-portrait'),f=n.querySelector('.sp-v3-objective-frame'),a=p.getBoundingClientRect(),b=n.getBoundingClientRect(),s=n.querySelector('.sp-v3-objective-score').getBoundingClientRect(),c=n.querySelector('.sp-v3-objective-cost').getBoundingClientRect();return !!f&&getComputedStyle(f).backgroundImage!=='none'&&getComputedStyle(p).backgroundSize==='contain'&&Math.abs(b.width-b.height)<=2&&a.width>=b.width*.75&&a.height>=b.height*.7&&s.left>=b.left+b.width*.14&&s.top>=b.top+b.height*.18&&s.right<=b.left+b.width*.32&&s.bottom<=b.top+b.height*.39&&getComputedStyle(n.querySelector('.sp-v3-objective-score')).backgroundColor==='rgb(247, 231, 194)'&&getComputedStyle(n.querySelector('.sp-v3-objective-score')).color==='rgb(53, 35, 23)'&&c.top>b.top+b.height*.65&&c.bottom<=b.bottom&&getComputedStyle(f).zIndex==='2'})""")
            assert page.locator('.sp-bank [data-g="5"].has-art').count()==1
            assert page.get_by_role('button',name='확장 선택',exact=True).count()==0
            page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
            page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#ae7420';x.fillRect(0,0,64,64);const u=c.toDataURL();for(let i=1;i<=10;i++)window.__ba.portraits.set('art:splendor:complete-noble-portrait:'+String(i).padStart(2,'0'),u);window.__ba.portraits.set('art:splendor:complete-objective:01',u);window.__ba.portraits.set('art:splendor:token-y:01',u)}""")
            page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('[data-sp-mode="2"]');page.click('#btnStart')
            page.wait_for_selector('.sx-noble-tile')
            assert page.evaluate("""()=>[...document.querySelectorAll('.sp-noble-portrait')].every(n=>{const p=n.querySelector('.sp-v3-noble-portrait'),f=n.querySelector('.sp-v3-objective-frame'),a=p.getBoundingClientRect(),b=n.getBoundingClientRect(),s=n.querySelector('.sp-v3-objective-score').getBoundingClientRect(),c=n.querySelector('.sp-v3-objective-cost').getBoundingClientRect();return !!f&&getComputedStyle(f).backgroundImage!=='none'&&getComputedStyle(p).backgroundSize==='contain'&&Math.abs(b.width-b.height)<=2&&a.width>=b.width*.75&&a.height>=b.height*.7&&s.left>=b.left+b.width*.14&&s.top>=b.top+b.height*.18&&s.right<=b.left+b.width*.32&&s.bottom<=b.top+b.height*.39&&getComputedStyle(n.querySelector('.sp-v3-objective-score')).backgroundColor==='rgb(247, 231, 194)'&&getComputedStyle(n.querySelector('.sp-v3-objective-score')).color==='rgb(53, 35, 23)'&&c.top>b.top+b.height*.65&&c.bottom<=b.bottom&&getComputedStyle(f).zIndex==='2'})""")
            assert page.locator('.sx-bank [data-color="5"] .sx-gold-token-art').count()==1
            assert page.locator('.sx-self .sx-gold-token-art').count()>=1
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert not errors,errors
            page.close()
        # Exercise the real expansion mount on both ends of the shared transport.
        page=browser.new_page(viewport={'width':1280,'height':800})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        result=page.evaluate("""async()=>{
          const {default:sp}=await import('/games/splendor/splendor.js');
          const {makeRng}=await import('/sdk/core/rng.js');
          const {makeNetHost,makeNetGuest,memoryLinkPair}=await import('/sdk/core/netplay.js');
          const {compatInfo}=await import('/sdk/core/compat.js');
          const players=[{seat:0,human:true,name:'방장'},{seat:1,remote:true,name:'손님'}];
          const [a,b]=memoryLinkPair({async:false});
          const net=makeNetHost({guests:[{seat:1,link:a}],players,viewFor:sp.viewFor});
          const guest=makeNetGuest({link:b});
          const h=document.createElement('div'),g=document.createElement('div');
          document.body.replaceChildren(h,g);
          const ctx={players,net,rng:makeRng(5),compat:compatInfo({id:'splendor',version:'2.0.0',compatVersion:2}),delay:()=>5,finish:()=>{}};
          const inst=sp.mount(h,ctx);
          h.querySelector('[data-mode=all]').click();
          h.querySelector('[data-mode=start]').click();
          if(guest.view?.mask!==15)throw Error('host mode selection missing');
          const gi=sp.mount(g,{...ctx,net:guest,players:[{seat:0,remote:true,name:'방장'},{seat:1,human:true,name:'손님'}]});
          for(const c of [0,1,2])h.querySelector('[data-sx=gem][data-color="'+c+'"]').click();
          h.querySelector('.sx-actions [data-sx=move]').click();
          if(g.querySelector('.sx-status b').textContent!=='행동 선택')throw Error('guest not synchronized');
          g.querySelector('[data-sx=deck][data-deck="0"]').click();
          g.querySelector('.sx-overlay [data-sx=move]').click();
          if(guest.view.players[1].res.length!==1||guest.view.players[1].res[0].id==null)throw Error('guest reservation missing');
          h.querySelector('[data-sx=player][data-seat="1"]').click();
          if(h.querySelectorAll('.sx-overlay .sx-hidden-card').length!==1)throw Error('host exposed private card');
          if(h.querySelector('.sx-overlay .sx-detail-cards:last-of-type [data-id]'))throw Error('private DOM leak');
          gi.destroy();inst.destroy();guest.close();net.close();
          return true;
        }""")
        assert result and not errors,errors
        page.close()
        browser.close()
finally: server.shutdown()
print('Splendor expansion actual host: 3 viewport configurations; art/no-art, full market, zoom, take and AI return passed')
