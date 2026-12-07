import pathlib,json,io,time,urllib.request
from PIL import Image,ImageOps,ImageDraw
from concurrent.futures import ThreadPoolExecutor
sources={"glassworks":"https://historyrise.com/wp-content/uploads/2023/12/Glassmaking.jpg","press":"https://api.qalam.global/storage/media/232ce4f3-60fc-48d7-b5b2-6f8d59034e1c/lead_img.jpg","stable":"https://i.pinimg.com/736x/40/8d/86/408d8624747171397e31b138e091fad2.jpg","scriptorium":"https://history-uncovered.com/images/herodotus-the-father-of-history-who-believed-in-winged-snakes.jpg","stone-reserve":"https://images.squarespace-cdn.com/content/v1/67d20fce28210702b779a752/c0e05625-d099-46b6-93a4-97ecaa69d7a8/3.jpg?format=750w","wood-reserve":"https://kulturologia.ru/files/u22291/2229164354.jpg","drying-room":"https://historyrise.com/wp-content/uploads/2023/12/Pressing-and-Drying-the-Papyrus-Sheets.jpg","library":"https://bibliotecascolladovillalba.org/aula/uploads/1bd048e4d57ae7c8a9e4914e5defc7ce.webp","customs-house":"https://www.ostia-antica.org/dict/topics/severan-emperors/images/antonine-warehouse.jpg","arsenal":"https://cdn.shopify.com/s/files/1/0701/7260/6685/files/P0183_-_21.webp?v=1776118271","study":"https://static.wixstatic.com/media/a11ace_19660d0e95294575b8398a1f3fc77655~mv2.png","university":"https://images.squarespace-cdn.com/content/v1/57125c2c2b8dde54a34b537f/08faccf7-10eb-426d-9cfe-5e07e997b04a/image_2025-03-19_012141046.png?format=1000w","observatory":"https://imagepphcloud.thepaper.cn/pph/image/160/942/167.jpg","armory":"https://www.roman-britain.co.uk/wp-content/uploads/2024/02/Weapons-of-a-Roman-Legionary.webp","lighthouse":"https://images-bonnier.imgix.net/files/his/production/2023/04/11135622/oldtidens-house-of-dragons-alexandria.jpg?auto=format%2Ccompress&q=90&w=1200","palace":"https://www.apriana.nl/afbeeldingen/Situs/Rome/Palatijn28.JPG","scientists-guild":"https://cb0ab5e03d.clvaw-cdnwnd.com/d8bdf97eeab3cba1833911b0d005b803/200002486-468034681a/ChatGPT%20Image%2016%20jun%202025%2C%2011_08_07.png","tacticians-guild":"https://kartinkof.club/uploads/posts/2023-05/1683446403_kartinkof-club-p-rimskie-kartinki-48.jpg"}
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
