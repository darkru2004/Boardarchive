"""Draftosaurus PART 3. Reuse CC0 raster textures and tree sprites; no generative art."""
import base64, hashlib, io, json, math, random, tempfile, urllib.request
from pathlib import Path, PurePosixPath
from PIL import Image, ImageOps, ImageFilter, ImageDraw
import numpy as np
import py7zr

OUT=Path("draftosaurus-boards")
N=1200
SOURCES=[
 ("grass","https://opengameart.org/content/grass-textureseamless-2d","https://opengameart.org/sites/default/files/tileable_grass_00.png","surfacecurve","grass.png"),
 ("water","https://opengameart.org/content/seamless-water-tiles","https://opengameart.org/sites/default/files/light_water_0.jpg","Hazmat Harry","water.jpg"),
 ("trees","https://opengameart.org/content/trees-top-down-fake-shadow","https://opengameart.org/sites/default/files/trees_192rez_topDown_png.7z","Prime_8","trees.7z"),
]
def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; BoardArchive asset reuse; +https://github.com/darkru2004/Boardarchive)","Accept":"*/*"})
    with urllib.request.urlopen(req,timeout=30) as r:
        data=r.read(10_000_001)
        if len(data)>10_000_000:raise ValueError("oversized source")
        return data
def tiled(im,size):
    tile=ImageOps.fit(im.convert("RGB"),(size,size))
    a=np.asarray(tile)
    return np.tile(a,(math.ceil(N/size),math.ceil(N/size),1))[:N,:N]
def lumtex(im,size):
    v=tiled(im,size).astype(float).mean(2)
    return np.clip((v-np.median(v))/max(8,v.std()),-2.3,2.3)
def smooth(a,sigma):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a,0,1)*255)).filter(ImageFilter.GaussianBlur(sigma))).astype(float)/255
def tint(gray,base,amp):
    return np.clip(np.asarray(base)[None,None,:]+gray[:,:,None]*amp,0,255)
def readtrees(data):
    with tempfile.TemporaryDirectory() as temp:
        with py7zr.SevenZipFile(io.BytesIO(data)) as archive:
            names=archive.getnames()
            if len(names)>1000 or any(PurePosixPath(n).is_absolute() or ".." in PurePosixPath(n).parts or "\\" in n for n in names):raise ValueError("unsafe archive")
            archive.extractall(temp)
        result=[]
        for p in sorted(Path(temp).rglob("*.png")):
            im=Image.open(p).convert("RGBA")
            if not im.getbbox():continue
            im=im.crop(im.getbbox())
            a=np.asarray(im).astype(float)
            opaque=a[:,:,3]>180
            if opaque.sum()<400:continue
            r,g,b=np.moveaxis(a[:,:,:3],-1,0)
            green=((g>r*1.08)&(g>b*1.08)&opaque).sum()/opaque.sum()
            if green>.22:result.append((p.name,im,green))
        if not result:raise ValueError("no green topdown tree sprites")
        return sorted(result,key=lambda x:-x[2])[:12]
def tree_tint(im,winter):
    a=np.array(im).astype(float)
    rgb=a[:,:,:3];gray=rgb.mean(2)
    if winter:
        # Snow catches canopy highlights; shadow alpha preserved.
        snow=np.clip((gray-35)/120,0,1)*.80+.16
        base=np.stack([gray*.48+30,gray*.68+43,gray*.61+50],axis=2)
        rgb=base*(1-snow[:,:,None])+np.array([232,240,236])*snow[:,:,None]
    else:
        rgb=rgb*.72+np.array([24,34,11])
    a[:,:,:3]=np.clip(rgb,0,255)
    return Image.fromarray(a.astype(np.uint8),"RGBA")
def terrain(grass,water,trees,winter):
    y,x=np.indices((N,N),dtype=float)
    # Core board: (344 - 54 - 8)/2 = 141 logical units per land side.
    # River col x=145..199 (42.15..57.85%). Keep continuous and within this corridor.
    center=600+11*np.sin(y/145)+5*np.sin(y/57)
    half=83+5*np.cos(y/116)
    d=np.abs(x-center)-half
    river=smooth(d<0,2)
    bank=smooth(d<12,2)
    # Broad forest-to-meadow transitions, not functional slots.
    f=(y<390)|((x<600)&(y<785))
    forest=smooth(f,57)
    tex=lumtex(grass,340)
    broad=4*np.sin(x/173)*np.cos(y/209)+3*np.cos((x+y)/115)
    if winter:
        meadow=tint(tex,[211,224,209],4.5)
        woods=tint(tex,[166,192,172],6)
        shore=[196,214,213]
        water_rgb=tint(lumtex(water,365),[87,150,168],8.0)
    else:
        meadow=tint(tex,[183,197,131],7)
        woods=tint(tex,[120,162,96],8)
        shore=[181,194,139]
        water_rgb=tint(lumtex(water,365),[79,155,169],9)
    land=meadow*(1-forest[:,:,None])+woods*forest[:,:,None]+broad[:,:,None]
    land=land*(1-bank[:,:,None])+np.array(shore)*bank[:,:,None]
    land=land*(1-river[:,:,None])+water_rgb*river[:,:,None]
    rim=np.clip((8-d)/12,0,1)*np.clip((d+8)/9,0,1)*.15
    land=land*(1-rim[:,:,None])+np.array([235,241,218])*rim[:,:,None]
    board=Image.fromarray(np.uint8(np.clip(land,0,255))).convert("RGBA")
    rng=random.Random(26751)
    spots=[]
    # Trees only on periphery and bank-side margins. Keep play area open.
    for side in (-1,1):
        for i in range(20):
            cy=24+i*59+rng.randint(-12,12)
            if cy>1180:continue
            cx=(rng.randint(12,53) if side<0 else N-rng.randint(12,53))
            if cy<390 or side<0 and cy<785 or i%4==0:
                spots.append((cx,cy,rng.randint(65,115)))
        for i in range(16):
            cy=30+i*74+rng.randint(-14,14)
            cx=(rng.randint(438,482) if side<0 else rng.randint(718,762))
            if cy<390 or side<0 and cy<785 or i%5==0:
                spots.append((cx,cy,rng.randint(56,88)))
    for i in range(12):
        cx=35+i*100+rng.randint(-15,15)
        if abs(cx-600)>148:spots.append((cx,rng.randint(6,39),rng.randint(65,105)))
    for cx,cy,size in spots:
        name,im,_=trees[rng.randrange(len(trees))]
        tile=tree_tint(im,winter)
        tile.thumbnail((size,size),Image.Resampling.LANCZOS)
        tile=tile.rotate(rng.randrange(360),Image.Resampling.BICUBIC,expand=True)
        board.alpha_composite(tile,(int(cx-tile.width/2),int(cy-tile.height/2)))
    # Restore water on top of peripheral tree spill, keeping the logical river clear.
    board=Image.composite(Image.fromarray(np.uint8(np.clip(water_rgb,0,255))).convert("RGBA"),board,Image.fromarray(np.uint8(river*255)))
    return board.convert("RGB"),len(spots)
def main():
    OUT.mkdir(exist_ok=True);(OUT/"png").mkdir(exist_ok=True);(OUT/"sources").mkdir(exist_ok=True)
    records=[];data={}
    for key,page,url,author,filename in SOURCES:
        blob=fetch(url);data[key]=blob;(OUT/"sources"/filename).write_bytes(blob)
        records.append({"id":key,"author":author,"source_page":page,"source_url":url,"license":"CC0-1.0","license_url":"https://creativecommons.org/publicdomain/zero/1.0/","sha256":hashlib.sha256(blob).hexdigest()})
        print("SOURCE",key,len(blob),flush=True)
    grass=Image.open(io.BytesIO(data["grass"]));water=Image.open(io.BytesIO(data["water"]));trees=readtrees(data["trees"])
    print("TREE_SELECTION",[t[0] for t in trees],flush=True)
    outputs=[];preview=Image.new("RGB",(1000,500))
    for i,winter in enumerate((False,True)):
        key="board-winter" if winter else "board-summer"
        im,count=terrain(grass,water,trees,winter)
        file=OUT/"png"/(key+".png");im.save(file,optimize=True)
        assert im.size==(1200,1200) and im.mode=="RGB"
        a=np.asarray(im);assert a[:,580:620,2].mean()>a[:,580:620,0].mean()+25
        outputs.append({"id":key,"size":[1200,1200],"sha256":hashlib.sha256(file.read_bytes()).hexdigest(),"tree_count":count})
        preview.paste(im.resize((500,500),Image.Resampling.LANCZOS),(i*500,0))
        print("BOARD",key,"OK",count,flush=True)
    preview.save(OUT/"preview.jpg",quality=86)
    (OUT/"provenance.json").write_text(json.dumps({"game":"draftosaurus","part":3,"sources":records,"tree_files":[t[0] for t in trees],"outputs":outputs,"modifications":"Tiling, recolor, smooth forest gradients, river masking, sprite placement and snow recolor. Same layout seed for both seasons. No gameplay slots, lines, marks, numbers or text. Composite artwork, not official original boards."},indent=2),encoding="utf-8")
    buf=io.BytesIO();preview.resize((768,384),Image.Resampling.LANCZOS).save(buf,format="JPEG",quality=75)
    enc=base64.b64encode(buf.getvalue()).decode("ascii")
    for j in range(0,len(enc),2000):print("PREVIEW64 "+enc[j:j+2000],flush=True)
    print("BOARDS 2 / 2",flush=True)
if __name__=="__main__":main()
