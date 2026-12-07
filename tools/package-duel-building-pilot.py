import base64, io, json, pathlib, time, urllib.request
from PIL import Image, ImageOps, ImageDraw
sources = {
 "temple": "https://www.meisterdrucke.de/kunstwerke/1000px/G%20Rehlender%20-%20The%20Acropolis%20in%20Athens%20in%20Ancient%20Greece%201914%20%20-%20%28MeisterDrucke-363504%29.jpg",
 "forum": "https://www.kunstkopie.de/kunst/joseph_buehlmann/leben-auf-dem-forum.jpg",
 "amphitheater": "https://thebigbangclassicalstudies.weebly.com/uploads/4/9/1/0/49107339/7605848_orig.jpg"
}
out=pathlib.Path("duel-pilot-output");out.mkdir(exist_ok=True)
preview=Image.new("RGB",(900,340),"#201a15");draw=ImageDraw.Draw(preview)
art={};report={}
for i,(name,url) in enumerate(sources.items()):
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"BoardArchive personal historical-art study (https://github.com/darkru2004/Boardarchive)"})
            with urllib.request.urlopen(req,timeout=25) as f: raw=f.read(30000000)
            src=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            if min(src.size)<200: raise ValueError("image too small")
            crop=ImageOps.fit(src,(600,600),method=Image.Resampling.LANCZOS)
            buf=io.BytesIO();crop.save(buf,"PNG",optimize=True);data=buf.getvalue()
            Image.open(io.BytesIO(data)).verify()
            (out/(name+".png")).write_bytes(data)
            art[name]="data:image/png;base64,"+base64.b64encode(data).decode()
            report[name]={"source":url,"originalSize":src.size,"bytes":len(data)}
            preview.paste(crop.resize((290,290)),(i*300+5,5));draw.text((i*300+10,305),name,fill="white")
            print(name,src.size,len(data),flush=True)
            break
        except Exception as e:
            report[name]={"source":url,"error":str(e)}
            print(name,attempt,str(e),flush=True)
            if getattr(e,"code",None)==404: break
            if attempt<2: time.sleep(15*(attempt+1))
    time.sleep(3)
(out/"pilot.json").write_text(json.dumps({"format":"duel-art-pilot","gameId":"7-wonders-duel","art":art},separators=(",",":")))
(out/"sources.json").write_text(json.dumps(report,indent=2))
preview.save(out/"preview.jpg",quality=92)
print("verified",len(art),"/",len(sources),flush=True)
