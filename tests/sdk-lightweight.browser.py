from pathlib import Path
import subprocess,sys,time,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8189
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':390,'height':844})
  page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
  page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""(() => {
    window.__light={portraitReads:0,keyReads:0,artReads:[]};
    const orig=IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll=function(...args){if(this.name==='portraits')window.__light.portraitReads++;return orig.apply(this,args)};
    const keyOrig=IDBObjectStore.prototype.getAllKeys;
    IDBObjectStore.prototype.getAllKeys=function(...args){if(this.name==='portraits')window.__light.keyReads++;return keyOrig.apply(this,args)};
    const getOrig=IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get=function(key){if(this.name==='portraits'&&typeof key==='string'&&key.startsWith('art:'))window.__light.artReads.push(key);return getOrig.call(this,key)};
  })()""")
  page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
  page.wait_for_selector('#allGrid .gcard')
  assert page.evaluate('window.__light.portraitReads')==0
  assert page.evaluate('window.__light.keyReads')==1
  assert page.evaluate("""!performance.getEntriesByType('resource').some(x=>x.name.includes('/src/ui-lab.js'))""")
  report=page.evaluate("""async()=>{
    const app=window.__ba,canvas=document.createElement('canvas');canvas.width=48;canvas.height=38;
    canvas.getContext('2d').fillRect(0,0,48,38);const dataUrl=canvas.toDataURL('image/png');
    await app.storage.put('portraits','game:uno',{dataUrl});
    await app.storage.put('portraits','art:uno:fixture:01',{dataUrl});
    await app.storage.put('portraits','art:splendor:fixture:01',{dataUrl});
    await app.storage.put('portraits','skin:all:screen',{dataUrl,trimmed:true,d:22,slice:18});
    const original=app.storage.get;let pending=0,peak=0;
    app.storage.get=async function(s,k){if(s!=='campaigns')return original(s,k);pending++;peak=Math.max(peak,pending);try{return await original(s,k)}finally{pending--}};
    await app.loadPortraits();const start=performance.now();await app.render();
    return {reads:window.__light.portraitReads,keyReads:window.__light.keyReads,peak,ms:performance.now()-start,skin:app.skinRecs.has('skin:all:screen'),art:app.portraits.has('art:uno:fixture:01'),stats:app.artResidency(),artReads:window.__light.artReads};
  }""")
  assert report['reads']==0 and report['keyReads']==2 and report['peak']>1 and report['skin'] and report['art'],report
  assert report['stats']=={'installed':2,'resident':0,'encodedChars':0} and not report['artReads'],report
  img=page.locator('#allGrid [data-id="uno"] img.archive-cover-image')
  assert img.count()==1 and img.get_attribute('loading')=='lazy' and img.get_attribute('decoding')=='async'
  img.scroll_into_view_if_needed();page.wait_for_function("""()=>{const i=document.querySelector('#allGrid [data-id="uno"] img');return i?.complete&&i.naturalWidth>0}""")
  page.locator('[data-layout="list"]').click()
  assert page.locator('#allGrid [data-id="uno"] img').count()==1
  page.evaluate("location.hash='#/settings'");page.wait_for_selector('#appBuild')
  page.evaluate("location.hash='#/'");page.wait_for_selector('#allGrid')
  assert page.locator('#allGrid [data-id="uno"] img').count()==1
  # Real host path: only the selected game art is read, and home drops it again.
  page.locator('#allGrid [data-id="uno"]').click()
  page.wait_for_selector('#setup .seat')
  page.locator('#btnStart').click()
  page.wait_for_selector('.g-uno')
  assert page.evaluate('__ba.artResidency().resident')==1
  assert page.evaluate('window.__light.artReads')==['art:uno:fixture:01']
  page.evaluate('__ba.goHome()');page.wait_for_selector('#allGrid')
  assert page.evaluate('__ba.artResidency().resident')==0
  # Repeated real mount/exit, including skin import decode ownership.
  for _ in range(5):
   page.locator('#allGrid [data-id="uno"]').click()
   page.wait_for_selector('#setup .seat')
   page.locator('#btnStart').click()
   page.wait_for_selector('.g-uno')
   page.evaluate('__ba.goHome()')
   page.wait_for_selector('#allGrid')
   assert page.evaluate("!__ba.activeGameCleanup && __ba.artResidency().resident===0")
   assert page.locator('.gmenu,.fx-canvas').count()==0
  skin=page.evaluate("""async()=>{
    const {fileToSkin}=await import('/src/skin.js');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    canvas.getContext('2d').fillRect(0,0,16,16);
    const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
    const close=ImageBitmap.prototype.close;let count=0;
    ImageBitmap.prototype.close=function(){count++;return close.call(this)};
    try{const result=await fileToSkin(blob);return {count,png:result.startsWith('data:image/png')}}
    finally{ImageBitmap.prototype.close=close}
  }""")
  assert skin=={'count':1,'png':True},skin
  # Settings and backups must still expose cold installed slots.
  result=page.evaluate("""async()=>{const a=__ba,{exportBackup}=await import('/core/backup.js');const b=await exportBackup(a.storage);return {uno:typeof b.data.portraits['art:uno:fixture:01'].dataUrl==='string',other:typeof b.data.portraits['art:splendor:fixture:01'].dataUrl==='string'}}""")
  assert result=={'uno':True,'other':True},result
  # Actual catalog UI with 100 in-memory entries; never register fake games on disk.
  catalog=page.evaluate("""async()=>{
    const a=__ba,base=a.games.slice(),sample=base.find(g=>g.id==='uno');
    a.games=base.filter(g=>g.variantOf!=='uno').slice(0,100);
    for(let i=a.games.length;i<100;i++)a.games.push({...sample,id:'perf-fixture-'+i,name:'Performance Fixture '+i});
    const start=performance.now();await a.render();
    return {count:a.games.length,renderMs:performance.now()-start};
  }""")
  assert catalog['count']==100,catalog
  assert page.locator('#allGrid [data-id]').count()==100
  page.locator('#archiveSearch').fill('Performance Fixture')
  assert 0<page.locator('#allGrid [data-id]').count()<100
  page.locator('#archiveReset').click()
  assert page.locator('#allGrid [data-id]').count()==100
  for mode in ['gallery','list']:
   page.locator('[data-layout="'+mode+'"]').click()
   assert page.locator('#allGrid [data-id]').count()==100
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert page.evaluate('__ba.artResidency().resident')==0
  print('LIGHTWEIGHT_CATALOG_100 '+json.dumps(catalog))
  # Stress the key-only index with 2,000 slots across 100 synthetic games.
  stress=page.evaluate("""async()=>{
    const a=__ba,{releaseGameArt}=await import('/core/art-residency.js');
    const dataUrl=(await a.storage.get('portraits','art:uno:fixture:01')).dataUrl;
    const ids=Array.from({length:100},(_,i)=>'stress-'+i);
    await Promise.all(ids.flatMap(id=>Array.from({length:20},(_,j)=>a.storage.put('portraits','art:'+id+':cards:'+String(j+1).padStart(2,'0'),{dataUrl}))));
    const countBefore=__light.artReads.length;await a.loadPortraits();
    const boot=a.artResidency();if(boot.resident!==0||boot.installed!==2002||__light.artReads.length!==countBefore)throw Error('cold index failure');
    let peak=0;
    for(let i=0;i<200;i++){
      if(!await a.loadGameArt(ids[i%ids.length]))throw Error('load cancelled');
      const x=a.artResidency();peak=Math.max(peak,x.resident);
      if(x.resident!==20)throw Error('scope leakage');
      releaseGameArt(a);if(a.artResidency().resident!==0)throw Error('release failed');
    }
    return {installed:boot.installed,cycles:200,peak,resident:a.artResidency().resident};
  }""")
  assert stress=={'installed':2002,'cycles':200,'peak':20,'resident':0},stress
  # Installed archive FX are an explicit two-slot exception, not bulk game-art hydration.
  page.evaluate("""async()=>{
    const a=__ba,dataUrl=(await a.storage.get('portraits','art:uno:fixture:01')).dataUrl;
    await a.storage.put('portraits','art:uno:ui-click-flash:01',{dataUrl});
    await a.storage.put('portraits','art:uno:ui-confirm-ring:01',{dataUrl});
    __light.artReads=[];await a.loadPortraits();
  }""")
  page.wait_for_function("__light.artReads.length>=2")
  assert sorted(page.evaluate('__light.artReads'))==['art:uno:ui-click-flash:01','art:uno:ui-confirm-ring:01']
  assert page.evaluate('__ba.artResidency().resident')==0
  assert not errors,errors
  print('LIGHTWEIGHT_PHASE2 '+json.dumps(report))
  print('LIGHTWEIGHT_STRESS '+json.dumps(stress))
  browser.close()
finally:
 server.terminate();server.wait(timeout=10)
