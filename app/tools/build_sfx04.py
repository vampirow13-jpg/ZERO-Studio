"""Download six entire author-defined sections of Wyzowl SFX Kit. Offline runtime never calls this script."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json,time,os,sys,urllib.request as u,hashlib,subprocess,tempfile
R=Path(__file__).resolve().parents[1];C=Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp(prefix='sfx04-'));C.mkdir(parents=True,exist_ok=True)
REV='92780e7ab0cdfb557497a988089c47f46e8c7412';RAW='https://raw.githubusercontent.com/wyzowl/sfx-kit/'+REV+'/'
groups={'whooshes':('Пролёты воздуха','Air whooshes'),'impacts':('Акцентные удары','Impact accents'),'cinematic-hits':('Киноудары','Cinematic hits'),'foley':('Предметные шумы','Foley detail'),'risers-and-fallers':('Подъёмы и спады','Risers & fallers'),'shimmers':('Мерцающие акценты','Shimmers')}
def grab(name,url):
 p=C/name
 if not p.exists():
  for attempt in range(3):
   try:b=u.urlopen(url,timeout=30).read();tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_bytes(b);os.replace(tmp,p);break
   except Exception:
    if attempt==2:raise
    time.sleep(1)
 return p.read_bytes()
folder=R/'studio_content';(folder/'sfx04').mkdir(exist_ok=True)
meta=json.loads(grab('wyz-meta.json',RAW+'sounds.json'));assert meta['license']=='CC0-1.0'
lic=grab('wyz-license.txt',RAW+'LICENSE');assert b'Creative Commons' in lic and b'CC0' in lic[:3000]
(folder/'licenses/Wyzowl-SFX-CC0.txt').write_bytes(lic)
words={'fast':'быстрый','slow':'медленный','medium':'средний','hard':'резкий','soft':'мягкий','whoosh':'Пролёт','impact':'Удар','deep':'глубокий','heavy':'тяжёлый','light':'лёгкий','firm':'плотный','cinematic':'Кино','drum':'барабан','metal':'металл','slam':'хлопок','thunder':'гром','big':'громкий','massive':'массивный','foley':'Шум','card':'карта','fabric':'ткань','glass':'стекло','paper':'бумага','plastic':'пластик','wood':'дерево','slide':'скольжение','touch':'касание','riser':'Подъём','faller':'Спад','1s':'1 с','2s':'2 с','4s':'4 с','strong':'сильный','shimmer':'Блеск','long':'долгий','short':'короткий','bright':'яркий','sparkle':'искра'}
def work(s):
 id=s['id'];path=s['file'];body=grab(id+'.wav',RAW+path);sha=hashlib.sha256(body).hexdigest();assert sha==s['sha256'],id
 dst='sfx04/'+id+'.wav';(folder/dst).write_bytes(body)
 a=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,channels,sample_rate,duration','-of','json',str(folder/dst)]))['streams'][0]
 assert a['codec_name']=='pcm_s24le' and int(a['sample_rate'])==48000
 ru=' · '.join(words.get(v,v) for v in id.split('-'));g,ge=groups[s['category']]
 return {'id':'wyz-'+id,'category':'sfx','packId':'sfx04-'+s['category'],'collection':g,'collectionEn':ge,'title':ru,'titleEn':s['name'],'path':dst,'author':'Wyzowl','license':'CC0-1.0','licenseFile':'licenses/Wyzowl-SFX-CC0.txt','source':'https://github.com/wyzowl/sfx-kit/blob/'+REV+'/'+path,'upstreamPath':path,'sourceSha256':sha,'sha256':sha,'bytes':len(body),'duration':float(a['duration']),'channels':int(a['channels']),'sampleRate':48000,'peakTime':s['sync']['at']}
selected=[s for s in meta['sounds'] if s['category'] in groups]
with ThreadPoolExecutor(max_workers=6) as ex:rows=list(ex.map(work,selected))
assert len(rows)==62 and len({r['sha256'] for r in rows})==62
catalog=folder/'catalog.json';old=[r for r in json.loads(catalog.read_text()) if not r['id'].startswith('wyz-')];catalog.write_text(json.dumps(old+rows,ensure_ascii=False,indent=1),'utf-8')
doc={'name':'Wyzowl SFX Kit — complete selected collections','revision':REV,'license':'CC0-1.0','source':'https://github.com/wyzowl/sfx-kit','unchangedAudio':True,'bytes':sum(r['bytes'] for r in rows),'collections':[{'id':'sfx04-'+g,'name':n[0],'count':sum(r['packId']=='sfx04-'+g for r in rows)} for g,n in groups.items()]}
(folder/'licenses/Wyzowl-SFX-04-PACKS.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2),'utf-8')
print(json.dumps(doc,ensure_ascii=False),flush=True)
