#!/usr/bin/env python3
"""Build the NASA archival montage. Development tool only; all output is portable offline.
python tools/build_studio_demo.py <input cache>. Requires FFmpeg & Pillow.
"""
import sys,json,zipfile,urllib.request,hashlib,subprocess,os,wave,tempfile
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1]
C=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(tempfile.mkdtemp(prefix='redcon-nasa-'));C.mkdir(exist_ok=True)
O=C/'demo-media'; O.mkdir(exist_ok=True)
def cmd(*args):subprocess.run(args,check=True)
def sha(b):return hashlib.sha256(b).hexdigest()
srcs=[
 ('film','KSC_69-71212-sRGB~medium.mp4','https://images-assets.nasa.gov/video/KSC_69-71212-sRGB/KSC_69-71212-sRGB~medium.mp4','https://images.nasa.gov/details/KSC_69-71212-sRGB','NASA / Marshall Space Flight Center; 70-мм трансфер: James Bilbrey','Apollo 11 launch transfer from 70mm; 31.0–37.5 s extract, no sound; no additional speed change.'),
 ('eagle','eagle.jpg','https://assets.science.nasa.gov/content/dam/science/psd/lunar-science/2023/08/as11_44_6642.jpg','https://science.nasa.gov/resource/eagles-return/','NASA','Eagle’s Return; AS11-44-6642; reframed as a 16:9 JPG.'),
 ('earth','earth.jpg','https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/a/as11-44-6549_orig.jpg','https://science.nasa.gov/resource/apollo-11-view-of-moon-limb-with-earth-on-the-horizon/','NASA','Earth over lunar limb; AS11-44-6549; reframed as a 16:9 JPG.'),
 ('foot','foot.jpg','https://assets.science.nasa.gov/content/dam/science/psd/lunar-science/2023/09/GPN-2001-000014.jpg','https://science.nasa.gov/resource/apollo-11-bootprint/','NASA / Edwin “Buzz” Aldrin','Apollo 11 Bootprint; AS11-40-5878; reframed as a 16:9 JPG.'),
 ('radio','radio.mp3','https://www.nasa.gov/wp-content/uploads/2015/01/569462main_eagle_has_landed.mp3','https://www.nasa.gov/historical-sounds/','NASA / Apollo 11 mission communications','Eagle Has Landed; historical audio; converted to PCM 48 kHz, mono.')]
provenance={};src={}
for k,n,u,p,a,note in srcs:
 f=C/n
 if not f.exists():f.write_bytes(urllib.request.urlopen(u,timeout=45).read())
 src[k]=f;provenance[k]=dict(title=n,author=a,source=p,download=u,sourceSha256=sha(f.read_bytes()),edit=note,rights='NASA Media Usage Guidelines (US government material; no endorsement)',rightsUrl='https://www.nasa.gov/nasa-brand-center/images-and-media/')
film=O/'launch.mp4'
cmd('ffmpeg','-y','-v','error','-ss','31','-i',str(src['film']),'-an','-t','6.5','-vf','fps=24,setsar=1','-c:v','libx264','-crf','18','-preset','veryfast','-g','24','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',str(film))
def crop(k,cy,cx=.50,fac=1):
 im=Image.open(src[k]).convert('RGB');w,h=im.size;sw=min(w,h*16/9)*fac;sh=sw*9/16;x=max(0,min(w-sw,cx*w-sw/2));y=max(0,min(h-sh,cy*h-sh/2));im=im.resize((1920,1080),resample=Image.Resampling.LANCZOS,box=(x,y,x+sw,y+sh));out=O/(k+'.jpg');im.save(out,quality=92,optimize=True);return out
foot=crop('foot',.56,.54,.93);eagle=crop('eagle',.57,.50,1);earth=crop('earth',.425,.48,.82)
radio=O/'radio.wav';cmd('ffmpeg','-y','-v','error','-i',str(src['radio']),'-vn','-ar','48000','-ac','1','-c:a','pcm_s16le',str(radio))
# Design a quiet editable title sequence around the actual square film gate. The large headline is a REAL text clip.
# This separate technical annotation is switchable; not a sticker or part of NASA's source image.
W,H=1920,1080
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);mono=lambda s:ImageFont.truetype(str(ROOT/'typefaces'/'ibmplexmono'/'regular.ttf'),s)
sans=lambda s:ImageFont.truetype(str(ROOT/'typefaces'/'manrope'/'regular.ttf'),s)
cream='#e9e6d7';muted='#b0c3bb';orange='#ff935e'
d.rounded_rectangle((105,104,128,127),radius=5,fill=orange);d.text((150,100),'ПОЛЁТНЫЙ АРХИВ',font=mono(26),fill=cream)
d.line((106,157,707,157),fill='#546761',width=2)
d.text((105,361),'ЭТЮД    /    01',font=mono(27),fill=orange)
d.text((109,620),'АПОЛЛОН-11',font=sans(47),fill=cream)
d.text((109,691),'16 — 24 июля 1969',font=mono(29),fill=muted)
d.line((106,888,707,888),fill='#546761',width=2)
d.text((106,915),'01  /  04     СТАРТ',font=mono(24),fill=cream)
d.text((106,960),'70 ММ    ·    NASA / MSFC',font=mono(21),fill=muted)
plate=O/'archive-notes.png';im.save(plate,optimize=True)
provplate=dict(author='RedCon Studio',source='Editor-native original information plate; scripts/tools/build_studio_demo.py',license='CC0-1.0',note='Original layout; IBM Plex Mono / Manrope (SIL OFL). No NASA logo or mission patch.')
assets=[];paths={}
def add(k,f,name,kind,dur,w,h,credit):
 b=f.read_bytes();i=sha(b);paths[i]=f
 assets.append(dict(id=i,name=name,kind=kind,duration=dur,width=w,height=h,hasAudio=kind=='audio',credit=credit))
 return i
v=add('film',film,'01 · Старт — плёнка 70 мм.mp4','video',6500,720,720,provenance['film'])
er=add('earth',earth,'02 · Земля над Луной.jpg','image',5000,1920,1080,provenance['earth'])
ft=add('foot',foot,'03 · След на поверхности.jpg','image',5000,1920,1080,provenance['foot'])
ea=add('eagle',eagle,'04 · Возвращение Орла.jpg','image',5000,1920,1080,provenance['eagle'])
with wave.open(str(radio),'rb') as w:rdur=round(w.getnframes()*1000/w.getframerate())
au=add('radio',radio,'Радиосвязь · Орёл совершил посадку.wav','audio',rdur,0,0,provenance['radio'])
library=json.loads((ROOT/'studio_content'/'catalog.json').read_text())
sfx=next(e for e in library if e['id']=='kenney-sci-spaceenginelarge-000')
engine=add('engine',ROOT/'studio_content'/sfx['path'],'Звуковое оформление · Гул.wav','audio',5000,0,0,{k:sfx[k] for k in ['author','license','source','upstreamPath']})
notes=add('plate',plate,'Карточка фильма · подписи.png','image',5000,1920,1080,provplate)
def clip(id,track,aid,start,duration,**kw):return dict(id=id,track=track,asset=aid,start=start,duration=duration,**{'in':0,**kw})
def title(id,st,du,label,size,x,y,font,col='#faf2da'):return dict(id=id,track='t1',start=st,duration=du,kind='text',text=label,fontSize=size,x=x,y=y,fontFamily=font,color=col)
tracks=[dict(id=k,name=n,kind=t,hidden=False,muted=False,locked=False) for k,n,t in [('v1','Кинохроника','video'),('v2','Графика','video'),('t1','Титры','text'),('a1','Звук','audio')]]
clips=[
 clip('shot-liftoff','v1',v,0,3250,**{'in':750},scale=.97,x=.207),clip('shot-earth','v1',er,3250,2500,scale=1.075,keys=[dict(t=0,x=-.017,y=.002),dict(t=2500,x=.012,y=-.008)]),clip('shot-foot','v1',ft,5750,2500,scale=1.07,keys=[dict(t=0,x=.012,y=-.02),dict(t=2500,x=-.015,y=.012)]),clip('shot-eagle','v1',ea,8250,3250,scale=1.06,keys=[dict(t=0,x=-.018,y=.006),dict(t=3250,x=.014,y=-.009)]),
 clip('opening-plate','v2',notes,0,3250),title('headline',0,3250,'К Луне',154,-.315,-.034,'cormorantgaramond'),title('earth-note',3500,1800,'02   /   ЗЕМЛЯ НАД ЛУНОЙ',34,-.29,-.35,'ibmplexmono'),title('eagle-note',8625,2500,'04   /   НА ПУТИ ДОМОЙ',34,-.29,-.35,'ibmplexmono'),clip('score-engine','a1',engine,0,3750,volume=-15,fadeIn=230,fadeOut=650),clip('comms','a1',au,4250,rdur,volume=-3,fadeIn=12,fadeOut=45)]
p=dict(version=1,ticksPerSecond=1000,name='К Луне · Полётный архив',width=1920,height=1080,fps=24,background='#102724',tracks=tracks,assets=assets,clips=clips,markers=[dict(id='m'+str(i),t=t,name=n) for i,(t,n) in enumerate([(3250,'Земля'),(5750,'След'),(8250,'Возвращение')])],captions=[],description='Архивный этюд об Аполлоне-11: подлинная киноплёнка, три фотографии и запись переговоров. Вступительный гул — звуковой дизайн Kenney, не архивный звук запуска.',credits=list(provenance.values())+[provplate])
target=ROOT/'studio-demo.redcon.zip';tmp=target.with_suffix('.tmp')
with zipfile.ZipFile(tmp,'w',zipfile.ZIP_STORED) as z:
 z.writestr('project.redcon',json.dumps(p,ensure_ascii=False,indent=2),compress_type=zipfile.ZIP_DEFLATED)
 for i,f in paths.items():z.write(f,'media/'+i+f.suffix.lower())
tmp.replace(target)
print('Saved',target,target.stat().st_size,sha(target.read_bytes()),len(assets),'assets,',len(clips),'clips')
