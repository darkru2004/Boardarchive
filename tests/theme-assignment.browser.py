"""Real app AUTO assignment opt-in and OFF, existing explicit UI choices preserved."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import re,os
os.makedirs('/tmp/theme-lab-shots',exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1&themeV4=off'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=b.new_page(viewport={'width':390,'height':844})
        page.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url);page.wait_for_selector('.gcard[data-id=nothanks]')
        def settings():
            page.click('#nav a[data-tab=settings]');page.click('[data-st=advanced]');page.wait_for_selector('#themeV2PilotCard');page.locator('#themeV2Compatibility').evaluate('e=>e.open=true')
        def home():
            page.click('#nav a[data-tab=home]');page.wait_for_selector('.gcard[data-id=nothanks]')
        def launch(id,selector):
            page.click(f'.gcard[data-id={id}]');page.wait_for_selector('#btnStart');page.click('#btnStart');page.wait_for_selector(selector)
        def leave():
            if page.locator('.gmenu .gm').count():
                page.click('.gmenu .gm');page.click('.gmenu .gp button:last-child');page.click('.gmenu .gp button:last-child')
            else:
                page.click('.gamebar .row button:last-child');page.click('.gamebar .row button:last-child')
            page.wait_for_selector('.gcard[data-id=nothanks]')
        settings()
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('자동 배정 시험 ON')
        registry=page.evaluate('(__ba.allGames||__ba.games).map(g=>({id:g.id,retired:!!g.retired,test:!!g.test}))')
        # Count actual registered recommendations separately from eligible renderers.
        spec=page.evaluate("""async()=>{const s=await import('/sdk/core/theme-spec.js'),a=await import('/sdk/core/theme-assignment.js');return {recommended:s.RECOMMENDED,excluded:s.AUTO_EXCLUDED,hold:a.AUTO_RENDER_HOLD}}""")
        recommended=[g for g in registry if g['id'] in spec['recommended']]
        eligible=[g for g in recommended if not g['retired'] and not g['test'] and g['id'] not in spec['excluded'] and g['id'] not in spec['hold']]
        expect(page.locator('#themeV2Assignment summary')).to_contain_text(f'{len(recommended)}/{len(registry)}종 추천')
        expect(page.locator('#themeV2Assignment summary')).to_contain_text(f'{len(eligible)}종 시험 가능')
        for g in recommended:
            expect(page.locator('[data-theme-assignment="'+g['id']+'"]')).to_contain_text(spec['recommended'][g['id']].upper())
        assert page.locator('[data-theme-assignment]').count()==len(registry)
        assert page.locator('#settings-pane-deco #presentationCard #designNumberMode').count()==1
        assert page.locator('#legacyUiCompatibility').evaluate('e=>!e.open')
        before=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        page.click('[data-st=deco]');page.click('#numberAtlasCheck summary')
        # Real browser PNG decoding for all ten packs; does not write storage.
        page.evaluate("""() => {const c=document.createElement('canvas');c.width=800;c.height=960;const x=c.getContext('2d');x.font='bold 150px sans-serif';x.fillStyle='#ffd88a';'0123456789+−×÷=%:/.,'.split('').forEach((v,i)=>x.fillText(v,(i%5)*160+15,Math.floor(i/5)*240+180));const u=c.toDataURL('image/png');for(const t of ['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage'])__ba.portraits.set('number:'+t+':atlas',{dataUrl:u});}""")
        page.click('#checkNumberAtlases')
        expect(page.locator('[data-number-atlas-status=ready]')).to_have_count(10)
        page.evaluate("""() => {__ba.portraits.delete('number:classic:atlas');__ba.portraits.set('number:casino:atlas','data:image/png;base64,AAAA')}""")
        page.click('#checkNumberAtlases')
        expect(page.locator('[data-number-atlas-status=ready]')).to_have_count(8)
        expect(page.locator('[data-number-atlas-status=missing]')).to_have_count(1)
        expect(page.locator('[data-number-atlas-status=invalid]')).to_have_count(1)
        page.evaluate("""() => {for(const k of [...__ba.portraits.keys()])if(k.startsWith('number:'))__ba.portraits.delete(k)}""")
        page.click('[data-st=advanced]');page.click('#themeV2AutoEnable')
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('자동 배정 시험 ON')
        # Seed actual valid legacy CLASSIC and global user-slot PNGs in memory.
        page.evaluate("""() => {const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#447799';x.fillRect(0,0,32,32);const r={dataUrl:c.toDataURL(),slices:[20,20,20,20],d:6};window.__ba.skinRecs.set('skin:theme-classic:button-primary',r);window.__ba.skinRecs.set('skin:all:panel-player',r)}""")
        home();launch('nothanks','.g-nt2')
        page.wait_for_selector('[data-ba-theme-v2=auto][data-ba-theme-id=casino] [data-te-theme=casino]')
        # Actual game must have V2 UI roles even with existing CLASSIC and global artwork.
        assert page.locator('[data-te-theme=casino][data-te-role^=button-]').count()>0
        assert page.locator('[data-ba-theme-v2=auto]').first.get_attribute('data-ui-assets')==''
        # Add controlled role samples into the same live host to verify paint ownership.
        page.evaluate("""() => {const root=document.querySelector('[data-ba-theme-id=casino]');const s=document.createElement('div');s.id='v2-paint-probe';s.style.cssText='position:absolute;left:-10000px';for(const id of ['button-primary','panel-player','panel-standard','decor-divider','decor-bar','decor-badge','avatar-frame','counter-score','bubble-speech']){const el=document.createElement('div');el.dataset.uiRole=id;el.textContent=id;s.append(el)}root.append(s)}""")
        page.wait_for_selector('#v2-paint-probe [data-te-role=panel-player][data-te-paint=image]',state='attached')
        assert page.locator('#v2-paint-probe [data-te-role=button-primary]').evaluate("e=>getComputedStyle(e).borderImageSource")=='none'
        assert page.locator('#v2-paint-probe [data-te-role=button-primary]').evaluate("e=>getComputedStyle(e).borderTopWidth")=='1px'
        assert page.locator('#v2-paint-probe [data-te-role=button-primary]').evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(230, 199, 125)'
        assert page.locator('#v2-paint-probe [data-te-role=panel-player]').get_attribute('data-te-source')=='user-global'
        assert page.locator('#v2-paint-probe [data-te-role=panel-player]').evaluate("e=>getComputedStyle(e).borderImageSource")!='none'
        assert page.locator('#v2-paint-probe [data-te-role=panel-standard]').evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(29, 69, 52)'
        assert page.locator('#v2-paint-probe [data-te-role=decor-bar]').evaluate("e=>getComputedStyle(e,'::after').content")=='none'
        assert page.locator('#v2-paint-probe [data-te-role=decor-badge]').evaluate("e=>getComputedStyle(e).backgroundImage")=='none'
        page.screenshot(path='/tmp/theme-lab-shots/auto-casino-user-skins.png',full_page=True)
        leave()
        # Explicit existing UI choice takes precedence over AUTO and restores its artwork.
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{nothanks:'classic'}}")
        launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        tokens=page.locator('[data-ui-theme]').first.get_attribute('data-ui-assets').split()
        assert 'button-primary' in tokens and 'panel-player' in tokens,tokens
        leave()
        page.evaluate("window.__ba.skinRecs.delete('skin:theme-classic:button-primary');window.__ba.skinRecs.delete('skin:all:panel-player')")
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{nothanks:'off'}}")
        launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        leave()
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{}}")
        settings();page.click('#themeV2PilotOff')
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('시험 OFF')
        after=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        assert before==after,(before,after)
        home();launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        assert not errors,errors
        print('AUTO assignment: actual No Thanks CASINO, user theme/OFF priority, master OFF and unchanged persistent settings passed')
        b.close()
finally:
    srv.shutdown()
