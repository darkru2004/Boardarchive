"""V4 production quality audit: paired real host launches and measured mutation work.
Geometry differences and contrast warnings are diagnostic, not a blanket visual certificate.
"""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,time,os,statistics
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}/?fast=1'
os.makedirs('/tmp/theme-master-v4',exist_ok=True)
report=[];fail=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=browser.new_page()
        page.goto(base);page.wait_for_selector('#allGrid .gcard')
        ids=page.evaluate("""async()=>[...(await import('/sdk/src/theme-master-bridge.js')).MASTER_TRIAL_GAMES]""")
        # Isolated real DOM adapter test: score-only mutation batches must not rescan.
        perf=page.evaluate("""async()=>{
          const {createThemeAdapter}=await import('/sdk/src/theme-adapter.js');
          const {masterRoleMap}=await import('/sdk/src/theme-master-roles.js');
          const {defaultThemePrefs,setThemePreference}=await import('/sdk/core/theme-engine.js');
          const root=document.createElement('section');root.dataset.baThemeMaster='4';root.dataset.baThemeV2='pilot';document.body.append(root);
          const style=document.createElement('link');style.rel='stylesheet';style.href='/sdk/src/theme-host.css';document.head.append(style);await new Promise((ok,bad)=>{style.onload=ok;style.onerror=bad});
          root.innerHTML='<div class="g-labyrinth"><button class="lb-rotate" style="width:120px;height:44px">rotate</button><span id="metricScore">0</span><div id="metricChild"></div></div>';
          const orig=root.querySelectorAll.bind(root);let scans=0;root.querySelectorAll=(...args)=>{scans++;return orig(...args)};
          const btn=root.querySelector('button'),score=root.querySelector('#metricScore'),child=root.querySelector('#metricChild');
          const adapter=createThemeAdapter({app:__ba,gameId:'labyrinth',prefs:setThemePreference(defaultThemePrefs(),{value:'fantasy'}),root,extraRoles:masterRoleMap('labyrinth'),ownFontFamily:true,builtins:{},fontPrefs:{}});
          const settle=()=>new Promise(r=>setTimeout(r,0));await adapter.ready;await settle();
          const before=scans,start=performance.now();
          for(let i=0;i<100;i++){score.textContent=String(i);await settle()}
          const textScans=scans-before,textMs=performance.now()-start;
          if(textScans!==0)throw Error('text-only scans '+textScans);
          const initial=btn.getBoundingClientRect();if(btn.dataset.teRole!=='button-secondary')throw Error('mapped role absent');btn.disabled=true;
          await new Promise(r=>setTimeout(r,350)); // existing global transitions settle
          if(+getComputedStyle(btn).opacity>=.9)throw Error('mapped disabled state invisible: '+getComputedStyle(btn).opacity);
          btn.disabled=false;btn.setAttribute('aria-pressed','true');await settle();
          if(getComputedStyle(btn).outlineStyle==='none')throw Error('mapped selected state invisible');
          btn.className='plain';await settle();if(btn.hasAttribute('data-te-role'))throw Error('stale mapped paint');
          btn.className='lb-rotate';await settle();if(btn.dataset.teRole!=='button-secondary')throw Error('class promotion lost');
          const after=btn.getBoundingClientRect();if(initial.width!==after.width||initial.height!==after.height)throw Error('hitbox changed');
          child.innerHTML='<button data-ui-role="button-primary">test</button>';await settle();
          if(child.firstChild.dataset.teRole!=='button-primary')throw Error('structural paint lost');
          const stats=adapter.stats();adapter.dispose();const final=adapter.stats();
          if(final.scopes||final.refs||final.images||btn.hasAttribute('data-te-role'))throw Error('paint leak');
          root.remove();style.remove();return {textBatches:100,textScans,textMs:Math.round(textMs),initialScans:before,stats,final};
        }""")
        print('V4_MUTATION_AUDIT '+json.dumps(perf),flush=True);page.close()
        # Pair normal V4 and explicit previous-engine entry, identical viewport.
        # Real random game deals may differ; do not interpret geometry deltas as causality.
        starts={'azul':'.az-setup [data-mode=classic]','labyrinth':'button[data-start=quick]','las-vegas':'.lv-setup > button','suzume-jong':'.sj-panel > button.sj-primary','draftosaurus':'.d-setup > button','cascadia':'.ca-setup-grid > button','cant-stop':'.cs-setup > button.cs-primary','flip7':'.g-flip7 [data-mode=base]','maquis':'button[data-do="start"]','machi-koro-2':'.mk-start > button.mk-primary'}
        for gid in ids:
            pair={}
            for version,query in [('legacy','&themeV4=off'),('v4','')]:
                context=browser.new_context(viewport={'width':412,'height':915},device_scale_factor=2,has_touch=True,is_mobile=True)
                page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                try:
                    page.goto(base+query);page.wait_for_selector('#allGrid .gcard[data-id="'+gid+'"]')
                    page.click('#allGrid .gcard[data-id="'+gid+'"]');page.wait_for_selector('#btnStart')
                    start=time.perf_counter();page.click('#btnStart')
                    page.wait_for_selector('[data-ba-theme-master="4"]' if version=='v4' else 'body.playing',state='attached',timeout=15000)
                    if gid in starts:
                        page.locator(starts[gid]).first.click(timeout=10000)
                    if version=='v4' and gid!='flip7':
                        expect(page.locator('[data-te-role]:visible').first).to_be_visible(timeout=15000)
                    mapped=page.evaluate("""async id=>(await import('/sdk/src/theme-master-roles.js')).masterRoleMap(id).selector""",gid)
                    # Same semantic control selector on both engines; avoid counting newly mapped buttons only on V4.
                    if version=='legacy':
                        expect(page.locator((','.join(s+':visible' for s in mapped.split(','))+',' if mapped else '')+'[data-ui-role]:visible,[data-v3-role]:visible').first).to_be_visible(timeout=15000)
                    entry_ms=round((time.perf_counter()-start)*1000)
                    page.wait_for_timeout(220)
                    stats=page.evaluate("""mapped=>{
                      const root=document.querySelector('[data-ba-theme-master="4"],[data-ba-theme-v2],.game-root')||document.querySelector('body.playing')||document.body;
                      const deep=(node,sel)=>[...node.querySelectorAll(sel),...[...node.querySelectorAll('*')].filter(e=>e.shadowRoot).flatMap(e=>deep(e.shadowRoot,sel))];
                      const rs=deep(root,'[data-te-role],[data-v3-role]'),visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
                      const controls=deep(root,'button[data-te-role^="button-"],button[data-ui-role^="button-"]'+(mapped?','+mapped:'')).filter(visible);
                      const box=e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}};
                      const stat=deep(root,'[data-number-role=score-total],[data-v3-number-role=score-total]');
                      return {roles:rs.length,images:rs.filter(e=>e.dataset.tePaint==='image').length,controls:controls.length,small:controls.filter(e=>e.getBoundingClientRect().height<36||e.getBoundingClientRect().width<36).length,atlasScores:stat.filter(e=>e.dataset.numberMode==='atlas').length,viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],root:box(root),background:getComputedStyle(root).backgroundImage!=='none'};
                    }""",mapped)
                    stats['entryMs']=entry_ms;stats['errors']=errors[:3]
                    assert not errors,(gid,version,errors)
                    assert stats['atlasScores']==0,(gid,version,stats)
                    if version=='v4':assert stats['roles']>0 or gid=='flip7',(gid,stats)
                    page.screenshot(path=f'/tmp/theme-master-v4/audit-{gid}-{version}.png',full_page=True)
                    page.evaluate('__ba.goHome()');page.wait_for_selector('#allGrid')
                    assert page.locator('[data-ba-theme-master="4"],[data-v3-scope],[data-te-role]').count()==0,(gid,version,'scope retained')
                    assert page.evaluate('__ba.artResidency().resident')==0,(gid,version,'art retained')
                    pair[version]=stats
                except Exception as exc:
                    failure={'game':gid,'version':version,'error':str(exc)[:1000],'pageerrors':errors[:3]}
                    fail.append(failure);print('V4_AUDIT_FAILURE '+json.dumps(failure),flush=True)
                    page.screenshot(path=f'/tmp/theme-master-v4/audit-{gid}-{version}-failure.png',full_page=True)
                finally:context.close()
            if len(pair)==2:
                row={'game':gid,**pair};report.append(row);print('V4_GAME_AUDIT '+json.dumps(row),flush=True)
        deltas=[r['v4']['entryMs']-r['legacy']['entryMs'] for r in report]
        summary={'games':len(report),'failures':len(fail),'medianDeltaMs':statistics.median(deltas),'legacyMedianMs':statistics.median(r['legacy']['entryMs'] for r in report),'v4MedianMs':statistics.median(r['v4']['entryMs'] for r in report),'horizontalV4':[r['game'] for r in report if r['v4']['document'][0]>r['v4']['viewport'][0]+1],'horizontalLegacy':[r['game'] for r in report if r['legacy']['document'][0]>r['legacy']['viewport'][0]+1]}
        print('V4_AUDIT_SUMMARY '+json.dumps(summary),flush=True)
        browser.close()
finally:
    srv.shutdown()
    with open('/tmp/theme-master-v4/production-audit.json','w') as f:json.dump({'pairs':report,'failures':fail},f,indent=2)
if fail:raise SystemExit(1)
