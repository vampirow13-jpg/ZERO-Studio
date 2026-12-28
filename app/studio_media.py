"""Read-only, file-backed previews and curated clips for RedCon Studio. No external URL inputs."""
import base64, math, array, hashlib, json, os, re, shutil, subprocess, sys, tempfile, threading, uuid
from pathlib import Path
BASE=Path(__file__).resolve().parent
_gate=threading.BoundedSemaphore(3)
_locks=[threading.Lock() for _ in range(97)]
def _run(cmd, **opts):
    res=subprocess.run(cmd,stderr=subprocess.PIPE,stdin=subprocess.DEVNULL,timeout=opts.pop('timeout',45),**opts)
    if res.returncode: raise ValueError('Не удалось построить предпросмотр медиа')
    return res
def _waveform(ff, src, duration, offset=None):
    """Stream both channels. Quantise peaks on a square-root scale, one byte per bin."""
    rate=48000
    step=max(48,math.ceil(duration*rate/120000))
    stride=4*step
    peaks=bytearray();levels=bytearray()
    dot=getattr(math,'sumprod',lambda a,b:sum(x*y for x,y in zip(a,b)))
    cmd=ff+([] if offset is None else ['-ss',str(offset)])+['-i',src]+([] if offset is None else ['-t',str(duration)])+['-map','0:a:0','-vn','-ac','2','-ar',str(rate),'-c:a','pcm_s16le','-f','s16le','pipe:1']
    with subprocess.Popen(cmd,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as proc:
        guard=threading.Timer(min(1800,max(45,duration*.33)),proc.kill)
        guard.daemon=True
        guard.start()
        try:
            while block:=proc.stdout.read(stride*max(1,262144//stride)):
                pcm=array.array('h')
                pcm.frombytes(block)
                if sys.byteorder=='big':pcm.byteswap()
                for i in range(0,len(pcm),step*2):
                    pair=pcm[i:i+step*2]
                    amp=max(-min(pair),max(pair))
                    peaks.append(round(255*math.sqrt(amp/32768)))
                    energy=dot(pair,pair)/len(pair)
                    levels.append(round(255*math.sqrt(math.sqrt(energy)/32768)))
            if proc.wait() or not peaks:raise ValueError('Ошибка чтения аудиодорожки')
        finally:
            guard.cancel()
            if proc.poll() is None:proc.kill()
    # Keep the 128-bin card preview in the same cache entry, without decoding again.
    n=len(peaks)
    card=[round((max(peaks[i*n//128:max(i*n//128+1,(i+1)*n//128)])/255)**2,5) for i in range(128)]
    return {'durationSeconds':duration,'peaks':card,'stepMs':step*1000/rate,'rms':base64.b64encode(levels).decode('ascii'),'envelope':base64.b64encode(peaks).decode('ascii')}
def _short_strip20(ff,source,target,duration,asset):
    """Seek long footage. Decode small shots once for all six filmstrip cells."""
    pixels=max(1,int(asset.get('width') or 1920))*max(1,int(asset.get('height') or 1080))
    if asset.get('kind')!='video' or duration>8 or pixels*duration>9000000:return False
    # Same time centres as the six-seek fallback, including short VFR sources.
    # Repeat the last valid picture if the video ends before its audio.
    filt=(f"setpts=PTS-STARTPTS,select='gte(t,min({max(0,duration-.1):.7f},(selected_n+0.3)*{duration/6:.9f}))',"
          "scale=128:72:force_original_aspect_ratio=decrease,pad=128:72:(ow-iw)/2:(oh-ih)/2:color=0x12161b,"
          "format=rgb24,tpad=stop_mode=clone:stop=6,tile=6x1:nb_frames=6")
    try:
        _run(ff+['-i',source,'-map','0:v:0','-frames:v','1','-an','-vf',filt,'-q:v','3','-threads','1',str(target)],
             stdout=subprocess.DEVNULL,timeout=12)
        return target.is_file() and target.stat().st_size>0
    except (OSError,ValueError,subprocess.TimeoutExpired):
        return False

def preview(state,ident,mode,binary):
    if not re.fullmatch(r'[a-f0-9]{64}',ident) or ident not in state.paths: raise KeyError('Медиа не найдено')
    if mode not in ('poster','strip','wave'): raise ValueError('Unknown preview')
    extmat={'poster':'jpg','strip':'jpg','wave':'json'}; cache=getattr(state,'cache_home',state.root)/'previews-v1';cache.mkdir(exist_ok=True)
    dst=cache/(ident+'-'+('wave10' if mode=='wave' else mode)+'.'+extmat[mode])
    if dst.is_file():return dst
    with _locks[(int(ident[:8],16)+len(mode))%len(_locks)]:
        if dst.is_file():return dst
        s=state.registry[ident];kind=s['kind'];duration=max(.001,float(s.get('duration',5000))/1000)
        ff=[binary('ffmpeg'),'-nostdin','-y','-loglevel','error','-threads','2','-filter_threads','1']
        src=state.paths[ident]; allow=['-protocol_whitelist','file,pipe']; new=cache/(uuid.uuid4().hex+'.'+extmat[mode])
        try:
            with _gate:
                if mode=='wave':
                    data=_waveform(ff+allow,src,duration) if kind=='audio' or s.get('hasAudio') else {'peaks':[0]*128,'durationSeconds':duration}
                    new.write_text(json.dumps(data,separators=(',',':')),'utf-8')
                elif kind=='audio':raise ValueError('Для аудио доступна форма волны')
                elif mode=='poster':
                    ss=min(max(0.0,duration-.1),min(1,duration*.15)) if kind=='video' else 0
                    _run(ff+allow+(['-ss',f'{ss:.5f}'] if ss else [])+['-i',src,'-map','0:v:0','-frames:v','1','-an','-vf','scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2:color=0x12161b','-q:v','3','-threads','1',str(new)],stdout=subprocess.DEVNULL)
                elif not _short_strip20(ff+allow,src,new,duration,s):
                    w,h=128,72
                    def rgb(t):
                        return _run(ff+allow+(['-ss',f'{t:.6f}'] if t else [])+['-i',src,'-map','0:v:0','-frames:v','1','-an','-vf',f'scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x12161b','-c:v','rawvideo','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],stdout=subprocess.PIPE).stdout
                    cells=[]
                    for n in range(1 if kind=='image' else 6):
                        raw=rgb(max(0,min(duration-.1,duration*(n+.3)/6)) if kind!='image' else 0)
                        if len(raw)!=w*h*3: raw=cells[-1] if cells else rgb(0)
                        if len(raw)!=w*h*3: raise ValueError('Нечитаемый кадр')
                        cells.append(raw)
                    if len(cells)==1:cells*=6
                    pix=b''.join(c[r*w*3:(r+1)*w*3] for r in range(h) for c in cells)
                    proc=subprocess.run(ff+['-f','rawvideo','-pix_fmt','rgb24','-s',f'{w*6}x{h}','-i','pipe:0','-frames:v','1','-q:v','3','-threads','1',str(new)],input=pix,capture_output=True,timeout=20)
                    if proc.returncode:raise ValueError('Ошибка кодирования киноленты')
                if not new.is_file() or not new.stat().st_size:raise ValueError('Предпросмотр недоступен')
                os.replace(new,dst)
        finally:new.unlink(missing_ok=True)
    return dst
def proxy(state,ident,binary):
    """On-demand compatibility preview, only for a registered, immutable media ID."""
    if not re.fullmatch(r'[a-f0-9]{64}',ident) or ident not in state.paths:raise KeyError('Медиа не найдено')
    kind=state.registry[ident]['kind']; ext={'video':'mp4','image':'png','audio':'m4a'}[kind]
    cache=getattr(state,'cache_home',state.root)/'proxies-v1';cache.mkdir(exist_ok=True);dst=cache/(ident+'.'+ext)
    if dst.is_file():return dst
    with _locks[int(ident[:8],16)%len(_locks)]:
        if dst.is_file():return dst
        temp=cache/(uuid.uuid4().hex+'.'+ext)
        try:
            with _gate:
                dur=state.registry[ident].get('duration',1000)/1000
                args=[binary('ffmpeg'),'-hide_banner','-nostdin','-v','error','-y','-threads','2','-filter_threads','1','-protocol_whitelist','file,pipe','-i',state.paths[ident],'-map_metadata','-1','-sn','-dn']
                size="scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2"
                if kind=='image':args+=['-map','0:v:0','-an','-vf',size,'-frames:v','1','-c:v','png','-pix_fmt','rgba']
                elif kind=='audio':args+=['-map','0:a:0','-vn','-c:a','aac','-ac','2','-ar','48000','-b:a','160k','-movflags','+faststart']
                else:args+=['-map','0:v:0','-map','0:a:0?','-vf',size+',setsar=1','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-ac','2','-ar','48000','-b:a','160k','-movflags','+faststart']
                _run(args+['-threads','2',str(temp)],stdout=subprocess.DEVNULL,timeout=min(3600,max(30,dur*2)))
                if not temp.is_file() or not temp.stat().st_size:raise ValueError('Не удалось создать прокси')
                os.replace(temp,dst)
        finally:temp.unlink(missing_ok=True)
    return dst
def _catalog():
    f=BASE/'studio_content'/'catalog.json'
    if not f.is_file():return []
    return json.loads(f.read_text('utf-8'))
def portable_credits(project):
    by_hash={r['sha256']:r for r in _catalog()}; result=[]; notices=set()
    for a in project.get('assets',[]):
        r=by_hash.get(a['id'])
        if r:
            result.append({'asset':a['id'],'title':r['title'],'author':r['author'],'license':r['license'],'source':r['source'],'upstreamPath':r.get('upstreamPath',''),**{k:r[k] for k in ('originalSource','originalLicense','originalTitle','licenseUrl','publicationCredit','origin') if k in r}})
            if r.get('licenseFile'):
                notices.add(Path(r['licenseFile']).name)
        elif isinstance(a.get('credit'),dict):
            result.append({'asset':a['id'],'title':a.get('name',''),**{k:v for k,v in a['credit'].items() if isinstance(v,str) and len(v)<4096}})
    files={}
    if result: files['CREDITS/asset-credits.json']=json.dumps(result,ensure_ascii=False,indent=2).encode()
    if result:files['CREDITS/credits.txt']=('ZERO Studio — media attribution\n\n'+'\n\n'.join(r.get('publicationCredit') or (r.get('title','')+' · '+r.get('author','')+' · '+(r.get('license') or r.get('rights') or '')+'\n'+r.get('source','')) for r in result)).encode('utf-8')
    # Only the fixed, locally shipped license list may be copied into a saved project.
    known={'Fluent-Emoji-MIT.txt','Kenney-animals-CC0.txt','Kenney-rpg-CC0.txt','Kenney-sci-CC0.txt','Kenney-ui-CC0.txt','Kenney-interface06-CC0.txt','recordings06-CC0.txt','Wyzowl-SFX-CC0.txt','ESC10-Field-CC-BY-3.0.txt','Sounds05-CREDITS.txt','Lucide-Feather-05.txt','Lucide-05-ISC.txt','Feather-05-MIT.txt'}
    for f in sorted(notices & known):
        files['CREDITS/'+f]=(BASE/'studio_content'/'licenses'/f).read_bytes()
    return files
def kit_zip(state,packid):
    import zipfile
    rows=[r for r in _catalog() if r.get('packId')==packid and r['category']=='sfx']
    if not rows:raise KeyError('Неизвестный набор')
    root=(BASE/'studio_content').resolve();destdir=state.tmp/'sound-kits';destdir.mkdir(exist_ok=True)
    fingerprint=hashlib.sha256(json.dumps(rows,sort_keys=True,ensure_ascii=True).encode()).hexdigest()
    dest=destdir/(packid+'-'+fingerprint[:14]+'.zip')
    with _locks[int(fingerprint[:8],16)%len(_locks)]:
        if dest.is_file():return dest
        tmp=dest.with_suffix('.partial')
        try:
            with zipfile.ZipFile(tmp,'w',zipfile.ZIP_STORED) as z:
                for r in rows:
                    f=(root/r['path']).resolve()
                    if not f.is_relative_to(root) or f.suffix.lower()!='.wav' or hashlib.sha256(f.read_bytes()).hexdigest()!=r['sha256']:raise ValueError('Повреждённый звук')
                    z.write(f,'WAV/'+f.name)
                z.writestr('CATALOG.json',json.dumps(rows,ensure_ascii=False,indent=2),compress_type=zipfile.ZIP_DEFLATED)
                for name,data in portable_credits({'assets':[{'id':r['sha256']} for r in rows]}).items():z.writestr(name,data,compress_type=zipfile.ZIP_DEFLATED)
            os.replace(tmp,dest)
        finally:tmp.unlink(missing_ok=True)
    return dest
def handle(handler,key,q,state,binary,dump):
    post=handler.command=='POST'
    m=re.fullmatch(r'/api/studio/soundkit/(field04|sfx04-[a-z-]{1,40}|sound05-(?:music|city))',key)
    if m and not post:
        handler.sendfile(kit_zip(state,m[1]),'ZERO-'+m[1]+'.zip');return True
    if key=='/api/studio/catalog' and not post:
        handler.sendb(dump(_catalog()));return True
    m=re.fullmatch(r'/api/studio/media/([a-f0-9]{64})',key)
    if m and not post:
        if q.get('kind')==['wave'] and 'block' in q:
            ident=m[1]
            if ident not in state.paths:raise KeyError('Медиа не найдено')
            s=state.registry[ident];offset=int(q['block'][0])*30
            length=min(30,float(s['duration'])/1000-offset)
            if offset<0 or length<=0 or not (s['kind']=='audio' or s.get('hasAudio')):raise ValueError('Неверный отрезок звука')
            ff=[binary('ffmpeg'),'-nostdin','-loglevel','error','-threads','2','-filter_threads','1','-protocol_whitelist','file,pipe']
            with _gate:data=_waveform(ff,state.paths[ident],length,offset)
            handler.sendb(dump(data));return True
        handler.sendfile(preview(state,m[1],q.get('kind',['poster'])[0],binary));return True
    m=re.fullmatch(r'/api/studio/play/([a-f0-9]{64})',key)
    if m and not post:
        handler.sendfile(proxy(state,m[1],binary));return True
    m=re.fullmatch(r'/api/studio/item/([A-Za-z0-9_.-]{1,120})',key)
    if m:
        item=next((x for x in _catalog() if x['id']==m[1]),None)
        if item is None:handler.sendb(dump({'error':'Неизвестный элемент'}),status=404);return True
        root=(BASE/'studio_content').resolve();f=(root/item['path']).resolve()
        if not f.is_relative_to(root) or not f.is_file():raise ValueError('Источник недоступен')
        if post:
            ident=hashlib.sha256(f.read_bytes()).hexdigest()
            if item.get('sha256') and ident!=item['sha256']:raise ValueError('Повреждённый ассет')
            if ident not in state.registry:
                tmp=state.tmp/(uuid.uuid4().hex+f.suffix);shutil.copyfile(f,tmp)
                try:a=state.upload(tmp,item['title']+f.suffix,ident)
                finally:tmp.unlink(missing_ok=True)
            else:a=state.public(state.registry[ident])
            a={**a,'credit':{k:item[k] for k in ('author','license','source','upstreamPath','publicationCredit','licenseUrl','originalSource','originalLicense','originalTitle','origin') if k in item}}
            handler.sendb(dump({'ok':True,'asset':a}))
        else:handler.sendfile(f)
        return True
    return False
