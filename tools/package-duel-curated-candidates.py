import pathlib,json,io,time,urllib.request,urllib.parse,hashlib,re
from PIL import Image,ImageOps,ImageDraw
out=pathlib.Path("duel-curated-output");out.mkdir(exist_ok=True)
queries={
"clay-pool":["Brickmakers Getting Water from a Pool Tomb of Rekhmire"],
"clay-pit":["ancient clay extraction painting","clay quarry brickmaking illustration"],
"quarry":["ancient stone quarry workers engraving","Egyptian quarrying stone illustration"],
"stone-pit":["stone quarry painting 19th century","marble quarry workers engraving"],
"glassworks":["ancient Egyptian glass making illustration","glassmakers workshop historical engraving"],
"press":["papyrus making ancient Egypt illustration","papyrus manufacture engraving"],
"stable":["Roman stable reconstruction","ancient horse stable painting"],
"apothecary":["ancient Greek physician relief","Hippocrates painting medicine"],
"scriptorium":["Roman scribe scroll fresco","ancient scribe writing painting"],
"pharmacist":["ancient medicinal herbs illustration Dioscorides","Dioscorides painting manuscript"],
"stone-reserve":["ancient stone masonry blocks construction","stone yard historic engraving"],
"wood-reserve":["timber yard historical engraving","wood merchant painting"],
"sawmill":["Roman sawmill reconstruction","water powered sawmill engraving"],
"brickyard":["Brickmakers Tomb of Rekhmire MET DT10882"],
"drying-room":["papyrus making illustration Egypt","Egyptian papyrus sheets drying"],
"horse-breeders":["ancient Greek horse groom vase painting","Roman horse breeding mosaic"],
"archery-range":["ancient Persian archers relief","Greek archer vase painting"],
"parade-ground":["Roman soldiers relief marching","Roman legion training illustration"],
"library":["ancient Roman library reconstruction","ancient library scrolls painting"],
"dispensary":["Greek physician patient relief","ancient Roman medical surgery fresco"],
"laboratory":["ancient alchemist workshop painting","alchemy laboratory historical painting"],
"customs-house":["ancient Roman port warehouse reconstruction","Roman customs building reconstruction"],
"brewery":["ancient Egyptian brewing tomb painting","Egyptian brewery model"],
"courthouse":["ancient Roman basilica reconstruction drawing","Basilica Julia reconstruction"],
"arsenal":["ancient Roman weapons armour display","Roman military equipment illustration"],
"circus":["Circus Maximus by Jean Léon Gérôme"],
"study":["ancient philosopher writing painting","Roman scholar scroll fresco"],
"university":["ancient Greek philosophers painting","School of Athens fresco"],
"observatory":["ancient Greek astronomy painting","astronomers antique illustration"],
"chamber-of-commerce":["ancient Roman market painting","A Roman Flower Market Alma Tadema"],
"armory":["ancient Greek armour weapons illustration","Roman weapons armour historical engraving"],
"lighthouse":["ancient Roman lighthouse reconstruction","Tower of Hercules ancient reconstruction"],
"palace":["Domus Aurea reconstruction drawing","ancient Roman imperial palace painting"],
"town-hall":["Roman curia reconstruction","ancient Roman civic basilica illustration"],
"merchants-guild":["Alma Tadema wine shop","ancient Roman merchants painting"],
"magistrates-guild":["Roman magistrate relief","Roman senators assembly painting"],
"scientists-guild":["ancient Greek scholars painting","Archimedes painting"],
"tacticians-guild":["ancient Roman generals council painting","Roman military council relief"],
"builders-guild":["ancient builders painting reconstruction","Craftsmen at work in Rekhmire"],
"moneylenders-guild":["Roman banker relief","ancient money changer painting"]
}
ua="BoardArchive personal art study (https://github.com/darkru2004/Boardarchive)"
def get(url,limit=25000000):
 for a in range(3):
  try:
   req=urllib.request.Request(url,headers={"User-Agent":ua})
   with urllib.request.urlopen(req,timeout=22) as f:return f.read(limit)
  except Exception as e:
   if getattr(e,"code",0)==404 or a==2:raise
   time.sleep(max(12*(a+1),30 if getattr(e,"code",0)==429 else 0))
def search(q):
 args={"action":"query","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":8,"prop":"imageinfo","iiprop":"url|size|mime","iiurlwidth":700,"format":"json"}
 return sorted(json.loads(get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(args))).get("query",{}).get("pages",{}).values(),key=lambda x:x.get("index",999))
manifest={}
sheet=Image.new("RGB",(720,125*len(queries)),"#29231c");d=ImageDraw.Draw(sheet)
for row,(id,qs) in enumerate(queries.items()):
 seen=set();found=[]
 for q in qs:
  try: pages=search(q)
  except Exception as e:print(id,"search error",e,flush=True);continue
  for p in pages:
   info=p.get("imageinfo",[{}])[0]
   if p.get("pageid") in seen or info.get("mime") not in ("image/jpeg","image/png","image/webp") or min(info.get("width",0),info.get("height",0))<260:continue
   seen.add(p["pageid"])
   if re.search(r"\b(map|logo|flag|floorplan|stamp|diagram|diagramme)\b",p["title"],re.I):continue
   try:
    raw=get(info.get("thumburl") or info["url"]);im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    crop=ImageOps.fit(im,(600,600),method=Image.Resampling.LANCZOS)
    path=out/id/(str(len(found)+1)+".jpg");path.parent.mkdir(exist_ok=True);crop.save(path,quality=94)
    Image.open(path).verify()
    x=180+len(found)*135;y=row*125;sheet.paste(crop.resize((114,114)),(x,y))
    found.append({"file":str(path.relative_to(out)),"title":p["title"],"source":info.get("descriptionurl"),"query":q})
    if len(found)>=4:break
   except Exception as e:print(id,p["title"],str(e),flush=True)
  if len(found)>=4:break
 manifest[id]=found;d.text((4,row*125+6),id,fill="white")
 print(id,len(found),flush=True)
 time.sleep(2)
 (out/"sources.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
for i in range(0,len(queries),10):sheet.crop((0,i*125,720,min(i+10,len(queries))*125)).save(out/("preview-"+str(i//10+1)+".jpg"),quality=90)
print("RESULT",sum(bool(x) for x in manifest.values()),len(queries),flush=True)
