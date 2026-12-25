"""Trusted Archive host/transport checks; game-specific drivers only operate UI.
No rewrite of HTML, engine or storage result. No credentials or room codes in logs.
Local: real browser RTC over isolated signaling fixture. Online: real Worker WSS,
candidate bytes served at the permitted Pages origin via read-only fixtures.
"""
import importlib.util
import json
import mimetypes
import os
import re
import socket
import subprocess
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
PAGES = 'https://darkru2004.github.io/Boardarchive/'
WORKER = 'wss://boardarchive-multiplayer.darkru2004.workers.dev/'
ID, MODE = sys.argv[1:3]
assert re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}', ID)
assert MODE in ('single','local','online')
ENTRY = next(e for e in json.loads((ROOT/'games/index.json').read_text())['games'] if e['id']==ID)
HTML = ENTRY['standaloneHtml']
assert HTML == f'standalone/{ID}/index.html'
DRIVER = ROOT/'tests'/f'{ID}{".net" if MODE!="single" else ""}.browser.py'
spec = importlib.util.spec_from_file_location('game_ui_driver',DRIVER)
driver = importlib.util.module_from_spec(spec)
spec.loader.exec_module(driver)
assert callable(getattr(driver,'play_single' if MODE=='single' else 'play_network',None)), 'missing UI driver function'
if MODE!='single':
    assert callable(getattr(driver,'reconnect',None)), 'missing reconnect UI driver'

# Count typed messages on real connections, never retain any payloads or credentials.
OBSERVE = r"""() => {
 const state = {out:{},in:{},seats:[],views:[],sockets:0,channels:0,closed:0};
 const links = new Set();
 const bump=(dir,raw)=>{
  try {
   let msg=JSON.parse(raw); if(msg.type==='data')msg=msg.payload;
   if(!msg||typeof msg.kind!=='string')return;
   state[dir][msg.kind]=(state[dir][msg.kind]||0)+1;
   if(dir==='in'&&msg.kind==='start')state.seats.push(msg.payload.seat);
   if(dir==='in'&&msg.kind==='view'&&Number.isSafeInteger(msg.payload.rev))state.views.push(msg.payload.rev);
  } catch {}
 };
 function watch(link,kind){
  if(links.has(link))return; links.add(link); state[kind]++;
  link.addEventListener('message',e=>bump('in',e.data));
  link.addEventListener('close',()=>state.closed++);
 }
 const WS=window.WebSocket;
 window.WebSocket=new Proxy(WS,{construct(target,args){
  const ws=Reflect.construct(target,args);
  if(String(args[0]).startsWith('wss://boardarchive-multiplayer.darkru2004.workers.dev/'))watch(ws,'sockets');
  return ws;
 }});
 const wsSend=WS.prototype.send;
 WS.prototype.send=function(raw){if(links.has(this))bump('out',raw);return wsSend.call(this,raw)};
 const PC=window.RTCPeerConnection;
 if(PC){
  window.RTCPeerConnection=new Proxy(PC,{construct(target,args){
   const pc=Reflect.construct(target,args);pc.addEventListener('datachannel',e=>watch(e.channel,'channels'));return pc;
  }});
  const create=PC.prototype.createDataChannel;
  PC.prototype.createDataChannel=function(...args){const c=create.apply(this,args);watch(c,'channels');return c};
  const send=RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send=function(raw){if(links.has(this))bump('out',raw);return send.call(this,raw)};
 }
 window.__baAcceptance=()=>JSON.parse(JSON.stringify(state));
 window.__baAcceptanceDisconnect=()=>{for(const link of links)try{link.close()}catch{}};
}"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def serve():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT))
    Thread(target=server.serve_forever,daemon=True).start()
    return server

def start_relay():
    with socket.socket() as s:
        s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
    proc=subprocess.Popen(['node',str(ROOT/'tests/fixtures/fake-ntfy.mjs')],env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(60):
        try:
            with socket.create_connection(('127.0.0.1',port),timeout=.1): return proc,port
        except OSError: time.sleep(.05)
    proc.terminate(); raise RuntimeError('Local signaling fixture not available')

def exact_fixture(route):
    path=urlsplit(route.request.url).path.removeprefix('/Boardarchive/') or 'index.html'
    src=(ROOT/path).resolve()
    if not src.is_relative_to(ROOT) or not src.is_file():
        route.fulfill(status=404,body=''); return
    ctype='text/javascript' if src.suffix in ('.js','.mjs') else mimetypes.guess_type(str(src))[0] or 'application/octet-stream'
    route.fulfill(status=200,content_type=ctype,body=src.read_bytes())

def observe(page): return page.evaluate('window.__baAcceptance()')
def wait_for(page,predicate,timeout=30000): page.wait_for_function(predicate,timeout=timeout)
def storage(page,base):
    return page.evaluate("""async(base)=>{
     const {createIdbStorage}=await import(new URL('sdk/core/storage.js',base));
     const st=createIdbStorage();
     try{return {records:(await st.all('records')).map(r=>r.value),
       unlocked:await st.get('settings','unlocked'),
       family:(await st.all('settings')).filter(r=>String(r.key).startsWith('familyMatch.v1:')).map(r=>r.value)};
     }finally{await st.close()}
    }""",base)

def verify_record(page,base,cfg,host=True):
    # Poll actual persisted DB, not a game-controlled success label.
    deadline=time.monotonic()+30
    while time.monotonic()<deadline:
        s=storage(page,base)
        if len(s['family'])==1 and (not host or (len(s['records'])==1 and (s['unlocked'] or ENTRY.get('mode')=='coop'))): break
        page.wait_for_timeout(200)
    assert len(s['family'])==1 and s['family'][0]['gameId']==ID and bool(s['family'][0]['network'])==(MODE!='single'), 'family record missing or duplicated'
    if not host:
        assert not s['records'], 'guest saved duplicate ordinary record'
        return s
    assert len(s['records'])==1,'record missing or duplicated'
    r=s['records'][0]
    assert r['gameId']==ID and len(r['players'])==cfg['count'] and bool(r.get('net'))==(MODE!='single'), 'wrong game/count/network record'
    assert sorted(p['seat'] for p in r['players'])==list(range(cfg['count'])),'wrong/duplicate seats'
    assert all(isinstance(p['rank'],int) and 1<=p['rank']<=max(2,cfg['count']) for p in r['players']), 'invalid ranks'
    # Achievements are persisted asynchronously after ordinary/family records. The
    # competitive first-game unlock is expected; cooperative definitions are separate.
    expected='coop-first' if ENTRY.get('mode')=='coop' and r.get('outcome')=='win' else 'first-game' if ENTRY.get('mode')!='coop' else None
    if expected:
        deadline=time.monotonic()+30
        while not (s['unlocked'] and s['unlocked'].get(expected)) and time.monotonic()<deadline:
            page.wait_for_timeout(200);s=storage(page,base)
        assert s['unlocked'] and s['unlocked'].get(expected), 'expected achievement missing'
    page.wait_for_timeout(500)
    assert len(storage(page,base)['records'])==1,'late duplicate record'
    return s

def context(browser,base,relay_port,i,errors,viewport):
    ctx=browser.new_context(viewport=viewport,service_workers='block')
    ctx.add_init_script('('+OBSERVE+')()')
    if relay_port: ctx.add_init_script(f"window.__BA_RELAY='http://127.0.0.1:{relay_port}'")
    if MODE=='online':ctx.route(PAGES+'**',exact_fixture)
    pg=ctx.new_page()
    # Store only error class, never sensitive payloads.
    pg.on('pageerror',lambda err:errors.append(type(err).__name__))
    pg.goto(base+'?fast=1'); pg.wait_for_selector('#allGrid',timeout=30000)
    # Create disposable synthetic family profiles through actual existing storage API.
    pg.evaluate("""async(base)=>{
     const {newFamily,saveFamily}=await import(new URL('sdk/core/family-profile.js',base));
     const app=window.__ba; const family=newFamily(); await saveFamily(app.storage,family);
    }""",base)
    pg.reload();pg.wait_for_selector('#allGrid',timeout=30000)
    assert not storage(pg,base)['records'],'test context not isolated'
    return ctx,pg

def setup(pg,count):
    pg.locator(f'#allGrid [data-id="{ID}"]').click()
    pg.locator(f'#setup [data-n="{count}"]').click()
    # Selected character IDs are verified against actual archive records after finish.
    if pg.locator('#setup [data-d="hard"]').count(): pg.locator('#setup [data-d="hard"]').click()
    return pg.locator('#setup [data-standalone-seat]').evaluate_all('(xs)=>xs.map(x=>x.value)')

def single(browser,base,count):
    errors=[]
    ctx,pg=context(browser,base,None,0,errors,{'width':390,'height':844})
    try:
        pg.goto(base+HTML);pg.wait_for_selector('#setup #btnStart',timeout=30000)
        pg.locator(f'#setup [data-n="{count}"]').click()
        if pg.locator('#setup [data-d="hard"]').count():pg.locator('#setup [data-d="hard"]').click()
        selected=pg.locator('#setup [data-standalone-seat]').evaluate_all('(xs)=>xs.map(x=>x.value)')
        pg.locator('#btnStart').click()
        pg.wait_for_url(re.compile('/'+re.escape(HTML)+r'#ba_start=1.*'),timeout=30000)
        cfg={'gameId':ID,'count':count,'mode':'single','selectedCharacters':selected,'difficulty':'hard'}
        driver.play_single(pg,cfg)
        s=verify_record(pg,base,cfg)
        row=s['records'][0]
        assert sorted(p['characterId'] for p in row['players'] if p.get('characterId'))==sorted(selected),'selected AI character mismatch'
        if count>1 and ENTRY.get('mode')!='coop':assert row.get('difficulty')=='hard','selected difficulty lost'
        assert not errors,'browser page errors'
        print(f'PASS single: {count} seats, setup/real UI match/record/achievement/family',flush=True)
    finally:ctx.close()

def network(browser,base,relay_port,count,humans):
    errors=[];contexts=[];pages=[]
    try:
        for i in range(humans):
            c,p=context(browser,base,relay_port,i,errors,{'width':390 if i else 1280,'height':844});contexts.append(c);pages.append(p)
        h=pages[0];setup(h,count);h.click('#btnHostNet')
        if MODE=='online':
            h.click('#btnHostOnline');h.get_by_role('button',name=f'최대 {humans}명',exact=True).click()
            h.wait_for_selector('#onlineRoom',timeout=30000);code=h.inner_text('#onlineRoom').strip()
            for pg in pages[1:]:
                pg.click('#btnJoin');pg.click('#btnJoinOnline');pg.select_option('#onlineGame',ID);pg.fill('#onlineCode',code);pg.click('#onlineJoinGo')
            h.wait_for_function(f"document.body.innerText.includes('인간 {humans}명 · AI {count-humans}명')",timeout=45000)
            expect(h.locator('#onlineStart')).to_be_enabled(timeout=45000)
            host_seat=int(h.locator('#netSeatPreview [data-seat]',has_text='방장').get_attribute('data-seat'))
            h.click('#onlineStart',timeout=45000)
        else:
            h.click('#btnHostLocal')
            if h.locator(f'#localGuests{humans-1}').count():h.click(f'#localGuests{humans-1}')
            h.wait_for_selector('#netRoom',timeout=30000);code=h.inner_text('#netRoom').strip()
            for i,pg in enumerate(pages[1:],1):
                pg.click('#btnJoin');pg.click('#btnJoinLocal');pg.fill('#netRoomInput',code);pg.select_option('#netJoinSlot',str(i));pg.click('#netJoinGo')
            expect(h.locator('#netLocalStart')).to_be_enabled(timeout=45000)
            host_seat=int(h.locator('#netSeatPreview [data-seat]',has_text='방장').get_attribute('data-seat'))
            h.click('#netLocalStart',timeout=45000)
        for pg in pages:
            pg.wait_for_selector('#standaloneNetworkFrame',timeout=45000)
            pg.wait_for_function("""()=>{const f=document.querySelector('#standaloneNetworkFrame');return f?.contentWindow?.BAStandaloneNetwork?.version===1}""",timeout=30000)
        frames=[p.frame_locator('#standaloneNetworkFrame') for p in pages]
        for pg in pages[1:]:wait_for(pg,"()=>window.__baAcceptance().in.start>0 && window.__baAcceptance().in.view>0")
        initial=[observe(pg) for pg in pages]
        seats=[host_seat]+[x['seats'][-1] for x in initial[1:]]
        assert len(set(seats))==humans and all(0<=s<count for s in seats),'wrong network seats'
        cfg={'gameId':ID,'count':count,'humans':humans,'seats':seats,'mode':MODE}
        # Lose a real connection and restore via game-provided reconnect UI, without replacing its engine.
        pg=pages[1];pg.evaluate('window.__baAcceptanceDisconnect()')
        wait_for(pg,"()=>window.__baAcceptance().closed>0")
        driver.reconnect(frames[1],cfg)
        wait_for(pg,f"()=>window.__baAcceptance().in.start>{initial[1]['in'].get('start',0)} && window.__baAcceptance().in.view>{initial[1]['in'].get('view',0)}",timeout=60000)
        assert observe(pg)['seats'][-1]==seats[1],'rejoined wrong seat'
        driver.play_network(frames,cfg)
        s=verify_record(h,base,cfg)
        assert sum(bool(x.get('remote')) for x in s['records'][0]['players'])==humans-1,'incorrect human/AI split'
        assert next(x['seat'] for x in s['records'][0]['players'] if x['human'])==host_seat,'host actual seat mismatch'
        assert next(x for x in s['records'][0]['players'] if x['seat']==seats[1]).get('substituteId'),'host never recorded AI takeover'
        for i,pg in enumerate(pages[1:],1):
            wait_for(pg,"()=>window.__baAcceptance().in.end>0")
            o=observe(pg)
            assert o['out'].get('move',0)>0,'guest did not actually send a move'
            assert len(set(o['views']))>=2,'no authoritative revision progression'
            assert o['sockets' if MODE=='online' else 'channels']>0,'required transport not observed'
            guest=verify_record(pg,base,cfg,host=False)
            assert guest['family'][0]['matchId']==s['family'][0]['matchId'],'guest/host family match mismatch'
        assert not errors,'browser page errors'
        print(f'PASS {MODE}: {count} seats/{humans} humans real transport, reconnect, moves, finish/records/achievement/family',flush=True)
    finally:
        for ctx in contexts:ctx.close()

server=serve(); relay=None
try:
    port=None
    if MODE=='local':relay,port=start_relay()
    base=PAGES if MODE=='online' else f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
        try:
            lo,hi=ENTRY['players']['min'],ENTRY['players']['max']
            if MODE=='single':
                for count in sorted({lo,hi}):single(b,base,count)
            else:
                humans=min(hi,1+ENTRY['net'].get('multiGuests',ENTRY['net']['guests']))
                scenarios=sorted({(max(lo,2),2),(max(lo,humans),humans),(hi,2)})
                for count,n in scenarios:network(b,base,port,count,n)
        finally:b.close()
finally:
    if relay:relay.terminate();relay.wait(timeout=5)
    server.shutdown()
