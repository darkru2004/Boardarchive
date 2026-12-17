"""V4 normal URL in actual Archive host/guest screens; local RTC and optional live Worker.
No protocol fixture edits. Guest themes intentionally differ. Never log room credentials."""
import os, re, sys, time, subprocess, mimetypes, json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect, TimeoutError as PlaywrightTimeout

ROOT=Path(__file__).resolve().parent.parent
LIVE=os.environ.get('THEME_NETWORK_LIVE')=='1'
COHORT=os.environ.get('THEME_NETWORK_COHORT')=='1'
REGISTRY={g['id']:g for g in json.loads((ROOT/'games/index.json').read_text())['games'] if g.get('net',{}).get('guests',0)>=1 and not g.get('retired') and not g.get('test')}
PORT=8158
RELAY=8202
BASE='https://darkru2004.github.io/Boardarchive/' if LIVE else f'http://127.0.0.1:{PORT}/'
srv=relay=None
keys=['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeMasterPrefs','themeMasterV4Prefs']
def prefs(page):
    return page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
def fixture(route):
    path=urlsplit(route.request.url).path.removeprefix('/Boardarchive/')
    src=(ROOT/(path or 'index.html')).resolve()
    if not src.is_relative_to(ROOT) or not src.is_file():
        route.fulfill(status=404,body='');return
    kind='text/javascript' if src.suffix in ('.js','.mjs') else mimetypes.guess_type(str(src))[0] or 'application/octet-stream'
    route.fulfill(status=200,content_type=kind,path=str(src))
def open_page(browser,viewport,query=''):
    c=browser.new_context(viewport=viewport,service_workers='block')
    if LIVE:
        c.route(BASE+'**',fixture)
        c.add_init_script("""(()=>{
          const Native=window.WebSocket;window.__themeWs={sent:0,received:0,views:[],closes:[],errors:[]};
          window.WebSocket=class extends Native{
            constructor(...args){super(...args);
              this.addEventListener('message',e=>{try{const m=JSON.parse(e.data);const w=window.__themeWs;w.received++;
                if(m.type==='error')w.errors.push(String(m.error).slice(0,80));
                const p=m.payload?.payload;if(m.type==='data'&&m.payload?.kind==='view'&&p?.view){const v=p.view;w.views.push({rev:p.rev,step:v.netStep,busy:v.netBusy,between:v.between,over:v.over,lobby:!!v.lobby});if(w.views.length>20)w.views.shift()}
              }catch{}});
              this.addEventListener('close',e=>window.__themeWs.closes.push({code:e.code,reason:e.reason.slice(0,100),clean:e.wasClean}));
            }
            send(data){window.__themeWs.sent++;return super.send(data)}
          };
        })()""")
    else:
        c.add_init_script(f"window.__BA_RELAY='http://127.0.0.1:{RELAY}';")
        c.add_init_script("""(()=>{
          const Native=window.RTCPeerConnection;window.__themeRtc={views:0};
          const observe=ch=>ch.addEventListener('message',e=>{try{const m=JSON.parse(e.data);if(m.kind==='view'&&m.payload?.view&&!m.payload.view.lobby)window.__themeRtc.views++}catch{}});
          window.RTCPeerConnection=class extends Native{
            constructor(...args){super(...args);this.addEventListener('datachannel',e=>observe(e.channel))}
            createDataChannel(...args){const ch=super.createDataChannel(...args);observe(ch);return ch}
          };
        })()""")
    c.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body='',content_type='text/css'))
    c.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
    p=c.new_page();errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    # Real Worker diagnosis must use the production timing, not 5ms bot delays.
    p.goto(BASE+('?' if LIVE else '?fast=1')+query);p.wait_for_selector('#allGrid .gcard')
    return c,p,errors
def setup(host,guest,gid):
    host.locator('#allGrid .gcard[data-id="'+gid+'"]').click()
    host.wait_for_selector('#setup .seat')
    n=max(2,REGISTRY[gid]['players']['min']) if COHORT else 3
    host.locator(f"button[data-n='{n}']").click()
    host.click('#btnHostNet')
    if LIVE:
        host.click('#btnHostOnline')
        host.get_by_role('button',name='최대 2명',exact=True).click()
        host.wait_for_selector('#onlineRoom',timeout=30000)
        code=host.locator('#onlineRoom').inner_text().strip()
        assert re.fullmatch(r'\d{6}',code)
        guest.click('#btnJoin');guest.click('#btnJoinOnline')
        guest.locator('#onlineGame').select_option(gid)
        guest.locator('#onlineCode').fill(code);guest.click('#onlineJoinGo')
        expect(host.locator('#onlineStart')).to_be_enabled(timeout=30000)
        host.click('#onlineStart')
    else:
        host.click('#btnHostLocal')
        if host.locator('#localGuests1').count():host.click('#localGuests1')
        host.wait_for_selector('#netRoom',timeout=30000)
        code=host.locator('#netRoom').inner_text().strip()
        assert re.fullmatch(r'\d{6}',code)
        guest.click('#btnJoin');guest.click('#btnJoinLocal')
        guest.locator('#netRoomInput').fill(code);guest.click('#netJoinGo')
        host.click('#netLocalStart',timeout=30000)
    if COHORT:
        # The actual Archive host chooses any required default-mode screen.
        expect(host.locator('[data-ba-theme-master="4"]').first).to_be_attached(timeout=30000)
        starts={'flip7':'.g-flip7 [data-mode=base]','the-game':'.tg-setup [data-mode=base]','azul':'.az-setup [data-mode=classic]','qwixx':'.qx-mode-grid button','ticket-to-ride':'.g-ticket-to-ride #start','draftosaurus':'.d-setup > button','cascadia':'.ca-setup-grid > button','cant-stop':'.cs-setup > button.cs-primary','labyrinth':'button[data-start=quick]','las-vegas':'.lv-setup > button','suzume-jong':'.sj-panel > button.sj-primary','sprawlopolis':'button[data-a=begin]','machi-koro-2':'.mk-start > button.mk-primary'}
        if gid in starts:host.locator(starts[gid]).first.click(timeout=30000)
        if gid=='flash-point':host.get_by_role('button',name='출동 시작',exact=True).click(timeout=30000)
        return
    if gid=='flip7':
        host.locator('.g-flip7 [data-mode=base]').click(timeout=30000)
    screen='.g-uno .un-hand [data-id]:visible' if gid=='uno' else '.g-flip7 .f7-seat'
    for p in (host,guest):p.wait_for_selector(screen,timeout=30000)
def act_uno(page):
    # View may replace a button while Playwright waits for stability.
    # Only ignore a proven detach; disabled/covered/hung controls remain failures.
    try:return act_uno_once(page)
    except PlaywrightTimeout as exc:
        if 'element was detached from the DOM' in str(exc):return False
        raise
def act_uno_once(page):
    root=page.locator('.g-uno')
    ov=root.locator('.un-ov:not([hidden])')
    if ov.count():
        if ov.locator('[data-a=finish]').count():return False
        for sel in ['[data-m=accept]','[data-color]','[data-a=close]']:
            b=ov.locator(sel)
            if b.count() and b.first.is_visible():b.first.click(timeout=10000);return True
    if not root.locator('.un-handbox.on').count():return False
    u=root.locator('[data-a=uno]:not([disabled])')
    if u.count() and 'on' not in (u.first.get_attribute('class') or ''):u.first.click(timeout=10000)
    for sel in ['.un-hand button.ok','[data-a=pass]:not([disabled])','.un-deck:not([disabled])']:
        b=root.locator(sel)
        if b.count() and b.first.is_visible():b.first.click(timeout=10000);return True
    return False
def flip_settlement(page):
    # Names are perspective-dependent. Compare scores and stable seat IDs.
    # Direct text and total child are distinct; player names may include digits.
    rows=page.locator('.f7-endtable > div').evaluate_all("""rows=>rows.map(row=>({
      delta:[...row.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(''),
      total:row.querySelector('b')?.textContent||''
    }))""")
    values=[]
    for row in rows:
        delta=re.search(r'([+-]?\d+)\s*
    seats=page.locator('.f7-seat').evaluate_all("""a=>a.map(e=>[e.dataset.seat,e.querySelector('.f7-total')?.innerText||''])""")
    totals={int(i):int(re.search(r'-?\d+',txt).group()) for i,txt in seats}
    assert len(values)==len(totals) and sorted(v[1] for v in values)==sorted(totals.values()),('settlement totals not equal to seat totals',values,totals)
    return {'rows':values,'seats':totals}
def act_flip(page):
    # Prefer STAY when legal, to exercise both humans and settle in bounded time.
    b=page.locator('.f7-actionwrap button[data-m="1"]:not([disabled])')
    if b.count() and b.first.is_visible():b.first.click(timeout=3000);return True
    b=page.locator('.f7-actionwrap button[data-m]:not([disabled]),.f7-actionwrap button[data-first]:not([disabled])')
    if b.count() and b.first.is_visible():b.first.click(timeout=3000);return True
    return False
def clean(page):
    try:
        page.evaluate('window.__ba?.activeGameCleanup?.()')
        if page.locator('#onlineSheet').count():
            b=page.locator('#onlineSheet').get_by_role('button',name='취소',exact=True)
            if b.count():b.click(timeout=2000)
    except Exception:pass

try:
    if not LIVE:
        srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        relay=subprocess.Popen(['node',str(ROOT/'tests/fixtures/fake-ntfy.mjs')],env={**os.environ,'PORT':str(RELAY)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        time.sleep(1.2)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
        diagnose=os.environ.get('THEME_FLIP7_DIAG')=='1'
        scenarios=[('flip7','casino','industrial',False),('flip7','casino','industrial',True)] if diagnose else [('uno','retro','classic',True)]
        if COHORT:
            cc,cp,ce=open_page(browser,{'width':390,'height':844'})
            try: assigned=cp.evaluate("async()=>[...(await import('./src/theme-master-bridge.js')).MASTER_NETWORK_DEFAULT]")
            finally:cc.close()
            assert len(assigned)==len(set(assigned)) and all(gid in REGISTRY for gid in assigned),assigned
            scenarios=[(gid,'classic','industrial',True) for gid in assigned]
            print('V4_COHORT_SCOPE',len(assigned),'not assigned',sorted(set(REGISTRY)-set(assigned)),flush=True)
        failures=[]
        for gid,host_theme,guest_theme,v4 in scenarios:
            query='&themeV4=off' if gid=='flip7' and not v4 else ''
            hc,h,he=open_page(browser,{'width':1280,'height':800},query)
            gc,g,ge=open_page(browser,{'width':390,'height':844},query)
            try:
                g.evaluate("""async ([gid,theme])=>{const m=await import('./src/theme-master-bridge.js');await m.saveMasterChoice(__ba,{scope:gid,value:theme});}""",[gid,guest_theme])
                if COHORT:
                    h.evaluate("""async gid=>{const m=await import('./src/theme-master-bridge.js');await m.saveMasterChoice(__ba,{scope:gid,value:'classic'})}""",gid)
                before=[prefs(h),prefs(g)]
                setup(h,g,gid)
                if COHORT:
                    g.wait_for_function("window.__themeWs?.views.some(v=>!v.lobby)" if LIVE else "window.__themeRtc?.views>0",timeout=30000)
                    for page,theme in [(h,host_theme),(g,guest_theme)]:
                        expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first).to_be_attached(timeout=20000)
                        selector='[data-v3-theme="'+theme+'"]' if gid=='flip7' else '[data-te-theme="'+theme+'"]'
                        expect(page.locator(selector+':visible').first).to_be_visible(timeout=20000)
                        assert not page.locator('[data-ba-theme-master="4"][data-ba-theme-id]:not([data-ba-theme-id="'+theme+'"])').count(), 'mixed theme ownership'
                    assert before==[prefs(h),prefs(g)],'settings changed'
                    assert not he and not ge,(he,ge)
                    if LIVE:
                        for page in (h,g):
                            w=page.evaluate('window.__themeWs')
                            assert not w['closes'] and not w['errors'],w
                    print('PASS V4_COHORT',gid,'live Worker' if LIVE else 'local WebRTC',flush=True)
                    continue
                for page,theme in [(h,host_theme),(g,guest_theme)]:
                    if not v4:
                        assert page.locator('[data-ba-theme-master="4"]').count()==0
                        continue
                    expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first).to_be_attached(timeout=15000)
                    if gid=='flip7':
                        score=page.locator('.f7-seat [data-v3-number-role=score-total]')
                        expect(score.first).to_have_attribute('data-number-mode','text')
                        assert score.count()>=3
                        assert page.locator('[data-v3-theme="'+theme+'"]').count()>0
                        assert page.locator('[data-ba-theme-v2]').count()==0
                        assert page.locator('.f7-card[data-v3-owner],.f7-pile[data-v3-owner]').count()==0
                    else:
                        expect(page.locator('.g-uno [data-te-theme="'+theme+'"]').first).to_be_attached()
                        assert page.locator('[data-v3-scope]').count()==0
                moves=[0,0]
                done=False
                for i in range(5000 if gid=='uno' and LIVE else 2000 if gid=='uno' else 1800):
                    if gid=='uno':
                        finished=all(x.locator('.g-uno [data-a=finish]').count() for x in (h,g))
                        if finished:done=True;break
                        act=act_uno
                    else:
                        # The host must not advance a settlement before the guest receives it.
                        if h.locator('.f7-actionwrap .f7-endtable').count():
                            # Compare settlement text keyed by player name, independent of theme rendering.
                            g.wait_for_selector('.f7-actionwrap .f7-endtable',timeout=60000)
                            a=flip_settlement(h);b=flip_settlement(g)
                            assert a==b,('settlement totals differ',a,b)
                            if all(moves):done=True;break
                            # A forced or bot-only round may end without both humans acting.
                            next_button=h.locator('.f7-actionwrap button[data-m]:not([disabled])')
                            assert next_button.count(),'match ended without both human actions'
                            next_button.first.click()
                            g.wait_for_selector('.f7-actionwrap .f7-endtable',state='detached',timeout=30000)
                            continue
                        act=act_flip
                    for j,page in enumerate((h,g)):
                        if act(page):moves[j]+=1
                    h.wait_for_timeout(30 if gid=='uno' else 90)
                assert done and all(moves),(gid,'both sides must act and reach settlement',moves)
                if gid=='flip7':
                    a=flip_settlement(h);b=flip_settlement(g)
                    assert a['rows'] and a==b,('settlement totals differ',a,b)
                    if LIVE:
                        for page in (h,g):
                            transport=page.evaluate('window.__themeWs')
                            assert not transport['closes'] and not transport['errors'],transport
                        assert any(v.get('between') and not v.get('busy') for v in g.evaluate('window.__themeWs.views')),'settled authoritative view absent'
                else:
                    assert g.locator('.g-uno .un-opp [data-id]').count()==0
                    if LIVE:
                        for page in (h,g):
                            transport=page.evaluate('window.__themeWs')
                            assert not transport['closes'] and not transport['errors'],transport
                assert before==[prefs(h),prefs(g)],'settings changed during play'
                assert not he and not ge,'page errors'
                print('PASS connected',gid,'V4' if v4 else 'legacy','live Worker' if LIVE else 'local WebRTC','moves',moves,flush=True)
                if diagnose and LIVE:print('FLIP7_TRANSPORT_OK',str([h.evaluate('window.__themeWs||null'),g.evaluate('window.__themeWs||null')]),flush=True)
            except Exception as exc:
                if COHORT:
                    failure={'game':gid,'error':str(exc)[:500],'pageErrors':[he,ge]}
                    failures.append(failure);print('V4_COHORT_FAIL',str(failure),flush=True)
                    continue
                if not diagnose:raise
                state=lambda page:page.evaluate("""()=>({action:document.querySelector('.f7-actionwrap')?.innerText,round:document.querySelector('.f7-round')?.innerText,remaining:document.querySelector('.f7-remain')?.innerText,totals:[...document.querySelectorAll('.f7-total')].map(e=>e.innerText),decision:document.querySelector('.f7-decision')?.innerText})""")
                failure={'v4':v4,'error':str(exc)[:500],'host':state(h),'guest':state(g),'pageErrors':[he,ge],'transport':[h.evaluate('window.__themeWs||null'),g.evaluate('window.__themeWs||null')]}
                failures.append(failure);print('FLIP7_DIAG_FAIL',str(failure),flush=True)
            finally:
                clean(h);clean(g);hc.close();gc.close()
        browser.close()
        if failures:raise AssertionError('Theme network failures: '+str(len(failures)))
finally:
    if relay:relay.terminate();relay.wait(timeout=10)
    if srv:srv.terminate();srv.wait(timeout=10)
,row['delta'])
        total=re.fullmatch(r'\s*(-?\d+)\s*점\s*',row['total'])
        assert delta and total,('invalid settlement markup',row)
        values.append((int(delta.group(1)),int(total.group(1))))
    assert len(values)>0,'settlement rows absent'
    values.sort()
    seats=page.locator('.f7-seat').evaluate_all("""a=>a.map(e=>[e.dataset.seat,e.querySelector('.f7-total')?.innerText||''])""")
    totals={int(i):int(re.search(r'-?\d+',txt).group()) for i,txt in seats}
    return {'rows':values,'seats':totals}
def act_flip(page):
    # Prefer STAY when legal, to exercise both humans and settle in bounded time.
    b=page.locator('.f7-actionwrap button[data-m="1"]:not([disabled])')
    if b.count() and b.first.is_visible():b.first.click(timeout=3000);return True
    b=page.locator('.f7-actionwrap button[data-m]:not([disabled]),.f7-actionwrap button[data-first]:not([disabled])')
    if b.count() and b.first.is_visible():b.first.click(timeout=3000);return True
    return False
def clean(page):
    try:
        page.evaluate('window.__ba?.activeGameCleanup?.()')
        if page.locator('#onlineSheet').count():
            b=page.locator('#onlineSheet').get_by_role('button',name='취소',exact=True)
            if b.count():b.click(timeout=2000)
    except Exception:pass

try:
    if not LIVE:
        srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        relay=subprocess.Popen(['node',str(ROOT/'tests/fixtures/fake-ntfy.mjs')],env={**os.environ,'PORT':str(RELAY)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        time.sleep(1.2)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
        diagnose=os.environ.get('THEME_FLIP7_DIAG')=='1'
        scenarios=[('flip7','casino','industrial',False),('flip7','casino','industrial',True)] if diagnose else [('uno','retro','classic',True)]
        if COHORT:
            cc,cp,ce=open_page(browser,{'width':390,'height':844'})
            try: assigned=cp.evaluate("async()=>[...(await import('./src/theme-master-bridge.js')).MASTER_NETWORK_DEFAULT]")
            finally:cc.close()
            assert len(assigned)==len(set(assigned)) and all(gid in REGISTRY for gid in assigned),assigned
            scenarios=[(gid,'classic','industrial',True) for gid in assigned]
            print('V4_COHORT_SCOPE',len(assigned),'not assigned',sorted(set(REGISTRY)-set(assigned)),flush=True)
        failures=[]
        for gid,host_theme,guest_theme,v4 in scenarios:
            query='&themeV4=off' if gid=='flip7' and not v4 else ''
            hc,h,he=open_page(browser,{'width':1280,'height':800},query)
            gc,g,ge=open_page(browser,{'width':390,'height':844},query)
            try:
                g.evaluate("""async ([gid,theme])=>{const m=await import('./src/theme-master-bridge.js');await m.saveMasterChoice(__ba,{scope:gid,value:theme});}""",[gid,guest_theme])
                if COHORT:
                    h.evaluate("""async gid=>{const m=await import('./src/theme-master-bridge.js');await m.saveMasterChoice(__ba,{scope:gid,value:'classic'})}""",gid)
                before=[prefs(h),prefs(g)]
                setup(h,g,gid)
                if COHORT:
                    g.wait_for_function("window.__themeWs?.views.some(v=>!v.lobby)" if LIVE else "window.__themeRtc?.views>0",timeout=30000)
                    for page,theme in [(h,host_theme),(g,guest_theme)]:
                        expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first).to_be_attached(timeout=20000)
                        selector='[data-v3-theme="'+theme+'"]' if gid=='flip7' else '[data-te-theme="'+theme+'"]'
                        expect(page.locator(selector+':visible').first).to_be_visible(timeout=20000)
                        assert not page.locator('[data-ba-theme-master="4"][data-ba-theme-id]:not([data-ba-theme-id="'+theme+'"])').count(), 'mixed theme ownership'
                    assert before==[prefs(h),prefs(g)],'settings changed'
                    assert not he and not ge,(he,ge)
                    if LIVE:
                        for page in (h,g):
                            w=page.evaluate('window.__themeWs')
                            assert not w['closes'] and not w['errors'],w
                    print('PASS V4_COHORT',gid,'live Worker' if LIVE else 'local WebRTC',flush=True)
                    continue
                for page,theme in [(h,host_theme),(g,guest_theme)]:
                    if not v4:
                        assert page.locator('[data-ba-theme-master="4"]').count()==0
                        continue
                    expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first).to_be_attached(timeout=15000)
                    if gid=='flip7':
                        score=page.locator('.f7-seat [data-v3-number-role=score-total]')
                        expect(score.first).to_have_attribute('data-number-mode','text')
                        assert score.count()>=3
                        assert page.locator('[data-v3-theme="'+theme+'"]').count()>0
                        assert page.locator('[data-ba-theme-v2]').count()==0
                        assert page.locator('.f7-card[data-v3-owner],.f7-pile[data-v3-owner]').count()==0
                    else:
                        expect(page.locator('.g-uno [data-te-theme="'+theme+'"]').first).to_be_attached()
                        assert page.locator('[data-v3-scope]').count()==0
                moves=[0,0]
                done=False
                for i in range(5000 if gid=='uno' and LIVE else 2000 if gid=='uno' else 1800):
                    if gid=='uno':
                        finished=all(x.locator('.g-uno [data-a=finish]').count() for x in (h,g))
                        if finished:done=True;break
                        act=act_uno
                    else:
                        # The host must not advance a settlement before the guest receives it.
                        if h.locator('.f7-actionwrap .f7-endtable').count():
                            # Compare settlement text keyed by player name, independent of theme rendering.
                            g.wait_for_selector('.f7-actionwrap .f7-endtable',timeout=60000)
                            a=flip_settlement(h);b=flip_settlement(g)
                            assert a==b,('settlement totals differ',a,b)
                            if all(moves):done=True;break
                            # A forced or bot-only round may end without both humans acting.
                            next_button=h.locator('.f7-actionwrap button[data-m]:not([disabled])')
                            assert next_button.count(),'match ended without both human actions'
                            next_button.first.click()
                            g.wait_for_selector('.f7-actionwrap .f7-endtable',state='detached',timeout=30000)
                            continue
                        act=act_flip
                    for j,page in enumerate((h,g)):
                        if act(page):moves[j]+=1
                    h.wait_for_timeout(30 if gid=='uno' else 90)
                assert done and all(moves),(gid,'both sides must act and reach settlement',moves)
                if gid=='flip7':
                    a=flip_settlement(h);b=flip_settlement(g)
                    assert a['rows'] and a==b,('settlement totals differ',a,b)
                    if LIVE:
                        for page in (h,g):
                            transport=page.evaluate('window.__themeWs')
                            assert not transport['closes'] and not transport['errors'],transport
                        assert any(v.get('between') and not v.get('busy') for v in g.evaluate('window.__themeWs.views')),'settled authoritative view absent'
                else:
                    assert g.locator('.g-uno .un-opp [data-id]').count()==0
                    if LIVE:
                        for page in (h,g):
                            transport=page.evaluate('window.__themeWs')
                            assert not transport['closes'] and not transport['errors'],transport
                assert before==[prefs(h),prefs(g)],'settings changed during play'
                assert not he and not ge,'page errors'
                print('PASS connected',gid,'V4' if v4 else 'legacy','live Worker' if LIVE else 'local WebRTC','moves',moves,flush=True)
                if diagnose and LIVE:print('FLIP7_TRANSPORT_OK',str([h.evaluate('window.__themeWs||null'),g.evaluate('window.__themeWs||null')]),flush=True)
            except Exception as exc:
                if COHORT:
                    failure={'game':gid,'error':str(exc)[:500],'pageErrors':[he,ge]}
                    failures.append(failure);print('V4_COHORT_FAIL',str(failure),flush=True)
                    continue
                if not diagnose:raise
                state=lambda page:page.evaluate("""()=>({action:document.querySelector('.f7-actionwrap')?.innerText,round:document.querySelector('.f7-round')?.innerText,remaining:document.querySelector('.f7-remain')?.innerText,totals:[...document.querySelectorAll('.f7-total')].map(e=>e.innerText),decision:document.querySelector('.f7-decision')?.innerText})""")
                failure={'v4':v4,'error':str(exc)[:500],'host':state(h),'guest':state(g),'pageErrors':[he,ge],'transport':[h.evaluate('window.__themeWs||null'),g.evaluate('window.__themeWs||null')]}
                failures.append(failure);print('FLIP7_DIAG_FAIL',str(failure),flush=True)
            finally:
                clean(h);clean(g);hc.close();gc.close()
        browser.close()
        if failures:raise AssertionError('Theme network failures: '+str(len(failures)))
finally:
    if relay:relay.terminate();relay.wait(timeout=10)
    if srv:srv.terminate();srv.wait(timeout=10)
