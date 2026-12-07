import pathlib,json,io,time,urllib.request
from PIL import Image,ImageOps,ImageDraw
from concurrent.futures import ThreadPoolExecutor
sources={"glassworks":"https://blog.cmog.org/sites/blog.cmog.org/files/styles/max_width_1536/public/media/images/furnace.jpg?itok=pgbg6zbb","wood-reserve":"https://media.bible.art/41495543-c0b7-4aae-b459-560164ab958f-thumbnail.jpg","drying-room":"https://historyrise.com/wp-content/uploads/2023/11/how-to-make-papyrus-paper-ancient-egypt.jpg"}
out=pathlib.Path("duel-direct-output");out.mkdir(exist_ok=True)
def collect(item):
 k,url=item
 for i in range(3):
  try:
   req=urllib.request.Request(url,headers={"User-Agent":"BoardArchive personal artwork study (https://github.com/darkru2004/Boardarchive)","Accept":"image/*"})
   with urllib.request.urlopen(req,timeout=25) as f: raw=f.read(30000000)
   im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
   if min(im.size)<240:raise ValueError("too small")
   crop=ImageOps.fit(im,(600,600),method=Image.Resampling.LANCZOS,centering=(.88,.5) if k=="lighthouse" else (.5,.5))
   p=out/(k+".png");crop.save(p,optimize=True);Image.open(p).verify()
   print(k,"OK",im.size,flush=True);return k,{"url":url,"status":"candidate","originalSize":im.size}
  except Exception as e:
   print(k,i,str(e),flush=True)
   if getattr(e,"code",0) in (404,403):break
   if i<2:time.sleep(max(8*(i+1),30 if getattr(e,"code",0)==429 else 0))
 return k,{"url":url,"status":"missing"}
with ThreadPoolExecutor(max_workers=4) as pool: manifest=dict(pool.map(collect,sources.items()))
(out/"sources.json").write_text(json.dumps(manifest,indent=2))
sheet=Image.new("RGB",(1000,170*((len(sources)+4)//5)),"#28231b");d=ImageDraw.Draw(sheet)
for i,k in enumerate(sources):
 x=i%5*200;y=i//5*170;p=out/(k+".png")
 if p.exists():sheet.paste(Image.open(p).resize((145,145)),(x+27,y))
 d.text((x+4,y+147),k,fill="white")
sheet.save(out/"preview.jpg",quality=92)
print("RESULT",sum(x["status"]=="candidate" for x in manifest.values()),len(sources),flush=True)
