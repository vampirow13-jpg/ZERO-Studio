"""Build original RedCon procedural assets; runtime uses rendered files, not generator. CC0."""
from pathlib import Path
import hashlib,json, math, random, io, wave,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image,ImageDraw
BASE=Path(__file__).resolve().parents[1]; OUT=BASE/'content';OUT.mkdir(exist_ok=True)
manifest=[]
def save(gr,i,name,ru,ext,b):
  folder=OUT/gr;folder.mkdir(exist_ok=True); file=folder/(f'{i:03d}-'+name+'.'+ext);file.write_bytes(b)
  return {'id':gr+'-'+str(i),'group':gr,'name':name.replace('-',' ').title()+' '+str(i+1),'ru':ru+' '+str(i+1),'path':str(file.relative_to(OUT)),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'license':'CC0-1.0','author':'RedCon procedural art & composition','source':'tools/build_content.py'}
palettes=['#FFB58D #DA514C #432B50 #FFDF91','#BED5FF #5A70C9 #30284A #F4BAC6','#C3EFDD #41AA98 #123646 #FFDE89','#FFF1BB #E79842 #663342 #FBE4DD','#DAD0FE #9A72D5 #322A45 #BDEDDD']
stamp=[('spark','Звезда'),('pin','Метка'),('bubble','Реплика'),('arrow','Стрелка'),('leaf','Лист'),('sunrise','Рассвет'),('music','Нота'),('orbit','Орбита'),('heart','Сердце'),('bolt','Молния'),('tickets','Билет'),('moon','Луна'),('camera','Камера'),('mountain','Горы'),('badge','Медаль'),('film','Плёнка'),('flame','Огонь'),('flower','Цветок'),('droplet','Капля'),('play','Плеер')]
def sticker(i):
  rng=random.Random(i+711);k=i%20;name,ru=stamp[k];a,b,c,e=palettes[(i//20)%5].split()
  im=Image.new('RGBA',(256,256));d=ImageDraw.Draw(im);w=6
  def poly(pts,col=a):
    d.polygon(pts,fill=col);d.line(pts+[pts[0]],fill=c,width=w,joint='curve')
  def ell(box,col=a):d.ellipse(box,fill=col,outline=c,width=w)
  def box(bounds,r,col):d.rounded_rectangle(bounds,radius=r,fill=col,outline=c,width=w)
  R=rng.randint(80,96); n=4+(i//100)%5; cx=cy=128
  if k==0:poly([(cx+math.cos(-math.pi/2+j*math.pi/n)*(R if j%2==0 else R*.42),cy+math.sin(-math.pi/2+j*math.pi/n)*(R if j%2==0 else R*.42)) for j in range(2*n)])
  elif k==1:poly([(64,120),(192,120),(128,226)]);ell((61,32,195,166));ell((104,76,152,124),b)
  elif k==2:poly([(76,153),(69,211),(132,167)]);box((35,54,221,167),34,a);[ell((67+j*43,100,80+j*43,113),b) for j in range(3)]
  elif k==3:poly([(34,96),(143,96),(143,50),(225,128),(143,210),(143,161),(34,161)])
  elif k==4:poly([(45,181),(61,111),(99,72),(205,48),(193,145),(164,186),(97,202)]);d.line((54,200,172,81),fill=c,width=6);d.line((104,150,108,108),fill=c,width=4)
  elif k==5:ell((64,54,192,183),e);poly([(27,155),(90,116),(154,169),(197,120),(230,159),(222,202),(34,203)],b)
  elif k==6:poly([(100,59),(206,36),(204,163),(184,166),(183,75),(118,89),(120,184),(99,187)]);ell((63,160,121,203),b);ell((148,139,206,180),b)
  elif k==7:ell((61,59,199,198));d.arc((20,89,236,172),0,330,fill=c,width=10);ell((196,98,219,121),e)
  elif k==8:
    pts=[]
    for j in range(120):
      v=2*math.pi*j/120;pts.append((128+5.8*16*math.sin(v)**3,122-5.8*(13*math.cos(v)-5*math.cos(2*v)-2*math.cos(3*v)-math.cos(4*v))))
    poly(pts,b)
  elif k==9:poly([(133,29),(54,141),(113,141),(91,224),(207,98),(146,98),(169,29)])
  elif k==10:box((35,70,221,186),17,a);d.line((80,75,80,181),fill=b,width=7);d.line((100,110,192,110),fill=c,width=7);d.line((100,143,161,143),fill=c,width=5)
  elif k==11:ell((42,38,213,205),a);d.ellipse((105,14,236,147),fill=(0,0,0,0));ell((177,55,188,66),e)
  elif k==12:box((49,78,212,187),20,a);box((76,55,121,85),8,b);ell((95,93,167,165),b);ell((113,112,149,148),e)
  elif k==13:poly([(25,195),(103,58),(154,135),(181,91),(231,195)],b);poly([(76,104),(102,58),(127,96),(110,89),(100,104),(91,90)],e)
  elif k==14:poly([(79,140),(151,143),(159,223),(124,196),(82,218)],b);ell((51,27,198,173));ell((80,54,171,146),e)
  elif k==15:box((33,59,223,197),12,a);box((61,89,196,167),5,b);[d.rectangle((51+28*j,70,65+28*j,79),fill=c) for j in range(6)];[d.rectangle((51+28*j,177,65+28*j,186),fill=c) for j in range(6)]
  elif k==16:poly([(66,198),(44,151),(69,93),(84,115),(126,30),(146,96),(169,68),(203,146),(190,192),(148,213),(102,212)],b);poly([(94,173),(127,119),(130,150),(151,132),(165,172),(145,198),(114,198)],e)
  elif k==17:
    for j in range(n+2):
      t=math.tau*j/(n+2);x=128+53*math.cos(t);y=128+53*math.sin(t);ell((x-31,y-31,x+31,y+31),a)
    ell((98,98,158,158),e)
  elif k==18:poly([(128,25),(72,107),(53,150),(63,184),(88,208),(130,220),(171,205),(195,169),(191,135),(168,93)]);d.arc((70,106,166,199),80,180,fill=e,width=9)
  else:box((39,54,217,204),34,b);poly([(103,91),(163,129),(103,170)],e)
  for j in range(3):
    x=rng.choice([31,203])+rng.randint(-7,11);y=rng.choice([32,207])+rng.randint(-7,13);r=rng.randint(3,9);d.polygon([(x,y-r),(x+r*.55,y),(x,y+r),(x-r*.55,y)],fill=e)
  im=im.rotate(rng.uniform(-8,8),Image.Resampling.BICUBIC).resize((160,160),Image.Resampling.LANCZOS);buf=io.BytesIO();im.save(buf,format='PNG');return save('stickers',i,name,ru,'png',buf.getvalue())
def wav(x,sr):
  buf=io.BytesIO()
  with wave.open(buf,'wb') as f:f.setparams((1,2,sr,0,'NONE',''));f.writeframes(np.asarray(np.clip(x,-1,1)*32767,'<i2').tobytes())
  return buf.getvalue()
sf=[('click','Щелчок'),('knock','Удар'),('riser','Подъём'),('drop','Спад'),('hush','Шорох'),('chime','Звон'),('sweep','Свист'),('ping','Сигнал'),('bell','Колокол'),('steam','Пар'),('pluck','Щипок'),('glass','Стекло')]
def sfx(i):
  k=i%len(sf);r=np.random.default_rng(i+313);sr=24000;D=r.uniform(.23,.8)*(2 if k in (2,4,9) else 1);t=np.arange(int(sr*D))/sr;u=t/D;hz=r.uniform(140,800);f=np.pi*2*hz*t
  sig=[np.sin(f*(1-.4*u))*np.exp(-35*u)+.3*r.normal(0,1,len(t))*np.exp(-90*u),np.sin(f*.45)*np.exp(-12*u)+.2*np.sin(f*2.31)*np.exp(-25*u),np.sin(f*(.35+1.6*u))*(u**1.3),np.sin(f*(1.3-.6*u))*np.exp(-4*u),np.convolve(r.normal(0,1,len(t)),[.25]*4,'same')*np.sin(np.pi*u)**1.5,np.sin(f)+.55*np.sin(f*1.498)+.22*np.sin(f*3),np.sin(f*(1+.08*np.sin(u*np.pi*3)))*np.sin(np.pi*u),np.sin(f*1.8)+.18*np.sin(f*3.6),np.sin(f)+.65*np.sin(f*2.706)*np.exp(-4*u),np.diff(r.normal(0,1,len(t)+1))*np.sin(np.pi*u),np.sin(f)+.52*np.sin(f*2)*np.exp(-8*u)+.3*np.sin(f*3)*np.exp(-10*u),np.sin(2*f)+.45*np.sin(f*3.55)+.21*np.sin(f*6.76)][k]
  if k in (5,7,8,10,11):sig*=np.exp(-5*u)
  sig*=np.minimum(1,t/.003)*np.minimum(1,(D-t)/.025);sig*=.74/max(.01,np.max(np.abs(sig)));return save('sounds',i,*sf[k],'wav',wav(sig,sr))
mstyles=[('harbor','Гавань'),('nocturne','Ноктюрн'),('orbit','Орбита'),('sundial','Солнечные часы'),('steps','Шаги'),('prism','Призма'),('reeds','Камыш'),('lantern','Фонарь'),('lighthouse','Маяк'),('maple','Клён')]
def music(i):
  sr=22050;r=np.random.default_rng(i+1987);style=i%10;beat=60/(74+(i*13)%55);bars=4;D=bars*4*beat;out=np.zeros(round(sr*D));root=45+(i*7)%13; minor=style in (1,3,6,8);scale=[0,2,3 if minor else 4,5,7,8 if minor else 9,10 if minor else 11]
  prog=[0]+list(r.choice([1,2,3,4,5],3,replace=False));mot=r.choice(5,8);voice=(style%3);swing=.08*(style%3)
  def note(p,b,beats,level,typ):
    start=int(b*beat*sr);N=min(len(out)-start,int(beats*beat*sr))
    if N<1:return
    t=np.arange(N)/sr;ph=t*math.tau*(440*2**((p-69)/12));env=np.minimum(1,t/(.008 if typ!=2 else .09))*np.exp(-t/(beats*beat*.75))*np.minimum(1,(N/sr-t)/min(.08,N/sr*.23))
    sig=np.sin(ph)+(.2 if typ==0 else .4)*np.sin(2*ph+(.4 if typ==2 else 0))+(.08 if typ!=1 else .23)*np.sin(3*ph)+(.1 if typ==2 else 0)*np.sin(ph*1.004)
    out[start:start+N]+=level*sig*env
  for b,deg in enumerate(prog):
    def pitch(d):return root+12*(d//7)+scale[d%7]
    for j in [0,2,4]:note(pitch(deg+j)+12,b*4,3.88,.105,2)
    for j in range(4):note(pitch(deg+(4 if j==3 else 0))-12,b*4+j, .75,.26,0)
    for j,v in enumerate(mot):
      if (j+b+i)%6!=0:note(pitch(deg+int(v)+(2 if b==3 else 0))+24,4*b+j*.5+(swing if j%2 else 0),.35 if j%3 else .63,.16+.05*(j%2==0),voice)
    for j in range(8):
      start=int((b*4+j*.5)*beat*sr);N=min(int(sr*.15),len(out)-start);t=np.arange(N)/sr;hat=r.normal(0,1,N)*np.exp(-t*78)*.04
      if j%4==0:hat+=np.sin(math.tau*(45*t+.85*(1-np.exp(-30*t))))*np.exp(-t*21)*.28
      if j%4==2:hat+=r.normal(0,1,N)*np.exp(-t*66)*.1
      out[start:start+N]+=hat
  out[-int(.16*sr):]*=np.linspace(1,0,int(.16*sr));out*=.85/max(.01,np.max(np.abs(out)))
  res=subprocess.run(['ffmpeg','-loglevel','error','-y','-f','wav','-i','pipe:0','-c:a','libvorbis','-q:a','3','-f','ogg','pipe:1'],input=wav(out,sr),capture_output=True,check=True)
  return save('music',i,*mstyles[style],'ogg',res.stdout)
if __name__=='__main__':
  for n,fn in ((500,sticker),(300,sfx),(100,music)):
    with ThreadPoolExecutor(max_workers=3) as ex:manifest.extend(ex.map(fn,range(n)))
  (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')),encoding='utf8')
