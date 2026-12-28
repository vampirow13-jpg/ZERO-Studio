"""User-selected settings and a read-only import of the separate predecessor's last draft."""
import json,uuid,shutil,re,os,time,hashlib
from pathlib import Path
defaults={'camera17':'','skin17':'graphite','animations16':[],'level16':0,'contrast16':0,'warmth16':0,'accent06':'#64e3d5','tabs06':[],'reduced06':False,'width06':164,'theme':'graphite','uiScale':100,'photoSeconds':3.0,'freezeSeconds':3.0,'transitionSeconds':.4,'autosaveMs':1700,'lufs':-16,'autoProxy':True,'safeAreas':False,'grid':False,'rulers':False,'inputId':'','outputId':'','projectFolder':'','lang':'ru'}
def send(h,obj):h.sendb(json.dumps(obj,ensure_ascii=False).encode())
def clean(d):
 r={**defaults}
 for k,v in d.items():
  if k in ('theme','lang'):r[k]=v if v in (('graphite','slate','contrast') if k=='theme' else ('ru','en')) else defaults[k]
  elif k=='skin17' and v in ('graphite','midnight','forest','plum','ink','copper','deep'):r[k]=v
  elif k=='accent06' and isinstance(v,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',v):r[k]=v
  elif k=='animations16' and isinstance(v,list):
   rows=[];motion={'none','reveal','type','slide','zoom','bounce','wave','pulse','blink','fade','lift19','spring19','swing19','iris19','scan19','focus19'}
   for row in v:
    if not isinstance(row,dict) or not isinstance(row.get('name'),str) or not isinstance(row.get('values'),dict):continue
    name=row['name'].strip()[:64];params=row['values']
    if not name:continue
    clean={p:params[p] for p in ('entry','exit','loop') if isinstance(params.get(p),str) and params[p] in motion}
    if params.get('unit') in ('word','line','char'):clean['unit']=params['unit']
    if isinstance(params.get('animMs'),(int,float)):clean['animMs']=min(5000,max(40,params['animMs']))
    rows.append(dict(name=name,values=clean))
   r[k]=rows
  elif k=='tabs06' and isinstance(v,list):r[k]=list(dict.fromkeys(x for x in v if isinstance(x,str) and x in ('media','titles','audio','stickers','fx','trans','color','captions')))
  elif k in ('level16','warmth16','contrast16'):r[k]=max(-24,min(24,int(v)))
  elif k=='width06':r[k]=max(108,min(260,int(v)))
  elif k in ('reduced06','grid','rulers','safeAreas','autoProxy'):r[k]=bool(v)
  elif k in ('inputId','outputId','camera17','projectFolder'):r[k]=str(v)[:240]
  elif k in ('uiScale','autosaveMs','lufs','photoSeconds','freezeSeconds','transitionSeconds'):
   lo,hi={'uiScale':(80,140),'autosaveMs':(300,9000),'lufs':(-36,-6),'photoSeconds':(.1,120),'freezeSeconds':(.1,120),'transitionSeconds':(.05,10)}[k];r[k]=max(lo,min(hi,float(v)))
 # Migrate a saved light palette while preserving a user-selected accent.
 if d.get('skin17') in ('pearl','dawn','ice'):
  r['skin17']={'pearl':'ink','dawn':'copper','ice':'deep'}[d['skin17']]
  if r['accent06'] in ('#126c62','#a3472f','#255cc3'):
   r['accent06']={'ink':'#b3c6e9','copper':'#faab7c','deep':'#62d4ed'}[r['skin17']]
 return r
def handle(h,key,q,state,body,binary,validate):
 op=key.rsplit('/',1)[-1];post=h.command=='POST';req=json.loads(body or b'{}');f=state.root/'settings05.json'
 if op=='grade-favorites':
  from app import atomic,dump
  g=state.root/'color-favorites05.json';ids={'portrait','food','nature','urban','night','cinema','retro','mono','cedar19','apricot19','lilac19','noir19','lagoon19','paper19','neon19','sunset19','frost19','film19','sand19','berry19'}
  with state.lock:
   if post:
    vv=req.get('items')
    if not isinstance(vv,list) or len(vv)>8 or not all(isinstance(x,str) and x in ids for x in vv):raise ValueError('Неправильные идентификаторы стилей')
    result=list(dict.fromkeys(vv));atomic(g,dump(result))
   else:result=json.loads(g.read_text('utf-8')) if g.is_file() else []
  send(h,result);return True
 if op=='values':
  r=clean(json.loads(f.read_text()) if f.is_file() else {})
  if post:
   from app import atomic,dump
   r=clean({**r,**req});atomic(f,dump(r))
  send(h,r);return True
 if op=='favorite-sounds':
  from app import atomic,dump
  dst=state.root/'favorite-sounds05.json'
  with state.lock:
   items=json.loads(dst.read_text('utf-8')) if dst.exists() else []
   if post:
    ident=req.get('id','')
    if not isinstance(ident,str) or not re.fullmatch(r'[A-Za-z0-9._-]{1,120}',ident):raise ValueError('Неверный идентификатор звука')
    items=[x for x in items if x!=ident]
    if req.get('on') is True and len(items)<1000:items.append(ident)
    atomic(dst,dump(items))
  send(h,{'items':items});return True
 if op=='cleanup' and post:
  released=0
  if req.get('confirmed') is not True:raise ValueError('Требуется подтверждение')
  with state.lock:
   if any(j['status'] in ('queued','running') for j in state.jobs.values()):raise ValueError('Дождитесь завершения экспорта')
   for label in ('previews-v1','proxies-v1'):
    root=getattr(state,'cache_home',state.root)/label
    for x in root.glob('*'):
     if x.is_file() and not x.is_symlink():
      try:size=x.stat().st_size;x.unlink();released+=size
      except OSError:pass
  send(h,{'bytes':released});return True
 if op=='summary' and not post:
  stat=shutil.disk_usage(getattr(state,'cache_home',state.root))
  def folder(label):
   directory=getattr(state,'cache_home',state.root)/label
   files=[x for x in directory.glob('*') if x.is_file() and not x.is_symlink()] if directory.is_dir() else []
   return {'count':len(files),'bytes':sum(x.stat().st_size for x in files if x.exists())}
  send(h,{'cache':{k:folder(l) for k,l in [('previews','previews-v1'),('proxies','proxies-v1')]},'free':stat.free,'profile':state.root.name});return True
 if op in ('manual','licenses') and not post:
  base=Path(__file__).resolve().parent;file=base/('docs/ux-flows.md' if op=='manual' else 'THIRD_PARTY_LICENSES.md')
  send(h,{'text':file.read_text('utf-8')});return True
 if op=='previous':
  base=(Path(os.environ.get('LOCALAPPDATA') or state.root.parent)/'RedConStudio04').resolve();draft=base/'autosave.redcon'
  if not draft.is_file():send(h,{'available':False});return True
  if draft.stat().st_size>16*1024**2:raise ValueError('Старый черновик слишком большой')
  p=validate(json.loads(draft.read_text('utf-8')))
  if not post:
   send(h,{'available':True,'name':p.get('name'),'assets':len(p.get('assets',[])),'updated':round(draft.stat().st_mtime*1000)});return True
  if req.get('confirmed') is not True:raise ValueError('Подтвердите копирование проекта')
  total=0;srcs=[];from app import EXTS
  for a in p['assets']:
   ident=a['id']
   if ident in state.paths:continue
   src=next((base/'media'/(ident+ext) for ext in EXTS if (base/'media'/(ident+ext)).is_file()),None)
   if not src or not src.resolve().is_relative_to(base/'media'):raise ValueError('Отсутствует исходник: '+a['name'])
   total+=src.stat().st_size;srcs.append((a,src))
  if total+12*1024**2>shutil.disk_usage(state.root).free:raise ValueError('Недостаточно места для копии')
  for a,src in srcs:
   tmp=state.tmp/uuid.uuid4().hex
   try:
    shutil.copyfile(src,tmp);hh=hashlib.sha256()
    with tmp.open('rb') as f:
     for chunk in iter(lambda:f.read(1048576),b''):hh.update(chunk)
    if hh.hexdigest()!=a['id']:raise ValueError('Исходник изменён: '+a['name'])
    state.register(a['id'],src.suffix.lower(),a,tmp)
   finally:tmp.unlink(missing_ok=True)
  send(h,{'available':True,'project':p});return True
 return False
