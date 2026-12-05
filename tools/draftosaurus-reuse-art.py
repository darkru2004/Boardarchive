"""Reproducible reuse-first Draftosaurus meeple candidates (no generated illustration)."""
import argparse, base64, hashlib, io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from datetime import datetime, timezone
from PIL import Image, ImageFilter, ImageDraw, ImageOps
import numpy as np
from scipy import ndimage as ndi
import cairosvg

SOURCES = [
 ("trex","Tyrannosaurus_silhouette.svg","Citypeek / .j","CC0-1.0","#bb3f37"),
 ("stegosaurus","Stegosaurus_silhouette.svg","Citypeek / Nekar","CC0-1.0","#267da8"),
 ("triceratops","Triceratops_Scale_V1.svg","Slate Weasel","PD-self","#b98a20"),
 ("parasaurolophus","Parasaurolophus_silhouette.svg","Nekar / Citypeek","CC0-1.0","#398148"),
 ("spinosaurus","Spinosil.svg","Nekar / Citypeek","CC0-1.0","#d76b25"),
 ("diplodocus","Diplosil.svg","Nekar / Citypeek","CC0-1.0","#bd679a"),
 ("plesiosaur","Size_-_Plesiosaurus.svg","Gamma 124","CC0-1.0","#70564b"),
 ("pterodactyl","Pterodactylus_scale_mmartyniuk_wiki.png","Matt Martyniuk","CC-BY-SA-3.0","#477986"),
]
def urls(filename):
    if not filename:
        return "https://freesvg.org/cute-pterodactyl-silhouette",["https://freesvg.org/download/208211"]
    h=hashlib.md5(filename.encode()).hexdigest()
    f=urllib.parse.quote(filename)
    return "https://commons.wikimedia.org/wiki/File:"+f,["https://upload.wikimedia.org/wikipedia/commons/"+h[0]+"/"+h[:2]+"/"+f]
def download(url):
    req=urllib.request.Request(url,headers={"User-Agent":"BoardArchiveAssetReuse/1.0 (https://github.com/darkru2004/Boardarchive; CC0 board game asset processing)","Accept":"image/svg+xml,image/png,*/*"})
    with urllib.request.urlopen(req,timeout=20) as r:
        data=r.read(4_000_001)
        if len(data)>4_000_000:raise ValueError("source too large")
        return data
def rasterize(data):
    if data[:8]==b"\x89PNG\r\n\x1a\n":
        return Image.open(io.BytesIO(data)).convert("RGBA")
    if b"<svg" not in data[:4000].lower() or b"<!DOCTYPE html" in data[:4000]:raise ValueError("not SVG/PNG")
    # External resource loading and XML entities are prohibited.
    if re.search(rb'<!ENTITY|(?:xlink:)?href\s*=\s*["\x27]\s*(?:https?:|file:|//)',data,re.I):
        raise ValueError("external resource/entity in SVG")
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=data,output_width=1600,unsafe=False))).convert("RGBA")
def silhouette(im,key):
    a=np.array(im)
    lum=a[:,:,:3].astype(float).mean(2)
    rgb=a[:,:,:3].astype(np.int16)
    r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
    if key=='triceratops':
        # Select the blue Triceratops horridus, not the gray base or grid.
        mask=(a[:,:,3]>100)&(b>r+45)&(b>g+35)
    elif key=='pterodactyl':
        # Select the green adult in flight, in the top half; omit human/standing pose.
        mask=(a[:,:,3]>100)&(g>r+30)&(g>b+15)
        mask[a.shape[0]//2:,:]=False
    else:
        mask=(a[:,:,3]>100)&(lum<185)
    lab,num=ndi.label(mask)
    sizes=np.bincount(lab.ravel());sizes[0]=0
    if not num or sizes.max()<100:raise ValueError("no usable silhouette")
    mask=lab==sizes.argmax()
    # Keep only the largest dark component: discard scale humans, captions, etc.
    mask=ndi.binary_fill_holes(mask)
    m=Image.fromarray(mask.astype(np.uint8)*255)
    m=m.crop(m.getbbox())
    if m.width<20 or m.height<20:raise ValueError("degenerate silhouette")
    return m
def wood(m,color):
    # Preserve aspect ratio, create a common shallow thickness and matte bevel.
    factor=min(840/m.width,690/m.height)
    m=m.resize((max(1,round(m.width*factor)),max(1,round(m.height*factor))),Image.Resampling.LANCZOS)
    canvas=Image.new("L",(1024,1024))
    canvas.paste(m,((1024-m.width)//2,850-m.height))
    canvas=canvas.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5))
    alpha=np.asarray(canvas).astype(float)/255
    binary=alpha>.5
    dist=ndi.distance_transform_edt(binary)
    y,x=np.indices(alpha.shape)
    rng=np.random.default_rng(917)
    grain=.015*np.sin(y*.24+np.sin(x*.016)*1.1)+.009*np.sin(y*.85+x*.005)+rng.normal(0,.006,alpha.shape)
    grad=1.14-.13*y/1024+grain
    bevel=np.clip((9-dist)/9,0,1)
    upper=alpha-np.roll(alpha,4,axis=0)
    shade=grad-.13*bevel+.20*np.clip(upper,0,1)
    rgb=np.array(tuple(int(color[i:i+2],16) for i in (1,3,5)),float)
    face=np.dstack([np.clip(shade*rgb[i],0,255) for i in range(3)]+[alpha*255]).astype(np.uint8)
    result=Image.new("RGBA",canvas.size)
    edge=Image.new("RGBA",canvas.size,tuple((rgb*.60).astype(int))+(0,))
    edge.putalpha(canvas)
    for d in range(20,0,-1):result.alpha_composite(edge,(round(d*.65),d))
    result.alpha_composite(Image.fromarray(face))
    return result.resize((512,512),Image.Resampling.LANCZOS)
def main():
    p=argparse.ArgumentParser();p.add_argument("--out",default="draftosaurus-meeples");p.add_argument("--source-dir");args=p.parse_args()
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    raw=out/"sources";raw.mkdir(exist_ok=True)
    png=out/"png";png.mkdir(exist_ok=True)
    report=[];sheet=Image.new("RGB",(1024,590),"#e9e0cb");draw=ImageDraw.Draw(sheet)
    for i,(key,filename,author,license,color) in enumerate(SOURCES):
        page,links=urls(filename)
        row={"id":key,"source_page":page,"author":author,"license":license,"license_url":{"CC0-1.0":"https://creativecommons.org/publicdomain/zero/1.0/","PD-self":"https://creativecommons.org/publicdomain/mark/1.0/","CC-BY-SA-3.0":"https://creativecommons.org/licenses/by-sa/3.0/"}[license],"output_license":license,"color":color,"status":"failed"}
        try:
            data=None
            if args.source_dir:
                data=(Path(args.source_dir)/(key+".svg")).read_bytes();actual="local supplied source"
            else:
                errors=[]
                for url in links:
                    for attempt in range(2):
                        try:data=download(url);im=rasterize(data);actual=url;break
                        except Exception as e:errors.append(str(e));data=None;time.sleep(1+attempt)
                    if data is not None:break
                if data is None:raise RuntimeError("; ".join(errors))
            im=rasterize(data);m=silhouette(im,key)
            piece=wood(m,color)
            path=png/(key+".png");piece.save(path)
            ext=".png" if data[:8]==b"\x89PNG\r\n\x1a\n" else ".svg"
            (raw/(key+ext)).write_bytes(data)
            assert piece.size==(512,512) and piece.mode=="RGBA"
            assert piece.getpixel((0,0))[3]==0 and piece.getbbox() is not None
            row.update(status="candidate",source_url=actual,source_sha256=hashlib.sha256(data).hexdigest(),output_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),bbox=piece.getbbox(),modifications=("selected blue Triceratops horridus; " if key=="triceratops" else "selected green adult Pterodactylus in flight; " if key=="pterodactyl" else "largest dark silhouette; ")+"crop, scale, slight edge smoothing, recolor, procedural wood grain and thickness")
            tile=piece.resize((224,224),Image.Resampling.LANCZOS)
            sheet.paste(tile,(i%4*256+16,i//4*295+10),tile)
        except Exception as e:row["error"]=str(e)
        draw.text((i%4*256+16,i//4*295+248),key+" / "+row["status"],fill="#243e32")
        report.append(row);print(key,row["status"],row.get("error",""),flush=True)
    sheet.save(out/"preview.png")
    tiny=sheet.resize((768,442),Image.Resampling.LANCZOS);buf=io.BytesIO();tiny.save(buf,format="JPEG",quality=78)
    enc=base64.b64encode(buf.getvalue()).decode("ascii")
    for j in range(0,len(enc),2000):print("PREVIEW64 "+enc[j:j+2000],flush=True)
    (out/"provenance.json").write_text(json.dumps({"game":"draftosaurus","created":datetime.now(timezone.utc).isoformat(),"license_notes":"See source pages; candidate color mapping matches current game code. Triceratops/plesiosaur/pterodactyl extracted from comparison diagrams. The pterodactyl derivative is distributed under CC BY-SA 3.0, with credit to Matt Martyniuk; other files retain their source permissions. Final shape and small-scale readability require visual review.","assets":report},indent=2),encoding="utf-8")
    print("CANDIDATES",sum(r["status"]=="candidate" for r in report),"/",len(report),flush=True)
    if any(r["status"]!="candidate" for r in report):raise SystemExit(1)
if __name__=="__main__":main()
