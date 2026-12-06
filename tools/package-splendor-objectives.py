import base64,hashlib,io,json,pathlib,time,urllib.parse,urllib.request,os
from PIL import Image,ImageOps,ImageDraw
groups={
  "complete-noble-portrait": [
    [
      "Cosimo I",
      "Angelo Bronzino - Cosimo I de' Medici in Armour - WGA03246.jpg"
    ],
    [
      "Bartolomeo Panciatichi",
      "Bartolomeo Panciatichi by Angelo Bronzino.jpg"
    ],
    [
      "Young nobleman",
      "Agnolo Bronzino - Portrait of a Young Man.jpg"
    ],
    [
      "Baldassare Castiglione",
      "Portrait of Baldassare Castiglione by Raphael.jpg"
    ],
    [
      "Federico II Gonzaga",
      "Federico II Gonzaga, Titian, cropped.png"
    ],
    [
      "Lorenzo de Medici",
      "Lorenzo de Medici.jpg"
    ],
    [
      "Eleonora di Toledo",
      "Eleonora Toledo by Angelo Bronzino.jpg"
    ],
    [
      "Lucrezia Panciatichi",
      "Lucrezia Panciatichi by Angelo Bronzino.jpg"
    ],
    [
      "Isabella d'Este",
      "Tizian - Porträt der Isabella d'Este.jpg"
    ],
    [
      "Maddalena Doni",
      "Raphael - Maddelena.jpg"
    ],
    [
      "La Bella",
      "Tizian - La Bella.jpg"
    ],
    [
      "Lady in Red",
      "Agnolo Bronzino - Portrait of a Lady in Red - WGA18104.jpg"
    ]
  ],
  "complete-city-illustration": [
    [
      "Madrid",
      "Madrid alcazar Antón van der Wyngaerde.jpg"
    ],
    [
      "Amboise",
      "SchlossAmboiseStichDuCerceau.png"
    ],
    [
      "Timbuktu",
      "Caillie 1830 Timbuktu view.jpg"
    ],
    [
      "Delhi",
      "Thomas Daniell - Jami Masjid, Delhi - Google Art Project.jpg"
    ],
    [
      "Samarkand",
      "Galerie Tretiakov - Vasili Vasilyevich Vereshchagin - Medrasah Shir-Dhor at Registan place in Samarkand (1869 - 1870) (cropped).jpg"
    ],
    [
      "Seoul",
      "Donggwoldo.jpg"
    ],
    [
      "Krakow",
      "Hogenberg View of Kraków.jpg"
    ]
  ]
}
out=pathlib.Path('objective-output');out.mkdir(exist_ok=True)
art={};credits=[];preview=Image.new('RGB',(1000,((19+4)//5)*180),'#201a15');d=ImageDraw.Draw(preview)
index=0
patch=os.environ.get('OBJECTIVE_PATCH')=='1'
patches=[]
for group,items in groups.items():
    art[group]=[]
    size=(512,512) if group=='complete-noble-portrait' else (700,500)
    for j,(name,title) in enumerate(items):
        if patch and not ((group=='complete-noble-portrait' and j in (2,4)) or (group=='complete-city-illustration' and j==5)): continue
        title=title.replace(' ','_')
        h=hashlib.md5(title.encode()).hexdigest()
        url='https://upload.wikimedia.org/wikipedia/commons/'+h[0]+'/'+h[:2]+'/'+urllib.parse.quote(title)
        page='https://commons.wikimedia.org/wiki/File:'+urllib.parse.quote(title)
        last=None
        for attempt in range(4):
            try:
                endpoint=url if attempt!=1 else 'https://commons.wikimedia.org/wiki/Special:FilePath/'+urllib.parse.quote(title)
                req=urllib.request.Request(endpoint,headers={'User-Agent':'BoardArchive personal historical-art packaging (https://github.com/darkru2004/Boardarchive)'})
                with urllib.request.urlopen(req,timeout=35) as response: raw=response.read(45000000)
                image=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
                assert min(image.size)>=200
                break
            except Exception as e:
                last=e
                wait=15+15*attempt
                if getattr(e,'code',0)==429:
                    retry=e.headers.get('Retry-After','')
                    wait=max(wait,int(retry) if retry.isdigit() else 30)
                if attempt<3: time.sleep(wait)
        else: raise RuntimeError(name+': '+str(last))
        crop=ImageOps.fit(image,size,method=Image.Resampling.LANCZOS,centering=(.5,0.0 if name=='Federico II Gonzaga' else .15 if size[0]==512 else .5))
        buf=io.BytesIO();crop.save(buf,'PNG',optimize=True)
        data=buf.getvalue()
        assert Image.open(io.BytesIO(data)).size==size
        dataurl='data:image/png;base64,'+base64.b64encode(data).decode()
        art[group].append(dataurl)
        patches.append({'group':group,'slot':j+1,'dataUrl':dataurl})
        credits.append({'group':group,'slot':j+1,'name':name,'source':page,'credit':'Historical artwork; Wikimedia Commons source and license details at file page'})
        thumb=ImageOps.contain(crop,(192,155));x=index%5*200;y=index//5*180;preview.paste(thumb,(x+(200-thumb.width)//2,y));d.text((x+5,y+157),str(j+1)+' '+name,fill='white');index+=1
        print(group,j+1,name,image.size,'->',size,len(data),flush=True)
        time.sleep(3)
if patch:
    assert len(patches)==3
    (out/'patch.json').write_text(json.dumps(patches,separators=(',',':')),encoding='utf-8')
    (out/'sources.json').write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Verified three replacement portraits/scenes')
    raise SystemExit(0)
assert len(art['complete-noble-portrait'])==12 and len(art['complete-city-illustration'])==7
package={'format':'boardarchive-assets','schemaVersion':1,'gameId':'splendor','assetVersion':'complete-objectives-v1','art':art}
(out/'boardarchive-assets-splendor-objectives.json').write_text(json.dumps(package,separators=(',',':')),encoding='utf-8')
(out/'sources.json').write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding='utf-8')
preview.save(out/'preview.jpg',quality=90)
print('Verified 19 distinct image slots; package bytes:',(out/'boardarchive-assets-splendor-objectives.json').stat().st_size)
