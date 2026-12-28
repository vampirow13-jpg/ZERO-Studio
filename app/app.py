"""ZERO 0.5 for Windows: local media library, project packages, export queue.
Launch: python app.py [--port 0] [--no-browser] [--profile PATH]
"""
import argparse, hashlib, io, json, math, mimetypes, os, re, secrets, shutil, subprocess, sys, tempfile, threading, time, uuid, webbrowser, zipfile
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit, parse_qs
from concurrent.futures import ThreadPoolExecutor

BASE=Path(__file__).resolve().parent
EXTS={'.mp4':'video','.mov':'video','.mkv':'video','.avi':'video','.webm':'video','.m4v':'video','.mpg':'video','.mts':'video','.mpeg':'video','.m2ts':'video','.png':'image','.jpg':'image','.jpeg':'image','.webp':'image','.bmp':'image','.gif':'image','.tiff':'image','.wav':'audio','.mp3':'audio','.m4a':'audio','.aac':'audio','.flac':'audio','.ogg':'audio','.opus':'audio','.aiff':'audio'}
EXTS.update({'.'+s:k for k,names in {'video':'flv wmv ts mxf 3gp ogv','audio':'wma ac3 aif','image':'tif heic heif avif'}.items() for s in names.split()})
FORMATS={'mp4','webm','gif','png','mov','wav','flac','mp3','jpeg','webp','aac'}
HEX=re.compile(r'[0-9a-f]{64}\Z')
def ref(x): return isinstance(x,str) and HEX.fullmatch(x)
def safe_name(x):
    return (str(x).replace('\\','/').split('/')[-1].strip() or 'clip')[:180]
def num(x,lo,hi):
    if isinstance(x,bool) or not isinstance(x,(int,float)) or not math.isfinite(x) or not lo<=x<=hi: raise ValueError('Invalid numeric value')
    return x
def binary(name):
    key='REDCON_'+name.upper()
    if os.getenv(key): return os.environ[key]
    suffix='.exe' if sys.platform.startswith('win') else ''
    for d in (BASE/'bin',BASE/'tools',BASE.parent/'bin'):
        p=d/(name+suffix)
        if p.is_file(): return str(p)
    return shutil.which(name) or name
def default_project():
    return dict(version=1,ticksPerSecond=1000,name='ZERO',outputColorSpace05='srgb',width=1920,height=1080,fps=24,background='#172633',tracks=[dict(id='v1',kind='video',name='Video 1'),dict(id='v2',kind='video',name='Overlay'),dict(id='a1',kind='audio',name='Audio'),dict(id='t1',kind='text',name='Titles')],assets=[],clips=[],markers=[],captions=[])
def validate(p):
    import model05
    if isinstance(p,dict) and p.get('version')==2:p=model05.decode(p)
    if not isinstance(p,dict) or p.get('version')!=1 or p.get('ticksPerSecond',1000)!=1000: raise ValueError('Unsupported project version/timebase')
    for key,limit in [('tracks',256),('assets',5000),('clips',10000),('captions',30000),('markers',10000)]:
        val=p.get(key,[])
        if not isinstance(val,list) or len(val)>limit or any(not isinstance(z,dict) for z in val): raise ValueError('Invalid '+key)
    for key in ('tracks','assets','clips'):
        ids=[z.get('id') for z in p[key]]
        if len(set(ids))!=len(ids) or any(not isinstance(v,str) or len(v)>256 for v in ids): raise ValueError('Invalid IDs '+key)
    aid={x['id'] for x in p['assets']}; tracks={x['id'] for x in p['tracks']}
    if any(not ref(x) for x in aid): raise ValueError('Assets must use content IDs')
    for c in p['clips']:
        if c['track'] not in tracks or (c.get('asset') and c['asset'] not in aid): raise ValueError('Broken clip reference')
        num(c['start'],0,24*3600*1000); num(c['duration'],1/240,24*3600*1000)
    return model05.check_graph(p)
def readjson(data): return json.loads(data.decode('utf-8-sig'),parse_constant=lambda v: (_ for _ in ()).throw(ValueError('Invalid JSON')))
def dump(x): return json.dumps(x,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
def atomic(path,data):
    tmp=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
    try:
        with tmp.open('wb') as f: f.write(data)
        for attempt in range(5):
            try:os.replace(tmp,path);break
            except PermissionError:
                if attempt==4:raise
                time.sleep(.08*2**attempt)
    finally:tmp.unlink(missing_ok=True)
class State:
    def __init__(self,root):
        self.root=Path(root); self.lock=threading.RLock()
        self.projects_home=Path(os.environ.get('ZERO05_PROJECTS_HOME') or self.root);self.cache_home=Path(os.environ.get('ZERO05_CACHE_HOME') or self.root)
        self.media=self.root/'media'; self.exports=self.root/'exports'; self.tmp=self.root/'temp'
        for k in (self.media,self.exports,self.tmp): k.mkdir(parents=True,exist_ok=True)
        session=self.root/'session-active.zero';self.previous_unclosed=session.exists()
        self.jobs={}; self.pool=ThreadPoolExecutor(max_workers=1,thread_name_prefix='render')
        self.catalog={}; self.registry={}; self.paths={}
        import export05;export05.restore(self)
        manifest=BASE/'content'/'manifest.json'
        if manifest.is_file(): self.catalog={r['id']:r for r in readjson(manifest.read_bytes())}
        for path in self.media.glob('*.json'):
            try:
                a=readjson(path.read_bytes()); ident=a['id']; ext=a['_ext']
                if not ref(ident) or ext not in EXTS: continue
                file=self.media/(ident+ext)
                if file.is_file(): self.registry[ident]=a; self.paths[ident]=str(file)
            except (OSError, ValueError,KeyError): pass
    def register(self,ident,ext,meta,temp):
        if not ref(ident) or ext not in EXTS: raise ValueError('Unsupported asset')
        with self.lock:
            if ident in self.registry and self.paths.get(ident) and Path(self.paths[ident]).is_file(): return self.public(self.registry[ident])
            tgt=self.media/(ident+ext); os.replace(temp,tgt)
            a={**meta,'id':ident,'_ext':ext,'kind':(meta.get('kind') if meta.get('kind') in ('audio','image','video') else EXTS[ext]),'name':safe_name(meta.get('name','Media'+ext))}
            atomic(self.media/(ident+'.json'),dump(a)); self.registry[ident]=a; self.paths[ident]=str(tgt)
            return self.public(a)
    @staticmethod
    def public(a): return {k:v for k,v in a.items() if not k.startswith('_')}
    def upload(self,path,name,ident):
        ext=Path(name).suffix.lower()
        # Probe the container signature before decoding HEIF or animated stickers.
        with path.open('rb') as source:head=source.read(32)
        if head[4:8]==b'ftyp' and head[8:12] in (b'heic',b'heix',b'hevc',b'hevx',b'mif1',b'msf1') and b'avif' not in head:
            out=self.tmp/(uuid.uuid4().hex+'.png')
            try:
                subprocess.run([sys.executable,'-B',str(BASE/'heif06.py'),str(path),str(out)],capture_output=True,timeout=45,check=True)
                with out.open('rb') as f:converted=hashlib.file_digest(f,'sha256').hexdigest()
                return self.upload(out,name+'.png',converted)
            except subprocess.SubprocessError as e:raise ValueError('Не удалось декодировать HEIC. Проверьте доступ и размер изображения.') from e
            finally:out.unlink(missing_ok=True)
        if head.startswith(b'GIF8'):ext='.gif'
        elif head[8:12]==b'WEBP':ext='.webp'
        if ext in ('.gif','.webp'):
            import text05
            info=text05.sticker_info(path)
            if info:
                return self.register(ident,ext,dict(name=name,kind='image',duration=3000,width=info['width'],height=info['height'],hasAudio=False,sticker05={'cycle':info['cycle'],'frames':len(info['delays'])}),path)
        try:
            proc=subprocess.run([binary('ffprobe'),'-v','error','-protocol_whitelist','file,pipe','-show_format','-show_streams','-of','json',str(path)],capture_output=True,timeout=30)
            obj=readjson(proc.stdout); streams=obj['streams']; video=next((s for s in streams if s.get('codec_type')=='video' and not s.get('disposition',{}).get('attached_pic')),{})
            duration=round(float(obj.get('format',{}).get('duration',video.get('duration',5)))*1000)
            if any(s.get('codec_tag_string') in ('encv','enca') or any('encrypt' in str(x.get('side_data_type','')).lower() for x in s.get('side_data_list',[])) for s in streams):
                raise PermissionError('DRM')
            fmt=obj.get('format',{});codec=video.get('codec_name','')
            still=fmt.get('format_name','').endswith('_pipe') or fmt.get('format_name') in ('image2','gif') or fmt.get('tags',{}).get('major_brand','').strip() in ('heic','heix','avif','mif1')
            kind=('image' if still else 'video') if video else 'audio'
            if EXTS.get(ext)!=kind:
                ext=({'png':'.png','mjpeg':'.jpg','tiff':'.tiff','bmp':'.bmp','gif':'.gif','webp':'.webp','av1':'.avif','hevc':'.heic'}.get(codec,'.png') if still else '.mp4' if video else '.m4a')
            if kind=='video' and not video and any(v.get('codec_type')=='audio' for v in streams):kind='audio'
            if kind in ('image','video') and not video or kind=='audio' and not any(s.get('codec_type')=='audio' for s in streams): raise ValueError('Invalid stream')
            meta=dict(name=name,kind=kind,audioChannels=next((s.get('channels') for s in streams if s.get('codec_type')=='audio'),None),container06=fmt.get('format_name'),codec06=codec,proxy06=kind=='video' and (video.get('width',0)>1920 or video.get('height',0)>1080 or codec in ('hevc','av1','prores','dnxhd')),transfer=str(video.get('color_transfer','')),primaries=str(video.get('color_primaries','')),duration=5000 if kind=='image' else max(1,duration),width=video.get('width',0),height=video.get('height',0),hasAudio=any(s.get('codec_type')=='audio' for s in streams))
        except PermissionError as e:raise ValueError('Защищённые файлы DRM не поддерживаются. Проверьте доступ к исходнику.') from e
        except subprocess.TimeoutExpired as e: raise ValueError('Не удалось прочитать файл за 30 секунд; проверьте доступ к исходнику и повторите импорт') from e
        except (KeyError,ValueError,OSError) as e:
            medium={'video':'видеопоток','image':'изображение','audio':'аудиопоток'}.get(EXTS.get(ext),'медиафайл')
            raise ValueError('Не удалось прочитать '+medium+': проверьте файл и кодек. Защищённые файлы DRM не поддерживаются') from e
        return self.register(ident,ext,meta,path)
    def unpack(self,src):
        try:return self._unpack_zip(src)
        except zipfile.BadZipFile as e:raise ValueError('Это не ZIP-архив проекта или архив повреждён. Проверьте файл и повторите открытие') from e
    def _unpack_zip(self,src):
        with zipfile.ZipFile(src) as z:
            if len(z.infolist())>10020 or sum(f.file_size for f in z.infolist())>8*1024**3: raise ValueError('Проект слишком велик: ограничение 8 ГиБ и 10020 файлов')
            if not {'project.zero','project.redcon'}.intersection(z.namelist()):raise ValueError('В архиве нет проекта ZERO или RedCon. Выберите сохранённый проект, а не обычную папку с медиа')
            proj=z.getinfo('project.zero') if 'project.zero' in z.namelist() else z.getinfo('project.redcon')
            if proj.file_size>16*1024**2: raise ValueError('Описание проекта превышает 16 МиБ')
            p=validate(readjson(z.read(proj)))
            candidates={}
            for inf in z.infolist():
                m=re.fullmatch(r'media/([0-9a-f]{64})(\.[a-zA-Z0-9]+)',inf.filename)
                if m and m.group(2).lower() in EXTS: candidates[m.group(1)]=(inf,m.group(2).lower())
            for a in p['assets']:
                ident=a['id']
                if ident not in candidates: raise ValueError('В архиве отсутствует медиафайл '+a.get('name',ident[:8]))
                inf,ext=candidates[ident]; temp=self.tmp/uuid.uuid4().hex
                try:
                    digest=hashlib.sha256()
                    with z.open(inf) as f,temp.open('wb') as out:
                        while True:
                            chunk=f.read(1024*1024)
                            if not chunk: break
                            out.write(chunk);digest.update(chunk)
                    if digest.hexdigest()!=ident: raise ValueError('Медиафайл в архиве повреждён: контрольная сумма не совпадает')
                    self.register(ident,ext,a,temp)
                finally: temp.unlink(missing_ok=True)
        return p
    def pack(self,p):
        import model05
        p=validate(p); tmp=self.tmp/(uuid.uuid4().hex+'.zero.zip')
        try:
            with zipfile.ZipFile(tmp,'w',allowZip64=True) as z:
                z.writestr('project.zero',dump(model05.encode(p)),compress_type=zipfile.ZIP_DEFLATED)
                # Readers from v0.4 can inspect the v1 view; project.zero is authoritative in ZERO.
                z.writestr('project.redcon',dump(p),compress_type=zipfile.ZIP_DEFLATED)
                for a in p['assets']:
                    path=Path(self.paths[a['id']]);z.write(path,'media/'+path.name)
                from studio_media import portable_credits
                for name,data in portable_credits(p).items():z.writestr(name,data,compress_type=zipfile.ZIP_DEFLATED)
            return tmp
        except Exception: tmp.unlink(missing_ok=True);raise
    def enqueue(self,req):
        import export05
        return export05.enqueue(self,req,validate,binary)
class Handler(BaseHTTPRequestHandler):
    server_version='ZERO/0.5'
    def log_message(self,*args): pass
    def sendb(self,data,kind='application/json',status=200):
        self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','no-store');self.end_headers()
        if self.command!='HEAD': self.wfile.write(data)
    def sendfile(self,p,attachment=None):
        p=Path(p); size=p.stat().st_size; start=0;end=size-1;partial=False
        rng=self.headers.get('Range','')
        if rng:
            m=re.fullmatch(r'bytes=(\d*)-(\d*)',rng)
            if not m or (not m[1] and not m[2]): self.sendb(b'Invalid range','text/plain',416);return
            if not m[1]:start=max(0,size-int(m[2]))
            else:start=int(m[1]);end=min(size-1,int(m[2])) if m[2] else size-1
            if not 0<=start<=end<size:self.sendb(b'Invalid range','text/plain',416);return
            partial=True
        self.send_response(206 if partial else 200);self.send_header('Content-Type',mimetypes.guess_type(str(p))[0] or 'application/octet-stream');self.send_header('Accept-Ranges','bytes')
        self.send_header('X-Content-Type-Options','nosniff')
        if partial:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        if attachment:
            from urllib.parse import quote
            safe=re.sub(r'[^a-zA-Z0-9_. -]','_',safe_name(attachment))
            self.send_header('Content-Disposition', 'attachment; filename="'+safe+'"; filename*=UTF-8'+chr(39)*2+quote(safe_name(attachment),safe=''))
        self.send_header('Content-Length',str(end-start+1));self.end_headers()
        if self.command=='HEAD': return
        with p.open('rb') as f:
            f.seek(start);rem=end-start+1
            while rem:
                chunk=f.read(min(262144,rem))
                if not chunk:break
                self.wfile.write(chunk);rem-=len(chunk)
    def prefs04(self,raw=None,script=False):
        file=self.server.state.root/'editor-preferences-v1.json'
        allowed={'rc.lang':('ru','en'),'studio.compact':('0','1'),'rc.studio.magnet':('off','on'),'redcon.asr.lang':('ru','en','auto')}
        with self.server.state.lock:
            old=readjson(file.read_bytes()) if file.exists() else {}
            if raw is not None:
                incoming=readjson(raw)
                if not isinstance(incoming,dict) or any(k not in allowed or v not in allowed[k] for k,v in incoming.items()):raise ValueError('Invalid preferences')
                old.update(incoming);atomic(file,dump(old))
            old={k:v for k,v in old.items() if k in allowed and v in allowed[k]}
        if not script:return self.sendb(dump(old))
        head=b"try{for(const [k,v] of Object.entries("+dump(old)+b"))localStorage.setItem(k,v)}catch{};window.rcPersistPref=(k,v)=>{try{localStorage.setItem(k,v)}catch{};return fetch('/api/preferences',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({[k]:v}),keepalive:true}).catch(()=>{})};"
        return self.sendb(head,'text/javascript; charset=utf-8')
    def layout(self,raw=None):
        p=self.server.state.root/'workspace-layout-v1.json'
        if raw is not None:
            obj=readjson(raw)
            if not isinstance(obj,dict):raise ValueError('Expected layout object')
            val={k:round(num(obj[k],lo,hi),5) for k,lo,hi in [('leftRatio',.12,.55),('rightRatio',.12,.5),('timelineRatio',.15,.74)]}
            if val['leftRatio']+val['rightRatio']>.83:raise ValueError('Center panel too narrow')
            atomic(p,dump(val))
        return self.sendb(p.read_bytes() if p.is_file() else b'null')
    def route(self):
        url=urlsplit(self.path); key=url.path; query=parse_qs(url.query)
        state=self.server.state
        if self.headers.get('Host','')!=self.server.expected_host or self.headers.get('Sec-Fetch-Site')=='cross-site' or self.headers.get('Origin') not in (None,'http://'+self.server.expected_host): return self.sendb(dump({'error':'Local origin required'}),status=403)
        if self.command in ('GET','HEAD'):
            if key.startswith('/api/zero/'):
                from zero_api05 import dispatch
                if dispatch(self,key,query,state,b'',binary,validate):return
            if key=='/profile04.js':return self.prefs04(script=True)
            if key=='/api/preferences':return self.prefs04()
            if key=='/api/workspace/layout':return self.layout()
            if key.startswith('/api/audio04/'):
                from audio04 import handle
                if handle(self,key,query,state,b'',binary,validate): return
            if key.startswith('/api/asr'):
                from asr import handle as asr_handle
                if asr_handle(self,key,query,state,b''): return
            if key.startswith('/api/shelf'):
                from workspace import handle
                if handle(self,key,query,state,b'',validate,atomic,binary): return
            if key.startswith('/api/studio/'):
                from studio_media import handle
                if handle(self,key,query,state,binary,dump):return
            import sample_projects
            if key in sample_projects.ROUTES:
                with sample_projects.open_example(key) as project:
                    return self.sendb(dump(state.unpack(project)))
            if key=='/api/autosave':
                file=state.root/'autosave.redcon'
                if not query.get('history06'):return self.sendb(file.read_bytes() if file.is_file() else b'null')
                with state.lock:
                    payload=file.read_bytes();steps=[]
                    try:
                        history=readjson((state.root/'actions06.zero').read_bytes())
                        if history['digest']==hashlib.sha256(payload).hexdigest():
                            steps=[validate(v) for v in history['undo'][-10:]]
                    except (OSError,TypeError,KeyError,ValueError,AttributeError):pass
                    return self.sendb(dump({'project':validate(readjson(payload)),'undo':steps}))
            if key=='/api/library':return self.sendb(dump(list(state.catalog.values())))
            if key.startswith('/library/') and key[9:] in state.catalog:
                return self.sendfile(BASE/'content'/state.catalog[key[9:]]['path'])
            if key=='/api/fonts':
                f=BASE/'typefaces'/'manifest.json';return self.sendb(f.read_bytes() if f.is_file() else b'[]')
            if key.startswith('/typeface/') and re.fullmatch('[a-z0-9]{1,48}',key[len('/typeface/'):]):
                return self.sendfile(BASE/'typefaces'/key[len('/typeface/'):]/'regular.ttf')
            if key=='/api/new':return self.sendb(dump(default_project()))
            if key=='/api/jobs':
                with state.lock: body=dump(list(state.jobs.values())[::-1])
                return self.sendb(body)
            if key=='/api/assets':return self.sendb(dump([state.public(a) for a in list(state.registry.values())]))
            if key.startswith('/media/') and ref(key[7:]) and key[7:] in state.paths:return self.sendfile(state.paths[key[7:]])
            if re.fullmatch(r'/export/[0-9a-f]{32}\.(mp4|mov|webm|gif|png|jpeg|webp|wav|mp3|flac|aac|srt|vtt)',key):
                f=state.exports/key.split('/')[-1];j=state.jobs.get(f.stem,{})
                if j.get('status')!='done':return self.sendb(dump({'error':'Результат ещё не готов'}),status=404)
                return self.sendfile(f,j.get('filename','ZERO-export'+f.suffix))
            if re.fullmatch(r'/(?:[a-zA-Z0-9_./-]+)?',key) and '..' not in key:
                root=(BASE/'web').resolve();f=(root/(key.strip('/') or 'index.html')).resolve()
                if f.is_relative_to(root) and f.is_file():return self.sendfile(f)
            return self.sendb(dump({'error':'Not found'}),status=404)
        length=int(self.headers.get('Content-Length',-1));limit=2*1024**3 if key in ('/api/import','/api/open') else 16*1024**2
        if not 0<=length<=limit:return self.sendb(dump({'error':'Invalid content length'}),status=413)
        if key in ('/api/import','/api/open'):
            name=safe_name(query.get('name',['Media'])[0]);tmp=state.tmp/(uuid.uuid4().hex+ (Path(name).suffix[:12] if key=='/api/import' else '.zip')); digest=hashlib.sha256()
            try:
                with tmp.open('wb') as out:
                    while length:
                        block=self.rfile.read(min(1048576,length))
                        if not block: raise ValueError('Incomplete upload')
                        length-=len(block); digest.update(block);out.write(block)
                if key=='/api/import' and query.get('relink05'):
                    from media05 import wanted
                    if not wanted(state,query['relink05'][0],digest.hexdigest()):return self.sendb(dump({'matched':False}))
                if key=='/api/import' and query.get('expect05') and query['expect05'][0]!=digest.hexdigest():raise ValueError('Содержимое файла не совпадает с ожидаемым исходником')
                result=state.unpack(tmp) if key=='/api/open' else state.upload(tmp,name,digest.hexdigest())
                return self.sendb(dump(result))
            finally:tmp.unlink(missing_ok=True)
        b=self.rfile.read(length)
        if key.startswith('/api/zero/'):
            from zero_api05 import dispatch
            if dispatch(self,key,query,state,b,binary,validate):return
        if key=='/api/preferences':return self.prefs04(b)
        if key=='/api/workspace/layout':return self.layout(b)
        if key.startswith('/api/audio04/'):
            from audio04 import handle
            if handle(self,key,query,state,b,binary,validate): return
        if key.startswith('/api/studio/'):
            from studio_media import handle
            if handle(self,key,query,state,binary,dump):return
        if key.startswith('/api/asr'):
            from asr import handle as asr_handle
            if asr_handle(self,key,query,state,b): return
        if key.startswith('/api/shelf') or key=='/api/sync':
            from workspace import handle
            if handle(self,key,query,state,b,validate,atomic,binary): return
        if key=='/api/autosave':
            p=readjson(b);steps=[]
            if query.get('history06') and isinstance(p,dict) and 'project' in p and 'version' not in p:
                steps=p.get('undo',[]);p=p['project']
                if not isinstance(steps,list) or len(steps)>10 or len(dump(steps))>2*1024**2:steps=[]
            p=validate(p);payload=dump(p)
            with state.lock:
                atomic(state.root/'autosave.redcon',payload)
                # Returning to the launcher closes one session but leaves this server alive.
                # Arm recovery again on the first valid draft of the next project.
                marker=state.root/'session-active.zero'
                if not marker.exists():atomic(marker,str(time.time()).encode('ascii'))
                state.previous_unclosed=False
                if query.get('history06'):
                    atomic(state.root/'actions06.zero',dump({'digest':hashlib.sha256(payload).hexdigest(),'undo':steps}))
                ident=query.get('library',[''])[0]
                if re.fullmatch('[0-9a-f]{32}',ident):
                    import home05
                    d=home05.folder13(state.projects_home/'projects05',ident)
                    if d.is_dir() and not d.is_symlink():atomic(d/'journal.zero',dump({'project':p,'undo':steps}))
            return self.sendb(dump({'ok':True}))
        if key=='/api/library/add':
            item=state.catalog[readjson(b)['id']];f=BASE/'content'/item['path']; ident=item['sha256']
            if ident not in state.registry:
                tmp=state.tmp/(uuid.uuid4().hex+f.suffix);shutil.copyfile(f,tmp)
                try:a=state.upload(tmp,item['name']+f.suffix,ident)
                finally:tmp.unlink(missing_ok=True)
            else:a=state.public(state.registry[ident])
            return self.sendb(dump(a))
        if key=='/api/save':
            f=state.pack(readjson(b))
            try:return self.sendfile(f,'project.zero.zip')
            finally:f.unlink(missing_ok=True)
        if key=='/api/render':return self.sendb(dump(state.enqueue(readjson(b))),status=202)
        if key=='/api/cancel':
            with state.lock:
                j=state.jobs[query['id'][0]]
                if j['status'] in ('queued','running'):j.update(status='cancelled',ended=time.time());__import__('export05').persist(state)
            return self.sendb(dump(j))
        return self.sendb(dump({'error':'Not found'}),status=404)
    def handle_req(self):
        try:self.route()
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError): pass
        except Exception as e:
            try:self.sendb(dump({'error':str(e)[:500]}),status=400)
            except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    do_GET=do_POST=do_HEAD=handle_req
# A document opens a burst of parallel local connections for JS, CSS and
# timeline thumbnails. A pending connection must not displace the next decoder.
class StudioHTTPServer(ThreadingHTTPServer):
    request_queue_size = 64

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--port',type=int,default=0);ap.add_argument('--no-browser',action='store_true');ap.add_argument('--profile');ap.add_argument('--browser-tab',action='store_true',help='Use the normal default browser rather than an app window');args=ap.parse_args()
    state=State(args.profile or os.getenv('ZERO_SOURCE_PROFILE') or Path(os.getenv('LOCALAPPDATA') or Path.home())/'ZEROStudio05-source')
    server=StudioHTTPServer(('127.0.0.1',args.port),Handler);server.state=state; server.expected_host='127.0.0.1:'+str(server.server_port)
    addr='http://'+server.expected_host;print(addr,flush=True)
    if not args.no_browser:
        from desktop_window import launch
        launch(addr,state.root,args.browser_tab)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
if __name__=='__main__':main()
