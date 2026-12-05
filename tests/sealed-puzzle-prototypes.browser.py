# Isolated stage 04 browser verification. No legacy save, external art, or network required.
import contextlib, http.server, pathlib, threading, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/sealed-lab/puzzles.html'
def state(page,id):
    return page.evaluate("(id)=>JSON.parse(localStorage.getItem('ba.sealed-puzzle-lab.prototype.v1:'+id))?.state",id)
def select(page,id):
    page.locator(f'#inventory [data-pick="{id}"]').click()
def op(page,id,action,n=1):
    select(page,id)
    for _ in range(n):
        page.locator(f'#tools [data-op="{action}"]').click()
def at(page,id,x,y):
    # Drag actual rendered cards, including from a layer selected in inventory.
    # Using real drag when topmost; general tap plus direction buttons for covered cards.
    c=state(page,page.locator('#puzzle').input_value())
    select(page,id)
    el=page.locator(f'#table [data-drag="{id}"]')
    b=el.bounding_box();t=page.locator('#table').bounding_box()
    cx=b['x']+b['width']/2;cy=b['y']+b['height']/2
    tx=t['x']+t['width']*x/1000;ty=t['y']+t['height']*y/1200
    is_top=page.evaluate("([x,y,id])=>document.elementFromPoint(x,y)?.closest('[data-drag]')?.dataset.drag===id",[cx,cy,id])
    if is_top:
        page.mouse.move(cx,cy);page.mouse.down();page.mouse.move(tx,ty,steps=12);page.wait_for_timeout(90);page.mouse.up()
    else:
        # Nudge from the inventory selection (unobstructed access to every layer).
        current=next(k for k in c['cards'] if k['id']==id)
        for axis,delta,negative,positive in [('x',x-current['x'],'left','right'),('y',y-current['y'],'up','down')]:
            for _ in range(round(abs(delta)/10)):page.locator('#'+(positive if delta>0 else negative)).click()
    page.wait_for_timeout(60)
def verify(page,answer=None):
    if answer is not None:page.locator('#answer').fill(answer)
    page.locator('#verify').click()
    assert page.locator('#lab').get_attribute('data-solved')=='true',page.locator('#status').inner_text()
def play(page,id):
    page.locator('#puzzle').select_option(id)
    page.locator('#reset').click()
    page.wait_for_timeout(1600)
    assert page.locator('#lab').get_attribute('data-solved')=='false'
    if id=='p01':
        op(page,'b','rotate',2);at(page,'a',500,600);at(page,'b',500,600);verify(page,'582')
    elif id=='p02':
        op(page,'a','fold-v');verify(page,'346')
    elif id=='p03':
        op(page,'a.0','rotate',2);op(page,'a.1','rotate',3)
        at(page,'a.0',420,600);at(page,'a.1',580,600);op(page,'a.0','join');verify(page,'729')
    elif id=='p04':
        op(page,'a','rotate',3);op(page,'b','rotate',2);op(page,'c','rotate',2);op(page,'d','rotate',3)
        at(page,'a',350,350);at(page,'b',650,350);at(page,'d',650,770);at(page,'c',350,770);verify(page)
    elif id=='p05':
        op(page,'b','rotate');at(page,'a',500,600);at(page,'b',500,600);verify(page,'724')
    elif id=='p06':
        for card in 'abc':op(page,card,'flip')
        at(page,'a',200,600);at(page,'c',500,600);at(page,'b',800,600);verify(page,'816')
    elif id=='p07':
        at(page,'c',200,800);at(page,'b',500,800);at(page,'d',800,800);verify(page,'7')
    elif id=='p08':
        op(page,'c','rotate',2);verify(page,'317')
    elif int(id[1:])>=9:
        plan=page.evaluate("(id)=>import('../games/sealed-puzzle/extra-puzzles.js').then(m=>m.PLANS[id])",id)
        answer=page.evaluate("(id)=>import('../games/sealed-puzzle/puzzles.js').then(m=>m.reference(m.getPuzzle(id)).answer)",id)
        for kind,card,x,y in plan:
            if kind=='move':at(page,card,x,y)
            else:op(page,card,x,y)
        verify(page,answer or None)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    page.reload();page.wait_for_selector('#puzzle option',state='attached')
    page.locator('#puzzle').select_option(id)
    assert page.locator('#lab').get_attribute('data-solved')=='true'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
        for viewport in [{'width':390,'height':844},{'width':1280,'height':900}]:
            page=browser.new_page(viewport=viewport)
            errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(URL);page.wait_for_selector('#table [data-drag]')
            for i in range(1,21):
                id='p%02d'%i;print(viewport,id,'START',flush=True)
                try:play(page,id)
                except Exception:
                    print('STATE',state(page,id),'ERRORS',errors,flush=True)
                    page.screenshot(path=f'/tmp/sealed-{viewport["width"]}-{id}.png',full_page=True)
                    raise
                print(viewport,id,'PASS',flush=True)
            assert page.locator('#progress').inner_text()=='20 / 20 해결'
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.shutdown()
