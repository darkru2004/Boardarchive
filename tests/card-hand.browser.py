# Stage 04: actual Chromium layout, identity, focus, and scroll regression.
import os,sys,time,subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8140
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  br=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--no-sandbox'])
  for w,h in [(320,720),(390,844),(844,390),(1280,800),(1920,1080),(3840,2160)]:
   page=br.new_page(viewport={'width':w,'height':h});errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/tests/')
   n=page.evaluate("""async () => {
    document.body.replaceChildren();document.body.style.margin='0';
    for(const path of ['/sdk/src/card-kit.css','/sdk/src/card-hand.css']){const l=document.createElement('link');l.rel='stylesheet';l.href=path;document.head.append(l);await new Promise((r,j)=>{l.onload=r;l.onerror=j});}
    const {createCardRenderer}=await import('/sdk/src/card-renderer.js');
    const {createCardHand}=await import('/sdk/src/card-hand.js');
    let checks=0,activated=[];const check=(x,msg)=>{if(!x)throw Error(msg);checks++};
    const root=document.createElement('main');root.style.width='100%';document.body.append(root);
    const renderer=createCardRenderer({definitions:[{id:'a',aspect:{width:5,height:7},label:'A'},{id:'b',aspect:{width:7,height:5},label:'B'},{id:'c',aspect:{width:1,height:1},label:'C'}]});
    const hand=createCardHand(root,{renderer,selection:'multi',onActivate:e=>activated.push(e.id),layout:{mode:'fan'},heightLimit:220});
    const cards=Array.from({length:50},(_,i)=>({id:'c'+i,face:'front',definitionId:['a','b','c'][i%3],selectable:true}));
    check(hand.setCards(cards),'mount');check(renderer.size===50,'all cards');
    const node=hand.getAnchor('c0'),face=node.firstChild;node.focus();hand.setSelection(['c0','c2']);check(node.getAttribute('aria-pressed')==='true','selection');
    check(hand.setCards([...cards.slice(0,49),{...cards[49],definitionId:'b'}]),'update');check(hand.getAnchor('c0')===node&&node.firstChild===face,'stable nodes');check(document.activeElement===node,'stable focus');
    check(!hand.setCards([cards[0],cards[0]]),'duplicate reject');check(renderer.size===50,'atomic previous view');
    hand.setSort((a,b)=>b.id.localeCompare(a.id));check(hand.getAnchor('c0')===node,'sort keeps node');check(cards[0].id==='c0','source intact');
    hand.setSort(null);
    for(const mode of ['fan','row','overlap','grid','stack','column']){check(hand.setLayout({mode}),'layout '+mode);const l=hand.getLayout();check(l.items.length===50,'all cards '+mode);check(l.items.every(x=>x.w>0&&x.h>0),'geometry '+mode);}
    hand.setLayout({mode:'overlap'});const scroll=root.querySelector('.ba-card-hand');
    check(scroll.scrollWidth>=scroll.clientWidth,'scroll area');
    node.click();check(activated.at(-1)==='c0','activation');
    node.focus();node.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));check(document.activeElement===hand.getAnchor('c49'),'keyboard last');
    check(hand.setCards(cards.slice(1)),'remove');check(!hand.getSelection().includes('c0'),'selection reconciled');check(!node.isConnected,'removed');
    check(hand.setCards([{id:'opaque',face:'back'}]),'hidden view');check(!root.querySelector('button.ba-card-hand-item'),'noninteractive hidden');
    hand.dispose();hand.dispose();check(renderer.size===0&&!root.querySelector('.ba-card-hand'),'cleanup');
    const locked=createCardHand(root,{renderer,order:'locked'});locked.setCards(cards.slice(0,3));check(!locked.setSort(()=>-1),'locked sort');check(locked.getOrder().join(',')==='c0,c1,c2','original order');locked.dispose();renderer.dispose();
    return checks;
   }""")
   assert not errors,errors
   print(w,h,n,'checks passed');page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
