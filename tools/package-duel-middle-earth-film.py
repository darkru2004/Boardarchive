import base64, json, io, pathlib, urllib.request, urllib.parse, re, hashlib, concurrent.futures, datetime, time
from PIL import Image, ImageOps, ImageDraw, ImageStat
sources=json.loads("{\"4\":\"The Lord of the Rings - The Fellowship of the Ring - Boromir.jpg\",\"6\":\"https://i.pinimg.com/736x/db/a3/5c/dba35c32f603bfcf8a576b841753296d.jpg\",\"11\":\"https://clip.cafe/clipimg/gold-beyond-measure.jpg\",\"13\":\"https://static.kinoafisha.info/upload/articles/893834968769.jpg\",\"31\":\"https://m.media-amazon.com/images/M/MV5BMjdmNTBlYzgtMDA0MC00MDIwLTk1ZjEtMmRkODE4ODEyM2I0XkEyXkFqcGc%40._V1_.jpg\",\"34\":\"https://media.vanityfair.com/photos/54c5557d10516d590a7b1ea5/master/w_2560%2Cc_limit/hobbit-box-office-record-china%2520.jpg\",\"40\":\"https://images4.alphacoders.com/126/1269437.jpg\",\"54\":\"https://img.imago.cz/zniceni-prstenu-snadno-a-rychle-627b7aa22ad35/zniceni-prstenu-snadno-a-rychle-627b7aa22ad35-1128.webp\",\"56\":\"https://c4.wallpaperflare.com/wallpaper/537/568/894/bilbo-baggins-dragon-gold-smaug-wallpaper-preview.jpg\",\"57\":\"https://assets.sutori.com/user-uploads/image/67518adc-570f-4098-aa11-80628656962c/f82a3ef48df8d87e0aafa95fb69cebc3.jpeg\",\"61\":\"https://i.pinimg.com/originals/88/3d/0f/883d0fcd3f14e0080bbb7086cfc68f5c.jpg\",\"62\":\"https://genk.mediacdn.vn/2016/lord-of-the-rings-21-1474957561254.jpg\",\"66\":\"https://kinoinside.ru/userfls/editor/large/2465_2.png\"}")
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
    for row,entry,im in ex.map(process,[(int(k),v) for k,v in sources.items()]):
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
