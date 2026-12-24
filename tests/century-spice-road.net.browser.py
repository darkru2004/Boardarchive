"""Archive lobby -> independent HTML -> real WebRTC moves -> result and records.
Only the test's starting resources and victory target are accelerated.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright, expect
import os, re, socket, subprocess, time, mimetypes
from urllib.parse import urlsplit
LIVE=os.environ.get("BA_CENTURY_LIVE")=="1"

root = Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0)); relay_port=sock.getsockname()[1]
relay=subprocess.Popen(['node',str(root/'tests/fixtures/fake-ntfy.mjs')],
    env={**os.environ,'PORT':str(relay_port)},stdout=subprocess.DEVNULL)
base='https://darkru2004.github.io/Boardarchive/' if LIVE else f'http://127.0.0.1:{server.server_port}/'
source=(root/'standalone/century-spice-road/index.html').read_text()
assert source.count('if (i === 0) sp.y = 3;')==1
source=source.replace('if (i === 0) sp.y = 3;','if (i === 0) Object.assign(sp,pointMarket[0].cost);').replace('targetCards: options.targetCards || targetPointCards(count),','targetCards: 1,')
try:
    time.sleep(1)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
        for humans in ([2] if LIVE else [2,4]):
            pages=[]; errors=[]
            for i in range(humans):
                ctx=browser.new_context(viewport={'width':390 if i else 1280,'height':844},service_workers='block')
                ctx.add_init_script(f"window.__BA_RELAY='http://127.0.0.1:{relay_port}';window.AudioContext=undefined;window.webkitAudioContext=undefined;")
                ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
                if LIVE:
                    def fixture(route):
                        path=urlsplit(route.request.url).path.removeprefix('/Boardarchive/')
                        src=(root/(path or 'index.html')).resolve()
                        if not src.is_relative_to(root) or not src.is_file():return route.fulfill(status=404,body='')
                        if path=='standalone/century-spice-road/index.html':return route.fulfill(status=200,content_type='text/html',body=source)
                        return route.fulfill(status=200,content_type='text/javascript' if src.suffix in ('.js','.mjs') else mimetypes.guess_type(str(src))[0] or 'application/octet-stream',path=str(src))
                    ctx.route(base+'**',fixture)
                else:ctx.route('**/standalone/century-spice-road/index.html',lambda r:r.fulfill(status=200,content_type='text/html',body=source))
                pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
                pg.goto(base+"?fast=1");pg.wait_for_selector('#allGrid');pages.append(pg)
            host=pages[0]
            host.click('#allGrid [data-id=century-spice-road]')
            host.click(f'#setup [data-n="{humans}"]')
            host.click('#btnHostNet')
            if LIVE:
                host.click('#btnHostOnline')
                host.get_by_role('button',name='최대 2명',exact=True).click()
                host.wait_for_selector('#onlineRoom',timeout=30000)
                code=host.inner_text('#onlineRoom').strip()
                guest=pages[1];guest.click('#btnJoin');guest.click('#btnJoinOnline')
                guest.select_option('#onlineGame','century-spice-road')
                guest.fill('#onlineCode',code);guest.click('#onlineJoinGo')
                host.click('#onlineStart',timeout=45000)
            else:
                host.click('#btnHostLocal')
                if host.locator(f'#localGuests{humans-1}').count():host.click(f'#localGuests{humans-1}')
                host.wait_for_selector('#netRoom',timeout=30000)
                code=host.inner_text('#netRoom').strip()
                assert re.fullmatch(r'\d{6}',code),code
                for slot,pg in enumerate(pages[1:],1):
                    pg.click('#btnJoin');pg.click('#btnJoinLocal');pg.fill('#netRoomInput',code)
                    pg.select_option('#netJoinSlot',str(slot));pg.click('#netJoinGo')
                host.click('#netLocalStart',timeout=45000)
            frames=[pg.frame_locator('#standaloneNetworkFrame') for pg in pages]
            roots=[f.locator('.g-century-spice-road') for f in frames]
            for f,r in zip(frames,roots):
                expect(r).to_be_visible(timeout=30000)
                expect(f.locator('.csr-z-hand .ba-card')).to_have_count(2)
                expect(f.locator('.csr-opp')).to_have_count(humans-1)
                expect(f.locator('#errBox')).not_to_be_visible()
            by_seat={int(r.get_attribute('data-local-seat')):f for r,f in zip(roots,frames)}
            assert set(by_seat)==set(range(humans))
            first=by_seat[0]
            first.locator('.csr-z-points .ba-card').first.click()
            first.locator('.csr-zoom-btn.gold',has_text='획득하기').click()
            for seat in range(1,humans):
                for r in roots:expect(r).to_have_attribute('data-turn',str(seat),timeout=20000)
                by_seat[seat].locator('.csr-z-hand button.is-selectable[data-card-id$="_p"]').click()
            for f in frames:expect(f.locator('.csr-res-bg')).to_be_visible(timeout=20000)
            expect(frames[0].locator('.ba-host-left')).to_have_text(re.compile(r'전적 저장 (완료|· 업적)'),timeout=20000)
            records=host.evaluate("async()=> (await __ba.storage.all('records')).map(r=>r.value)")
            assert len(records)==1 and records[0]['gameId']=='century-spice-road' and records[0]['net']
            assert sum(bool(x.get('remote')) for x in records[0]['players'])==humans-1
            for pg in pages[1:]:assert pg.evaluate("async()=> (await __ba.storage.all('records')).length")==0
            assert not errors,errors
            for pg in pages:pg.context.close()
            print(f'{humans} humans: room, every seat move, results and single host record passed',flush=True)
        browser.close()
finally:
    relay.terminate();server.shutdown()
