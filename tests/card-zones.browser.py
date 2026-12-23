# Stage 05: public zone, transactional snapshot and pile projection integration.
import os,sys,time,subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8141
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  br=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--no-sandbox'])
  for w,h in [(390,844),(844,390),(1280,800),(1920,1080)]:
   page=br.new_page(viewport={'width':w,'height':h});errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/tests/')
   n=page.evaluate("""async () => {
    document.body.replaceChildren();
    for(const path of ['card-kit','card-hand','card-zones']){const l=document.createElement('link');l.rel='stylesheet';l.href='/sdk/src/'+path+'.css';document.head.append(l);await new Promise((r,j)=>{l.onload=r;l.onerror=j});}
    const {createCardKit}=await import('/sdk/src/card-kit.js');
    const root=document.createElement('main');document.body.append(root);const containers={};
    for(const id of ['hand','deck','discard','market']){const el=document.createElement('div');root.append(el);containers[id]=el;}
    let checks=0,intents=[];const check=(x,msg)=>{if(!x)throw Error(msg);checks++};
    const kit=createCardKit({root,definitions:[{id:'a',label:'A'},{id:'b',label:'B',aspect:{width:7,height:5}}],onIntent:i=>intents.push(i)});
    for(const [id,el] of Object.entries(containers))kit.mountZone(el,{id});
    const c=(id,definitionId='a')=>({id,face:'front',definitionId,selectable:true});
    const make=(rev,hand,discard=[],count=100)=>({revision:rev,zones:[{id:'hand',role:'hand',cards:hand,inspect:'front'},{id:'deck',role:'deck',count},{id:'discard',role:'discard',cards:discard,inspect:'public-list',count:discard.length},{id:'market',role:'market',cards:[c('m','b')]}]});
    check(kit.setView(make(1,[c('a'),c('b')])), 'initial');
    check(containers.deck.querySelectorAll('.ba-card').length===1,'count-only one decorative card');
    check(!containers.deck.querySelector('[data-card-id]'),'decorative no logical id');
    check(containers.deck.querySelector('.ba-card-zone-count').textContent==='100','public count');
    const b=kit.getAnchor('hand','b');b.click();check(intents.at(-1).revision===1&&intents.at(-1).cardIds[0]==='b','intent');
    check(kit.inspect('hand','a'),'public inspect');
    check(!kit.setView(make(2,[c('b')],[c('b')])),'duplicate reject');
    check(kit.getView().revision===1&&kit.getAnchor('hand','b')===b,'atomic reject');
    check(kit.setView(make(2,[c('b')],[c('a')],99)),'move');
    check(!root.querySelector('dialog'),'close stale inspect');
    check(kit.getAnchor('hand','b')===b,'stable unchanged card');
    check(kit.getAnchor('hand','a')===null&&kit.getAnchor('discard','a'),'move zones');
    check(!kit.setView(make(1,[c('a')])),'stale reject');
    check(kit.openPublicList('discard'),'public list');check(root.querySelectorAll('.ba-card-list-item').length===1,'list contains only authorized cards');kit.closeInspector();
    check(kit.setView(make(3,[{id:'h',face:'back'}],[],0)),'mask and empty');check(!kit.inspect('hand','h'),'hidden denied');check(!containers.deck.querySelector('.ba-card'),'empty deck no fake card');
    check(kit.setView({revision:5,zones:[{id:'hand',cards:[c('z')]}]}),'gap');check(containers.market.querySelector('section').hidden,'absent zone hidden');
    kit.dispose();kit.dispose();check(!root.querySelector('.ba-card-zone'),'cleanup');
    return checks;
   }""")
   assert not errors,errors
   print(w,h,n,'checks passed');page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
