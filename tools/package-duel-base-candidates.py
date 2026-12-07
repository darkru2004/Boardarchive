import pathlib, json, re, urllib.request, urllib.parse, time, io, base64, hashlib
from PIL import Image, ImageOps, ImageDraw
from concurrent.futures import ThreadPoolExecutor
root=pathlib.Path("duel-base-output");root.mkdir(exist_ok=True)
raw=pathlib.Path("games/duel/data/seven-wonders-data.mjs").read_text()
data=json.loads(raw.split("export default",1)[1].strip().rstrip(";"))
queries=dict(zip([c["id"] for c in data["cards"]],"""timber logs stack forest
historical logging camp lumber
clay extraction clay pit
brick clay quarry
ancient stone quarry
Roman stone quarry
Roman glassmaking workshop
ancient Egyptian papyrus making
Roman watchtower reconstruction
Roman horse stable
Roman military fort reconstruction
Roman wooden palisade
ancient pottery workshop
ancient medicine herbs
ancient manuscript scribe
historical apothecary pharmacy
stone blocks storage
clay bricks stack
timber warehouse logs
ancient Roman tavern reconstruction
ancient Greek theatre reconstruction
ancient Greek altar
Roman baths reconstruction
historical sawmill wood
historical brick kiln
ancient marble quarry
historical glass blowing
papyrus drying
ancient city walls reconstruction
ancient horse breeding
Roman barracks reconstruction
historical archery range
Roman military camp parade
ancient library reconstruction
historical dispensary
ancient Greek school painting
ancient alchemy laboratory painting
Roman Forum reconstruction painting
ancient caravanserai
historical customs house
historical brewery
Roman basilica courthouse reconstruction
ancient Greek statue
Greek temple reconstruction
Roman aqueduct
Roman rostra reconstruction
historical arsenal weapons
Roman praetorium reconstruction
Roman fortifications
ancient Roman siege engine reconstruction
Roman circus chariot race
Plato Academy painting
ancient scholar study painting
ancient university reconstruction
ancient astronomical observatory
historical merchants exchange
ancient Roman port reconstruction
historical armory
ancient lighthouse reconstruction
Roman amphitheatre reconstruction
ancient royal palace reconstruction
Roman town hall reconstruction
Egyptian obelisk
ancient Roman garden reconstruction
Roman Pantheon reconstruction
Roman senate painting
historical merchants painting
historical shipowners merchant ships painting
Roman magistrates painting
historical scientists scholars painting
ancient military council painting
historical builders masonry painting
historical moneylender painting""".splitlines()))
queries.update(dict(zip([w["id"] for w in data["wonders"]],"""Appian Way painting
Circus Maximus reconstruction
Colossus of Rhodes illustration
Library of Alexandria reconstruction
Lighthouse of Alexandria illustration
Hanging Gardens of Babylon illustration
Mausoleum at Halicarnassus reconstruction
ancient Piraeus harbor reconstruction
Giza pyramids painting
Great Sphinx of Giza painting
Statue of Zeus at Olympia illustration
Temple of Artemis Ephesus reconstruction""".splitlines())))
assert len(data["cards"])==73 and len(data["wonders"])==12 and len(queries)==85
ua="BoardArchive artwork research (https://github.com/darkru2004/Boardarchive)"
def get(url,limit=20000000):
    for n in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":ua})
            with urllib.request.urlopen(req,timeout=25) as f:return f.read(limit)
        except Exception as e:
            if getattr(e,"code",0)==404:raise
            if n==2:raise
            delay=8*(n+1)
            if getattr(e,"code",0)==429:
                h=e.headers.get("Retry-After","");delay=max(delay,int(h) if h.isdigit() else 30)
            time.sleep(delay)
def candidates(q):
    args={"action":"query","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":12,"prop":"imageinfo","iiprop":"url|size|mime","iiurlwidth":800,"format":"json"}
    j=json.loads(get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(args)))
    return sorted(j.get("query",{}).get("pages",{}).values(),key=lambda x:x.get("index",999))
used=set()
art={"building":{},"wonder":{}}
records=[]
for group,items in [("building",data["cards"]),("wonder",data["wonders"])]:
    for c in items:
        id=c["id"];q=queries[id];err=[];chosen=None
        for query in [q, q.replace(" reconstruction","").replace(" painting","")]:
            try: pages=candidates(query)
            except Exception as e:err.append(str(e));continue
            for p in pages:
                info=p.get("imageinfo",[{}])[0]
                if p.get("pageid") in used or info.get("mime") not in ("image/jpeg","image/png","image/webp") or min(info.get("width",0),info.get("height",0))<300:continue
                if re.search(r"\b(map|diagram|logo|flag|coin|plan|floorplan|diagramme|stamp)\b",p["title"],re.I):continue
                try:
                    image=ImageOps.exif_transpose(Image.open(io.BytesIO(get(info.get("thumburl") or info["url"])))).convert("RGB")
                    size=(600,600) if group=="building" else (700,400)
                    crop=ImageOps.fit(image,size,method=Image.Resampling.LANCZOS)
                    buf=io.BytesIO();crop.save(buf,"PNG",optimize=True);png=buf.getvalue()
                    Image.open(io.BytesIO(png)).verify()
                    (root/group).mkdir(exist_ok=True);(root/group/(id+".png")).write_bytes(png)
                    art[group][id]="data:image/png;base64,"+base64.b64encode(png).decode()
                    used.add(p["pageid"]);chosen={"group":group,"id":id,"query":query,"title":p["title"],"source":info.get("descriptionurl"),"url":info["url"],"bytes":len(png),"status":"candidate-unreviewed"}
                    break
                except Exception as e:err.append(str(e))
            if chosen:break
        records.append(chosen or {"group":group,"id":id,"query":q,"status":"missing","errors":err[-3:]})
        print(group,id,chosen["title"] if chosen else "MISSING",flush=True)
        time.sleep(2)
(root/"candidate-art.json").write_text(json.dumps({"format":"duel-art-candidates","gameId":"7-wonders-duel","art":art},separators=(",",":")))
(root/"sources.json").write_text(json.dumps(records,ensure_ascii=False,indent=2))
for group,items in [("building",data["cards"]),("wonder",data["wonders"])]:
    w=160;h=145;cols=6
    sheet=Image.new("RGB",(w*cols,h*((len(items)+cols-1)//cols)),"#28231b");draw=ImageDraw.Draw(sheet)
    for i,c in enumerate(items):
        x=(i%cols)*w;y=(i//cols)*h;f=root/group/(c["id"]+".png")
        if f.exists():
            img=ImageOps.contain(Image.open(f),(w-8,116));sheet.paste(img,(x+(w-img.width)//2,y))
        draw.text((x+4,y+118),c["id"][:25],fill="white")
    sheet.save(root/(group+"-preview.jpg"),quality=88)
print("RESULT",len(art["building"]),len(art["wonder"]),flush=True)
