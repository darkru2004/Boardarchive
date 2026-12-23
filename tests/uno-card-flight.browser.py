# Actual UNO motion: no ?fast=1, real FX engine, normal and transformed table.
import os,sys,time,subprocess
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv=subprocess.Popen([sys.executable,'-m','http.server','8149','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  br=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
  for w,h in [(390,844),(1920,1080)]:
   page=br.new_page(viewport={'width':w,'height':h},reduced_motion='no-preference')
   page.add_init_script('Object.defineProperty(navigator,"vibrate",{value:()=>false,configurable:true})')
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:8149/tests/')
   result=page.evaluate("""async () => {
    document.body.replaceChildren();document.body.style.margin='0';
    localStorage.setItem('ba_fx','1');localStorage.setItem('ba_fxlv','2');localStorage.setItem('ba_fxspd','1');
    localStorage.setItem('ba_sfx','0');localStorage.setItem('ba_haptic','0');
    const {default:uno,CARDS}=await import('/games/uno-family/uno.js');
    const {makeFx}=await import('/sdk/src/fx.js');
    const {makeRng}=await import('/sdk/core/rng.js');
    const outer=document.createElement('div');outer.style.cssText='transform:translate(0,0);overflow:hidden;position:relative;width:100%;height:100vh';document.body.append(outer);
    const root=document.createElement('div');outer.append(root);
    const players=[{human:true,name:'나'},{human:false,name:'AI',traits:{skill:5}}],rng=makeRng(1);
    const fx=makeFx({game:'uno'});
    const base={players,rng,fx,theme:{},art:()=>[],avatar:()=>document.createElement('span'),delay:ms=>Math.max(10,ms),readMs:()=>100,say:()=>null,finish:()=>{}};
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    async function movement(action,label){
     const tracks=new Map();let frames=0,visible=0;const sample=()=>{for(const el of document.querySelectorAll('.uno-flight-portal .fx-ghost')){const r=el.getBoundingClientRect(),cs=getComputedStyle(el);if(r.width<1||r.height<1||+cs.opacity<.2||cs.visibility!=='visible'||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)continue;visible++;let q=tracks.get(el);if(!q){q={x:r.left+r.width/2,y:r.top+r.height/2,dist:0};tracks.set(el,q);}q.dist=Math.max(q.dist,Math.hypot(r.left+r.width/2-q.x,r.top+r.height/2-q.y));}frames++;};
     action();for(let i=0;i<34;i++){sample();await sleep(30);}const distance=Math.max(0,...[...tracks.values()].map(x=>x.dist));if(distance<35||visible<3)throw Error(label+' no visible movement: '+distance+' / '+visible);return {label,distance:Math.round(distance),visible,frames};
    }
    let session;
    const deal=await movement(()=>{session=uno.mount(root,base)},'deal');session.destroy();root.replaceChildren();await sleep(80);
    // deterministic legal state; use genuine original rules and conserved 108 cards.
    const s=uno.newGame({players,rng:makeRng(5)});const ids=kind=>CARDS.find(c=>c.color==='red'&&c.kind===kind).id;
    const top=ids('9'),mine=[ids('1'),ids('2'),ids('3')],other=[ids('4'),ids('5'),ids('6')];const used=new Set([top,...mine,...other]);
    Object.assign(s,{humanSeat:0,hands:[mine,other],deck:CARDS.map(c=>c.id).filter(x=>!used.has(x)),dis:[top],color:'red',turn:0,phase:'play',drawn:null,pending:null,uno:null,winner:null,ev:[],moves:0});
    session=uno.mount(root,{...base,resumeState:s});await sleep(80);
    const play=await movement(()=>root.querySelector('.un-hand button.ok').click(),'play');
    session.destroy();root.replaceChildren();await sleep(80);
    const drawState=uno.newGame({players,rng:makeRng(7)});Object.assign(drawState,{humanSeat:0,hands:[mine,other],deck:CARDS.map(c=>c.id).filter(x=>!used.has(x)),dis:[top],color:'red',turn:0,phase:'play',drawn:null,pending:null,uno:null,winner:null,ev:[],moves:0});
    session=uno.mount(root,{...base,resumeState:drawState});await sleep(80);
    const draw=await movement(()=>root.querySelector('.un-deck').click(),'draw');
    session.destroy();fx.dispose();
    if(document.querySelector('.uno-flight-portal'))throw Error('portal leaked');
    return [deal,play,draw];
   }""")
   assert not errors,errors
   print(w,h,result,flush=True);page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
