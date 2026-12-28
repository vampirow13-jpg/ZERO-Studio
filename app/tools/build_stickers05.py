"""Regenerate the shipped Lucide adaptations from their included originals (Python/Pillow + Inkscape)."""
import hashlib,json,shutil,subprocess as sp,tempfile
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1];base=root/'studio_content';src=base/'licenses/Lucide-05-sources'
rows=[
('arrow-big-right','Указать вправо','Point right','Стрелки','Arrows','#ffd560'),('move-up-right','По диагонали','Up and right','Стрелки','Arrows','#40d4b2'),('scan','Уголки кадра','Frame corners','Рамки','Frames','#f6e9cd'),('frame','Направляющая рамка','Guide frame','Рамки','Frames','#7dd9fa'),('gift','Подарок','Gift','Праздники','Celebration','#fb99bc'),('party-popper','Конфетти','Confetti','Праздники','Celebration','#ffd56b'),('circle','Кольцо','Ring','Фигуры','Shapes','#4fd6c5'),('hexagon','Шестиугольник','Hexagon','Фигуры','Shapes','#a19cdc'),('bell-ring','Колокольчик · подписаться','Subscribe · bell','Подписаться','Subscribe','#94e4dc'),('badge-plus','Подписка · плашка','Subscribe · badge','Подписаться','Subscribe','#f7cd80'),('thumbs-up','Нравится · отклик','Like it','Реакции','Reactions','#ffcd72')]
with tempfile.TemporaryDirectory() as temp:
 t=Path(temp);data=[x for x in json.loads((base/'catalog.json').read_text()) if not x['id'].startswith('zero-lucide-')]
 for k,name,en,cat,ce,colour in rows:
  orig=(src/(k+'.svg')).read_bytes();(t/'art.svg').write_text(orig.decode().replace('currentColor',colour));sp.run(['inkscape',str(t/'art.svg'),'--export-width=256','--export-filename='+str(t/'art.png')],check=True,stdout=sp.DEVNULL,stderr=sp.DEVNULL);img=Image.open(t/'art.png').convert('RGBA')
  if cat=='Подписаться':
   cv=Image.new('RGBA',(510,128));g=ImageDraw.Draw(cv);g.rounded_rectangle((4,6,506,121),radius=52,fill='#18262f',outline=colour,width=4);img.thumbnail((80,80),Image.Resampling.LANCZOS);cv.alpha_composite(img,(26,23));font=ImageFont.truetype(str(root/'typefaces/golostext/regular.ttf'),42);g.text((126,66),'ПОДПИСАТЬСЯ',font=font,fill='#ffffff',anchor='lm',stroke_width=1,stroke_fill='#ffffff');img=cv
  out='stickers/zero-lucide-'+k+'.png';img.save(base/out,optimize=True);raw=(base/out).read_bytes();data.append({'id':'zero-lucide-'+k,'category':'sticker','collection':cat,'collectionEn':ce,'title':name,'titleEn':en,'path':out,'thumbnail':out,'author':'Lucide Contributors / Feather; ZERO (оформление)','license':'ISC / MIT','licenseFile':'licenses/Lucide-Feather-05.txt','source':'https://github.com/lucide-icons/lucide/blob/0.468.0/icons/'+k+'.svg','upstreamPath':'icons/'+k+'.svg','origin':'Оригинальная графика Lucide 0.468.0; раскраска, растеризация и русские подписи ZERO.','sourceSha256':hashlib.sha256(orig).hexdigest(),'width':img.width,'height':img.height,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
 (base/'catalog.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');print('Catalog includes',len(rows),'licensed vector adaptations.')
