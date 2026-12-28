"""Fetch an attributed 12-item curation of actual field recordings, only explicitly esc10=True.
The original field recordings selected here were dedicated CC0 by the primary contributor;
the five-second ESC-10 crops/collection are CC BY 3.0. NO ESC-50 NonCommercial rows selected.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import time,io,csv,json,re,wave,urllib.request as u,hashlib,sys,tempfile
R=Path(__file__).resolve().parents[1];C=Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp());C.mkdir(exist_ok=True)
REV='33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6';base='https://raw.githubusercontent.com/karolpiczak/ESC-50/'+REV+'/'; url='https://github.com/karolpiczak/ESC-50/blob/'+REV+'/'
sel={'1-21189-A-10.wav':('Дождь в Луизиане','Louisiana rain'),'1-26222-A-10.wav':('Сильный дождь','Heavy rain'),'2-125966-A-11.wav':('Прибой','Breaking waves'),'4-182613-A-11.wav':('Пляж Дорсета','Dorset beach'),'3-145774-A-12.wav':('Потрескивание огня','Crackling fire'),'4-181563-A-12.wav':('Пламя крупным планом','Fire detail'),'1-42139-A-38.wav':('Шотландские часы','Old Scots clock'),'2-131943-A-38.wav':('Механический будильник','Wind-up clock'),'3-107219-A-1.wav':('Петух в Бирмингеме','Birmingham rooster'),'1-100032-A-0.wav':('Лай собаки','Dog bark'),'1-172649-A-40.wav':('Взлёт вертолёта','Helicopter takeoff'),'5-170338-A-41.wav':('Далёкая бензопила','Distant chainsaw')}
def data(n,path,urlbase=base):
 f=C/n
 if not f.exists():
  for i in range(3):
   try:f.write_bytes(u.urlopen(urlbase+path,timeout=35).read());break
   except Exception:
    if i==2:raise
    time.sleep(.6)
 return f.read_bytes()
csvmap={r['filename']:r for r in csv.DictReader(io.StringIO(data('esc50.csv','meta/esc50.csv').decode()))}
lic=data('ESC-LICENSE','LICENSE').decode();assert 'ESC-10 subset is licensed as a Creative Commons Attribution 3.0' in lic
meta={m[1]:(m[2],m[3].replace('http://www.freesound.org','https://freesound.org'),m[4],m[5]) for m in re.finditer(r'^- \[([^\]]+)\.ogg\]: clip derived from (.+) \((https?://[^)]+)\) by (.+) \[([^\]]+)\]',lic,re.M)}
folder=R/'studio_content';(folder/'field04').mkdir(exist_ok=True);lf='licenses/ESC10-Field-CC-BY-3.0.txt'
legal=data('CC-BY-3.0-legalcode.txt','CC-BY-3.0.txt','https://raw.githubusercontent.com/spdx/license-list-data/main/text/')
assert b'Attribution' in legal or b'ATTRIBUTION' in legal
(folder/lf).write_bytes(legal)
def one(n):
 assert csvmap[n]['esc10']=='True';sid=n.rsplit('-',1)[0];rawtitle,src,author,orig=meta[sid];assert orig=='CC0'
 b=data(n,'audio/'+n);sha=hashlib.sha256(b).hexdigest()
 with wave.open(io.BytesIO(b),'rb') as w:assert w.getframerate()==44100 and w.getnframes()==220500;ch=w.getnchannels()
 fn='field04/'+n;(folder/fn).write_bytes(b)
 if sid=='3-145774-A':author='moxobna (ранее sagetyrtle)'
 ru,en=sel[n]; credit=f'{rawtitle} by {author}, original CC0: {src}. ESC-10 edit: Karol J. Piczak, CC BY 3.0, https://creativecommons.org/licenses/by/3.0/. RedCon redistributes the 5-second ESC-10 WAV unchanged: {url}audio/{n}.'
 return {'id':'field04-'+sid,'category':'sfx','packId':'field04','collection':'Полевые записи','collectionEn':'Field recordings','title':ru,'titleEn':en,'path':fn,'author':author+' / Karol J. Piczak','license':'CC BY 3.0','licenseFile':lf,'licenseUrl':'https://creativecommons.org/licenses/by/3.0/','source':url+'audio/'+n,'upstreamPath':'audio/'+n,'originalSource':src,'originalTitle':rawtitle,'originalLicense':'CC0','publicationCredit':credit,'origin':'field recording, ESC-10 excerpt','sha256':sha,'sourceSha256':sha,'bytes':len(b),'duration':5.0,'channels':ch,'sampleRate':44100}
with ThreadPoolExecutor(5) as ex:rows=list(ex.map(one,sel))
assert len(set(r['sha256'] for r in rows))==12
cat=folder/'catalog.json';old=[r for r in json.loads(cat.read_text()) if r.get('packId')!='field04']
for a in old:
 if a['id'].startswith('wyz-'):a['origin']='Procedural sound design with Claude under Wyzowl supervision; not a field recording.'
cat.write_text(json.dumps(old+rows,indent=1,ensure_ascii=False),'utf-8')
(folder/'licenses/Field04-credits.txt').write_text('Field recordings. RedCon selection from ESC-10; NOT the whole ESC-50 database. All 12 source metadata rows are explicitly esc10=True and original sounds are CC0.\n\n'+'\n\n'.join(r['publicationCredit'] for r in rows),'utf-8');print('PASS',len(rows),'independently credited originals, 5s each, mono 44.1kHz PCM.',sum(r['bytes'] for r in rows))
