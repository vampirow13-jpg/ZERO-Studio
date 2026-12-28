#!/usr/bin/env python3
"""Rehydrate curated author-created PNG & WAV shelf from pinned/verified sources. Dev-only.
Usage: python tools/build_studio_content.py [cache directory]; Python stdlib, Pillow & ffmpeg.
Not used by the offline application. No analytics, bundles, or silent fetches at runtime.
"""
import sys, tempfile, urllib.request, urllib.parse, time, concurrent.futures, zipfile, hashlib, io, subprocess, json, wave, re
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
C=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(tempfile.mkdtemp(prefix="redcon-studio-sources-"))
C.mkdir(parents=True,exist_ok=True)
DEST=ROOT/'studio_content'
for x in ['stickers','sfx','licenses']:(DEST/x).mkdir(parents=True,exist_ok=True)
def fetch(k,url):
 p=C/k
 if not p.exists():
  for attempt in range(3):
   try:
    b=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'RedCon-Studio-build/0.3 (asset attribution build)'}), timeout=30).read()
    tmp=p.with_suffix(p.suffix+'.part');tmp.write_bytes(b);tmp.replace(p);break
   except Exception:
    if attempt==2:raise
    time.sleep(1)
 return p
def sha(b):return hashlib.sha256(b).hexdigest()
def tag(x):return re.sub('[^a-z0-9]+','-',x.lower()).strip('-')
def emit(name,b):(DEST/name).write_bytes(b)
def data(entry):
 b=(DEST/entry['path']).read_bytes();entry['sha256']=sha(b);entry['bytes']=len(b);return entry
rev='1ffb34c752ecf5d402f04cfb4b392c77f57c54bc'
msbase='https://raw.githubusercontent.com/microsoft/fluentui-emoji/'+rev+'/'
tree=json.loads(fetch('ms-tree.json','https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/'+rev+'?recursive=1').read_bytes())['tree']
paths={x['path'].split('/')[1]:x for x in tree if len(x['path'].split('/'))==4 and '/3D/' in x['path'] and x['path'].endswith('.png')}
groups=[
('Киносъёмка','On set', 'Clapper board|Хлопушка;Camera with flash|Фотовспышка;Studio microphone|Студийный микрофон;Film frames|Киноплёнка;Musical notes|Ноты;Control knobs|Пульт;Headphone|Наушники;Movie camera|Кинокамера'),
('Орбита','Orbit', 'Rocket|Взлёт;Ringed planet|Планета с кольцами;Shooting star|Звездопад;Flying saucer|Летающая тарелка;Satellite|Спутник;Telescope|Телескоп;Milky way|Млечный Путь;Comet|Комета'),
('Реакции','Reactions', 'Heart on fire|Горящее сердце;Face with tears of joy|Смех до слёз;Face screaming in fear|Ничего себе;Partying face|Вечеринка;Sparkling heart|Искристое сердце;Exploding head|Вынос мозга;Smiling face with sunglasses|Всё под контролем;Star-struck|В восторге'),
('В путешествие','Field notes', 'Compass|Компас;World map|Карта мира;Backpack|Рюкзак;Tent|Палатка;Snow-capped mountain|Горная вершина;Airplane|Самолёт;Hot beverage|Горячий кофе'),
('Природа','Natural world', 'Leaf fluttering in wind|Лист на ветру;Sunflower|Подсолнух;Rainbow|Радуга;Butterfly|Бабочка;Jellyfish|Медуза;Mushroom|Мухомор;Hibiscus|Гибискус')
]
def ms(task):
 g,ge,k,ru=task;obj=paths[k];f=obj['path'];name='fluent-'+tag(k);fn='stickers/'+name+'.png'
 b=fetch(name+'.png',msbase+urllib.parse.quote(f)).read_bytes();expected=obj['sha']
 assert hashlib.sha1(('blob %d\0'%len(b)).encode()+b).hexdigest()==expected
 im=Image.open(io.BytesIO(b)).convert('RGBA');assert im.getextrema()[3][0]==0
 emit(fn,b)
 return data(dict(id=name,category='sticker',collection=g,collectionEn=ge,title=ru,titleEn=k,path=fn,thumbnail=fn,author='Microsoft Fluent Emoji',license='MIT',licenseFile='licenses/Fluent-Emoji-MIT.txt',source='https://github.com/microsoft/fluentui-emoji/blob/'+rev+'/'+urllib.parse.quote(f),upstreamPath=f,sourceSha256=sha(b),width=im.width,height=im.height))
tasks=[(g,ge,*p.split('|')) for g,ge,s in groups for p in s.split(';')]
with concurrent.futures.ThreadPoolExecutor(10) as ex: entries=list(ex.map(ms,tasks))
emit('licenses/Fluent-Emoji-MIT.txt',fetch('ms-license.txt',msbase+'LICENSE').read_bytes())
packs={'ui':('interface-sounds','kenney_interfaceSounds.zip'),'rpg':('50-rpg-sound-effects','RPGsounds_Kenney.zip'),'sci':('sci-fi-sounds','sci-fi_sounds.zip'),'animals':('animal-pack-redux','kenney_animalPackRedux.zip')}
pack_hashes={}
zz={}
for key,(page,file) in packs.items():
 p=fetch(key+'.zip','https://opengameart.org/sites/default/files/'+file);pack_hashes[key]=sha(p.read_bytes());z=zz[key]=zipfile.ZipFile(p);name=next(k for k in z.namelist() if k.lower()=='license.txt');emit('licenses/Kenney-'+key+'-CC0.txt',z.read(name))
for en,ru in [x.split('|') for x in 'owl|Сова;parrot|Попугай;narwhal|Нарвал;elephant|Слон;sloth|Ленивец;panda|Панда;penguin|Пингвин;giraffe|Жираф;whale|Кит;rabbit|Кролик'.split(';')]:
 name='kenney-'+en;m='PNG/Round (outline)/'+en+'.png';b=zz['animals'].read(m);fn='stickers/'+name+'.png';emit(fn,b);im=Image.open(io.BytesIO(b)).convert('RGBA');assert im.getextrema()[3][0]==0
 entries.append(data(dict(id=name,category='sticker',collection='Бумажный зверинец',collectionEn='Paper menagerie',title=ru,titleEn=en.title(),path=fn,thumbnail=fn,author='Kenney',license='CC0-1.0',licenseFile='licenses/Kenney-animals-CC0.txt',source='https://opengameart.org/content/animal-pack-redux',upstreamPath=m,sourceSha256=sha(b),width=im.width,height=im.height)))
soundsets=[
 ('ui','Заставки и интерфейс','Interface & cuts','click_003|Сухой щелчок|Dry click;confirmation_002|Подтверждение|Confirm;glass_004|Стеклянный звон|Glass chime;drop_002|Капля|Drop;glitch_002|Цифровой сбой|Digital glitch;bong_001|Гонг|Gong;pluck_002|Щипок струны|Pluck;switch_003|Переключатель|Switch;maximize_004|Подъём|Rise;minimize_003|Спад|Fall;tick_002|Импульс|Tick;scroll_002|Прокрутка|Scroll'),
 ('rpg','Шумы в кадре','Foley','footstep01|Одиночный шаг|Footstep;bookFlip2|Шорох страницы|Page turn;bookClose|Закрыть книгу|Book shut;cloth2|Шелест ткани|Cloth rustle;creak2|Скрип|Creak;doorClose_2|Закрыть дверь|Door close;doorOpen_1|Открыть дверь|Door open;handleCoins|Звон монет|Coins;metalLatch|Металлическая защёлка|Metal latch;dropLeather|Падение сумки|Leather drop;beltHandle2|Пряжка|Belt clasp;metalPot1|Звон посуды|Metal pot'),
 ('sci','Кино и фантастика','Cinematic sci-fi','computerNoise_001|Шум компьютера|Computer hum;doorOpen_001|Открытие шлюза|Airlock open;engineCircular_002|Ротор|Rotor;forceField_002|Силовое поле|Force field;impactMetal_001|Удар металла|Metal hit;lowFrequency_explosion_000|Низкий раскат|Bass rumble;spaceEngineLarge_000|Гул двигателя|Engine drone;spaceEngineLow_001|Низкая тяга|Engine low;thrusterFire_001|Реактивная струя|Thruster;slime_000|Жидкий всплеск|Liquid splash;laserRetro_001|Ретроимпульс|Retro pulse;doorClose_002|Закрытие шлюза|Airlock close')
]
def snd(task):
 key,g,ge,en,ru,english=task;z=zz[key];m=('OGG/' if key=='rpg' else 'Audio/')+en+'.ogg';b=z.read(m);name='kenney-'+key+'-'+tag(en);fn='sfx/'+name+'.wav'
 subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-i','pipe:0','-map_metadata','-1','-ar','48000','-c:a','pcm_s16le',str(DEST/fn)],input=b,check=True)
 with wave.open(str(DEST/fn),'rb') as w: dur=w.getnframes()/w.getframerate();ch=w.getnchannels()
 assert dur>0
 return data(dict(id=name,category='sfx',collection=g,collectionEn=ge,title=ru,titleEn=english,path=fn,author='Kenney',license='CC0-1.0',licenseFile='licenses/Kenney-'+key+'-CC0.txt',source='https://opengameart.org/content/'+packs[key][0],upstreamPath=m,sourceSha256=sha(b),duration=round(dur,6),channels=ch,sampleRate=48000))
with concurrent.futures.ThreadPoolExecutor(3) as ex:entries.extend(ex.map(snd,[(k,g,ge,*x.split('|')) for k,g,ge,s in soundsets for x in s.split(';')]))
assert len({e['id'] for e in entries})==len(entries)
(DEST/'catalog.json').write_text(json.dumps(entries,indent=2,ensure_ascii=False),encoding='utf-8')
(DEST/'licenses'/'SOURCES.json').write_text(json.dumps(dict(fluentRevision=rev,kenneyArchives={k:dict(page='https://opengameart.org/content/'+p,download='https://opengameart.org/sites/default/files/'+f,sha256=pack_hashes[k]) for k,(p,f) in packs.items()}),indent=2),encoding='utf-8')
print(len(entries),'source assets:',sum(e['category']=='sticker' for e in entries),'stickers /',sum(e['category']=='sfx' for e in entries),'SFX')
