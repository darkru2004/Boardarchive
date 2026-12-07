import pathlib, json, io, time, hashlib, urllib.request, urllib.parse
from PIL import Image, ImageOps, ImageDraw
out=pathlib.Path("duel-repair-output");out.mkdir(exist_ok=True)
sources={
"building/glassworks":"Illustrerad Verldshistoria band I Ill 029.jpg",
"building/press":"Making papyrus.jpg",
"building/workshop":"Plaque Penteskouphia MNB2858.jpg",
"building/garrison":"Computer reconstruction of Kastell Aalen, the largest cavalry fort (castellum) along the limes occupied by the Ala II Flavia Miliaria Pia Fidelis, Raetian Limes, Germany (17781774916).jpg",
"building/parade-ground":"Roman camp.jpg",
"building/glassblower":"Arts et métiers. Le fabricant de bouteilles de verre (NYPL b14212718-1268840).jpg",
"building/port":"Justo Ruiz Luna (1865-1926) - Reconstruction of the Ancient Port of Rome - TH.0034 - Barrow-in-Furness Town Hall.jpg",
"building/shipowners-guild":"Relief quinquennales corporis fabrum navalium Torlonia Collection MT431.jpg",
"wonder/great-library":"The Great Library of Alexandria - Colorized.jpg",
"wonder/piraeus":"View of ancient Athens from Piraeus (engraving).jpg"
}
manifest={}
sheet=Image.new("RGB",(1000,400),"#29231c");d=ImageDraw.Draw(sheet)
for i,(key,title) in enumerate(sources.items()):
    t=title.replace(" ","_");h=hashlib.md5(t.encode()).hexdigest()
    url="https://upload.wikimedia.org/wikipedia/commons/"+h[0]+"/"+h[:2]+"/"+urllib.parse.quote(t)
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"BoardArchive art study (https://github.com/darkru2004/Boardarchive)"})
            with urllib.request.urlopen(req,timeout=30) as f:raw=f.read(40000000)
            src=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            size=(700,400) if key.startswith("wonder/") else (600,600)
            crop=ImageOps.fit(src,size,method=Image.Resampling.LANCZOS)
            path=out/(key+".png");path.parent.mkdir(exist_ok=True);crop.save(path,optimize=True)
            Image.open(path).verify()
            thumb=ImageOps.contain(crop,(190,165));x=i%5*200;y=i//5*200;sheet.paste(thumb,(x+(200-thumb.width)//2,y));d.text((x+4,y+170),key.split("/")[1],fill="white")
            manifest[key]={"source":"https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(t),"status":"candidate","size":src.size}
            print(key,"OK",src.size,flush=True);break
        except Exception as e:
            manifest[key]={"status":"missing","error":str(e)}
            if getattr(e,"code",0)==404:break
            if attempt<2:time.sleep(15*(attempt+1))
    time.sleep(2)
(out/"sources.json").write_text(json.dumps(manifest,indent=2));sheet.save(out/"preview.jpg",quality=90)
