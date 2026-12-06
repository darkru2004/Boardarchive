# Normal-motion flight regression, real native mount under a transformed theme ancestor.
import os, sys, subprocess, time, shutil
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8198
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
  br=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
  for width,height in [(390,844),(412,892),(1280,800)]:
   page=br.new_page(viewport={'width':width,'height':height},reduced_motion='no-preference')
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/tests/')
   result=page.evaluate("""async()=>{
    const game=(await import('/games/exploding-kittens.js')).default,{makeFx}=await import('/src/fx.js'),{makeRng}=await import('/core/rng.js');
    localStorage.setItem('ba_fx','1');localStorage.setItem('ba_fxlv','3');localStorage.setItem('ba_fxspd','1');localStorage.setItem('ba_sfx','0');
    document.body.replaceChildren();document.body.style.margin='0';
    const shell=document.createElement('div');shell.style.cssText='transform:translate(0px,0px);contain:layout;max-width:100%;';document.body.append(shell);
    const root=document.createElement('main');shell.append(root);
    const players=[0,1].map(seat=>({seat,human:seat===0,name:'P'+seat,color:'#bbb',traits:{skill:5}}));
    const rng=makeRng(33),fx=makeFx({game:'exploding-kittens'});
    const state=game.newGame({players,rng});state.current=0;
    const i=state.deck.findIndex(id=>!id.startsWith('exploding_kitten'));state.deck.unshift(...state.deck.splice(i,1));
    const ctx={players,rng,theme:{},fx,resumeState:state,art:()=>[],avatar:()=>document.createElement('span'),say:()=>null,readMs:()=>100,delay:ms=>ms===650?5000:ms,finish:()=>{}};
    const instance=game.mount(root,ctx),q=s=>root.querySelector(s),portal=document.querySelector('.ek-flight-portal');
    if(!portal||portal.parentNode!==document.body||!fx.on)throw Error('portal or normal motion missing');
    const selectors=['.g-exploding-kittens','.ek-opps','.ek-table','.ek-handbox'];
    const dims=()=>selectors.map(sel=>{const r=q(sel).getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
    q('.ek-deck').click();
    // Logical state is already committed. Compare each frame to the settled
    // geometry at the beginning of the flight, not the old hand count.
    const baseline=dims(),frame=()=>new Promise(r=>requestAnimationFrame(r));
    let frames=0,maxDelta=0,ghosts=0;
    for(let j=0;j<38;j++){await frame();const now=dims();
      const nodes=[...portal.querySelectorAll('.fx-ghost')];
      if(nodes.length){frames++;maxDelta=Math.max(maxDelta,...now.flatMap((a,i)=>a.map((x,k)=>Math.abs(x-baseline[i][k]))));}
      for(const node of nodes){ghosts++;if(!node.classList.contains('ek-card')||node.tagName==='BUTTON'||node.querySelector('button,.ek-opp,.ek-handbox,.fx-mat'))throw Error('non-card ghost');
       const css=getComputedStyle(node);if(css.position!=='fixed'||css.pointerEvents!=='none')throw Error('not isolated');
       const w=parseFloat(css.width),h=parseFloat(css.height);if(w<28||w>126.1||Math.abs(h/w-1.5)>.02)throw Error('bad ghost size');}
    }
    if(!frames||!ghosts||maxDelta>1.5)throw Error(JSON.stringify({frames,ghosts,maxDelta}));
    if(root.querySelector('.g-exploding-kittens>.fx-layer')&&getComputedStyle(root.querySelector('.g-exploding-kittens>.fx-layer')).position!=='fixed')throw Error('inline FX layer');
    instance.destroy();fx.dispose();if(document.querySelector('.ek-flight-portal'))throw Error('portal leaked');
    return {frames,ghosts,maxDelta};
   }""")
   assert not errors,errors
   print('EK FLIGHT',width,height,result,flush=True);page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
