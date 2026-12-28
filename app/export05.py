"""ZERO delivery: bounded settings, media/space preflight, real encoder trials, atomic queue."""
import copy,functools,json,math,os,re,shutil,subprocess,tempfile,threading,time,uuid
from pathlib import Path
from fractions import Fraction
STILLS={'png','jpeg','webp'};AUDIO={'wav','flac','aac','mp3'};TEXT={'vtt','srt'}
CODECS={'mp4':['h264','hevc','av1'],'webm':['vp9'],'mov':['prores'],'gif':['gif'],'png':['png'],'jpeg':['jpeg'],'webp':['webp'],'wav':['pcm'],'flac':['flac'],'aac':['aac'],'mp3':['mp3'],'vtt':['vtt'],'srt':['srt']}
HW=('h264_nvenc','h264_qsv','h264_amf','hevc_nvenc','hevc_qsv','hevc_amf','av1_nvenc','av1_qsv','av1_amf')
SW={'h264':'libx264','hevc':'libx265','av1':'libaom-av1','vp9':'libvpx-vp9','prores':'prores_ks','gif':'gif','png':'png','jpeg':'mjpeg','webp':'libwebp','pcm':'pcm_s24le','mp3':'libmp3lame','aac':'aac','flac':'flac'}
def bounded(v,lo,hi,name):
 if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not lo<=v<=hi:raise ValueError('Проверьте поле «'+name+'»')
 return v
def physical(state,ids):
 return [a.get('name') or a['id'][:12] for a in ids if not state.paths.get(a['id']) or not Path(state.paths[a['id']]).is_file()]
def safe_filename(s):
 s=re.sub(r'[<>:"/\\|?*\x00-\x1f]','_',str(s or 'ZERO')).strip(' .')[:110];return s if s and not re.match(r'(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)',s) else 'ZERO'
def fontline(o):return re.sub(r'\r\n?','\n',str(o))[:4096]
def subtitle_bytes(p,fmt,start,end):
 def clock(t):
  x=round(t);return f'{x//3600000:02}:{x//60000%60:02}:{x//1000%60:02}'+(',' if fmt=='srt' else '.')+f'{x%1000:03}'
 from nested05 import flatten
 pp=flatten(p);cues=[]
 for c in sorted(pp.get('captions') or [],key=lambda c:c['start']):
  a=max(start,c['start']);b=min(end,c['end'])
  if round(b-start)>round(a-start) and str(c.get('text','')).strip():
   cues.append((str(len(cues)+1)+'\n' if fmt=='srt' else '')+clock(a-start)+' --> '+clock(b-start)+'\n'+fontline(c['text']))
 return (('WEBVTT\n\n' if fmt=='vtt' else '')+'\n\n'.join(cues)+'\n').encode('utf-8')
@functools.lru_cache(maxsize=4)
def encoders(exe):
 try:
  r=subprocess.run([exe,'-hide_banner','-encoders'],capture_output=True,timeout=8,check=True);names={m.group(1) for l in r.stdout.decode('utf-8','replace').splitlines() if (m:=re.match(r'^\s*[VAS][A-Z.]{5}\s+([\w-]+)',l))}
 except (OSError,subprocess.SubprocessError):names=set()
 return names
_hwlock=threading.Lock();_hwcache={}
def capabilities(exe):
 # Named encoders in a binary do not prove device presence: open one and encode a frame.
 with _hwlock:
  if exe in _hwcache:return _hwcache[exe]
  enc=encoders(exe);supported=[]
  for name in HW:
   if name not in enc:continue
   try:
    proc=subprocess.run([exe,'-v','error','-nostdin','-f','lavfi','-i','color=s=256x160:r=24','-frames:v','1','-pix_fmt','yuv420p','-c:v',name,'-f','null','-'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=5)
    if proc.returncode==0:supported.append(name)
   except (subprocess.SubprocessError,OSError):pass
  _hwcache[exe]={'hardware':supported,'software':sorted([k for k,v in SW.items() if v in enc]+['srt','vtt']),'checked':True};return _hwcache[exe]
def analyse(state,req,validate,free=None):
 from engine import frame_count,MAX_MS
 from model05 import rate
 p=validate(req['project']);fmt=str(req.get('format','mp4')).lower()
 if fmt not in CODECS:raise ValueError('Выберите поддерживаемый формат')
 w=int(bounded(req.get('width',p['width']),16,7680,'Ширина'));h=int(bounded(req.get('height',p['height']),16,7680,'Высота'))
 fpsrate=rate({'fps':req['fps']} if 'fps'in req and req['fps'] is not None else p);fps=fpsrate['num']/fpsrate['den'];bounded(fps,1,120,'FPS')
 full=max([c['start']+c['duration'] for c in p['clips']]+[c['end'] for c in p.get('captions',[])]+[0])
 start=bounded(req.get('start',0),0,MAX_MS,'Начало');end=bounded(req.get('end',full),0,MAX_MS,'Конец')
 errors=[]
 if w*h>7680*4320:errors.append('Размер кадра превышает 8K')
 if fmt not in AUDIO|TEXT and ((w|h)&1):errors.append('Укажите чётное разрешение для видео')
 if end<=start or not full:errors.append('Пустой диапазон. Добавьте клип или укажите конец позже начала.')
 if end>full+0.500001:errors.append('Конец диапазона выходит за монтаж')
 if abs(end-full)<=.500001:end=full
 if fmt in STILLS:end=min(end,start+1000/fps)
 duration=max(0,end-start);frames=frame_count(duration,fps) if fmt not in AUDIO|TEXT and duration else 0
 codec=req.get('codec') if fmt=='mp4' else None;codec=codec or CODECS[fmt][0]
 if codec not in CODECS[fmt]:raise ValueError('Кодек не поддерживается для этого контейнера')
 br=int(bounded(req.get('bitrate',0) or 0,0,200000,'Битрейт')); quality=int(bounded(req.get('crf',19),0,50,'Качество'));hw=req.get('hardware') or 'cpu'
 if hw!='cpu' and (hw not in HW or fmt!='mp4' or not hw.startswith(codec+'_')):raise ValueError('Аппаратный кодек не соответствует формату')
 missing=physical(state,p['assets']) if fmt not in TEXT else []
 if missing:errors.append('Найдите отсутствующие медиа в медиатеке: '+', '.join(missing[:10]))
 # Estimate, not an output promise. Lossless texture/still spatial complexity cannot be known pre-render.
 proposed=max(200,min(150000,round(w*h*fps*.135/1000)));audio_k=2304 if fmt in ('wav','mov') else 1250 if fmt=='flac' else 192
 text=subtitle_bytes(p,fmt,start,end) if fmt in TEXT else None
 if fmt in TEXT and not any(b' --> ' in line for line in text.splitlines()):errors.append('В выбранном диапазоне нет субтитров.')
 if fmt in TEXT:estimated=len(text)
 elif fmt in STILLS:estimated=max(1024,w*h*{'png':1.7,'jpeg':.20,'webp':.23}[fmt])
 elif fmt in AUDIO:estimated=duration/8*audio_k
 elif fmt=='gif':estimated=frames*w*h*.32
 else:estimated=duration/8*((br or proposed)*(8 if fmt=='mov' else .76 if fmt=='webm' else 1)+audio_k)
 estimated=max(1,math.ceil(estimated*1.015));free_bytes=shutil.disk_usage(state.exports).free if free is None else free;need=estimated+min(16*1024**2,max(1024,estimated//15))
 if free_bytes<need:errors.append('Недостаточно места для результата в профиле ZERO. Освободите диск или уменьшите диапазон/битрейт.')
 tempfree=shutil.disk_usage(tempfile.gettempdir()).free
 from dsp05 import used
 if fmt not in TEXT|STILLS|{'gif'} and used(p):
  seconds=duration/1000;assets={a['id']:a for a in p['assets']};stem_sec=sum(max(0,min(end,c['start']+c['duration'])-max(start,c['start']))/1000 for c in p['clips'] if not c.get('muted') and (assets.get(c.get('asset'),{}).get('kind')=='audio' or assets.get(c.get('asset'),{}).get('hasAudio')))
  if tempfree<(seconds+stem_sec)*384000+8*1024**2:errors.append('Недостаточно временного места для точного аудиомикса.')
 name=safe_filename(req.get('displayName') or p.get('name'));suffix='.'+fmt
 if name.lower().endswith(suffix):name=name[:-len(suffix)] or 'ZERO'
 opt={'format':fmt,'width':w,'height':h,'fps':fps,'fpsRate':fpsrate,'start':start,'end':end,'codec':codec,'crf':quality,'bitrate':br,'hardware':hw,'burnCaptions':req.get('burnCaptions',True) is not False,'blendFPS16':req.get('blendFPS16') is True}
 desc={'ok':not errors,'errors':errors,'missing':missing,'durationMs':duration,'fps':fpsrate,'frames':frames,'estimatedBytes':estimated,'freeBytes':free_bytes,'tempFreeBytes':tempfree,'recommendedKbps':proposed,'filename':name+suffix}
 return p,opt,desc
def persist(state):
 """Queue history holds only generated delivery IDs; no arbitrary destination paths are serialized."""
 with state.lock:
  f=state.root/'exports05.json';tmp=f.with_suffix('.new')
  try:
   rows=list(state.jobs.values());tmp.write_text(json.dumps(rows[-200:],ensure_ascii=False,allow_nan=False),'utf-8');os.replace(tmp,f)
  except (OSError,ValueError):tmp.unlink(missing_ok=True)
def restore(state):
 f=state.root/'exports05.json'
 if f.is_file() and f.stat().st_size<4*1024*1024:
  try:rows=json.loads(f.read_text('utf-8'))
  except (ValueError,OSError):rows=[]
  for j in rows[-200:] if isinstance(rows,list) else ():
   if not isinstance(j,dict) or not re.fullmatch('[a-f0-9]{32}',str(j.get('id',''))) or j.get('format') not in CODECS:continue
   dest=state.exports/(j['id']+'.'+j['format'])
   if j.get('status')=='done' and dest.is_file() and not dest.is_symlink() and dest.stat().st_size:j['url']='/export/'+dest.name
   elif j.get('status') not in ('cancelled','error'):j.update(status='error',url=None,ended=time.time(),error='Задание было прервано или готовый файл перемещён. Проект сохранён отдельно; повторите экспорт.')
   state.jobs[j['id']]=j
 for tmp in state.exports.glob('.*.partial.*'):
  if re.fullmatch(r'\.[0-9a-f]{32}\.partial\.[a-z0-9]+',tmp.name) and tmp.is_file() and not tmp.is_symlink():tmp.unlink(missing_ok=True)
def enqueue(state,req,validate,binary):
 p,opt,desc=analyse(state,req,validate)
 if not desc['ok']:raise ValueError(' '.join(desc['errors']))
 jid=uuid.uuid4().hex;fmt=opt['format'];dest=state.exports/(jid+'.'+fmt);tmp=state.exports/('.'+jid+'.partial.'+fmt);name=desc['filename']
 with state.lock:
  if sum(j['status'] in ('queued','running') for j in state.jobs.values())>=8:raise ValueError('В очереди уже 8 заданий. Дождитесь завершения.')
  j={'id':jid,'name':name,'filename':name,'format':fmt,'duration':desc['durationMs'],'status':'queued','progress':0,'error':'','notice':'','url':None,'created':time.time(),'started':None,'ended':None}
  state.jobs[jid]=j;persist(state)
 def cancelled():return j['status']=='cancelled'
 def update(n):
  with state.lock:
   if not cancelled():j['progress']=min(.999,max(0,float(n)))
 def run():
  from engine import render
  with state.lock:
   if cancelled():return
   j['started']=time.time();j['status']='running'
  try:
   missing=physical(state,p['assets']) if fmt not in TEXT else []
   if missing:raise ValueError('Исходник исчез: '+', '.join(missing[:5])+'. Найдите файл в медиатеке.')
   if fmt in TEXT:tmp.write_bytes(subtitle_bytes(p,fmt,opt['start'],opt['end']))
   else:
    ff=binary('ffmpeg');paths={a['id']:state.paths[a['id']] for a in p['assets']};hw=opt['hardware']
    if hw!='cpu' and hw not in capabilities(ff)['hardware']:
     j['notice']='Аппаратное кодирование недоступно. Файл создан программным кодеком.';opt['hardware']='cpu'
    try:render(p,paths,opt,tmp,update,cancelled,ff)
    except RuntimeError:
     if opt['hardware']=='cpu' or cancelled():raise
     tmp.unlink(missing_ok=True);j['notice']='Аппаратный кодек остановился. Повтор на CPU без изменения проекта.';opt['hardware']='cpu';update(0);render(p,paths,opt,tmp,update,cancelled,ff)
   with state.lock:
    if cancelled():return
    if not tmp.is_file() or not tmp.stat().st_size:raise ValueError('Не удалось создать файл')
    os.replace(tmp,dest);j.update(status='done',progress=1,url='/export/'+dest.name,bytes=dest.stat().st_size)
  except Exception as e:
   with state.lock:
    if not cancelled():j.update(status='error',error=str(e)[-1200:])
  finally:
   tmp.unlink(missing_ok=True);j['ended']=time.time();persist(state)
 state.pool.submit(run);return {'id':jid}
def handle(h,key,q,state,body,binary,validate):
 op=key.rsplit('/',1)[-1]
 if op=='capabilities' and h.command=='GET':out=capabilities(binary('ffmpeg'))
 elif op=='preflight' and h.command=='POST':out=analyse(state,json.loads(body),validate)[2]
 else:return False
 h.sendb(json.dumps(out,ensure_ascii=False).encode());return True
