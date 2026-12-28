"""Author and publish 15 original, portable, individually attributed 17^3 SDR LUTs (CC0).
No external downloaded film look is rebranded; names refer to creative intentions, not film-stock emulations.
"""
from pathlib import Path
import json,math,hashlib,zipfile,io,tempfile,subprocess
from PIL import Image
R=Path(__file__).resolve().parents[1];D=R/'web'/'grade04';D.mkdir(exist_ok=True)
packs=[('portrait','Портретная студия','Portrait studio'),('atlas','Атлас пейзажей','Landscape atlas'),('print','В печать','Print room')]
# tone: toe, shoulder, contrast, gamma, sat; RGB shadows and highlights; extra selective grade.
spec=[
('linen','Лён','Linen','portrait',(0.027,.97,.98,.96,.88),(.024,.009,-.015),(.035,.016,-.018),'skin'),
('window','Северное окно','North window','portrait',(.012,.99,1.03,.99,.86),(-.023,.006,.048),(.004,.012,.025),'skin'),
('peach','Персиковый свет','Peach light','portrait',(.032,.97,.95,.91,.98),(.025,-.009,.009),(.065,.012,-.013),'coral'),
('rose','Пудровая роза','Powder rose','portrait',(.052,.956,.92,.96,.72),(.037,-.012,.026),(.023,-.004,.019),'coral'),
('inkportrait','Монохромный портрет','Portrait mono','portrait',(.024,.972,1.08,.98,0),(.017,.008,.000),(.018,.013,.002),'mono-skin'),
('alpine','Высокогорье','High alpine','atlas',(.008,.997,1.13,.96,1.06),(-.022,.016,.043),(.018,.022,.025),'aqua'),
('meadow','Зелёный луг','Meadow','atlas',(.014,.984,1.025,.98,1.13),(-.016,.024,-.006),(.032,.019,-.025),'leaf'),
('dunes','Дюны','Dunes','atlas',(.027,.971,1.08,.96,.91),(.026,.005,-.038),(.082,.028,-.043),'sand'),
('cove','Голубая бухта','Blue cove','atlas',(.014,.986,1.09,1.02,1.14),(-.038,.034,.045),(-.012,.024,.040),'aqua'),
('fog','Туманное утро','Fog morning','atlas',(.091,.929,.85,.93,.67),(.003,.029,.035),(.013,.019,.024),'leaf'),
('amberprint','Янтарный отпечаток','Amber print','print',(.025,.978,1.17,.97,.95),(-.035,.024,.037),(.075,.020,-.037),'sand'),
('silver','Серебряный отпечаток','Silver print','print',(.012,.984,1.22,.97,0),(-.009,.004,.015),(.005,.008,.017),'mono'),
('bleachprint','Сухое серебро','Dry silver','print',(.009,.981,1.30,.99,.47),(.005,.005,.011),(.035,.019,.004),'bleach'),
('lith','Литография','Lith print','print',(.048,.954,1.14,1.05,.13),(.047,-.007,.016),(.113,.040,-.062),'lith'),
('cyanotype','Цианотипия','Cyanotype','print',(.037,.968,1.11,.98,0),(-.038,.015,.101),(.007,.060,.078),'cyan')]
def clip(x):return max(0,min(1,x))
def grade(rgb,s):
 r,g,b=rgb; L=.2126*r+.7152*g+.0722*b;toe,shoulder,k,gam,sat=s[4]; sh,hi,extra=s[5:]
 if extra=='mono-skin':L=.36*r+.56*g+.08*b
 if extra=='mono':L=.24*r+.53*g+.23*b
 lum=clip((L**gam-.5)*k+.5); y=toe+lum*(shoulder-toe);y=clip(y+.07*(lum-.5)*4*lum*(1-lum))
 shadow=(1-lum)**2; light=lum**1.7
 mid=4*L*(1-L);d=[(v-L)*sat for v in rgb]
 # chroma-aware hue separation rather than independent per-channel RGB curves
 green=max(0,g-max(r,b));blue=max(0,b-r); skin=max(0,r-g)*max(0,1-2*abs(g-b))*mid
 if extra in ('skin','coral'):d[0]+=.1*skin;d[1]+=(.035 if extra=='skin' else -.065)*skin
 if extra=='leaf':d[1]+=.23*green;d[2]-=.11*green
 if extra=='aqua':d[1]+=.14*blue;d[0]-=.10*blue
 if extra=='sand':d[0]+=.09*max(0,r-b);d[2]-=.13*green
 if extra=='bleach':d=[v*(.76+.5*lum) for v in d]
 if extra=='lith':d[0]+=.05*mid;d[2]-=.04*mid
 if extra=='cyan':d[0]-=.14*mid;d[2]+=.10*mid;d[1]+=.025*mid
 return [clip(y+d[i]+sh[i]*shadow+hi[i]*light) for i in range(3)]
rows=[];binary=bytearray()
for specrow in spec:
 id,ru,en,group=specrow[:4];fn=id+'.cube';lines=['# RedCon Studio color collections, CC0-1.0',f'TITLE "{en}"','LUT_3D_SIZE 17','DOMAIN_MIN 0 0 0','DOMAIN_MAX 1 1 1'];start=len(binary)
 for b in range(17):
  for g in range(17):
   for r in range(17):
    # 12-bit quantization mirrored in the JS data file and published portable cube.
    q=[math.floor(x*4095+.5) for x in grade((r/16,g/16,b/16),specrow)]
    lines.append(' '.join(f'{x/4095:.8f}' for x in q))
    for x in q:binary.extend(x.to_bytes(2,'little'))
 raw=('\n'.join(lines)+'\n').encode();(D/fn).write_bytes(raw)
 rows.append(dict(id=id,title=ru,titleEn=en,pack=group,file=fn,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),author='RedCon Studio',license='CC0-1.0',source='tools/build_color04.py',offset=start//2))
(D/'tables.bin').write_bytes(binary)
manifest=dict(version=1,domain='display-referred normalized sRGB / Rec.709 primaries; SDR only',size=17,encoding='u16le-12bit-red-fastest-rgb',tablesSha256=hashlib.sha256(binary).hexdigest(),packs=[dict(id=x,title=y,titleEn=z,count=5,bytes=sum(v['bytes'] for v in rows if v['pack']==x)) for x,y,z in packs],looks=rows)
(D/'manifest.json').write_text(json.dumps(manifest,indent=1,ensure_ascii=False),'utf-8')
import sys
sys.path.insert(0,str(R))
from sample_projects import open_example
with zipfile.ZipFile(open_example('/api/demo')) as z:
 p=json.loads(z.read('project.redcon'));a=next(x for x in p['assets'] if x['kind']=='video');v=next(x for x in z.namelist() if x.startswith('media/'+a['id']));data=z.read(v)
 with tempfile.TemporaryDirectory() as td:
  v0=Path(td)/'scene.mp4';v0.write_bytes(data)
  subprocess.run(['ffmpeg','-hide_banner','-v','error','-y','-ss','2.3','-i',str(v0),'-frames:v','1','-vf','scale=300:300,crop=300:170:0:24','-q:v','3',str(D/'reference.jpg')],check=True)
(D/'REFERENCE.txt').write_text('The reference image for previews is a resized frame of the NASA/MSFC Apollo 11 launch 70-mm transfer; extraction and original attribution in docs/STUDIO-CREDITS.md. It is distinct from the effects and their CC0 licence.','utf-8')
(D/'LICENSE.txt').write_text('RedCon Studio dedicates its original artistic LUT data in this folder to the public domain under CC0 1.0 Universal: https://creativecommons.org/publicdomain/zero/1.0/ . The GPL program code, demonstration image and other resources keep their own notices.','utf-8')
# Convenient exports of complete, original RedCon collections, no reference photo.
for pack in manifest['packs']:
 subset=[v for v in rows if v['pack']==pack['id']]
 archive=D/('RedCon-'+pack['id']+'.zip')
 def entry(z,name,data):
  inf=zipfile.ZipInfo(name,(2026,1,1,0,0,0));inf.compress_type=zipfile.ZIP_DEFLATED
  z.writestr(inf,data)
 with zipfile.ZipFile(archive,'w') as z:
  for v in subset:entry(z,v['file'],(D/v['file']).read_bytes())
  entry(z,'LICENSE.txt',(D/'LICENSE.txt').read_bytes())
  entry(z,'CONTENTS.json',json.dumps({'author':'RedCon Studio','license':'CC0-1.0','title':pack['title'],'looks':[{k:v[k] for k in ('file','title','titleEn','sha256','bytes')} for v in subset]},ensure_ascii=False,indent=2).encode())
 pack['archive']=archive.name;pack['archiveBytes']=archive.stat().st_size;pack['archiveSha256']=hashlib.sha256(archive.read_bytes()).hexdigest()
(D/'manifest.json').write_text(json.dumps(manifest,indent=1,ensure_ascii=False),'utf-8')
print('Authored',len(rows),'unique cubes in 3 packs;',len(binary),'bytes runtime tables')
