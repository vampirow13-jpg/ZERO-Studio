"""ZERO library: local card metadata and ten journalled editing versions. Media always stay content-addressed."""
import json,time,re,uuid,shutil,os
from pathlib import Path
def send(h,obj):h.sendb(json.dumps(obj,ensure_ascii=False,allow_nan=False).encode())
def require_local(path):
 # Files On-Demand can expose a directory entry before the bytes are available.
 try:flags=getattr(path.stat(),'st_file_attributes',0)
 except FileNotFoundError:return
 if flags & (0x1000|0x40000|0x400000):
  raise ValueError('Файл «'+path.name+'» доступен только в облаке. Выберите «Всегда хранить на этом устройстве» в OneDrive и дождитесь загрузки.')
def _atomic(path,obj):
 require_local(path)
 tmp=path.with_suffix('.'+uuid.uuid4().hex+'.tmp')
 try:
  with tmp.open('w',encoding='utf-8') as f:
   json.dump(obj,f,ensure_ascii=False,allow_nan=False,separators=(',',':'));f.flush();os.fsync(f.fileno())
  for retry in range(5):
   try:os.replace(tmp,path);break
   except PermissionError:
    if retry==4:raise ValueError('Файл занят. Проверьте синхронизацию OneDrive и доступ к папке.')
    time.sleep(.08*2**retry)
 finally:tmp.unlink(missing_ok=True)
def idok(s):return isinstance(s,str) and re.fullmatch(r'[0-9a-f]{32}',s)
def hint(p):
 aa={a['id']:a for a in p.get('assets',[])};shot=next((c.get('asset') for c in p.get('clips',[]) if aa.get(c.get('asset'),{}).get('kind') in ('image','video')),None)
 return shot
def statefile(state):return getattr(state,'projects_home',state.root)/'home05.json'
def folder13(root,ident):
 d=root/ident
 ref=d/'location13.json'
 if not ref.is_file():return d
 target=Path(json.loads(ref.read_text('utf8'))['folder'])
 if not target.is_absolute() or not target.is_dir() or target.is_symlink() or target.resolve()!=target or not (target/'.zero13').is_file() or json.loads((target/'.zero13').read_text('utf8')).get('id')!=ident:
  raise ValueError('Папка проекта перемещена или недоступна. Проверьте подключение диска.')
 return target

def choose13(state,root,ident,token,name):
 # Only Electron's native directory picker can issue a one-use grant.
 grant=state.root/'project-pick13.json'
 info=json.loads(grant.read_text('utf8')) if grant.is_file() else {}
 if not idok(token) or info.get('token')!=token or time.time()*1000-info.get('at',0)>3600000:
  raise ValueError('Повторно выберите папку проекта')
 base=Path(info['base'])
 if not base.is_absolute() or not base.is_dir() or base.resolve()!=base:raise ValueError('Папка недоступна')
 stem=re.sub(r'[<>:"/\\|?*\x00-\x1f]','_',str(name))[:90].strip(' .') or 'ZERO'
 if re.match(r'(?i)^(CON|NUL|PRN|AUX|COM\d|LPT\d)(\.|$)',stem):stem='ZERO '+stem
 for n in range(1,1001):
  dst=base/(stem if n==1 else f'{stem} ({n})')
  try:dst.mkdir()
  except FileExistsError:continue
  _atomic(dst/'.zero13',{'id':ident})
  _atomic(root/ident/'location13.json',{'folder':str(dst)})
  grant.unlink(missing_ok=True)
  return dst
 raise ValueError('Выберите другое имя проекта')

def media_cache(state,d,p,restore=False):
 # Each saved project remains usable if the shared media index goes missing.
 import hashlib
 cache=d/'cache';cache.mkdir(exist_ok=True)
 for asset in p['assets']:
  aid=asset['id'];src=state.paths.get(aid)
  if not re.fullmatch('[0-9a-f]{64}',aid):raise ValueError('Неверный ID исходника')
  if not src or not Path(src).is_file():
   if restore:
    from app import EXTS
    f=next((x for x in cache.glob(aid+'.*') if x.suffix in EXTS and not x.is_symlink()),None)
    if f:
     require_local(f)
     with f.open('rb') as stream:
      if hashlib.file_digest(stream,'sha256').hexdigest()!=aid:raise ValueError('Повреждён исходник проекта')
     temp=state.tmp/uuid.uuid4().hex
     try:
      shutil.copyfile(f,temp);state.register(aid,f.suffix,asset,temp)
     finally:temp.unlink(missing_ok=True)
   continue
  if restore:require_local(Path(src));continue
  src=Path(src);dest=cache/(aid+src.suffix)
  require_local(src);require_local(dest)
  if dest.is_file() and dest.stat().st_size==src.stat().st_size:continue
  tmp=cache/(uuid.uuid4().hex+'.tmp')
  try:
   shutil.copyfile(src,tmp);os.replace(tmp,dest)
  finally:tmp.unlink(missing_ok=True)
def _read_version(d,versions,chosen):
 f=next((v for v in versions if v.stem==str(chosen)),None) if chosen else next(iter(versions),None)
 if chosen and not f:raise ValueError('Версия не найдена')
 # A sync provider can deliver the index before the latest numbered file.
 # Never silently substitute a different revision for an explicit choice.
 if not chosen and (not f or not f.exists()):f=d/'project.zero'
 require_local(f)
 try:return json.loads(f.read_text('utf-8'))
 except FileNotFoundError:raise ValueError('Файл версии отсутствует. Проверьте синхронизацию или откройте другую версию.') from None
 except PermissionError:raise ValueError('Файл версии занят. Проверьте синхронизацию OneDrive.') from None
def _restore_main(path,original):
 if original is None:path.unlink(missing_ok=True)
 else:
  from app import atomic
  atomic(path,original)
def versions07(d,row):
 names=row.get('history07')
 if isinstance(names,list):
  return [d/(s+'.json') for s in names[:10] if isinstance(s,str) and re.fullmatch('[0-9]{1,22}',s)]
 return sorted((v for v in d.glob('*.json') if v.stem.isdigit()),reverse=True)[:10]
def handle(h,key,q,state,body,binary,validate):
 op=key.rsplit('/',1)[-1];get=h.command in ('HEAD','GET');req=json.loads(body or b'{}')
 directory=getattr(state,'projects_home',state.root)/'projects05';directory.mkdir(exist_ok=True);db=statefile(state)
 with state.lock:
  require_local(db)
  idx=json.loads(db.read_text('utf-8')) if db.is_file() else {}
  if op=='maintenance17':
   from library17 import maintenance
   send(h,maintenance(state,directory,idx,db,req,get));return True
  if not get and op=='number':
   counter=state.root/'project-counter06.json'
   last=int(json.loads(counter.read_text('utf-8'))) if counter.is_file() else 0
   names=[int(m[1]) for r in idx.values() if (m:=re.fullmatch(r'Project (\d{1,12})',r['name']))]
   number=max([last,*names])+1;_atomic(counter,number);send(h,{'name':f'Project {number}'});return True
  if get and op=='list':send(h,sorted(idx.values(),key=lambda row:-row['updated']));return True
  if op=='recover' and get:
   f=state.root/'autosave.redcon';prev=getattr(state,'previous_unclosed',False)
   send(h,{'available':bool(prev and f.exists()),'updated':round(f.stat().st_mtime*1000) if f.exists() else None});return True
  if op=='close' and not get:
   if not getattr(state,'previous_unclosed',False):
    (state.root/'session-active.zero').unlink(missing_ok=True)
   send(h,{'ok':True});return True
  if op=='save' and not get:
   p=validate(req['project']);ident=req.get('id') or uuid.uuid4().hex
   if not idok(ident):raise ValueError('Неверный ID проекта')
   old=idx.get(ident,{});d=directory/ident;d.mkdir(exist_ok=True)
   if req.get('folderToken13') and not req.get('id'):
    d=choose13(state,directory,ident,req['folderToken13'],p.get('name'))
   else:d=folder13(directory,ident)
   if old.get('trash'):raise ValueError('Сначала восстановите проект из корзины')
   media_cache(state,d,p);stamp=time.time_ns();f=d/(str(stamp)+'.json')
   # The index publishes only fully committed snapshots. Never rotate backups on a failed write.
   previous=versions07(d,old);allfiles=[f,*previous]
   main=d/'project.zero';require_local(main)
   original=main.read_bytes() if main.is_file() else None
   # Do not rotate one of the ten real restore points for closing an unchanged edit.
   # Check both committed copies. Manual Save Version remains explicit.
   if req.get('auto20') is True and old and original and previous and previous[0].is_file():
    encoded=json.dumps(p,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf8')
    if original==encoded and previous[0].read_bytes()==encoded:
     send(h,old);return True
   poster=p.get('coverPoster05','')
   if not isinstance(poster,str) or len(poster)>160000 or not re.fullmatch(r'data:image/jpeg;base64,[A-Za-z0-9+/=]+',poster):poster=None
   size=sum(Path(state.paths[a['id']]).stat().st_size for a in p['assets'] if a['id'] in state.paths)
   _atomic(f,p);changed=False
   try:
    _atomic(main,p);changed=True
    row={'id':ident,'name':str(p.get('name') or 'ZERO')[:180],'updated':stamp//1000000,'size':size+f.stat().st_size,'cover':hint(p),'poster':poster,'duration':max([c['start']+c['duration'] for c in p.get('clips',[])]+[r['end'] for r in p.get('captions',[])]+[0]),'versions':min(10,len(allfiles)),'history07':[v.stem for v in allfiles[:10]],'trash':False}
    frame=p.get('frame17') or {}
    if isinstance(frame,dict) and any(frame.get('asset')==a.get('id') for a in p.get('assets',[])) and isinstance(frame.get('ms'),(int,float)):row['frame17']={'asset':frame['asset'],'ms':frame['ms']}
    idx[ident]=row;_atomic(db,idx)
   except Exception:
    if changed:_restore_main(main,original)
    f.unlink(missing_ok=True)
    raise
   if poster:
    import base64
    from app import atomic
    try:atomic(d/'cover.jpg',base64.b64decode(poster.split(',')[1],validate=True))
    except (OSError,ValueError):pass
   for x in allfiles[10:]:
    try:x.unlink(missing_ok=True)
    except OSError:pass
   send(h,row);return True
  ident=req.get('id') or q.get('id',[''])[0]
  if not idok(ident) or ident not in idx:raise ValueError('Проект не найден')
  row=idx[ident];d=directory/ident if op in ('purge','trash','restore') else folder13(directory,ident);versions=versions07(d,row)
  if op=='location13' and get:send(h,{'folder':str(d)});return True
  if op=='versions' and get:send(h,[{'id':v.stem,'updated':int(v.stem)//1000000} for v in versions]);return True
  if not get and op in ('trash','restore','purge'):
   if op=='purge':
    if not row['trash'] or req.get('confirmed') is not True:raise ValueError('Подтвердите удаление из корзины')
    if d.is_symlink() or d.resolve().parent!=directory.resolve():raise ValueError('Недопустимый путь проекта')
    require_local(d)
    # Keep all contents intact until the index commits. The staging name
    # is generated here, never supplied by the client.
    staged=directory/('.purge-'+uuid.uuid4().hex)
    os.replace(d,staged)
    try:
     del idx[ident];_atomic(db,idx)
    except Exception:
     os.replace(staged,d);raise
    try:shutil.rmtree(staged)
    except OSError as exc:raise ValueError('Проект удалён из списка, но часть файлов занята. Остаток в '+staged.name) from exc
   else:
    row['trash']=op=='trash';_atomic(db,idx)
   send(h,{'ok':True});return True
  chosen=req.get('version') or q.get('version',[None])[0]
  p=_read_version(d,versions,chosen)
  if not chosen:p['name']=row['name']
  if op=='open' and get:validate(p);media_cache(state,d,p,True);send(h,p);return True
  if op=='package' and get:
   media_cache(state,d,p,True)
   out=state.pack(p)
   try:h.sendfile(out,'ZERO-project.zero.zip')
   finally:out.unlink(missing_ok=True)
   return True
  if get:return False
  if op=='rename':
   row['name']=str(req.get('name','')).strip()[:180] or 'ZERO';p['name']=row['name']
   main=d/'project.zero';require_local(main);original=main.read_bytes() if main.is_file() else None
   _atomic(main,p);row['updated']=time.time_ns()//1000000
   try:_atomic(db,idx)
   except Exception:
    _restore_main(main,original);raise
  elif op=='duplicate':
   media_cache(state,d,p,True)
   if any(a['id'] not in state.paths or not Path(state.paths[a['id']]).is_file() for a in p['assets']):
    raise ValueError('Не все исходники доступны. Дождитесь синхронизации или восстановите кэш проекта.')
   ident2=uuid.uuid4().hex;copy=directory/ident2;copy.mkdir()
   try:
    media_cache(state,copy,p);now=time.time_ns();p['name']=row['name']+' · копия'
    _atomic(copy/(str(now)+'.json'),p);_atomic(copy/'project.zero',p)
    idx[ident2]={**row,'id':ident2,'updated':now//1000000,'name':p['name'],'versions':1,'history07':[str(now)],'trash':False}
    _atomic(db,idx)
   except Exception:
    if not copy.is_symlink() and copy.resolve().parent==directory.resolve():shutil.rmtree(copy,ignore_errors=True)
    raise
  else:return False
  send(h,{'ok':True});return True
