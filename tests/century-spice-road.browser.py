"""Actual archive-host smoke for the user-supplied offline build."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import re

root = Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--no-sandbox'])
        for width, height, count in [(390, 844, 2), (1280, 800, 5)]:
            page = browser.new_page(viewport={'width': width, 'height': height})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Century card kit:' in m.text else None)
            page.add_init_script('window.AudioContext = undefined; window.webkitAudioContext = undefined;')
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', content_type='text/css'))
            page.goto(f'http://127.0.0.1:{server.server_port}/?fast=1')
            page.click('.gcard[data-id="century-spice-road"]')
            page.wait_for_selector('#setup #btnStart')
            assert '/standalone/' not in page.url
            assert not page.locator('.g-century-spice-road').count()
            page.locator(f'#setup [data-n="{count}"]').click()
            page.locator('#setup [data-d="hard"]').click()
            first = page.locator('#setup [data-standalone-seat="1"]')
            first.select_option(index=0 if first.input_value()!=first.locator('option').first.get_attribute('value') else 1)
            ids = page.locator('#setup [data-standalone-seat]').evaluate_all('(nodes)=>nodes.map(n=>n.value)')
            assert len(ids) == count - 1 and len(set(ids)) == count - 1
            page.click('#btnStart')
            page.wait_for_url('**/standalone/century-spice-road/index.html#*')
            page.wait_for_selector('.g-century-spice-road .csr-z-hand .ba-card')
            assert page.locator('#errBox').is_hidden()
            page.wait_for_function('(n) => document.querySelectorAll(".csr-opp").length === n-1', arg=count)
            assert page.locator('.csr-opp').count() == count - 1
            assert page.locator('.csr-opp [data-char-slot]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.charSlot)') == ids
            assert page.locator('.csr-z-points .ba-card').count() == 5
            assert page.locator('.csr-z-market .ba-card').count() == 6
            assert page.evaluate("document.querySelector('#mountRoot').getBoundingClientRect().width === innerWidth")
            assert page.evaluate("document.querySelector('#mountRoot').getBoundingClientRect().bottom === innerHeight")
            page.wait_for_function("Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)")
            page.locator('.csr-z-hand button.is-selectable[data-card-id$="_p"]').click()
            page.wait_for_selector('.csr-z-played [data-card-id$="_p"]')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            assert not errors, errors
            page.click('#newBtn')
            page.wait_for_selector('#setup #btnStart')
            assert '/standalone/' not in page.url
            assert page.locator('#setup [data-n].on').get_attribute('data-n') == str(count)
            page.close()
        # Real browser / IndexedDB integration. Accelerate only the test's game
        # using the delivered rule engine, then call its normal finish callback.
        page = browser.new_page(viewport={'width':390,'height':844})
        page.add_init_script('window.AudioContext = undefined; window.webkitAudioContext = undefined;')
        source = (root/'standalone/century-spice-road/index.html').read_text()
        needle = '  render();\n  if(guest&&isOver(state)){networkEnded=true;showResultBoard();}\n  scheduleBot();\n\n  return {'
        assert source.count(needle) == 1
        accelerated = source.replace(needle, '''  render();
  for(let i=0;i<2500&&!isOver(state);i++){
    const move=botChoose(state);
    if(!move)throw Error('test game stopped');
    applyMove(state,move);
  }
  if(!isOver(state))throw Error('test game did not finish');
  showResultBoard();
  ctx.finish(result(state));
  return {''')
        page.route('**/standalone/century-spice-road/index.html',lambda r:r.fulfill(status=200,content_type='text/html',body=accelerated))
        page.goto(f'http://127.0.0.1:{server.server_port}/standalone/century-spice-road/index.html')
        page.wait_for_selector('#setup #btnStart')
        assert '/standalone/' not in page.url
        page.locator('#setup [data-n="2"]').click()
        page.locator('#setup [data-d="hard"]').click()
        selected = page.locator('#setup [data-standalone-seat="1"]').input_value()
        page.click('#btnStart')
        page.wait_for_function("document.querySelector('.ba-host-left').textContent.includes('전적 저장') && !document.querySelector('.ba-host-left').textContent.includes('중') && !document.querySelector('.ba-host-left').textContent.includes('실패')")
        saved = page.evaluate('''async () => {
          const {createIdbStorage}=await import('/sdk/core/storage.js');
          const st=createIdbStorage(); const rows=await st.all('records');
          const unlocks=await st.get('settings','unlocked'); await st.close();
          return {records:rows.map(r=>r.value),unlocks};
        }''')
        assert len(saved['records'])==1 and saved['records'][0]['gameId']=='century-spice-road'
        assert saved['unlocks'].get('first-game')
        assert saved['records'][0]['difficulty']=='hard'
        assert selected in [p.get('characterId') for p in saved['records'][0]['players']]
        page.close()
        browser.close()
finally:
    server.shutdown()
print('Century standalone original: 2/5 players, mobile/desktop, embedded art, full viewport, starter move and return passed')
