"""PART 4–6: CC0 terrain/texture composition and typeset logo. Cover deliberately excluded."""
import base64, hashlib, importlib.util, io, json, math, random, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

spec=importlib.util.spec_from_file_location("base_art",Path(__file__).with_name("draftosaurus-reuse-board.py"))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
OUT=Path("draftosaurus-precover")
def tex(im,w,h,tile):
    a=np.asarray(ImageOps.fit(im.convert("RGB"),(tile,tile)),dtype=float).mean(2)
    a=np.tile(a,(math.ceil(h/tile),math.ceil(w/tile)))[:h,:w]
    return np.clip((a-np.median(a))/max(7,a.std()),-2.5,2.5)
def color(t,c,amp):return np.clip(np.array(c)[None,None,:]+t[:,:,None]*amp,0,255)
def blend(a,b,m):return a*(1-m[:,:,None])+b*m[:,:,None]
def soft(m,r=2):
    return np.asarray(Image.fromarray(np.uint8(np.clip(m,0,1)*255)).filter(ImageFilter.GaussianBlur(r)),dtype=float)/255
def pil(a):return Image.fromarray(np.uint8(np.clip(a,0,255))).convert("RGBA")
def addtrees(im,trees,spots,seed):
    rng=random.Random(seed)
    for x,y,size in spots:
        _,t,_=rng.choice(trees);t=base.tree_tint(t,False)
        t.thumbnail((size,size),Image.Resampling.LANCZOS)
        t=t.rotate(rng.randrange(360),Image.Resampling.BICUBIC,expand=True)
        im.alpha_composite(t,(round(x-t.width/2),round(y-t.height/2)))
    return im
def marina(grass,water,trees,fork):
    w,h=1200,500 if fork else 260;y,x=np.indices((h,w),dtype=float)
    # Broad natural water landscape, not game links or bridge markers.
    if fork:
        main=125+np.clip((x-130)/420,0,1)*245+15*np.sin(x/170)
        dm=np.abs(y-main)-77
        top=125-17*np.sin(x/120)
        db=np.maximum(np.abs(y-top)-62,(x-560)*.82)
        d=np.minimum(dm,db)
    else:d=np.abs(y-(130+12*np.sin(x/142)))-75
    land=color(tex(grass,w,h,340),[160,186,119],7)
    bank=color(tex(grass,w,h,340),[190,197,145],5)
    liquid=color(tex(water,w,h,365),[73,153,171],9)
    m=soft(d<0,2);b=soft(d<12,2)
    a=blend(blend(land,bank,b),liquid,m)
    im=pil(a);rng=random.Random(671)
    spots=[]
    for i in range(22):
        cx=20+i*55+rng.randint(-15,15)
        for cy in (rng.randint(12,35),h-rng.randint(12,35)):
            if 0<=cx<w and d[cy,cx]>18:spots.append((cx,cy,rng.randint(48,82)))
    im=addtrees(im,trees,spots,771)
    im=Image.composite(pil(liquid),im,Image.fromarray(np.uint8(m*255)))
    return im.convert("RGB")
def aerial(grass,rock,trees,variant):
    w,h=1200,540;y,x=np.indices((h,w),dtype=float);X=x/w;Y=y/h
    # Low-frequency terrain height with broad mountain shoulders. No functional geometry.
    centers=[(.21,.17,.27,.28,1.0),(.52,.33,.32,.43,.8),(.83,.18,.24,.3,.9)]
    if variant=="b":centers=[(.18,.18,.25,.33,.94),(.46,.25,.26,.40,1.02),(.86,.45,.27,.43,.88)]
    elev=np.zeros_like(X)
    for cx,cy,sx,sy,amp in centers:
        elev+=amp*np.exp(-((X-cx)/sx)**2-((Y-cy)/sy)**2)
    elev=(elev-elev.min())/(elev.max()-elev.min())
    ridge=.045*np.sin(X*29+Y*11)+.025*np.sin(X*53-Y*22)
    elevation=np.clip(elev+ridge,0,1)
    gy,gx=np.gradient(elevation)
    shade=np.clip((-gx-gy)*500,-20,20)
    g=color(tex(grass,w,h,340),[157,181,116],6)
    r=color(tex(rock,w,h,480),[157,149,132],11)
    snow=color(tex(rock,w,h,480),[205,205,188],5)
    a=blend(g,r,soft(np.clip((elevation-.30)*2.6,0,1),8))
    a=blend(a,snow,soft(np.clip((elevation-.76)*2.0,0,1),8))
    a+=shade[:,:,None]
    im=pil(a);rng=random.Random(113 if variant=="a" else 114)
    spots=[]
    for i in range(24):
        cx=20+i*49+rng.randint(-10,10);cy=h-rng.randint(12,55)
        if 0<=cx<w:spots.append((cx,cy,rng.randint(46,77)))
    return addtrees(im,trees,spots,551).convert("RGB")
def felt(data):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names=[n for n in z.namelist() if n.lower().endswith(("_color.jpg","_color.jpeg","_color.png"))]
        if not names:raise ValueError("Fabric034 Color map missing")
        im=Image.open(io.BytesIO(z.read(names[0]))).convert("RGB")
    a=tex(im,1280,1280,1024)
    return pil(color(a,[29,65,49],3.8)).convert("RGB"),names[0]
def logo():
    w,h=1536,512
    im=Image.new("RGBA",(w,h));d=ImageDraw.Draw(im)
    path="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    text="DRAFTOSAURUS";f=ImageFont.truetype(path,180)
    while d.textbbox((0,0),text,font=f,stroke_width=9)[2]>w-110:
        f=ImageFont.truetype(path,f.size-2)
    box=d.textbbox((0,0),text,font=f,stroke_width=9)
    x=(w-(box[2]-box[0]))/2-box[0];y=(h-(box[3]-box[1]))/2-box[1]
    for depth in range(13,0,-1):
        d.text((x+depth*.4,y+depth),text,font=f,fill="#263b29",stroke_width=11,stroke_fill="#263b29")
    d.text((x,y),text,font=f,fill="#f4d584",stroke_width=9,stroke_fill="#34533b")
    d.text((x,y-1),text,font=f,fill="#f4d584",stroke_width=2,stroke_fill="#ffeab0")
    return im
def main():
    (OUT/"png").mkdir(parents=True,exist_ok=True);(OUT/"sources").mkdir(exist_ok=True)
    data={};records=[];outputs=[]
    sources=base.SOURCES+[
      ("rock","https://opengameart.org/content/simple-stylized-seamless-rock-or-stone-texture","https://opengameart.org/sites/default/files/rock_seemless_color_0.png","Feraly","rock.png"),
      ("felt","https://ambientcg.com/view?id=Fabric034","https://ambientcg.com/get?file=Fabric034_1K-JPG.zip","ambientCG","Fabric034_1K-JPG.zip")]
    for key,page,url,author,filename in sources:
        blob=base.fetch(url);data[key]=blob;(OUT/"sources"/filename).write_bytes(blob)
        records.append(dict(id=key,source_page=page,source_url=url,author=author,license="CC0-1.0",license_url="https://creativecommons.org/publicdomain/zero/1.0/",sha256=hashlib.sha256(blob).hexdigest()))
        print("SOURCE",key,len(blob),flush=True)
    grass=Image.open(io.BytesIO(data["grass"]));water=Image.open(io.BytesIO(data["water"]));rock=Image.open(io.BytesIO(data["rock"]));trees=base.readtrees(data["trees"])
    bg,fabricfile=felt(data["felt"])
    assets=[
      ("marina-fork",marina(grass,water,trees,True),(1200,500)),
      ("marina-straight",marina(grass,water,trees,False),(1200,260)),
      ("aerial-a",aerial(grass,rock,trees,"a"),(1200,540)),
      ("aerial-b",aerial(grass,rock,trees,"b"),(1200,540)),
      ("bg",bg,(1280,1280)),("logo",logo(),(1536,512))]
    preview=Image.new("RGB",(1000,960),"#e9e0cb");draw=ImageDraw.Draw(preview)
    for i,(key,im,size) in enumerate(assets):
        assert im.size==size and im.mode==("RGBA" if key=="logo" else "RGB")
        if key=="logo":assert im.getpixel((0,0))[3]==0 and im.getbbox()
        p=OUT/"png"/(key+".png");im.save(p,optimize=True)
        outputs.append(dict(id=key,size=size,mode=im.mode,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
        t=im.copy();t.thumbnail((480,280),Image.Resampling.LANCZOS)
        xx=i%2*500+(500-t.width)//2;yy=i//2*320+(290-t.height)//2
        preview.paste(t,(xx,yy),t if t.mode=="RGBA" else None)
        draw.text((i%2*500+14,i//2*320+297),key,fill="#244438")
        print("ASSET",key,"OK",size,flush=True)
    preview.save(OUT/"preview.jpg",quality=88)
    (OUT/"provenance.json").write_text(json.dumps(dict(game="draftosaurus",sources=records,outputs=outputs,tree_files=[t[0] for t in trees],fabric_file=fabricfile,modifications="CC0 terrain masks, texture tiling, recolor, tree sprite placement, mountain shading; custom typeset logo with system DejaVu Sans Bold (no font file distributed). No rule marks or gameplay geometry. Cover not produced."),indent=2),encoding="utf-8")
    buf=io.BytesIO();preview.resize((750,720),Image.Resampling.LANCZOS).save(buf,format="JPEG",quality=76)
    enc=base64.b64encode(buf.getvalue()).decode("ascii")
    for j in range(0,len(enc),2000):print("PREVIEW64 "+enc[j:j+2000],flush=True)
    print("ASSETS 6 / 6",flush=True)
if __name__=="__main__":main()
