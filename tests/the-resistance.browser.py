from pathlib import Path
import subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
server=subprocess.Popen([sys.executable,'-m','http.server','8194','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844})
  page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
  page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:8194/?fast=1')
  page.wait_for_selector('#allGrid .gcard',timeout=20000)
  outcome=page.evaluate("""async()=>{
    try {
     const app=window.__ba, entry=app.games.find(g=>g.id==='the-resistance');
     const {launchGame}=await import('/platform/src/host.js');
     const bots=app.characters.filter(c=>c.status!=='retired').slice(0,4);
     const seats=[{seat:0,human:true},...bots.map((c,i)=>({seat:i+1,human:false,characterId:c.id}))];
     await launchGame(app,entry,seats,'normal');
     return {ok:true,root:!!document.querySelector('.g-resistance')};
    } catch(e){return {ok:false,message:e.message,stack:e.stack};}
  }""")
  print('RESISTANCE_LAUNCH',outcome,flush=True)
  assert outcome.get('ok') and outcome.get('root'),outcome
  page.get_by_role('button',name='내 역할 공개').click()
  page.wait_for_timeout(200)
  print('AFTER_ROLE',page.locator('.rs-status').inner_text(),errors,flush=True)
  if '원정대 선정' in page.locator('.rs-status').inner_text() and '나 원정대' in page.locator('.rs-status').inner_text():
   page.locator('.rs-seat').nth(0).click()
   page.locator('.rs-seat').nth(1).click()
   page.locator('.rs-actions button').filter(has_text='원정대 확정').click()
  page.get_by_role('button',name='전체 추리 발표').wait_for(timeout=15000)
  # The chat log must not resize any seat even with many long messages.
  sizes=page.evaluate("""()=>{const r=document.querySelector('.g-resistance'),g=r.querySelector('.rs-grid'),l=r.querySelector('.rs-chat-list'),t=r.querySelector('.rs-talk');const snap=()=>[r,g,...g.querySelectorAll('.rs-seat'),...g.querySelectorAll('.rs-avatar'),l].map(e=>[e.clientWidth,e.clientHeight]);const before=snap(),old=t.textContent,rows=[];for(let i=0;i<100;i++){const n=document.createElement('div');n.className='rs-chat-row';n.textContent='긴 대화 내용 '.repeat(30);l.append(n);rows.push(n);}t.textContent='매우 긴 공개 추리 발언 '.repeat(30);const after=snap(),scroll=l.scrollHeight>l.clientHeight;rows.forEach(n=>n.remove());t.textContent=old;return {before,after,scroll};}""")
  assert sizes['before']==sizes['after'] and sizes['scroll'],sizes
  page.get_by_role('button',name='전체 추리 발표').click()
  page.locator('.rs-theory-pick button').nth(0).click()
  page.locator('.rs-theory-pick button').nth(1).click()
  page.get_by_role('button',name='두 사람 의심 발표').click()
  page.wait_for_function("""()=>{const rows=[...document.querySelectorAll('.rs-chat-row')];const i=rows.findIndex(x=>x.dataset.speaker==='0'&&x.textContent.includes('나 → 전체'));return i>=0&&rows.slice(i+1).some(x=>x.dataset.speaker!=='0'&&x.textContent.includes('→ 나'));}""",timeout=15000)
  page.get_by_role('button',name='토론 종료 · 투표 시작').click()
  page.locator('.rs-actions button').filter(has_text='찬성').wait_for(timeout=15000)
  page.locator('.rs-actions button').filter(has_text='찬성').click()
  page.wait_for_function("""()=>[...document.querySelectorAll('.rs-chat-row')].some(x=>x.dataset.speaker!=='0'&&x.textContent.includes('플레이어')&&x.textContent.includes('찬성했네'))""",timeout=15000)
  print('SOCIAL_LOG_AND_REPLY',page.locator('.rs-chat-row').count(),errors,flush=True)
  assert not errors,errors
  b.close()
finally:
 server.terminate();server.wait(timeout=10)
