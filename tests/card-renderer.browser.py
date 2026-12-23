# Stage 03 renderer and inspector browser regression. Run from repo root.
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8139
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(1)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--no-sandbox'])
        for width,height in [(390,844),(844,390),(1280,800),(1920,1080)]:
            p=browser.new_page(viewport={'width':width,'height':height})
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{PORT}/tests/')
            result=p.evaluate("""async () => {
              document.body.replaceChildren();
              const link=document.createElement('link');link.rel='stylesheet';link.href='/sdk/src/card-kit.css';document.head.append(link);await new Promise((r,j)=>{link.onload=r;link.onerror=j});
              const {createCardRenderer}=await import('/sdk/src/card-renderer.js');
              const {createCardInspector}=await import('/sdk/src/card-inspector.js');
              const checks=[];const check=(ok,name)=>{if(!ok)throw Error(name);checks.push(name)};
              const root=document.createElement('main');root.style.width='120px';document.body.append(root);
              const data='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jG1sAAAAASUVORK5CYII=';
              let resolved=[],custom=0,disposed=0,number=0;
              const renderer=createCardRenderer({definitions:[
                {id:'wide',aspect:{width:7,height:5},renderer:'layers',label:'wide',layers:[{id:'v',kind:'number',value:5,rect:[0,0,1,1]}]},
                {id:'art',renderer:'image',label:'picture',art:{group:'art',slot:3}},
                {id:'missing',renderer:'image',label:'missing',art:{group:'missing',slot:1}},
                {id:'secret',renderer:'custom',label:'SECRET'},
                {id:'square',aspect:{width:1,height:1},renderer:'vector',label:'square'}
              ],backs:[{id:'common',aspect:{width:2,height:3},art:{group:'back',slot:1}}],resolveArt:r=>{resolved.push(r);return r.group==='missing'?null:data;},
              numbers:{render(v){number++;const n=document.createElement('span');n.textContent=v;return n}},
              factories:{secret(){custom++;return document.createElement('div')},square(d,v,doc){const n=doc.createElement('div');n.textContent='custom';return {node:n,dispose(){disposed++}}}}});
              const front={id:'1',face:'front',definitionId:'wide'},hidden={id:'opaque',face:'back',backKey:'common'};
              const h=renderer.render(front);root.append(h.element);
              const bounds=h.element.getBoundingClientRect();check(Math.abs(bounds.width/bounds.height-7/5)<.03,'wide aspect');check(number===1,'number adapter');
              const rotated=renderer.render({...front,id:'r',rotation:90});root.append(rotated.element);const rr=rotated.element.getBoundingClientRect();check(Math.abs(rr.width/rr.height-5/7)<.03,'rotated aspect');
              const b=renderer.render(hidden);root.append(b.element);check(!b.element.outerHTML.includes('SECRET')&&custom===0,'hidden view safe');check(resolved.every(x=>x.group!=='secret'),'no secret asset');
              let rejected=false;try{renderer.render({...hidden,definitionId:'secret'})}catch{rejected=true}check(rejected,'masked schema rejects');
              const art=renderer.render({id:'a',face:'front',definitionId:'art'});root.append(art.element);check(art.element.querySelector('img').src===data,'art image');check(resolved.some(x=>x.group==='art'&&x.slot===3),'exact slot');
              const m=renderer.render({id:'m',face:'front',definitionId:'missing'});root.append(m.element);check(m.element.textContent.includes('missing')&&!m.element.querySelector('.ba-card-fallback').hidden,'missing fallback');
              const c=renderer.render({id:'c',face:'front',definitionId:'square'});root.append(c.element);check(c.element.textContent.includes('custom'),'custom renderer');c.dispose();c.dispose();check(disposed===1,'dispose once');
              let view=front;const inspector=createCardInspector({root,renderer,getCard:(z,id)=>id===view.id?view:hidden,canInspect:()=>true});
              check(!inspector.inspect('hand','opaque'),'deny hidden inspect');check(inspector.inspect('hand','1'),'open public inspect');check(inspector.isOpen&&root.querySelector('dialog').open,'modal');
              view={id:'1',face:'back'};inspector.reconcile();check(!inspector.isOpen&&!root.querySelector('dialog'),'close when masked');
              view=front;check(inspector.inspect('hand','1'),'reopen');root.querySelector('.ba-card-inspector-close').click();check(!inspector.isOpen,'close button');
              inspector.dispose();renderer.dispose();renderer.dispose();check(renderer.size===0&&!root.querySelector('.ba-card'),'release DOM');
              return checks;
            }""")
            assert not errors,errors
            print(width,height,len(result),'checks passed')
            p.close()
        browser.close()
finally:
    srv.terminate()
    srv.wait(timeout=5)
