import base64, json, io, pathlib, urllib.request, urllib.parse, re, hashlib, concurrent.futures, datetime, time
from PIL import Image, ImageOps, ImageDraw, ImageStat
sources=json.loads("[\"The Lord of the Rings - The Fellowship of the Ring - Elrond 3.jpg\",\"The Lord of the Rings - The Two Towers - Gimli and Legolas.png\",\"https://s.yimg.com/ny/api/res/1.2/k1r_4fPHiHqF6pPPtTFN4A--/YXBwaWQ9aGlnaGxhbmRlcjt3PTk2MDtoPTU0MTtjZj13ZWJw/https%3A/media.zenfs.com/en/nerdist_761/5725bd305d0d3cdceb2f2fc768661650\",\"The Lord of the Rings - The Fellowship of the Ring - Boromir looking at Isildur mural.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - The One Ring.jpg\",\"https://alfabetajuega.com/hero/2024/01/d2hd34dxcaexn51.jpg?aspect_ratio=16%3A9&format=nowebp&width=768\",\"https://img.buzzfeed.com/buzzfeed-static/static/2024-09/9/18/asset/960144e6aaf7/sub-buzz-1410-1725906280-8.jpg\",\"https://i.pinimg.com/736x/98/ee/86/98ee86e29d51d5b12cc44724dacfacd5.jpg\",\"https://www.avmagazine.it/articoli/cinema/865/erebor_01.jpg\",\"https://attachments-cdn-s.coub.com/coub_storage/media_block/cw_image/c06dff64523/2cd740eac0801ee8d0998/1574541328_u451tv_1574541303_1d2pvtv_att-url-download.jpg\",\"https://clip.cafe/clipimg/nori-oh-whats-stench.jpg\",\"https://images.squarespace-cdn.com/content/54992035e4b0c49940a59e49/1452140192190-21IBGZYCL8924V4GSN12/?content-type=image%2Fjpeg\",\"The Lord of the Rings - The Fellowship of the Ring - At the Sign of the Prancing Pony.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - A Short Cut to Mushrooms.jpg\",\"The Lord of the Rings (film series) - Lurtz.jpg\",\"The Lord of the Rings - The Return of the King - The Reforging of Narsil.png\",\"The Lord of the Rings - The Fellowship of the Ring - Sam and cave-troll.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - Gandalf on the Bridge of Khazad-dûm.png\",\"The Lord of the Rings - The Fellowship of the Ring - Gandalf reading the Book of Mazarbul.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - Council of Elrond.jpg\",\"The Lord of the Rings - The Two Towers - Company of Archers.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - The Caverns of Isengard.png\",\"The Lord of the Rings - The Fellowship of the Ring - Last Alliance.jpg\",\"The Lord of the Rings - The Fellowship of the Ring - Haldir.jpg\",\"The Lord of the Rings - The Two Towers - Merry.jpg\",\"The Lord of the Rings - The Two Towers - Gimli speaking of Dwarf-women.png\",\"The Lord of the Rings - The Two Towers - Gandalf heals Théoden.png\",\"The Lord of the Rings - The Return of the King - Frodo fingering the One Ring.jpg\",\"The Lord of the Rings - The Two Towers - Aragorn and Brego.png\",\"The Lord of the Rings - The Two Towers - Of Herbs and Stewed Rabbit.png\",\"The Lord of the Rings - The Two Towers - Farewell to Faramir.png\",\"The Lord of the Rings - The Two Towers - Frodo and Sam and Gollum in the Dead Marshes.jpg\",\"https://cs15.pikabu.ru/post_img/big/2025/02/18/9/173989356926371915.jpg\",null,\"The Lord of the Rings (film series) - Saruman using Palantír.jpg\",\"The Lord of the Rings - The Two Towers - Théoden and Gamling.png\",\"The Lord of the Rings - The Return of the King - Éowyn.png\",\"The Lord of the Rings - The Two Towers - Berserker.jpg\",\"The Lord of the Rings - The Two Towers - Gollum 2.png\",\"The Lord of the Rings - The Two Towers - Faramir leads Frodo and Sam to Osgiliath.jpg\",\"The Lord of the Rings - The Two Towers - Henneth Annûn.jpeg\",\"The Lord of the Rings - The Two Towers - Placing the fire of Orthanc.png\",\"The Lord of the Rings - The Return of the King - Gimli.jpg\",\"The Lord of the Rings - The Two Towers - Boromir in Osgiliath.png\",\"The Lord of the Rings - The Two Towers - First Battle of the Fords of Isen.jpg\",\"The Lord of the Rings - The Two Towers - Rohirrim.jpg\",\"The Lord of the Rings - The Return of the King - Gandalf2.png\",\"The Lord of the Rings - The Fellowship of the Ring - Saruman the White.jpg\",\"The Lord of the Rings - The Two Towers - Treebeard.jpeg\",\"The Lord of the Rings - The Two Towers - Fangorn Comes to Helm's Deep.png\",\"The Lord of the Rings - The Return of the King - Frodo in Shelob's Lair 2.jpg\",\"The Lord of the Rings - The Return of the King - Déagol holding the One Ring.jpg\",\"The Lord of the Rings - The Return of the King - Frodo and Sam on Mount Doom.png\",null,\"The Lord of the Rings - The Return of the King - Frodo and the One Ring.jpg\",null,null,\"The Lord of the Rings - The Return of the King - The Ride of the Rohirrim.png\",\"The Lord of the Rings - The Return of the King - The Fellowship in Gondor.png\",\"The Lord of the Rings - The Return of the King - Orcs marching at Minas Tirith.png\",\"The Lord of the Rings - The Return of the King - The Black Gate Opens.png\",\"The Lord of the Rings - The Return of the King - Great Beasts.jpg\",\"The Lord of the Rings - The Return of the King - The Black Gate.jpg\",\"The Lord of the Rings - The Return of the King - Gothmog with troops.jpg\",\"The Lord of the Rings - The Return of the King - The Witch King's Hour.png\",\"The Lord of the Rings - The Return of the King - Witch-king.jpg\",\"The Lord of the Rings - The Return of the King - Legolas.jpg\",\"The Lord of the Rings - The Return of the King - The Corsair of Umbar.jpeg\",\"The Lord of the Rings - The Two Towers - Éomer and Gandalf.jpg\"]")
out=pathlib.Path('film-output');out.mkdir(exist_ok=True)
headers={'User-Agent':'BoardArchive personal art preparation (https://github.com/darkru2004/Boardarchive)','Accept':'*/*'}
def get(url):
    req=urllib.request.Request(url,headers=headers)
    with urllib.request.urlopen(req,timeout=20) as res: return res.read(20000000)
def resolve(s):
    if s.startswith('https://'):return s
    title=s.replace(' ','_')
    # Resolve MediaWiki file page, not a guessed CDN.
    page='https://tolkiengateway.net/wiki/File:'+urllib.parse.quote(title)
    api='https://tolkiengateway.net/w/api.php?'+urllib.parse.urlencode({'action':'query','titles':'File:'+s,'prop':'imageinfo','iiprop':'url','format':'json'})
    try:
        data=json.loads(get(api))
        for p in data['query']['pages'].values():
            if p.get('imageinfo'):return p['imageinfo'][0]['url']
    except Exception:pass
    from html import unescape
    html=get(page).decode('utf8','replace')
    m=re.search(r'class="fullImageLink"[^>]*>\s*<a[^>]+href="([^"]+)"',html)
    if not m:raise ValueError('no original image URL')
    return urllib.parse.urljoin(page,unescape(m.group(1)))
def process(item):
    n,s=item
    key=f'art:duel-middle-earth:chapter-illustration:{n:02}'
    cid=f'ch{(n-1)//23+1}-{(n-1)%23+1:02}'
    row={'slot':n,'cardId':cid,'source':s}
    if not s:return row|{'error':'no verified source'},None,None
    for attempt in range(2):
        try:
            url=resolve(s)
            raw=get(url)
            im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
            if min(im.size)<180:raise ValueError('source too small')
            crop=ImageOps.fit(im,(600,600),Image.Resampling.LANCZOS)
            if max(ImageStat.Stat(crop).stddev)<8:raise ValueError('blank image')
            buf=io.BytesIO();crop.save(buf,'JPEG',quality=88,optimize=True)
            payload=buf.getvalue()
            assert Image.open(io.BytesIO(payload)).size==(600,600)
            return row|{'url':url,'size':im.size,'sha256':hashlib.sha256(payload).hexdigest()},(key,'data:image/jpeg;base64,'+base64.b64encode(payload).decode()),crop
        except Exception as e:
            error=str(e)
            if attempt==0:time.sleep(1)
    return row|{'error':error},None,None
portraits={}; report=[]; seen=set()
preview=Image.new('RGB',(7*124,10*145),'#292929');draw=ImageDraw.Draw(preview)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
    for row,entry,im in ex.map(process,enumerate(sources,1)):
        n=row['slot'];x=((n-1)%7)*124;y=((n-1)//7)*145
        if entry and row['sha256'] not in seen:
            seen.add(row['sha256']);portraits[entry[0]]={'dataUrl':entry[1],'updatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
            preview.paste(im.resize((120,120)),(x,y))
        elif entry:row['error']='duplicate source image'
        draw.text((x+3,y+123),row['cardId']+(' OK' if 'error' not in row else ' MISS'),fill='white')
        report.append(row);print(n,row.get('error','OK'),flush=True)
package={'format':'boardarchive-images','schemaVersion':1,'exportedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'data':{'portraits':portraits}}
(out/'duel-film-art.json').write_text(json.dumps(package,separators=(',',':')))
(out/'sources.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
preview.save(out/'preview.jpg',quality=92)
print('RESULT',len(portraits),'/69',flush=True)
