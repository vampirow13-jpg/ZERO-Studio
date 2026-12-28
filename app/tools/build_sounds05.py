"""Build three field recordings from publisher downloads supplied in INPUT. No runtime download."""
from pathlib import Path
import sys,hashlib,json,subprocess as sp,wave,math
a=Path(sys.argv[1]); root=Path(__file__).resolve().parents[1];content=root/'studio_content';dest=content/'sound05';dest.mkdir(parents=True,exist_ok=True)
pd='Public domain · PDSounds'; cc='CC0 1.0'; by='CC BY 4.0';wurl='https://commons.wikimedia.org/wiki/File:'
rows=[
 ('city','city.ogg','Воскресная улица · Англия','Sunday traffic · England','Город и люди','City & people','cori','Sunday, 4th May 2008, 5.10pm — sounds outside my window',pd,wurl+'Sunday_in_the_city_street_noise3.ogg','https://upload.wikimedia.org/wikipedia/commons/7/7c/Sunday_in_the_city_street_noise3.ogg',8,15),
 ('whistle','whistle.ogg','Мягкий свист','Soft whistle','Город и люди','City & people','stilgar','Soft Whistle',pd,wurl+'Soft_whistle.ogg','https://upload.wikimedia.org/wikipedia/commons/8/86/Soft_whistle.ogg',0,5.4),
 ('laugh','laugh.ogg','Живой смех рассказчицы','Storyteller laughing','Город и люди','City & people','ezwa','Laughter',pd,wurl+'Laughter.ogg','https://upload.wikimedia.org/wikipedia/commons/c/c6/Laughter.ogg',0,15.9),
]
catalog=[r for r in json.loads((content/'catalog.json').read_text('utf-8')) if not r['id'].startswith('zero05sound-')];notices=[]
for id,name,ru,en,col,ce,author,title,lic,src,url,at,d in rows:
 upstream=a/name; p=dest/(id+'.wav');sh=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
 sp.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-ss',str(at),'-i',str(upstream),'-t',str(d),'-vn','-af',f'afade=t=in:d=0.055,afade=t=out:st={max(0,d-.22):.3f}:d=.22'.replace('d=.22','d=0.22'),'-ar','44100','-c:a','pcm_s16le','-map_metadata','-1',str(p)],check=True)
 with wave.open(str(p)) as w:ch=w.getnchannels();ds=w.getnframes()/w.getframerate()
 link={'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/','CC0 1.0':'https://creativecommons.org/publicdomain/zero/1.0/'} .get(lic,src)
 credit=f'{title} — {author}. {lic}: {link}. Source: {src}. ZERO edit: excerpt from {at}s, duration {ds:.2f}s, short edge fades, PCM 44.1 kHz; original composition, recording and authorship unchanged.'
 r=dict(id='zero05sound-'+id,category='sfx',collection=col,collectionEn=ce,packId='sound05-'+('music' if col=='Музыка' else 'city'),title=ru,titleEn=en,path='sound05/'+p.name,author=author,license=lic,source=src,originalSource=url,originalLicense=lic,originalTitle=title,licenseUrl=link,licenseFile='licenses/Sounds05-CREDITS.txt',publicationCredit=credit,origin='human / field recording',sha256=sh(p),sourceSha256=sh(upstream),bytes=p.stat().st_size,duration=round(ds,5),channels=ch,sampleRate=44100);catalog.append(r);notices.append(credit)
(content/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
(content/'licenses'/'Sounds05-CREDITS.txt').write_text('ZERO / selected recordings. Audio edits and links for visible credits are listed below. The field recordings are credited below.\n\n'+'\n\n'.join(notices)+'\n')
