"""One ephemeral 4-human room on the deployed Worker, with local candidate JS and real HTTPS/WSS.
No game UI claims. Never print room codes or credentials. Always attempt room end.
"""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
BASE='https://darkru2004.github.io/Boardarchive/'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':412,'height':915})
    def fixture(route):
        path=urlsplit(route.request.url).path.removeprefix('/Boardarchive/')
        if path=='__sdk_online_test__':
            route.fulfill(status=200,content_type='text/html',body='<html><body>SDK live test</body></html>')
        elif path.startswith('sdk/core/') and path.endswith('.js'):
            src=(ROOT/path).resolve()
            if src.is_relative_to(ROOT/'core') and src.is_file():
                route.fulfill(status=200,content_type='text/javascript',body=src.read_text())
            else: route.fulfill(status=404,body='')
        else: route.fulfill(status=404,body='')
    page.route(BASE+'**',fixture)
    page.goto(BASE+'__sdk_online_test__')
    report=page.evaluate("""async()=>{
      const {createOnlineRoom,joinOnlineRoom,resumeOnlineRoom,ONLINE_URL}=await import('./sdk/core/online-link.js');
      const {makeNetHost,makeNetGuest}=await import('./sdk/core/netplay.js');
      const assert=(x,m)=>{if(!x)throw Error(m)};
      const wait=async(pred,label)=>{const end=Date.now()+15000;while(Date.now()<end){if(pred())return;await new Promise(r=>setTimeout(r,50))}throw Error('timeout: '+label)};
      const opts={timeout:15000};
      let host,core;const rooms=[];
      try{
        // Health is public; the authenticated handshake and traffic below are the real gate.
        host=await createOnlineRoom({...opts,game:'uno',capacity:4});
        for(let i=1;i<=3;i++){const guest=await joinOnlineRoom({...opts,game:'uno',code:host.code});rooms.push(guest);assert(guest.seat===i,'assigned seat')}
        await wait(()=>[1,2,3].every(s=>host.getPeer(s)?.ready),'all peers');
        const keys=[1,2,3].map(x=>String(x).repeat(32));
        const gameSeats=[3,1,2];
        core=makeNetHost({guests:gameSeats.map((seat,i)=>({seat,link:host.getPeer(i+1),resumeToken:keys[i]})),players:[0,1,2,3].map(seat=>({seat,name:'P'+seat,remote:seat!==0})),compat:null,viewFor:(s,seat)=>({hand:s[seat]})});
        const clients=rooms.map(r=>makeNetGuest({link:r.getPeer(0),compat:null}));
        const lost=[],restored=[];
        core.on('lost',seat=>{lost.push(seat);core.takeover({seat,name:'AI',characterId:'fixture',takeover:true})});
        core.on('restored',seat=>restored.push(seat));
        host.on('peer',(slot,link)=>{const i=slot-1;if(core.isLost(gameSeats[i]))core.reattach(gameSeats[i],link,keys[i])});
        core.publish([[0],[11],[22],[33]]);
        await wait(()=>clients.every((c,i)=>c.seat===gameSeats[i]&&c.view?.hand[0]===gameSeats[i]*11),'private views');
        assert(clients.every((c,i)=>!JSON.stringify(c.start).includes(keys[(i+1)%3])),'private credentials');
        host.lock([1,2,3]);await wait(()=>host.locked,'room lock');
        let rejected=false;try{await joinOnlineRoom({...opts,code:host.code,game:'uno'})}catch{rejected=true}assert(rejected,'locked room rejects joins');
        const old=rooms[0],credential=old.credentials;old.close();
        await wait(()=>core.isLost(3)&&clients[1].start.players[3].takeover,'takeover');
        assert(core.isRemote(1)&&core.isRemote(2),'other peers retained');
        core.publish([[0],[11],[22],[333]]);
        const fresh=await resumeOnlineRoom({...opts,credentials:credential});rooms.push(fresh);
        const c=makeNetGuest({link:fresh.getPeer(0),compat:null});
        await wait(()=>c.seat===3&&c.view?.hand[0]===333&&core.isRemote(3),'restored latest view');
        assert(lost.includes(3)&&restored.includes(3)&&!clients[0].move({pick:33}),'stale client retired');
        const moves=[];core.onMove((seat,move)=>{moves.push([seat,move]);return true});
        assert(c.move({pick:333}),'send move');await wait(()=>moves.length===1,'move delivered');
        assert(moves[0][0]===3&&moves[0][1].pick===333,'authoritative seat');
        host.end();await wait(()=>!host.ready,'room closed');
        return {fourHumans:true,privateViews:true,lock:true,takeover:true,reconnect:true,move:true,roomClosed:true};
      }finally{
        if(host?.ready)try{host.end();await wait(()=>!host.ready,'cleanup')}catch{}
        core?.close();for(const room of rooms)room.close();host?.close();
      }
    }""")
    assert all(report.values()),report
    print('Production WSS regression:',report)
    browser.close()
